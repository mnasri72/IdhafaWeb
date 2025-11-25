import pool from './config/database.js';

const addTrainingReviewsTable = async () => {
  try {
    console.log('📋 Creating training_reviews table...');
    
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

    console.log('✅ training_reviews table created successfully');
    
    // Check if table has the necessary indexes for performance
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_training_reviews_reviewer_training 
      ON training_reviews(reviewer_id, training_id)
    `);

    console.log('✅ Indexes created successfully');
    
  } catch (error) {
    console.error('❌ Error creating table:', error);
    throw error;
  } finally {
    await pool.end();
  }
};

addTrainingReviewsTable()
  .then(() => {
    console.log('✅ Migration completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  });
