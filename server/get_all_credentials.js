import pool from './src/config/database.js';

async function getAllCredentials() {
    try {
        const res = await pool.query('SELECT email, password, role FROM users ORDER BY role, email');
        console.log('ALL_USER_CREDENTIALS_START');
        res.rows.forEach(user => {
            console.log(`Email: ${user.email}, Password: ${user.password}, Role: ${user.role}`);
        });
        console.log('ALL_USER_CREDENTIALS_END');
        process.exit(0);
    } catch (err) {
        console.error('Error fetching credentials:', err);
        process.exit(1);
    }
}

getAllCredentials();