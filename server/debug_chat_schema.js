import pool from './src/config/database.js';

async function checkChatSchema() {
  try {
    console.log('--- Table: conversations ---');
    const convCols = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'conversations'
    `);
    convCols.rows.forEach(row => console.log(`${row.column_name}: ${row.data_type}`));

    console.log('\n--- Table: messages ---');
    const msgCols = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'messages'
    `);
    msgCols.rows.forEach(row => console.log(`${row.column_name}: ${row.data_type}`));

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkChatSchema();
