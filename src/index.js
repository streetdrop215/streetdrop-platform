const express = require('express');
const http = require('http');
const path = require('path');
const { WebSocketServer, WebSocket } = require('ws');
const { v4: uuidv4 } = require('uuid');
const { pool, initDatabase } = require('./db');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const PORT = 5000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

const connectedClients = new Map();

wss.on('connection', (ws) => {
  const clientId = uuidv4();
  connectedClients.set(clientId, ws);
  console.log(`Client connected: ${clientId}`);

  ws.on('message', async (data) => {
    try {
      const message = JSON.parse(data);
      
      if (message.type === 'gps_update') {
        if (!message.driverId || !message.latitude || !message.longitude) {
          console.warn('Invalid GPS update: missing required fields');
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

        broadcastToClients({
          type: 'driver_location',
          driverId: message.driverId,
          latitude: message.latitude,
          longitude: message.longitude,
          heading: message.heading,
          speed: message.speed,
          timestamp: new Date().toISOString()
        });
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

function broadcastToClients(message) {
  const data = JSON.stringify(message);
  connectedClients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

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
      SELECT d.*, dr.name as driver_name 
      FROM deliveries d 
      LEFT JOIN drivers dr ON d.driver_id = dr.id 
      ORDER BY d.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/deliveries', async (req, res) => {
  try {
    const { driver_id, pickup_address, pickup_lat, pickup_lng, dropoff_address, dropoff_lat, dropoff_lng, customer_name, customer_phone, notes } = req.body;
    const result = await pool.query(
      `INSERT INTO deliveries (driver_id, pickup_address, pickup_lat, pickup_lng, dropoff_address, dropoff_lat, dropoff_lng, customer_name, customer_phone, notes) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [driver_id, pickup_address, pickup_lat, pickup_lng, dropoff_address, dropoff_lat, dropoff_lng, customer_name, customer_phone, notes]
    );
    broadcastToClients({ type: 'new_delivery', delivery: result.rows[0] });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/deliveries/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const result = await pool.query(
      'UPDATE deliveries SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Delivery not found' });
    }
    broadcastToClients({ type: 'delivery_status', deliveryId: req.params.id, status });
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

app.get('/api/stats', async (req, res) => {
  try {
    const [drivers, deliveries, activeDrivers, pendingDeliveries] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM drivers'),
      pool.query('SELECT COUNT(*) FROM deliveries'),
      pool.query("SELECT COUNT(*) FROM drivers WHERE status = 'active'"),
      pool.query("SELECT COUNT(*) FROM deliveries WHERE status = 'pending'")
    ]);
    res.json({
      totalDrivers: parseInt(drivers.rows[0].count),
      totalDeliveries: parseInt(deliveries.rows[0].count),
      activeDrivers: parseInt(activeDrivers.rows[0].count),
      pendingDeliveries: parseInt(pendingDeliveries.rows[0].count)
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

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

async function start() {
  try {
    await initDatabase();
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`StreetDrop Platform running on http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
