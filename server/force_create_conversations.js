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

async function forceCreateConversations() {
  try {
    console.log('🔧 FORCE CREATING CONVERSATIONS FOR ACCEPTED INVITATIONS\n');
    
    // Get all accepted invitations
    const acceptedInvitations = await pool.query(`
      SELECT 
        i.id as invitation_id,
        i.sender_id as company_user_id,
        i.receiver_id as trainer_user_id,
        i.created_at,
        i.responded_at
      FROM invitations i
      WHERE i.status = 'accepted'
      ORDER BY i.responded_at DESC
    `);
    
    console.log(`Found ${acceptedInvitations.rows.length} accepted invitations\n`);
    
    let created = 0;
    let alreadyExists = 0;
    let errors = 0;
    
    for (const invitation of acceptedInvitations.rows) {
      console.log(`\n--- Processing invitation ${invitation.invitation_id} ---`);
      console.log(`Company user_id: ${invitation.company_user_id}`);
      console.log(`Trainer user_id: ${invitation.trainer_user_id}`);
      
      try {
        // Get company_id from company user_id
        const companyResult = await pool.query(
          'SELECT id FROM companies WHERE user_id = $1',
          [invitation.company_user_id]
        );
        
        if (companyResult.rows.length === 0) {
          console.log(`❌ No company found for user_id ${invitation.company_user_id}`);
          errors++;
          continue;
        }
        
        const companyId = companyResult.rows[0].id;
        console.log(`Found company_id: ${companyId}`);
        
        // Get trainer_id from trainer user_id
        const trainerResult = await pool.query(
          'SELECT id FROM trainers WHERE user_id = $1',
          [invitation.trainer_user_id]
        );
        
        if (trainerResult.rows.length === 0) {
          console.log(`❌ No trainer found for user_id ${invitation.trainer_user_id}`);
          errors++;
          continue;
        }
        
        const trainerId = trainerResult.rows[0].id;
        console.log(`Found trainer_id: ${trainerId}`);
        
        // Check if conversation already exists
        const existingConv = await pool.query(
          'SELECT id FROM conversations WHERE company_id = $1 AND trainer_id = $2',
          [companyId, trainerId]
        );
        
        if (existingConv.rows.length > 0) {
          console.log(`✓ Conversation already exists (id: ${existingConv.rows[0].id})`);
          alreadyExists++;
        } else {
          // Create new conversation
          const newConv = await pool.query(`
            INSERT INTO conversations (company_id, trainer_id)
            VALUES ($1, $2)
            RETURNING id
          `, [companyId, trainerId]);
          
          console.log(`✅ Created conversation (id: ${newConv.rows[0].id})`);
          created++;
        }
        
      } catch (err) {
        console.error(`❌ Error processing invitation ${invitation.invitation_id}:`, err.message);
        errors++;
      }
    }
    
    console.log(`\n\n=== SUMMARY ===`);
    console.log(`✅ Conversations created: ${created}`);
    console.log(`✓ Already existed: ${alreadyExists}`);
    console.log(`❌ Errors: ${errors}`);
    console.log(`Total processed: ${acceptedInvitations.rows.length}`);
    
  } catch (err) {
    console.error('Fatal error:', err);
  } finally {
    await pool.end();
  }
}

forceCreateConversations();
