import pool from './database.js';

const runNotificationsMigrations = async () => {
  try {
    console.log('Starting notifications system migrations...');

    // Migration 1: Create notifications table
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS notifications (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          type VARCHAR(100) NOT NULL,
          title VARCHAR(255) NOT NULL,
          message TEXT NOT NULL,
          data JSONB DEFAULT '{}',
          read BOOLEAN DEFAULT false,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✓ Created notifications table');
    } catch (err) {
      console.log('Note: notifications table:', err.message.substring(0, 100));
    }

    // Migration 2: Add indexes for notifications
    try {
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_notifications_user 
        ON notifications(user_id)
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_notifications_read 
        ON notifications(read)
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_notifications_created 
        ON notifications(created_at DESC)
      `);
      console.log('✓ Added indexes to notifications table');
    } catch (err) {
      console.log('Note: notifications indexes:', err.message.substring(0, 100));
    }

    console.log('✓ Notifications system migrations completed!');
  } catch (error) {
    console.error('❌ Notifications migration error:', error.message);
    throw error;
  }
};

export default runNotificationsMigrations;
