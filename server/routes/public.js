const express = require('express');
const router = express.Router();
const { pool } = require('../db');

router.get('/stats', async (req, res) => {
  try {
    const [deliveries, drivers, merchants] = await Promise.all([
      pool.query('SELECT COUNT(*) as count FROM deliveries'),
      pool.query("SELECT COUNT(*) as count FROM users WHERE role IN ('driver', 'dropper')"),
      pool.query("SELECT COUNT(*) as count FROM users WHERE role = 'merchant'")
    ]);

    res.json({
      totalDeliveries: parseInt(deliveries.rows[0].count),
      activeDrivers: parseInt(drivers.rows[0].count),
      merchants: parseInt(merchants.rows[0].count)
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

router.get('/track/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const result = await pool.query(
      `SELECT d.*, u.name as driver_name, u.phone as driver_phone, u.latitude, u.longitude
       FROM deliveries d
       LEFT JOIN users u ON d.driver_id = u.id
       WHERE d.tracking_code = $1`,
      [code]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Delivery not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to track delivery' });
  }
});

router.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

module.exports = router;
