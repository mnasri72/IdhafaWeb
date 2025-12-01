import pool from './src/config/database.js';

async function check() {
    try {
        const res = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'trainers'");
        const columns = res.rows.map(r => r.column_name);
        console.log('Has cv_downloads:', columns.includes('cv_downloads'));
        console.log('Columns:', columns.join(', '));
    } catch (e) {
        console.error('Error checking schema:', e);
    } finally {
        process.exit(0);
    }
}
check();
