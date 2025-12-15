
import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

// Configure dotenv
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const { Pool } = pg;

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'idhafa_nour',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  connectionTimeoutMillis: 5000
});

async function resetPassword() {
  try {
    const email = 'samir.khalil@example.com';
    const newPassword = 'password123';
    console.log(' hashing password...');
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    console.log(`Resetting password for: ${email}`);
    
    const res = await pool.query(
      "UPDATE users SET password = $1 WHERE email = $2 RETURNING id, email", 
      [hashedPassword, email]
    );
    
    if (res.rows.length === 0) {
      console.log('User not found, could not reset password.');
    } else {
      console.log('Password reset successfully for:', res.rows[0]);
    }
  } catch (err) {
    console.error('Database error:', err);
  } finally {
    pool.end();
  }
}

resetPassword();
