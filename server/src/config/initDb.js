import pool from './database.js';
import bcrypt from 'bcryptjs';

const createTables = async () => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL CHECK (role IN ('student', 'company', 'trainer', 'admin')),
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        phone VARCHAR(20),
        cin VARCHAR(20),
        is_verified BOOLEAN DEFAULT FALSE,
        is_approved BOOLEAN DEFAULT FALSE,
        subscription_status VARCHAR(50) DEFAULT 'free',
        subscription_expires_at TIMESTAMP,
        free_consultations_used INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Companies table
    await client.query(`
      CREATE TABLE IF NOT EXISTS companies (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        company_name VARCHAR(255) NOT NULL,
        fiscal_id VARCHAR(50) UNIQUE NOT NULL,
        logo_url VARCHAR(500),
        nom_utilisateur VARCHAR(255),
        domain VARCHAR(255),
        domaine_activites VARCHAR(255),
        address_1 VARCHAR(500),
        address_2 VARCHAR(500),
        phone_1 VARCHAR(20),
        phone_2 VARCHAR(20),
        email_1 VARCHAR(255),
        email_2 VARCHAR(255),
        responsible_name VARCHAR(255),
        responsible_title VARCHAR(255),
        responsible_email VARCHAR(255),
        responsible_phone VARCHAR(20),
        company_type VARCHAR(100)[],
        statut_abonnement VARCHAR(100) DEFAULT 'Test Gratuit',
        consultations_restantes_formateur_detail INTEGER DEFAULT 10,
        communications_restantes_formateur INTEGER DEFAULT 10,
        consultations_restantes_appels_offres INTEGER DEFAULT 10,
        date_fin_abonnement_gratuit DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Trainers table
    await client.query(`
      CREATE TABLE IF NOT EXISTS trainers (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        specialties TEXT[],
        domaine VARCHAR(255),
        mots_cles TEXT[],
        cv_url VARCHAR(500),
        cv_malek_url VARCHAR(500),
        badge_malek_url VARCHAR(500),
        photo_url TEXT,
        has_cv_malek BOOLEAN DEFAULT FALSE,
        hourly_rate DECIMAL(10, 2),
        availability_status VARCHAR(50) DEFAULT 'available',
        available_from DATE,
        intervention_count INTEGER DEFAULT 0,
        rating DECIMAL(3, 2) DEFAULT 0,
        total_reviews INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Students table
    await client.query(`
      CREATE TABLE IF NOT EXISTS students (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        student_type VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Training categories
    await client.query(`
      CREATE TABLE IF NOT EXISTS training_categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Trainings table
    await client.query(`
      CREATE TABLE IF NOT EXISTS trainings (
        id SERIAL PRIMARY KEY,
        title VARCHAR(500) NOT NULL,
        slug VARCHAR(500) UNIQUE NOT NULL,
        description TEXT,
        objectives TEXT,
        pedagogical_objectives TEXT,
        content TEXT,
        methods TEXT,
        methodology TEXT,
        category_id INTEGER REFERENCES training_categories(id),
        level VARCHAR(50) CHECK (level IN ('beginner', 'intermediate', 'advanced', 'expert')),
        type VARCHAR(50) CHECK (type IN ('continue', 'a_la_carte')),
        duration_days INTEGER,
        duration_hours INTEGER,
        price DECIMAL(10, 2),
        status VARCHAR(50) DEFAULT 'scheduled',
        scheduled_date DATE,
        pdf_url VARCHAR(500),
        image_url TEXT,
        views INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Training trainers (many-to-many)
    await client.query(`
      CREATE TABLE IF NOT EXISTS training_trainers (
        training_id INTEGER REFERENCES trainings(id) ON DELETE CASCADE,
        trainer_id INTEGER REFERENCES trainers(id) ON DELETE CASCADE,
        PRIMARY KEY (training_id, trainer_id)
      )
    `);

    // Tender categories
    await client.query(`
      CREATE TABLE IF NOT EXISTS tender_categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE NOT NULL,
        parent_id INTEGER REFERENCES tender_categories(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tenders table
    await client.query(`
      CREATE TABLE IF NOT EXISTS tenders (
        id SERIAL PRIMARY KEY,
        title VARCHAR(500) NOT NULL,
        description TEXT,
        category_id INTEGER REFERENCES tender_categories(id),
        company_id INTEGER REFERENCES companies(id),
        location VARCHAR(255),
        deadline DATE,
        status VARCHAR(50) DEFAULT 'active',
        views INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Reviews table
    await client.query(`
      CREATE TABLE IF NOT EXISTS reviews (
        id SERIAL PRIMARY KEY,
        reviewer_id INTEGER REFERENCES users(id),
        reviewee_id INTEGER REFERENCES users(id),
        rating INTEGER CHECK (rating >= 1 AND rating <= 5),
        comment TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Invitations table
    await client.query(`
      CREATE TABLE IF NOT EXISTS invitations (
        id SERIAL PRIMARY KEY,
        sender_id INTEGER REFERENCES users(id),
        receiver_id INTEGER REFERENCES users(id),
        status VARCHAR(50) DEFAULT 'pending',
        message TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        responded_at TIMESTAMP
      )
    `);

    // Profile views tracking
    await client.query(`
      CREATE TABLE IF NOT EXISTS profile_views (
        id SERIAL PRIMARY KEY,
        viewer_id INTEGER REFERENCES users(id),
        viewed_id INTEGER REFERENCES users(id),
        viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Training reviews table
    await client.query(`
      CREATE TABLE IF NOT EXISTS training_reviews (
        id SERIAL PRIMARY KEY,
        reviewer_id INTEGER REFERENCES users(id),
        training_id INTEGER REFERENCES trainings(id),
        rating INTEGER CHECK (rating >= 1 AND rating <= 5),
        comment TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Quotation Requests table - for tracking PDF generation
    await client.query(`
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

    // Create index for faster queries
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_quotation_requests_created_at 
      ON quotation_requests(created_at DESC)
    `);

    // Email verification codes table
    // Used to store verification codes during registration
    // Codes expire after 15 minutes and are deleted after successful verification
    await client.query(`
      CREATE TABLE IF NOT EXISTS email_verifications (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) NOT NULL,
        code VARCHAR(10) NOT NULL,
        attempts INTEGER DEFAULT 0,
        max_attempts INTEGER DEFAULT 5,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create index on email for faster lookups during verification
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_email_verifications_email 
      ON email_verifications(email)
    `);

    // Create admin user with hashed password
    const adminPassword = await bcrypt.hash('admin123', 10);
    await client.query(`
      INSERT INTO users (email, password, role, first_name, last_name, is_verified, is_approved)
      VALUES ('admin@idhafa.com', $1, 'admin', 'Admin', 'IDHAFA', TRUE, TRUE)
      ON CONFLICT (email) DO UPDATE SET
        password = EXCLUDED.password,
        role = EXCLUDED.role,
        first_name = EXCLUDED.first_name,
        last_name = EXCLUDED.last_name,
        is_verified = EXCLUDED.is_verified,
        is_approved = EXCLUDED.is_approved
    `, [adminPassword]);

    // Insert default training categories
    const categories = [
      'Développement Web', 'Développement Mobile', 'Data Science',
      'Intelligence Artificielle', 'Cybersécurité', 'Cloud Computing',
      'DevOps', 'Design UI/UX', 'Gestion de Projet', 'Marketing Digital'
    ];

    for (const category of categories) {
      const slug = category.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      await client.query(
        `INSERT INTO training_categories (name, slug) VALUES ($1, $2) ON CONFLICT (slug) DO NOTHING`,
        [category, slug]
      );
    }

    // Insert default tender categories
    const tenderCategories = [
      'Agriculture', 'Bâtiment', 'Electrique, Electronique et Automatisme',
      'Environnement', 'Equipements et Fournitures Industriels',
      'Génie Logiciel (Informatique)', 'Matériels et Équipements Informatique',
      'Services Informatiques et Conseils', 'Travaux Public'
    ];

    for (const category of tenderCategories) {
      const slug = category.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      await client.query(
        `INSERT INTO tender_categories (name, slug) VALUES ($1, $2) ON CONFLICT (slug) DO NOTHING`,
        [category, slug]
      );
    }

    await client.query('COMMIT');
    console.log('✅ Database tables created successfully');
    console.log('✅ Default data inserted');
    console.log('✅ Admin user created: admin@idhafa.com / admin123');
    
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error creating tables:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

createTables()
  .then(() => {
    console.log('✅ Database initialization completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  });