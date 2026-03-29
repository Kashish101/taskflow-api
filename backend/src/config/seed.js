require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('./db');
const logger = require('../utils/logger');

async function seed() {
  const client = await pool.connect();
  try {
    logger.info('Starting seed...');

    // Create default admin
    const adminPassword = await bcrypt.hash('Admin@123', 12);
    await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      ['Super Admin', 'admin@taskflow.com', adminPassword, 'admin']
    );

    // Create a sample user
    const userPassword = await bcrypt.hash('User@123', 12);
    await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING`,
      ['John Doe', 'john@example.com', userPassword, 'user']
    );

    logger.info('✅ Seed completed successfully');
    logger.info('Admin credentials => email: admin@taskflow.com | password: Admin@123');
    logger.info('User credentials  => email: john@example.com  | password: User@123');
  } catch (err) {
    logger.error('❌ Seed failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
