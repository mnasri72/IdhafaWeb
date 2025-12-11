import pool from './src/config/database.js';

async function fixCredits() {
    try {
        const res = await pool.query("UPDATE companies SET credits = 50 WHERE credits IS NULL");
        console.log(`Updated ${res.rowCount} rows.`);
    } catch (err) {
        console.error('Error:', err.message);
    } finally {
        process.exit();
    }
}

fixCredits();
