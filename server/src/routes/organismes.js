import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = express.Router();

// Ensure organismes table exists and has necessary columns
const ensureOrganismesTable = async () => {
    try {
        await pool.query(`
      CREATE TABLE IF NOT EXISTS organismes (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        organisme_name VARCHAR(255) NOT NULL,
        fiscal_id VARCHAR(50),
        logo_url VARCHAR(500),
        domain VARCHAR(255),
        address VARCHAR(500),
        phone VARCHAR(20),
        email VARCHAR(255),
        website VARCHAR(255),
        referral_code VARCHAR(50) UNIQUE,
        credits INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

        // Add columns if they don't exist (to match company profile features)
        const columnsToAdd = [
            'address VARCHAR(500)',
            'website VARCHAR(255)',
            'credits INTEGER DEFAULT 0',
            'responsible_name VARCHAR(255)',
            'responsible_title VARCHAR(255)',
            'responsible_email VARCHAR(255)',
            'responsible_phone VARCHAR(20)',
            'organisme_type VARCHAR(100)[]',
            'city VARCHAR(100)'
        ];

        for (const columnDef of columnsToAdd) {
            const columnName = columnDef.split(' ')[0];
            try {
                await pool.query(`ALTER TABLE organismes ADD COLUMN IF NOT EXISTS ${columnDef}`);
            } catch (error) {
                console.log(`Note: Column ${columnName} check:`, error.message.substring(0, 50));
            }
        }
    } catch (error) {
        console.warn('Organismes table setup error:', error.message);
    }
};

// Configure multer for logo uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = path.join(process.cwd(), 'uploads', 'logos');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'logo-of-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5242880 }, // 5MB
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'), false);
        }
    }
});

// Get profile
router.get('/profile', authenticate, async (req, res) => {
    try {
        await ensureOrganismesTable();

        if (req.user.role !== 'organisme') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const result = await pool.query(
            `SELECT o.*, u.email as user_email, u.first_name, u.last_name 
       FROM organismes o
       JOIN users u ON o.user_id = u.id 
       WHERE u.id = $1`,
            [req.user.id]
        );

        if (result.rows.length === 0) {
            const userRes = await pool.query('SELECT email, first_name, last_name, phone FROM users WHERE id = $1', [req.user.id]);
            return res.json({ organisme: userRes.rows[0] });
        }

        res.json({ organisme: result.rows[0] });
    } catch (error) {
        console.error('Error fetching organisme profile:', error);
        res.status(500).json({ error: 'Failed to fetch profile' });
    }
});

// Update profile
router.put('/profile', authenticate, async (req, res) => {
    try {
        await ensureOrganismesTable();

        if (req.user.role !== 'organisme') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const {
            organismeName,
            fiscalId,
            logoUrl,
            domain,
            address,
            city,
            phone,
            website,
            responsibleName,
            responsibleTitle,
            responsibleEmail,
            responsiblePhone,
            organismeType
        } = req.body;

        // Normalize organismeType if it's a JSON/string
        let organismeTypeArr = organismeType;
        if (typeof organismeType === 'string' && organismeType.trim().startsWith('[')) {
            try {
                organismeTypeArr = JSON.parse(organismeType);
            } catch (e) {
                organismeTypeArr = organismeType.split(',').map(s => s.trim()).filter(Boolean);
            }
        }

        if (!organismeName) {
            return res.status(400).json({ error: 'Organisme name is required' });
        }

        const existing = await pool.query('SELECT id FROM organismes WHERE user_id = $1', [req.user.id]);

        let result;
        if (existing.rows.length > 0) {
            result = await pool.query(
                `UPDATE organismes
         SET organisme_name = $1,
             fiscal_id = $2,
             logo_url = $3,
             domain = $4,
             address = $5,
             city = $6,
             phone = $7,
             website = $8,
             responsible_name = $9,
             responsible_title = $10,
             responsible_email = $11,
             responsible_phone = $12,
             organisme_type = $13
         WHERE user_id = $14
         RETURNING *`,
                [
                    organismeName, fiscalId, logoUrl, domain, address, city, phone, website,
                    responsibleName, responsibleTitle, responsibleEmail, responsiblePhone,
                    organismeTypeArr, req.user.id
                ]
            );
        } else {
            result = await pool.query(
                `INSERT INTO organismes (
          user_id, organisme_name, fiscal_id, logo_url, domain, address, city, phone, website,
          responsible_name, responsible_title, responsible_email, responsible_phone, organisme_type
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        RETURNING *`,
                [
                    req.user.id, organismeName, fiscalId, logoUrl, domain, address, city, phone, website,
                    responsibleName, responsibleTitle, responsibleEmail, responsiblePhone, organismeTypeArr
                ]
            );
        }

        res.json({ organisme: result.rows[0], message: 'Profile updated successfully' });
    } catch (error) {
        console.error('Error updating organisme profile:', error);
        res.status(500).json({ error: 'Failed to update profile' });
    }
});

// Upload logo
router.post('/upload-logo', authenticate, upload.single('logo'), async (req, res) => {
    try {
        if (req.user.role !== 'organisme') {
            return res.status(403).json({ error: 'Access denied' });
        }

        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const logoUrl = `/uploads/logos/${req.file.filename}`;
        await pool.query('UPDATE organismes SET logo_url = $1 WHERE user_id = $2', [logoUrl, req.user.id]);

        res.json({ logoUrl, message: 'Logo uploaded successfully' });
    } catch (error) {
        console.error('Error uploading logo:', error);
        res.status(500).json({ error: 'Failed to upload logo' });
    }
});

// Referral stats
router.get('/referral-stats', authenticate, async (req, res) => {
    try {
        if (req.user.role !== 'organisme') {
            return res.status(403).json({ error: 'Access denied' });
        }

        const orgRes = await pool.query('SELECT id, referral_code, user_id FROM organismes WHERE user_id = $1', [req.user.id]);
        if (orgRes.rows.length === 0) {
            return res.status(404).json({ error: 'Organisme not found' });
        }
        const org = orgRes.rows[0];

        // Ensure referral code exists
        if (!org.referral_code) {
            const newCode = 'ORG-' + Math.random().toString(36).substr(2, 6).toUpperCase();
            await pool.query('UPDATE organismes SET referral_code = $1 WHERE id = $2', [newCode, org.id]);
            org.referral_code = newCode;
        }

        const referralsRes = await pool.query('SELECT COUNT(*) as count FROM users WHERE referred_by = $1', [org.user_id]);

        // Referral credits logic (if using credit_transactions)
        const earningsRes = await pool.query(
            `SELECT COALESCE(SUM(amount), 0) as total FROM credit_transactions 
       WHERE (company_id = (SELECT id FROM companies WHERE user_id = $1) OR 
              trainer_id = (SELECT id FROM trainers WHERE user_id = $1)) 
       AND description LIKE 'Parrainage%'`,
            [org.user_id]
        );

        res.json({
            referral_code: org.referral_code,
            total_referrals: parseInt(referralsRes.rows[0].count),
            earned_credits: parseInt(earningsRes.rows[0].total)
        });
    } catch (error) {
        console.error('Referral stats error:', error);
        res.status(500).json({ error: 'Failed' });
    }
});

export default router;
