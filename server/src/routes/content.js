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

// Get platform stats (Public) — real counts from the database
router.get('/stats', async (req, res) => {
    try {
        const counts = {};

        // Trainers (Professionnels) — approved trainers
        try {
            const r = await pool.query(`SELECT COUNT(*) as total FROM trainers t JOIN users u ON t.user_id = u.id WHERE u.is_approved = TRUE`);
            counts.trainers = parseInt(r.rows[0].total) || 0;
        } catch { counts.trainers = 0; }

        // Formations (trainings)
        try {
            const r = await pool.query(`SELECT COUNT(*) as total FROM trainings`);
            counts.formations = parseInt(r.rows[0].total) || 0;
        } catch { counts.formations = 0; }

        // Opportunities (stages/emplois)
        try {
            const r = await pool.query(`SELECT COUNT(*) as total FROM opportunities`);
            counts.opportunities = parseInt(r.rows[0].total) || 0;
        } catch { counts.opportunities = 0; }

        // Tenders (Appels d'offres / Service Offres)
        try {
            const r = await pool.query(`SELECT COUNT(*) as total FROM tenders`);
            counts.tenders = parseInt(r.rows[0].total) || 0;
        } catch { counts.tenders = 0; }

        // Missions
        try {
            const r = await pool.query(`SELECT COUNT(*) as total FROM missions`);
            counts.missions = parseInt(r.rows[0].total) || 0;
        } catch { counts.missions = 0; }

        // Portfolio Projects
        try {
            const r = await pool.query(`SELECT COUNT(*) as total FROM trainer_portfolio_projects`);
            counts.projects = parseInt(r.rows[0].total) || 0;
        } catch { counts.projects = 0; }

        // Companies (organismes)
        try {
            const r = await pool.query(`SELECT COUNT(*) as total FROM companies`);
            counts.companies = parseInt(r.rows[0].total) || 0;
        } catch { counts.companies = 0; }

        res.json({ stats: counts });
    } catch (error) {
        console.error('Error fetching platform stats:', error);
        res.status(500).json({ error: 'Failed to fetch stats' });
    }
});

// Get newest trainers (Public) — last 3 approved trainers
router.get('/newest-trainers', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                u.id, u.first_name, u.last_name, u.photo_url, u.created_at,
                t.specialties, t.bio, t.city
            FROM users u
            JOIN trainers t ON t.user_id = u.id
            WHERE u.is_approved = TRUE AND u.role = 'trainer'
            ORDER BY u.created_at DESC
            LIMIT 3
        `);
        res.json({ trainers: result.rows });
    } catch (error) {
        console.error('Error fetching newest trainers:', error);
        res.status(500).json({ error: 'Failed to fetch newest trainers' });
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

// ========== Social Media Links ==========

const defaultSocialLinks = {
    facebook: 'https://www.facebook.com/idhafa',
    x: 'https://x.com/idhafa',
    linkedin: 'https://www.linkedin.com/company/idhafa',
    youtube: 'https://www.youtube.com/@idhafa',
    instagram: 'https://www.instagram.com/idhafa'
};

// Get social links (Public)
router.get('/social-links', async (req, res) => {
    try {
        await ensureSettingsTable();
        const result = await pool.query("SELECT value FROM site_settings WHERE key = 'social_links'");
        if (result.rows.length > 0) {
            res.json({ links: JSON.parse(result.rows[0].value) });
        } else {
            res.json({ links: defaultSocialLinks });
        }
    } catch (error) {
        console.error('Error fetching social links:', error);
        res.json({ links: defaultSocialLinks });
    }
});

// Update social links (Admin only)
router.put('/social-links', authenticate, authorize('admin'), async (req, res) => {
    try {
        await ensureSettingsTable();
        const { links } = req.body;
        if (!links || typeof links !== 'object') {
            return res.status(400).json({ error: 'Links object is required' });
        }
        await pool.query(
            `INSERT INTO site_settings (key, value, updated_at)
             VALUES ('social_links', $1, NOW())
             ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = NOW()`,
            [JSON.stringify(links)]
        );
        res.json({ links, message: 'Social links updated successfully' });
    } catch (error) {
        console.error('Error updating social links:', error);
        res.status(500).json({ error: 'Failed to update social links' });
    }
});

// ========== Hero Banners CRUD ==========

// Get active banners (Public)
router.get('/hero-banners', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM hero_banners WHERE is_active = TRUE ORDER BY sort_order ASC'
        );
        res.json({ banners: result.rows });
    } catch (error) {
        console.error('Error fetching hero banners:', error);
        res.status(500).json({ error: 'Failed to fetch banners' });
    }
});

// Get all banners including inactive (Admin only)
router.get('/hero-banners/all', authenticate, authorize('admin'), async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM hero_banners ORDER BY sort_order ASC'
        );
        res.json({ banners: result.rows });
    } catch (error) {
        console.error('Error fetching all hero banners:', error);
        res.status(500).json({ error: 'Failed to fetch banners' });
    }
});

// Create a banner (Admin only)
router.post('/hero-banners', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { image_url, title, subtitle, button_text, button_link, sort_order, is_active } = req.body;

        const result = await pool.query(
            `INSERT INTO hero_banners (image_url, title, subtitle, button_text, button_link, sort_order, is_active)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [image_url || '', title || '', subtitle || '', button_text || '', button_link || '', sort_order || 0, is_active !== false]
        );

        res.json({ banner: result.rows[0], message: 'Banner created successfully' });
    } catch (error) {
        console.error('Error creating hero banner:', error);
        res.status(500).json({ error: 'Failed to create banner' });
    }
});

