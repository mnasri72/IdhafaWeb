
import pool from './src/config/database.js';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);

async function checkSchema() {
  try {
    const res = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns 
      WHERE table_name = 'invitations'
    `);
    const fs = require('fs');
    fs.writeFileSync('invitations_schema.txt', JSON.stringify(res.rows, null, 2));
    await pool.end();
  } catch (err) {
    console.error(err);
    await pool.end();
  }
}

checkSchema();
