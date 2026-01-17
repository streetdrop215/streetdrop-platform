const express = require('express');
const http = require('http');
const path = require('path');
const { WebSocketServer, WebSocket } = require('ws');
const { v4: uuidv4 } = require('uuid');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { pool, initDatabase } = require('./db');
const { runMigrations } = require('stripe-replit-sync');
const { getStripeSync, getUncachableStripeClient, getStripePublishableKey } = require('./stripeClient');
const { WebhookHandlers } = require('./webhookHandlers');

const JWT_SECRET = process.env.JWT_SECRET;
const ADMIN_API_KEY = process.env.ADMIN_API_KEY;

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const PORT = 5000;

app.post(
  '/api/stripe/webhook',
  express.raw({ type: 'application/json' }),
  async (req, res) => {
    const signature = req.headers['stripe-signature'];
    if (!signature) {
      return res.status(400).json({ error: 'Missing stripe-signature' });
    }
    try {
      const sig = Array.isArray(signature) ? signature[0] : signature;
      if (!Buffer.isBuffer(req.body)) {
        console.error('Webhook error: req.body is not a Buffer');
        return res.status(500).json({ error: 'Webhook processing error' });
      }
      await WebhookHandlers.processWebhook(req.body, sig);
      res.status(200).json({ received: true });
    } catch (error) {
      console.error('Webhook error:', error.message);
      res.status(400).json({ error: 'Webhook processing error' });
    }
  }
);

app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

function generateToken(userId, userType) {
  return jwt.sign({ userId, userType }, JWT_SECRET, { expiresIn: '7d' });
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }
  
  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = decoded;
    next();
  });
}

function optionalAuth(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (token) {
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
      if (!err) {
        req.user = decoded;
      }
    });
  }
  next();
}

function adminAuth(req, res, next) {
  const apiKey = req.headers['x-admin-api-key'];
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (apiKey === ADMIN_API_KEY) {
    req.isAdmin = true;
    return next();
  }
  
  if (token) {
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
      if (!err && decoded.userType === 'admin') {
        req.user = decoded;
        req.isAdmin = true;
        return next();
      }
      return res.status(403).json({ error: 'Admin access required' });
    });
  } else {
    return res.status(401).json({ error: 'Admin authentication required' });
  }
}

