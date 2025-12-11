
import pool from './src/config/database.js';

const fixSchema = async () => {
  const client = await pool.connect();
  try {
    console.log('🔄 Starting schema fix for cv_downloads...');

    // 1. Rename download_at to downloaded_at if exists
    const checkDownloadAt = await client.query(`
      SELECT column_name FROM information_schema.columns 
      WHERE table_name = 'cv_downloads' AND column_name = 'download_at'
    `);
    if (checkDownloadAt.rows.length > 0) {
      console.log('📝 Renaming download_at to downloaded_at...');
      await client.query('ALTER TABLE cv_downloads RENAME COLUMN download_at TO downloaded_at');
    }

    // 2. Add downloader_id if missing
    const checkDownloaderId = await client.query(`
      SELECT column_name FROM information_schema.columns 
      WHERE table_name = 'cv_downloads' AND column_name = 'downloader_id'
    `);
    if (checkDownloaderId.rows.length === 0) {
      console.log('➕ Adding downloader_id column...');
      await client.query('ALTER TABLE cv_downloads ADD COLUMN downloader_id INTEGER REFERENCES users(id) ON DELETE SET NULL');
    }

    // 3. Ensure cv_type exists
    const checkCvType = await client.query(`
      SELECT column_name FROM information_schema.columns 
      WHERE table_name = 'cv_downloads' AND column_name = 'cv_type'
    `);
    if (checkCvType.rows.length === 0) {
      console.log('➕ Adding cv_type column...');
      await client.query('ALTER TABLE cv_downloads ADD COLUMN cv_type VARCHAR(50)');
    }

    console.log('✅ Schema fixed.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error fixing schema:', error);
    process.exit(1);
  } finally {
    client.release();
  }
};

fixSchema();
