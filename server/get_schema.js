import pool from './src/config/database.js';

async function getTrainingsSchema() {
    const result = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'trainings'");
    console.log('Trainings table columns:');
    console.log(result.rows.map(r => r.column_name).join('\n'));
    process.exit(0);
}

getTrainingsSchema();
