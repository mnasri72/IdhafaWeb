import express from 'express';
import pool from '../config/database.js';
import { authenticate, optionalAuthenticate, checkSubscription } from '../middleware/auth.js';

const router = express.Router();

// Get public tenders (no authentication required) - for public listing
router.get('/public/list', optionalAuthenticate, async (req, res) => {
  try {
    // Guests cannot see any tenders
    if (!req.user) {
      // Optionally returns 403, or just empty list as per "can't see anything"
      // The prompt says "you can't see anything". Providing empty list is safer for UI not to crash.
      // But checking 'public/list' usually means public access.
      // I'll return an empty list to be safe and consistent with "seeing nothing".
      return res.json({
        tenders: [],
        pagination: { page: 1, limit, totalCount: 0, totalPages: 0 }
      });
    }

    const { category, search, status, page = 1, limit = 12 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT t.id, t.title, t.description, t.category_id, t.company_id, t.location, 
             t.deadline, t.status, t.created_at, t.views,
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

    if (search) {
      query += ` AND (t.title ILIKE $${paramCount} OR t.description ILIKE $${paramCount})`;
      params.push(`%${search}%`);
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
    const offset = (page - 1) * limit;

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

    if (search) {
      query += ` AND (t.title ILIKE $${paramCount} OR t.description ILIKE $${paramCount})`;
      params.push(`%${search}%`);
      paramCount++;
    }
    params.push(Math.min(parseInt(limit), maxLimit), offset);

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
        'SELECT id, statut_abonnement, credits FROM companies WHERE user_id = $1',
        [req.user.id]
      );

      if (companyRes.rows.length > 0) {
        const company = companyRes.rows[0];
        const isOwnTender = company.id === tenderCompanyId;

        console.log(`[TENDER-CREDIT] Company ${company.id} viewing tender ${id}. OwnTender: ${isOwnTender}`);

        // Only charge if viewing ANOTHER company's tender
        if (!isOwnTender) {
          const credits = company.credits || 0;

          if (credits >= 5) {
            // Deduct 5 credits
            console.log(`[TENDER-CREDIT] Deducting 5 credits from Company ${company.id} for viewing tender ${id}`);
            await pool.query('UPDATE companies SET credits = credits - 5 WHERE id = $1', [company.id]);

            // Log transaction
            await pool.query(
              'INSERT INTO credit_transactions (company_id, amount, description) VALUES ($1, -5, $2)',
              [company.id, `Consultation appel d'offres #${id}`]
            );
          } else {
            // Insufficient credits
            return res.status(403).json({
              error: 'Solde insuffisant. Rechargez vos crédits pour voir cet appel d\'offres (5 crédits par consultation).',
              requiresCredits: true,
              creditsNeeded: 5,
              currentCredits: credits
            });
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

    const isSubscribed = req.user && (req.user.subscription_status === 'active' || req.user.role === 'admin');

    const tender = result.rows[0];
    const safeTender = isSubscribed
      ? tender
      : { ...tender, phone_2: 'N/A', email_2: 'N/A' };

    res.json({ tender: safeTender });
  } catch (error) {
    console.error('Get tender error:', error);
    res.status(500).json({ error: 'Failed to fetch tender' });
  }
});

// Create tender (protected)
router.post('/', authenticate, async (req, res) => {
  try {
    const { title, description, category_id, location, deadline, company_id } = req.body;

    let companyIdToUse = company_id;

    // If no company_id provided, try to get user's company
    if (!companyIdToUse) {
      const companyResult = await pool.query(
        'SELECT id, statut_abonnement FROM companies WHERE user_id = $1',
        [req.user.id]
      );

      // For non-admin users, company is required
      if (companyResult.rows.length === 0 && req.user.role !== 'admin') {
        return res.status(400).json({ error: 'Company profile required to post tenders' });
      }

      if (companyResult.rows.length > 0) {
        const company = companyResult.rows[0];
        companyIdToUse = company.id;

        // Check subscription limit for Company
        const paidPacks = ['Pack Standard Annuel', 'Pack Premium', 'Pack Enterprise'];
        let isPaid = paidPacks.includes(company.statut_abonnement);

        // Override with Global Premium Setting
        if (!isPaid) {
          try {
            const settingsRes = await pool.query("SELECT value FROM platform_settings WHERE key = 'global_premium_enabled'");
            const globalPremiumEnabled = settingsRes.rows.length > 0 ? settingsRes.rows[0].value : true;
            if (!globalPremiumEnabled) {
              isPaid = true;
            }
          } catch (err) { console.warn('Global setting check failed', err); }
        }

        if (!isPaid && req.user.role !== 'admin') { // Admin overrides
          // Credit Deduction Logic for Missions
          const credits = company.credits || 0;
          const costPerMission = 5;

          if (credits >= costPerMission) {
            // Deduct credits
            await pool.query('UPDATE companies SET credits = credits - $1 WHERE id = $2', [costPerMission, company.id]);

            // Log transaction
            await pool.query(
              'INSERT INTO credit_transactions (company_id, amount, description) VALUES ($1, $2, $3)',
              [company.id, -costPerMission, 'Publication de mission']
            );
            console.log(`[Tenders] Deducted ${costPerMission} credits from company ${company.id} for new mission.`);
          } else {
            return res.status(403).json({
              error: `Solde insuffisant. La publication d'une mission coûte ${costPerMission} crédits. Votre solde: ${credits}`,
              requiresCredits: true
            });
          }
        }
      }
      // For admin without company, companyIdToUse will be undefined (NULL in DB)
    }

    // Validate required fields
    if (!title || !category_id || !location || !deadline) {
      return res.status(400).json({ error: 'Title, category, location, and deadline are required' });
    }

    // Convert to proper types
    const categoryId = parseInt(category_id, 10);
    if (!Number.isFinite(categoryId)) {
      return res.status(400).json({ error: 'Invalid category_id' });
    }

    const result = await pool.query(`
        INSERT INTO tenders (title, description, category_id, company_id, location, deadline, status)
        VALUES ($1, $2, $3, $4, $5, $6, 'active')
        RETURNING *
      `, [title, description, categoryId, companyIdToUse || null, location, deadline]);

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

    await pool.query('DELETE FROM tenders WHERE id = $1', [id]);
    res.json({ message: 'Tender deleted successfully' });
  } catch (error) {
    console.error('Delete tender error:', error);
    res.status(500).json({ error: 'Failed to delete tender', detail: error.message });
  }
});

export default router;

