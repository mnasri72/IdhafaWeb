import pool from './src/config/database.js';

async function checkInvitationSchema() {
  try {
    const tables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_name LIKE '%invit%'
    `);
    console.log('Tables found:', tables.rows.map(t => t.table_name));

    for (const table of tables.rows.map(t => t.table_name)) {
      console.log(`\n--- Table: ${table} ---`);
      const cols = await pool.query(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = $1
      `, [table]);
      cols.rows.forEach(row => console.log(`${row.column_name}: ${row.data_type}`));
    }

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkInvitationSchema();
