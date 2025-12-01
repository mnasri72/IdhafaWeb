import pool from './src/config/database.js';

async function checkUsers() {
    try {
        const res = await pool.query('SELECT id, email, role, is_approved, is_verified, created_at FROM users');
        console.log('Users found:', res.rows.length);
        console.log(JSON.stringify(res.rows, null, 2));
        process.exit(0);
    } catch (err) {
        console.error('Error querying users:', err);
        process.exit(1);
    }
}

checkUsers();
