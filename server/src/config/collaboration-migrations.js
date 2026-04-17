import pool from './database.js';

const runCollaborationMigrations = async () => {
  try {
    console.log('Starting collaboration system migrations...');

    // Migration 1: Create collaboration_requests table
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS collaboration_requests (
          id SERIAL PRIMARY KEY,
          trainer_id INTEGER NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
          company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
          title VARCHAR(255) NOT NULL,
          message TEXT,
          status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
          visibility BOOLEAN DEFAULT false,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✓ Created collaboration_requests table');
    } catch (err) {
      console.log('Note: collaboration_requests table:', err.message.substring(0, 100));
    }

    // Migration 2: Add indexes for collaboration_requests
    try {
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_collaboration_requests_trainer 
        ON collaboration_requests(trainer_id)
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_collaboration_requests_company 
        ON collaboration_requests(company_id)
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_collaboration_requests_status 
        ON collaboration_requests(status)
      `);
      console.log('✓ Added indexes to collaboration_requests table');
    } catch (err) {
      console.log('Note: collaboration_requests indexes:', err.message.substring(0, 100));
    }

    // Migration 3: Create trainer_documents table
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS trainer_documents (
          id SERIAL PRIMARY KEY,
          trainer_id INTEGER NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
          file_name VARCHAR(255) NOT NULL,
          file_path TEXT NOT NULL,
          document_type VARCHAR(100),
          file_size INTEGER,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✓ Created trainer_documents table');
    } catch (err) {
      console.log('Note: trainer_documents table:', err.message.substring(0, 100));
    }

    // Migration 4: Add index for trainer_documents
    try {
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_trainer_documents_trainer 
        ON trainer_documents(trainer_id)
      `);
      console.log('✓ Added indexes to trainer_documents table');
    } catch (err) {
      console.log('Note: trainer_documents indexes:', err.message.substring(0, 100));
    }

    // Migration 5: Create trainer_availability table
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS trainer_availability (
          id SERIAL PRIMARY KEY,
          trainer_id INTEGER NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
          start_date DATE NOT NULL,
          end_date DATE NOT NULL,
          notes TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT valid_date_range CHECK (end_date >= start_date)
        )
      `);
      console.log('✓ Created trainer_availability table');
    } catch (err) {
      console.log('Note: trainer_availability table:', err.message.substring(0, 100));
    }

    // Migration 6: Add index for trainer_availability
    try {
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_trainer_availability_trainer 
        ON trainer_availability(trainer_id)
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_trainer_availability_dates 
        ON trainer_availability(start_date, end_date)
      `);
      console.log('✓ Added indexes to trainer_availability table');
    } catch (err) {
      console.log('Note: trainer_availability indexes:', err.message.substring(0, 100));
    }

    // Migration 7: Add free_profile_views_used to companies table
    try {
      await pool.query(`
        ALTER TABLE companies
        ADD COLUMN IF NOT EXISTS free_profile_views_used INTEGER DEFAULT 0
      `);
      console.log('✓ Added free_profile_views_used column to companies table');
    } catch (err) {
      console.log('Note: free_profile_views_used column:', err.message.substring(0, 100));
    }

    // Migration 8: Create company_trainer_views table for tracking individual views
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS company_trainer_views (
          id SERIAL PRIMARY KEY,
          company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
          trainer_id INTEGER NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
          viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(company_id, trainer_id)
        )
      `);
      console.log('✓ Created company_trainer_views table');
    } catch (err) {
      console.log('Note: company_trainer_views table:', err.message.substring(0, 100));
    }

    // Migration 9: Add index for company_trainer_views
    try {
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_company_trainer_views_company 
        ON company_trainer_views(company_id)
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_company_trainer_views_trainer 
        ON company_trainer_views(trainer_id)
      `);
      console.log('✓ Added indexes to company_trainer_views table');
    } catch (err) {
      console.log('Note: company_trainer_views indexes:', err.message.substring(0, 100));
    }

    // Migration 10: Create training_collaborations table
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS training_collaborations (
          id SERIAL PRIMARY KEY,
          training_id INTEGER NOT NULL REFERENCES trainings(id) ON DELETE CASCADE,
          organisme_id INTEGER NOT NULL REFERENCES organismes(id) ON DELETE CASCADE,
          trainer_id INTEGER NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
          status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
          message TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(training_id, organisme_id, trainer_id)
        )
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_training_collaborations_training 
        ON training_collaborations(training_id)
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_training_collaborations_organisme 
        ON training_collaborations(organisme_id)
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_training_collaborations_trainer 
        ON training_collaborations(trainer_id)
      `);
      console.log('✓ Created training_collaborations table and indexes');
    } catch (err) {
      console.log('Note: training_collaborations table:', err.message.substring(0, 100));
    }

    console.log('✓ Collaboration system migrations completed!');
  } catch (error) {
    console.error('❌ Collaboration migration error:', error.message);
    throw error;
  }
};

export default runCollaborationMigrations;
