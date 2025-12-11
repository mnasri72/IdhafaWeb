const jwt = require('jsonwebtoken');
const pg = require('pg');
const axios = require('axios');

const pool = new pg.Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'idhafa',
    password: 'admin',
    port: 5432,
});

async function runReproduction() {
    try {
        // 1. Get User
        const userRes = await pool.query("SELECT * FROM users WHERE email = 'souheilmnasri1@gmail.com'");
        if (userRes.rows.length === 0) {
            console.log('User not found');
            process.exit(1);
        }
        const user = userRes.rows[0];

        // 2. Generate Token
        // Note: In real app, secret is in process.env.JWT_SECRET. We'll try to guess or use a default if it works,
        // but ideally we should read .env. For now let's hope it's the default or we can find it.
        // Actually, if the server verifies it, it needs the SAME secret.
        // If I can't sign with the right secret, the server will reject it (401).
        // Let's assume the secret is 'your_jwt_secret' or read from .env if possible?
        // I will try to read .env first in a separate step? No, let's try to grab it from config.
        // BETTER: I will just use the `login` endpoint to get a REAL token!

        console.log('Skipping manual token gen, trying to login...');
        // We don't have the password. So we MUST sign it ourselves or update the user password temporarily.
        // Or... I can read .env file.

        const secret = process.env.JWT_SECRET || 'your_jwt_secret';
        const token = jwt.sign({ id: user.id, role: user.role }, secret, { expiresIn: '1h' });
        console.log('Generated Token with secret:', secret);

        // 3. Hit Trainer Endpoint
        console.log('--- Testing Trainer View ---');
        try {
            await axios.get('http://localhost:6002/api/trainers/1', {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log('Trainer View Request Sent');
        } catch (e) {
            console.log('Trainer View Error:', e.response?.status, e.response?.data);
        }

        // 4. Hit Mission Publish Endpoint
        console.log('--- Testing Mission Publish ---');
        try {
            await axios.post('http://localhost:6002/api/missions', {
                title: 'Debug Mission ' + Date.now(),
                description: 'Testing credit deduction',
                is_remote: true
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            console.log('Mission Publish Request Sent');
        } catch (e) {
            console.log('Mission Publish Error:', e.response?.status, e.response?.data);
        }

    } catch (err) {
        console.error('Script Error:', err);
    } finally {
        pool.end();
    }
}

runReproduction();
