
import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const { Pool } = pg;
const pool = new Pool();

async function migrateTransactions() {
  try {
    console.log('Migrating credit_transactions table...');
    
    // Add trainer_id column
    await pool.query(`
      ALTER TABLE credit_transactions 
      ADD COLUMN IF NOT EXISTS trainer_id INTEGER REFERENCES trainers(id)
    `);
    console.log('Added trainer_id column.');
    
    // Make company_id nullable if it isn't already (usually foreign keys can be null unless specified)
    // We'll verify constraints later if needed, but adding a column is safe.
    
  } catch (err) {
    console.error('Migration error:', err);
  } finally {
    pool.end();
  }
}

migrateTransactions();
