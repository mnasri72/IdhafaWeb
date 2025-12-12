
import pool from './src/config/database.js';

const createCvDownloadsTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS cv_downloads (
        id SERIAL PRIMARY KEY,
        trainer_id INTEGER REFERENCES trainers(id) ON DELETE CASCADE,
        downloader_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        cv_type VARCHAR(50),
        downloaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ cv_downloads table created successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating cv_downloads table:', error);
    process.exit(1);
  }
};

createCvDownloadsTable();
