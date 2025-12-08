import pool from './src/config/database.js';

const createEmailVerificationsTable = async () => {
    console.log('🔌 Connecting to database...');

    try {
        console.log('Creating email_verifications table...');

        await pool.query(`
            CREATE TABLE IF NOT EXISTS email_verifications (
                id SERIAL PRIMARY KEY,
                email VARCHAR(255) NOT NULL,
                code VARCHAR(6) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                expires_at TIMESTAMP NOT NULL,
                verified BOOLEAN DEFAULT FALSE
            )
        `);

        console.log('✅ email_verifications table created successfully.');

        // Create index for faster lookups
        await pool.query(`
            CREATE INDEX IF NOT EXISTS idx_email_verifications_email 
            ON email_verifications(email)
        `);

        await pool.query(`
            CREATE INDEX IF NOT EXISTS idx_email_verifications_code 
            ON email_verifications(code)
        `);

        console.log('✅ Indexes created successfully.');

    } catch (err) {
        console.error('❌ Database error:', err);
    } finally {
        console.log('👋 Done.');
        process.exit();
    }
};

createEmailVerificationsTable();
