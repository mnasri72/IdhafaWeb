import pool from './src/config/database.js';

async function listUsers() {
    try {
        const res = await pool.query('SELECT email, role FROM users ORDER BY role, email');
        console.log('USER_LIST_START');
        console.log(JSON.stringify(res.rows));
        console.log('USER_LIST_END');
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

listUsers();
