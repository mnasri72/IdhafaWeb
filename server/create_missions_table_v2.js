import pool from './src/config/database.js';

const createTable = async () => {
    try {
        console.log('Creating missions table...');
        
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
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        
        console.log('Missions table created.');
        
        // Indexes
        await pool.query('CREATE INDEX IF NOT EXISTS idx_missions_company_id ON missions(company_id)');
        await pool.query('CREATE INDEX IF NOT EXISTS idx_missions_trainer_id ON missions(trainer_id)');
        await pool.query('CREATE INDEX IF NOT EXISTS idx_missions_status ON missions(status)');
        await pool.query('CREATE INDEX IF NOT EXISTS idx_missions_created_at ON missions(created_at DESC)');
        
        console.log('Indexes created.');
        process.exit(0);
    } catch(e) {
        console.error('Create table failed:', e);
        process.exit(1);
    }
}
createTable();
