import pool from './database.js';
import runCollaborationMigrations from './collaboration-migrations.js';
import runNotificationsMigrations from './notifications-migrations.js';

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

    // Migration 5: Create quotation_requests table if it doesn't exist
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS quotation_requests (
          id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          training_id INTEGER REFERENCES trainings(id) ON DELETE CASCADE,
          num_participants INTEGER NOT NULL,
          subtotal DECIMAL(10, 2) NOT NULL,
          tva DECIMAL(10, 2) NOT NULL,
          total DECIMAL(10, 2) NOT NULL,
          user_email VARCHAR(255),
          user_first_name VARCHAR(100),
          user_last_name VARCHAR(100),
          user_phone VARCHAR(20),
          user_role VARCHAR(50),
          training_title VARCHAR(255),
          training_price DECIMAL(10, 2),
          status VARCHAR(50) DEFAULT 'pending',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✓ Created quotation_requests table');
    } catch (err) {
      console.log('Note: quotation_requests table check:', err.message.substring(0, 100));
    }

    // Migration 6: Add index to quotation_requests for performance
    try {
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_quotation_requests_created_at 
        ON quotation_requests(created_at DESC)
      `);
      console.log('✓ Added indexes to quotation_requests table');
    } catch (err) {
      console.log('Note: quotation_requests indexes already exist or skipped');
    }

    // Migration 7: Create landing_page_sections table
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS landing_page_sections (
          id SERIAL PRIMARY KEY,
          section_key VARCHAR(50) UNIQUE NOT NULL,
          title VARCHAR(255),
          description TEXT,
          image_url TEXT,
          button_text VARCHAR(100),
          button_link VARCHAR(255),
          is_visible BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✓ Created landing_page_sections table');

      // Seed default data if empty
      const countResult = await pool.query('SELECT COUNT(*) FROM landing_page_sections');
      if (parseInt(countResult.rows[0].count) === 0) {
        await pool.query(`
          INSERT INTO landing_page_sections (section_key, title, description, button_text, button_link)
          VALUES 
            ('organisme', 'Organisme de Formation', 'Les formateurs sont notre ressource essentielle !', 'Rechercher des formateurs', '/formateurs'),
            ('trainer', 'Vous êtes Formateur ?', 'Rejoignez notre réseau national', 'Rejoindre le réseau', '/register'),
            ('tenders', 'Découvrez les opportunités', 'Accédez à un large éventail d''appels d''offres', 'Explorer les Appels d''Offres', '/appels-offres')
        `);
        console.log('✓ Seeded landing_page_sections table');
      }
    } catch (err) {
      console.log('Note: landing_page_sections table check:', err.message.substring(0, 100));
    }

    // Migration: Create missions table if it doesn't exist
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS missions (
          id SERIAL PRIMARY KEY,
          company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
          trainer_id INTEGER REFERENCES trainers(id) ON DELETE CASCADE,
          title VARCHAR(500) NOT NULL,
          description TEXT NOT NULL,
          location VARCHAR(255),
          tags TEXT[],
          requirements TEXT,
          compensation VARCHAR(255),
          is_remote BOOLEAN DEFAULT FALSE,
          status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'closed', 'draft')),
          source VARCHAR(20) DEFAULT 'company',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✓ Created missions table');

      // Add indexes for performance
      await pool.query('CREATE INDEX IF NOT EXISTS idx_missions_company_id ON missions(company_id)');
      await pool.query('CREATE INDEX IF NOT EXISTS idx_missions_trainer_id ON missions(trainer_id)');
      await pool.query('CREATE INDEX IF NOT EXISTS idx_missions_status ON missions(status)');
      await pool.query('CREATE INDEX IF NOT EXISTS idx_missions_created_at ON missions(created_at DESC)');
    } catch (err) {
      console.log('Note: missions table setup:', err.message.substring(0, 100));
    }

    // Migration 8: Create invitations table if it doesn't exist
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS invitations (
          id SERIAL PRIMARY KEY,
          sender_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
          receiver_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          message TEXT,
          status VARCHAR(50) DEFAULT 'pending',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          responded_at TIMESTAMP
        )
      `);
      console.log('✓ Created invitations table');
    } catch (err) {
      console.log('Note: invitations table check:', err.message.substring(0, 100));
    }

    // Migration: Add missing columns to invitations
    try {
      await pool.query(`
        ALTER TABLE invitations 
        ADD COLUMN IF NOT EXISTS is_seen BOOLEAN DEFAULT FALSE,
        ADD COLUMN IF NOT EXISTS seen_at TIMESTAMP
      `);
      console.log('✓ Added is_seen and seen_at columns to invitations table');
    } catch (err) {
      console.log('Note: invitations column addition:', err.message.substring(0, 100));
    }

    // Migration 9: Create profile_views table if it doesn't exist
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS profile_views (
          id SERIAL PRIMARY KEY,
          viewer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
          viewed_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✓ Created profile_views table');
    } catch (err) {
      console.log('Note: profile_views table check:', err.message.substring(0, 100));
    }

    // Migration 10: Create trainer_visibility table if it doesn't exist
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS trainer_visibility (
          id SERIAL PRIMARY KEY,
          user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
          show_email BOOLEAN DEFAULT TRUE,
          show_phone BOOLEAN DEFAULT TRUE,
          show_photo BOOLEAN DEFAULT TRUE,
          show_hourly_rate BOOLEAN DEFAULT TRUE,
          show_documents BOOLEAN DEFAULT TRUE,
          show_availability BOOLEAN DEFAULT TRUE,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✓ Created trainer_visibility table');
    } catch (err) {
      console.log('Note: trainer_visibility table check:', err.message.substring(0, 100));
    }

    // Migration 11: Create reviews table for trainer ratings and reviews
    try {
      await pool.query(`
        DROP TABLE IF EXISTS reviews CASCADE
      `);
      console.log('✓ Dropped old reviews table if it existed');
    } catch (err) {
      console.log('Note: No old reviews table to drop');
    }

    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS reviews (
          id SERIAL PRIMARY KEY,
          trainer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL,
          user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
          rating DECIMAL(3,1) NOT NULL CHECK (rating >= 0 AND rating <= 5),
          comment TEXT NOT NULL,
          author_name VARCHAR(255),
          company_name VARCHAR(255),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✓ Created reviews table');
    } catch (err) {
      console.log('Note: reviews table check:', err.message.substring(0, 100));
    }

    // Create indexes for reviews table
    try {
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_reviews_trainer_id ON reviews(trainer_id);
        CREATE INDEX IF NOT EXISTS idx_reviews_company_id ON reviews(company_id);
        CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON reviews(user_id);
        CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at DESC)
      `);
      console.log('✓ Created reviews table indexes');
    } catch (err) {
      console.log('Note: reviews indexes already exist');
    }

    // Create trigger for reviews updated_at
    try {
      await pool.query(`
        CREATE OR REPLACE FUNCTION update_reviews_timestamp()
        RETURNS TRIGGER AS $$
        BEGIN
          NEW.updated_at = CURRENT_TIMESTAMP;
          RETURN NEW;
        END;
        $$ LANGUAGE plpgsql
      `);
      console.log('✓ Created reviews timestamp function');
    } catch (err) {
      console.log('Note: reviews function check:', err.message.substring(0, 100));
    }

    try {
      await pool.query(`
        DROP TRIGGER IF EXISTS trigger_reviews_updated_at ON reviews;
        CREATE TRIGGER trigger_reviews_updated_at
        BEFORE UPDATE ON reviews
        FOR EACH ROW
        EXECUTE FUNCTION update_reviews_timestamp()
      `);
      console.log('✓ Created reviews timestamp trigger');
    } catch (err) {
      console.log('Note: reviews trigger check:', err.message.substring(0, 100));
    }

    // Insert sample reviews if table is empty
    try {
      const countResult = await pool.query('SELECT COUNT(*) FROM reviews');
      const reviewCount = countResult.rows[0].count;

      if (reviewCount === 0) {
        await pool.query(`
          INSERT INTO reviews (trainer_id, user_id, rating, comment, author_name, company_name)
          VALUES 
            (1, 2, 5.0, 'Excellent formateur! Très pédagogue et patient. Les cours sont bien structurés et faciles à comprendre.', 'Ahmed Khalil', 'Tech Solutions Tunisia'),
            (1, 3, 4.5, 'Formation de haute qualité. Le formateur explique bien les concepts complexes. Je recommande vivement!', 'Fatima Ben Ahmed', 'Digital Innovations SARL'),
            (1, 4, 5.0, 'Meilleur formateur que j''ai jamais eu. Professionnel, dévoué et toujours disponible pour répondre aux questions.', 'Mohamed Saïd', 'Smart Business Group'),
            (1, 5, 4.0, 'Bonne formation avec des exemples pratiques. Pourrait ajouter plus de cas d''étude en temps réel.', 'Layla Mansouri', 'Web Development Co.'),
            (1, 6, 5.0, 'Formation transformatrice! J''ai appris énormément de choses utiles que j''utilise maintenant au travail.', 'Karim Belkhir', 'Enterprise Solutions LLC'),
            (1, 7, 4.0, 'Très professionnels et compétents. Les supports de cours sont bien préparés et faciles à suivre.', 'Nadia Rouissi', 'Data Analytics Hub')
        `);
        console.log('✓ Inserted sample reviews');
      } else {
        console.log('✓ Reviews table already has data');
      }
    } catch (err) {
      console.log('Note: reviews sample data check:', err.message.substring(0, 100));
    }

    // Migration 9: Create trainer_availabilities table for availability management
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS trainer_availabilities (
          id SERIAL PRIMARY KEY,
          trainer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          date DATE NOT NULL,
          available BOOLEAN NOT NULL DEFAULT false,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(trainer_id, date)
        )
      `);
      console.log('✓ Created trainer_availabilities table');
    } catch (err) {
      console.log('Note: trainer_availabilities table check:', err.message.substring(0, 100));
    }

    // Create indexes for trainer_availabilities
    try {
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_trainer_availabilities_trainer_id ON trainer_availabilities(trainer_id);
        CREATE INDEX IF NOT EXISTS idx_trainer_availabilities_date ON trainer_availabilities(date);
        CREATE INDEX IF NOT EXISTS idx_trainer_availabilities_trainer_date ON trainer_availabilities(trainer_id, date)
      `);
      console.log('✓ Created trainer_availabilities indexes');
    } catch (err) {
      console.log('Note: trainer_availabilities indexes already exist');
    }

    // Create trigger for trainer_availabilities updated_at
    try {
      await pool.query(`
        CREATE OR REPLACE FUNCTION update_trainer_availabilities_timestamp()
        RETURNS TRIGGER AS $$
        BEGIN
          NEW.updated_at = CURRENT_TIMESTAMP;
          RETURN NEW;
        END;
        $$ LANGUAGE plpgsql
      `);
      console.log('✓ Created trainer_availabilities timestamp function');
    } catch (err) {
      console.log('Note: trainer_availabilities function check:', err.message.substring(0, 100));
    }

    try {
      await pool.query(`
        DROP TRIGGER IF EXISTS trigger_trainer_availabilities_updated_at ON trainer_availabilities;
        CREATE TRIGGER trigger_trainer_availabilities_updated_at
        BEFORE UPDATE ON trainer_availabilities
        FOR EACH ROW
        EXECUTE FUNCTION update_trainer_availabilities_timestamp()
      `);
      console.log('✓ Created trainer_availabilities timestamp trigger');
    } catch (err) {
      console.log('Note: trainer_availabilities trigger check:', err.message.substring(0, 100));
    }

    // Run collaboration system migrations
    // Migration: Add credits to companies
    try {
      await pool.query(`
        ALTER TABLE companies
        ADD COLUMN IF NOT EXISTS credits INTEGER DEFAULT 50
      `);
      console.log('✓ Added credits column to companies table');
    } catch (err) {
      console.log('Note: credits column check:', err.message.substring(0, 100));
    }

    // Migration: Create credit_transactions table
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS credit_transactions (
          id SERIAL PRIMARY KEY,
          company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
          amount INTEGER NOT NULL,
          description VARCHAR(255) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✓ Created credit_transactions table');
    } catch (err) {
      console.log('Note: credit_transactions table check:', err.message.substring(0, 100));
    }

    await runCollaborationMigrations();

    // Run notifications system migrations
    await runNotificationsMigrations();

    // Migration: Enhance Student Profile - Add fields to users and students
    try {
      // Add columns to users table
      await pool.query(`
        ALTER TABLE users
        ADD COLUMN IF NOT EXISTS birth_date DATE,
        ADD COLUMN IF NOT EXISTS country VARCHAR(100),
        ADD COLUMN IF NOT EXISTS city VARCHAR(100)
      `);
      console.log('✓ Added extended profile fields to users table');

      // Add columns to students table
      await pool.query(`
        ALTER TABLE students
        ADD COLUMN IF NOT EXISTS education_level VARCHAR(100),
        ADD COLUMN IF NOT EXISTS study_field VARCHAR(255),
        ADD COLUMN IF NOT EXISTS training_type VARCHAR(100),
        ADD COLUMN IF NOT EXISTS goal TEXT
      `);
      console.log('✓ Added extended profile fields to students table');
    } catch (err) {
      console.log('Note: Student profile migration check:', err.message.substring(0, 100));
    }

    // Migration: Create certificates table
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS certificates (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          training_id INTEGER REFERENCES trainings(id) ON DELETE SET NULL,
          trainer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
          type VARCHAR(50) DEFAULT 'presentiel',
          status VARCHAR(50) DEFAULT 'pending',
          issue_date DATE,
          certificate_url TEXT,
          training_title VARCHAR(255),
          trainer_name VARCHAR(255),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✓ Created certificates table');
    } catch (err) {
      console.log('Note: certificates table check:', err.message.substring(0, 100));
    }

    // Migration 10: Add pricing columns to trainers table
    try {
      // Check if columns exist and add them if they don't
      await pool.query(`
      ALTER TABLE trainers
      ADD COLUMN IF NOT EXISTS daily_rate DECIMAL(10, 2),
      ADD COLUMN IF NOT EXISTS hourly_rate DECIMAL(10, 2),
      ADD COLUMN IF NOT EXISTS custom_offers TEXT,
      ADD COLUMN IF NOT EXISTS show_pricing_publicly BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS cv_downloads INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS can_create_trainings BOOLEAN DEFAULT true
    `);
      console.log('✓ Added pricing and metrics columns to trainers table');
    } catch (err) {
      if (err.message.includes('already exists')) {
        console.log('✓ Pricing and metrics columns already exist');
      } else {
        console.log('Note: Pricing columns check:', err.message.substring(0, 100));
      }
    }

    // Migration 11: Create trainer_privacy_settings table for privacy toggles
    try {
      await pool.query(`
      CREATE TABLE IF NOT EXISTS trainer_privacy_settings (
        id SERIAL PRIMARY KEY,
        trainer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        show_phone BOOLEAN DEFAULT TRUE,
        show_email BOOLEAN DEFAULT TRUE,
        show_photo BOOLEAN DEFAULT TRUE,
        show_rating BOOLEAN DEFAULT TRUE,
        show_availability BOOLEAN DEFAULT TRUE,
        show_hourly_rate BOOLEAN DEFAULT TRUE,
        allow_direct_messages BOOLEAN DEFAULT TRUE,
        allow_profile_views BOOLEAN DEFAULT TRUE,
        show_profile_in_search BOOLEAN DEFAULT TRUE,
        show_reviews BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(trainer_id)
      )
    `);
      console.log('✓ Created trainer_privacy_settings table');
    } catch (err) {
      if (err.message.includes('already exists')) {
        console.log('✓ trainer_privacy_settings table already exists');
      } else {
        console.log('Note: trainer_privacy_settings table check:', err.message.substring(0, 100));
      }
    }

    // Create index for trainer_privacy_settings
    try {
      await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_trainer_privacy_settings_trainer_id 
      ON trainer_privacy_settings(trainer_id)
    `);
      console.log('✓ Created trainer_privacy_settings indexes');
    } catch (err) {
      console.log('Note: trainer_privacy_settings indexes check:', err.message.substring(0, 100));
    }

    // Add extended profile fields to trainers table if they don't exist
    try {
      await pool.query(`
      ALTER TABLE trainers
      ADD COLUMN IF NOT EXISTS years_experience INTEGER DEFAULT NULL,
      ADD COLUMN IF NOT EXISTS domain_focus VARCHAR(255) DEFAULT NULL,
      ADD COLUMN IF NOT EXISTS certifications TEXT DEFAULT NULL,
      ADD COLUMN IF NOT EXISTS bio TEXT DEFAULT NULL,
      ADD COLUMN IF NOT EXISTS availability_date DATE DEFAULT NULL
    `);
      console.log('✓ Added extended profile fields to trainers table');
    } catch (err) {
      if (err.message.includes('already exists')) {
        console.log('✓ Extended profile fields already exist');
      } else {
        console.log('Note: Extended profile fields check:', err.message.substring(0, 100));
      }
    }

    // Migration 12: Add social media fields to trainers table
    try {
      await pool.query(`
      ALTER TABLE trainers
      ADD COLUMN IF NOT EXISTS instagram VARCHAR(255) DEFAULT NULL,
      ADD COLUMN IF NOT EXISTS facebook VARCHAR(255) DEFAULT NULL,
      ADD COLUMN IF NOT EXISTS linkedin VARCHAR(255) DEFAULT NULL,
      ADD COLUMN IF NOT EXISTS whatsapp VARCHAR(20) DEFAULT NULL
    `);
      console.log('✓ Added social media fields to trainers table');
    } catch (err) {
      if (err.message.includes('already exists')) {
        console.log('✓ Social media fields already exist');
      } else {
        console.log('Note: Social media fields check:', err.message.substring(0, 100));
      }
    }

    // Migration 13: Add social media privacy fields to trainer_privacy_settings table
    try {
      await pool.query(`
      ALTER TABLE trainer_privacy_settings
      ADD COLUMN IF NOT EXISTS show_instagram BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS show_facebook BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS show_linkedin BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS show_whatsapp BOOLEAN DEFAULT TRUE
    `);
      console.log('✓ Added social media privacy fields to trainer_privacy_settings table');
    } catch (err) {
      if (err.message.includes('already exists')) {
        console.log('✓ Social media privacy fields already exist');
      } else {
        console.log('Note: Social media privacy fields check:', err.message.substring(0, 100));
      }
    }

    // Migration 14: Fix trainer_documents constraints (make legacy columns nullable)
    try {
      // Check if columns exist and drop NOT NULL constraint
      await pool.query(`
      DO $$
      BEGIN
        -- Make document_type nullable if it exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trainer_documents' AND column_name = 'document_type') THEN
          ALTER TABLE trainer_documents ALTER COLUMN document_type DROP NOT NULL;
        END IF;

        -- Make file_name nullable if it exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trainer_documents' AND column_name = 'file_name') THEN
          ALTER TABLE trainer_documents ALTER COLUMN file_name DROP NOT NULL;
        END IF;

        -- Make file_path nullable if it exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trainer_documents' AND column_name = 'file_path') THEN
          ALTER TABLE trainer_documents ALTER COLUMN file_path DROP NOT NULL;
        END IF;

        -- Make file_size nullable if it exists
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'trainer_documents' AND column_name = 'file_size') THEN
          ALTER TABLE trainer_documents ALTER COLUMN file_size DROP NOT NULL;
        END IF;
      END $$;
    `);
      console.log('✓ Fixed trainer_documents constraints (legacy columns nullable)');
    } catch (err) {
      console.log('Note: trainer_documents constraints check:', err.message.substring(0, 100));
    }

    // Migration 15: Add price_per_day column to trainings table
    try {
      await pool.query(`
      ALTER TABLE trainings
      ADD COLUMN IF NOT EXISTS price_per_day DECIMAL(10, 2) DEFAULT 0,
      ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS sales_count INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS hours_per_day INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS format VARCHAR(50) DEFAULT 'online'
    `);
      console.log('✓ Added price_per_day column to trainings table');
    } catch (err) {
      if (err.message.includes('already exists')) {
        console.log('✓ price_per_day column already exists');
      } else {
        console.log('Note: price_per_day column check:', err.message.substring(0, 100));
      }
    }

    // Migration 16: Create student_enrollments table
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS student_enrollments (
          id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          training_id INTEGER REFERENCES trainings(id) ON DELETE CASCADE,
          enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          status VARCHAR(50) DEFAULT 'active'
        )
      `);
      console.log('✓ Created student_enrollments table');

      // Create indexes for student_enrollments
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_student_enrollments_user_id ON student_enrollments(user_id);
        CREATE INDEX IF NOT EXISTS idx_student_enrollments_training_id ON student_enrollments(training_id);
      `);
      console.log('✓ Created student_enrollments indexes');
    } catch (err) {
      console.log('Note: student_enrollments table check:', err.message.substring(0, 100));
    }

    // Migration 17: Add type column to email_verifications table
    try {
      await pool.query(`
        ALTER TABLE email_verifications
        ADD COLUMN IF NOT EXISTS type VARCHAR(50) DEFAULT 'registration'
      `);
      console.log('✓ Added type column to email_verifications table');
    } catch (err) {
      console.log('Note: email_verifications type column check:', err.message.substring(0, 100));
    }

    // Migration 18: Opportunities, Opportunity Unlocks, and User Credits
    try {
      // Add credits to users table for students/trainers
      await pool.query(`
        ALTER TABLE users
        ADD COLUMN IF NOT EXISTS credits INTEGER DEFAULT 0
      `);
      console.log('✓ Added credits column to users table');

      // Create opportunities table
      await pool.query(`
        CREATE TABLE IF NOT EXISTS opportunities (
          id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          title VARCHAR(500) NOT NULL,
          description TEXT NOT NULL,
          type VARCHAR(50) NOT NULL, -- 'stage' or 'emploi'
          location VARCHAR(255),
          is_remote BOOLEAN DEFAULT FALSE,
          company_name VARCHAR(255), -- For admin posts or cache
          company_logo VARCHAR(500),
          requirements TEXT,
          deadline DATE,
          status VARCHAR(50) DEFAULT 'active',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✓ Created opportunities table');

      // Create opportunity_unlocks table
      await pool.query(`
        CREATE TABLE IF NOT EXISTS opportunity_unlocks (
          id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          opportunity_id INTEGER REFERENCES opportunities(id) ON DELETE CASCADE,
          unlocked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(user_id, opportunity_id)
        )
      `);
      console.log('✓ Created opportunity_unlocks table');
    } catch (err) {
      console.log('Note: Migration 18 check:', err.message.substring(0, 100));
    }

    // Migration 19: Add user_id and pack_name to company_orders
    try {
      await pool.query(`
        ALTER TABLE company_orders
        ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        ADD COLUMN IF NOT EXISTS user_role VARCHAR(20),
        ADD COLUMN IF NOT EXISTS trainer_id INTEGER REFERENCES trainers(id) ON DELETE CASCADE,
        ADD COLUMN IF NOT EXISTS pack_name VARCHAR(255)
      `);
      console.log('✓ Updated company_orders table schema');
    } catch (err) {
      console.log('Note: Migration 19 check:', err.message.substring(0, 100));
    }

    // Migration 20: Add filtering columns to opportunities table
    try {
      await pool.query(`
        ALTER TABLE opportunities
        ADD COLUMN IF NOT EXISTS sector VARCHAR(100),
        ADD COLUMN IF NOT EXISTS contract_type VARCHAR(50),
        ADD COLUMN IF NOT EXISTS experience_level VARCHAR(50),
        ADD COLUMN IF NOT EXISTS duration VARCHAR(50),
        ADD COLUMN IF NOT EXISTS remote_type VARCHAR(50) -- 'on-site', 'hybrid', 'remote'
      `);
      console.log('✓ Added filtering columns to opportunities table');
    } catch (err) {
      console.log('Note: Migration 20 check:', err.message.substring(0, 100));
    }

    // Migration 6: Add can_create_trainings and more training fields
    try {
      await pool.query('ALTER TABLE trainers ADD COLUMN IF NOT EXISTS can_create_trainings BOOLEAN DEFAULT TRUE');
      console.log('✓ Added can_create_trainings to trainers table');

      // Add profile management fields
      await pool.query('ALTER TABLE trainers ADD COLUMN IF NOT EXISTS specialties_details JSONB');
      await pool.query('ALTER TABLE trainers ADD COLUMN IF NOT EXISTS professional_status VARCHAR(100)');
      console.log('✓ Added specialties_details and professional_status to trainers table');
    } catch (err) {
      console.log('Note: Migration 21 check:', err.message.substring(0, 100));
    }

    // Migration 21: Add nationality to users table
    try {
      await pool.query(`
        ALTER TABLE users
        ADD COLUMN IF NOT EXISTS nationality VARCHAR(100)
      `);
      console.log('✓ Added nationality column to users table');
    } catch (err) {
      console.log('Note: Migration 21 check:', err.message.substring(0, 100));
    }

    // Migration 22: Add formation dates and unique ID to certificates table
    try {
      await pool.query(`
        ALTER TABLE certificates
        ADD COLUMN IF NOT EXISTS formation_start_date VARCHAR(50),
        ADD COLUMN IF NOT EXISTS formation_end_date VARCHAR(50),
        ADD COLUMN IF NOT EXISTS unique_id VARCHAR(50) UNIQUE
      `);
      console.log('✓ Added formation dates and unique_id to certificates table');
    } catch (err) {
      console.log('Note: certificates table update check:', err.message.substring(0, 100));
    }

    // Migration 23: Add video_url to landing_page_sections and add hero section
    try {
      await pool.query(`
        ALTER TABLE landing_page_sections 
        ADD COLUMN IF NOT EXISTS video_url TEXT
      `);

      // Ensure the 'hero' section exists
      const heroCheck = await pool.query("SELECT 1 FROM landing_page_sections WHERE section_key = 'hero'");
      if (heroCheck.rows.length === 0) {
        await pool.query(`
          INSERT INTO landing_page_sections (section_key, title, description, is_visible)
          VALUES ('hero', 'Section Hero', 'Vidéo de présentation sur la page d''accueil', TRUE)
        `);
      }

      console.log('✓ Migration 23: Added video_url and hero section to landing_page_sections');
    } catch (err) {
      console.log('Note: Migration 23 check:', err.message.substring(0, 100));
    }

    // Migration 23b: Ensure 'formation' section exists in landing_page_sections
    try {
      const formationCheck = await pool.query("SELECT 1 FROM landing_page_sections WHERE section_key = 'formation'");
      if (formationCheck.rows.length === 0) {
        await pool.query(`
          INSERT INTO landing_page_sections (section_key, title, description, button_text, button_link)
          VALUES ('formation', 'Catalogue de Formations', 'Accédez à un large catalogue de formations continues et à la carte', 'Explorer les formations', '/formations')
        `);
      }
      console.log('✓ Migration 23b: Ensured formation section in landing_page_sections');
    } catch (err) {
      console.log('Note: Migration 23b check:', err.message.substring(0, 100));
    }

    // Migration 24: Standardize trainer_portfolio_projects table
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS trainer_portfolio_projects (
          id SERIAL PRIMARY KEY,
          trainer_id INTEGER REFERENCES trainers(id) ON DELETE CASCADE,
          title VARCHAR(255) NOT NULL,
          description TEXT,
          image_url VARCHAR(500),
          readme_url VARCHAR(500),
          video_url VARCHAR(500),
          project_url VARCHAR(500),
          tags TEXT[] DEFAULT '{}',
          year INTEGER,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Add missing columns if table already existed
      await pool.query(`
        ALTER TABLE trainer_portfolio_projects 
        ADD COLUMN IF NOT EXISTS readme_url VARCHAR(500),
        ADD COLUMN IF NOT EXISTS video_url VARCHAR(500),
        ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}',
        ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      `);

      console.log('✓ Migration 24: Standardized trainer_portfolio_projects table');
    } catch (err) {
      console.log('Note: Migration 24 check:', err.message.substring(0, 100));
    }

    // Migration 25: Referral system improvements
    try {
      await pool.query('ALTER TABLE credit_transactions ADD COLUMN IF NOT EXISTS trainer_id INTEGER REFERENCES trainers(id) ON DELETE SET NULL');
      await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS referred_by INTEGER REFERENCES users(id) ON DELETE SET NULL');
      await pool.query('ALTER TABLE trainers ADD COLUMN IF NOT EXISTS referred_by_trainer_id INTEGER REFERENCES trainers(id) ON DELETE SET NULL');
      console.log('✓ Migration 25: Referral system schema updated');
    } catch (err) {
      console.log('Note: Migration 25 check:', err.message.substring(0, 100));
    }

    // Migration 26: Create hero_banners table for Simple Layout carousel
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS hero_banners (
          id SERIAL PRIMARY KEY,
          image_url TEXT NOT NULL,
          title VARCHAR(255),
          subtitle TEXT,
          button_text VARCHAR(100),
          button_link VARCHAR(255),
          sort_order INTEGER DEFAULT 0,
          is_active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Seed 3 default banners if table is empty
      const bannerCount = await pool.query('SELECT COUNT(*) FROM hero_banners');
      if (parseInt(bannerCount.rows[0].count) === 0) {
        await pool.query(`
          INSERT INTO hero_banners (image_url, title, subtitle, button_text, button_link, sort_order)
          VALUES
            ('', 'L''annuaire intelligent des formateurs professionnels', 'Connectez-vous aux meilleurs experts et développez vos compétences', 'Explorer les formations', '/formations', 0),
            ('', 'Trouvez des formateurs certifiés CNFCPP', 'Un réseau national de formateurs qualifiés à votre disposition', 'Découvrir les formateurs', '/formateurs', 1),
            ('', 'Publiez vos appels d''offres gratuitement', 'Accédez à un large éventail d''opportunités de formation', 'Voir les appels d''offres', '/appels-offres', 2)
        `);
      }

      console.log('✓ Migration 26: Created hero_banners table');
    } catch (err) {
      console.log('Note: Migration 26 check:', err.message.substring(0, 100));
    }

    // Migration 27: Ensure 'missions' section exists in landing_page_sections
    try {
      const missionsCheck = await pool.query("SELECT 1 FROM landing_page_sections WHERE section_key = 'missions'");
      if (missionsCheck.rows.length === 0) {
        await pool.query(`
          INSERT INTO landing_page_sections (section_key, title, description, button_text, button_link)
          VALUES ('missions', 'Missions de Formation', 'Trouvez ou proposez des missions de formation adaptées à vos compétences', 'Explorer les missions', '/missions')
        `);
      }
      console.log('✓ Migration 27: Ensured missions section in landing_page_sections');
    } catch (err) {
      console.log('Note: Migration 27 check:', err.message.substring(0, 100));
    }

    // Migration 28: Create email_reminders_log table for scheduled email reminders
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS email_reminders_log (
          id SERIAL PRIMARY KEY,
          user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          reminder_type VARCHAR(50) NOT NULL,
          sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      await pool.query('CREATE INDEX IF NOT EXISTS idx_email_reminders_user_type ON email_reminders_log(user_id, reminder_type)');
      await pool.query('CREATE INDEX IF NOT EXISTS idx_email_reminders_sent_at ON email_reminders_log(sent_at DESC)');
      console.log('✓ Migration 28: Created email_reminders_log table');
    } catch (err) {
      console.log('Note: Migration 28 check:', err.message.substring(0, 100));
    }

    console.log('✓ Database migrations completed!');
  } catch (error) {
    console.error('❌ Migration error:', error.message);
  }
};

export default runMigrations;