app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name, phone, userType, ...extraFields } = req.body;
    
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }
    
    if (!['customer', 'merchant', 'driver'].includes(userType)) {
      return res.status(400).json({ error: 'Invalid user type' });
    }
    
    const passwordHash = await bcrypt.hash(password, 10);
    let result;
    
    if (userType === 'customer') {
      const existing = await pool.query('SELECT id FROM customers WHERE email = $1', [email]);
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'Email already registered' });
      }
      result = await pool.query(
        'INSERT INTO customers (name, email, phone, address, password_hash) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, phone, address',
        [name, email, phone, extraFields.address, passwordHash]
      );
    } else if (userType === 'merchant') {
      const existing = await pool.query('SELECT id FROM merchants WHERE email = $1', [email]);
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'Email already registered' });
      }
      result = await pool.query(
        'INSERT INTO merchants (business_name, contact_name, email, phone, address, business_type, password_hash) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, business_name, contact_name, email, phone, address, business_type',
        [extraFields.business_name || name, name, email, phone, extraFields.address, extraFields.business_type, passwordHash]
      );
    } else if (userType === 'driver') {
      const existing = await pool.query('SELECT id FROM drivers WHERE email = $1', [email]);
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'Email already registered' });
      }
      result = await pool.query(
        'INSERT INTO drivers (name, email, phone, vehicle_type, license_plate, password_hash) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, name, email, phone, vehicle_type, license_plate, status',
        [name, email, phone, extraFields.vehicle_type, extraFields.license_plate, passwordHash]
      );
    }
    
    const user = result.rows[0];
    const token = generateToken(user.id, userType);
    
    res.json({ user: { ...user, userType }, token });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, userType } = req.body;
    
    if (!email || !password || !userType) {
      return res.status(400).json({ error: 'Email, password, and userType are required' });
    }
    
    let table, selectFields;
    if (userType === 'customer') {
      table = 'customers';
      selectFields = 'id, name, email, phone, address, password_hash';
    } else if (userType === 'merchant') {
      table = 'merchants';
      selectFields = 'id, business_name, contact_name, email, phone, address, business_type, password_hash';
    } else if (userType === 'driver') {
      table = 'drivers';
      selectFields = 'id, name, email, phone, vehicle_type, license_plate, status, password_hash';
    } else {
      return res.status(400).json({ error: 'Invalid user type' });
    }
    
    const result = await pool.query(`SELECT ${selectFields} FROM ${table} WHERE email = $1`, [email]);
    
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    const user = result.rows[0];
    
    if (!user.password_hash) {
      return res.status(401).json({ error: 'Password not set. Please contact support.' });
    }
    
    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    delete user.password_hash;
    const token = generateToken(user.id, userType);
    
    res.json({ user: { ...user, userType }, token });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const { userId, userType } = req.user;
    
    let table, selectFields;
    if (userType === 'customer') {
      table = 'customers';
      selectFields = 'id, name, email, phone, address';
    } else if (userType === 'merchant') {
      table = 'merchants';
      selectFields = 'id, business_name, contact_name, email, phone, address, business_type';
    } else if (userType === 'driver') {
      table = 'drivers';
      selectFields = 'id, name, email, phone, vehicle_type, license_plate, status, rating, earnings, total_deliveries';
    } else {
      return res.status(400).json({ error: 'Invalid user type' });
    }
    
    const result = await pool.query(`SELECT ${selectFields} FROM ${table} WHERE id = $1`, [userId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ user: { ...result.rows[0], userType } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/admin-login', async (req, res) => {
  try {
    const { apiKey } = req.body;
    
    if (apiKey !== ADMIN_API_KEY) {
      return res.status(401).json({ error: 'Invalid admin API key' });
    }
    
    const token = generateToken('admin', 'admin');
    res.json({ user: { id: 'admin', userType: 'admin' }, token });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const connectedClients = new Map();

function generateTrackingCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = 'SD';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function calculateDeliveryFee(distanceKm) {
  const baseFee = 5.00;
  const perKmRate = 1.50;
  return baseFee + (distanceKm * perKmRate);
}

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

async function findNearestDriver(pickupLat, pickupLng, vehicleTypes = null) {
  try {
    const locationsResult = await pool.query(`
      SELECT DISTINCT ON (gl.driver_id) 
        gl.driver_id, gl.latitude, gl.longitude,
        d.name, d.vehicle_type, d.status, d.rating
      FROM gps_locations gl
      JOIN drivers d ON gl.driver_id = d.id
      WHERE d.status = 'active'
      ORDER BY gl.driver_id, gl.recorded_at DESC
    `);
    
    if (locationsResult.rows.length === 0) return null;
    
    let drivers = locationsResult.rows;
    if (vehicleTypes) {
      drivers = drivers.filter(d => vehicleTypes.includes(d.vehicle_type));
    }
    
    let nearest = null;
    let minDistance = Infinity;
    
    for (const driver of drivers) {
      const distance = calculateDistance(
        pickupLat, pickupLng,
        parseFloat(driver.latitude), parseFloat(driver.longitude)
      );
      if (distance < minDistance) {
        minDistance = distance;
        nearest = { ...driver, distance: distance.toFixed(2) };
      }
    }
    
    return nearest;
  } catch (err) {
    console.error('Error finding nearest driver:', err);
    return null;
  }
}

async function createNotification(userId, userType, title, message, deliveryId = null) {
  try {
    await pool.query(
      'INSERT INTO notifications (recipient_id, recipient_type, title, message, delivery_id) VALUES ($1, $2, $3, $4, $5)',
      [userId, userType, title, message, deliveryId]
    );
  } catch (err) {
    console.error('Error creating notification:', err);
  }
}

wss.on('connection', (ws) => {
  const clientId = uuidv4();
  ws.clientId = clientId;
  ws.isAdmin = false;
  ws.trackingCode = null;
  ws.subscribedDriverId = null;
  connectedClients.set(clientId, ws);
  console.log(`Client connected: ${clientId}`);

  ws.on('message', async (data) => {
    try {
      const message = JSON.parse(data);
      
      if (message.type === 'gps_update') {
        if (!message.driverId || message.latitude == null || message.longitude == null) {
          console.warn('Invalid GPS update: missing required fields');
          return;
        }

        if (message.latitude < -90 || message.latitude > 90 || message.longitude < -180 || message.longitude > 180) {
          console.warn('Invalid GPS update: coordinates out of bounds');
          return;
        }

        const driverCheck = await pool.query('SELECT id FROM drivers WHERE id = $1', [message.driverId]);
        if (driverCheck.rows.length === 0) {
          console.warn('Invalid GPS update: driver not found');
          return;
        }

        await pool.query(
          'INSERT INTO gps_locations (driver_id, latitude, longitude, heading, speed) VALUES ($1, $2, $3, $4, $5)',
          [message.driverId, message.latitude, message.longitude, message.heading || 0, message.speed || 0]
        );
        
        await pool.query(
          "UPDATE drivers SET status = 'active', updated_at = NOW() WHERE id = $1",
          [message.driverId]
        );

        broadcastDriverLocation({
          type: 'driver_location',
          driverId: message.driverId,
          latitude: message.latitude,
          longitude: message.longitude,
          heading: message.heading,
          speed: message.speed,
          timestamp: new Date().toISOString()
        });
      }

      if (message.type === 'subscribe_tracking') {
        ws.trackingCode = message.trackingCode;
        const delivery = await pool.query('SELECT driver_id FROM deliveries WHERE tracking_code = $1', [message.trackingCode]);
        if (delivery.rows.length > 0 && delivery.rows[0].driver_id) {
          ws.subscribedDriverId = delivery.rows[0].driver_id;
        }
      }

      if (message.type === 'subscribe_admin') {
        ws.isAdmin = true;
      }

      if (message.type === 'subscribe_driver') {
        ws.subscribedDriverId = message.driverId;
      }
    } catch (err) {
      console.error('WebSocket message error:', err);
    }
  });

  ws.on('close', () => {
    connectedClients.delete(clientId);
    console.log(`Client disconnected: ${clientId}`);
  });
});

function broadcastDriverLocation(message) {
  const data = JSON.stringify(message);
  connectedClients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      if (client.isAdmin || client.subscribedDriverId === message.driverId) {
        client.send(data);
      }
    }
  });
}

