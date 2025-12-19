import pool from './src/config/database.js';

async function checkCVSchema() {
  try {
    const result = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'trainers' AND (column_name LIKE '%cv%' OR column_name = 'cv_type');
    `);
    console.log('CV related columns:');
    result.rows.forEach(row => console.log(`${row.column_name}: ${row.data_type}`));

    const dataResult = await pool.query(`
      SELECT id, cv_url, cv_malek_url, has_cv_malek 
      FROM trainers 
      WHERE cv_url IS NOT NULL OR cv_malek_url IS NOT NULL OR has_cv_malek = true
      LIMIT 10;
    `);
    console.log('Sample data (trainers with CVs):');
    dataResult.rows.forEach(row => console.log(JSON.stringify(row)));

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkCVSchema();
