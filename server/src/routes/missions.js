import express from 'express';
import { body, validationResult } from 'express-validator';
import pool from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// Get all missions (with access control for trainers and companies)
router.get('/', authenticate, authorize('trainer', 'company'), async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    // Get user's subscription status
    const userResult = await pool.query(
      'SELECT subscription_status FROM users WHERE id = $1',
      [req.user.id]
    );

    const isPremium = userResult.rows[0]?.subscription_status === 'premium';

    // Get all missions with company or trainer info
    const missionsQuery = `
      SELECT 
        m.id,
        m.title,
        m.description,
        m.location,
        m.tags,
        m.requirements,
        m.compensation,
        m.is_remote,
        m.created_at,
        c.company_name,
        c.logo_url,
        c.domain,
        u.email as company_email,
        u_t.first_name as trainer_first_name,
        u_t.last_name as trainer_last_name,
        t.photo_url as trainer_photo_url,
        t.id as trainer_profile_id
      FROM missions m
      LEFT JOIN companies c ON m.company_id = c.id
      LEFT JOIN users u ON c.user_id = u.id
      LEFT JOIN trainers t ON m.trainer_id = t.id
      LEFT JOIN users u_t ON t.user_id = u_t.id
      WHERE m.status = 'active'
      ORDER BY m.created_at DESC
      LIMIT $1 OFFSET $2
    `;

    const missionsResult = await pool.query(missionsQuery, [limit, offset]);

    // Get total count
    const countResult = await pool.query(
      'SELECT COUNT(*) FROM missions WHERE status = $1',
      ['active']
    );

    const totalMissions = parseInt(countResult.rows[0].count);

    // Apply blur logic for free users (trainers and companies)
    const missions = missionsResult.rows.map((mission, index) => {
      // Fix logo URL port if present or handle relative paths
      let fixedLogoUrl = mission.logo_url;
      if (fixedLogoUrl) {
        if (fixedLogoUrl.includes('http://localhost:5000')) {
          fixedLogoUrl = fixedLogoUrl.replace('http://localhost:5000', 'http://localhost:6002');
        } else if (fixedLogoUrl.startsWith('/')) {
          fixedLogoUrl = `http://localhost:6002${fixedLogoUrl}`;
        }
      }

      const fixedMission = {
        ...mission,
        logo_url: fixedLogoUrl
      };

      const globalIndex = offset + index;
      if (!isPremium && globalIndex >= 5) {
        return {
          ...fixedMission,
          isBlurred: true,
          description: mission.description?.substring(0, 100) + '...',
          requirements: null,
          compensation: null
        };
      }
      return {
        ...fixedMission,
        isBlurred: false
      };
    });

    res.json({
      missions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalMissions,
        totalPages: Math.ceil(totalMissions / limit)
      },
      userPlan: isPremium ? 'premium' : 'free'
    });
  } catch (error) {
    console.error('Get missions error:', error);
    res.status(500).json({ error: 'Failed to fetch missions' });
  }
});

// Get single mission details
router.get('/:id', authenticate, authorize('trainer', 'company'), async (req, res) => {
  try {
    const { id } = req.params;

    // Get user's subscription status
    const userResult = await pool.query(
      'SELECT subscription_status FROM users WHERE id = $1',
      [req.user.id]
    );

    const isPremium = userResult.rows[0]?.subscription_status === 'premium' ||
      userResult.rows[0]?.subscription_status === 'active';

    // Get mission details
    const missionQuery = `
      SELECT 
        m.*,
        c.company_name,
        c.logo_url,
        c.domain,
        c.address_1,
        c.phone_1,
        c.email_1,
        u.email as company_email,
        u_t.first_name as trainer_first_name,
        u_t.last_name as trainer_last_name,
        t.photo_url as trainer_photo_url,
        t.id as trainer_profile_id
      FROM missions m
      LEFT JOIN companies c ON m.company_id = c.id
      LEFT JOIN users u ON c.user_id = u.id
      LEFT JOIN trainers t ON m.trainer_id = t.id
      LEFT JOIN users u_t ON t.user_id = u_t.id
      WHERE m.id = $1 AND m.status = 'active'
    `;

    const missionResult = await pool.query(missionQuery, [id]);

    if (missionResult.rows.length === 0) {
      return res.status(404).json({ error: 'Mission not found' });
    }

    const mission = missionResult.rows[0];

    // Fix logo URL port if present or handle relative paths
    if (mission.logo_url) {
      if (mission.logo_url.includes('http://localhost:5000')) {
        mission.logo_url = mission.logo_url.replace('http://localhost:5000', 'http://localhost:6002');
      } else if (mission.logo_url.startsWith('/')) {
        mission.logo_url = `http://localhost:6002${mission.logo_url}`;
      }
    }

    // Check if this is beyond the 5-mission limit for free users
    const positionQuery = `
      SELECT COUNT(*) as position
      FROM missions
      WHERE status = 'active' AND created_at >= $1
    `;
    const positionResult = await pool.query(positionQuery, [mission.created_at]);
    const position = parseInt(positionResult.rows[0].position);

    if (!isPremium && position > 5) {
      return res.status(403).json({
        error: 'Premium required',
        message: 'Upgrade to Premium to view all mission details',
        isBlurred: true
      });
    }

    res.json({ mission, userPlan: isPremium ? 'premium' : 'free' });
  } catch (error) {
    console.error('Get mission details error:', error);
    res.status(500).json({ error: 'Failed to fetch mission details' });
  }
});

