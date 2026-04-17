import express from 'express';
import pool from '../config/database.js';
import { authenticate, optionalAuthenticate, checkSubscription } from '../middleware/auth.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = express.Router();

// Ensure attachments column exists
(async () => {
  try {
    await pool.query("ALTER TABLE tenders ADD COLUMN IF NOT EXISTS attachments JSONB DEFAULT '[]'");
    console.log('[Tenders] attachments column ready');
  } catch (e) { /* column already exists */ }
})();

// Configure multer for tender file uploads
const tenderStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/tenders';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'tender-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const tenderUpload = multer({
  storage: tenderStorage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /pdf|doc|docx|xls|xlsx|ppt|pptx|jpg|jpeg|png|zip|rar/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    if (extname) {
      cb(null, true);
    } else {
      cb(new Error('Type de fichier non supporté. Formats acceptés: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, JPG, PNG, ZIP, RAR'));
    }
  }
});

// Get public tenders (no authentication required) - for public listing
router.get('/public/list', optionalAuthenticate, async (req, res) => {
  try {
    const { category, search, status, page = 1, limit = 12 } = req.query;

    // Guests cannot see any tenders
    if (!req.user) {
      return res.json({
        tenders: [],
        pagination: { page: 1, limit: parseInt(limit), totalCount: 0, totalPages: 0 }
      });
    }

    const offset = (page - 1) * limit;

    let query = `
      SELECT t.id, t.title, t.description, t.category_id, t.company_id, t.location, 
             t.deadline, t.status, t.created_at, t.views, t.attachments,
             tc.name as category_name, tc.slug as category_slug,
             c.company_name, COUNT(*) OVER() as total_count
      FROM tenders t
      LEFT JOIN tender_categories tc ON t.category_id = tc.id
      LEFT JOIN companies c ON t.company_id = c.id
      WHERE t.status = 'active'
    `;
    const params = [];
    let paramCount = 1;

    if (category) {
      query += ` AND tc.slug = $${paramCount}`;
      params.push(category);
      paramCount++;
    }

    if (search && search.trim()) {
      query += ` AND (t.title ILIKE $${paramCount} OR t.description ILIKE $${paramCount})`;
      params.push(`%${search.trim()}%`);
      paramCount++;
    }

    query += ` ORDER BY t.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(parseInt(limit), offset);

    const result = await pool.query(query, params);

    const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
    const totalPages = Math.ceil(totalCount / limit);

    res.json({
      tenders: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        totalCount,
        totalPages
      }
    });
  } catch (error) {
    console.error('Get public tenders error:', error);
    res.status(500).json({ error: 'Failed to fetch tenders' });
  }
});

// Get all tenders with filters (requires authentication - Company or Admin only)
router.get('/', authenticate, async (req, res) => {
  try {
    // Check if user is company, trainer, or admin
    if (req.user.role !== 'company' && req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { category, search, status, page = 1, limit = 12 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let query = `
      SELECT t.*, tc.name as category_name, tc.slug as category_slug,
             c.company_name, COUNT(*) OVER() as total_count
      FROM tenders t
      LEFT JOIN tender_categories tc ON t.category_id = tc.id
      LEFT JOIN companies c ON t.company_id = c.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 1;

    // Only filter by status if specified (for public view, default 'active')
    if (status) {
      query += ` AND t.status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    if (category) {
      query += ` AND tc.slug = $${paramCount}`;
      params.push(category);
      paramCount++;
    }

    if (search && search.trim()) {
      query += ` AND (t.title ILIKE $${paramCount} OR t.description ILIKE $${paramCount})`;
      params.push(`%${search.trim()}%`);
      paramCount++;
    }

    // Add ORDER BY, LIMIT and OFFSET
    query += ` ORDER BY t.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(parseInt(limit), offset);

    const result = await pool.query(query, params);

    const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
    const totalPages = Math.ceil(totalCount / parseInt(limit));

    res.json({
      tenders: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        totalCount,
        totalPages
      }
    });
  } catch (error) {
    console.error('Get tenders error:', error);
    res.status(500).json({ error: 'Failed to fetch tenders' });
  }
});

// ✅ Add categories route (PUBLIC) — must be BEFORE "/:id"
router.get('/categories/all', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM tender_categories WHERE parent_id IS NULL ORDER BY name'
    );
    res.json({ categories: result.rows });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// Create tender category (company or admin)
