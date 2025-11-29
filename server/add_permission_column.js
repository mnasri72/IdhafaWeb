
const pool = require('./src/config/database.js');

async function runMigration() {
    const client = await pool.connect();
    try {
        console.log('Adding can_create_trainings column to trainers table...');
        await client.query(`
      ALTER TABLE trainers 
      ADD COLUMN IF NOT EXISTS can_create_trainings BOOLEAN DEFAULT TRUE;
    `);
        console.log('Column added successfully.');
    } catch (err) {
        console.error('Error adding column:', err);
    } finally {
        client.release();
        process.exit();
    }
}

runMigration();
