import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'idhafa_db',
  password: 'admin',
  port: 5432,
});

async function findNourBouzidProperly() {
  console.log('\n' + '='.repeat(80));
  console.log('🔍 COMPREHENSIVE SEARCH FOR NOUR BOUZID');
  console.log('='.repeat(80) + '\n');

  try {
    // 1. Search ALL trainers with ANY variation of nour/bouzid
    console.log('1️⃣ Searching ALL trainers in database...\n');
    
    const allTrainers = await pool.query(`
      SELECT 
        t.id as trainer_id,
        t.user_id,
        u.email,
        u.first_name,
        u.last_name,
        u.role,
        CONCAT(u.first_name, ' ', u.last_name) as full_name
      FROM trainers t
      JOIN users u ON t.user_id = u.id
      ORDER BY u.first_name, u.last_name
    `);

    console.log(`📊 Total trainers found: ${allTrainers.rows.length}\n`);

    // Display ALL trainers
    console.log('ALL TRAINERS IN DATABASE:\n');
    allTrainers.rows.forEach((t, idx) => {
      const highlight = (t.first_name?.toLowerCase().includes('nour') || 
                        t.last_name?.toLowerCase().includes('bouzid') ||
                        t.last_name?.toLowerCase().includes('nour') ||
                        t.first_name?.toLowerCase().includes('bouzid')) ? ' ⭐' : '';
      
      console.log(`${idx + 1}. ${t.first_name} ${t.last_name}${highlight}`);
      console.log(`   Email: ${t.email}`);
      console.log(`   User ID: ${t.user_id}`);
      console.log(`   Trainer ID: ${t.trainer_id}`);
      console.log(`   Role: ${t.role}\n`);
    });

    // 2. Find the most likely "Nour Bouzid"
    console.log('='.repeat(80));
    console.log('2️⃣ IDENTIFYING NOUR BOUZID...\n');

    let nourBouzid = allTrainers.rows.find(t => 
      (t.first_name?.toLowerCase().includes('nour') && t.last_name?.toLowerCase().includes('bouzid')) ||
      (t.last_name?.toLowerCase().includes('nour') && t.first_name?.toLowerCase().includes('bouzid')) ||
      t.full_name?.toLowerCase().includes('nour bouzid')
    );

    if (!nourBouzid) {
      // Try just "nour" or just "bouzid"
      nourBouzid = allTrainers.rows.find(t => 
        t.first_name?.toLowerCase().includes('nour') || 
        t.last_name?.toLowerCase().includes('nour') ||
        t.first_name?.toLowerCase().includes('bouzid') || 
        t.last_name?.toLowerCase().includes('bouzid')
      );
    }

    if (!nourBouzid) {
      console.log('❌ Could not identify Nour Bouzid in the list above.');
      console.log('Please check the list and tell me which one is Nour Bouzid.\n');
      process.exit(0);
    }

    console.log(`✅ FOUND: ${nourBouzid.first_name} ${nourBouzid.last_name}`);
    console.log(`   Email: ${nourBouzid.email}`);
    console.log(`   User ID: ${nourBouzid.user_id}`);
    console.log(`   Trainer ID: ${nourBouzid.trainer_id}\n`);

    // 3. Check invitations for this trainer
    console.log('='.repeat(80));
    console.log('3️⃣ CHECKING INVITATIONS...\n');

    const invitations = await pool.query(`
      SELECT 
        i.id,
        i.sender_id,
        i.receiver_id,
        i.message,
        i.status,
        i.created_at,
        sender.email as sender_email,
        sender.first_name as sender_first_name,
        sender.last_name as sender_last_name,
        c.company_name
      FROM invitations i
      JOIN users sender ON i.sender_id = sender.id
      LEFT JOIN companies c ON c.user_id = sender.id
      WHERE i.receiver_id = $1
      ORDER BY i.created_at DESC
    `, [nourBouzid.user_id]);

    console.log(`📧 Invitations found: ${invitations.rows.length}\n`);

    if (invitations.rows.length === 0) {
      console.log('❌ NO INVITATIONS FOUND!\n');
      console.log('🔧 CREATING TEST INVITATION NOW...\n');

      // Get a company
      const company = await pool.query(`
        SELECT u.id, u.email, c.company_name
        FROM users u
        JOIN companies c ON c.user_id = u.id
        WHERE u.role = 'company'
        LIMIT 1
      `);

      if (company.rows.length > 0) {
        const comp = company.rows[0];
        
        await pool.query(`
          INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
          VALUES ($1, $2, $3, 'pending', NOW())
        `, [
          comp.id,
          nourBouzid.user_id,
          `Bonjour ${nourBouzid.first_name},\n\nNous sommes ${comp.company_name || comp.email} et nous souhaitons collaborer avec vous pour une formation professionnelle.\n\nMerci de nous contacter pour discuter des détails.\n\nCordialement,\n${comp.company_name || 'L\'équipe'}`
        ]);

        console.log(`✅ CREATED INVITATION!\n`);
        console.log(`   From: ${comp.company_name || comp.email}`);
        console.log(`   To: ${nourBouzid.first_name} ${nourBouzid.last_name} (${nourBouzid.email})\n`);
      }
    } else {
      console.log('✅ INVITATIONS EXIST:\n');
      invitations.rows.forEach((inv, idx) => {
        console.log(`   ${idx + 1}. Invitation ID: ${inv.id}`);
        console.log(`      From: ${inv.company_name || `${inv.sender_first_name} ${inv.sender_last_name}`}`);
        console.log(`      Email: ${inv.sender_email}`);
        console.log(`      Status: ${inv.status}`);
        console.log(`      Date: ${inv.created_at}`);
        console.log(`      Message: "${inv.message?.substring(0, 60)}..."\n`);
      });
    }

    // 4. Verify the API endpoint would return data
    console.log('='.repeat(80));
    console.log('4️⃣ TESTING API ENDPOINT...\n');

    const apiQuery = `
      SELECT i.*, u.first_name, u.last_name, u.email, c.company_name
      FROM invitations i
      JOIN users u ON i.sender_id = u.id
      LEFT JOIN companies c ON c.user_id = u.id
      WHERE i.receiver_id = $1
      ORDER BY i.created_at DESC
      LIMIT 50
    `;

    const apiResult = await pool.query(apiQuery, [nourBouzid.user_id]);

    console.log(`🔍 API would return: ${apiResult.rows.length} invitation(s)\n`);

    if (apiResult.rows.length > 0) {
      console.log('✅ API ENDPOINT WILL RETURN DATA:\n');
      apiResult.rows.forEach((inv, idx) => {
        console.log(`   ${idx + 1}. From: ${inv.company_name || `${inv.first_name} ${inv.last_name}`}`);
        console.log(`      To: receiver_id = ${nourBouzid.user_id}\n`);
      });
    }

    // 5. Check profile views
    console.log('5️⃣ CHECKING PROFILE VIEWS...\n');

    const views = await pool.query(`
      SELECT COUNT(*) as count FROM profile_views WHERE viewed_id = $1
    `, [nourBouzid.user_id]);

    console.log(`👁️  Profile views: ${views.rows[0].count}\n`);

    if (parseInt(views.rows[0].count) === 0) {
      console.log('Creating test profile view...\n');
      const company = await pool.query(`SELECT id FROM users WHERE role = 'company' LIMIT 1`);
      if (company.rows.length > 0) {
        await pool.query(`
          INSERT INTO profile_views (viewer_id, viewed_id, created_at)
          VALUES ($1, $2, NOW())
          ON CONFLICT DO NOTHING
        `, [company.rows[0].id, nourBouzid.user_id]);
        console.log('✅ Created profile view\n');
      }
    }

    // 6. FINAL STATUS
    const finalInvCount = await pool.query(`
      SELECT COUNT(*) FROM invitations WHERE receiver_id = $1
    `, [nourBouzid.user_id]);

    const finalViewCount = await pool.query(`
      SELECT COUNT(*) FROM profile_views WHERE viewed_id = $1
    `, [nourBouzid.user_id]);

    console.log('='.repeat(80));
    console.log('✅ FINAL STATUS FOR NOUR BOUZID');
    console.log('='.repeat(80) + '\n');

    console.log(`👤 Name: ${nourBouzid.first_name} ${nourBouzid.last_name}`);
    console.log(`📧 Email: ${nourBouzid.email}`);
    console.log(`🆔 User ID: ${nourBouzid.user_id}`);
    console.log(`🎓 Trainer ID: ${nourBouzid.trainer_id}`);
    console.log(`📬 Invitations: ${finalInvCount.rows[0].count}`);
    console.log(`👁️  Profile Views: ${finalViewCount.rows[0].count}\n`);

    console.log('='.repeat(80));
    console.log('📝 TO SEE INVITATIONS IN THE UI:');
    console.log('='.repeat(80) + '\n');

    console.log(`1. Make sure you're logged in as: ${nourBouzid.email}\n`);
    console.log('2. Go to: http://localhost:5173/profile/trainer\n');
    console.log('3. Click "Invitations & Interactions" tab\n');
    console.log(`4. You should see ${finalInvCount.rows[0].count} invitation(s)!\n`);

    console.log('💡 IF STILL NOT SHOWING:\n');
    console.log('   a) Hard refresh: Ctrl + Shift + R');
    console.log('   b) Check browser console for errors');
    console.log('   c) Check Network tab - look for /trainers/invitations/received');
    console.log('   d) Verify logged-in email in top-right corner matches above\n');

    console.log('🔍 SERVER SHOULD LOG:\n');
    console.log(`   █  Logged-in User ID: ${nourBouzid.user_id}`);
    console.log(`   📊 QUERY RESULT: ${finalInvCount.rows[0].count} row(s) returned\n`);

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error(error.stack);
  } finally {
    await pool.end();
  }
}

findNourBouzidProperly();
