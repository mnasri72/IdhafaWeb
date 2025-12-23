import pool from './src/config/database.js';

const updateSchema = async () => {
    try {
        console.log('Updating users table CHECK constraint to include moderator role...');

        // 1. Drop existing check constraint if possible
        // Note: PostgreSQL constraint names can vary, but we can try to find it or just add a new one after removing the old if we know its name.
        // Actually, let's use a more robust way to handle the role column.

        // Let's find the constraint name first
        const constraintRes = await pool.query(`
            SELECT conname 
            FROM pg_constraint 
            WHERE conrelid = 'users'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%role%';
        `);

        for (const row of constraintRes.rows) {
            console.log(`Dropping constraint ${row.conname}...`);
            await pool.query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS ${row.conname}`);
        }

        // 2. Add the updated constraint
        await pool.query(`
            ALTER TABLE users ADD CONSTRAINT users_role_check 
            CHECK (role IN ('student', 'company', 'trainer', 'admin', 'moderator'))
        `);

        console.log('✅ Users table CHECK constraint updated successfully');
        process.exit(0);
    } catch (err) {
        console.error('❌ Error updating database schema:', err);
        process.exit(1);
    }
};

updateSchema();
