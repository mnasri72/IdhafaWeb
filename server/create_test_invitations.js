/**
 * Create Test Invitation Data
 * This script creates sample company and trainer users, then creates invitation data
 * to demonstrate the invitation workflow
 */

import pool from './src/config/database.js';
import bcrypt from 'bcryptjs';

async function createTestData() {
  console.log('🚀 Creating test data for invitation system...\n');

  try {
    // 1. Create a test company user
    console.log('1️⃣ Creating test company user...');
    const companyPassword = await bcrypt.hash('company123', 10);
    
    const companyUserResult = await pool.query(`
      INSERT INTO users (email, password, role, first_name, last_name, phone, is_verified, is_approved)
      VALUES ($1, $2, 'company', $3, $4, $5, TRUE, TRUE)
      ON CONFLICT (email) DO UPDATE SET 
        is_verified = TRUE, 
        is_approved = TRUE
      RETURNING id, email
    `, ['testcompany@idhafa.com', companyPassword, 'Test', 'Company', '+216 71 111 222']);

    const companyUserId = companyUserResult.rows[0].id;
    console.log(`   ✅ Company user created: ${companyUserResult.rows[0].email} (ID: ${companyUserId})`);

    // 2. Create company profile
    console.log('2️⃣ Creating company profile...');
    
    // First try to insert, if conflict then select existing
    await pool.query(`
      INSERT INTO companies (
        user_id, company_name, fiscal_id, domain, 
        address_1, phone_1, email_1, 
        statut_abonnement, communications_restantes_formateur
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (user_id) DO NOTHING
    `, [
      companyUserId,
      'Test Company Solutions',
      'TEST123456',
      'Technology',
      'Avenue de la République, Tunis',
      '+216 71 111 222',
      'testcompany@idhafa.com',
      'Test Gratuit',
      10 // 10 communications remaining
    ]);

    // Now select the company
    const companyResult = await pool.query(
      'SELECT id, company_name FROM companies WHERE user_id = $1',
      [companyUserId]
    );

    const companyId = companyResult.rows[0].id;
    console.log(`   ✅ Company profile created: ${companyResult.rows[0].company_name} (ID: ${companyId})\n`);

    // 3. Create a test trainer user
    console.log('3️⃣ Creating test trainer user...');
    const trainerPassword = await bcrypt.hash('trainer123', 10);
    
    const trainerUserResult = await pool.query(`
      INSERT INTO users (email, password, role, first_name, last_name, phone, is_verified, is_approved)
      VALUES ($1, $2, 'trainer', $3, $4, $5, TRUE, TRUE)
      ON CONFLICT (email) DO UPDATE SET 
        is_verified = TRUE, 
        is_approved = TRUE
      RETURNING id, email, first_name, last_name
    `, ['testtrainer@idhafa.com', trainerPassword, 'Ahmed', 'Tounsi', '+216 98 111 222']);

    const trainerUserId = trainerUserResult.rows[0].id;
    console.log(`   ✅ Trainer user created: ${trainerUserResult.rows[0].first_name} ${trainerUserResult.rows[0].last_name} (${trainerUserResult.rows[0].email}, ID: ${trainerUserId})`);

    // 4. Create trainer profile
    console.log('4️⃣ Creating trainer profile...');
    
    await pool.query(`
      INSERT INTO trainers (
        user_id, specialties, domaine, hourly_rate, 
        availability_status, intervention_count, rating
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (user_id) DO NOTHING
    `, [
      trainerUserId,
      ['React', 'Node.js', 'Python', 'JavaScript'],
      'Développement Web',
      150.00,
      'available',
      15,
      4.7
    ]);

    // Now select the trainer
    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [trainerUserId]
    );

    const trainerId = trainerResult.rows[0].id;
    console.log(`   ✅ Trainer profile created (ID: ${trainerId})\n`);

    // 5. Create sample invitations
    console.log('5️⃣ Creating sample invitations...');
    
    // Invitation 1: Pending
    const inv1 = await pool.query(`
      INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
      VALUES ($1, $2, $3, 'pending', NOW() - INTERVAL '2 days')
      ON CONFLICT DO NOTHING
      RETURNING id
    `, [
      companyUserId,
      trainerUserId,
      'Bonjour Ahmed, nous serions ravis de collaborer avec vous pour former notre équipe en développement web. Seriez-vous disponible pour une mission de 3 jours le mois prochain ?'
    ]);

    if (inv1.rows.length > 0) {
      console.log(`   ✅ Pending invitation created (ID: ${inv1.rows[0].id})`);
    }

    // Invitation 2: Another pending
    const inv2 = await pool.query(`
      INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
      VALUES ($1, $2, $3, 'pending', NOW() - INTERVAL '5 days')
      ON CONFLICT DO NOTHING
      RETURNING id
    `, [
      companyUserId,
      trainerUserId,
      'Nous cherchons un formateur React pour une session intensive. Votre profil correspond parfaitement à nos besoins. Pouvons-nous discuter des détails ?'
    ]);

    if (inv2.rows.length > 0) {
      console.log(`   ✅ Another pending invitation created (ID: ${inv2.rows[0].id})`);
    }

    // Invitation 3: Accepted
    const inv3 = await pool.query(`
      INSERT INTO invitations (sender_id, receiver_id, message, status, created_at, responded_at)
      VALUES ($1, $2, $3, 'accepted', NOW() - INTERVAL '10 days', NOW() - INTERVAL '9 days')
      ON CONFLICT DO NOTHING
      RETURNING id
    `, [
      companyUserId,
      trainerUserId,
      'Formation Python pour notre équipe - 5 jours début décembre'
    ]);

    if (inv3.rows.length > 0) {
      console.log(`   ✅ Accepted invitation created (ID: ${inv3.rows[0].id})`);
    }

    console.log('\n✅ Test data created successfully!\n');
    console.log('📝 Test Credentials:\n');
    console.log('   Company Login:');
    console.log('   - Email: testcompany@idhafa.com');
    console.log('   - Password: company123\n');
    console.log('   Trainer Login:');
    console.log('   - Email: testtrainer@idhafa.com');
    console.log('   - Password: trainer123\n');
    console.log('🎯 Next Steps:\n');
    console.log('   1. Login as trainer (testtrainer@idhafa.com)');
    console.log('   2. Go to /profile/trainer');
    console.log('   3. Click "Invitations & Interactions" tab');
    console.log('   4. You should see the invitations!\n');
    console.log('   5. Accept or reject them to test the workflow\n');

  } catch (error) {
    console.error('❌ Error creating test data:', error);
  } finally {
    await pool.end();
  }
}

createTestData();
