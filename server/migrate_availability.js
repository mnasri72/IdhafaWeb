import pool from './src/config/database.js';

async function migrateAvailabilityData() {
  try {
    console.log('🚀 Starting availability data migration...');
    
    // available -> Disponible
    const res1 = await pool.query(`
      UPDATE trainers 
      SET availability_status = 'Disponible' 
      WHERE availability_status = 'available';
    `);
    console.log(`✅ Updated ${res1.rowCount} 'available' -> 'Disponible'`);

    // unavailable -> Indisponible
    const res2 = await pool.query(`
      UPDATE trainers 
      SET availability_status = 'Indisponible' 
      WHERE availability_status = 'unavailable';
    `);
    console.log(`✅ Updated ${res2.rowCount} 'unavailable' -> 'Indisponible'`);

    // busy -> Partiellement défini
    const res3 = await pool.query(`
      UPDATE trainers 
      SET availability_status = 'Partiellement défini' 
      WHERE availability_status = 'busy' OR availability_status = 'occupé';
    `);
    console.log(`✅ Updated ${res3.rowCount} 'busy/occupé' -> 'Partiellement défini'`);

    // undefined/null -> Indéfini
    const res4 = await pool.query(`
      UPDATE trainers 
      SET availability_status = 'Indéfini' 
      WHERE availability_status = 'undefined' OR availability_status IS NULL;
    `);
    console.log(`✅ Updated ${res4.rowCount} 'undefined/null' -> 'Indéfini'`);

    console.log('🎉 Migration completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

migrateAvailabilityData();
