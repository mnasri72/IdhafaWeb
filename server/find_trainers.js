/**
 * Find ALL trainers and their emails
 */

import pool from './src/config/database.js';

async function findTrainers() {
  try {
    console.log('🔍 Finding ALL trainers in database...\n');
    
    // Get all trainers
    const result = await pool.query(`
      SELECT 
        t.id as trainer_id,
        u.id as user_id,
        u.email,
        u.role,
        u.first_name,
        u.last_name
      FROM trainers t
      JOIN users u ON t.user_id = u.id
      ORDER BY t.id
      LIMIT 20
    `);
    
    console.log(`Found ${result.rows.length} trainers:\n`);
    
    result.rows.forEach(trainer => {
      console.log(`Trainer ID: ${trainer.trainer_id}`);
      console.log(`  User ID: ${trainer.user_id}`);
      console.log(`  Email: ${trainer.email}`);
      console.log(`  Role: ${trainer.role}`);
      console.log(`  Name: ${trainer.first_name} ${trainer.last_name}\n`);
    });
    
    // Check if trainer ID 8 exists
    const trainer8 = await pool.query(`
      SELECT 
        t.id as trainer_id,
        t.user_id,
        u.email,
        u.role,
        u.first_name,
        u.last_name
      FROM trainers t
      LEFT JOIN users u ON t.user_id = u.id
      WHERE t.id = 8
    `);
    
    if (trainer8.rows.length > 0) {
      console.log('✅ Trainer ID 8 EXISTS:');
      console.log(`   User ID: ${trainer8.rows[0].user_id}`);
      console.log(`   Email: ${trainer8.rows[0].email || 'NO USER FOUND!'}`);
      console.log(`   Role: ${trainer8.rows[0].role || 'N/A'}`);
      console.log(`   Name: ${trainer8.rows[0].first_name} ${trainer8.rows[0].last_name}\n`);
      
      // Check invitations for this trainer
      const invitations = await pool.query(`
        SELECT 
          i.*,
          sender.email as sender_email
        FROM invitations i
        JOIN users sender ON i.sender_id = sender.id
        WHERE i.receiver_id = $1
      `, [trainer8.rows[0].user_id]);
      
      console.log(`Invitations for trainer 8: ${invitations.rows.length}`);
      invitations.rows.forEach(inv => {
        console.log(`  - From: ${inv.sender_email}, Status: ${inv.status}, Message: "${inv.message?.substring(0, 30)}..."`);
      });
    } else {
      console.log('❌ Trainer ID 8 does NOT exist!');
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await pool.end();
  }
}

findTrainers();
