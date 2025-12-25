import express from 'express';
import pool from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// Get all landing page sections (Public)
router.get('/landing-page', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM landing_page_sections ORDER BY id ASC');
        res.json({ sections: result.rows });
    } catch (error) {
        console.error('Error fetching landing page sections:', error);
        res.status(500).json({ error: 'Failed to fetch sections' });
    }
});

// Update a section (Admin only)
router.put('/landing-page/:key', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { key } = req.params;
        const { title, description, image_url, video_url, button_text, button_link, is_visible } = req.body;

        const result = await pool.query(
            `UPDATE landing_page_sections 
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           image_url = $3,
           video_url = $4,
           button_text = COALESCE($5, button_text),
           button_link = COALESCE($6, button_link),
           is_visible = COALESCE($7, is_visible),
           updated_at = NOW()
       WHERE section_key = $8
       RETURNING *`,
            [title, description, image_url, video_url, button_text, button_link, is_visible, key]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Section not found' });
        }

        res.json({ section: result.rows[0], message: 'Section updated successfully' });
    } catch (error) {
        console.error('Error updating section:', error);
        res.status(500).json({ error: 'Failed to update section' });
    }
});

// Upload image for section (Admin only)
router.post('/upload-image', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { image } = req.body; // base64

        if (!image) {
            return res.status(400).json({ error: 'Image is required' });
        }

        // In a real app, save to disk/S3. Here we return base64 or save to disk if needed.
        // For consistency with other uploads in this project, we'll try to save to disk if possible,
        // or just return the base64 if that's how the frontend expects it (though DB size is a concern).
        // Given previous patterns, we'll save to disk.

        const fs = await import('fs');
        const path = await import('path');
        const crypto = await import('crypto');

        const buffer = Buffer.from(image.split(',')[1], 'base64');
        const randomName = crypto.randomBytes(16).toString('hex');
        // Detect extension from base64 header or default to png
        const match = image.match(/^data:image\/(\w+);base64,/);
        const ext = match ? match[1] : 'png';
        const newFileName = `${randomName}.${ext}`;
        const uploadDir = 'uploads/content';

        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        const filePath = path.join(uploadDir, newFileName);
        fs.writeFileSync(filePath, buffer);

        const fileUrl = `/uploads/content/${newFileName}`;

        res.json({ url: fileUrl });

    } catch (error) {
        console.error('Error uploading image:', error);
        res.status(500).json({ error: 'Failed to upload image' });
    }
});

// Upload video for section (Admin only)
router.post('/upload-video', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { video } = req.body; // base64

        if (!video) {
            return res.status(400).json({ error: 'Video is required' });
        }

        const fs = await import('fs');
        const path = await import('path');
        const crypto = await import('crypto');

        const buffer = Buffer.from(video.split(',')[1], 'base64');
        const randomName = crypto.randomBytes(16).toString('hex');

        // Detect extension
        const match = video.match(/^data:video\/(\w+);base64,/);
        const ext = match ? match[1] : 'mp4';
        const newFileName = `${randomName}.${ext}`;
        const uploadDir = 'uploads/content';

        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        const filePath = path.join(uploadDir, newFileName);
        fs.writeFileSync(filePath, buffer);

        const fileUrl = `/uploads/content/${newFileName}`;

        res.json({ url: fileUrl });

    } catch (error) {
        console.error('Error uploading video:', error);
        res.status(500).json({ error: 'Failed to upload video' });
    }
});

// Ensure site_settings table exists
const ensureSettingsTable = async () => {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS site_settings (
                key VARCHAR(50) PRIMARY KEY,
                value TEXT,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
    } catch (error) {
        console.warn('site_settings table setup error:', error.message);
    }
};

// Get logo URL (Public)
router.get('/logo', async (req, res) => {
    try {
        await ensureSettingsTable();
        const result = await pool.query('SELECT value FROM site_settings WHERE key = $1', ['logo_url']);
        if (result.rows.length > 0) {
            res.json({ url: result.rows[0].value });
        } else {
            res.json({ url: null });
        }
    } catch (error) {
        console.error('Error fetching logo:', error);
        res.status(500).json({ error: 'Failed to fetch logo' });
    }
});

// Update logo (Admin only)
router.post('/logo', authenticate, authorize('admin'), async (req, res) => {
    try {
        await ensureSettingsTable();
        const { image } = req.body; // base64

        if (!image) {
            return res.status(400).json({ error: 'Image is required' });
        }

        // Save image to disk
        const fs = await import('fs');
        const path = await import('path');
        const crypto = await import('crypto');

        const buffer = Buffer.from(image.split(',')[1], 'base64');
        const randomName = crypto.randomBytes(16).toString('hex');
        const match = image.match(/^data:image\/(\w+);base64,/);
        const ext = match ? match[1] : 'png';
        const newFileName = `logo-${randomName}.${ext}`;
        const uploadDir = 'uploads/content';

        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        const filePath = path.join(uploadDir, newFileName);
        fs.writeFileSync(filePath, buffer);

        const fileUrl = `/uploads/content/${newFileName}`;

        // Save URL to DB
        await pool.query(
            `INSERT INTO site_settings (key, value, updated_at)
             VALUES ($1, $2, NOW())
             ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = NOW()`,
            ['logo_url', fileUrl]
        );

        res.json({ url: fileUrl, message: 'Logo updated successfully' });

    } catch (error) {
        console.error('Error updating logo:', error);
        res.status(500).json({ error: 'Failed to update logo' });
    }
});

export default router;
