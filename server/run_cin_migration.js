import pool from './src/config/database.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Running CIN migration...');
    
    // Read the migration file
    const migrationPath = path.join(__dirname, 'migrations', 'add_cin_to_students.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    // Execute the migration
    await client.query(migrationSQL);
    
    console.log('✅ CIN migration completed successfully!');
    console.log('   - Added cin column to students table');
    console.log('   - Added unique constraint');
    console.log('   - Added format validation');
    console.log('   - Created index');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    
    // Check if column already exists
    if (error.message.includes('already exists')) {
      console.log('ℹ️  CIN column already exists, skipping migration');
    } else {
      throw error;
    }
  } finally {
    client.release();
    await pool.end();
  }
}

runMigration().catch(console.error);
