import pool from './src/config/database.js';

async function checkAvailabilities() {
  try {
    console.log('🔍 Checking trainer_availabilities table...\n');
    
    // Check if table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'trainer_availabilities'
      );
    `);
    
    console.log('Table exists:', tableCheck.rows[0].exists);
    
    if (tableCheck.rows[0].exists) {
      // Show table structure
      const structure = await pool.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_name = 'trainer_availabilities'
        ORDER BY ordinal_position;
      `);
      
      console.log('\n📋 Table structure:');
      console.table(structure.rows);
      
      // Show constraints
      const constraints = await pool.query(`
        SELECT
          tc.constraint_name,
          tc.constraint_type,
          kcu.column_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
        WHERE tc.table_name = 'trainer_availabilities';
      `);
      
      console.log('\n🔒 Constraints:');
      console.table(constraints.rows);
      
      // Count records
      const count = await pool.query('SELECT COUNT(*) FROM trainer_availabilities');
      console.log('\n📊 Total records:', count.rows[0].count);
      
      // Show sample data
      const sample = await pool.query(`
        SELECT ta.*, u.first_name, u.last_name
        FROM trainer_availabilities ta
        JOIN users u ON ta.trainer_id = u.id
        ORDER BY ta.created_at DESC 
        LIMIT 10
      `);
      
      console.log('\n📝 Sample data (latest 10):');
      console.table(sample.rows);
    } else {
      console.log('\n❌ Table does not exist! Creating it...\n');
      
      await pool.query(`
        CREATE TABLE IF NOT EXISTS trainer_availabilities (
          id SERIAL PRIMARY KEY,
          trainer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          date DATE NOT NULL,
          available BOOLEAN NOT NULL,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW(),
          UNIQUE(trainer_id, date)
        );
      `);
      
      console.log('✅ Table created successfully!');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    process.exit(0);
  }
}

checkAvailabilities();
