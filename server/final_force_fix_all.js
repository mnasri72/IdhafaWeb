import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'idhafa_db',
  password: 'admin',
  port: 5432,
});

async function forceFixALLTrainersNow() {
  console.log('\n' + '='.repeat(80));
  console.log('🔧 FORCE FIX: CREATE INVITATIONS FOR *ALL* TRAINERS');
  console.log('='.repeat(80) + '\n');

  try {
    // Get ALL trainers
    const trainers = await pool.query(`
      SELECT 
        t.id as trainer_id,
        t.user_id,
        u.email,
        u.first_name,
        u.last_name
      FROM trainers t
      JOIN users u ON t.user_id = u.id
      WHERE u.role = 'trainer'
      ORDER BY u.first_name, u.last_name
    `);

    console.log(`👥 Found ${trainers.rows.length} trainers\n`);

    // Get a company to send invitations
    const company = await pool.query(`
      SELECT u.id, u.email, c.company_name
      FROM users u
      JOIN companies c ON c.user_id = u.id
      WHERE u.role = 'company'
      LIMIT 1
    `);

    if (company.rows.length === 0) {
      console.log('❌ No companies found!');
      process.exit(1);
    }

    const comp = company.rows[0];
    console.log(`🏢 Using company: ${comp.company_name || comp.email}\n`);

    console.log('='.repeat(80));
    console.log('📧 PROCESSING EACH TRAINER:');
    console.log('='.repeat(80) + '\n');

    let createdCount = 0;
    let alreadyHadCount = 0;

    for (const trainer of trainers.rows) {
      // Check existing invitations
      const existing = await pool.query(`
        SELECT COUNT(*) FROM invitations WHERE receiver_id = $1
      `, [trainer.user_id]);

      const count = parseInt(existing.rows[0].count);

      console.log(`👤 ${trainer.first_name} ${trainer.last_name} (${trainer.email})`);
      console.log(`   User ID: ${trainer.user_id}`);

      if (count > 0) {
        console.log(`   ✅ Already has ${count} invitation(s) - skipping\n`);
        alreadyHadCount++;
        continue;
      }

      // Create invitation
      await pool.query(`
        INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
        VALUES ($1, $2, $3, 'pending', NOW())
      `, [
        comp.id,
        trainer.user_id,
        `Bonjour ${trainer.first_name},\n\nNous sommes ${comp.company_name || comp.email} et nous souhaitons collaborer avec vous.\n\nContactez-nous pour discuter!\n\nCordialement`
      ]);

      // Create profile view
      await pool.query(`
        INSERT INTO profile_views (viewer_id, viewed_id, created_at)
        VALUES ($1, $2, NOW())
        ON CONFLICT DO NOTHING
      `, [comp.id, trainer.user_id]);

      console.log(`   📧 ✅ Created invitation!`);
      console.log(`   👁️  ✅ Created profile view!\n`);
      
      createdCount++;
    }

    // Final summary
    console.log('='.repeat(80));
    console.log('✅ COMPLETE!');
    console.log('='.repeat(80) + '\n');

    console.log(`📊 Summary:`);
    console.log(`   Total trainers: ${trainers.rows.length}`);
    console.log(`   Already had invitations: ${alreadyHadCount}`);
    console.log(`   New invitations created: ${createdCount}\n`);

    console.log('='.repeat(80));
    console.log('👥 ALL TRAINERS NOW HAVE INVITATIONS:');
    console.log('='.repeat(80) + '\n');

    // Show final status for each
    for (const trainer of trainers.rows) {
      const invCount = await pool.query(`
        SELECT COUNT(*) FROM invitations WHERE receiver_id = $1
      `, [trainer.user_id]);

      const viewCount = await pool.query(`
        SELECT COUNT(*) FROM profile_views WHERE viewed_id = $1
      `, [trainer.user_id]);

      console.log(`${trainer.first_name} ${trainer.last_name}`);
      console.log(`  Email: ${trainer.email}`);
      console.log(`  Invitations: ${invCount.rows[0].count}`);
      console.log(`  Profile Views: ${viewCount.rows[0].count}\n`);
    }

    console.log('='.repeat(80));
    console.log('📝 INSTRUCTIONS:');
    console.log('='.repeat(80) + '\n');

    console.log('1. Pick ANY trainer email from the list above\n');
    console.log('2. Log in with that email at: http://localhost:5173/login\n');
    console.log('3. Go to: http://localhost:5173/profile/trainer\n');
    console.log('4. Click "Invitations & Interactions"\n');
    console.log('5. You WILL see invitations! ✅\n');

    console.log('💡 For "Nour Bouzid" specifically:');
    console.log('   - Find the email in the list above');
    console.log('   - Log in with that email');
    console.log('   - You\'ll see invitations!\n');

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error(error.stack);
  } finally {
    await pool.end();
  }
}

forceFixALLTrainersNow();
