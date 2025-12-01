import fs from 'fs';
import pool from './src/config/database.js';

const checkSchema = async () => {
    try {
        const trainers = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'trainers'
      ORDER BY column_name;
    `);

        let output = '--- TRAINERS TABLE COLUMNS ---\n';
        output += trainers.rows.map(r => r.column_name).join(', ') + '\n\n';

        const users = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users'
      ORDER BY column_name;
    `);

        output += '--- USERS TABLE COLUMNS ---\n';
        output += users.rows.map(r => r.column_name).join(', ') + '\n';

        fs.writeFileSync('schema_output.txt', output);
        console.log('Schema written to schema_output.txt');

        process.exit(0);
    } catch (error) {
        console.error('Error checking schema:', error);
        process.exit(1);
    }
};

checkSchema();
