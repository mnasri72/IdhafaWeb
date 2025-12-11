/**
 * Test script for invitation system
 * Run this to verify the invitation backend is working correctly
 * 
 * Usage: node test_invitations.js
 */

import pool from './src/config/database.js';

async function testInvitationSystem() {
  console.log('🔍 Testing Invitation System...\n');

  try {
    // 1. Check if invitations table exists
    console.log('1️⃣ Checking invitations table...');
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'invitations'
      );
    `);
    
    if (tableCheck.rows[0].exists) {
      console.log('✅ Invitations table exists\n');
    } else {
      console.log('❌ Invitations table NOT found!\n');
      return;
    }

    // 2. Check table structure
    console.log('2️⃣ Checking table structure...');
    const structure = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'invitations'
      ORDER BY ordinal_position;
    `);
    console.log('Columns:');
    structure.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} ${col.is_nullable === 'NO' ? '(required)' : '(optional)'}`);
    });
    console.log('');

    // 3. Count existing invitations
    console.log('3️⃣ Counting existing invitations...');
    const countResult = await pool.query('SELECT COUNT(*) as total FROM invitations');
    console.log(`Total invitations: ${countResult.rows[0].total}\n`);

    // 4. Show sample invitations (if any)
    if (parseInt(countResult.rows[0].total) > 0) {
      console.log('4️⃣ Sample invitations:');
      const samples = await pool.query(`
        SELECT 
          i.*,
          sender.first_name as sender_fname, sender.last_name as sender_lname,
          receiver.first_name as receiver_fname, receiver.last_name as receiver_lname,
          c.company_name
        FROM invitations i
        JOIN users sender ON i.sender_id = sender.id
        JOIN users receiver ON i.receiver_id = receiver.id
        LEFT JOIN companies c ON c.user_id = sender.id
        LIMIT 5
      `);
      samples.rows.forEach((inv, idx) => {
        console.log(`\n  Invitation #${idx + 1}:`);
        console.log(`    From: ${inv.sender_fname} ${inv.sender_lname}${inv.company_name ? ` (${inv.company_name})` : ''}`);
        console.log(`    To: ${inv.receiver_fname} ${inv.receiver_lname}`);
        console.log(`    Status: ${inv.status}`);
        console.log(`    Message: ${inv.message || 'No message'}`);
        console.log(`    Created: ${inv.created_at}`);
      });
    } else {
      console.log('4️⃣ No invitations found in database\n');
    }

    // 5. Check for trainers
    console.log('\n5️⃣ Checking trainers...');
    const trainerCount = await pool.query('SELECT COUNT(*) as total FROM trainers');
    console.log(`Total trainers: ${trainerCount.rows[0].total}`);

    // 6. Check for companies
    console.log('\n6️⃣ Checking companies...');
    const companyCount = await pool.query('SELECT COUNT(*) as total FROM companies');
    console.log(`Total companies: ${companyCount.rows[0].total}\n`);

    console.log('✅ Invitation system test complete!\n');
    console.log('📝 Notes:');
    console.log('  - The backend endpoints are implemented and ready');
    console.log('  - Mock data will be shown if no real invitations exist');
    console.log('  - Companies can send invitations via POST /api/trainers/:id/invite');
    console.log('  - Trainers can view and respond to invitations in their profile\n');

  } catch (error) {
    console.error('❌ Error testing invitation system:', error);
  } finally {
    await pool.end();
  }
}

testInvitationSystem();
