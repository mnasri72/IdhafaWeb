import pool from './src/config/database.js';

const createDocumentsTable = async () => {
  try {
    console.log('Creating trainer_documents table...');

    // Drop table if exists to ensure clean state (optional, but good for dev)
    // await pool.query('DROP TABLE IF EXISTS trainer_documents');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS trainer_documents (
        id SERIAL PRIMARY KEY,
        trainer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type VARCHAR(50) NOT NULL CHECK (type IN ('cv_standard', 'cv_malek', 'badge_malek', 'diploma')),
        title VARCHAR(255),
        file_url VARCHAR(255) NOT NULL,
        is_visible BOOLEAN DEFAULT TRUE,
        is_downloadable BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('✅ trainer_documents table created successfully.');

    // Add indexes for performance
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_trainer_documents_trainer_id ON trainer_documents(trainer_id);
    `);

    console.log('✅ Indexes created.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating table:', error);
    process.exit(1);
  }
};

createDocumentsTable();
