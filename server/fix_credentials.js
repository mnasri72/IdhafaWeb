import pool from './src/config/database.js';
import bcrypt from 'bcryptjs';

async function fixCredentials() {
    try {
        const password = 'password123';
        const hashedPassword = await bcrypt.hash(password, 10);

        console.log('Resetting all passwords to:', password);

        // Update passwords
        await pool.query('UPDATE users SET password = $1', [hashedPassword]);

        // Approve all users
        await pool.query('UPDATE users SET is_approved = TRUE, is_verified = TRUE');

        console.log('All users approved and verified.');

        // List users
        const res = await pool.query('SELECT email, role FROM users ORDER BY role, email');

        console.log('\n--- AVAILABLE ACCOUNTS ---');
        res.rows.forEach(user => {
            console.log(`Email: ${user.email.padEnd(30)} | Role: ${user.role}`);
        });
        console.log('--------------------------');
        console.log(`\nUse password: ${password} for all accounts.`);

        process.exit(0);
    } catch (err) {
        console.error('Error fixing credentials:', err);
        process.exit(1);
    }
}

fixCredentials();
