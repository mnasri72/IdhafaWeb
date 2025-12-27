import pool from './src/config/database.js';

async function checkOrderUser() {
    try {
        const result = await pool.query(`
      SELECT fo.id, fo.user_id, fo.status, fo.training_title, u.email, u.first_name, u.last_name 
      FROM formation_orders fo 
      JOIN users u ON fo.user_id = u.id 
      WHERE fo.status = 'paid'
    `);
        console.log('Paid orders and their owners:');
        console.log(JSON.stringify(result.rows, null, 2));
        process.exit(0);
    } catch (e) {
        console.error(e.message);
        process.exit(1);
    }
}

checkOrderUser();
