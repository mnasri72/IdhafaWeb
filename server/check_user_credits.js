import pool from './src/config/database.js';

async function checkUser() {
    try {
        const res = await pool.query("SELECT id, email, credits, statut_abonnement FROM companies WHERE email LIKE '%kudimi.com%'");
        console.log(JSON.stringify(res.rows, null, 2));
    } catch (err) {
        console.error('Error:', err.message);
    } finally {
        process.exit();
    }
}

checkUser();
