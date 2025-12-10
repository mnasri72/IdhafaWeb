// Test script to verify invitation display in trainer space
import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'idhafa_db',
  password: 'admin',
  port: 5432,
});

async function testInvitationFlow() {
  try {
    console.log('\n' + '='.repeat(70));
    console.log('TESTING INVITATION SYSTEM - TRAINER VIEW');
    console.log('='.repeat(70) + '\n');

    // 1. Check if invitations table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'invitations'
      );
    `);
    
    console.log('✅ Invitations table exists:', tableCheck.rows[0].exists);

    if (!tableCheck.rows[0].exists) {
      console.log('\n❌ Invitations table not found. Creating it...');
      await pool.query(`
        CREATE TABLE IF NOT EXISTS invitations (
          id SERIAL PRIMARY KEY,
          sender_id INTEGER NOT NULL,
          receiver_id INTEGER NOT NULL,
          message TEXT,
          status VARCHAR(20) DEFAULT 'pending',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          responded_at TIMESTAMP,
          FOREIGN KEY (sender_id) REFERENCES users(id),
          FOREIGN KEY (receiver_id) REFERENCES users(id)
        );
      `);
      console.log('✅ Invitations table created!');
    }

    // 2. Count total invitations
    const countResult = await pool.query('SELECT COUNT(*) as total FROM invitations');
    console.log(`\n📊 Total invitations in database: ${countResult.rows[0].total}`);

    // 3. Get a sample trainer
    const trainerResult = await pool.query(`
      SELECT u.id, u.first_name, u.last_name, u.email, t.id as trainer_id
      FROM users u
      JOIN trainers t ON t.user_id = u.id
      WHERE u.role = 'trainer'
      LIMIT 1
    `);

    if (trainerResult.rows.length === 0) {
      console.log('\n⚠️  No trainers found in database');
      return;
    }

    const trainer = trainerResult.rows[0];
    console.log(`\n👤 Test Trainer: ${trainer.first_name} ${trainer.last_name} (${trainer.email})`);
    console.log(`   User ID: ${trainer.id}`);

    // 4. Check invitations for this trainer (exactly as the backend does)
    console.log(`\n🔍 Fetching invitations for trainer (user_id: ${trainer.id})...`);
    
    const invitationsQuery = `
      SELECT i.*, u.first_name, u.last_name, u.email, c.company_name
      FROM invitations i
      JOIN users u ON i.sender_id = u.id
      LEFT JOIN companies c ON c.user_id = u.id
      WHERE i.receiver_id = $1
      ORDER BY i.created_at DESC
      LIMIT 50
    `;

    const invitations = await pool.query(invitationsQuery, [trainer.id]);
    
    console.log(`\n📧 Invitations found: ${invitations.rows.length}`);

    if (invitations.rows.length > 0) {
      console.log('\n' + '-'.repeat(70));
      console.log('INVITATIONS THAT WILL BE DISPLAYED:');
      console.log('-'.repeat(70));
      
      invitations.rows.forEach((inv, index) => {
        const senderName = inv.company_name || `${inv.first_name} ${inv.last_name}`;
        console.log(`\n${index + 1}. FROM: ${senderName}`);
        console.log(`   Email: ${inv.email}`);
        console.log(`   Status: ${inv.status}`);
        console.log(`   Message: "${inv.message?.substring(0, 80)}${inv.message?.length > 80 ? '...' : ''}"`);
        console.log(`   Created: ${inv.created_at}`);
      });
      console.log('\n' + '-'.repeat(70));
    } else {
      console.log('\n⚠️  No invitations found for this trainer.');
      
      // 5. Let's check if there are ANY invitations and where they're pointing
      const allInvs = await pool.query(`
        SELECT i.*, 
               sender.email as sender_email, 
               receiver.email as receiver_email,
               c.company_name
        FROM invitations i
        JOIN users sender ON i.sender_id = sender.id
        JOIN users receiver ON i.receiver_id = receiver.id
        LEFT JOIN companies c ON c.user_id = sender.id
        LIMIT 10
      `);
      
      if (allInvs.rows.length > 0) {
        console.log('\n📋 Sample of ALL invitations in database:');
        console.log('-'.repeat(70));
        allInvs.rows.forEach((inv, idx) => {
          console.log(`\n${idx + 1}. ID: ${inv.id}`);
          console.log(`   From: ${inv.company_name || inv.sender_email} → To: ${inv.receiver_email}`);
          console.log(`   Status: ${inv.status}`);
          console.log(`   Message: "${inv.message?.substring(0, 50)}..."`);
        });
        console.log('\n' + '-'.repeat(70));
        console.log('\n💡 TIP: These invitations exist, but they may be for different trainers.');
        console.log('   Make sure the company is sending invitations to the correct trainer ID.');
      } else {
        console.log('\n📭 Database is empty - no invitations exist yet.');
        console.log('\n💡 TO CREATE A TEST INVITATION:');
        console.log('   1. Log in as a company user');
        console.log('   2. Go to /formateurs page');
        console.log('   3. Click on a trainer');
        console.log('   4. Click "Envoyer une invitation"');
        console.log('   5. Write a message and send');
      }
    }

    console.log('\n' + '='.repeat(70));
    console.log('✅ TEST COMPLETE');
    console.log('='.repeat(70) + '\n');

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error(error);
  } finally {
    await pool.end();
  }
}

testInvitationFlow();
