import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD
});

async function addPhotoUrlColumn() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Adding photo_url column to users table...');
    
    // Check if column already exists
    const checkColumn = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'photo_url'
    `);
    
    if (checkColumn.rows.length > 0) {
      console.log('✅ photo_url column already exists in users table');
      return;
    }
    
    // Add photo_url column to users table
    await client.query(`
      ALTER TABLE users 
      ADD COLUMN photo_url TEXT
    `);
    
    console.log('✅ Successfully added photo_url column to users table');
    
  } catch (error) {
    console.error('❌ Error adding photo_url column:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

addPhotoUrlColumn()
  .then(() => {
    console.log('✅ Migration completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  });
