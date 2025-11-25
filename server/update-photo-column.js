import pool from './src/config/database.js';

const updatePhotoUrlColumn = async () => {
  const client = await pool.connect();
  
  try {
    console.log('Updating photo_url column to larger size...');
    
    // Alter the photo_url column to be larger (TEXT instead of VARCHAR(500))
    await client.query(`
      ALTER TABLE trainers 
      ALTER COLUMN photo_url TYPE TEXT
    `);
    
    console.log('✅ photo_url column updated to TEXT type');
    
    // Verify the change
    const tableInfo = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'trainers' AND column_name = 'photo_url'
    `);
    
    console.log('✅ Updated column info:');
    tableInfo.rows.forEach(row => {
      console.log(`   - ${row.column_name}: ${row.data_type}`);
    });
    
  } catch (error) {
    console.error('❌ Error updating column:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

updatePhotoUrlColumn()
  .then(() => {
    console.log('\n✅ Column update completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Update failed:', error);
    process.exit(1);
  });
