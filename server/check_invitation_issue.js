/**
 * Check Specific Invitation Issue
 * Checking invitations for specific users
 */

import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  user: 'postgres',
  password: 'postgres',
  host: 'localhost',
  database: 'idhafa_nour',
  port: 5432
});

async function checkInvitations() {
  console.log('🔍 Checking invitation issue...\n');

  try {
    // 1. Find the company user
    console.log('1️⃣ Looking for company user: nourabdellaoui2018@gmail.com');
    const companyUser = await pool.query(`
      SELECT u.id, u.first_name, u.last_name, u.email, u.role, c.company_name
      FROM users u
      LEFT JOIN companies c ON c.user_id = u.id
      WHERE u.email = 'nourabdellaoui2018@gmail.com'
    `);

    if (companyUser.rows.length === 0) {
      console.log('❌ Company user not found!');
      return;
    }

    const company = companyUser.rows[0];
    console.log(`✅ Found company user:`);
    console.log(`   ID: ${company.id}`);
    console.log(`   Name: ${company.first_name} ${company.last_name}`);
    console.log(`   Email: ${company.email}`);
    console.log(`   Role: ${company.role}`);
    console.log(`   Company Name: ${company.company_name || 'N/A'}\n`);

    // 2. Find the trainer user
    console.log('2️⃣ Looking for trainer: nourelhouda.abdellaoui2023@gmail.com');
    const trainerUser = await pool.query(`
      SELECT u.id, u.first_name, u.last_name, u.email, u.role, t.id as trainer_id
      FROM users u
      LEFT JOIN trainers t ON t.user_id = u.id
      WHERE u.email = 'nourelhouda.abdellaoui2023@gmail.com'
    `);

    if (trainerUser.rows.length === 0) {
      console.log('❌ Trainer user not found!');
      return;
    }

    const trainer = trainerUser.rows[0];
    console.log(`✅ Found trainer user:`);
    console.log(`   User ID: ${trainer.id}`);
    console.log(`   Trainer ID: ${trainer.trainer_id}`);
    console.log(`   Name: ${trainer.first_name} ${trainer.last_name}`);
    console.log(`   Email: ${trainer.email}`);
    console.log(`   Role: ${trainer.role}\n`);

    // 3. Check for ANY invitations from this company
    console.log('3️⃣ Checking for invitations from this company...');
    const allFromCompany = await pool.query(`
      SELECT i.*, u.first_name as receiver_first_name, u.last_name as receiver_last_name, u.email as receiver_email
      FROM invitations i
      JOIN users u ON i.receiver_id = u.id
      WHERE i.sender_id = $1
      ORDER BY i.created_at DESC
    `, [company.id]);

    if (allFromCompany.rows.length > 0) {
      console.log(`✅ Found ${allFromCompany.rows.length} invitation(s) sent by this company:`);
      allFromCompany.rows.forEach((inv, index) => {
        console.log(`\n   Invitation #${index + 1}:`);
        console.log(`   - ID: ${inv.id}`);
        console.log(`   - To: ${inv.receiver_first_name} ${inv.receiver_last_name} (${inv.receiver_email})`);
        console.log(`   - Message: "${inv.message}"`);
        console.log(`   - Status: ${inv.status}`);
        console.log(`   - Created: ${inv.created_at}`);
      });
    } else {
      console.log('❌ No invitations sent by this company at all!\n');
      console.log('⚠️  This means the invitation creation failed or was never attempted.');
    }

    // 4. Check for invitations to this specific trainer
    console.log('\n4️⃣ Checking for invitations TO this specific trainer...');
    const toTrainer = await pool.query(`
      SELECT i.*, u.first_name as sender_first_name, u.last_name as sender_last_name, u.email as sender_email, c.company_name
      FROM invitations i
      JOIN users u ON i.sender_id = u.id
      LEFT JOIN companies c ON c.user_id = u.id
      WHERE i.receiver_id = $1
      ORDER BY i.created_at DESC
    `, [trainer.id]);

    if (toTrainer.rows.length > 0) {
      console.log(`✅ Found ${toTrainer.rows.length} invitation(s) received by this trainer:`);
      toTrainer.rows.forEach((inv, index) => {
        console.log(`\n   Invitation #${index + 1}:`);
        console.log(`   - ID: ${inv.id}`);
        console.log(`   - From: ${inv.company_name || `${inv.sender_first_name} ${inv.sender_last_name}`} (${inv.sender_email})`);
        console.log(`   - Message: "${inv.message}"`);
        console.log(`   - Status: ${inv.status}`);
        console.log(`   - Created: ${inv.created_at}`);
      });
    } else {
      console.log('❌ No invitations received by this trainer!\n');
    }

    // 5. Check for specific invitation between these two
    console.log('\n5️⃣ Checking for invitation FROM this company TO this trainer...');
    const specificInvitation = await pool.query(`
      SELECT * FROM invitations
      WHERE sender_id = $1 AND receiver_id = $2
    `, [company.id, trainer.id]);

    if (specificInvitation.rows.length > 0) {
      console.log('✅ Found specific invitation:');
      console.log(specificInvitation.rows[0]);
    } else {
      console.log('❌ NO invitation found from this company to this trainer!\n');
      console.log('🔧 DIAGNOSIS:');
      console.log('   The "Inviter" button did NOT create an invitation in the database.');
      console.log('\n📋 Possible causes:');
      console.log('   1. JavaScript error on the frontend (check browser console)');
      console.log('   2. API request failed (check Network tab in DevTools)');
      console.log('   3. Backend error (check server logs)');
      console.log('   4. Wrong trainer ID being sent');
      console.log('   5. Authentication issue');
    }

    console.log('\n' + '='.repeat(70));
    console.log('SUMMARY:');
    console.log('='.repeat(70));
    console.log(`Company User: ${company.email} (ID: ${company.id})`);
    console.log(`Trainer User: ${trainer.email} (User ID: ${trainer.id}, Trainer ID: ${trainer.trainer_id})`);
    console.log(`Invitations from company: ${allFromCompany.rows.length}`);
    console.log(`Invitations to trainer: ${toTrainer.rows.length}`);
    console.log(`Specific invitation exists: ${specificInvitation.rows.length > 0 ? 'YES ✅' : 'NO ❌'}`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

checkInvitations();
