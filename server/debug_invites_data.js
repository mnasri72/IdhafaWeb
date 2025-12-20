import pool from './src/config/database.js';

async function debug() {
  try {
    const companies = await pool.query('SELECT id, user_id, company_name FROM companies LIMIT 10');
    console.log('--- COMPANIES ---');
    console.table(companies.rows);

  } catch (err) {
    console.error('Debug script error:', err);
  } finally {
    await pool.end();
    process.exit(0);
  }
}
debug();