// Create a new mission (company or trainer)
router.post('/',
  authenticate,
  authorize('company', 'trainer'),
  [
    body('title').trim().notEmpty().isLength({ max: 500 }),
    body('description').trim().notEmpty(),
    body('location').optional().isLength({ max: 255 }),
    body('tags').optional().isArray(),
    body('requirements').optional(),
    body('compensation').optional(),
    body('is_remote').optional().isBoolean()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      let companyId = null;
      let trainerId = null;

      // Handle Company
      if (req.user.role === 'company') {
        const companyResult = await pool.query(
          'SELECT id, credits FROM companies WHERE user_id = $1',
          [req.user.id]
        );

        if (companyResult.rows.length === 0) {
          return res.status(404).json({ error: 'Company profile not found' });
        }

        const company = companyResult.rows[0];
        companyId = company.id;

        // Check user's subscription status
        const userResult = await pool.query(
          'SELECT subscription_status FROM users WHERE id = $1',
          [req.user.id]
        );

        const isPremium = userResult.rows[0]?.subscription_status === 'premium';

        if (!isPremium) {
           const credits = company.credits || 0;
           if (credits < 5) {
             return res.status(403).json({
               error: 'Insufficient credits',
               message: 'Solde insuffisant. Vous avez besoin de 5 crédits.',
               requiresCredits: true
             });
           }
           await pool.query('UPDATE companies SET credits = credits - 5 WHERE id = $1', [companyId]);

           // Log transaction
           await pool.query(
             'INSERT INTO credit_transactions (company_id, amount, description) VALUES ($1, -5, $2)',
             [companyId, 'Publication mission']
           );
        }
      } 
      // Handle Trainer
      else if (req.user.role === 'trainer') {
        const trainerResult = await pool.query(
            'SELECT id, credits FROM trainers WHERE user_id = $1',
            [req.user.id]
        );
        if (trainerResult.rows.length === 0) {
            return res.status(404).json({ error: 'Trainer profile not found' });
        }
        const trainer = trainerResult.rows[0];
        trainerId = trainer.id;
        
        // Check user's subscription status
        const userResult = await pool.query(
          'SELECT subscription_status FROM users WHERE id = $1',
          [req.user.id]
        );

        const isPremium = userResult.rows[0]?.subscription_status === 'premium';

        if (!isPremium) {
           const credits = trainer.credits || 0;
           if (credits < 5) {
             return res.status(403).json({
               error: 'Insufficient credits',
               message: 'Solde insuffisant. Vous avez besoin de 5 crédits pour publier une mission.',
               requiresCredits: true
             });
           }
           await pool.query('UPDATE trainers SET credits = credits - 5 WHERE id = $1', [trainerId]);
           
           // Log transaction
           await pool.query(
             'INSERT INTO credit_transactions (trainer_id, amount, description) VALUES ($1, -5, $2)',
             [trainerId, 'Publication mission']
           );
        }
      }

      // Create mission
      const { title, description, location, tags, requirements, compensation, is_remote } = req.body;

      const insertQuery = `
        INSERT INTO missions (
          company_id, trainer_id, title, description, location, tags, 
          requirements, compensation, is_remote, status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *
      `;

      const result = await pool.query(insertQuery, [
        companyId,
        trainerId,
        title,
        description,
        location || null,
        tags || null,
        requirements || null,
        compensation || null,
        is_remote || false,
        'active'
      ]);

      res.status(201).json({
        message: 'Mission created successfully',
        mission: result.rows[0]
      });
    } catch (error) {
      console.error('Create mission error:', error);
      res.status(500).json({ error: 'Failed to create mission' });
    }
  }
);

