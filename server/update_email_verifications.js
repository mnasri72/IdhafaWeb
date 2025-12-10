import pool from './src/config/database.js';

const updateEmailVerificationsTable = async () => {
    console.log('🔌 Connecting to database...');

    try {
        console.log('Updating email_verifications table...');

        // Add missing columns
        await pool.query(`
            ALTER TABLE email_verifications 
            ADD COLUMN IF NOT EXISTS attempts INTEGER DEFAULT 0,
            ADD COLUMN IF NOT EXISTS max_attempts INTEGER DEFAULT 5,
            ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        `);

        console.log('✅ email_verifications table updated successfully.');
        console.log('  - Added attempts column');
        console.log('  - Added max_attempts column');
        console.log('  - Added updated_at column');

    } catch (err) {
        console.error('❌ Database error:', err);
    } finally {
        console.log('👋 Done.');
        process.exit();
    }
};

updateEmailVerificationsTable();
