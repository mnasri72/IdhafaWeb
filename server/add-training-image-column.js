import pool from './src/config/database.js';

const addImageColumn = async () => {
  const client = await pool.connect();
  
  try {
    console.log('Adding image_url column to trainings table...');
    
    // Check if column already exists
    const checkColumn = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'trainings' AND column_name = 'image_url'
    `);
    
    if (checkColumn.rows.length > 0) {
      console.log('✓ Column image_url already exists');
      return;
    }
    
    // Add the column as TEXT to support large base64 images
    await client.query(`
      ALTER TABLE trainings
      ADD COLUMN image_url TEXT
    `);
    
    console.log('✓ Successfully added image_url column to trainings table');
    
  } catch (error) {
    console.error('❌ Error adding image_url column:', error);
    process.exit(1);
  } finally {
    client.release();
    process.exit(0);
  }
};

addImageColumn();
