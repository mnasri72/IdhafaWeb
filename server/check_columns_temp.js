import pool from './src/config/database.js';

const checkColumns = async () => {
  try {
    const res = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'trainers'");
    console.log('Columns:', res.rows.map(r => r.column_name));
    process.exit(0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
};

checkColumns();
