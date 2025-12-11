import express from 'express';
import pool from '../config/database.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.js';

const router = express.Router();

// Tracking consultation de formateur
router.post('/trainers/view', authenticate, async (req, res) => {
  try {
    const { trainerId } = req.body;

    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can track trainer views' });
    }

    // Get company ID
    const companyResult = await pool.query('SELECT id FROM companies WHERE user_id = $1', [req.user.id]);
    if (companyResult.rows.length === 0) {
      return res.status(404).json({ error: 'Company profile not found' });
    }
    const companyId = companyResult.rows[0].id;

    if (!trainerId) {
      return res.status(400).json({ error: 'Missing trainerId' });
    }

    // Record the view using profile_views table
    await pool.query(
      'INSERT INTO profile_views (viewer_id, viewed_id, viewed_at) VALUES ($1, $2, NOW()) ON CONFLICT DO NOTHING',
      [req.user.id, trainerId]
    );

    // Decrement counter if Test Gratuit
    const company = await pool.query('SELECT statut_abonnement, consultations_restantes_formateur_detail FROM companies WHERE id = $1', [companyId]);
    if (company.rows[0]?.statut_abonnement === 'Test Gratuit' && company.rows[0].consultations_restantes_formateur_detail > 0) {
      await pool.query('UPDATE companies SET consultations_restantes_formateur_detail = consultations_restantes_formateur_detail - 1 WHERE id = $1', [companyId]);
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error tracking trainer view:', error);
    res.status(500).json({ error: 'Failed to track trainer view' });
  }
});

// Tracking invitation formateur
router.post('/trainers/invite', authenticate, async (req, res) => {
  try {
    const { trainerId, message } = req.body;

    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can send invitations' });
    }

    // Get company ID
    const companyResult = await pool.query('SELECT id FROM companies WHERE user_id = $1', [req.user.id]);
    if (companyResult.rows.length === 0) {
      return res.status(404).json({ error: 'Company profile not found' });
    }
    const companyId = companyResult.rows[0].id;

    if (!trainerId) {
      return res.status(400).json({ error: 'Missing trainerId' });
    }

    // Record the invitation using invitations table
    await pool.query(
      'INSERT INTO invitations (sender_id, receiver_id, message, status, created_at) VALUES ($1, $2, $3, $4, NOW())',
      [req.user.id, trainerId, message || 'Invitation à collaborer', 'pending']
    );

    // Decrement counter if Test Gratuit
    const company = await pool.query('SELECT statut_abonnement, communications_restantes_formateur FROM companies WHERE id = $1', [companyId]);
    if (company.rows[0]?.statut_abonnement === 'Test Gratuit' && company.rows[0].communications_restantes_formateur > 0) {
      await pool.query('UPDATE companies SET communications_restantes_formateur = communications_restantes_formateur - 1 WHERE id = $1', [companyId]);
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error tracking trainer invite:', error);
    res.status(500).json({ error: 'Failed to track trainer invite' });
  }
});

// Tracking consultation de formation
router.post('/trainings/view', authenticate, async (req, res) => {
  try {
    const { trainingId } = req.body;

    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can track training views' });
    }

    if (!trainingId) {
      return res.status(400).json({ error: 'Missing trainingId' });
    }

    // Record the view using profile_views table (viewer = company user, viewed = training)
    // Note: This is a bit of a hack since profile_views is meant for user profiles,
    // but we can use it for tracking training views too
    await pool.query(
      'INSERT INTO profile_views (viewer_id, viewed_id, viewed_at) VALUES ($1, $2, NOW()) ON CONFLICT DO NOTHING',
      [req.user.id, trainingId]
    );

    // Get company and decrement counter if needed
    const companyResult = await pool.query('SELECT id, statut_abonnement FROM companies WHERE user_id = $1', [req.user.id]);
    if (companyResult.rows.length > 0) {
      const company = companyResult.rows[0];
      // Note: No counter decrement for training views in current logic
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error tracking training view:', error);
    res.status(500).json({ error: 'Failed to track training view' });
  }
});

// Tracking consultation d'appel d'offres
router.post('/tenders/view', authenticate, async (req, res) => {
  try {
    const { tenderId } = req.body;

    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can track tender views' });
    }

    if (!tenderId) {
      return res.status(400).json({ error: 'Missing tenderId' });
    }

    // Update tender views counter
    await pool.query(
      'UPDATE tenders SET views = views + 1 WHERE id = $1',
      [tenderId]
    );

    // Get company and decrement counter if Test Gratuit
    const companyResult = await pool.query('SELECT id, statut_abonnement, consultations_restantes_appels_offres FROM companies WHERE user_id = $1', [req.user.id]);
    if (companyResult.rows.length > 0) {
      const company = companyResult.rows[0];
      if (company.statut_abonnement === 'Test Gratuit' && company.consultations_restantes_appels_offres > 0) {
        await pool.query('UPDATE companies SET consultations_restantes_appels_offres = consultations_restantes_appels_offres - 1 WHERE id = $1', [company.id]);
      }
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error tracking tender view:', error);
    res.status(500).json({ error: 'Failed to track tender view' });
  }
});

// Tracking when someone views a company profile
router.post('/companies/view', authenticate, async (req, res) => {
  try {
    const { companyId } = req.body;

    if (!companyId) {
      return res.status(400).json({ error: 'Missing companyId' });
    }

    // Record the view using profile_views table
    await pool.query(
      'INSERT INTO profile_views (viewer_id, viewed_id, viewed_at) VALUES ($1, $2, NOW()) ON CONFLICT DO NOTHING',
      [req.user.id, companyId]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error tracking company view:', error);
    res.status(500).json({ error: 'Failed to track company view' });
  }
});

// Tracking CV download
router.post('/trainers/download', optionalAuthenticate, async (req, res) => {
    try {
        const { trainerId, cvType } = req.body;

        if (!trainerId) {
            return res.status(400).json({ error: 'Missing trainerId' });
        }

        // Determine company ID if logged in as company
        let companyId = null;
        if (req.user && req.user.role === 'company') {
            const companyResult = await pool.query('SELECT id FROM companies WHERE user_id = $1', [req.user.id]);
            if (companyResult.rows.length > 0) {
                companyId = companyResult.rows[0].id;
            }
        }

        // Ensure table exists (quick check)
        await pool.query(`
            CREATE TABLE IF NOT EXISTS cv_downloads (
                id SERIAL PRIMARY KEY,
                trainer_id INTEGER REFERENCES trainers(id) ON DELETE CASCADE,
                company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL,
                cv_type VARCHAR(50),
                download_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        // Ensure column exists
        try {
             await pool.query('ALTER TABLE cv_downloads ADD COLUMN IF NOT EXISTS cv_type VARCHAR(50)');
        } catch (e) {}

        // Record usage
        await pool.query(
            'INSERT INTO cv_downloads (trainer_id, company_id, cv_type) VALUES ($1, $2, $3)',
            [trainerId, companyId, cvType || 'cv_standard']
        );

        // Update trainer Stats
        await pool.query(
            'UPDATE trainers SET cv_downloads = COALESCE(cv_downloads, 0) + 1 WHERE id = $1',
            [trainerId]
        );

        res.json({ success: true });
    } catch (error) {
        console.error('Error tracking CV download:', error);
        // Don't block the download if tracking fails, but returns 500 for API
        res.status(500).json({ error: 'Failed to track download' });
    }
});

export default router;
