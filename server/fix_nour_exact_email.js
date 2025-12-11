import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'idhafa_db',
  password: 'admin',
  port: 5432,
});

async function fixNourBouzidByEmail() {
  console.log('\n' + '='.repeat(80));
  console.log('🔧 FORCE FIX: nourelhoudaabdellaoui2023@gmail.com');
  console.log('='.repeat(80) + '\n');

  const email = 'nourelhoudaabdellaoui2023@gmail.com';

  try {
    // 1. Get Nour Bouzid's user info
    const userResult = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.role, t.id as trainer_id
      FROM users u
      LEFT JOIN trainers t ON t.user_id = u.id
      WHERE u.email = $1
    `, [email]);

    if (userResult.rows.length === 0) {
      console.log(`❌ User not found with email: ${email}`);
      process.exit(1);
    }

    const nour = userResult.rows[0];

    console.log('✅ FOUND USER:\n');
    console.log(`   Name: ${nour.first_name} ${nour.last_name}`);
    console.log(`   Email: ${nour.email}`);
    console.log(`   User ID: ${nour.id}`);
    console.log(`   Trainer ID: ${nour.trainer_id}`);
    console.log(`   Role: ${nour.role}\n`);

    if (nour.role !== 'trainer') {
      console.log(`❌ This user is not a trainer! Role is: ${nour.role}`);
      process.exit(1);
    }

    if (!nour.trainer_id) {
      console.log('❌ No trainer record found! Creating one...\n');
      const createTrainer = await pool.query(`
        INSERT INTO trainers (user_id, created_at, updated_at)
        VALUES ($1, NOW(), NOW())
        RETURNING id
      `, [nour.id]);
      console.log(`✅ Created trainer record with ID: ${createTrainer.rows[0].id}\n`);
    }

    // 2. Check existing invitations
    console.log('='.repeat(80));
    console.log('CHECKING EXISTING INVITATIONS...');
    console.log('='.repeat(80) + '\n');

    const existingInvitations = await pool.query(`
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
    `, [nour.id]);

    console.log(`📊 Existing invitations: ${existingInvitations.rows.length}\n`);

    if (existingInvitations.rows.length > 0) {
      console.log('✅ INVITATIONS ALREADY EXIST:\n');
      existingInvitations.rows.forEach((inv, idx) => {
        console.log(`   ${idx + 1}. From: ${inv.company_name || inv.sender_email}`);
        console.log(`      Status: ${inv.status}`);
        console.log(`      Date: ${inv.created_at}`);
        console.log(`      Message: "${inv.message?.substring(0, 50)}..."\n`);
      });
    } else {
      console.log('❌ NO INVITATIONS FOUND. Creating them now...\n');

      // Get companies
      const companies = await pool.query(`
        SELECT u.id, u.email, c.company_name
        FROM users u
        JOIN companies c ON c.user_id = u.id
        WHERE u.role = 'company'
        ORDER BY RANDOM()
        LIMIT 2
      `);

      if (companies.rows.length === 0) {
        console.log('❌ No companies found in database!');
        process.exit(1);
      }

      console.log(`🏢 Creating invitations from ${companies.rows.length} companies...\n`);

      for (const company of companies.rows) {
        await pool.query(`
          INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
          VALUES ($1, $2, $3, 'pending', NOW())
        `, [
          company.id,
          nour.id,
          `Bonjour ${nour.first_name},\n\nNous sommes ${company.company_name || company.email} et nous souhaitons collaborer avec vous pour une formation professionnelle.\n\nPouvez-vous nous contacter pour discuter des détails?\n\nCordialement,\n${company.company_name || 'L\'équipe'}`
        ]);

        console.log(`   ✅ Created invitation from: ${company.company_name || company.email}`);
      }
      console.log('');
    }

    // 3. Create profile views
    console.log('CHECKING PROFILE VIEWS...\n');

    const existingViews = await pool.query(`
      SELECT COUNT(*) FROM profile_views WHERE viewed_id = $1
    `, [nour.id]);

    console.log(`👁️  Existing profile views: ${existingViews.rows[0].count}\n`);

    if (parseInt(existingViews.rows[0].count) === 0) {
      console.log('Creating profile views...\n');
      
      const companies = await pool.query(`
        SELECT u.id FROM users u WHERE u.role = 'company' LIMIT 2
      `);

      for (const company of companies.rows) {
        await pool.query(`
          INSERT INTO profile_views (viewer_id, viewed_id, created_at)
          VALUES ($1, $2, NOW())
          ON CONFLICT DO NOTHING
        `, [company.id, nour.id]);
      }
      
      console.log(`   ✅ Created ${companies.rows.length} profile views\n`);
    }

    // 4. VERIFY WITH API QUERY
    console.log('='.repeat(80));
    console.log('TESTING API ENDPOINT QUERY...');
    console.log('='.repeat(80) + '\n');

    const apiQuery = `
      SELECT i.*, u.first_name, u.last_name, u.email, c.company_name
      FROM invitations i
      JOIN users u ON i.sender_id = u.id
      LEFT JOIN companies c ON c.user_id = u.id
      WHERE i.receiver_id = $1
      ORDER BY i.created_at DESC
      LIMIT 50
    `;

    const apiResult = await pool.query(apiQuery, [nour.id]);

    console.log(`🔍 API query returns: ${apiResult.rows.length} invitation(s)\n`);

    if (apiResult.rows.length > 0) {
      console.log('✅ API WILL RETURN DATA:\n');
      apiResult.rows.forEach((inv, idx) => {
        console.log(`   ${idx + 1}. From: ${inv.company_name || `${inv.first_name} ${inv.last_name}`}`);
        console.log(`      Receiver ID matches: ${inv.receiver_id === nour.id ? '✅ YES' : '❌ NO'}\n`);
      });
    } else {
      console.log('❌ API query returns empty! This should not happen after creating invitations.\n');
    }

    // 5. FINAL STATUS
    const finalInvCount = await pool.query(`
      SELECT COUNT(*) FROM invitations WHERE receiver_id = $1
    `, [nour.id]);

    const finalViewCount = await pool.query(`
      SELECT COUNT(*) FROM profile_views WHERE viewed_id = $1
    `, [nour.id]);

    console.log('='.repeat(80));
    console.log('✅ FINAL STATUS');
    console.log('='.repeat(80) + '\n');

    console.log(`👤 Name: ${nour.first_name} ${nour.last_name}`);
    console.log(`📧 Email: ${nour.email}`);
    console.log(`🆔 User ID: ${nour.id}`);
    console.log(`📬 Total Invitations: ${finalInvCount.rows[0].count}`);
    console.log(`👁️  Total Profile Views: ${finalViewCount.rows[0].count}\n`);

    console.log('='.repeat(80));
    console.log('📝 NEXT STEPS - FOLLOW EXACTLY:');
    console.log('='.repeat(80) + '\n');

    console.log(`1. ✅ Log in with EXACTLY this email: ${nour.email}\n`);
    console.log('2. ✅ Go to: http://localhost:5173/profile/trainer\n');
    console.log('3. ✅ Click "Invitations & Interactions" tab\n');
    console.log('4. ✅ HARD REFRESH: Press Ctrl + Shift + R\n');
    console.log(`5. ✅ You should see ${finalInvCount.rows[0].count} invitation(s)!\n`);

    console.log('🔍 DEBUGGING INFO:\n');
    console.log('   When you click the tab, check server terminal for:');
    console.log(`   █  Logged-in User ID: ${nour.id}`);
    console.log(`   📊 QUERY RESULT: ${finalInvCount.rows[0].count} row(s) returned\n`);

    console.log('   If it shows different user ID, you\'re logged in as wrong user!\n');

    console.log('='.repeat(80));
    console.log('🎉 INVITATIONS NOW EXIST FOR NOUR BOUZID!');
    console.log('='.repeat(80) + '\n');

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error(error.stack);
  } finally {
    await pool.end();
  }
}

fixNourBouzidByEmail();
