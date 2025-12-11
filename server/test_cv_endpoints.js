
import pool from './src/config/database.js';

const test = async () => {
  try {
    // Test the selection query
    const res = await pool.query(`
      SELECT 
        cd.downloaded_at,
        cd.cv_type,
        u.first_name, u.last_name, u.email,
        comp.id as company_id,
        comp.company_name, comp.logo_url
      FROM cv_downloads cd
      LEFT JOIN users u ON cd.downloader_id = u.id
      LEFT JOIN companies comp ON u.id = comp.user_id
      LIMIT 1
    `);
    console.log('✅ Query successful. Rows:', res.rows.length);
    if(res.rows.length > 0) console.log(res.rows[0]);
    process.exit(0);
  } catch (error) {
    console.error('❌ Query failed:', error);
    process.exit(1);
  }
};

test();
