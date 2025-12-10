import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'idhafa_db',
  password: 'admin',
  port: 5432,
});

async function forceResolveInvitations() {
  console.log('\n' + '='.repeat(80));
  console.log('🔧 FORCE RESOLVE: Creating Invitations for ALL Trainers');
  console.log('='.repeat(80) + '\n');

  try {
    // 1. Get all trainers
    const trainersResult = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, t.id as trainer_id
      FROM users u
      JOIN trainers t ON t.user_id = u.id
      WHERE u.role = 'trainer'
      ORDER BY u.id
    `);

    if (trainersResult.rows.length === 0) {
      console.log('❌ No trainers found in database!');
      await pool.end();
      return;
    }

    console.log(`👥 Found ${trainersResult.rows.length} trainers:\n`);
    trainersResult.rows.forEach((t, idx) => {
      console.log(`   ${idx + 1}. ${t.email} (User ID: ${t.id})`);
    });
    console.log('');

    // 2. Get all companies
    const companiesResult = await pool.query(`
      SELECT u.id, u.email, c.company_name
      FROM users u
      JOIN companies c ON c.user_id = u.id
      WHERE u.role = 'company'
      ORDER BY u.id
      LIMIT 3
    `);

    if (companiesResult.rows.length === 0) {
      console.log('❌ No companies found in database!');
      await pool.end();
      return;
    }

    console.log(`🏢 Found ${companiesResult.rows.length} companies:\n`);
    companiesResult.rows.forEach((c, idx) => {
      console.log(`   ${idx + 1}. ${c.company_name || c.email} (User ID: ${c.id})`);
    });
    console.log('\n');

    // 3. For EACH trainer, ensure they have at least ONE invitation
    console.log('='.repeat(80));
    console.log('📧 CREATING INVITATIONS FOR EACH TRAINER');
    console.log('='.repeat(80) + '\n');

    let createdCount = 0;

    for (const trainer of trainersResult.rows) {
      // Check if this trainer already has invitations
      const existingInvitations = await pool.query(`
        SELECT COUNT(*) FROM invitations WHERE receiver_id = $1
      `, [trainer.id]);

      const existingCount = parseInt(existingInvitations.rows[0].count);

      if (existingCount > 0) {
        console.log(`✅ ${trainer.email} already has ${existingCount} invitation(s) - skipping\n`);
        continue;
      }

      // Create an invitation for this trainer
      const company = companiesResult.rows[0]; // Use first company
      
      console.log(`📨 Creating invitation for ${trainer.email}...`);
      
      const result = await pool.query(`
        INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
        VALUES ($1, $2, $3, 'pending', NOW())
        RETURNING id
      `, [
        company.id,
        trainer.id,
        `Bonjour ${trainer.first_name || 'Formateur'},\n\nNous sommes ${company.company_name || company.email} et nous souhaitons collaborer avec vous pour une formation professionnelle.\n\nPouvez-vous nous contacter pour discuter des détails?\n\nCordialement,\n${company.company_name || 'L\'équipe'}`
      ]);

      console.log(`   ✅ Created invitation ID: ${result.rows[0].id}`);
      console.log(`   From: ${company.company_name || company.email}`);
      console.log(`   To: ${trainer.email}\n`);

      createdCount++;

      // Also create a profile view for this trainer
      await pool.query(`
        INSERT INTO profile_views (viewer_id, viewed_id, created_at)
        VALUES ($1, $2, NOW())
        ON CONFLICT DO NOTHING
      `, [company.id, trainer.id]);
    }

    console.log(`\n✅ Created ${createdCount} new invitation(s)\n`);

    // 4. Show final status for ALL trainers
    console.log('='.repeat(80));
    console.log('📊 FINAL STATUS FOR ALL TRAINERS');
    console.log('='.repeat(80) + '\n');

    for (const trainer of trainersResult.rows) {
      const invitations = await pool.query(`
        SELECT 
          i.id,
          i.message,
          i.status,
          i.created_at,
          u.email as sender_email,
          c.company_name
        FROM invitations i
        JOIN users u ON i.sender_id = u.id
        LEFT JOIN companies c ON c.user_id = u.id
        WHERE i.receiver_id = $1
        ORDER BY i.created_at DESC
      `, [trainer.id]);

      const views = await pool.query(`
        SELECT COUNT(*) FROM profile_views WHERE viewed_id = $1
      `, [trainer.id]);

      console.log(`👤 ${trainer.email}`);
      console.log(`   User ID: ${trainer.id}`);
      console.log(`   📧 Invitations: ${invitations.rows.length}`);
      console.log(`   👁️  Profile Views: ${views.rows[0].count}`);

      if (invitations.rows.length > 0) {
        invitations.rows.forEach((inv, idx) => {
          console.log(`      ${idx + 1}. From: ${inv.company_name || inv.sender_email} (${inv.status})`);
        });
      }
      console.log('');
    }

    // 5. CLEAR INSTRUCTIONS
    console.log('='.repeat(80));
    console.log('✅ ALL DONE! NOW YOU CAN SEE INVITATIONS');
    console.log('='.repeat(80) + '\n');

    console.log('📝 INSTRUCTIONS:\n');
    console.log('1. Refresh your browser page (Ctrl + F5)\n');
    console.log('2. You are probably logged in as one of these trainers:\n');
    
    trainersResult.rows.forEach((t, idx) => {
      console.log(`   ${idx + 1}. ${t.email}`);
    });

    console.log('\n3. Go to: http://localhost:5173/profile/trainer\n');
    console.log('4. Click "Invitations & Interactions" tab\n');
    console.log('5. You should now see at least 1 invitation!\n');

    console.log('💡 TIP: If you still don\'t see invitations:\n');
    console.log('   - Check which email you\'re logged in as (top right corner)\n');
    console.log('   - Make sure it matches one of the emails above\n');
    console.log('   - Hard refresh the page (Ctrl + Shift + R)\n');

    console.log('='.repeat(80));
    console.log('🎉 INVITATIONS ARE NOW AVAILABLE FOR ALL TRAINERS!');
    console.log('='.repeat(80) + '\n');

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error(error.stack);
  } finally {
    await pool.end();
  }
}

forceResolveInvitations();
