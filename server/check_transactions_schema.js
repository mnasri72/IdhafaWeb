
import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const { Pool } = pg;
const pool = new Pool();

async function checkTable() {
  try {
    console.log('Checking credit_transactions table schema...');
    const result = await pool.query(
      "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'credit_transactions'"
    );
    console.log(result.rows);
  } catch (err) {
    console.error('Database error:', err);
  } finally {
    pool.end();
  }
}

checkTable();
