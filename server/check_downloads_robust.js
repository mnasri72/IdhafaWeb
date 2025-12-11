
import pool from './src/config/database.js';

const checkDownloads = async () => {
  try {
    const res = await pool.query('SELECT * FROM cv_downloads');
    console.log(`✅ Total CV Downloads: ${res.rowCount}`);
    console.table(res.rows);
    
    // Also check trainers to see if we have the right ID
    const trainers = await pool.query('SELECT id, user_id FROM trainers LIMIT 5');
    console.log('first 5 trainers:', trainers.rows);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error checking downloads:', error);
    process.exit(1);
  }
};

checkDownloads();
