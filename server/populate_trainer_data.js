import pool from './src/config/database.js';

const populate = async () => {
    try {
        const trainersResult = await pool.query('SELECT id FROM trainers');
        const trainers = trainersResult.rows;

        if (trainers.length === 0) {
            console.log("No trainers found.");
            process.exit(0);
        }

        console.log(`Found ${trainers.length} trainers. Updating...`);

        for (const t of trainers) {
            const updates = [];
            const values = [];
            let idx = 1;

            // Random Years Experience (0 to 15)
            const years = Math.floor(Math.random() * 15);
            updates.push(`years_experience = $${idx++}`);
            values.push(years);

            // Random CV Type
            const cvTypes = ['Standard', 'Malek'];
            const cv = cvTypes[Math.floor(Math.random() * cvTypes.length)];
            updates.push(`cv_type = $${idx++}`);
            values.push(cv);
            
            // Random Social Status
            const statuses = ['Indépendant', 'Étatique'];
            const status = statuses[Math.floor(Math.random() * statuses.length)];
            updates.push(`social_status = $${idx++}`);
            values.push(status);

            // Random Availability
            const availabilities = ['disponible', 'indisponible', 'occupé'];
            const avail = availabilities[Math.floor(Math.random() * availabilities.length)];
            updates.push(`availability_status = $${idx++}`);
            values.push(avail);

            // Consolidate City
            // List of common Tunisian cities
            const cities = [
              'Tunis', 'Sfax', 'Sousse', 'Kairouan', 'Bizerte', 'Gabès', 'Ariana', 'Gafsa', 'Monastir', 
              'Ben Arous', 'Kasserine', 'Médenine', 'Nabeul', 'Tataouine', 'Béja', 'Kef', 'Mahdia', 
              'Sidi Bouzid', 'Jendouba', 'Tozeur', 'Manouba', 'Siliana', 'Zaghouan', 'Kebili'
            ];
            const city = cities[Math.floor(Math.random() * cities.length)];
            
            // Only update city if it is null or empty
            updates.push(`city = COALESCE(NULLIF(city, ''), $${idx++})`);
            values.push(city);
            
            // WHERE clause
            values.push(t.id);
            
            await pool.query(`UPDATE trainers SET ${updates.join(', ')} WHERE id = $${idx}`, values);
        }
        
        console.log('Trainers updated successfully with mock data.');
        process.exit(0);
    } catch (e) {
        console.error('Error updating trainers:', e);
        process.exit(1);
    }
};

populate();
