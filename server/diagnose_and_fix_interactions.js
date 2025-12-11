import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'idhafa_db',
  password: 'admin',
  port: 5432,
});

async function diagnoseAndFix() {
  console.log('\n' + '='.repeat(80));
  console.log('🔍 DIAGNOSING INVITATIONS & INTERACTIONS');
  console.log('='.repeat(80) + '\n');

  try {
    // 1. Check if there are any trainers
    const trainersResult = await pool.query(`
      SELECT u.id, u.email, u.role, t.id as trainer_id
      FROM users u
      JOIN trainers t ON t.user_id = u.id
      WHERE u.role = 'trainer'
      LIMIT 5
    `);

    console.log(`👤 TRAINERS IN DATABASE: ${trainersResult.rows.length}`);
    if (trainersResult.rows.length === 0) {
      console.log('❌ NO TRAINERS FOUND! You need to create a trainer account first.\n');
      await pool.end();
      return;
    }

    const sampleTrainer = trainersResult.rows[0];
    console.log(`\n📋 Sample Trainer:`);
    console.log(`   Email: ${sampleTrainer.email}`);
    console.log(`   User ID: ${sampleTrainer.id}`);
    console.log(`   Trainer ID: ${sampleTrainer.trainer_id}\n`);

    // 2. Check if there are any companies
    const companiesResult = await pool.query(`
      SELECT u.id, u.email, c.company_name
      FROM users u
      JOIN companies c ON c.user_id = u.id
      WHERE u.role = 'company'
      LIMIT 5
    `);

    console.log(`🏢 COMPANIES IN DATABASE: ${companiesResult.rows.length}`);
    if (companiesResult.rows.length === 0) {
      console.log('❌ NO COMPANIES FOUND! You need at least one company account.\n');
      await pool.end();
      return;
    }

    const sampleCompany = companiesResult.rows[0];
    console.log(`\n📋 Sample Company:`);
    console.log(`   Name: ${sampleCompany.company_name}`);
    console.log(`   Email: ${sampleCompany.email}`);
    console.log(`   User ID: ${sampleCompany.id}\n`);

    // 3. Check invitations
    const invitationsResult = await pool.query(`
      SELECT COUNT(*) as total,
             COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
             COUNT(CASE WHEN status = 'accepted' THEN 1 END) as accepted,
             COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected
      FROM invitations
    `);

    const invStats = invitationsResult.rows[0];
    console.log('📧 INVITATIONS IN DATABASE:');
    console.log(`   Total: ${invStats.total}`);
    console.log(`   Pending: ${invStats.pending}`);
    console.log(`   Accepted: ${invStats.accepted}`);
    console.log(`   Rejected: ${invStats.rejected}\n`);

    // 4. Check profile views
    const viewsResult = await pool.query(`SELECT COUNT(*) as total FROM profile_views`);
    console.log(`👁️  PROFILE VIEWS IN DATABASE: ${viewsResult.rows[0].total}\n`);

    // 5. Check invitations for sample trainer
    const trainerInvitations = await pool.query(`
      SELECT i.*, u.email as sender_email, c.company_name
      FROM invitations i
      JOIN users u ON i.sender_id = u.id
      LEFT JOIN companies c ON c.user_id = u.id
      WHERE i.receiver_id = $1
      ORDER BY i.created_at DESC
    `, [sampleTrainer.id]);

    console.log(`📬 INVITATIONS FOR ${sampleTrainer.email}: ${trainerInvitations.rows.length}`);
    
    if (trainerInvitations.rows.length > 0) {
      trainerInvitations.rows.forEach((inv, idx) => {
        console.log(`   ${idx + 1}. From: ${inv.company_name || inv.sender_email} - Status: ${inv.status}`);
      });
    }
    console.log('');

    // 6. Check profile views for sample trainer
    const trainerViews = await pool.query(`
      SELECT pv.*, u.email as viewer_email, c.company_name
      FROM profile_views pv
      LEFT JOIN users u ON pv.viewer_id = u.id
      LEFT JOIN companies c ON c.user_id = u.id
      WHERE pv.viewed_id = $1
      ORDER BY pv.created_at DESC
      LIMIT 10
    `, [sampleTrainer.id]);

    console.log(`👀 PROFILE VIEWS FOR ${sampleTrainer.email}: ${trainerViews.rows.length}`);
    if (trainerViews.rows.length > 0) {
      trainerViews.rows.forEach((view, idx) => {
        const viewerName = view.company_name || view.viewer_email || 'Anonymous';
        console.log(`   ${idx + 1}. ${viewerName} viewed on ${view.created_at}`);
      });
    }
    console.log('\n');

    // 7. DECISION: Create test data or not?
    if (invStats.total === 0 && viewsResult.rows[0].total === 0) {
      console.log('=' .repeat(80));
      console.log('💡 CREATING TEST DATA');
      console.log('='.repeat(80) + '\n');

      // Create test invitation
      console.log('📧 Creating test invitation...');
      await pool.query(`
        INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
        VALUES ($1, $2, $3, 'pending', NOW())
        ON CONFLICT DO NOTHING
      `, [
        sampleCompany.id,
        sampleTrainer.id,
        `Bonjour, nous sommes ${sampleCompany.company_name} et nous aimerions collaborer avec vous pour une formation professionnelle. Êtes-vous disponible pour discuter des détails?`
      ]);
      console.log('✅ Test invitation created!\n');

      // Create test profile view
      console.log('👁️  Creating test profile view...');
      await pool.query(`
        INSERT INTO profile_views (viewer_id, viewed_id, created_at)
        VALUES ($1, $2, NOW())
        ON CONFLICT DO NOTHING
      `, [sampleCompany.id, sampleTrainer.id]);
      console.log('✅ Test profile view created!\n');

      // Create another company view if there are more companies
      if (companiesResult.rows.length > 1) {
        const secondCompany = companiesResult.rows[1];
        await pool.query(`
          INSERT INTO profile_views (viewer_id, viewed_id, created_at)
          VALUES ($1, $2, NOW() - INTERVAL '1 day')
        `, [secondCompany.id, sampleTrainer.id]);
        console.log(`✅ Added view from ${secondCompany.company_name}\n`);
      }
    }

    // 8. FINAL VERIFICATION
    console.log('='.repeat(80));
    console.log('✅ FINAL VERIFICATION');
    console.log('='.repeat(80) + '\n');

    const finalInvCheck = await pool.query(`
      SELECT COUNT(*) FROM invitations WHERE receiver_id = $1
    `, [sampleTrainer.id]);

    const finalViewCheck = await pool.query(`
      SELECT COUNT(*) FROM profile_views WHERE viewed_id = $1
    `, [sampleTrainer.id]);

    console.log(`📧 Invitations for ${sampleTrainer.email}: ${finalInvCheck.rows[0].count}`);
    console.log(`👁️  Profile views for ${sampleTrainer.email}: ${finalViewCheck.rows[0].count}\n`);

    console.log('='.repeat(80));
    console.log('📝 NEXT STEPS:');
    console.log('='.repeat(80));
    console.log(`\n1. Log in as: ${sampleTrainer.email}`);
    console.log('2. Go to: http://localhost:5173/profile/trainer');
    console.log('3. Click: "Invitations & Interactions" tab');
    console.log('4. You should now see:');
    console.log(`   - ${finalInvCheck.rows[0].count} invitation(s) received`);
    console.log(`   - ${finalViewCheck.rows[0].count} profile view(s)`);
    console.log('\n✨ Refresh the page and check!\n');

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error(error.stack);
  } finally {
    await pool.end();
  }
}

diagnoseAndFix();
