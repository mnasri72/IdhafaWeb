import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { Pool } = pg;

// Load environment variables
dotenv.config({ path: path.join(__dirname, 'src', '.env') });

// Fallback
if (!process.env.DB_HOST) {
  dotenv.config();
}

console.log('Connecting to DB:', {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  db: process.env.DB_NAME
});

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

async function runMigration() {
  try {
    console.log('Adding new privacy columns to trainer_privacy_settings...');
    
    // Add columns if they don't exist
    await pool.query(`
      ALTER TABLE trainer_privacy_settings
      ADD COLUMN IF NOT EXISTS show_years_experience BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS show_professional_status BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS show_city BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS show_domain_focus BOOLEAN DEFAULT TRUE;
    `);

    console.log('Migration completed successfully.');
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    try {
        await pool.end();
    } catch(e) {
        // ignore
    }
  }
}

runMigration();
