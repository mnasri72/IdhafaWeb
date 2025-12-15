import express from 'express';
import { body, validationResult } from 'express-validator';
import pool from '../config/database.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = express.Router();

// Ensure trainer_id column exists in missions table + credits for trainers
const ensureMissionsTrainerColumn = async () => {
  try {
    await pool.query('ALTER TABLE missions ADD COLUMN IF NOT EXISTS trainer_id INTEGER REFERENCES trainers(id)');
    await pool.query('ALTER TABLE missions ADD COLUMN IF NOT EXISTS source VARCHAR(20) DEFAULT \'company\'');
    // Ensure trainers have a credits column for mission publishing
    await pool.query('ALTER TABLE trainers ADD COLUMN IF NOT EXISTS credits INTEGER DEFAULT 0');
    // Make company_id nullable so trainers can publish without a company
    await pool.query('ALTER TABLE missions ALTER COLUMN company_id DROP NOT NULL');
  } catch (error) {
    console.warn('Missions/trainer column migration:', error.message);
  }
};

// Get all missions (with source filter: 'company' or 'trainer')
router.get('/', authenticate, authorize('trainer', 'company'), async (req, res) => {
  try {
    const { page = 1, limit = 20, source = 'company' } = req.query;
    const offset = (page - 1) * limit;

    // Ensure trainer_id column exists
    await ensureMissionsTrainerColumn();

    let missionsQuery;
    let queryParams;

    if (source === 'trainer') {
      // Get trainer missions
      missionsQuery = `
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
          m.source,
          m.trainer_id,
          t.id as trainer_profile_id,
          u.first_name as trainer_first_name,
          u.last_name as trainer_last_name,
          u.email as trainer_email,
          t.photo_url as trainer_photo_url
        FROM missions m
        JOIN trainers t ON m.trainer_id = t.id
        JOIN users u ON t.user_id = u.id
        WHERE m.status = 'active' AND m.source = 'trainer'
        ORDER BY m.created_at DESC
        LIMIT $1 OFFSET $2
      `;
      queryParams = [limit, offset];
    } else {
      // Get company missions (default)
      missionsQuery = `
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
          m.source,
          m.company_id,
          c.company_name,
          c.logo_url,
          c.domain,
          u.email as company_email
        FROM missions m
        JOIN companies c ON m.company_id = c.id
        JOIN users u ON c.user_id = u.id
        WHERE m.status = 'active' AND (m.source = 'company' OR m.source IS NULL)
        ORDER BY m.created_at DESC
        LIMIT $1 OFFSET $2
      `;
      queryParams = [limit, offset];
    }

    const missionsResult = await pool.query(missionsQuery, queryParams);

    // Get total count for the source
    const countQuery = source === 'trainer'
      ? `SELECT COUNT(*) FROM missions WHERE status = 'active' AND source = 'trainer'`
      : `SELECT COUNT(*) FROM missions WHERE status = 'active' AND (source = 'company' OR source IS NULL)`;
    const countResult = await pool.query(countQuery);
    const totalMissions = parseInt(countResult.rows[0].count);

    // Return all missions without blur
    const missions = missionsResult.rows.map((mission) => {
      // Fix logo URL port if present
      let fixedLogoUrl = mission.logo_url;
      if (fixedLogoUrl) {
        if (fixedLogoUrl.includes('http://localhost:5001')) {
          fixedLogoUrl = fixedLogoUrl.replace('http://localhost:5001', 'http://localhost:5000');
        } else if (fixedLogoUrl.startsWith('/')) {
          fixedLogoUrl = `http://localhost:5000${fixedLogoUrl}`;
        }
      }

      return {
        ...mission,
        logo_url: fixedLogoUrl,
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
      source
    });
  } catch (error) {
    console.error('Get missions error:', error);
    res.status(500).json({ error: 'Failed to fetch missions' });
  }
});

// Get single mission details
// Companies: pay 5 credits to view ANY mission modal
// Trainers: pay 5 credits to view COMPANY missions only (own missions free)
router.get('/:id', authenticate, authorize('trainer', 'company'), async (req, res) => {
  try {
    const { id } = req.params;

    // Check source type first
    const sourceCheck = await pool.query('SELECT source, company_id, trainer_id FROM missions WHERE id = $1', [id]);
    if (sourceCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Mission not found' });
    }

    const missionSource = sourceCheck.rows[0].source || 'company';
    const missionCompanyId = sourceCheck.rows[0].company_id;
    const missionTrainerId = sourceCheck.rows[0].trainer_id;

    let mission;

    if (missionSource === 'trainer') {
      // Get trainer mission details
      const missionQuery = `
        SELECT 
          m.*,
          t.id as trainer_profile_id,
          u.first_name as trainer_first_name,
          u.last_name as trainer_last_name,
          u.email as trainer_email,
          u.phone as trainer_phone,
          t.photo_url as trainer_photo,
          t.domaine as trainer_domain
        FROM missions m
        JOIN trainers t ON m.trainer_id = t.id
        JOIN users u ON t.user_id = u.id
        WHERE m.id = $1 AND m.status = 'active'
      `;
      const missionResult = await pool.query(missionQuery, [id]);
      if (missionResult.rows.length === 0) {
        return res.status(404).json({ error: 'Mission not found' });
      }
      mission = missionResult.rows[0];
    } else {
      // Get company mission details
      const missionQuery = `
        SELECT 
          m.*,
          c.company_name,
          c.logo_url,
          c.domain,
          c.address_1,
          c.phone_1,
          c.email_1,
          u.email as company_email
        FROM missions m
        JOIN companies c ON m.company_id = c.id
        JOIN users u ON c.user_id = u.id
        WHERE m.id = $1 AND m.status = 'active'
      `;
      const missionResult = await pool.query(missionQuery, [id]);
      if (missionResult.rows.length === 0) {
        return res.status(404).json({ error: 'Mission not found' });
      }
      mission = missionResult.rows[0];
    }

    // Credit deduction logic
    if (req.user.role === 'company') {
      // Companies pay 5 credits to view ANY mission modal
      const companyRes = await pool.query(
        'SELECT id, credits FROM companies WHERE user_id = $1',
        [req.user.id]
      );

      if (companyRes.rows.length > 0) {
        const company = companyRes.rows[0];
        const isOwnMission = (missionSource === 'company' && company.id === missionCompanyId);

        console.log(`[MISSION-CREDIT] Company ${company.id} viewing mission ${id}. Source: ${missionSource}, OwnMission: ${isOwnMission}`);

        // Charge for all missions except own
        if (!isOwnMission) {
          const credits = company.credits || 0;

          if (credits >= 5) {
            await pool.query('UPDATE companies SET credits = credits - 5 WHERE id = $1', [company.id]);
            await pool.query(
              'INSERT INTO credit_transactions (company_id, amount, description) VALUES ($1, -5, $2)',
              [company.id, `Consultation mission #${id}`]
            );
            console.log(`[MISSION-CREDIT] Deducted 5 credits from Company ${company.id}`);
          } else {
            return res.status(403).json({
              error: 'Solde insuffisant. Rechargez vos crédits pour voir cette mission (5 crédits par consultation).',
              requiresCredits: true,
              creditsNeeded: 5,
              currentCredits: credits
            });
          }
        }
      }
    } else if (req.user.role === 'trainer') {
      // Trainers pay 5 credits to view COMPANY missions only
      if (missionSource === 'company') {
        const trainerRes = await pool.query(
          'SELECT id, credits FROM trainers WHERE user_id = $1',
          [req.user.id]
        );

        if (trainerRes.rows.length > 0) {
          const trainer = trainerRes.rows[0];
          const credits = trainer.credits || 0;

          console.log(`[MISSION-CREDIT] Trainer ${trainer.id} viewing company mission ${id}`);

          if (credits >= 5) {
            await pool.query('UPDATE trainers SET credits = credits - 5 WHERE id = $1', [trainer.id]);
            console.log(`[MISSION-CREDIT] Deducted 5 credits from Trainer ${trainer.id}`);
          } else {
            return res.status(403).json({
              error: 'Solde insuffisant. Rechargez vos crédits pour voir cette mission (5 crédits par consultation).',
              requiresCredits: true,
              creditsNeeded: 5,
              currentCredits: credits
            });
          }
        }
      }
      // Trainer missions are free for trainers to view
    }

    // Fix logo URL port if present
    if (mission.logo_url) {
      if (mission.logo_url.includes('http://localhost:5001')) {
        mission.logo_url = mission.logo_url.replace('http://localhost:5001', 'http://localhost:5000');
      } else if (mission.logo_url.startsWith('/')) {
        mission.logo_url = `http://localhost:5000${mission.logo_url}`;
      }
    }

    res.json({ mission, userRole: req.user.role, missionSource });
  } catch (error) {
    console.error('Get mission details error:', error);
    res.status(500).json({ error: 'Failed to fetch mission details' });
  }
});

// Create a new mission (company = FREE, trainer = 10 credits)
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

      // Ensure trainer_id column exists
      await ensureMissionsTrainerColumn();

      const { title, description, location, tags, requirements, compensation, is_remote } = req.body;

      if (req.user.role === 'company') {
        // Companies publish for FREE (unlimited)
        const companyResult = await pool.query(
          'SELECT id FROM companies WHERE user_id = $1',
          [req.user.id]
        );

        if (companyResult.rows.length === 0) {
          return res.status(404).json({ error: 'Company profile not found' });
        }

        const companyId = companyResult.rows[0].id;

        const insertQuery = `
          INSERT INTO missions (
            company_id, title, description, location, tags, 
            requirements, compensation, is_remote, status, source
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'company')
          RETURNING *
        `;

        const result = await pool.query(insertQuery, [
          companyId,
          title,
          description,
          location || null,
          tags || null,
          requirements || null,
          compensation || null,
          is_remote || false,
          'active'
        ]);

        console.log(`[MISSION] Company ${companyId} published mission FREE`);

        res.status(201).json({
          message: 'Mission créée avec succès',
          mission: result.rows[0]
        });

      } else if (req.user.role === 'trainer') {
        // Trainers pay 10 credits per publish
        const trainerResult = await pool.query(
          'SELECT id, credits FROM trainers WHERE user_id = $1',
          [req.user.id]
        );

        if (trainerResult.rows.length === 0) {
          return res.status(404).json({ error: 'Trainer profile not found' });
        }

        const trainer = trainerResult.rows[0];
        const trainerId = trainer.id;
        const credits = trainer.credits || 0;

        if (credits < 10) {
          return res.status(403).json({
            error: 'Solde insuffisant. Vous avez besoin de 10 crédits pour publier vos compétences.',
            requiresCredits: true,
            creditsNeeded: 10,
            currentCredits: credits
          });
        }

        // Deduct 10 credits from trainer
        await pool.query('UPDATE trainers SET credits = credits - 10 WHERE id = $1', [trainerId]);
        console.log(`[MISSION] Deducted 10 credits from Trainer ${trainerId} for publishing competencies`);

        const insertQuery = `
          INSERT INTO missions (
            trainer_id, title, description, location, tags, 
            requirements, compensation, is_remote, status, source
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'trainer')
          RETURNING *
        `;

        const result = await pool.query(insertQuery, [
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
          message: 'Compétences publiées avec succès (10 crédits déduits)',
          mission: result.rows[0]
        });
      }
    } catch (error) {
      console.error('Create mission error:', error);
      res.status(500).json({ error: 'Failed to create mission' });
    }
  }
);

