import pool from './src/config/database.js';

const fixImageColumn = async () => {
  const client = await pool.connect();
  
  try {
    console.log('Checking trainings table structure...');
    
    // Check current column definition
    const checkColumn = await client.query(`
      SELECT column_name, data_type, character_maximum_length
      FROM information_schema.columns 
      WHERE table_name = 'trainings' AND column_name = 'image_url'
    `);
    
    if (checkColumn.rows.length === 0) {
      console.log('❌ Column image_url does not exist');
      console.log('Adding column...');
      await client.query(`ALTER TABLE trainings ADD COLUMN image_url TEXT`);
      console.log('✓ Column added successfully');
    } else {
      const col = checkColumn.rows[0];
      console.log(`Current column: ${col.column_name} - ${col.data_type}${col.character_maximum_length ? `(${col.character_maximum_length})` : ''}`);
      
      if (col.data_type === 'character varying' && col.character_maximum_length < 1000) {
        console.log('⚠️  Column is VARCHAR, converting to TEXT...');
        await client.query(`ALTER TABLE trainings ALTER COLUMN image_url TYPE TEXT`);
        console.log('✓ Column converted to TEXT successfully');
      } else if (col.data_type === 'text') {
        console.log('✓ Column is already TEXT');
      }
    }
    
    // List all columns in trainings table
    const allColumns = await client.query(`
      SELECT column_name, data_type
      FROM information_schema.columns 
      WHERE table_name = 'trainings'
      ORDER BY ordinal_position
    `);
    
    console.log('\nAll columns in trainings table:');
    allColumns.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type}`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  } finally {
    client.release();
    process.exit(0);
  }
};

fixImageColumn();