// Update a banner (Admin only)
router.put('/hero-banners/:id', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { id } = req.params;
        const { image_url, title, subtitle, button_text, button_link, sort_order, is_active } = req.body;

        const result = await pool.query(
            `UPDATE hero_banners
             SET image_url = COALESCE($1, image_url),
                 title = COALESCE($2, title),
                 subtitle = COALESCE($3, subtitle),
                 button_text = COALESCE($4, button_text),
                 button_link = COALESCE($5, button_link),
                 sort_order = COALESCE($6, sort_order),
                 is_active = COALESCE($7, is_active),
                 updated_at = NOW()
             WHERE id = $8
             RETURNING *`,
            [image_url, title, subtitle, button_text, button_link, sort_order, is_active, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Banner not found' });
        }

        res.json({ banner: result.rows[0], message: 'Banner updated successfully' });
    } catch (error) {
        console.error('Error updating hero banner:', error);
        res.status(500).json({ error: 'Failed to update banner' });
    }
});

// Delete a banner (Admin only)
router.delete('/hero-banners/:id', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query('DELETE FROM hero_banners WHERE id = $1 RETURNING *', [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Banner not found' });
        }

        res.json({ message: 'Banner deleted successfully' });
    } catch (error) {
        console.error('Error deleting hero banner:', error);
        res.status(500).json({ error: 'Failed to delete banner' });
    }
});

// ========== Homepage Events CRUD ==========

// Ensure events table exists
const ensureEventsTable = async () => {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS homepage_events (
                id SERIAL PRIMARY KEY,
                title VARCHAR(255) NOT NULL DEFAULT '',
                label VARCHAR(100) DEFAULT '',
                description TEXT DEFAULT '',
                event_type VARCHAR(50) DEFAULT 'announcement',
                button_text VARCHAR(100) DEFAULT '',
                button_link VARCHAR(255) DEFAULT '',
                badge_text VARCHAR(100) DEFAULT '',
                badge_color VARCHAR(20) DEFAULT '#6366f1',
                start_date TIMESTAMP,
                end_date TIMESTAMP,
                is_active BOOLEAN DEFAULT TRUE,
                sort_order INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
    } catch (error) {
        console.warn('homepage_events table setup error:', error.message);
    }
};

// Get active events (Public)
router.get('/events', async (req, res) => {
    try {
        await ensureEventsTable();
        const result = await pool.query(
            'SELECT * FROM homepage_events WHERE is_active = TRUE ORDER BY sort_order ASC, created_at DESC'
        );
        res.json({ events: result.rows });
    } catch (error) {
        console.error('Error fetching events:', error);
        res.status(500).json({ error: 'Failed to fetch events' });
    }
});

// Get all events (Admin only)
router.get('/events/all', authenticate, authorize('admin'), async (req, res) => {
    try {
        await ensureEventsTable();
        const result = await pool.query(
            'SELECT * FROM homepage_events ORDER BY sort_order ASC, created_at DESC'
        );
        res.json({ events: result.rows });
    } catch (error) {
        console.error('Error fetching all events:', error);
        res.status(500).json({ error: 'Failed to fetch events' });
    }
});

// Create an event (Admin only)
router.post('/events', authenticate, authorize('admin'), async (req, res) => {
    try {
        await ensureEventsTable();
        const { title, label, description, event_type, button_text, button_link, badge_text, badge_color, start_date, end_date, is_active, sort_order } = req.body;

        const result = await pool.query(
            `INSERT INTO homepage_events (title, label, description, event_type, button_text, button_link, badge_text, badge_color, start_date, end_date, is_active, sort_order)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
             RETURNING *`,
            [
                title || '', label || '', description || '', event_type || 'announcement',
                button_text || '', button_link || '', badge_text || '', badge_color || '#6366f1',
                start_date || null, end_date || null, is_active !== false, sort_order || 0
            ]
        );

        res.json({ event: result.rows[0], message: 'Event created successfully' });
    } catch (error) {
        console.error('Error creating event:', error);
        res.status(500).json({ error: 'Failed to create event' });
    }
});

