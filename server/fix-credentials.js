import bcrypt from 'bcryptjs';
import pkg from 'pg';
const { Pool } = pkg;
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD
});

async function fixCredentials() {
  try {
    console.log('🔧 Fixing user credentials...\n');

    // Hash passwords
    const adminPassword = await bcrypt.hash('admin123', 10);
    const trainerPassword = await bcrypt.hash('trainer123', 10);
    const companyPassword = await bcrypt.hash('company123', 10);
    const studentPassword = await bcrypt.hash('student123', 10);

    console.log('✅ Passwords hashed successfully\n');

    // Update admin
    await pool.query(
      'UPDATE users SET password = $1 WHERE email = $2',
      [adminPassword, 'admin@idhafa.com']
    );
    console.log('✅ Admin password updated: admin@idhafa.com / admin123');

    // Update trainers
    const trainerEmails = [
      'samir.khalil@example.com',
      'fatma.ben@example.com',
      'mohamed.gharbi@example.com',
      'amira.sassi@example.com',
      'karim.trabelsi@example.com',
      'leila.mezghani@example.com'
    ];

    for (const email of trainerEmails) {
      await pool.query(
        'UPDATE users SET password = $1 WHERE email = $2',
        [trainerPassword, email]
      );
      console.log(`✅ Trainer password updated: ${email} / trainer123`);
    }

    // Update company
    await pool.query(
      'UPDATE users SET password = $1 WHERE email = $2',
      [companyPassword, 'techcorp@example.com']
    );
    console.log('✅ Company password updated: techcorp@example.com / company123');

    // Create or update a student user for testing
    const studentCheck = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      ['student@example.com']
    );

    if (studentCheck.rows.length === 0) {
      // Create student user
      const studentResult = await pool.query(
        `INSERT INTO users (email, password, role, first_name, last_name, phone, is_verified, is_approved)
         VALUES ($1, $2, 'student', 'Ahmed', 'Student', '+216 20 999 888', TRUE, TRUE)
         RETURNING id`,
        ['student@example.com', studentPassword]
      );

      // Create student profile
      await pool.query(
        'INSERT INTO students (user_id) VALUES ($1)',
        [studentResult.rows[0].id]
      );
      console.log('✅ Student created: student@example.com / student123');
    } else {
      // Update existing student
      await pool.query(
        'UPDATE users SET password = $1 WHERE email = $2',
        [studentPassword, 'student@example.com']
      );
      console.log('✅ Student password updated: student@example.com / student123');
    }

    console.log('\n🎉 All credentials fixed successfully!\n');
    console.log('📋 Test Credentials:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('Admin:    admin@idhafa.com / admin123');
    console.log('Student:  student@example.com / student123');
    console.log('Company:  techcorp@example.com / company123');
    console.log('Trainer:  samir.khalil@example.com / trainer123');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  } catch (error) {
    console.error('❌ Error fixing credentials:', error.message);
    console.error(error);
  } finally {
    await pool.end();
  }
}

fixCredentials();