// Update mission - Both companies and trainers can edit their own missions (costs 2 credits)
router.put('/:id',
  authenticate,
  authorize('company', 'trainer'),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { title, description, location, tags, requirements, compensation, is_remote, status } = req.body;

      // Check mission ownership and source
      const missionCheck = await pool.query(
        'SELECT id, company_id, trainer_id, source FROM missions WHERE id = $1',
        [id]
      );

      if (missionCheck.rows.length === 0) {
        return res.status(404).json({ error: 'Mission not found' });
      }

      const mission = missionCheck.rows[0];
      let ownerId = null;
      let ownerCredits = 0;

      if (req.user.role === 'company') {
        // Verify company ownership
        const companyResult = await pool.query(
          'SELECT id, credits FROM companies WHERE user_id = $1',
          [req.user.id]
        );

        if (companyResult.rows.length === 0) {
          return res.status(404).json({ error: 'Company profile not found' });
        }

        const company = companyResult.rows[0];
        if (mission.company_id !== company.id) {
          return res.status(403).json({ error: 'Access denied - not your mission' });
        }

        ownerId = company.id;
        ownerCredits = company.credits || 0;

        // Check if company has enough credits
        if (ownerCredits < 2) {
          return res.status(403).json({
            error: 'Solde insuffisant. Vous avez besoin de 2 crédits pour modifier cette mission.',
            requiresCredits: true,
            creditsNeeded: 2,
            currentCredits: ownerCredits
          });
        }

        // Deduct 2 credits from company
        await pool.query('UPDATE companies SET credits = credits - 2 WHERE id = $1', [ownerId]);
        await pool.query(
          `INSERT INTO credit_transactions (company_id, amount, description) VALUES ($1, -2, $2)`,
          [ownerId, `Modification mission #${id}`]
        );
        console.log(`[MISSION-EDIT] Deducted 2 credits from Company ${ownerId}`);

      } else if (req.user.role === 'trainer') {
        // Verify trainer ownership
        const trainerResult = await pool.query(
          'SELECT id, credits FROM trainers WHERE user_id = $1',
          [req.user.id]
        );

        if (trainerResult.rows.length === 0) {
          return res.status(404).json({ error: 'Trainer profile not found' });
        }

        const trainer = trainerResult.rows[0];
        if (mission.trainer_id !== trainer.id) {
          return res.status(403).json({ error: 'Access denied - not your mission' });
        }

        ownerId = trainer.id;
        ownerCredits = trainer.credits || 0;

        // Check if trainer has enough credits
        if (ownerCredits < 2) {
          return res.status(403).json({
            error: 'Solde insuffisant. Vous avez besoin de 2 crédits pour modifier cette mission.',
            requiresCredits: true,
            creditsNeeded: 2,
            currentCredits: ownerCredits
          });
        }

        // Deduct 2 credits from trainer
        await pool.query('UPDATE trainers SET credits = credits - 2 WHERE id = $1', [ownerId]);
        console.log(`[MISSION-EDIT] Deducted 2 credits from Trainer ${ownerId}`);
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
        message: 'Mission modifiée avec succès (2 crédits déduits)',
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
        if (fixedLogoUrl.includes('http://localhost:5001')) {
          fixedLogoUrl = fixedLogoUrl.replace('http://localhost:5001', 'http://localhost:5000');
        } else if (fixedLogoUrl.startsWith('/')) {
          fixedLogoUrl = `http://localhost:5000${fixedLogoUrl}`;
        }
      }
      return {
        ...mission,
        logo_url: fixedLogoUrl
      };
    });

    res.json({
      missions: missions,
      canCreateMore: true, // Unlimited publishing for companies
      activeMissionsCount,
      missionCount: activeMissionsCount,
      limit: 'unlimited',
      credits: credits
    });
  } catch (error) {
    console.error('Get my missions error:', error);
    res.status(500).json({ error: 'Failed to fetch missions' });
  }
});

// Get trainer's own missions
router.get('/trainer/my-missions', authenticate, authorize('trainer'), async (req, res) => {
  try {
    // Get trainer info
    const trainerResult = await pool.query(
      'SELECT id, credits FROM trainers WHERE user_id = $1',
      [req.user.id]
    );

    if (trainerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer profile not found' });
    }

    const trainerId = trainerResult.rows[0].id;
    const trainerCredits = trainerResult.rows[0].credits || 0;

    // Get missions
    const missionsResult = await pool.query(
      `SELECT * FROM missions 
       WHERE trainer_id = $1 
       ORDER BY created_at DESC`,
      [trainerId]
    );

    const activeMissionsCount = missionsResult.rows.filter(m => m.status === 'active').length;

    res.json({
      missions: missionsResult.rows,
      activeMissionsCount,
      missionCount: missionsResult.rows.length,
      trainerCredits
    });
  } catch (error) {
    console.error('Get trainer missions error:', error);
    res.status(500).json({ error: 'Failed to fetch missions' });
  }
});

export default router;
