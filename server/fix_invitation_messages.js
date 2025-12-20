// Fix existing accepted invitations that don't have their invitation message in chat
import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';
dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'idhafa_nour',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres'
});

async function fixMissingInvitationMessages() {
  try {
    console.log('🔍 Finding accepted invitations with missing messages...');
    
    // Find all accepted invitations
    const invitations = await pool.query(`
      SELECT i.id, i.sender_id, i.receiver_id, i.message, c.id as conversation_id
      FROM invitations i
      JOIN trainers t ON i.receiver_id = t.user_id
      JOIN conversations c ON c.trainer_id = t.id
      JOIN companies comp ON c.company_id = comp.id
      WHERE i.status = 'accepted'
        AND i.sender_id = comp.user_id
    `);
    
    console.log(`📊 Found ${invitations.rows.length} accepted invitations with conversations`);
    
    for (const inv of invitations.rows) {
      // Check if this conversation already has the invitation message
      const existingMessages = await pool.query(
        `SELECT COUNT(*) as count FROM messages 
         WHERE conversation_id = $1`,
        [inv.conversation_id]
      );
      
      const messageCount = parseInt(existingMessages.rows[0].count);
      
      if (messageCount === 0) {
        // No messages yet - insert the invitation message
        await pool.query(
          `INSERT INTO messages (conversation_id, sender_id, content)
           VALUES ($1, $2, $3)`,
          [inv.conversation_id, inv.sender_id, inv.message]
        );
        console.log(`✅ Inserted invitation message for conversation ${inv.conversation_id}`);
      } else {
        console.log(`⏭️  Conversation ${inv.conversation_id} already has ${messageCount} message(s), skipping`);
      }
    }
    
    console.log('\n✨ Done! All accepted invitations now have their invitation message in chat.');
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

fixMissingInvitationMessages();
