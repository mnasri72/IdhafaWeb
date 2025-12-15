import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'idhafa_nour',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

async function checkConversations() {
  try {
    console.log('Checking conversations table...\n');
    
    // Check if table exists and has data
    const convResult = await pool.query('SELECT * FROM conversations');
    console.log(`Found ${convResult.rows.length} conversations:`);
    console.table(convResult.rows);
    
    if (convResult.rows.length === 0) {
      console.log('\n⚠️  No conversations found! This could mean:');
      console.log('   1. No invitations have been accepted yet');
      console.log('   2. The auto-creation logic failed');
      console.log('   3. The table exists but is empty\n');
    }
    
    // Check invitations to see which ones are accepted
    console.log('\nChecking accepted invitations...');
    const invResult = await pool.query(`
      SELECT 
        id, 
        sender_id, 
        receiver_id, 
        status, 
        created_at,
        responded_at
      FROM invitations 
      WHERE status = 'accepted'
      ORDER BY responded_at DESC
      LIMIT 10
    `);
    console.log(`\nFound ${invResult.rows.length} accepted invitations:`);
    console.table(invResult.rows);
    
  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    await pool.end();
  }
}

checkConversations();
