
import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const { Pool } = pg;
const pool = new Pool();

async function migrate() {
  try {
    console.log('Migrating trainers table to include credits column...');
    
    // Add credits column if it doesn't exist, default to 5
    await pool.query(`
      ALTER TABLE trainers 
      ADD COLUMN IF NOT EXISTS credits INTEGER DEFAULT 5
    `);
    
    console.log('Successfully added credits column to trainers table.');
    
    // Initialize existing trainers with 5 credits if they are null
    await pool.query(`
      UPDATE trainers SET credits = 5 WHERE credits IS NULL
    `);
    
    console.log('Initialized existing trainers with 5 credits.');
    
  } catch (err) {
    console.error('Migration error:', err);
  } finally {
    pool.end();
  }
}

migrate();
