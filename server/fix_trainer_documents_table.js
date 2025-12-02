import pool from './src/config/database.js';

async function fixTrainerDocumentsTable() {
    const client = await pool.connect();

    try {
        console.log('Starting migration: Fix trainer_documents table...');

        // Check current foreign key
        const fkCheck = await client.query(`
      SELECT 
        conname as constraint_name,
        conrelid::regclass as table_name,
        confrelid::regclass as foreign_table
      FROM pg_constraint
      WHERE conrelid = 'trainer_documents'::regclass 
      AND contype = 'f'
      AND confrelid::regclass::text = 'users';
    `);

        if (fkCheck.rows.length > 0) {
            console.log('Found incorrect foreign key referencing users table');
            const constraintName = fkCheck.rows[0].constraint_name;

            // Drop the incorrect foreign key
            await client.query(`
        ALTER TABLE trainer_documents 
        DROP CONSTRAINT IF EXISTS ${constraintName};
      `);
            console.log(`✓ Dropped incorrect foreign key: ${constraintName}`);

            // Add correct foreign key to trainers table
            await client.query(`
        ALTER TABLE trainer_documents 
        ADD CONSTRAINT trainer_documents_trainer_id_fkey 
        FOREIGN KEY (trainer_id) 
        REFERENCES trainers(id) 
        ON DELETE CASCADE;
      `);
            console.log('✓ Added correct foreign key to trainers table');
        } else {
            console.log('✓ Foreign key is already correct or does not exist');
        }

        // Ensure columns exist with correct names
        await client.query(`
      DO $$ 
      BEGIN
        -- Check if is_visible column exists
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'trainer_documents' AND column_name = 'is_visible'
        ) THEN
          ALTER TABLE trainer_documents ADD COLUMN is_visible BOOLEAN DEFAULT TRUE;
        END IF;
        
        -- Check if is_downloadable column exists
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = 'trainer_documents' AND column_name = 'is_downloadable'
        ) THEN
          ALTER TABLE trainer_documents ADD COLUMN is_downloadable BOOLEAN DEFAULT TRUE;
        END IF;
      END $$;
    `);
        console.log('✓ Ensured visibility and downloadable columns exist');

        console.log('\n✅ Migration completed successfully!');
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

fixTrainerDocumentsTable();
