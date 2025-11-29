import pool from './src/config/database.js';

const checkDuplicates = async () => {
    try {
        const result = await pool.query(`
      SELECT user_id, COUNT(*) 
      FROM trainers 
      GROUP BY user_id 
      HAVING COUNT(*) > 1
    `);

        if (result.rows.length > 0) {
            console.log('Duplicates found:', result.rows);
        } else {
            console.log('No duplicates found.');
        }
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

checkDuplicates();
