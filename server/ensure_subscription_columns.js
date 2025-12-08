import pool from './src/config/database.js';

async function ensureSubscriptionColumns() {
    const client = await pool.connect();

    try {
        console.log('Starting migration: Ensure subscription columns exist in users table...');

        // Add subscription_status column
        await client.query(`
            ALTER TABLE users ADD COLUMN IF NOT EXISTS subscription_status VARCHAR(50) DEFAULT 'free';
        `);
        console.log('✓ Checked/Added subscription_status column');

        // Add subscription_expires_at column
        await client.query(`
            ALTER TABLE users ADD COLUMN IF NOT EXISTS subscription_expires_at TIMESTAMP;
        `);
        console.log('✓ Checked/Added subscription_expires_at column');

        // Add free_consultations_used column
        await client.query(`
            ALTER TABLE users ADD COLUMN IF NOT EXISTS free_consultations_used INTEGER DEFAULT 0;
        `);
        console.log('✓ Checked/Added free_consultations_used column');

        console.log('\n✅ Migration completed successfully!');
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

ensureSubscriptionColumns();
