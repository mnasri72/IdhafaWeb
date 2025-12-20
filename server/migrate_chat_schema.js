import pool from './src/config/database.js';

async function migrateChatSchema() {
  try {
    console.log('--- Migrating Database Schema ---');
    
    // Update messages table
    await pool.query(`
      ALTER TABLE messages 
      ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS read_at TIMESTAMP
    `);
    console.log('✅ Added columns to messages table');

    // Update invitations table
    await pool.query(`
      ALTER TABLE invitations 
      ADD COLUMN IF NOT EXISTS is_seen BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS seen_at TIMESTAMP
    `);
    console.log('✅ Added columns to invitations table');

    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

migrateChatSchema();
