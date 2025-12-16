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

async function debugConversations() {
  try {
    console.log('=== DEBUGGING CONVERSATIONS ===\n');
    
    // 1. Show all conversations
    const convs = await pool.query('SELECT * FROM conversations');
    console.log(`1. All conversations (${convs.rows.length}):`);
    console.table(convs.rows);
    
    if (convs.rows.length > 0) {
      const conv = convs.rows[0];
      console.log(`\n2. Checking conversation ID ${conv.id}:`);
      console.log(`   company_id: ${conv.company_id}`);
      console.log(`   trainer_id: ${conv.trainer_id}`);
      
      // 2. Find the trainer user_id
      const trainer = await pool.query('SELECT id, user_id FROM trainers WHERE id = $1', [conv.trainer_id]);
      console.log(`\n3. Trainer info for trainer_id ${conv.trainer_id}:`);
      console.table(trainer.rows);
      
      if (trainer.rows.length > 0) {
        const trainerUserId = trainer.rows[0].user_id;
        console.log(`\n4. The trainer should log in with user_id: ${trainerUserId}`);
        
        // Get user info
        const user = await pool.query('SELECT id, email, role FROM users WHERE id = $1', [trainerUserId]);
        console.log(`\n5. User info:`);
        console.table(user.rows);
      }
      
      // 3. Find the company user_id
      const company = await pool.query('SELECT id, user_id, company_name FROM companies WHERE id = $1', [conv.company_id]);
      console.log(`\n6. Company info for company_id ${conv.company_id}:`);
      console.table(company.rows);
    }
    
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await pool.end();
  }
}

debugConversations();
