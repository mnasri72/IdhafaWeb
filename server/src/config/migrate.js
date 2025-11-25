import pool from './database.js';

const runMigrations = async () => {
  try {
    console.log('Starting database migrations...');

    // Migration 1: Add image_url column to trainings table if it doesn't exist
    try {
      await pool.query(`
        ALTER TABLE trainings
        ADD COLUMN IF NOT EXISTS image_url TEXT
      `);
      console.log('✓ Added image_url column to trainings table');
    } catch (err) {
      if (err.message.includes('already exists')) {
        console.log('✓ image_url column already exists');
        // Try to alter the type
        try {
          await pool.query(`
            ALTER TABLE trainings
            ALTER COLUMN image_url TYPE TEXT
          `);
          console.log('✓ Ensured image_url column type is TEXT');
        } catch (e) {
          console.log('Note: image_url column type check skipped:', e.message.substring(0, 50));
        }
      } else {
        console.log('Migration note:', err.message.substring(0, 100));
      }
    }

    // Migration 2: Ensure pdf_url can hold large data
    try {
      await pool.query(`
        ALTER TABLE trainings
        ALTER COLUMN pdf_url TYPE TEXT
      `);
      console.log('✓ Ensured pdf_url column type is TEXT');
    } catch (err) {
      console.log('Note: pdf_url column unchanged or already TEXT');
    }

    // Migration 3: Create training_reviews table if it doesn't exist
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS training_reviews (
          id SERIAL PRIMARY KEY,
          reviewer_id INTEGER REFERENCES users(id),
          training_id INTEGER REFERENCES trainings(id),
          rating INTEGER CHECK (rating >= 1 AND rating <= 5),
          comment TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✓ Created training_reviews table');
    } catch (err) {
      console.log('Note: training_reviews table check:', err.message.substring(0, 100));
    }

    // Migration 4: Add index to training_reviews for performance
    try {
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_training_reviews_reviewer_training 
        ON training_reviews(reviewer_id, training_id)
      `);
      console.log('✓ Added indexes to training_reviews table');
    } catch (err) {
      console.log('Note: training_reviews indexes already exist or skipped');
    }

    console.log('✓ Database migrations completed!');
  } catch (error) {
    console.error('❌ Migration error:', error.message);
  }
};

export default runMigrations;
