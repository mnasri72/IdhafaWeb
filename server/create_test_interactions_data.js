import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'idhafa_db',
  password: 'admin',
  port: 5432,
});

async function createTestData() {
  console.log('\n' + '='.repeat(80));
  console.log('🔧 CREATING TEST DATA FOR "INVITATIONS & INTERACTIONS"');
  console.log('='.repeat(80) + '\n');

  try {
    // 1. Get a sample trainer
    const trainerResult = await pool.query(`
      SELECT u.id, u.first_name, u.last_name, u.email, t.id as trainer_id
      FROM users u
      JOIN trainers t ON t.user_id = u.id
      WHERE u.role = 'trainer'
      LIMIT 1
    `);

    if (trainerResult.rows.length === 0) {
      console.log('❌ No trainers found. Please create a trainer account first.');
      return;
    }

    const trainer = trainerResult.rows[0];
    console.log(`✅ Using trainer: ${trainer.first_name} ${trainer.last_name} (${trainer.email})`);
    console.log(`   User ID: ${trainer.id}\n`);

    // 2. Get a sample company
    const companyResult = await pool.query(`
      SELECT u.id, u.first_name, u.last_name, u.email, c.company_name
      FROM users u
      JOIN companies c ON c.user_id = u.id
      WHERE u.role = 'company'
      LIMIT 1
    `);

    if (companyResult.rows.length === 0) {
      console.log('⚠️  No companies found. Creating test invitation without company...\n');
      
      // Create invitation from a regular user
      const testUser = await pool.query(`
        SELECT id, email FROM users WHERE role != 'trainer' LIMIT 1
      `);
      
      if (testUser.rows.length > 0) {
        await pool.query(`
          INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
          VALUES ($1, $2, $3, 'pending', NOW())
          ON CONFLICT DO NOTHING
        `, [
          testUser.rows[0].id,
          trainer.id,
          'Test invitation from regular user. Please check the Invitations section!'
        ]);
        console.log('✅ Created test invitation from regular user');
      }
    } else {
      const company = companyResult.rows[0];
      console.log(`✅ Using company: ${company.company_name || company.email}`);
      console.log(`   User ID: ${company.id}\n`);

      // 3. Create test invitation from company to trainer
      console.log('📧 Creating test invitation...');
      await pool.query(`
        INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
        VALUES ($1, $2, $3, 'pending', NOW())
        ON CONFLICT DO NOTHING
      `, [
        company.id,
        trainer.id,
        `Bonjour ${trainer.first_name}, nous aimerions collaborer avec vous pour une formation en développement web. Êtes-vous disponible pour discuter des détails?`
      ]);
      console.log(`✅ Created invitation from ${company.company_name || company.email} to ${trainer.first_name}\n`);

      // 4. Create test profile view
      console.log('👁️  Creating test profile view...');
      await pool.query(`
        INSERT INTO profile_views (viewer_id, viewed_id, created_at)
        VALUES ($1, $2, NOW())
      `, [company.id, trainer.id]);
      console.log(`✅ Created profile view: ${company.company_name || company.email} viewed ${trainer.first_name}'s profile\n`);
    }

    // 5. Verify created data
    console.log('='.repeat(80));
    console.log('🔍 VERIFICATION:');
    console.log('='.repeat(80) + '\n');

    const invCount = await pool.query('SELECT COUNT(*) FROM invitations WHERE receiver_id = $1', [trainer.id]);
    const viewCount = await pool.query('SELECT COUNT(*) FROM profile_views WHERE viewed_id = $1', [trainer.id]);

    console.log(`📧 Invitations for ${trainer.first_name}: ${invCount.rows[0].count}`);
    console.log(`👁️  Profile views for ${trainer.first_name}: ${viewCount.rows[0].count}\n`);

    console.log('='.repeat(80));
    console.log('✅ TEST DATA CREATED SUCCESSFULLY!');
    console.log('='.repeat(80));
    console.log('\n💡 NOW YOU CAN TEST:');
    console.log('   1. Log in as:', trainer.email);
    console.log('   2. Go to: http://localhost:5173/profile/trainer');
    console.log('   3. Click: "Invitations & Interactions" tab');
    console.log('   4. You should see the test invitation and profile view!\n');

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    console.error(error.stack);
  } finally {
    await pool.end();
  }
}

createTestData();
