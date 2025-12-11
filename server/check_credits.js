import pool from './src/config/database.js';

async function checkCredits() {
    try {
        const res = await pool.query("SELECT id, user_id, credits, statut_abonnement FROM companies");
        console.log(JSON.stringify(res.rows, null, 2));
    } catch (err) {
        console.error('Error:', err.message);
    } finally {
        process.exit();
    }
}

checkCredits();
