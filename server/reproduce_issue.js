
import pool from './src/config/database.js';
import jwt from 'jsonwebtoken';
import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

async function runReproduction() {
    try {
        // 1. Get User
        // Find ANY company user to test with
        const userRes = await pool.query("SELECT * FROM users WHERE role = 'company' LIMIT 1");
        if (userRes.rows.length === 0) {
            console.log('No company user found');
            process.exit(1);
        }
        const user = userRes.rows[0];
        console.log(`Using company user: ${user.email} (ID: ${user.id})`);

        // 2. Generate Token
        // This relies on the secret being 'your_jwt_secret' or process.env.JWT_SECRET matching server.
        const secret = process.env.JWT_SECRET || 'your_jwt_secret';
        const token = jwt.sign({ id: user.id, role: user.role }, secret, { expiresIn: '1h' });
        console.log('Generated Token with secret:', secret);

        // Helper for fetch
        const apiRequest = async (url, method, body = null) => {
            try {
                const options = {
                    method: method,
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    }
                };
                if (body) options.body = JSON.stringify(body);

                const response = await fetch(url, options);
                let text = '';
                try {
                    text = await response.text();
                } catch (e) { }

                let data = {};
                try {
                    data = JSON.parse(text);
                } catch (e) { data = { text }; }

                console.log(`${method} ${url} -> Status: ${response.status}`);
                if (response.status >= 400) {
                    console.log('Error Body:', data);
                }
            } catch (err) {
                console.log(`Fetch Error: ${err.message}`);
            }
        };

        // 3. Hit Trainer Endpoint
        console.log('--- Testing Trainer View ---');
        await apiRequest('http://localhost:5000/api/trainers/1', 'GET');

        // 4. Hit Mission Publish Endpoint
        console.log('--- Testing Mission Publish ---');
        await apiRequest('http://localhost:5000/api/missions', 'POST', {
            title: 'Debug Mission ' + Date.now(),
            description: 'Testing credit deduction',
            is_remote: true
        });

    } catch (err) {
        console.error('Script Error:', err);
    } finally {
        pool.end();
    }
}

runReproduction();
