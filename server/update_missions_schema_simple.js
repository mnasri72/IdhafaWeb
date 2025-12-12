import pool from './src/config/database.js';

const updateSchema = async () => {
  try {
    console.log(`Connecting to DB: ${process.env.DB_NAME}`);
    
    // 1. Make company_id nullable
    try {
      await pool.query('ALTER TABLE missions ALTER COLUMN company_id DROP NOT NULL');
      console.log('Made company_id nullable.');
    } catch (e) {
      console.log('Step 1 info: ' + e.message);
    }

    // 2. Add trainer_id column (NO FK for now to avoid issues)
    try {
      await pool.query(`
        ALTER TABLE missions 
        ADD COLUMN IF NOT EXISTS trainer_id INTEGER
      `);
      console.log('Added trainer_id column.');
    } catch (e) {
      console.error('Step 2 failed: ' + e.message);
      throw e;
    }

    console.log('Schema update complete.');
    process.exit(0);
  } catch (error) {
    console.error('FINAL ERROR: ' + error.message);
    process.exit(1);
  }
};

updateSchema();
