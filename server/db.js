const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

async function initDatabase() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        role VARCHAR(50) NOT NULL DEFAULT 'member',
        vehicle_type VARCHAR(50),
        business_name VARCHAR(255),
        business_type VARCHAR(100),
        status VARCHAR(50) DEFAULT 'pending',
        total_deliveries INTEGER DEFAULT 0,
        total_earnings DECIMAL(10,2) DEFAULT 0,
        rating DECIMAL(3,2) DEFAULT 5.00,
        latitude DECIMAL(10,8),
        longitude DECIMAL(11,8),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS deliveries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tracking_code VARCHAR(20) UNIQUE NOT NULL,
        merchant_id UUID REFERENCES users(id),
        driver_id UUID REFERENCES users(id),
        customer_name VARCHAR(255),
        customer_phone VARCHAR(50),
        pickup_address TEXT NOT NULL,
        dropoff_address TEXT NOT NULL,
        package_description TEXT,
        package_size VARCHAR(50) DEFAULT 'medium',
        status VARCHAR(50) DEFAULT 'pending',
        base_fee DECIMAL(10,2) DEFAULT 5.00,
        distance_km DECIMAL(10,2),
        total_price DECIMAL(10,2),
        rating INTEGER,
        notes TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS gps_locations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id),
        latitude DECIMAL(10,8) NOT NULL,
        longitude DECIMAL(11,8) NOT NULL,
        recorded_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id),
        title VARCHAR(255) NOT NULL,
        message TEXT,
        type VARCHAR(50),
        read BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS applications (
        id SERIAL PRIMARY KEY,
        type VARCHAR(50) NOT NULL,
        payload JSONB NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS events (
        id SERIAL PRIMARY KEY,
        kind VARCHAR(50) NOT NULL,
        detail TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS creator (
        id INTEGER PRIMARY KEY CHECK (id=1),
        email VARCHAR(255) NOT NULL,
        pin_hash VARCHAR(255) NOT NULL
      );

      INSERT INTO creator (id, email, pin_hash)
      VALUES (1, 'ahhfyfmorg@gmail.com', 'CHANGE_ME_HASH')
      ON CONFLICT (id) DO NOTHING;
    `);
    console.log('Database tables initialized');
  } finally {
    client.release();
  }
}

module.exports = { pool, initDatabase };
