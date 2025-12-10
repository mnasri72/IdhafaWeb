/**
 * Create Test Invitation Data - Simplified Version
 * This script creates sample invitations using existing users
 */

import pool from './src/config/database.js';
import bcrypt from 'bcryptjs';

async function createTestData() {
  console.log('🚀 Creating test invitation data...\n');

  try {
    // First, let's check what users exist
    console.log('1️⃣ Checking existing users...');
    const users = await pool.query(`
      SELECT u.id, u.email, u.role, u.first_name, u.last_name,
             t.id as trainer_id, c.id as company_id
      FROM users u
      LEFT JOIN trainers t ON u.id = t.user_id
      LEFT JOIN companies c ON u.id = c.user_id
      WHERE u.role IN ('trainer', 'company')
      ORDER BY u.role, u.id
      LIMIT 5
    `);

    console.log(`   Found ${users.rows.length} users:\n`);
    users.rows.forEach(u => {
      console.log(`   - ${u.email} (${u.role}) - ${u.first_name} ${u.last_name}`);
      if (u.role === 'trainer' && u.trainer_id) {
        console.log(`     → Trainer ID: ${u.trainer_id}`);
      }
      if (u.role === 'company' && u.company_id) {
        console.log(`     → Company ID: ${u.company_id}`);
      }
    });

    // Find the first trainer and company
    const trainer = users.rows.find(u => u.role === 'trainer' && u.trainer_id);
    const company = users.rows.find(u => u.role === 'company' && u.company_id);

    if (!trainer) {
      console.log('\n❌ No trainer found! Please create a trainer user first.');
      return;
    }

    if (!company) {
      console.log('\n❌ No company found! Please create a company user first.');
      return;
    }

    console.log(`\n2️⃣ Using:`);
    console.log(`   Company: ${company.email} (User ID: ${company.id})`);
    console.log(`   Trainer: ${trainer.email} (User ID: ${trainer.id})\n`);

    // Check if invitation already exists
    const existingInv = await pool.query(`
      SELECT COUNT(*) as count
      FROM invitations
      WHERE sender_id = $1 AND receiver_id = $2
    `, [company.id, trainer.id]);

    if (parseInt(existingInv.rows[0].count) > 0) {
      console.log(`3️⃣ Invitations already exist between these users.`);
      console.log(`   Deleting old invitations to create fresh ones...\n`);
      
      await pool.query(`
        DELETE FROM invitations
        WHERE sender_id = $1 AND receiver_id = $2
      `, [company.id, trainer.id]);
    }

    // 3. Create sample invitations
    console.log('4️⃣ Creating sample invitations...\n');
    
    // Invitation 1: Pending
    const inv1 = await pool.query(`
      INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
      VALUES ($1, $2, $3, 'pending', NOW() - INTERVAL '2 days')
      RETURNING id, status, message
    `, [
      company.id,
      trainer.id,
      'Bonjour, nous serions ravis de collaborer avec vous pour former notre équipe en développement web. Seriez-vous disponible pour une mission de 3 jours le mois prochain ?'
    ]);

    console.log(`   ✅ Invitation 1 (${inv1.rows[0].status}): "${inv1.rows[0].message.substring(0, 50)}..."`);

    // Invitation 2: Another pending
    const inv2 = await pool.query(`
      INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
      VALUES ($1, $2, $3, 'pending', NOW() - INTERVAL '5 days')
      RETURNING id, status, message
    `, [
      company.id,
      trainer.id,
      'Nous cherchons un formateur React pour une session intensive. Votre profil correspond parfaitement à nos besoins. Pouvons-nous discuter des détails ?'
    ]);

    console.log(`   ✅ Invitation 2 (${inv2.rows[0].status}): "${inv2.rows[0].message.substring(0, 50)}..."`);

    // Invitation 3: Accepted
    const inv3 = await pool.query(`
      INSERT INTO invitations (sender_id, receiver_id, message, status, created_at, responded_at)
      VALUES ($1, $2, $3, 'accepted', NOW() - INTERVAL '10 days', NOW() - INTERVAL '9 days')
      RETURNING id, status, message
    `, [
      company.id,
      trainer.id,
      'Formation Python pour notre équipe - 5 jours début décembre. Merci d\'avoir accepté notre collaboration !'
    ]);

    console.log(`   ✅ Invitation 3 (${inv3.rows[0].status}): "${inv3.rows[0].message.substring(0, 50)}..."`);

    // Invitation 4: Rejected
    const inv4 = await pool.query(`
      INSERT INTO invitations (sender_id, receiver_id, message, status, created_at, responded_at)
      VALUES ($1, $2, $3, 'rejected', NOW() - INTERVAL '15 days', NOW() - INTERVAL '14 days')
      RETURNING id, status, message
    `, [
      company.id,
      trainer.id,
      'Formation express en 2 jours - urgent. Budget limité mais bonne opportunité de visibilité.'
    ]);

    console.log(`   ✅ Invitation 4 (${inv4.rows[0].status}): "${inv4.rows[0].message.substring(0, 50)}..."`);

    console.log('\n✅ Test invitations created successfully!\n');
    console.log('📝 To test the invitation system:\n');
    console.log(`   1. Login as trainer: ${trainer.email}`);
    console.log('   2. Go to http://localhost:5173/profile/trainer');
    console.log('   3. Click "Invitations & Interactions" tab');
    console.log('   4. You should see 2 pending invitations, 1 accepted, and 1 rejected!\n');
    console.log('   5. Try accepting or rejecting the pending invitations\n');

  } catch (error) {
    console.error('❌ Error creating test data:', error.message);
    console.error('Full error:', error);
  } finally {
    await pool.end();
  }
}

createTestData();