router.post('/categories', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'company') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });

    const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

    const result = await pool.query(
      'INSERT INTO tender_categories (name, slug) VALUES ($1, $2) ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING *',
      [name, slug]
    );

    res.json({ category: result.rows[0] });
  } catch (error) {
    console.error('Create tender category error:', error);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

// Get single tender (Companies pay 5 credits to view OTHER companies' tenders)
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    // First, get the tender to check ownership
    const tenderCheck = await pool.query('SELECT company_id FROM tenders WHERE id = $1', [id]);
    if (tenderCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Tender not found' });
    }
    const tenderCompanyId = tenderCheck.rows[0].company_id;

    // Check if user is a company
    if (req.user && req.user.role === 'company') {
      const companyRes = await pool.query(
        'SELECT id, credits FROM companies WHERE user_id = $1',
        [req.user.id]
      );

      if (companyRes.rows.length > 0) {
        const company = companyRes.rows[0];
        const isOwnTender = company.id === tenderCompanyId;

        console.log(`[TENDER-CREDIT] Company ${company.id} viewing tender ${id}. OwnTender: ${isOwnTender}`);

        // Only charge if viewing ANOTHER company's tender
        if (!isOwnTender) {
          // ── Check plan first ──
          let planGranted = false;
          try {
            const planRes = await pool.query(
              'SELECT subscription_plan, plan_expires_at, daily_views_used, daily_views_reset_date FROM users WHERE id = $1',
              [req.user.id]
            );
            const u = planRes.rows[0];
            if (u && u.subscription_plan && u.plan_expires_at && new Date(u.plan_expires_at) > new Date()) {
              if (u.subscription_plan === 'premium') {
                planGranted = true;
                console.log(`[TENDER-PLAN] Premium plan active. Access granted.`);
              } else if (u.subscription_plan === 'basic') {
                const today = new Date().toISOString().split('T')[0];
                let viewsUsed = u.daily_views_used || 0;
                const resetDate = u.daily_views_reset_date ? u.daily_views_reset_date.toISOString().split('T')[0] : null;
                if (resetDate !== today) {
                  viewsUsed = 0;
                  await pool.query('UPDATE users SET daily_views_used = 0, daily_views_reset_date = $1 WHERE id = $2', [today, req.user.id]);
                }
                if (viewsUsed < 20) {
                  await pool.query('UPDATE users SET daily_views_used = daily_views_used + 1 WHERE id = $1', [req.user.id]);
                  planGranted = true;
                  console.log(`[TENDER-PLAN] Basic plan active. Views used: ${viewsUsed + 1}/20. Access granted.`);
                }
              }
            }
          } catch (e) { console.error('[TENDER-PLAN] Error:', e); }

          if (!planGranted) {
            // ── Fall back to credits ──
            const credits = company.credits || 0;

            if (credits >= 5) {
              console.log(`[TENDER-CREDIT] Deducting 5 credits from Company ${company.id} for viewing tender ${id}`);
              await pool.query('UPDATE companies SET credits = credits - 5 WHERE id = $1', [company.id]);

              await pool.query(
                'INSERT INTO credit_transactions (company_id, amount, description) VALUES ($1, -5, $2)',
                [company.id, `Consultation appel d'offres #${id}`]
              );
            } else {
              return res.status(403).json({
                error: 'Solde insuffisant. Rechargez vos crédits ou souscrivez à un abonnement.',
                requiresCredits: true,
                creditsNeeded: 5,
                currentCredits: credits
              });
            }
          }
        }
      }
    }

    // Increment views
    await pool.query('UPDATE tenders SET views = views + 1 WHERE id = $1', [id]);

    const result = await pool.query(`
      SELECT t.*, tc.name as category_name, tc.slug as category_slug,
             c.company_name, c.phone_2, c.email_2
      FROM tenders t
      LEFT JOIN tender_categories tc ON t.category_id = tc.id
      LEFT JOIN companies c ON t.company_id = c.id
      WHERE t.id = $1
    `, [id]);

    const tender = result.rows[0];
    // Since credits are already deducted, show full tender info
    res.json({ tender });
  } catch (error) {
    console.error('Get tender error:', error);
    res.status(500).json({ error: 'Failed to fetch tender' });
  }
});

