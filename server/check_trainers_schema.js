
import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const { Pool } = pg;
const pool = new Pool();

async function checkSchema() {
  try {
    console.log('Checking trainers table schema...');
    const res = await pool.query("SELECT column_name, data_type, column_default FROM information_schema.columns WHERE table_name = 'trainers'");
    console.log(res.rows);
  } catch (err) {
    console.error('Database error:', err);
  } finally {
    pool.end();
  }
}

checkSchema();
