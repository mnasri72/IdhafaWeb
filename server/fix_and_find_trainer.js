import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'idhafa_db',
  password: 'admin',
  port: 5432,
});

async function fixAndFindCorrectTrainer() {
  console.log('\n' + '='.repeat(80));
  console.log('🔧 FIXING PROFILE_VIEWS TABLE & FINDING CORRECT TRAINER');
  console.log('='.repeat(80) + '\n');

  try {
    // 1. Fix profile_views table schema
    console.log('1️⃣ Fixing profile_views table schema...\n');
    
    // Check if created_at column exists
    const columnCheck = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'profile_views' AND column_name = 'created_at'
    `);

    if (columnCheck.rows.length === 0) {
      console.log('   ⚠️  Column created_at is missing. Adding it...');
      await pool.query(`
        ALTER TABLE profile_views 
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      `);
      console.log('   ✅ Added created_at column!\n');
    } else {
      console.log('   ✅ created_at column already exists\n');
    }

    // 2. Find which trainers have the invitations
    console.log('2️⃣ Finding which trainers have invitations...\n');
    
    const trainersWithInvitations = await pool.query(`
      SELECT 
        u.id as user_id,
        u.email,
        u.first_name,
        u.last_name,
        COUNT(i.id) as invitation_count,
        COUNT(CASE WHEN i.status = 'pending' THEN 1 END) as pending_count
      FROM users u
      JOIN trainers t ON t.user_id = u.id
      LEFT JOIN invitations i ON i.receiver_id = u.id
      WHERE u.role = 'trainer'
      GROUP BY u.id, u.email, u.first_name, u.last_name
      HAVING COUNT(i.id) > 0
      ORDER BY COUNT(i.id) DESC
    `);

    if (trainersWithInvitations.rows.length === 0) {
      console.log('   ❌ No trainers have invitations!\n');
      console.log('   Creating test invitation for a trainer...\n');
      
      // Get first trainer and first company
      const trainer = await pool.query(`
        SELECT u.id FROM users u 
        JOIN trainers t ON t.user_id = u.id 
        WHERE u.role = 'trainer' LIMIT 1
      `);
      
      const company = await pool.query(`
        SELECT u.id FROM users u 
        WHERE u.role = 'company' LIMIT 1
      `);
      
      if (trainer.rows.length > 0 && company.rows.length > 0) {
        await pool.query(`
          INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
          VALUES ($1, $2, $3, 'pending', NOW())
        `, [
          company.rows[0].id,
          trainer.rows[0].id,
          'Test invitation - Please check your invitations section!'
        ]);
        console.log('   ✅ Created test invitation\n');
        
        // Re-query to get the trainer with invitation
        const recheck = await pool.query(`
          SELECT u.id, u.email FROM users u
          JOIN invitations i ON i.receiver_id = u.id
          WHERE u.id = $1
        `, [trainer.rows[0].id]);
        
        trainersWithInvitations.rows.push({
          user_id: recheck.rows[0].id,
          email: recheck.rows[0].email,
          invitation_count: 1,
          pending_count: 1
        });
      }
    }

    console.log('   📊 Trainers with invitations:\n');
    trainersWithInvitations.rows.forEach((trainer, idx) => {
      console.log(`   ${idx + 1}. ${trainer.email}`);
      console.log(`      User ID: ${trainer.user_id}`);
      console.log(`      Total invitations: ${trainer.invitation_count}`);
      console.log(`      Pending: ${trainer.pending_count}\n`);
    });

    // 3. Show detailed invitations for first trainer
    if (trainersWithInvitations.rows.length > 0) {
      const targetTrainer = trainersWithInvitations.rows[0];
      
      console.log('3️⃣ Invitations for ' + targetTrainer.email + ':\n');
      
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
      `, [targetTrainer.user_id]);

      invitations.rows.forEach((inv, idx) => {
        console.log(`   ${idx + 1}. From: ${inv.company_name || inv.sender_email}`);
        console.log(`      Status: ${inv.status}`);
        console.log(`      Message: "${inv.message?.substring(0, 60)}..."`);
        console.log(`      Date: ${inv.created_at}\n`);
      });

      // 4. Check profile views for this trainer
      console.log('4️⃣ Profile views for ' + targetTrainer.email + ':\n');
      
      const views = await pool.query(`
        SELECT 
          pv.id,
          pv.created_at,
          u.email as viewer_email,
          c.company_name
        FROM profile_views pv
        LEFT JOIN users u ON pv.viewer_id = u.id
        LEFT JOIN companies c ON c.user_id = u.id
        WHERE pv.viewed_id = $1
        ORDER BY pv.created_at DESC
        LIMIT 10
      `, [targetTrainer.user_id]);

      if (views.rows.length > 0) {
        views.rows.forEach((view, idx) => {
          const viewerName = view.company_name || view.viewer_email || 'Anonymous';
          console.log(`   ${idx + 1}. ${viewerName}`);
          console.log(`      Viewed on: ${view.created_at}\n`);
        });
      } else {
        console.log('   No profile views yet\n');
        console.log('   Creating test profile view...\n');
        
        const company = await pool.query(`SELECT id FROM users WHERE role = 'company' LIMIT 1`);
        if (company.rows.length > 0) {
          await pool.query(`
            INSERT INTO profile_views (viewer_id, viewed_id, created_at)
            VALUES ($1, $2, NOW())
          `, [company.rows[0].id, targetTrainer.user_id]);
          console.log('   ✅ Created test profile view\n');
        }
      }

      // 5. FINAL INSTRUCTIONS
      console.log('='.repeat(80));
      console.log('✅ ALL FIXED! HERE\'S WHAT TO DO:');
      console.log('='.repeat(80));
      console.log('\n📝 STEP-BY-STEP INSTRUCTIONS:\n');
      console.log(`1. Log in with this email: ${targetTrainer.email}`);
      console.log('   (If you don\'t know the password, reset it in the database)\n');
      console.log('2. Go to: http://localhost:5173/profile/trainer\n');
      console.log('3. Click the "Invitations & Interactions" tab\n');
      console.log('4. You should now see:\n');
      console.log(`   ✅ ${targetTrainer.invitation_count} invitation(s) in "Invitations reçues"`);
      console.log(`   ✅ Profile views in "Entreprises qui ont consulté mon profil"\n`);
      console.log('='.repeat(80));
      console.log('🎯 ALTERNATIVE: If you want to see data on DIFFERENT trainer:\n');
      console.log('='.repeat(80) + '\n');
      
      console.log('Log in as one of these trainers:\n');
      trainersWithInvitations.rows.forEach((t, idx) => {
        console.log(`${idx + 1}. ${t.email} (${t.invitation_count} invitations)`);
      });
      console.log('');
    }

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error(error.stack);
  } finally {
    await pool.end();
  }
}

fixAndFindCorrectTrainer();
