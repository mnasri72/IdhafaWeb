import pool from './src/config/database.js';

const manualUpdate = async () => {
    try {
        // Update for user_id 3 (assuming this is the user from the dump)
        // Or update ALL trainers to have a test instagram
        const result = await pool.query(`
      UPDATE trainers 
      SET instagram = 'test_insta', whatsapp = '123456'
      WHERE user_id = 3
      RETURNING *
    `);

        console.log('Update result:', result.rows[0]);
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

manualUpdate();
