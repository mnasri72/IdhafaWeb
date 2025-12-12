import pool from './src/config/database.js';

const check = async () => {
    try {
        const res = await pool.query(`
            SELECT column_name
            FROM information_schema.columns 
            WHERE table_name = 'missions';
        `);
        console.log('Missions columns count:', res.rows.length);
        if (res.rows.length === 0) {
            console.log('Missions table does not exist.');
        } else {
            console.log('Missions table exists.');
        }
        process.exit(0);
    } catch(e) {
        console.error(e);
        process.exit(1);
    }
}
check();
