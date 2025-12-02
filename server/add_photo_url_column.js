import pool from './src/config/database.js';

async function addPhotoUrlColumn() {
    const client = await pool.connect();

    try {
        console.log('Starting migration: Add photo_url column to users table...');

        // Add photo_url column to users table
        await client.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_url TEXT;
    `);
        console.log('✓ Added photo_url column to users table');

        // Copy existing photo URLs from trainers table to users table
        const result = await client.query(`
      UPDATE users u
      SET photo_url = t.photo_url
      FROM trainers t
      WHERE u.id = t.user_id AND t.photo_url IS NOT NULL AND u.photo_url IS NULL
      RETURNING u.id;
    `);
        console.log(`✓ Migrated ${result.rowCount} photo URLs from trainers to users`);

        // Create an index for better performance
        await client.query(`
      CREATE INDEX IF NOT EXISTS idx_users_photo_url ON users(photo_url) WHERE photo_url IS NOT NULL;
    `);
        console.log('✓ Created index on photo_url column');

        console.log('\n✅ Migration completed successfully!');
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

addPhotoUrlColumn();
