import pool from './src/config/database.js';

const fixSchema = async () => {
    console.log('🔌 Connecting to database...');

    try {
        // Fix trainer_privacy_settings
        console.log('\n=== Fixing trainer_privacy_settings ===');
        const privacyTableCheck = await pool.query(`
            SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE  table_schema = 'public'
                AND    table_name   = 'trainer_privacy_settings'
            );
        `);

        const privacyTableExists = privacyTableCheck.rows[0].exists;
        console.log(`Table trainer_privacy_settings exists: ${privacyTableExists}`);

        if (privacyTableExists) {
            console.log('Checking columns...');
            const privacyColumns = [
                'show_instagram', 'show_facebook', 'show_linkedin', 'show_whatsapp',
                'show_years_experience', 'show_professional_status', 'show_city', 'show_domain_focus'
            ];

            for (const col of privacyColumns) {
                try {
                    await pool.query(`
                        ALTER TABLE trainer_privacy_settings 
                        ADD COLUMN IF NOT EXISTS ${col} BOOLEAN DEFAULT TRUE
                    `);
                    console.log(`✅ Column ${col} ensured.`);
                } catch (err) {
                    console.error(`❌ Failed to add column ${col}:`, err.message);
                }
            }
        }

        // Fix trainer_documents
        console.log('\n=== Fixing trainer_documents ===');
        const docsTableCheck = await pool.query(`
            SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE  table_schema = 'public'
                AND    table_name   = 'trainer_documents'
            );
        `);

        const docsTableExists = docsTableCheck.rows[0].exists;
        console.log(`Table trainer_documents exists: ${docsTableExists}`);

        if (docsTableExists) {
            console.log('Checking columns...');
            const docsColumns = [
                { name: 'is_visible', type: 'BOOLEAN DEFAULT TRUE' },
                { name: 'is_downloadable', type: 'BOOLEAN DEFAULT TRUE' },
                { name: 'title', type: 'VARCHAR(255)' },
                { name: 'type', type: 'VARCHAR(50)' }
            ];

            for (const col of docsColumns) {
                try {
                    await pool.query(`
                        ALTER TABLE trainer_documents 
                        ADD COLUMN IF NOT EXISTS ${col.name} ${col.type}
                    `);
                    console.log(`✅ Column ${col.name} ensured.`);
                } catch (err) {
                    console.error(`❌ Failed to add column ${col.name}:`, err.message);
                }
            }
        }

    } catch (err) {
        console.error('❌ Database error:', err);
    } finally {
        console.log('\n👋 Done.');
        process.exit();
    }
};

fixSchema();
