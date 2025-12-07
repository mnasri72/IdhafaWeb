import pool from '../src/config/database.js';

(async () => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Fetch all categories
        const res = await client.query('SELECT * FROM training_categories ORDER BY id');
        const categories = res.rows;
        const byName = {};

        // Group by name
        categories.forEach(c => {
            const name = c.name; // Case sensitive? Standardize if needed, but strict exact match is safest for now
            if (!byName[name]) byName[name] = [];
            byName[name].push(c);
        });

        for (const name of Object.keys(byName)) {
            const group = byName[name];
            if (group.length > 1) {
                console.log(`Processing duplicates for: ${name} (${group.length} entries)`);

                // Keep the one with the smallest ID (first created)
                const keep = group[0];
                const discard = group.slice(1);
                const discardIds = discard.map(c => c.id);

                console.log(`Keeping ID: ${keep.id}, Discarding IDs: ${discardIds.join(', ')}`);

                // 2. Update references in trainings table
                // Find trainings using discard IDs and move them to keep ID
                const updateRes = await client.query(
                    'UPDATE trainings SET category_id = $1 WHERE category_id = ANY($2)',
                    [keep.id, discardIds]
                );
                console.log(`Updated ${updateRes.rowCount} trainings to use category ID ${keep.id}`);

                // 3. Delete discard categories
                const deleteRes = await client.query(
                    'DELETE FROM training_categories WHERE id = ANY($1)',
                    [discardIds]
                );
                console.log(`Deleted ${deleteRes.rowCount} duplicate categories`);
            }
        }

        // 4. Add UNIQUE constraint to prevent future duplicates
        try {
            await client.query('ALTER TABLE training_categories ADD CONSTRAINT unique_category_name UNIQUE (name)');
            console.log('Added UNIQUE constraint to training_categories(name)');
        } catch (err) {
            if (err.code === '42710') { // duplicate_object (constraint already exists) or similar
                console.log('Constraint already exists or could not be added:', err.message);
            } else {
                throw err;
            }
        }

        await client.query('COMMIT');
        console.log('Cleanup completed successfully.');
        process.exit(0);
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Check failed or error occurred:', err);
        process.exit(1);
    } finally {
        client.release();
    }
})();