function broadcastToAdmins(message) {
  const data = JSON.stringify(message);
  connectedClients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN && client.isAdmin) {
      client.send(data);
    }
  });
}

function broadcastToAll(message) {
  const data = JSON.stringify(message);
  connectedClients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

app.get('/api/customers', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM customers ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/customers', async (req, res) => {
  try {
    const { name, email, phone, address } = req.body;
    const result = await pool.query(
      'INSERT INTO customers (name, email, phone, address) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, email, phone, address]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/customers/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM customers WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/customers/:id/deliveries', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT d.*, dr.name as driver_name, m.business_name as merchant_name
      FROM deliveries d
      LEFT JOIN drivers dr ON d.driver_id = dr.id
      LEFT JOIN merchants m ON d.merchant_id = m.id
      WHERE d.customer_id = $1
      ORDER BY d.created_at DESC
    `, [req.params.id]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/merchants', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM merchants ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/merchants', async (req, res) => {
  try {
    const { business_name, contact_name, email, phone, address, business_type } = req.body;
    const result = await pool.query(
      'INSERT INTO merchants (business_name, contact_name, email, phone, address, business_type) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [business_name, contact_name, email, phone, address, business_type]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/merchants/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM merchants WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Merchant not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/merchants/:id/deliveries', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT d.*, dr.name as driver_name, c.name as customer_name_full
      FROM deliveries d
      LEFT JOIN drivers dr ON d.driver_id = dr.id
      LEFT JOIN customers c ON d.customer_id = c.id
      WHERE d.merchant_id = $1
      ORDER BY d.created_at DESC
    `, [req.params.id]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/merchants/:id/stats', async (req, res) => {
  try {
    const [total, pending, completed, revenue] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM deliveries WHERE merchant_id = $1', [req.params.id]),
      pool.query("SELECT COUNT(*) FROM deliveries WHERE merchant_id = $1 AND status = 'pending'", [req.params.id]),
      pool.query("SELECT COUNT(*) FROM deliveries WHERE merchant_id = $1 AND status = 'delivered'", [req.params.id]),
      pool.query('SELECT COALESCE(SUM(total_amount), 0) as total FROM deliveries WHERE merchant_id = $1', [req.params.id])
    ]);
    res.json({
      totalOrders: parseInt(total.rows[0].count),
      pendingOrders: parseInt(pending.rows[0].count),
      completedOrders: parseInt(completed.rows[0].count),
      totalRevenue: parseFloat(revenue.rows[0].total)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/drivers', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM drivers ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/drivers', async (req, res) => {
  try {
    const { name, phone, email, vehicle_type, license_plate } = req.body;
    const result = await pool.query(
      'INSERT INTO drivers (name, phone, email, vehicle_type, license_plate) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [name, phone, email, vehicle_type, license_plate]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/drivers/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM drivers WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Driver not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/drivers/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const result = await pool.query(
      'UPDATE drivers SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Driver not found' });
    }
    broadcastToClients({ type: 'driver_status', driverId: req.params.id, status });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/deliveries', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT d.*, dr.name as driver_name, m.business_name as merchant_name
      FROM deliveries d 
      LEFT JOIN drivers dr ON d.driver_id = dr.id 
      LEFT JOIN merchants m ON d.merchant_id = m.id
      ORDER BY d.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/deliveries', async (req, res) => {
  try {
    const { 
      merchant_id, customer_id, driver_id, 
      pickup_address, pickup_lat, pickup_lng, 
      dropoff_address, dropoff_lat, dropoff_lng, 
      customer_name, customer_phone, notes,
      package_description, package_size, distance_km
    } = req.body;
    
    const trackingCode = generateTrackingCode();
    const distanceVal = distance_km || 5;
    const deliveryFee = calculateDeliveryFee(distanceVal);
    const totalAmount = deliveryFee;

    const result = await pool.query(
      `INSERT INTO deliveries (
        tracking_code, merchant_id, customer_id, driver_id, 
        pickup_address, pickup_lat, pickup_lng, 
        dropoff_address, dropoff_lat, dropoff_lng, 
        customer_name, customer_phone, notes,
        package_description, package_size, distance_km,
        delivery_fee, total_amount
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18) RETURNING *`,
      [trackingCode, merchant_id, customer_id, driver_id, 
       pickup_address, pickup_lat, pickup_lng, 
       dropoff_address, dropoff_lat, dropoff_lng, 
       customer_name, customer_phone, notes,
       package_description, package_size || 'medium', distanceVal,
       deliveryFee, totalAmount]
    );
    
    broadcastToClients({ type: 'new_delivery', delivery: result.rows[0] });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/deliveries/track/:code', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT d.*, dr.name as driver_name, m.business_name as merchant_name
      FROM deliveries d
      LEFT JOIN drivers dr ON d.driver_id = dr.id
      LEFT JOIN merchants m ON d.merchant_id = m.id
      WHERE d.tracking_code = $1
    `, [req.params.code.toUpperCase()]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Delivery not found' });
    }
    
    const delivery = result.rows[0];
    
    if (delivery.driver_id) {
      const locationResult = await pool.query(`
        SELECT latitude, longitude, recorded_at 
        FROM gps_locations 
        WHERE driver_id = $1 
        ORDER BY recorded_at DESC LIMIT 1
      `, [delivery.driver_id]);
      
      if (locationResult.rows.length > 0) {
        delivery.driver_location = locationResult.rows[0];
      }
    }
    
    res.json(delivery);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/deliveries/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    let updateQuery = 'UPDATE deliveries SET status = $1, updated_at = NOW()';
    const params = [status];
    
    if (status === 'picked_up') {
      updateQuery += ', actual_pickup_time = NOW()';
    } else if (status === 'delivered') {
      updateQuery += ', actual_delivery_time = NOW()';
    }
    
    updateQuery += ' WHERE id = $' + (params.length + 1) + ' RETURNING *';
    params.push(req.params.id);
    
    const result = await pool.query(updateQuery, params);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Delivery not found' });
    }
    
    if (status === 'delivered' && result.rows[0].driver_id) {
      await pool.query(`
        UPDATE drivers 
        SET total_deliveries = total_deliveries + 1, 
            earnings = earnings + $1,
            updated_at = NOW()
        WHERE id = $2
      `, [result.rows[0].delivery_fee * 0.8, result.rows[0].driver_id]);
    }
    
    broadcastToClients({ 
      type: 'delivery_status', 
      deliveryId: req.params.id, 
      trackingCode: result.rows[0].tracking_code,
      status 
    });
    
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/deliveries/:id/assign', async (req, res) => {
  try {
    const { driver_id } = req.body;
    const result = await pool.query(
      'UPDATE deliveries SET driver_id = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [driver_id, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Delivery not found' });
    }
    broadcastToClients({ type: 'delivery_status', deliveryId: req.params.id, status: 'assigned' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/deliveries/:id/rate', async (req, res) => {
  try {
    const { rating, feedback } = req.body;
    const result = await pool.query(
      'UPDATE deliveries SET driver_rating = $1, customer_feedback = $2, updated_at = NOW() WHERE id = $3 RETURNING *',
      [rating, feedback, req.params.id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Delivery not found' });
    }
    
    if (result.rows[0].driver_id) {
      const avgRating = await pool.query(`
        SELECT AVG(driver_rating) as avg_rating 
        FROM deliveries 
        WHERE driver_id = $1 AND driver_rating IS NOT NULL
      `, [result.rows[0].driver_id]);
      
      await pool.query(
        'UPDATE drivers SET rating = $1, updated_at = NOW() WHERE id = $2',
        [avgRating.rows[0].avg_rating, result.rows[0].driver_id]
      );
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/locations/latest', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT DISTINCT ON (driver_id) 
        gl.*, d.name as driver_name, d.status as driver_status
      FROM gps_locations gl
      JOIN drivers d ON gl.driver_id = d.id
      ORDER BY driver_id, recorded_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/drivers/nearest', async (req, res) => {
  try {
    const { lat, lng, vehicle_types } = req.query;
    if (!lat || !lng) {
      return res.status(400).json({ error: 'Latitude and longitude required' });
    }
    const vehicleTypesArr = vehicle_types ? vehicle_types.split(',') : null;
    const nearest = await findNearestDriver(parseFloat(lat), parseFloat(lng), vehicleTypesArr);
    if (!nearest) {
      return res.status(404).json({ error: 'No available drivers found' });
    }
    res.json(nearest);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/notifications', authenticateToken, async (req, res) => {
  try {
    const { userId, userType } = req.user;
    const result = await pool.query(
      'SELECT * FROM notifications WHERE recipient_id = $1 AND recipient_type = $2 ORDER BY created_at DESC LIMIT 50',
      [userId, userType]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/notifications/:id/read', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE notifications SET is_read = true WHERE id = $1 AND recipient_id = $2 RETURNING *',
      [req.params.id, req.user.userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/notifications/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM notifications WHERE id = $1 AND recipient_id = $2', [req.params.id, req.user.userId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/stats', async (req, res) => {
  try {
    const [drivers, deliveries, activeDrivers, pendingDeliveries, customers, merchants, revenue] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM drivers'),
      pool.query('SELECT COUNT(*) FROM deliveries'),
      pool.query("SELECT COUNT(*) FROM drivers WHERE status = 'active'"),
      pool.query("SELECT COUNT(*) FROM deliveries WHERE status = 'pending'"),
      pool.query('SELECT COUNT(*) FROM customers'),
      pool.query('SELECT COUNT(*) FROM merchants'),
      pool.query('SELECT COALESCE(SUM(total_amount), 0) as total FROM deliveries')
    ]);
    res.json({
      totalDrivers: parseInt(drivers.rows[0].count),
      totalDeliveries: parseInt(deliveries.rows[0].count),
      activeDrivers: parseInt(activeDrivers.rows[0].count),
      pendingDeliveries: parseInt(pendingDeliveries.rows[0].count),
      totalCustomers: parseInt(customers.rows[0].count),
      totalMerchants: parseInt(merchants.rows[0].count),
      totalRevenue: parseFloat(revenue.rows[0].total)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/admin.html'));
});

app.get('/driver', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/driver.html'));
});

app.get('/customer', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/customer.html'));
});

app.get('/merchant', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/merchant.html'));
});

app.get('/track', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/track.html'));
});

app.get('/dropper', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/dropper.html'));
});

app.get('/merchants-signup', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/merchants-signup.html'));
});

app.get('/owner', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/owner.html'));
});

app.get('/api/owner/stats', adminAuth, async (req, res) => {
  try {
    const [totalRevenue, pendingPayments, totalDeliveries, completedDeliveries, activeMerchants, activeDrivers, driverPayouts] = await Promise.all([
      pool.query('SELECT COALESCE(SUM(total_amount), 0) as total FROM deliveries'),
      pool.query("SELECT COALESCE(SUM(total_amount), 0) as total FROM deliveries WHERE payment_status = 'pending' OR payment_status IS NULL"),
      pool.query('SELECT COUNT(*) FROM deliveries'),
      pool.query("SELECT COUNT(*) FROM deliveries WHERE status = 'delivered'"),
      pool.query("SELECT COUNT(*) FROM merchants WHERE status = 'active'"),
      pool.query("SELECT COUNT(*) FROM drivers WHERE status = 'active'"),
      pool.query('SELECT COALESCE(SUM(earnings), 0) as total FROM drivers')
    ]);
    
    const revenue = parseFloat(totalRevenue.rows[0].total);
    const platformCommission = revenue * 0.2;
    
    res.json({
      totalRevenue: revenue,
      platformCommission: platformCommission,
      driverPayouts: parseFloat(driverPayouts.rows[0].total),
      pendingPayments: parseFloat(pendingPayments.rows[0].total),
      totalDeliveries: parseInt(totalDeliveries.rows[0].count),
      completedDeliveries: parseInt(completedDeliveries.rows[0].count),
      activeMerchants: parseInt(activeMerchants.rows[0].count),
      activeDrivers: parseInt(activeDrivers.rows[0].count)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/owner/top-drivers', adminAuth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT name, earnings, total_deliveries, rating 
      FROM drivers 
      ORDER BY earnings DESC 
      LIMIT 10
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/owner/recent-deliveries', adminAuth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT d.*, dr.name as driver_name 
      FROM deliveries d 
      LEFT JOIN drivers dr ON d.driver_id = dr.id 
      WHERE d.status = 'delivered' 
      ORDER BY d.actual_delivery_time DESC 
      LIMIT 20
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/owner/merchant-revenue', adminAuth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT m.id, m.business_name, m.status,
        COUNT(d.id) as total_orders,
        COALESCE(SUM(d.total_amount), 0) as total_revenue
      FROM merchants m
      LEFT JOIN deliveries d ON d.merchant_id = m.id
      GROUP BY m.id, m.business_name, m.status
      ORDER BY total_revenue DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

async function initStripe() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.log('DATABASE_URL not found, skipping Stripe initialization');
    return;
  }

  try {
    console.log('Initializing Stripe schema...');
    await runMigrations({ 
      databaseUrl,
      schema: 'stripe'
    });
    console.log('Stripe schema ready');

    const stripeSync = await getStripeSync();

    console.log('Setting up managed webhook...');
    const webhookBaseUrl = `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}`;
    try {
      const result = await stripeSync.findOrCreateManagedWebhook(
        `${webhookBaseUrl}/api/stripe/webhook`
      );
      if (result && result.webhook) {
        console.log(`Webhook configured: ${result.webhook.url}`);
      } else {
        console.log('Webhook setup completed');
      }
    } catch (webhookErr) {
      console.log('Webhook setup skipped:', webhookErr.message);
    }

    console.log('Syncing Stripe data...');
    stripeSync.syncBackfill()
      .then(() => console.log('Stripe data synced'))
      .catch((err) => console.error('Error syncing Stripe data:', err));
  } catch (error) {
    console.error('Stripe initialization error:', error.message);
  }
}

app.get('/api/stripe/products', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, pr.id as price_id, pr.unit_amount, pr.currency
      FROM stripe.products p
      LEFT JOIN stripe.prices pr ON pr.product = p.id AND pr.active = true
      WHERE p.active = true
    `);
    
    const productsMap = new Map();
    for (const row of result.rows) {
      if (!productsMap.has(row.id)) {
        productsMap.set(row.id, {
          id: row.id,
          name: row.name,
          description: row.description,
          metadata: row.metadata,
          prices: []
        });
      }
      if (row.price_id) {
        productsMap.get(row.id).prices.push({
          id: row.price_id,
          unit_amount: row.unit_amount,
          currency: row.currency
        });
      }
    }
    
    res.json({ data: Array.from(productsMap.values()) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/stripe/publishable-key', async (req, res) => {
  try {
    const publishableKey = await getStripePublishableKey();
    res.json({ publishableKey });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/stripe/checkout', async (req, res) => {
  try {
    const { deliveryId, customerId } = req.body;
    
    const delivery = await pool.query('SELECT * FROM deliveries WHERE id = $1', [deliveryId]);
    if (delivery.rows.length === 0) {
      return res.status(404).json({ error: 'Delivery not found' });
    }
    
    const d = delivery.rows[0];
    const stripe = await getUncachableStripeClient();
    
    let stripeCustomerId = null;
    if (customerId) {
      const customer = await pool.query('SELECT * FROM customers WHERE id = $1', [customerId]);
      if (customer.rows.length > 0 && customer.rows[0].stripe_customer_id) {
        stripeCustomerId = customer.rows[0].stripe_customer_id;
      } else if (customer.rows.length > 0) {
        const stripeCustomer = await stripe.customers.create({
          email: customer.rows[0].email,
          name: customer.rows[0].name,
          metadata: { customerId: customer.rows[0].id }
        });
        await pool.query('UPDATE customers SET stripe_customer_id = $1 WHERE id = $2', 
          [stripeCustomer.id, customerId]);
        stripeCustomerId = stripeCustomer.id;
      }
    }
    
    const amount = Math.round((d.total_amount || d.delivery_fee || 10) * 100);
    const baseUrl = `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}`;
    
    const sessionParams = {
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: {
            name: `Delivery ${d.tracking_code || d.id}`,
            description: `From ${d.pickup_address} to ${d.dropoff_address}`
          },
          unit_amount: amount
        },
        quantity: 1
      }],
      mode: 'payment',
      success_url: `${baseUrl}/customer?payment=success&delivery=${d.id}`,
      cancel_url: `${baseUrl}/customer?payment=cancelled`,
      metadata: { deliveryId: d.id }
    };
    
    if (stripeCustomerId) {
      sessionParams.customer = stripeCustomerId;
    }
    
    const session = await stripe.checkout.sessions.create(sessionParams);
    res.json({ url: session.url });
  } catch (err) {
    console.error('Checkout error:', err);
    res.status(500).json({ error: err.message });
  }
});

async function start() {
  try {
    await initDatabase();
    await initStripe();
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`StreetDrop Platform running on http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
