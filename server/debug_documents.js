import pool from './src/config/database.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function debugDocuments() {
    try {
        console.log('🔍 DOCUMENT DEBUGGING SCRIPT\n');
        console.log('='.repeat(60));

        // 1. Check database records
        console.log('\n1️⃣ CHECKING DATABASE RECORDS...');
        const dbResult = await pool.query(`
      SELECT id, trainer_id, type, title, file_url, is_visible, is_downloadable 
      FROM trainer_documents 
      ORDER BY created_at DESC 
      LIMIT 5
    `);

        console.log(`Found ${dbResult.rows.length} documents in database:`);
        dbResult.rows.forEach((doc, i) => {
            console.log(`\n  Document ${i + 1}:`);
            console.log(`    Type: ${doc.type}`);
            console.log(`    File URL: ${doc.file_url}`);
            console.log(`    Visible: ${doc.is_visible}`);
            console.log(`    Downloadable: ${doc.is_downloadable}`);
        });

        // 2. Check if files exist on disk
        console.log('\n' + '='.repeat(60));
        console.log('\n2️⃣ CHECKING FILE EXISTENCE...');

        for (const doc of dbResult.rows) {
            const filePath = path.join(__dirname, doc.file_url.replace(/^\//, ''));
            const exists = fs.existsSync(filePath);
            console.log(`\n  ${doc.file_url}`);
            console.log(`    Local path: ${filePath}`);
            console.log(`    Exists: ${exists ? '✅ YES' : '❌ NO'}`);

            if (exists) {
                const stats = fs.statSync(filePath);
                console.log(`    Size: ${(stats.size / 1024).toFixed(2)} KB`);
                console.log(`    Modified: ${stats.mtime}`);
            }
        }

        // 3. Check uploads directory structure
        console.log('\n' + '='.repeat(60));
        console.log('\n3️⃣ CHECKING UPLOADS DIRECTORY...');

        const uploadsDir = path.join(__dirname, 'uploads');
        const documentsDir = path.join(uploadsDir, 'documents');

        console.log(`  Uploads directory: ${uploadsDir}`);
        console.log(`    Exists: ${fs.existsSync(uploadsDir) ? '✅' : '❌'}`);

        console.log(`  Documents directory: ${documentsDir}`);
        console.log(`    Exists: ${fs.existsSync(documentsDir) ? '✅' : '❌'}`);

        if (fs.existsSync(documentsDir)) {
            const files = fs.readdirSync(documentsDir);
            console.log(`    Files count: ${files.length}`);
            console.log(`    First 5 files:`);
            files.slice(0, 5).forEach(f => console.log(`      - ${f}`));
        }

        // 4. Generate test URL
        console.log('\n' + '='.repeat(60));
        console.log('\n4️⃣ TEST URL GENERATION...');

        if (dbResult.rows.length > 0) {
            const firstDoc = dbResult.rows[0];
            const testUrl = `http://localhost:5000${firstDoc.file_url}`;
            console.log(`  Test URL: ${testUrl}`);
            console.log(`  \n  📝 Try opening this URL in your browser to test.`);
        }

        // 5. Check server configuration
        console.log('\n' + '='.repeat(60));
        console.log('\n5️⃣ SERVER CONFIGURATION CHECK...');
        console.log('  Please verify in server.js:');
        console.log('    ✓ app.use(\'/uploads\', express.static(\'uploads\'))');
        console.log('    ✓ CORS configured for localhost:5173');
        console.log('    ✓ Content-Type headers set for PDFs');

        console.log('\n' + '='.repeat(60));
        console.log('\n✅ DEBUGGING COMPLETE\n');

    } catch (error) {
        console.error('❌ Error during debugging:', error);
    } finally {
        await pool.end();
        process.exit(0);
    }
}

debugDocuments();
