
import pool from './src/config/database.js';

async function reproduceIssue() {
    try {
        console.log('Starting reproduction script...');

        // 1. Create a dummy user and trainer for testing
        const email = `test_repro_${Date.now()}@example.com`;
        const userResult = await pool.query(
            `INSERT INTO users (email, password, first_name, last_name, role, is_approved)
       VALUES ($1, 'password', 'Test', 'Repro', 'trainer', true)
       RETURNING id`,
            [email]
        );
        const userId = userResult.rows[0].id;
        console.log(`Created test user with ID: ${userId}`);

        // Create trainer profile
        await pool.query(
            `INSERT INTO trainers (user_id, availability_status)
       VALUES ($1, 'available')`,
            [userId]
        );
        console.log('Created trainer profile');

        // 2. Simulate PUT /profile with a visible specialty
        const specialtiesDetailsVisible = [
            { name: 'VisibleSpec', visible: true },
            { name: 'HiddenSpec', visible: false }
        ];

        // Logic from trainers_profile.js
        const visibleSpecialties = specialtiesDetailsVisible
            .filter(s => s.visible)
            .map(s => s.name);

        const specialtiesDetailsJson = JSON.stringify(specialtiesDetailsVisible);

        console.log('Updating with:', { visibleSpecialties, specialtiesDetailsJson });

        await pool.query(
            `UPDATE trainers 
         SET specialties = $1::TEXT[],
             specialties_details = $2::JSONB
         WHERE user_id = $3`,
            [visibleSpecialties, specialtiesDetailsJson, userId]
        );

        // 3. Verify the update
        const check1 = await pool.query(
            'SELECT specialties, specialties_details FROM trainers WHERE user_id = $1',
            [userId]
        );
        console.log('Check 1 (VisibleSpec should be in specialties):', check1.rows[0].specialties);

        if (!check1.rows[0].specialties.includes('VisibleSpec') || check1.rows[0].specialties.includes('HiddenSpec')) {
            console.error('FAIL: Backend logic failed to update specialties correctly (Check 1)');
        } else {
            console.log('PASS: Check 1 passed');
        }

        // 4. Simulate PUT /profile making VisibleSpec hidden
        const specialtiesDetailsHidden = [
            { name: 'VisibleSpec', visible: false },
            { name: 'HiddenSpec', visible: false }
        ];

        const visibleSpecialties2 = specialtiesDetailsHidden
            .filter(s => s.visible)
            .map(s => s.name);

        const specialtiesDetailsJson2 = JSON.stringify(specialtiesDetailsHidden);

        console.log('Updating with (all hidden):', { visibleSpecialties2, specialtiesDetailsJson2 });

        await pool.query(
            `UPDATE trainers 
         SET specialties = $1::TEXT[],
             specialties_details = $2::JSONB
         WHERE user_id = $3`,
            [visibleSpecialties2, specialtiesDetailsJson2, userId]
        );

        // 5. Verify the update
        const check2 = await pool.query(
            'SELECT specialties, specialties_details FROM trainers WHERE user_id = $1',
            [userId]
        );
        console.log('Check 2 (specialties should be empty/null):', check2.rows[0].specialties);

        if (check2.rows[0].specialties && check2.rows[0].specialties.length > 0) {
            console.error('FAIL: Backend logic failed to update specialties correctly (Check 2)');
        } else {
            console.log('PASS: Check 2 passed');
        }

        // Cleanup
        await pool.query('DELETE FROM trainers WHERE user_id = $1', [userId]);
        await pool.query('DELETE FROM users WHERE id = $1', [userId]);
        console.log('Cleanup done');

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await pool.end();
    }
}

reproduceIssue();
