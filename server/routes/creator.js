const express = require('express');
const router = express.Router();
const { pool } = require('../db');
const requireAuth = require('../middleware/requireAuth');
const requireCreator = require('../middleware/requireCreator');

router.use(requireAuth);
router.use(requireCreator);

router.get('/stats', async (req, res) => {
  try {
    const [deliveries, revenue, users] = await Promise.all([
      pool.query('SELECT COUNT(*) as count FROM deliveries'),
      pool.query("SELECT COALESCE(SUM(total_price * 0.2), 0) as platform_revenue FROM deliveries WHERE status = 'delivered'"),
      pool.query('SELECT role, COUNT(*) as count FROM users GROUP BY role')
    ]);

    res.json({
      totalDeliveries: parseInt(deliveries.rows[0].count),
      platformRevenue: parseFloat(revenue.rows[0].platform_revenue),
      usersByRole: users.rows.reduce((acc, row) => {
        acc[row.role] = parseInt(row.count);
        return acc;
      }, {})
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

router.get('/users', async (req, res) => {
  try {
    const { role, status } = req.query;
    let query = 'SELECT id, email, name, phone, role, status, total_deliveries, total_earnings, rating, created_at FROM users WHERE 1=1';
    const params = [];

    if (role) {
      params.push(role);
      query += ` AND role = $${params.length}`;
    }
    if (status) {
      params.push(status);
      query += ` AND status = $${params.length}`;
    }

    query += ' ORDER BY created_at DESC';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

router.patch('/users/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    const result = await pool.query(
      'UPDATE users SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, email, name, status',
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update user status' });
  }
});

router.get('/deliveries', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT d.*, 
        m.name as merchant_name, m.business_name,
        dr.name as driver_name
       FROM deliveries d
       LEFT JOIN users m ON d.merchant_id = m.id
       LEFT JOIN users dr ON d.driver_id = dr.id
       ORDER BY d.created_at DESC
       LIMIT 100`
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch deliveries' });
  }
});

router.get('/drivers/available', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, phone, vehicle_type, latitude, longitude, rating
       FROM users 
       WHERE role IN ('driver', 'dropper') AND status = 'available'
       ORDER BY rating DESC`
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch available drivers' });
  }
});

router.patch('/deliveries/:id/assign', async (req, res) => {
  try {
    const { id } = req.params;
    const { driverId } = req.body;

    const result = await pool.query(
      `UPDATE deliveries SET driver_id = $1, status = 'assigned', updated_at = NOW()
       WHERE id = $2 RETURNING *`,
      [driverId, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Delivery not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to assign driver' });
  }
});

module.exports = router;
