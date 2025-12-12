
import pool from './src/config/database.js';

const BASE_URL = 'http://localhost:6002/api';

const testPost = async () => {
    try {
        // 1. Get a trainer ID
        const trainerRes = await pool.query('SELECT id FROM trainers LIMIT 1');
        if (trainerRes.rows.length === 0) {
            console.error('No trainers found');
            process.exit(1);
        }
        const trainerId = trainerRes.rows[0].id;
        console.log(`Using Trainer ID: ${trainerId}`);

        // 2. Call POST endpoint
        console.log(`POSTing to ${BASE_URL}/trainers/${trainerId}/cv-download`);
        
        const response = await fetch(`${BASE_URL}/trainers/${trainerId}/cv-download`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                cv_type: 'cv_standard',
                timestamp: new Date().toISOString()
            })
        });

        const data = await response.json();
        console.log('Response:', response.status, data);

        // 3. Verify in DB
        const dbCheck = await pool.query('SELECT * FROM cv_downloads WHERE trainer_id = $1', [trainerId]);
        console.log(`DB Count for Trainer ${trainerId}: ${dbCheck.rowCount}`);
        if (dbCheck.rowCount > 0) {
             console.log('✅ Success! Download recorded.');
        } else {
             console.log('❌ Failed! Not in DB.');
        }
        
        process.exit(0);
    } catch (e) {
        console.error('Error:', e);
        process.exit(1);
    }
};

testPost();
