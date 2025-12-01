import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

const migrate = async () => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Add the column if it doesn't exist
        console.log('Adding specialties_details column...');
        await client.query(`
      ALTER TABLE trainers 
      ADD COLUMN IF NOT EXISTS specialties_details JSONB DEFAULT '[]'::jsonb;
    `);

        // 2. Populate the column with existing data
        console.log('Migrating existing specialties...');
        const trainers = await client.query('SELECT id, specialties FROM trainers');

        for (const trainer of trainers.rows) {
            if (trainer.specialties && Array.isArray(trainer.specialties)) {
                const details = trainer.specialties.map(s => ({
                    name: s,
                    visible: true
                }));

                await client.query(
                    'UPDATE trainers SET specialties_details = $1 WHERE id = $2',
                    [JSON.stringify(details), trainer.id]
                );
            }
        }

        await client.query('COMMIT');
        console.log('Migration completed successfully!');
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Migration failed:', error);
    } finally {
        client.release();
        pool.end();
    }
};

migrate();
