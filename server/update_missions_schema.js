import pool from './src/config/database.js';

const updateSchema = async () => {
  try {
    console.log('Altering missions table...');
    
    // 1. Make company_id nullable
    try {
      await pool.query('ALTER TABLE missions ALTER COLUMN company_id DROP NOT NULL');
      console.log('Made company_id nullable.');
    } catch (e) {
      console.log('Step 1 warning: ' + e.message);
    }

    // 2. Add trainer_id column
    try {
      await pool.query(`
        ALTER TABLE missions 
        ADD COLUMN IF NOT EXISTS trainer_id INTEGER REFERENCES trainers(id) ON DELETE CASCADE
      `);
      console.log('Added trainer_id column.');
    } catch (e) {
      console.error('Step 2 failed: ' + JSON.stringify(e, null, 2));
      throw e;
    }

    console.log('Schema update complete.');
    process.exit(0);
  } catch (error) {
    console.log('FINAL ERROR');
    process.exit(1);
  }
};

updateSchema();
