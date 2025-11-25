import pool from './src/config/database.js';

const addTrainerColumns = async () => {
  const client = await pool.connect();
  
  try {
    console.log('Checking if domaine column exists in trainers table...');
    
    // Check if domaine column exists
    const checkDomaine = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'trainers' AND column_name = 'domaine'
    `);
    
    if (checkDomaine.rows.length === 0) {
      console.log('❌ domaine column not found, adding it...');
      await client.query(`
        ALTER TABLE trainers ADD COLUMN domaine VARCHAR(255)
      `);
      console.log('✅ domaine column added');
    } else {
      console.log('✅ domaine column already exists');
    }
    
    // Check if mots_cles column exists
    const checkMotsCles = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'trainers' AND column_name = 'mots_cles'
    `);
    
    if (checkMotsCles.rows.length === 0) {
      console.log('❌ mots_cles column not found, adding it...');
      await client.query(`
        ALTER TABLE trainers ADD COLUMN mots_cles TEXT[]
      `);
      console.log('✅ mots_cles column added');
    } else {
      console.log('✅ mots_cles column already exists');
    }
    
    // Verify the changes
    const tableInfo = await client.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'trainers'
      ORDER BY ordinal_position
    `);
    
    console.log('\n✅ Current trainers table schema:');
    tableInfo.rows.forEach(row => {
      console.log(`   - ${row.column_name}: ${row.data_type}`);
    });
    
  } catch (error) {
    console.error('❌ Error adding columns:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

addTrainerColumns()
  .then(() => {
    console.log('\n✅ Migration completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  });
