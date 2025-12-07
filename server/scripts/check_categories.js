import pool from '../src/config/database.js';

(async () => {
    try {
        const res = await pool.query('SELECT * FROM training_categories ORDER BY name');
        console.log('Categories:', JSON.stringify(res.rows, null, 2));

        // Check for duplicates
        const names = res.rows.map(c => c.name);
        const uniquebwames = new Set(names);
        if (names.length !== uniquebwames.size) {
            console.log('DUPLICATES FOUND!');
            const counts = {};
            names.forEach(x => { counts[x] = (counts[x] || 0) + 1; });
            Object.keys(counts).forEach(key => {
                if (counts[key] > 1) console.log(`${key}: ${counts[key]} times`);
            });
        } else {
            console.log('No duplicates found.');
        }
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
})();