// Create tender with file attachments (protected)
router.post('/', authenticate, tenderUpload.array('attachments', 5), async (req, res) => {
  try {
    const { title, description, category_id, location, deadline, company_id } = req.body;

    let companyIdToUse = company_id;

    // If no company_id provided, try to get user's company
    if (!companyIdToUse) {
      const companyResult = await pool.query(
        'SELECT id FROM companies WHERE user_id = $1',
        [req.user.id]
      );

      // For non-admin users, company is required
      if (companyResult.rows.length === 0 && req.user.role !== 'admin') {
        return res.status(400).json({ error: 'Company profile required to post tenders' });
      }

      if (companyResult.rows.length > 0) {
        const company = companyResult.rows[0];
        companyIdToUse = company.id;
      }
    }

    // Validate required fields
    if (!title || !category_id || !deadline) {
      return res.status(400).json({ error: 'Title, category, and deadline are required' });
    }

    // Convert to proper types
    const categoryId = parseInt(category_id, 10);
    if (!Number.isFinite(categoryId)) {
      return res.status(400).json({ error: 'Invalid category_id' });
    }

    // Build attachments array from uploaded files
    const attachments = (req.files || []).map(file => ({
      name: file.originalname,
      path: file.path.replace(/\\/g, '/'),
      size: file.size,
      type: file.mimetype
    }));

    const result = await pool.query(`
        INSERT INTO tenders (title, description, category_id, company_id, location, deadline, status, attachments)
        VALUES ($1, $2, $3, $4, $5, $6, 'active', $7)
        RETURNING *
      `, [title, description, categoryId, companyIdToUse || null, location || null, deadline, JSON.stringify(attachments)]);

    res.status(201).json({ tender: result.rows[0] });
  } catch (error) {
    console.error('Create tender error:', error);
    res.status(500).json({ error: 'Failed to create tender', detail: error.message });
  }
});

// Update tender (protected)
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    // Get tender - don't require JOIN for admin check
    const tenderCheck = await pool.query(
      'SELECT id, company_id FROM tenders WHERE id = $1',
      [id]
    );

    if (tenderCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Tender not found' });
    }

    // If not admin, verify ownership
    if (req.user.role !== 'admin') {
      const companyCheck = await pool.query(
        'SELECT id FROM companies WHERE id = $1 AND user_id = $2',
        [tenderCheck.rows[0].company_id, req.user.id]
      );

      if (companyCheck.rows.length === 0) {
        return res.status(403).json({ error: 'Not authorized' });
      }
    }

    const updates = req.body;

    // Helper functions to normalize values
    const toInt = (v, def = 0) => {
      if (v === undefined || v === null || v === '') return def;
      const n = parseInt(v, 10);
      return Number.isFinite(n) ? n : def;
    };
    const toNullIfEmpty = (v) => (v === undefined || v === null || v === '' ? null : v);

    // Allowed fields to update
    const allowedFields = [
      'title', 'description', 'category_id', 'location', 'deadline', 'status'
    ];

    // Filter and normalize updates
    const normalizedUpdates = {};
    for (const [key, value] of Object.entries(updates)) {
      if (!allowedFields.includes(key)) continue;

      if (key === 'category_id') {
        normalizedUpdates[key] = toInt(value, null);
      } else {
        normalizedUpdates[key] = toNullIfEmpty(value);
      }
    }

    if (Object.keys(normalizedUpdates).length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    const fields = Object.keys(normalizedUpdates)
      .map((key, index) => `${key} = $${index + 2}`)
      .join(', ');
    const values = [id, ...Object.values(normalizedUpdates)];

    const result = await pool.query(
      `UPDATE tenders SET ${fields} WHERE id = $1 RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tender not found' });
    }

    res.json({ tender: result.rows[0] });
  } catch (error) {
    console.error('Update tender error:', error);
    res.status(500).json({ error: 'Failed to update tender', detail: error.message });
  }
});

// Delete tender (protected)
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    // Get tender - don't require JOIN for admin check
    const tenderCheck = await pool.query(
      'SELECT id, company_id, attachments FROM tenders WHERE id = $1',
      [id]
    );

    if (tenderCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Tender not found' });
    }

    // If not admin, verify ownership
    if (req.user.role !== 'admin') {
      const companyCheck = await pool.query(
        'SELECT id FROM companies WHERE id = $1 AND user_id = $2',
        [tenderCheck.rows[0].company_id, req.user.id]
      );

      if (companyCheck.rows.length === 0) {
        return res.status(403).json({ error: 'Not authorized' });
      }
    }

    // Delete attachment files from disk
    const attachments = tenderCheck.rows[0].attachments || [];
    for (const att of attachments) {
      if (att.path && fs.existsSync(att.path)) {
        try { fs.unlinkSync(att.path); } catch (e) { /* ignore */ }
      }
    }

    await pool.query('DELETE FROM tenders WHERE id = $1', [id]);
    res.json({ message: 'Tender deleted successfully' });
  } catch (error) {
    console.error('Delete tender error:', error);
    res.status(500).json({ error: 'Failed to delete tender', detail: error.message });
  }
});

export default router;
