/**
 * CRITICAL DIAGNOSTIC: Server Request Tracer
 * This will log ALL requests to the invitations endpoint
 */

import pool from './src/config/database.js';

console.log('🔍 DIAGNOSTIC: Checking invitation system state...\n');

async function diagnose() {
  try {
    // 1. Check if trainer user exists and has correct role
    console.log('1️⃣ Checking trainer user...');
    const trainerQuery = await pool.query(`
      SELECT u.id, u.email, u.role, u.first_name, u.last_name, t.id as trainer_id
      FROM users u
      LEFT JOIN trainers t ON t.user_id = u.id
      WHERE u.email = 'nourelhouda.abdellaoui2023@gmail.com'
    `);
    
    if (trainerQuery.rows.length === 0) {
      console.log('❌ CRITICAL: Trainer user does NOT exist in database!');
      process.exit(1);
    }
    
    const trainer = trainerQuery.rows[0];
    console.log('✅ Trainer found:');
    console.log(`   User ID: ${trainer.id}`);
    console.log(`   Email: ${trainer.email}`);
    console.log(`   Role: "${trainer.role}" (${typeof trainer.role})`);
    console.log(`   Trainer ID: ${trainer.trainer_id}`);
    console.log(`   Name: ${trainer.first_name} ${trainer.last_name}\n`);
    
    //2. Check if company user exists
    console.log('2️⃣ Checking company user...');
    const companyQuery = await pool.query(`
      SELECT u.id, u.email, u.role, c.company_name
      FROM users u
      LEFT JOIN companies c ON c.user_id = u.id
      WHERE u.email = 'nourabdellaoui2018@gmail.com'
    `);
    
    if (companyQuery.rows.length === 0) {
      console.log('❌ Company user does NOT exist!');
    } else {
      const company = companyQuery.rows[0];
      console.log('✅ Company found:');
      console.log(`   User ID: ${company.id}`);
      console.log(`   Email: ${company.email}`);
      console.log(`   Role: "${company.role}"`);
      console.log(`   Company Name: ${company.company_name}\n`);
    }
    
    // 3. Check ALL invitations for this trainer
    console.log('3️⃣ Checking invitations FOR trainer...');
    const invitationsQuery = await pool.query(`
      SELECT 
        i.*,
        sender.email as sender_email,
        sender.role as sender_role,
        receiver.email as receiver_email,
        receiver.role as receiver_role
      FROM invitations i
      JOIN users sender ON i.sender_id = sender.id
      JOIN users receiver ON i.receiver_id = receiver.id
      WHERE i.receiver_id = $1
      ORDER BY i.created_at DESC
    `, [trainer.id]);
    
    console.log(`📊 Found ${invitationsQuery.rows.length} invitation(s) in database\n`);
    
    if (invitationsQuery.rows.length > 0) {
      console.log('✅ INVITATIONS FOUND:');
      invitationsQuery.rows.forEach((inv, idx) => {
        console.log(`\n   Invitation #${idx + 1}:`);
        console.log(`   - ID: ${inv.id}`);
        console.log(`   - Sender ID: ${inv.sender_id} (${inv.sender_email})`);
        console.log(`   - Receiver ID: ${inv.receiver_id} (${inv.receiver_email})`);
        console.log(`   - Status: ${inv.status}`);
        console.log(`   - Message: "${inv.message}"`);
        console.log(`   - Created: ${inv.created_at}`);
      });
    } else {
      console.log('❌ NO INVITATIONS FOUND in database for this trainer!');
      console.log('   This means POST /trainers/:id/invite did NOT save to database');
    }
    
    // 4. Test the EXACT query the backend uses
    console.log('\n4️⃣ Testing backend query (with JOIN)...');
    const backendQuery = await pool.query(`
      SELECT i.*, u.first_name, u.last_name, u.email, c.company_name
      FROM invitations i
      JOIN users u ON i.sender_id = u.id
      LEFT JOIN companies c ON c.user_id = u.id
      WHERE i.receiver_id = $1
      ORDER BY i.created_at DESC
      LIMIT 50
    `, [trainer.id]);
    
    console.log(`📊 Backend query returned: ${backendQuery.rows.length} row(s)\n`);
    
    if (backendQuery.rows.length > 0) {
      console.log('✅ Backend query WORKS:');
      backendQuery.rows.forEach((inv, idx) => {
        console.log(`\n   Result #${idx + 1}:`);
        console.log(`   - Company: ${inv.company_name || 'N/A'}`);
        console.log(`   - From: ${inv.first_name} ${inv.last_name} (${inv.email})`);
        console.log(`   - Message: "${inv.message?.substring(0, 50)}..."`);
      });
    } else {
      console.log('❌ Backend query returned EMPTY!');
    }
    
    // 5. Check role matching
    console.log('\n5️⃣ Role Check Analysis:');
    const roleNormalized = (trainer.role || '').toLowerCase();
    console.log(`   Original role: "${trainer.role}"`);
    console.log(`   Normalized: "${roleNormalized}"`);
    console.log(`   Matches 'trainer': ${roleNormalized === 'trainer'}`);
    console.log(`   Matches 'formateur': ${roleNormalized === 'formateur'}`);
    
    if (roleNormalized !== 'trainer' && roleNormalized !== 'formateur') {
      console.log(`   ❌ PROBLEM: Role "${trainer.role}" will FAIL the backend check!`);
      console.log(`   🔧 FIX: Run this SQL:`);
      console.log(`      UPDATE users SET role = 'trainer' WHERE id = ${trainer.id};`);
    } else {
      console.log(`   ✅ Role is correct, backend check will PASS`);
    }
    
    // 6. Summary
    console.log('\n' + '='.repeat(70));
    console.log('📋 DIAGNOSTIC SUMMARY');
    console.log('='.repeat(70));
    console.log(`Trainer Exists: ✅`);
    console.log(`Trainer Role: ${trainer.role}${roleNormalized !== 'trainer' && roleNormalized !== 'formateur' ? ' ❌ WRONG!' : ' ✅'}`);
    console.log(`Invitations in DB: ${invitationsQuery.rows.length}${invitationsQuery.rows.length === 0 ? ' ❌ NONE!' : ' ✅'}`);
    console.log(`Backend Query Works: ${backendQuery.rows.length > 0 ? '✅' : '❌ NO!'}`);
    
    console.log('\n' + '='.repeat(70));
    console.log('🎯 CONCLUSION');
    console.log('='.repeat(70));
    
    if (invitationsQuery.rows.length === 0) {
      console.log('❌ ROOT CAUSE: NO INVITATIONS IN DATABASE');
      console.log('   → The POST /trainers/:id/invite did NOT save invitation');
      console.log('   → Check server logs when company sends invitation');
      console.log('   → Look for errors in invitation creation');
    } else if (roleNormalized !== 'trainer' && roleNormalized !== 'formateur') {
      console.log('❌ ROOT CAUSE: WRONG USER ROLE');
      console.log('   → Invitations exist but role check blocks them');
      console.log('   → Run: UPDATE users SET role = \'trainer\' WHERE id = ' + trainer.id);
    } else if (backendQuery.rows.length === 0) {
      console.log('❌ ROOT CAUSE: JOIN ISSUE');
      console.log('   → Invitations exist but JOIN fails');
      console.log('   → Check sender user exists in users table');
    } else {
      console.log('✅ EVERYTHING LOOKS GOOD!');
      console.log('   → Invitations exist in database');
      console.log('   → Role is correct');
      console.log('   → Backend query works');
      console.log('   → Problem must be in frontend or API call');
    }
    
  } catch (error) {
    console.error('❌ Diagnostic failed:', error);
  } finally {
    await pool.end();
  }
}

diagnose();
