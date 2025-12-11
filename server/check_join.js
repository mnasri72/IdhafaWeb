import pool from './src/config/database.js';

async function checkUser() {
    try {
        const res = await pool.query(`
      SELECT c.id, u.email, c.credits, c.statut_abonnement 
      FROM companies c
      JOIN users u ON c.user_id = u.id
      WHERE u.email LIKE '%kudimi.com%'
    `);
        console.log(JSON.stringify(res.rows, null, 2));
    } catch (err) {
        console.error('Error:', err.message);
    } finally {
        process.exit();
    }
}

checkUser();
