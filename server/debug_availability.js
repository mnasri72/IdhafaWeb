import pool from './src/config/database.js';

async function checkAvailabilityValues() {
  try {
    const result = await pool.query(`
      SELECT DISTINCT availability_status 
      FROM trainers 
      WHERE availability_status IS NOT NULL;
    `);
    console.log('Unique availability_status values in database:');
    result.rows.forEach(row => console.log(`- ${row.availability_status}`));

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkAvailabilityValues();
