import pool from './src/config/database.js';
import bcrypt from 'bcryptjs';

const createModerator = async () => {
    try {
        const email = 'moderator@idhafa.com';
        const rawPassword = 'Moderator1234@+';
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(rawPassword, salt);

        // Check if user already exists
        const existing = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

        if (existing.rows.length > 0) {
            console.log('Moderator user already exists. Updating password and role...');
            await pool.query(
                'UPDATE users SET password = $1, role = $2 WHERE email = $3',
                [hashedPassword, 'moderator', email]
            );
        } else {
            console.log('Creating new moderator user...');
            await pool.query(
                `INSERT INTO users (email, password, role, is_approved, first_name, last_name)
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [email, hashedPassword, 'moderator', true, 'Modal', 'Moderator']
            );
        }

        console.log('✅ Moderator account processed successfully');
        process.exit(0);
    } catch (err) {
        console.error('❌ Error processing moderator account:', err);
        process.exit(1);
    }
};

createModerator();
