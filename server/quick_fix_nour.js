import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'idhafa_db',
  password: 'admin',
  port: 5432,
});

const email = 'nourelhoudaabdellaoui2023@gmail.com';

async function quickFix() {
  try {
    // Get user
    const user = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    
    if (user.rows.length === 0) {
      console.log(`User ${email} not found!`);
      await pool.end();
      return;
    }

    const userId = user.rows[0].id;
    console.log(`Found user ID: ${userId}`);
    console.log(`Name: ${user.rows[0].first_name} ${user.rows[0].last_name}`);
    console.log(`Role: ${user.rows[0].role}`);

    // Check invitations
    const invCount = await pool.query('SELECT COUNT(*) FROM invitations WHERE receiver_id = $1', [userId]);
    console.log(`Current invitations: ${invCount.rows[0].count}`);

    if (parseInt(invCount.rows[0].count) === 0) {
      // Get a company
      const comp = await pool.query(`
        SELECT u.id, c.company_name FROM users u 
        JOIN companies c ON c.user_id = u.id 
        WHERE u.role = 'company' LIMIT 1
      `);

      if (comp.rows.length > 0) {
        // Create invitation
        await pool.query(`
          INSERT INTO invitations (sender_id, receiver_id, message, status, created_at)
          VALUES ($1, $2, $3, 'pending', NOW())
        `, [comp.rows[0].id, userId, `Bonjour, invitation test from ${comp.rows[0].company_name}`]);

        console.log(`Created invitation from ${comp.rows[0].company_name}`);

        // Create profile view
        await pool.query(`
          INSERT INTO profile_views (viewer_id, viewed_id, created_at)
          VALUES ($1, $2, NOW()) ON CONFLICT DO NOTHING
        `, [comp.rows[0].id, userId]);

        console.log(`Created profile view`);
      }
    }

    // Final count
    const final = await pool.query('SELECT COUNT(*) FROM invitations WHERE receiver_id = $1', [userId]);
    console.log(`\nFinal invitation count: ${final.rows[0].count}`);
    console.log(`\nLog in with: ${email}`);
    console.log(`Then go to /profile/trainer -> Invitations & Interactions`);
    console.log(`You should see ${final.rows[0].count} invitation(s)!`);

  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await pool.end();
  }
}

quickFix();
