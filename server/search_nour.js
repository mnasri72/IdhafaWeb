import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'idhafa_db',
  password: 'admin',
  port: 5432,
});

async function searchAllNour() {
  console.log('\n' + '='.repeat(80));
  console.log('🔍 SEARCHING ALL USERS WITH "NOUR" OR "BOUZID"');
  console.log('='.repeat(80) + '\n');

  try {
    // Search for any user with "nour" or "bouzid"
    const allNour = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.role, t.id as trainer_id
      FROM users u
      LEFT JOIN trainers t ON t.user_id = u.id
      WHERE u.first_name ILIKE '%nour%' 
         OR u.last_name ILIKE '%nour%'
         OR u.first_name ILIKE '%bouzid%'
         OR u.last_name ILIKE '%bouzid%'
         OR u.email ILIKE '%nour%'
         OR u.email ILIKE '%bouzid%'
      ORDER BY u.role, u.first_name
    `);

    console.log(`📊 Found ${allNour.rows.length} user(s) matching "nour" or "bouzid":\n`);

    if (allNour.rows.length === 0) {
      console.log('❌ No users found!\n');
      console.log('Listing ALL trainers in database:\n');
      
      const allTrainers = await pool.query(`
        SELECT u.id, u.email, u.first_name, u.last_name, t.id as trainer_id
        FROM users u
        JOIN trainers t ON t.user_id = u.id
        WHERE u.role = 'trainer'
        ORDER BY u.first_name, u.last_name
      `);

      allTrainers.rows.forEach((t, idx) => {
        console.log(`   ${idx + 1}. ${t.first_name} ${t.last_name}`);
        console.log(`      Email: ${t.email}`);
        console.log(`      User ID: ${t.id}`);
        console.log(`      Trainer ID: ${t.trainer_id}\n`);
      });
      
      process.exit(0);
    }

    allNour.rows.forEach((user, idx) => {
      console.log(`${idx + 1}. ${user.first_name} ${user.last_name}`);
      console.log(`   Email: ${user.email}`);
      console.log(`   User ID: ${user.id}`);
      console.log(`   Role: ${user.role} ${user.role === 'trainer' ? '✅' : '❌ Not a trainer!'}`);
      console.log(`   Trainer ID: ${user.trainer_id || 'N/A'}\n`);
    });

    // Find the trainer "Nour"
    const nourTrainer = allNour.rows.find(u => u.role === 'trainer');

    if (!nourTrainer) {
      console.log('❌ No TRAINER found with "nour" or "bouzid" in the name!\n');
      console.log('The user(s) found are NOT trainers (they have different roles).\n');
      console.log('📝 To fix this:\n');
      console.log('   1. Find the correct trainer email you want to test\n');
      console.log('   2. Or create a new trainer account with name "Nour Bouzid"\n');
      process.exit(0);
    }

    console.log('='.repeat(80));
    console.log(`✅ FOUND TRAINER: ${nourTrainer.first_name} ${nourTrainer.last_name}`);
    console.log('='.repeat(80) + '\n');

    // Check invitations for this trainer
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
    `, [nourTrainer.id]);

    console.log(`📧 Invitations: ${invitations.rows.length}\n`);

    if (invitations.rows.length === 0) {
      console.log('❌ NO invitations found. Creating one now...\n');

      const company = await pool.query(`
        SELECT u.id, c.company_name FROM users u
        JOIN companies c ON c.user_id = u.id
        WHERE u.role = 'company' LIMIT 1
      `);

      if (company.rows.length > 0) {
        await pool.query(`
          INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
          VALUES ($1, $2, $3, 'pending', NOW())
        `, [
          company.rows[0].id,
          nourTrainer.id,
          `Bonjour ${nourTrainer.first_name},\n\nNous souhaitons collaborer avec vous!`
        ]);
        console.log(`✅ Created invitation for ${nourTrainer.first_name} ${nourTrainer.last_name}\n`);
      }
    } else {
      console.log('✅ Invitations found:\n');
      invitations.rows.forEach((inv, idx) => {
        console.log(`   ${idx + 1}. From: ${inv.company_name || inv.sender_email}`);
        console.log(`      Status: ${inv.status}`);
        console.log(`      Date: ${inv.created_at}\n`);
      });
    }

    // Final status
    const finalCount = await pool.query(`
      SELECT COUNT(*) FROM invitations WHERE receiver_id = $1
    `, [nourTrainer.id]);

    console.log('='.repeat(80));
    console.log('✅ SUMMARY');
    console.log('='.repeat(80) + '\n');
    console.log(`👤 Name: ${nourTrainer.first_name} ${nourTrainer.last_name}`);
    console.log(`📧 Email: ${nourTrainer.email}`);
    console.log(`🆔 User ID: ${nourTrainer.id}`);
    console.log(`📬 Invitations: ${finalCount.rows[0].count}\n`);
    console.log('📝 TO SEE INVITATIONS:\n');
    console.log(`1. Log in with: ${nourTrainer.email}`);
    console.log('2. Go to /profile/trainer');
    console.log('3. Click "Invitations & Interactions"');
    console.log(`4. You should see ${finalCount.rows[0].count} invitation(s)!\n`);

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error(error.stack);
  } finally {
    await pool.end();
  }
}

searchAllNour();
