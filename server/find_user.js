import pool from './src/config/database.js';

async function findUser() {
  try {
    const res = await pool.query("SELECT id, email, password FROM users LIMIT 1");
    console.log('User found:', res.rows[0]);
  } catch (err) {
    console.error(err);
  } finally {
    pool.end();
  }
}

findUser();
