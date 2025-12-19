import pool from './src/config/database.js';

async function checkDocumentsSchema() {
  try {
    const result = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'trainer_documents';
    `);
    console.log('trainer_documents columns:');
    result.rows.forEach(row => console.log(`${row.column_name}: ${row.data_type}`));

    const dataResult = await pool.query(`
      SELECT trainer_id, type, file_url 
      FROM trainer_documents 
      WHERE type IN ('cv_standard', 'cv_malek')
      LIMIT 10;
    `);
    console.log('Sample CV documents:');
    dataResult.rows.forEach(row => console.log(JSON.stringify(row)));

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkDocumentsSchema();
