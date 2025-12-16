
import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Configure dotenv
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const { Pool } = pg;

console.log('DB Config:', {
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD ? '****' : 'MISSING'
});

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'idhafa_nour',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  connectionTimeoutMillis: 5000 // 5 second timeout
});

async function checkUser() {
  try {
    const email = 'samir.khalil@example.com';
    console.log(`Checking for user: ${email}`);
    const res = await pool.query("SELECT id, email, role, password, is_approved FROM users WHERE email = $1", [email]);
    if (res.rows.length === 0) {
      console.log('User NOT found.');
    } else {
      console.log('User found:', res.rows[0]);
    }
  } catch (err) {
    console.error('Database error:', err);
  } finally {
    pool.end();
  }
}

checkUser();
