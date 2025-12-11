import pool from './src/config/database.js';

async function checkDeduction() {
    const companyEmail = 'souheilmnasri1@gmail.com'; // Adjust to the user's email if possible, or fetch one
    const trainerId = 1; // Assuming trainer ID 1 exists

    console.log('Connecting to DB...');
    try {
        // 1. Get Company ID and Credits
        const companyRes = await pool.query(`
      SELECT c.id, c.credits 
      FROM companies c 
      JOIN users u ON c.user_id = u.id 
      WHERE u.email = $1
    `, [companyEmail]);

        if (companyRes.rows.length === 0) {
            console.log('Company not found for email:', companyEmail);
            return;
        }

        const company = companyRes.rows[0];
        console.log(`Initial Credits for Company ${company.id}: ${company.credits}`);

        // Log Logic: Simulating what happens in trainers.js
        if (company.credits >= 5) {
            console.log('Simulating deduction...');
            await pool.query('UPDATE companies SET credits = credits - 5 WHERE id = $1', [company.id]);

            const newCreditsRes = await pool.query('SELECT credits FROM companies WHERE id = $1', [company.id]);
            console.log(`New Credits: ${newCreditsRes.rows[0].credits}`);

            console.log('SUCCESS: Credits deducted.');
        } else {
            console.log('FAILURE: Not enough credits to simulate deduction.');
        }

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await pool.end();
    }
}

checkDeduction();
