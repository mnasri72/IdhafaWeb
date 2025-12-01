import pool from './src/config/database.js';

const checkContent = async () => {
    try {
        const result = await pool.query(`
      SELECT user_id, instagram, facebook, linkedin, whatsapp 
      FROM trainers
    `);

        console.log('Trainers content:', JSON.stringify(result.rows, null, 2));
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

checkContent();
