import pool from './src/config/database.js';

async function checkCols() {
    try {
        const res = await pool.query("SELECT * FROM companies LIMIT 1");
        console.log("Columns:", Object.keys(res.rows[0] || {}));
    } catch (err) {
        console.error('Error:', err.message);
    } finally {
        process.exit();
    }
}

checkCols();
