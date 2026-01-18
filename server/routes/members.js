const express = require('express');
const router = express.Router();
const { pool } = require('../db');
const requireAuth = require('../middleware/requireAuth');

router.use(requireAuth);

router.get('/profile', async (req, res) => {
  res.json(req.user);
});

router.patch('/profile', async (req, res) => {
  try {
    const { name, phone } = req.body;
    const result = await pool.query(
      `UPDATE users SET name = COALESCE($1, name), phone = COALESCE($2, phone), updated_at = NOW()
       WHERE id = $3
       RETURNING id, email, name, phone, role, status`,
      [name, phone, req.user.id]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

router.get('/deliveries', async (req, res) => {
  try {
    let query;
    if (req.user.role === 'merchant') {
      query = 'SELECT * FROM deliveries WHERE merchant_id = $1 ORDER BY created_at DESC';
    } else if (req.user.role === 'driver' || req.user.role === 'dropper') {
      query = 'SELECT * FROM deliveries WHERE driver_id = $1 ORDER BY created_at DESC';
    } else {
      query = 'SELECT * FROM deliveries ORDER BY created_at DESC LIMIT 50';
    }
    const result = await pool.query(query, [req.user.id]);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch deliveries' });
  }
});

router.post('/deliveries', async (req, res) => {
  try {
    const { pickupAddress, dropoffAddress, customerName, customerPhone, packageDescription, packageSize } = req.body;
    
    if (!pickupAddress || !dropoffAddress) {
      return res.status(400).json({ error: 'Pickup and dropoff addresses are required' });
    }

    const trackingCode = 'SD' + Date.now().toString(36).toUpperCase();
    const baseFee = 5.00;
    const distanceKm = Math.random() * 10 + 1;
    const totalPrice = baseFee + (distanceKm * 1.50);

    const result = await pool.query(
      `INSERT INTO deliveries (tracking_code, merchant_id, customer_name, customer_phone, pickup_address, dropoff_address, package_description, package_size, base_fee, distance_km, total_price)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [trackingCode, req.user.id, customerName, customerPhone, pickupAddress, dropoffAddress, packageDescription, packageSize || 'medium', baseFee, distanceKm, totalPrice]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create delivery error:', error);
    res.status(500).json({ error: 'Failed to create delivery' });
  }
});

router.patch('/deliveries/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    const validStatuses = ['pending', 'assigned', 'picked_up', 'in_transit', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const result = await pool.query(
      'UPDATE deliveries SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Delivery not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update delivery status' });
  }
});

router.post('/location', async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    
    await pool.query(
      'UPDATE users SET latitude = $1, longitude = $2, updated_at = NOW() WHERE id = $3',
      [latitude, longitude, req.user.id]
    );

    await pool.query(
      'INSERT INTO gps_locations (user_id, latitude, longitude) VALUES ($1, $2, $3)',
      [req.user.id, latitude, longitude]
    );

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update location' });
  }
});

router.patch('/status', async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['available', 'busy', 'offline'];
    
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const result = await pool.query(
      'UPDATE users SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, status',
      [status, req.user.id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update status' });
  }
});

router.get('/earnings', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        COUNT(*) as total_deliveries,
        COALESCE(SUM(total_price * 0.8), 0) as total_earnings,
        COALESCE(AVG(rating), 5) as avg_rating
       FROM deliveries 
       WHERE driver_id = $1 AND status = 'delivered'`,
      [req.user.id]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch earnings' });
  }
});

module.exports = router;
