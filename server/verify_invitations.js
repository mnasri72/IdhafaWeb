/**
 * Verify Invitations System
 * This script checks if invitations are properly stored and retrievable
 */

import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:idhafa2024@localhost:5432/idhafa',
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

async function verifyInvitations() {
  console.log('🔍 Verifying Invitations System...\n');

  try {
    // 1. Check if invitations table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'invitations'
      );
    `);

    if (!tableCheck.rows[0].exists) {
      console.log('❌ Invitations table does not exist!');
      return;
    }
    console.log('✅ Invitations table exists\n');

    // 2. Count total invitations
    const countResult = await pool.query('SELECT COUNT(*) as total FROM invitations');
    console.log(`📊 Total invitations in database: ${countResult.rows[0].total}\n`);

    // 3. Get all invitations with sender and receiver details
    const invitations = await pool.query(`
      SELECT 
        i.*,
        sender.first_name as sender_first_name,
        sender.last_name as sender_last_name,
        sender.email as sender_email,
        sender.role as sender_role,
        receiver.first_name as receiver_first_name,
        receiver.last_name as receiver_last_name,
        receiver.email as receiver_email,
        receiver.role as receiver_role,
        c.company_name
      FROM invitations i
      JOIN users sender ON i.sender_id = sender.id
      JOIN users receiver ON i.receiver_id = receiver.id
      LEFT JOIN companies c ON c.user_id = sender.id
      ORDER BY i.created_at DESC
      LIMIT 10
    `);

    if (invitations.rows.length > 0) {
      console.log('📧 Recent invitations:\n');
      invitations.rows.forEach((inv, index) => {
        console.log(`${index + 1}. Invitation #${inv.id}`);
        console.log(`   From: ${inv.company_name || `${inv.sender_first_name} ${inv.sender_last_name}`} (${inv.sender_role})`);
        console.log(`   To: ${inv.receiver_first_name} ${inv.receiver_last_name} (${inv.receiver_role})`);
        console.log(`   Status: ${inv.status}`);
        console.log(`   Message: "${inv.message}"`);
        console.log(`   Created: ${inv.created_at}`);
        console.log('');
      });
    } else {
      console.log('ℹ️  No invitations found in database\n');
    }

    // 4. Check for trainers
    const trainers = await pool.query(`
      SELECT u.id, u.first_name, u.last_name, u.email, t.id as trainer_id
      FROM users u
      JOIN trainers t ON t.user_id = u.id
      WHERE u.role = 'trainer'
      LIMIT 5
    `);

    console.log(`👨‍🏫 Found ${trainers.rows.length} trainers:\n`);
    trainers.rows.forEach((t, i) => {
      console.log(`${i + 1}. ${t.first_name} ${t.last_name} (User ID: ${t.id}, Trainer ID: ${t.trainer_id})`);
    });
    console.log('');

    // 5. Check for companies
    const companies = await pool.query(`
      SELECT u.id, u.first_name, u.last_name, u.email, c.company_name
      FROM users u
      JOIN companies c ON c.user_id = u.id
      WHERE u.role = 'company'
      LIMIT 5
    `);

    console.log(`🏢 Found ${companies.rows.length} companies:\n`);
    companies.rows.forEach((c, i) => {
      console.log(`${i + 1}. ${c.company_name || `${c.first_name} ${c.last_name}`} (User ID: ${c.id})`);
    });
    console.log('');

    // 6. For each trainer, check if they have invitations
    if (trainers.rows.length > 0) {
      console.log('🔍 Checking invitations for each trainer:\n');
      for (const trainer of trainers.rows) {
        const trainerInvitations = await pool.query(`
          SELECT i.*, 
                 sender.first_name as sender_first_name,
                 sender.last_name as sender_last_name,
                 c.company_name
          FROM invitations i
          JOIN users sender ON i.sender_id = sender.id
          LEFT JOIN companies c ON c.user_id = sender.id
          WHERE i.receiver_id = $1
          ORDER BY i.created_at DESC
        `, [trainer.id]);

        console.log(`   ${trainer.first_name} ${trainer.last_name}:`);
        if (trainerInvitations.rows.length > 0) {
          trainerInvitations.rows.forEach(inv => {
            console.log(`     - [${inv.status}] From: ${inv.company_name || `${inv.sender_first_name} ${inv.sender_last_name}`}`);
          });
        } else {
          console.log(`     - No invitations`);
        }
      }
    }

    console.log('\n✅ Verification complete!');

  } catch (error) {
    console.error('❌ Error during verification:', error);
  } finally {
    await pool.end();
  }
}

verifyInvitations();