// Update an event (Admin only)
router.put('/events/:id', authenticate, authorize('admin'), async (req, res) => {
    try {
        await ensureEventsTable();
        const { id } = req.params;
        const { title, label, description, event_type, button_text, button_link, badge_text, badge_color, start_date, end_date, is_active, sort_order } = req.body;

        const result = await pool.query(
            `UPDATE homepage_events
             SET title = COALESCE($1, title),
                 label = COALESCE($2, label),
                 description = COALESCE($3, description),
                 event_type = COALESCE($4, event_type),
                 button_text = COALESCE($5, button_text),
                 button_link = COALESCE($6, button_link),
                 badge_text = COALESCE($7, badge_text),
                 badge_color = COALESCE($8, badge_color),
                 start_date = $9,
                 end_date = $10,
                 is_active = COALESCE($11, is_active),
                 sort_order = COALESCE($12, sort_order),
                 updated_at = NOW()
             WHERE id = $13
             RETURNING *`,
            [title, label, description, event_type, button_text, button_link, badge_text, badge_color, start_date, end_date, is_active, sort_order, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Event not found' });
        }

        res.json({ event: result.rows[0], message: 'Event updated successfully' });
    } catch (error) {
        console.error('Error updating event:', error);
        res.status(500).json({ error: 'Failed to update event' });
    }
});

// Delete an event (Admin only)
router.delete('/events/:id', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM homepage_events WHERE id = $1 RETURNING *', [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Event not found' });
        }

        res.json({ message: 'Event deleted successfully' });
    } catch (error) {
        console.error('Error deleting event:', error);
        res.status(500).json({ error: 'Failed to delete event' });
    }
});
// ========== Announcement Banner ==========

// Get announcement banner (Public)
router.get('/announcement', async (req, res) => {
    try {
        await ensureSettingsTable();
        const result = await pool.query("SELECT value FROM site_settings WHERE key = 'announcement_banner'");
        if (result.rows.length > 0) {
            res.json(JSON.parse(result.rows[0].value));
        } else {
            res.json({ text: '', is_active: false });
        }
    } catch (error) {
        console.error('Error fetching announcement:', error);
        res.json({ text: '', is_active: false });
    }
});

// Update announcement banner (Admin only)
router.put('/announcement', authenticate, authorize('admin'), async (req, res) => {
    try {
        await ensureSettingsTable();
        const { text, is_active } = req.body;
        const data = JSON.stringify({ text: text || '', is_active: !!is_active });
        await pool.query(
            `INSERT INTO site_settings (key, value, updated_at)
             VALUES ('announcement_banner', $1, NOW())
             ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = NOW()`,
            [data]
        );
        res.json({ text: text || '', is_active: !!is_active, message: 'Announcement updated' });
    } catch (error) {
        console.error('Error updating announcement:', error);
        res.status(500).json({ error: 'Failed to update announcement' });
    }
});
// ========== Global Discount ==========

// Get global discount (Public)
router.get('/discount', async (req, res) => {
    try {
        await ensureSettingsTable();
        const result = await pool.query("SELECT value FROM site_settings WHERE key = 'global_discount'");
        if (result.rows.length > 0) {
            const discount = JSON.parse(result.rows[0].value);
            // Auto-expire check
            if (discount.is_active && discount.expires_at) {
                if (new Date(discount.expires_at) < new Date()) {
                    discount.is_active = false;
                }
            }
            res.json(discount);
        } else {
            res.json({ percentage: 0, is_active: false, expires_at: null });
        }
    } catch (error) {
        console.error('Error fetching discount:', error);
        res.json({ percentage: 0, is_active: false, expires_at: null });
    }
});

// Update global discount (Admin only)
router.put('/discount', authenticate, authorize('admin'), async (req, res) => {
    try {
        await ensureSettingsTable();
        const { percentage, is_active, expires_at } = req.body;
        const data = JSON.stringify({
            percentage: Number(percentage) || 0,
            is_active: !!is_active,
            expires_at: expires_at || null
        });
        await pool.query(
            `INSERT INTO site_settings (key, value, updated_at)
             VALUES ('global_discount', $1, NOW())
             ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = NOW()`,
            [data]
        );
        res.json({ percentage: Number(percentage) || 0, is_active: !!is_active, expires_at: expires_at || null, message: 'Discount updated' });
    } catch (error) {
        console.error('Error updating discount:', error);
        res.status(500).json({ error: 'Failed to update discount' });
    }
});

export default router;
