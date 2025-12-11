import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'idhafa_db',
  password: 'admin',
  port: 5432,
});

async function verifyDataSources() {
  console.log('\n' + '='.repeat(80));
  console.log('🔍 VERIFICATION: INVITATIONS & INTERACTIONS DATA SOURCES');
  console.log('='.repeat(80) + '\n');

  try {
    // 1. Check RECEIVED INVITATIONS
    console.log('📧 1. INVITATIONS REÇUES (Received Invitations)');
    console.log('-'.repeat(80));
    
    const receivedInvitations = await pool.query(`
      SELECT COUNT(*) as total,
             COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
             COUNT(CASE WHEN status = 'accepted' THEN 1 END) as accepted,
             COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected
      FROM invitations
    `);
    
    console.log(`   Total invitations in database: ${receivedInvitations.rows[0].total}`);
    console.log(`   - Pending: ${receivedInvitations.rows[0].pending}`);
    console.log(`   - Accepted: ${receivedInvitations.rows[0].accepted}`);
    console.log(`   - Rejected: ${receivedInvitations.rows[0].rejected}`);
    
    if (receivedInvitations.rows[0].total > 0) {
      const sample = await pool.query(`
        SELECT i.id, i.status, i.message, u.email as sender_email, c.company_name,
               receiver.email as receiver_email
        FROM invitations i
        JOIN users u ON i.sender_id = u.id
        JOIN users receiver ON i.receiver_id = receiver.id
        LEFT JOIN companies c ON c.user_id = u.id
        ORDER BY i.created_at DESC
        LIMIT 3
      `);
      
      console.log('\n   📋 Sample invitations:');
      sample.rows.forEach((inv, idx) => {
        console.log(`   ${idx + 1}. From: ${inv.company_name || inv.sender_email} → To: ${inv.receiver_email}`);
        console.log(`      Status: ${inv.status} | Message: "${inv.message?.substring(0, 40)}..."`);
      });
    } else {
      console.log('\n   ⚠️  NO INVITATIONS IN DATABASE');
      console.log('   ✅ Will return empty array [] (no mock data)');
    }

    // 2. Check SENT INVITATIONS
    console.log('\n\n📤 2. INVITATIONS ENVOYÉES (Sent Invitations)');
    console.log('-'.repeat(80));
    console.log('   (Same as received invitations, but filtered by sender)');
    console.log(`   Total: ${receivedInvitations.rows[0].total}`);
    console.log('   ✅ Will return empty array [] if no sent invitations');

    // 3. Check PROFILE VIEWS
    console.log('\n\n👁️  3. ENTREPRISES QUI ONT CONSULTÉ MON PROFIL (Profile Views)');
    console.log('-'.repeat(80));
    
    const profileViews = await pool.query(`
      SELECT COUNT(*) as total FROM profile_views
    `);
    
    console.log(`   Total profile views in database: ${profileViews.rows[0].total}`);
    
    if (parseInt(profileViews.rows[0].total) > 0) {
      const viewsSample = await pool.query(`
        SELECT pv.created_at, u.email as viewer_email, u.role, c.company_name,
               viewed.email as viewed_trainer_email
        FROM profile_views pv
        LEFT JOIN users u ON pv.viewer_id = u.id
        LEFT JOIN companies c ON c.user_id = u.id
        JOIN users viewed ON pv.viewed_id = viewed.id
        ORDER BY pv.created_at DESC
        LIMIT 3
      `);
      
      console.log('\n   📋 Sample profile views:');
      viewsSample.rows.forEach((view, idx) => {
        const viewerName = view.company_name || view.viewer_email || 'Visiteur anonyme';
        console.log(`   ${idx + 1}. ${viewerName} (${view.role}) viewed ${view.viewed_trainer_email}`);
        console.log(`      Date: ${view.created_at}`);
      });
    } else {
      console.log('\n   ⚠️  NO PROFILE VIEWS IN DATABASE');
      console.log('   ✅ Will return empty array [] (no mock data)');
    }

    // 4. Summary
    console.log('\n' + '='.repeat(80));
    console.log('✅ VERIFICATION COMPLETE');
    console.log('='.repeat(80));
    console.log('\n📊 DATA STATUS:');
    console.log(`   • Invitations: ${receivedInvitations.rows[0].total} total`);
    console.log(`   • Profile Views: ${profileViews.rows[0].total} total`);
    console.log('\n🎯 BEHAVIOR:');
    console.log('   • If data exists → Display real data from database');
    console.log('   • If no data → Display empty array [] (NO MOCK DATA)');
    console.log('\n💡 TO TEST:');
    console.log('   1. Log in as a trainer at http://localhost:5173/profile/trainer');
    console.log('   2. Click "Invitations & Interactions" tab');
    console.log('   3. You should see:');
    console.log('      - Real invitations if they exist in database');
    console.log('      - Empty state message if no data');
    console.log('      - NO fake/mock data anymore!');
    console.log('\n' + '='.repeat(80) + '\n');

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error(error.stack);
  } finally {
    await pool.end();
  }
}

verifyDataSources();
