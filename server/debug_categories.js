import pool from './src/config/database.js';

async function checkCategories() {
  try {
    const result = await pool.query(`
      SELECT DISTINCT domaine, domain_focus 
      FROM trainers 
      WHERE domaine IS NOT NULL OR domain_focus IS NOT NULL 
      LIMIT 10;
    `);
    console.log('Categories found:');
    console.table(result.rows);
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkCategories();
