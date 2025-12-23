import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get all opportunities with filters
router.get('/', async (req, res) => {
    try {
        const { type, search, location, sector, contract_type, experience_level, remote_type } = req.query;
        let query = `
      SELECT o.*, 
             c.company_name as c_name, c.logo_url as c_logo,
             u.first_name as admin_first, u.last_name as admin_last
      FROM opportunities o
      LEFT JOIN companies c ON o.user_id = c.user_id
      LEFT JOIN users u ON o.user_id = u.id
      WHERE o.status = 'active'
    `;
        const params = [];
        let paramCount = 1;

        if (type) {
            query += ` AND o.type = $${paramCount}`;
            params.push(type);
            paramCount++;
        }

        if (search) {
            query += ` AND (o.title ILIKE $${paramCount} OR o.description ILIKE $${paramCount})`;
            params.push(`%${search}%`);
            paramCount++;
        }

        if (location) {
            query += ` AND o.location ILIKE $${paramCount}`;
            params.push(`%${location}%`);
            paramCount++;
        }

        if (sector) {
            query += ` AND o.sector = $${paramCount}`;
            params.push(sector);
            paramCount++;
        }

        if (contract_type) {
            query += ` AND o.contract_type = $${paramCount}`;
            params.push(contract_type);
            paramCount++;
        }

        if (experience_level) {
            query += ` AND o.experience_level = $${paramCount}`;
            params.push(experience_level);
            paramCount++;
        }

        if (remote_type) {
            query += ` AND o.remote_type = $${paramCount}`;
            params.push(remote_type);
            paramCount++;
        }

        query += ` ORDER BY o.created_at DESC`;

        const result = await pool.query(query, params);
        res.json({ opportunities: result.rows });
    } catch (err) {
        console.error('Get opportunities error:', err);
        res.status(500).json({ error: 'Failed to fetch opportunities' });
    }
});

// Create opportunity (3 credits for companies, free for admin)
router.post('/', authenticate, async (req, res) => {
    const client = await pool.connect();
    try {
        const {
            title, description, type, location, is_remote, company_name,
            requirements, deadline, sector, contract_type, experience_level,
            duration, remote_type
        } = req.body;
        const userId = req.user.id;
        const role = req.user.role;

        if (role !== 'company' && role !== 'admin') {
            return res.status(403).json({ error: 'Only companies and admin can post opportunities' });
        }

        await client.query('BEGIN');

        if (role === 'company') {
            // Check credits
            const companyRes = await client.query('SELECT id, credits FROM companies WHERE user_id = $1', [userId]);
            if (companyRes.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({ error: 'Company profile not found' });
            }

            const company = companyRes.rows[0];
            if (company.credits < 3) {
                await client.query('ROLLBACK');
                return res.status(403).json({
                    error: 'Crédits insuffisants (3 crédits requis)',
                    requiresCredits: true
                });
            }

            // Deduct credits
            await client.query('UPDATE companies SET credits = credits - 3 WHERE id = $1', [company.id]);
            await client.query(
                'INSERT INTO credit_transactions (company_id, amount, description) VALUES ($1, -3, $2)',
                [company.id, `Publication d'opportunité: ${title}`]
            );
        }

        // Insert opportunity
        const result = await client.query(
            `INSERT INTO opportunities (
        user_id, title, description, type, location, is_remote, 
        company_name, requirements, deadline, sector, contract_type, 
        experience_level, duration, remote_type
      )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       RETURNING *`,
            [
                userId, title, description, type, location, is_remote || false,
                company_name || null, requirements || null, deadline || null,
                sector || null, contract_type || null, experience_level || null,
                duration || null, remote_type || null
            ]
        );

        await client.query('COMMIT');
        res.status(201).json({ message: 'Opportunity created successfully', opportunity: result.rows[0] });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Create opportunity error:', err);
        res.status(500).json({ error: 'Failed to create opportunity' });
    } finally {
        client.release();
    }
});

// Get single opportunity with unlock check
router.get('/:id', authenticate, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const role = req.user.role;

        const opRes = await pool.query(
            `SELECT o.*, 
              c.company_name as c_name, c.logo_url as c_logo,
              u.first_name as admin_first, u.last_name as admin_last
       FROM opportunities o
       LEFT JOIN companies c ON o.user_id = c.user_id
       LEFT JOIN users u ON o.user_id = u.id
       WHERE o.id = $1`,
            [id]
        );

        if (opRes.rows.length === 0) {
            return res.status(404).json({ error: 'Opportunity not found' });
        }

        const opportunity = opRes.rows[0];

        // If student, check if unlocked
        if (role === 'student') {
            const unlockRes = await pool.query(
                'SELECT id FROM opportunity_unlocks WHERE user_id = $1 AND opportunity_id = $2',
                [userId, id]
            );

            if (unlockRes.rows.length === 0) {
                // Return redacted version
                return res.json({
                    opportunity: {
                        ...opportunity,
                        description: opportunity.description.substring(0, 100) + '...',
                        requirements: 'Contenu masqué. Débloquez pour voir.',
                        is_locked: true
                    }
                });
            }
        }

        res.json({ opportunity: { ...opportunity, is_locked: false } });
    } catch (err) {
        console.error('Get opportunity error:', err);
        res.status(500).json({ error: 'Failed to fetch opportunity' });
    }
});

// Unlock opportunity (2 credits for students)
router.post('/:id/unlock', authenticate, async (req, res) => {
    const client = await pool.connect();
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const role = req.user.role;

        if (role !== 'student') {
            return res.status(403).json({ error: 'Only students need to unlock opportunities' });
        }

        await client.query('BEGIN');

        // Check if already unlocked
        const checkRes = await client.query(
            'SELECT id FROM opportunity_unlocks WHERE user_id = $1 AND opportunity_id = $2',
            [userId, id]
        );
        if (checkRes.rows.length > 0) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Already unlocked' });
        }

        // Check credits
        const userRes = await client.query('SELECT credits FROM users WHERE id = $1', [userId]);
        const credits = userRes.rows[0].credits || 0;

        if (credits < 2) {
            await client.query('ROLLBACK');
            return res.status(403).json({
                error: 'Crédits insuffisants (2 crédits requis)',
                requiresCredits: true
            });
        }

        // Deduct credits
        await client.query('UPDATE users SET credits = credits - 2 WHERE id = $1', [userId]);

        // Record unlock
        await client.query(
            'INSERT INTO opportunity_unlocks (user_id, opportunity_id) VALUES ($1, $2)',
            [userId, id]
        );

        await client.query('COMMIT');
        res.json({ success: true, message: 'Opportunity unlocked successfully' });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Unlock opportunity error:', err);
        res.status(500).json({ error: 'Failed to unlock opportunity' });
    } finally {
        client.release();
    }
});

export default router;
