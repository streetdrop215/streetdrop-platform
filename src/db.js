const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function initDatabase() {
  const client = await pool.connect();
  try {
    await client.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto;`);
    
    await client.query(`
      CREATE TABLE IF NOT EXISTS customers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE,
        phone VARCHAR(50),
        address TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS merchants (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        business_name VARCHAR(255) NOT NULL,
        contact_name VARCHAR(255),
        email VARCHAR(255) UNIQUE,
        phone VARCHAR(50),
        address TEXT,
        business_type VARCHAR(100),
        commission_rate DECIMAL(5, 2) DEFAULT 15.00,
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS drivers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        email VARCHAR(255),
        status VARCHAR(50) DEFAULT 'offline',
        vehicle_type VARCHAR(100),
        license_plate VARCHAR(50),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    const addColumnIfNotExists = async (table, column, definition) => {
      try {
        await client.query(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS ${column} ${definition};`);
      } catch (e) {
        if (!e.message.includes('already exists')) {
          console.warn(`Warning adding column ${column} to ${table}:`, e.message);
        }
      }
    };

    await addColumnIfNotExists('drivers', 'rating', 'DECIMAL(3, 2) DEFAULT 5.00');
    await addColumnIfNotExists('drivers', 'total_deliveries', 'INTEGER DEFAULT 0');
    await addColumnIfNotExists('drivers', 'earnings', 'DECIMAL(10, 2) DEFAULT 0.00');

    await client.query(`
      CREATE TABLE IF NOT EXISTS deliveries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        driver_id UUID REFERENCES drivers(id),
        pickup_address TEXT NOT NULL,
        pickup_lat DECIMAL(10, 8),
        pickup_lng DECIMAL(11, 8),
        dropoff_address TEXT NOT NULL,
        dropoff_lat DECIMAL(10, 8),
        dropoff_lng DECIMAL(11, 8),
        status VARCHAR(50) DEFAULT 'pending',
        customer_name VARCHAR(255),
        customer_phone VARCHAR(50),
        notes TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await addColumnIfNotExists('deliveries', 'tracking_code', 'VARCHAR(20) UNIQUE');
    await addColumnIfNotExists('deliveries', 'merchant_id', 'UUID REFERENCES merchants(id)');
    await addColumnIfNotExists('deliveries', 'customer_id', 'UUID REFERENCES customers(id)');
    await addColumnIfNotExists('deliveries', 'package_description', 'TEXT');
    await addColumnIfNotExists('deliveries', 'package_size', "VARCHAR(50) DEFAULT 'medium'");
    await addColumnIfNotExists('deliveries', 'distance_km', 'DECIMAL(8, 2)');
    await addColumnIfNotExists('deliveries', 'base_fee', 'DECIMAL(10, 2) DEFAULT 5.00');
    await addColumnIfNotExists('deliveries', 'delivery_fee', 'DECIMAL(10, 2)');
    await addColumnIfNotExists('deliveries', 'total_amount', 'DECIMAL(10, 2)');
    await addColumnIfNotExists('deliveries', 'payment_status', "VARCHAR(50) DEFAULT 'pending'");
    await addColumnIfNotExists('deliveries', 'payment_method', 'VARCHAR(50)');
    await addColumnIfNotExists('deliveries', 'estimated_pickup_time', 'TIMESTAMP');
    await addColumnIfNotExists('deliveries', 'actual_pickup_time', 'TIMESTAMP');
    await addColumnIfNotExists('deliveries', 'estimated_delivery_time', 'TIMESTAMP');
    await addColumnIfNotExists('deliveries', 'actual_delivery_time', 'TIMESTAMP');
    await addColumnIfNotExists('deliveries', 'driver_rating', 'INTEGER');
    await addColumnIfNotExists('deliveries', 'customer_feedback', 'TEXT');
    await addColumnIfNotExists('deliveries', 'stripe_payment_id', 'TEXT');
    await addColumnIfNotExists('customers', 'stripe_customer_id', 'TEXT');
    await addColumnIfNotExists('customers', 'password_hash', 'TEXT');
    await addColumnIfNotExists('merchants', 'password_hash', 'TEXT');
    await addColumnIfNotExists('drivers', 'password_hash', 'TEXT');
    await addColumnIfNotExists('drivers', 'service_categories', 'TEXT');

    await client.query(`
      CREATE TABLE IF NOT EXISTS gps_locations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        driver_id UUID REFERENCES drivers(id),
        latitude DECIMAL(10, 8) NOT NULL,
        longitude DECIMAL(11, 8) NOT NULL,
        heading DECIMAL(5, 2),
        speed DECIMAL(6, 2),
        recorded_at TIMESTAMP DEFAULT NOW()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        recipient_type VARCHAR(50) NOT NULL,
        recipient_id UUID NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT,
        type VARCHAR(50) DEFAULT 'info',
        is_read BOOLEAN DEFAULT FALSE,
        delivery_id UUID REFERENCES deliveries(id),
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    

    await client.query(`CREATE INDEX IF NOT EXISTS idx_gps_driver ON gps_locations(driver_id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_gps_time ON gps_locations(recorded_at DESC);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_deliveries_driver ON deliveries(driver_id);`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_deliveries_status ON deliveries(status);`);
    
    try {
      await client.query(`CREATE INDEX IF NOT EXISTS idx_deliveries_merchant ON deliveries(merchant_id);`);
    } catch (e) {}
    try {
      await client.query(`CREATE INDEX IF NOT EXISTS idx_deliveries_customer ON deliveries(customer_id);`);
    } catch (e) {}
    try {
      await client.query(`CREATE INDEX IF NOT EXISTS idx_deliveries_tracking ON deliveries(tracking_code);`);
    } catch (e) {}
    try {
      await client.query(`CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipient_type, recipient_id);`);
    } catch (e) {}

    console.log('Database tables initialized');
  } finally {
    client.release();
  }
}

module.exports = { pool, initDatabase };
