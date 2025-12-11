
import pool from './src/config/database.js';
import dotenv from 'dotenv';
dotenv.config();

async function check() {
    try {
        const res = await pool.query("SELECT c.id, u.email, u.role, c.credits, c.statut_abonnement FROM companies c JOIN users u ON u.id = c.user_id WHERE u.email = 'souheilmnasri1@gmail.com'");
        console.log(JSON.stringify(res.rows, null, 2));
    } catch (e) { console.error(e); }
    pool.end();
}
check();
