import pool from './src/config/database.js';

/**
 * Migration Script: Populate payments_transactions from existing company_orders
 * Run this script to sync existing orders into the new payments tracking table
 */

const ensurePaymentsTransactionsTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS payments_transactions (
        id SERIAL PRIMARY KEY,
        transaction_type VARCHAR(50) NOT NULL CHECK (transaction_type IN ('subscription', 'training')),
        order_reference VARCHAR(100),
        payer_name VARCHAR(255),
        payer_email VARCHAR(255),
        company_name VARCHAR(255),
        user_email VARCHAR(255),
        pack_name VARCHAR(255),
        item_name VARCHAR(255),
        quantity INTEGER DEFAULT 1,
        unit_price NUMERIC(10,2),
        amount NUMERIC(10,2) NOT NULL,
        currency VARCHAR(3) DEFAULT 'DT',
        status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'paid', 'failed', 'refunded')),
        payment_method VARCHAR(100),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ payments_transactions table created or already exists');
  } catch (err) {
    console.error('✗ Error creating payments_transactions table:', err.message);
    throw err;
  }
};

const migrateCompanyOrders = async () => {
  try {
    // Get all existing company orders
    const result = await pool.query(`
      SELECT 
        o.id,
        o.order_reference,
        o.pack_name,
        o.amount,
        o.status,
        o.created_at,
        c.company_name,
        u.email as user_email
      FROM company_orders o
      LEFT JOIN companies c ON o.company_id = c.id
      LEFT JOIN users u ON c.user_id = u.id
    `);

    const orders = result.rows;
    console.log(`Found ${orders.length} company orders to migrate...`);

    if (orders.length === 0) {
      console.log('No orders to migrate.');
      return;
    }

    // Insert each order as a subscription transaction
    for (const order of orders) {
      await pool.query(`
        INSERT INTO payments_transactions (
          transaction_type,
          order_reference,
          company_name,
          user_email,
          pack_name,
          amount,
          currency,
          status,
          payment_method,
          created_at,
          updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        ON CONFLICT DO NOTHING
      `, [
        'subscription',
        order.order_reference,
        order.company_name,
        order.user_email,
        order.pack_name,
        order.amount,
        'DT',
        order.status === 'paid' ? 'completed' : order.status || 'pending',
        'virement_bancaire',
        order.created_at,
        new Date()
      ]);
    }

    console.log(`✓ Successfully migrated ${orders.length} orders to payments_transactions`);
  } catch (err) {
    console.error('✗ Error migrating company orders:', err.message);
    throw err;
  }
};

const main = async () => {
  try {
    console.log('Starting migration...\n');
    
    await ensurePaymentsTransactionsTable();
    await migrateCompanyOrders();
    
    console.log('\n✓ Migration completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('\n✗ Migration failed:', err);
    process.exit(1);
  }
};

main();
