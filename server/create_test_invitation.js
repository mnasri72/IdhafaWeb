/**
 * Create Test Invitation - Simple
 * Creates a test invitation from a company to a trainer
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

async function createTestInvitation() {
  console.log('🚀 Creating test invitation...\n');

  try {
    // Find a company user
    const company = await pool.query(`
      SELECT u.id, u.first_name, u.last_name, c.company_name
      FROM users u
      JOIN companies c ON c.user_id = u.id
      WHERE u.role = 'company'
      LIMIT 1
    `);

    if (company.rows.length === 0) {
      console.log('❌ No company found. Please create a company user first.');
      return;
    }

    const companyUser = company.rows[0];
    console.log(`✅ Found company: ${companyUser.company_name || `${companyUser.first_name} ${companyUser.last_name}`}`);
    console.log(`   User ID: ${companyUser.id}\n`);

    // Find a trainer user
    const trainer = await pool.query(`
      SELECT u.id, u.first_name, u.last_name, t.id as trainer_id
      FROM users u
      JOIN trainers t ON t.user_id = u.id
      WHERE u.role = 'trainer'
      LIMIT 1
    `);

    if (trainer.rows.length === 0) {
      console.log('❌ No trainer found. Please create a trainer user first.');
      return;
    }

    const trainerUser = trainer.rows[0];
    console.log(`✅ Found trainer: ${trainerUser.first_name} ${trainerUser.last_name}`);
    console.log(`   User ID: ${trainerUser.id}\n`);

    // Check if invitation already exists
    const existing = await pool.query(`
      SELECT id, status FROM invitations
      WHERE sender_id = $1 AND receiver_id = $2
    `, [companyUser.id, trainerUser.id]);

    if (existing.rows.length > 0) {
      console.log(`ℹ️  Invitation already exists (ID: ${existing.rows[0].id}, Status: ${existing.rows[0].status})`);
      console.log('   Deleting old invitation...\n');
      await pool.query('DELETE FROM invitations WHERE sender_id = $1 AND receiver_id = $2', 
        [companyUser.id, trainerUser.id]);
    }

    // Create new invitation
    const result = await pool.query(`
      INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
      VALUES ($1, $2, $3, 'pending', NOW())
      RETURNING *
    `, [
      companyUser.id,
      trainerUser.id,
      `Bonjour ${trainerUser.first_name}, nous sommes intéressés par vos services de formation. Pouvez-vous nous contacter pour discuter d'une éventuelle collaboration?`
    ]);

    console.log('✅ Invitation created successfully!');
    console.log(`   Invitation ID: ${result.rows[0].id}`);
    console.log(`   Status: ${result.rows[0].status}`);
    console.log(`   Message: "${result.rows[0].message}"\n`);

    // Verify it's retrievable
    const verify = await pool.query(`
      SELECT i.*, u.first_name, u.last_name, u.email, c.company_name
      FROM invitations i
      JOIN users u ON i.sender_id = u.id
      LEFT JOIN companies c ON c.user_id = u.id
      WHERE i.id = $1
    `, [result.rows[0].id]);

    console.log('✅ Verification successful - Invitation is retrievable:');
    const inv = verify.rows[0];
    console.log(`   From: ${inv.company_name || `${inv.first_name} ${inv.last_name}`}`);
    console.log(`   Email: ${inv.email}`);
    console.log(`   Status: ${inv.status}\n`);

    console.log('📋 To test in the UI:');
    console.log(`   1. Login as trainer: ${trainerUser.first_name} ${trainerUser.last_name}`);
    console.log(`   2. Go to your profile/dashboard`);
    console.log(`   3. Click "Invitations & Interactions" tab`);
    console.log(`   4. You should see the invitation from ${companyUser.company_name || companyUser.first_name}!\n`);

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

createTestInvitation();
