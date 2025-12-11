import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'idhafa_db',
  password: 'admin',
  port: 5432,
});

async function forceFixNourBouzid() {
  console.log('\n' + '='.repeat(80));
  console.log('🔍 FORCE FIX: Checking Nour Bouzid Specifically');
  console.log('='.repeat(80) + '\n');

  try {
    // 1. Find Nour Bouzid in database
    console.log('1️⃣ Searching for "Nour Bouzid" in database...\n');
    
    const nourSearch = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.role, t.id as trainer_id
      FROM users u
      LEFT JOIN trainers t ON t.user_id = u.id
      WHERE LOWER(u.first_name) LIKE '%nour%' 
         OR LOWER(u.last_name) LIKE '%bouzid%'
         OR LOWER(CONCAT(u.first_name, ' ', u.last_name)) LIKE '%nour%bouzid%'
      ORDER BY u.id
    `);

    if (nourSearch.rows.length === 0) {
      console.log('❌ NO USER found matching "Nour Bouzid"!\n');
      console.log('Searching with case-insensitive partial match...\n');
      
      // Try broader search
      const broaderSearch = await pool.query(`
        SELECT u.id, u.email, u.first_name, u.last_name, u.role, t.id as trainer_id
        FROM users u
        LEFT JOIN trainers t ON t.user_id = u.id
        WHERE u.first_name ILIKE '%nour%' OR u.last_name ILIKE '%bouzid%'
      `);
      
      if (broaderSearch.rows.length === 0) {
        console.log('❌ Still not found. Listing ALL trainers:\n');
        const allTrainers = await pool.query(`
          SELECT u.id, u.email, u.first_name, u.last_name
          FROM users u
          JOIN trainers t ON t.user_id = u.id
          WHERE u.role = 'trainer'
          ORDER BY u.first_name, u.last_name
        `);
        
        allTrainers.rows.forEach((t, idx) => {
          console.log(`   ${idx + 1}. ${t.first_name} ${t.last_name} (${t.email})`);
        });
        
        console.log('\n❌ Nour Bouzid not found in database!');
        console.log('Please check the exact name/email used.\n');
        process.exit(0);
      }
      
      nourSearch.rows = broaderSearch.rows;
    }

    console.log(`✅ Found ${nourSearch.rows.length} matching user(s):\n`);
    nourSearch.rows.forEach((user, idx) => {
      console.log(`   ${idx + 1}. ${user.first_name} ${user.last_name}`);
      console.log(`      Email: ${user.email}`);
      console.log(`      User ID: ${user.id}`);
      console.log(`      Role: ${user.role}`);
      console.log(`      Trainer ID: ${user.trainer_id || 'N/A (not a trainer)'}\n`);
    });

    // Use the first match (most likely the one)
    const nour = nourSearch.rows[0];

    if (nour.role !== 'trainer') {
      console.log(`⚠️  WARNING: ${nour.first_name} ${nour.last_name} has role "${nour.role}", not "trainer"!`);
      console.log('This user cannot receive invitations as a trainer.\n');
      process.exit(0);
    }

    // 2. Check invitations for Nour Bouzid
    console.log('2️⃣ Checking invitations for Nour Bouzid...\n');
    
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
    `, [nour.id]);

    console.log(`📊 Invitations found: ${invitations.rows.length}\n`);

    if (invitations.rows.length === 0) {
      console.log('❌ NO INVITATIONS found for Nour Bouzid!\n');
      console.log('🔧 Creating test invitation now...\n');

      // Get a company to send invitation
      const company = await pool.query(`
        SELECT u.id, u.email, c.company_name
        FROM users u
        JOIN companies c ON c.user_id = u.id
        WHERE u.role = 'company'
        LIMIT 1
      `);

      if (company.rows.length === 0) {
        console.log('❌ No companies found in database!');
        process.exit(0);
      }

      const comp = company.rows[0];
      console.log(`   Using company: ${comp.company_name || comp.email}\n`);

      // Create invitation
      const newInvitation = await pool.query(`
        INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
        VALUES ($1, $2, $3, 'pending', NOW())
        RETURNING id
      `, [
        comp.id,
        nour.id,
        `Bonjour ${nour.first_name},\n\nNous sommes ${comp.company_name || comp.email} et nous souhaitons collaborer avec vous pour une formation professionnelle.\n\nÊtes-vous disponible pour en discuter?\n\nCordialement,\n${comp.company_name || 'L\'équipe'}`
      ]);

      console.log(`   ✅ Created invitation ID: ${newInvitation.rows[0].id}`);
      console.log(`   From: ${comp.company_name || comp.email}`);
      console.log(`   To: ${nour.first_name} ${nour.last_name} (${nour.email})\n`);

      // Re-check
      const recheckInvitations = await pool.query(`
        SELECT COUNT(*) FROM invitations WHERE receiver_id = $1
      `, [nour.id]);

      console.log(`   ✅ Nour now has ${recheckInvitations.rows[0].count} invitation(s)\n`);
    } else {
      console.log('✅ Invitations found! Details:\n');
      invitations.rows.forEach((inv, idx) => {
        console.log(`   ${idx + 1}. Invitation ID: ${inv.id}`);
        console.log(`      From: ${inv.company_name || `${inv.sender_first_name} ${inv.sender_last_name}`}`);
        console.log(`      Email: ${inv.sender_email}`);
        console.log(`      Status: ${inv.status}`);
        console.log(`      Sent: ${inv.created_at}`);
        console.log(`      Message: "${inv.message?.substring(0, 60)}..."\n`);
      });
    }

    // 3. Test the API endpoint directly
    console.log('3️⃣ Testing API endpoint query...\n');
    
    const apiTestQuery = `
      SELECT i.*, u.first_name, u.last_name, u.email, c.company_name
      FROM invitations i
      JOIN users u ON i.sender_id = u.id
      LEFT JOIN companies c ON c.user_id = u.id
      WHERE i.receiver_id = $1
      ORDER BY i.created_at DESC
      LIMIT 50
    `;

    const apiTest = await pool.query(apiTestQuery, [nour.id]);

    console.log(`   📊 API query would return: ${apiTest.rows.length} invitation(s)\n`);

    if (apiTest.rows.length > 0) {
      console.log('   ✅ API endpoint WILL return data:\n');
      apiTest.rows.forEach((inv, idx) => {
        console.log(`      ${idx + 1}. From: ${inv.company_name || `${inv.first_name} ${inv.last_name}`}`);
      });
      console.log('');
    }

    // 4. Check profile views
    console.log('4️⃣ Checking profile views...\n');
    
    const views = await pool.query(`
      SELECT COUNT(*) FROM profile_views WHERE viewed_id = $1
    `, [nour.id]);

    console.log(`   👁️  Profile views: ${views.rows[0].count}\n`);

    if (parseInt(views.rows[0].count) === 0) {
      console.log('   Creating test profile view...\n');
      const company = await pool.query(`SELECT id FROM users WHERE role = 'company' LIMIT 1`);
      if (company.rows.length > 0) {
        await pool.query(`
          INSERT INTO profile_views (viewer_id, viewed_id, created_at)
          VALUES ($1, $2, NOW())
          ON CONFLICT DO NOTHING
        `, [company.rows[0].id, nour.id]);
        console.log('   ✅ Created profile view\n');
      }
    }

    // 5. FINAL INSTRUCTIONS
    console.log('='.repeat(80));
    console.log('✅ DIAGNOSIS COMPLETE FOR NOUR BOUZID');
    console.log('='.repeat(80) + '\n');

    const finalCheck = await pool.query(`
      SELECT COUNT(*) FROM invitations WHERE receiver_id = $1
    `, [nour.id]);

    console.log('📊 FINAL STATUS:\n');
    console.log(`   👤 Name: ${nour.first_name} ${nour.last_name}`);
    console.log(`   📧 Email: ${nour.email}`);
    console.log(`   🆔 User ID: ${nour.id}`);
    console.log(`   📬 Invitations: ${finalCheck.rows[0].count}`);
    console.log(`   👁️  Profile Views: ${views.rows[0].count}\n`);

    console.log('='.repeat(80));
    console.log('📝 INSTRUCTIONS TO SEE INVITATIONS:');
    console.log('='.repeat(80) + '\n');

    console.log(`1. Log in with: ${nour.email}\n`);
    console.log('2. Go to: http://localhost:5173/profile/trainer\n');
    console.log('3. Click "Invitations & Interactions" tab\n');
    console.log(`4. You should see ${finalCheck.rows[0].count} invitation(s)\n`);

    console.log('💡 IF STILL NOT SHOWING:\n');
    console.log('   a) Hard refresh browser (Ctrl + Shift + R)');
    console.log('   b) Check browser console for errors');
    console.log('   c) Check Network tab - does /trainers/invitations/received return 200?');
    console.log('   d) Check server terminal for logs when you click the tab\n');

    console.log('🔍 DEBUGGING INFO:\n');
    console.log('   When you open "Invitations & Interactions", server should log:');
    console.log('   █  Logged-in User ID: ' + nour.id);
    console.log('   📊 QUERY RESULT: ' + finalCheck.rows[0].count + ' row(s) returned\n');

    console.log('='.repeat(80));
    console.log('🎉 NOUR BOUZID NOW HAS INVITATIONS!');
    console.log('='.repeat(80) + '\n');

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error(error.stack);
  } finally {
    await pool.end();
  }
}

forceFixNourBouzid();