// Update mission
router.put('/:id',
  authenticate,
  authorize('company'),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { title, description, location, tags, requirements, compensation, is_remote, status } = req.body;

      // Get company info
      const companyResult = await pool.query(
        'SELECT id FROM companies WHERE user_id = $1',
        [req.user.id]
      );

      if (companyResult.rows.length === 0) {
        return res.status(404).json({ error: 'Company profile not found' });
      }

      const companyId = companyResult.rows[0].id;

      // Check if mission belongs to this company
      const missionCheck = await pool.query(
        'SELECT id FROM missions WHERE id = $1 AND company_id = $2',
        [id, companyId]
      );

      if (missionCheck.rows.length === 0) {
        return res.status(404).json({ error: 'Mission not found or access denied' });
      }

      // Update mission
      const updateQuery = `
        UPDATE missions
        SET 
          title = COALESCE($1, title),
          description = COALESCE($2, description),
          location = COALESCE($3, location),
          tags = COALESCE($4, tags),
          requirements = COALESCE($5, requirements),
          compensation = COALESCE($6, compensation),
          is_remote = COALESCE($7, is_remote),
          status = COALESCE($8, status),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $9
        RETURNING *
      `;

      const result = await pool.query(updateQuery, [
        title, description, location, tags, requirements,
        compensation, is_remote, status, id
      ]);

      res.json({
        message: 'Mission updated successfully',
        mission: result.rows[0]
      });
    } catch (error) {
      console.error('Update mission error:', error);
      res.status(500).json({ error: 'Failed to update mission' });
    }
  }
);

// Delete mission
router.delete('/:id', authenticate, authorize('company', 'trainer'), async (req, res) => {
  try {
    const { id } = req.params;

    let ownerId = null;
    let ownerType = '';

    if (req.user.role === 'company') {
        const companyResult = await pool.query('SELECT id FROM companies WHERE user_id = $1', [req.user.id]);
        if (companyResult.rows.length === 0) return res.status(404).json({ error: 'Company not found' });
        ownerId = companyResult.rows[0].id;
        ownerType = 'company';
    } else {
        const trainerResult = await pool.query('SELECT id FROM trainers WHERE user_id = $1', [req.user.id]);
        if (trainerResult.rows.length === 0) return res.status(404).json({ error: 'Trainer not found' });
        ownerId = trainerResult.rows[0].id;
        ownerType = 'trainer';
    }

    const column = ownerType === 'company' ? 'company_id' : 'trainer_id';
    
    // Delete mission (only if it belongs to this user)
    const result = await pool.query(
      `DELETE FROM missions WHERE id = $1 AND ${column} = $2 RETURNING id`,
      [id, ownerId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Mission not found or access denied' });
    }

    res.json({ message: 'Mission deleted successfully' });
  } catch (error) {
    console.error('Delete mission error:', error);
    res.status(500).json({ error: 'Failed to delete mission' });
  }
});

// Get user's own missions (company or trainer)
router.get('/company/my-missions', authenticate, authorize('company', 'trainer'), async (req, res) => {
  try {
    let ownerId = null;
    let ownerType = ''; // 'company' or 'trainer'
    let credits = 0;

    if (req.user.role === 'company') {
      const companyResult = await pool.query('SELECT id, credits FROM companies WHERE user_id = $1', [req.user.id]);
      if (companyResult.rows.length === 0) return res.status(404).json({ error: 'Company profile not found' });
      ownerId = companyResult.rows[0].id;
      ownerType = 'company';
      credits = companyResult.rows[0].credits || 0;
    } else if (req.user.role === 'trainer') {
      const trainerResult = await pool.query('SELECT id, credits FROM trainers WHERE user_id = $1', [req.user.id]);
      if (trainerResult.rows.length === 0) return res.status(404).json({ error: 'Trainer profile not found' });
      ownerId = trainerResult.rows[0].id;
      ownerType = 'trainer';
      credits = trainerResult.rows[0].credits || 0;
    }

    // Get user's subscription status
    const userResult = await pool.query(
      'SELECT subscription_status FROM users WHERE id = $1',
      [req.user.id]
    );

    const isPremium = userResult.rows[0]?.subscription_status === 'premium' ||
      userResult.rows[0]?.subscription_status === 'active';

    // Get missions
    const column = ownerType === 'company' ? 'company_id' : 'trainer_id';
    const missionsResult = await pool.query(
      `SELECT * FROM missions 
       WHERE ${column} = $1 
       ORDER BY created_at DESC`,
      [ownerId]
    );

    const activeMissionsCount = missionsResult.rows.filter(m => m.status === 'active').length;

    const missions = missionsResult.rows.map(mission => {
      let fixedLogoUrl = mission.logo_url;
      if (fixedLogoUrl) {
        if (fixedLogoUrl.includes('http://localhost:5000')) {
          fixedLogoUrl = fixedLogoUrl.replace('http://localhost:5000', 'http://localhost:6002');
        } else if (fixedLogoUrl.startsWith('/')) {
          fixedLogoUrl = `http://localhost:6002${fixedLogoUrl}`;
        }
      }
      return {
        ...mission,
        logo_url: fixedLogoUrl
      };
    });

    res.json({
      missions: missions,
      userPlan: isPremium ? 'premium' : 'free',
      canCreateMore: isPremium || activeMissionsCount < 100, // Reasonable limit for now or 1 per free user if decided
      activeMissionsCount,
      limit: isPremium ? 'unlimited' : 100,
      credits: credits
    });
  } catch (error) {
    console.error('Get my missions error:', error);
    res.status(500).json({ error: 'Failed to fetch missions' });
  }
});

export default router;
