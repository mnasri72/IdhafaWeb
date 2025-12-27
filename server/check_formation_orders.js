import pool from './src/config/database.js';

async function checkFormationOrders() {
    try {
        console.log('=== Checking formation_orders table ===\n');

        // Check if table exists
        const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'formation_orders'
      );
    `);
        console.log('Table exists:', tableCheck.rows[0].exists);

        if (!tableCheck.rows[0].exists) {
            console.log('\n>>> formation_orders table does NOT exist! <<<');
            console.log('The table needs to be created. Restart the server to auto-create it.');
            process.exit(0);
        }

        // Get all orders
        const orders = await pool.query(`
      SELECT id, user_id, training_id, order_reference, training_title, status, payment_method, created_at
      FROM formation_orders
      ORDER BY id DESC
      LIMIT 20
    `);
        console.log('\nAll formation orders:');
        console.table(orders.rows);

        // Get paid orders
        const paidOrders = await pool.query(`
      SELECT fo.*, u.email, u.first_name, u.last_name
      FROM formation_orders fo
      JOIN users u ON fo.user_id = u.id
      WHERE fo.status = 'paid'
      ORDER BY fo.id DESC
    `);
        console.log('\nPaid formation orders:');
        console.table(paidOrders.rows);

        // Get pending orders 
        const pendingOrders = await pool.query(`
      SELECT id, user_id, training_id, status, payment_method, order_reference
      FROM formation_orders
      WHERE status = 'pending'
    `);
        console.log('\nPending orders (need admin activation):');
        console.table(pendingOrders.rows);

        process.exit(0);
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

checkFormationOrders();
