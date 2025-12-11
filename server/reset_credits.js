import pool from './src/config/database.js';

async function resetCredits() {
    try {
        const res = await pool.query("UPDATE companies SET credits = 50 WHERE credits < 10 OR credits IS NULL");
        console.log(`Reset ${res.rowCount} companies to 50 credits.`);
    } catch (err) {
        console.error('Error:', err.message);
    } finally {
        process.exit();
    }
}

resetCredits();
