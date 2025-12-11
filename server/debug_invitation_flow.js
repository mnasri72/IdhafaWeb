import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'idhafa_db',
  password: 'admin',
  port: 5432,
});

async function debugInvitationFlow() {
  console.log('\n' + '='.repeat(80));
  console.log('🔍 DEBUGGING: Why trainer doesn\'t receive invitation');
  console.log('='.repeat(80) + '\n');

  try {
    // 1. Check all invitations in the system
    const allInvitations = await pool.query(`
      SELECT 
        i.id,
        i.sender_id,
        i.receiver_id,
        i.message,
        i.status,
        i.created_at,
        sender.email as sender_email,
        sender.role as sender_role,
        receiver.email as receiver_email,
        receiver.role as receiver_role,
        c.company_name,
        t.id as trainer_table_id
      FROM invitations i
      JOIN users sender ON i.sender_id = sender.id
      JOIN users receiver ON i.receiver_id = receiver.id
      LEFT JOIN companies c ON c.user_id = sender.id
      LEFT JOIN trainers t ON t.user_id = receiver.id
      ORDER BY i.created_at DESC
      LIMIT 10
    `);

    console.log(`📊 Total invitations in database: ${allInvitations.rows.length}\n`);

    if (allInvitations.rows.length === 0) {
      console.log('❌ NO INVITATIONS FOUND IN DATABASE!');
      console.log('\n💡 This means:');
      console.log('   1. Either no company has sent an invitation yet');
      console.log('   2. OR the invitation is failing to be created\n');
      console.log('📝 TO TEST:');
      console.log('   1. Log in as a company');
      console.log('   2. Go to /formateurs');
      console.log('   3. Click on a trainer');
      console.log('   4. Send an invitation');
      console.log('   5. Check server terminal for logs like:');
      console.log('      [Invite] 📨 NEW INVITATION REQUEST');
      console.log('      [Invite] ✅ SUCCESS! Invitation created\n');
    } else {
      console.log('✅ INVITATIONS FOUND! Let\'s analyze them:\n');
      console.log('-'.repeat(80));
      
      allInvitations.rows.forEach((inv, idx) => {
        console.log(`\n${idx + 1}. Invitation ID: ${inv.id}`);
        console.log(`   Created: ${inv.created_at}`);
        console.log(`   Status: ${inv.status}`);
        console.log(`   From: ${inv.company_name || inv.sender_email} (${inv.sender_role}, user_id: ${inv.sender_id})`);
        console.log(`   To: ${inv.receiver_email} (${inv.receiver_role}, user_id: ${inv.receiver_id})`);
        console.log(`   Trainer table ID: ${inv.trainer_table_id || 'N/A'}`);
        console.log(`   Message: "${inv.message?.substring(0, 60)}..."`);
        
        // Check if receiver is actually a trainer
        if (inv.receiver_role !== 'trainer') {
          console.log(`   ⚠️  WARNING: Receiver role is "${inv.receiver_role}" not "trainer"!`);
        }
        
        if (!inv.trainer_table_id) {
          console.log(`   ⚠️  WARNING: No trainer record found for this user!`);
        }
      });
      
      console.log('\n' + '-'.repeat(80));
      
      // 2. Check if trainers can see these invitations
      console.log('\n\n🔍 CHECKING: Can trainers fetch these invitations?\n');
      
      const trainerUsers = await pool.query(`
        SELECT u.id, u.email, u.role, t.id as trainer_id
        FROM users u
        JOIN trainers t ON t.user_id = u.id
        WHERE u.role = 'trainer'
        LIMIT 5
      `);
      
      console.log(`Found ${trainerUsers.rows.length} trainers in database:\n`);
      
      for (const trainer of trainerUsers.rows) {
        const invitationsForTrainer = await pool.query(`
          SELECT i.*, u.email as sender_email, c.company_name
          FROM invitations i
          JOIN users u ON i.sender_id = u.id
          LEFT JOIN companies c ON c.user_id = u.id
          WHERE i.receiver_id = $1
        `, [trainer.id]);
        
        console.log(`📧 ${trainer.email} (user_id: ${trainer.id}, trainer_id: ${trainer.trainer_id})`);
        console.log(`   Invitations: ${invitationsForTrainer.rows.length}`);
        
        if (invitationsForTrainer.rows.length > 0) {
          invitationsForTrainer.rows.forEach((inv, idx) => {
            console.log(`   ${idx + 1}. From ${inv.company_name || inv.sender_email} - Status: ${inv.status}`);
          });
        }
        console.log('');
      }
    }

    // 3. Check for user_id mismatches
    console.log('\n' + '='.repeat(80));
    console.log('🔍 CHECKING FOR COMMON ISSUES:');
    console.log('='.repeat(80) + '\n');

    const duplicateUsers = await pool.query(`
      SELECT email, COUNT(*) as count, array_agg(id) as user_ids, array_agg(role) as roles
      FROM users
      GROUP BY email
      HAVING COUNT(*) > 1
    `);

    if (duplicateUsers.rows.length > 0) {
      console.log('⚠️  FOUND DUPLICATE USER ACCOUNTS:');
      duplicateUsers.rows.forEach(dup => {
        console.log(`   Email: ${dup.email}`);
        console.log(`   User IDs: ${dup.user_ids.join(', ')}`);
        console.log(`   Roles: ${dup.roles.join(', ')}`);
        console.log(`   ⚠️  This could cause invitation routing issues!\n`);
      });
    } else {
      console.log('✅ No duplicate user accounts found');
    }

    console.log('\n' + '='.repeat(80));
    console.log('📋 SUMMARY:');
    console.log('='.repeat(80));
    console.log(`Total invitations in database: ${allInvitations.rows.length}`);
    console.log(`Total trainers in database: ${trainerUsers.rows.length}`);
    
    const invitationsToTrainers = allInvitations.rows.filter(inv => inv.receiver_role === 'trainer');
    console.log(`Invitations sent to trainers: ${invitationsToTrainers.length}`);
    
    if (allInvitations.rows.length > 0 && invitationsToTrainers.length === 0) {
      console.log('\n⚠️  PROBLEM DETECTED:');
      console.log('   Invitations exist but none are going to trainers!');
      console.log('   Check that companies are sending to correct trainer IDs');
    }
    
    console.log('\n' + '='.repeat(80) + '\n');

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error(error.stack);
  } finally {
    await pool.end();
  }
}

debugInvitationFlow();
