/* import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { sendMail } from '../utils/emailService.js';
import { sendMail } from '../utils/emailService.js';

const router = express.Router();

// Middleware to make sure only admins can access
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Ensure company_orders table exists (defensive - in case companies route hasn't been hit)
const ensureCompanyOrdersTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS company_orders (
        id SERIAL PRIMARY KEY,
        company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
        order_reference VARCHAR(32) UNIQUE NOT NULL,
        pack_name VARCHAR(100) NOT NULL,
        amount NUMERIC(10,2) NOT NULL,
        status VARCHAR(50) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
  } catch (err) {
    console.warn('ensureCompanyOrdersTable error:', err.message);
  }
};

// ✅ GET /api/admin/users
// Returns a list of users with pagination
router.get('/users', authenticate, requireAdmin, async (req, res) => {
  try {
    const { search = '', page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        id, email, role, first_name, last_name, 
        is_approved, created_at,
        COUNT(*) OVER() AS total_count
      FROM users
      WHERE 1=1
    `;

    const params = [];
    let count = 1;

    if (search) {
      query += ` AND (email ILIKE $${count} OR first_name ILIKE $${count} OR last_name ILIKE $${count})`;
      params.push(`%${search}%`);
      count++;
    }

    query += ` ORDER BY created_at DESC LIMIT $${count} OFFSET $${count + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
    const totalPages = Math.ceil(totalCount / limit);

    res.json({
      users: result.rows,
      pagination: { page: parseInt(page), limit: parseInt(limit), totalCount, totalPages }
    });
  } catch (error) {
    console.error('Admin users fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

export default router; */

// server/src/routes/admin.js
import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { sendMail } from '../utils/emailService.js';

const router = express.Router();

// Only admins can access routes below
// Middleware to make sure only admins or moderators can access
const requireAdminOrModerator = (req, res, next) => {
  if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'moderator')) {
    return res.status(403).json({ error: 'Access denied' });
  }
  next();
};

const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Ensure company_orders table exists (defensive - in case companies route hasn't been hit)
const ensureCompanyOrdersTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS company_orders (
        id SERIAL PRIMARY KEY,
        company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
        order_reference VARCHAR(32) UNIQUE NOT NULL,
        pack_name VARCHAR(100) NOT NULL,
        amount NUMERIC(10,2) NOT NULL,
        status VARCHAR(50) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
  } catch (err) {
    console.warn('ensureCompanyOrdersTable error:', err.message);
  }
};

// Ensure platform_settings table exists
const ensureSettingsTable = async () => {
  try {
    await pool.query(`
            CREATE TABLE IF NOT EXISTS platform_settings (
                key VARCHAR(50) PRIMARY KEY,
                value JSONB NOT NULL,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
    // Seed default value if not exists
    await pool.query(`
            INSERT INTO platform_settings (key, value)
            VALUES ('global_premium_enabled', 'true'::jsonb)
            ON CONFLICT (key) DO NOTHING
        `);
  } catch (err) {
    console.warn('ensureSettingsTable error:', err.message);
  }
};

// Ensure users table has is_blocked column
const ensureUsersBlockedColumn = async () => {
  try {
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN DEFAULT FALSE');
  } catch (err) {
    console.warn('ensureUsersBlockedColumn error:', err.message);
  }
};


/* -------------------- PLATFORM SETTINGS -------------------- */
// GET /api/admin/settings
router.get('/settings', authenticate, requireAdminOrModerator, async (req, res) => {
  try {
    await ensureSettingsTable();
    const result = await pool.query('SELECT * FROM platform_settings');
    const settings = {};
    result.rows.forEach(row => {
      settings[row.key] = row.value;
    });
    res.json({ settings });
  } catch (err) {
    console.error('Get settings error:', err);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// PUT /api/admin/settings
router.put('/settings', authenticate, requireAdmin, async (req, res) => {
  try {
    const { key, value } = req.body;
    if (!key || value === undefined) {
      return res.status(400).json({ error: 'Key and value are required' });
    }

    await ensureSettingsTable();

    const result = await pool.query(
      `INSERT INTO platform_settings (key, value)
             VALUES ($1, $2)
             ON CONFLICT (key) DO UPDATE SET
               value = EXCLUDED.value,
               updated_at = CURRENT_TIMESTAMP
             RETURNING *`,
      [key, JSON.stringify(value)]
    );

    res.json({ setting: result.rows[0] });
  } catch (err) {
    console.error('Update settings error:', err);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

/* -------------------- LIST USERS -------------------- */
// GET /api/admin/users
router.get('/users', authenticate, requireAdminOrModerator, async (req, res) => {
  try {
    await ensureUsersBlockedColumn(); // Ensure column exists
    const { search = '', page = 1, limit = 20, role = '', status = '' } = req.query;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const offset = (pageNum - 1) * limitNum;

    const params = [];
    let paramIdx = 1;

    let where = 'WHERE 1=1';
    if (search && search.trim()) {
      where += ` AND (email ILIKE $${paramIdx} OR first_name ILIKE $${paramIdx} OR last_name ILIKE $${paramIdx})`;
      params.push(`%${search.trim()}%`);
      paramIdx++;
    }

    if (role) {
      where += ` AND role = $${paramIdx}`;
      params.push(role);
      paramIdx++;
    }

    if (status) {
      // support simple status filtering: 'approved' => is_approved = true, others => false
      if (status === 'approved') {
        where += ` AND is_approved = TRUE`;
      } else if (status === 'pending' || status === 'rejected') {
        where += ` AND is_approved = FALSE`;
      }
    }

    const query = `
      SELECT
        id, email, role, first_name, last_name, phone,
        is_approved, is_blocked, created_at,
        COUNT(*) OVER() AS total_count
      FROM users
      ${where}
      ORDER BY created_at DESC
      LIMIT $${paramIdx} OFFSET $${paramIdx + 1}
    `;
    params.push(limitNum, offset);

    const result = await pool.query(query, params);
    const totalCount = result.rows.length ? parseInt(result.rows[0].total_count, 10) : 0;

    res.json({
      users: result.rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.ceil(totalCount / limitNum)
      }
    });
  } catch (err) {
    console.error('Admin get users error:', err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

/* -------------------- LIST STUDENTS -------------------- */
// GET /api/admin/students
router.get('/students', authenticate, requireAdminOrModerator, async (req, res) => {
  try {
    const { search = '', page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const offset = (pageNum - 1) * limitNum;

    const params = [];
    let paramIdx = 1;

    let where = "WHERE u.role = 'student'";
    if (search && search.trim()) {
      where += ` AND (u.email ILIKE $${paramIdx} OR u.first_name ILIKE $${paramIdx} OR u.last_name ILIKE $${paramIdx})`;
      params.push(`%${search.trim()}%`);
      paramIdx++;
    }

    const query = `
      SELECT
        u.id, u.email, u.first_name, u.last_name, u.phone, u.created_at,
        COALESCE(
          (SELECT STRING_AGG(t.title, ', ')
           FROM student_enrollments se
           JOIN trainings t ON se.training_id = t.id
           WHERE se.user_id = u.id),
          'N/A'
        ) as registered_formations,
        COUNT(*) OVER() AS total_count
      FROM users u
      ${where}
      ORDER BY u.created_at DESC
      LIMIT $${paramIdx} OFFSET $${paramIdx + 1}
    `;
    params.push(limitNum, offset);

    const result = await pool.query(query, params);
    const totalCount = result.rows.length ? parseInt(result.rows[0].total_count, 10) : 0;

    res.json({
      students: result.rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.ceil(totalCount / limitNum)
      }
    });
  } catch (error) {
    console.error('Admin students fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch students' });
  }
});

/* -------------------- UPDATE USER (approve/reject/role/subscription) -------------------- */
// PUT /api/admin/users/:id
// Body supports any of: { is_approved, role, subscription_status, is_blocked, fiscal_id (when role = 'company') }
router.get('/companies/matricules', authenticate, requireAdminOrModerator, async (req, res) => {
  try {
    const query = `
      SELECT 
        c.id, c.company_name, c.fiscal_id, 
        COALESCE(c.email_1, u.email) as email_1, 
        COALESCE(c.phone_1, u.phone) as phone_1, 
        c.created_at
      FROM companies c
      JOIN users u ON c.user_id = u.id
      ORDER BY c.company_name ASC
    `;
    const result = await pool.query(query);
    res.json({ companies: result.rows });
  } catch (err) {
    console.error('Admin get matricules error:', err);
    res.status(500).json({ error: 'Failed to fetch company matricules' });
  }
});

router.put('/users/:id', authenticate, requireAdminOrModerator, async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { role, fiscal_id, ...otherUpdates } = req.body;

    // Only actual admins can change user roles
    if (role && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can change user roles' });
    }

    // Validate inputs
    const allowed = ['is_approved', 'is_blocked'];
    const updates = Object.fromEntries(
      Object.entries(otherUpdates).filter(([k]) => allowed.includes(k))
    );

    // Validate role if provided
    if (role && !['student', 'trainer', 'company', 'admin', 'organisme'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    // If changing to company, fiscal_id is required
    if (role === 'company' && !fiscal_id) {
      return res.status(400).json({ error: 'Fiscal ID is required for company role' });
    }

    // Ensure role constraint is updated (must be before UPDATE)
    try {
      await client.query('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check');
      await client.query("ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('student', 'trainer', 'company', 'admin', 'organisme'))");
    } catch (constraintError) {
      console.warn('Users table constraint update error in admin.js:', constraintError.message);
    }

    await client.query('BEGIN');

    // Moderators cannot modify administrator accounts
    const targetUser = await client.query('SELECT role FROM users WHERE id = $1', [id]);
    if (targetUser.rows[0]?.role === 'admin' && req.user.role === 'moderator') {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Moderators cannot modify administrator accounts' });
    }

    // Update user role
    if (role) {
      updates.role = role;
    }

    if (Object.keys(updates).length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    const fields = Object.keys(updates)
      .map((k, i) => `${k} = $${i + 2}`)
      .join(', ');

    const values = [id, ...Object.values(updates)];

    const result = await client.query(
      `UPDATE users SET ${fields} WHERE id = $1 RETURNING id, email, role, first_name, last_name, is_approved, is_blocked, created_at`,
      values
    );

    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];

    // If role changed to company, create or update company profile
    if (role === 'company') {
      const existingCompany = await client.query(
        'SELECT id FROM companies WHERE user_id = $1',
        [id]
      );

      if (existingCompany.rows.length === 0) {
        // Create new company profile
        await client.query(
          `INSERT INTO companies (user_id, company_name, fiscal_id) 
           VALUES ($1, $2, $3)`,
          [id, user.first_name + ' ' + user.last_name, fiscal_id]
        );
      } else {
        // Update existing company profile
        await client.query(
          `UPDATE companies SET fiscal_id = $1 WHERE user_id = $2`,
          [fiscal_id, id]
        );
      }
    }

    // If role changed to trainer, create trainer profile if doesn't exist
    if (role === 'trainer') {
      const existingTrainer = await client.query(
        'SELECT photo_url FROM trainers WHERE user_id = $1',
        [id]
      );

      if (existingTrainer.rows.length === 0) {
        await client.query(
          `INSERT INTO trainers (user_id) VALUES ($1)`,
          [id]
        );
      }
      // If trainer already exists, preserve existing photo_url
    }

    // If role changed to student, create student profile if doesn't exist
    if (role === 'student') {
      const existingStudent = await client.query(
        'SELECT id FROM students WHERE user_id = $1',
        [id]
      );

      if (existingStudent.rows.length === 0) {
        await client.query(
          `INSERT INTO students (user_id) VALUES ($1)`,
          [id]
        );
      }
    }

    // If role changed to organisme, create or update organisme profile
    if (role === 'organisme') {
      const existingOrg = await client.query(
        'SELECT id FROM organismes WHERE user_id = $1',
        [id]
      );

      if (existingOrg.rows.length === 0) {
        const referralCode = 'ORG-' + Math.random().toString(36).substr(2, 6).toUpperCase();
        await client.query(
          `INSERT INTO organismes (user_id, organisme_name, fiscal_id, referral_code) 
           VALUES ($1, $2, $3, $4)`,
          [id, user.first_name + ' ' + user.last_name, fiscal_id, referralCode]
        );
      } else {
        await client.query(
          `UPDATE organismes SET fiscal_id = $1 WHERE user_id = $2`,
          [fiscal_id, id]
        );
      }
    }

    await client.query('COMMIT');

    res.json({ user });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Admin update user error:', err);
    res.status(500).json({ error: err.message || 'Failed to update user' });
  } finally {
    client.release();
  }
});

/* -------------------- QUICK APPROVE / REJECT -------------------- */
// PUT /api/admin/users/:id/approve
router.put('/users/:id/approve', authenticate, requireAdminOrModerator, async (req, res) => {
  try {
    const { id } = req.params;

    // Moderators cannot modify administrator accounts
    const targetCheck = await pool.query('SELECT role FROM users WHERE id = $1', [id]);
    if (targetCheck.rows[0]?.role === 'admin' && req.user.role === 'moderator') {
      return res.status(403).json({ error: 'Moderators cannot modify administrator accounts' });
    }

    const result = await pool.query(
      `UPDATE users SET is_approved = TRUE WHERE id = $1
       RETURNING id, email, role, first_name, last_name, is_approved, subscription_status, created_at`,
      [id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'User not found' });
    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error('Admin approve user error:', err);
    res.status(500).json({ error: 'Failed to approve user' });
  }
});

// PUT /api/admin/users/:id/reject
router.put('/users/:id/reject', authenticate, requireAdminOrModerator, async (req, res) => {
  try {
    const { id } = req.params;

    // Moderators cannot modify administrator accounts
    const targetCheck = await pool.query('SELECT role FROM users WHERE id = $1', [id]);
    if (targetCheck.rows[0]?.role === 'admin' && req.user.role === 'moderator') {
      return res.status(403).json({ error: 'Moderators cannot modify administrator accounts' });
    }

    const result = await pool.query(
      `UPDATE users SET is_approved = FALSE WHERE id = $1
       RETURNING id, email, role, first_name, last_name, is_approved, subscription_status, created_at`,
      [id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'User not found' });
    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error('Admin reject user error:', err);
    res.status(500).json({ error: 'Failed to reject user' });
  }
});

/* -------------------- BLOCK / UNBLOCK USER -------------------- */
// PUT /api/admin/users/:id/block
router.put('/users/:id/block', authenticate, requireAdminOrModerator, async (req, res) => {
  try {
    const { id } = req.params;

    // Moderators cannot modify administrator accounts
    const targetCheck = await pool.query('SELECT role FROM users WHERE id = $1', [id]);
    if (targetCheck.rows[0]?.role === 'admin' && req.user.role === 'moderator') {
      return res.status(403).json({ error: 'Moderators cannot modify administrator accounts' });
    }

    const result = await pool.query(
      `UPDATE users SET is_blocked = TRUE WHERE id = $1
       RETURNING id, email, role, first_name, last_name, is_approved, subscription_status, is_blocked, created_at`,
      [id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'User not found' });
    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error('Admin block user error:', err);
    res.status(500).json({ error: 'Failed to block user' });
  }
});

// PUT /api/admin/users/:id/unblock
router.put('/users/:id/unblock', authenticate, requireAdminOrModerator, async (req, res) => {
  try {
    const { id } = req.params;

    // Moderators cannot modify administrator accounts
    const targetCheck = await pool.query('SELECT role FROM users WHERE id = $1', [id]);
    if (targetCheck.rows[0]?.role === 'admin' && req.user.role === 'moderator') {
      return res.status(403).json({ error: 'Moderators cannot modify administrator accounts' });
    }

    const result = await pool.query(
      `UPDATE users SET is_blocked = FALSE WHERE id = $1
       RETURNING id, email, role, first_name, last_name, is_approved, subscription_status, is_blocked, created_at`,
      [id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'User not found' });
    res.json({ user: result.rows[0] });
  } catch (err) {
    console.error('Admin unblock user error:', err);
    res.status(500).json({ error: 'Failed to unblock user' });
  }
});

/* -------------------- DELETE USER -------------------- */
// DELETE /api/admin/users/:id
router.delete('/users/:id', authenticate, requireAdmin, async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;

    await client.query('BEGIN');

    // 0. Pre-check: Clear self-referencing foreign keys (e.g. referrals)
    try {
      await client.query('UPDATE users SET referred_by = NULL WHERE referred_by = $1', [id]);
    } catch (e) {
      console.log('Note: referred_by cleanup skipped or failed (column might not exist)');
    }

    // 1. Clean up references that might block Company/Trainer/Organisme deletion
    await client.query('DELETE FROM tenders WHERE company_id IN (SELECT id FROM companies WHERE user_id = $1)', [id]);
    await client.query('DELETE FROM opportunities WHERE user_id = $1', [id]);
    await client.query('DELETE FROM opportunity_unlocks WHERE user_id = $1', [id]);
    await client.query('DELETE FROM consultation_requests WHERE user_id = $1 OR trainer_id IN (SELECT id FROM trainers WHERE user_id = $1)', [id]);
    await client.query('DELETE FROM collaboration_requests WHERE company_id IN (SELECT id FROM companies WHERE user_id = $1) OR trainer_id IN (SELECT id FROM trainers WHERE user_id = $1)', [id]);
    await client.query('DELETE FROM training_collaborations WHERE trainer_id IN (SELECT id FROM trainers WHERE user_id = $1) OR organisme_id IN (SELECT id FROM organismes WHERE user_id = $1)', [id]);

    // 2. Clean up Trainer specific data
    await client.query('DELETE FROM trainer_availabilities WHERE trainer_id IN (SELECT id FROM trainers WHERE user_id = $1)', [id]);
    await client.query('DELETE FROM trainer_documents WHERE trainer_id IN (SELECT id FROM trainers WHERE user_id = $1)', [id]);
    await client.query('DELETE FROM domain_suggestions WHERE trainer_id IN (SELECT id FROM trainers WHERE user_id = $1)', [id]);
    await client.query('DELETE FROM cv_downloads WHERE trainer_id IN (SELECT id FROM trainers WHERE user_id = $1) OR company_id IN (SELECT id FROM companies WHERE user_id = $1)', [id]);
    await client.query('DELETE FROM trainer_privacy_settings WHERE trainer_id = $1', [id]);

    // 3. Clean up Company specific data
    await client.query('DELETE FROM company_orders WHERE user_id = $1', [id]);
    await client.query('DELETE FROM company_trainer_views WHERE company_id IN (SELECT id FROM companies WHERE user_id = $1) OR trainer_id IN (SELECT id FROM trainers WHERE user_id = $1)', [id]);
    try {
      await client.query('DELETE FROM credit_transactions WHERE company_id IN (SELECT id FROM companies WHERE user_id = $1)', [id]);
    } catch (e) {
      console.log('Note: credit_transactions cleanup skipped');
    }

    // 4. Clean up detailed user data
    await client.query('DELETE FROM invitations WHERE sender_id = $1 OR receiver_id = $1', [id]);
    await client.query('DELETE FROM notifications WHERE user_id = $1', [id]);
    await client.query('DELETE FROM favorites WHERE user_id = $1 OR favorited_user_id = $1', [id]);
    await client.query('DELETE FROM formation_orders WHERE user_id = $1', [id]);
    await client.query('DELETE FROM quotation_requests WHERE user_id = $1', [id]);
    await client.query('DELETE FROM email_verifications WHERE email = (SELECT email FROM users WHERE id = $1)', [id]);

    // 5. Clean up Chat (Conversations and Messages)
    // Delete messages sent by user or referencing conversations that will be deleted
    await client.query('DELETE FROM messages WHERE sender_id = $1', [id]);
    // Delete conversations where user (as trainer or company) is a participant
    await client.query(`
      DELETE FROM conversations 
      WHERE company_id IN (SELECT id FROM companies WHERE user_id = $1) 
      OR trainer_id IN (SELECT id FROM trainers WHERE user_id = $1)
    `, [id]);

    // 6. Clean up Reviews
    await client.query(`
      DELETE FROM reviews 
      WHERE user_id = $1 
      OR trainer_id = $1 
      OR company_id IN (SELECT id FROM companies WHERE user_id = $1)
      OR reviewer_id = $1 OR reviewee_id = $1
    `, [id]);

    // 7. Clean up previously identified tables
    await client.query('DELETE FROM training_reviews WHERE reviewer_id = $1', [id]);
    await client.query('DELETE FROM student_enrollments WHERE user_id = $1', [id]);
    await client.query('DELETE FROM certificates WHERE user_id = $1 OR trainer_id = $1', [id]);
    await client.query('DELETE FROM profile_views WHERE viewer_id = $1 OR viewed_id = $1', [id]);

    // 8. Finally delete from main role tables
    await client.query('DELETE FROM trainers WHERE user_id = $1', [id]);
    await client.query('DELETE FROM companies WHERE user_id = $1', [id]);
    await client.query('DELETE FROM students WHERE user_id = $1', [id]);
    await client.query('DELETE FROM organismes WHERE user_id = $1', [id]);

    const result = await client.query('DELETE FROM users WHERE id = $1 RETURNING id', [id]);

    await client.query('COMMIT');

    if (!result.rows.length) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json({ message: 'User deleted' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Admin delete user error:', err);
    // Return the specific SQL error message to the client for debugging
    res.status(500).json({ error: 'Failed to delete user', details: err.message, table: err.table, constraint: err.constraint });
  } finally {
    client.release();
  }
});

/* -------------------- PAYMENTS TRACKING -------------------- */
// GET /api/admin/payments - comprehensive payments/transactions tracking
router.get('/payments', authenticate, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, type = '', status = '', search = '' } = req.query;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const offset = (pageNum - 1) * limitNum;

    // Ensure table exists
    await ensurePaymentsTransactionsTable();

    let params = [];
    let paramIdx = 1;
    let where = 'WHERE 1=1';

    // Type filter: 'subscription' or 'training' or 'all'
    if (type && type !== 'all') {
      where += ` AND transaction_type = $${paramIdx}`;
      params.push(type);
      paramIdx++;
    }

    // Status filter
    if (status && status !== 'all') {
      where += ` AND status = $${paramIdx}`;
      params.push(status);
      paramIdx++;
    }

    // Search filter (by company name, email, or order reference)
    if (search && search.trim()) {
      where += ` AND (company_name ILIKE $${paramIdx} OR user_email ILIKE $${paramIdx} OR order_reference ILIKE $${paramIdx} OR payer_name ILIKE $${paramIdx})`;
      params.push(`%${search.trim()}%`);
      paramIdx++;
    }

    const query = `
      SELECT
        id,
        transaction_type,
        order_reference,
        payer_name,
        payer_email,
        company_name,
        user_email,
        pack_name,
        item_name,
        quantity,
        unit_price,
        amount,
        currency,
        status,
        payment_method,
        created_at,
        updated_at,
        COUNT(*) OVER() AS total_count
      FROM payments_transactions
      ${where}
      ORDER BY created_at DESC
      LIMIT $${paramIdx} OFFSET $${paramIdx + 1}
    `;
    params.push(limitNum, offset);

    const result = await pool.query(query, params);
    const totalCount = result.rows.length ? parseInt(result.rows[0].total_count, 10) : 0;

    // Calculate stats - separate query for cleaner stats
    const statsParams = [];
    let statsParamIdx = 1;
    let statsWhere = 'WHERE 1=1';

    if (type && type !== 'all') {
      statsWhere += ` AND transaction_type = $${statsParamIdx}`;
      statsParams.push(type);
      statsParamIdx++;
    }

    if (status && status !== 'all') {
      statsWhere += ` AND status = $${statsParamIdx}`;
      statsParams.push(status);
      statsParamIdx++;
    }

    if (search && search.trim()) {
      statsWhere += ` AND (company_name ILIKE $${statsParamIdx} OR user_email ILIKE $${statsParamIdx} OR order_reference ILIKE $${statsParamIdx} OR payer_name ILIKE $${statsParamIdx})`;
      statsParams.push(`%${search.trim()}%`);
      statsParamIdx++;
    }

    const statsQuery = `
      SELECT
        COUNT(*) AS total_transactions,
        SUM(CASE WHEN status IN ('paid', 'completed') THEN amount ELSE 0 END) AS total_revenue,
        SUM(CASE WHEN status IN ('paid', 'completed') THEN 1 ELSE 0 END) AS completed_transactions,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_transactions,
        SUM(CASE WHEN transaction_type = 'subscription' AND status IN ('paid', 'completed') THEN amount ELSE 0 END) AS subscription_revenue,
        SUM(CASE WHEN transaction_type = 'training' AND status IN ('paid', 'completed') THEN amount ELSE 0 END) AS training_revenue
      FROM payments_transactions
      ${statsWhere}
    `;

    const statsResult = await pool.query(statsQuery, statsParams);
    const stats = statsResult.rows[0] || {};

    res.json({
      transactions: result.rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.ceil(totalCount / limitNum)
      },
      stats: {
        totalTransactions: parseInt(stats.total_transactions) || 0,
        totalRevenue: parseFloat(stats.total_revenue) || 0,
        completedTransactions: parseInt(stats.completed_transactions) || 0,
        pendingTransactions: parseInt(stats.pending_transactions) || 0,
        creditsRevenue: parseFloat(stats.subscription_revenue) || 0,
        trainingRevenue: parseFloat(stats.training_revenue) || 0
      }
    });
  } catch (err) {
    console.error('Admin get payments error:', err);
    res.status(500).json({ error: 'Failed to fetch payments', details: err.message });
  }
});

// Helper function to ensure payments_transactions table exists
const ensurePaymentsTransactionsTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS payments_transactions (
        id SERIAL PRIMARY KEY,
        transaction_type VARCHAR(50) NOT NULL CHECK (transaction_type IN ('subscription', 'training')),
        order_reference VARCHAR(100),
        payer_name VARCHAR(255),
        payer_email VARCHAR(255),
        company_name VARCHAR(255),
        user_email VARCHAR(255),
        pack_name VARCHAR(255),
        item_name VARCHAR(255),
        quantity INTEGER DEFAULT 1,
        unit_price NUMERIC(10,2),
        amount NUMERIC(10,2) NOT NULL,
        currency VARCHAR(3) DEFAULT 'DT',
        status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'paid', 'failed', 'refunded')),
        payment_method VARCHAR(100),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
  } catch (err) {
    console.warn('ensurePaymentsTransactionsTable error:', err.message);
  }
};

// ✅ GET /api/admin/quotation-requests
// Returns all quotation requests with pagination and filters
router.get('/quotation-requests', authenticate, requireAdmin, async (req, res) => {
  try {
    const { search = '', status = '', page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT *,
             COUNT(*) OVER() AS total_count
      FROM quotation_requests
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 1;

    if (search && search.trim()) {
      query += ` AND (user_email ILIKE $${paramCount} 
                     OR user_first_name ILIKE $${paramCount} 
                     OR user_last_name ILIKE $${paramCount}
                     OR training_title ILIKE $${paramCount})`;
      params.push(`%${search.trim()}%`);
      paramCount++;
    }

    if (status) {
      query += ` AND status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
    const totalPages = Math.ceil(totalCount / limit);

    res.json({
      quotationRequests: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        totalCount,
        totalPages
      }
    });
  } catch (error) {
    console.error('Get quotation requests error:', error);
    res.status(500).json({ error: 'Failed to fetch quotation requests' });
  }
});

// ✅ GET /api/admin/quotation-requests/stats
// Returns statistics about quotation requests
router.get('/quotation-requests/stats', authenticate, requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*) as total_requests,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
        COUNT(CASE WHEN status = 'accepted' THEN 1 END) as accepted_count,
        COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_count,
        COALESCE(SUM(total), 0) as total_value,
        COUNT(DISTINCT user_email) as unique_users
      FROM quotation_requests
    `);

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get quotation requests stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// ✅ PUT /api/admin/quotation-requests/:id/status
// Update quotation request status
router.put('/quotation-requests/:id/status', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['pending', 'accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const result = await pool.query(
      `UPDATE quotation_requests SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Quotation request not found' });
    }

    res.json({ success: true, quotationRequest: result.rows[0] });
  } catch (error) {
    console.error('Update quotation request status error:', error);
    res.status(500).json({ error: 'Failed to update quotation request' });
  }
});



/* -------------------- TRAINER PERMISSIONS -------------------- */
// PUT /api/admin/trainers/:id/permissions
router.put('/trainers/:id/permissions', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params; // This is the trainer ID, not user ID
    const { can_create_trainings } = req.body;

    if (typeof can_create_trainings !== 'boolean') {
      return res.status(400).json({ error: 'Invalid permission value' });
    }

    const result = await pool.query(
      `UPDATE trainers SET can_create_trainings = $1 WHERE id = $2 RETURNING *`,
      [can_create_trainings, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer not found' });
    }

    res.json({ trainer: result.rows[0] });
  } catch (err) {
    console.error('Admin update trainer permissions error:', err);
    try {
      const fs = await import('fs');
      const path = await import('path');
      const logPath = path.join(process.cwd(), 'error_log.txt');
      const logContent = `
Timestamp: ${new Date().toISOString()}
Route: PUT /admin/trainers/:id/permissions
Error: ${err.message}
Stack: ${err.stack}
Params: ${JSON.stringify(req.params)}
Body: ${JSON.stringify(req.body)}
`;
      fs.writeFileSync(logPath, logContent, { flag: 'a' });
    } catch (e) {
      console.error('Failed to write error log:', e);
    }
    res.status(500).json({ error: 'Failed to update permissions', details: err.message });
  }
});

/* -------------------- ORDERS (Admin) -------------------- */
// GET /api/admin/orders - list offline orders
router.get('/orders', authenticate, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 500);
    const offset = (pageNum - 1) * limitNum;

    // Ensure table exists to avoid runtime errors
    await ensureCompanyOrdersTable();

    const result = await pool.query(
      `SELECT o.*,
              c.company_name, c.email_1 as company_email,
              u_company.email as user_email,
              u_trainer.first_name as trainer_first_name, u_trainer.last_name as trainer_last_name, u_trainer.email as trainer_email,
              u_direct.first_name as direct_first_name, u_direct.last_name as direct_last_name, u_direct.email as direct_email
       FROM company_orders o
       LEFT JOIN companies c ON o.company_id = c.id
       LEFT JOIN users u_company ON c.user_id = u_company.id
       LEFT JOIN trainers t ON o.trainer_id = t.id
       LEFT JOIN users u_trainer ON t.user_id = u_trainer.id
       LEFT JOIN users u_direct ON o.user_id = u_direct.id
       ORDER BY o.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limitNum, offset]
    );

    res.json({ orders: result.rows || [] });
  } catch (err) {
    console.error('Admin list orders error:', err);
    res.status(500).json({ error: 'Failed to list orders' });
  }
});

// PUT /api/admin/orders/:id/activate - mark order as paid and activate company
router.put('/orders/:id/activate', authenticate, requireAdmin, async (req, res) => {
  const client = await pool.connect();
  try {
    // Ensure table exists to avoid runtime errors
    await ensureCompanyOrdersTable();
    const { id } = req.params;
    await client.query('BEGIN');

    const orderRes = await client.query('SELECT * FROM company_orders WHERE id = $1 FOR UPDATE', [id]);
    if (orderRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Order not found' });
    }
    const order = orderRes.rows[0];

    // Update order status
    await client.query(`UPDATE company_orders SET status = $1 WHERE id = $2`, ['paid', id]);

    // Check if it's a credit order or subscription
    if (order.credit_amount && order.credit_amount > 0) {
      // CREDIT ACTIVATION - handle both company and trainer
      if (order.trainer_id) {
        // TRAINER CREDIT ACTIVATION
        await client.query(
          'UPDATE trainers SET credits = COALESCE(credits, 0) + $1 WHERE id = $2',
          [order.credit_amount, order.trainer_id]
        );

        // Get trainer info for email
        const trainerRes = await client.query(
          `SELECT t.id, u.email, u.first_name, u.last_name 
           FROM trainers t JOIN users u ON t.user_id = u.id 
           WHERE t.id = $1`,
          [order.trainer_id]
        );
        const trainer = trainerRes.rows[0];

        if (trainer) {
          const mailOptions = {
            to: trainer.email,
            subject: 'Crédits Activés - ' + order.pack_name,
            html: `
              <div style="font-family: Arial,sans-serif;max-width:600px;margin:0 auto;">
                <h2 style="color:#16A34A">Crédits Activés!</h2>
                <p>Bonjour ${trainer.first_name} ${trainer.last_name},</p>
                <p>Votre paiement a été confirmé et <b>${order.credit_amount} crédits</b> ont été ajoutés à votre compte.</p>
                <p>Vous pouvez maintenant publier vos compétences sur la plateforme.</p>
              </div>
            `
          };
          await sendMail(mailOptions);
        }
      } else if (order.company_id) {
        // COMPANY CREDIT ACTIVATION
        await client.query(
          'UPDATE companies SET credits = COALESCE(credits, 0) + $1 WHERE id = $2',
          [order.credit_amount, order.company_id]
        );

        await client.query(
          `INSERT INTO credit_transactions (company_id, amount, description)
               VALUES ($1, $2, $3)`,
          [order.company_id, order.credit_amount, `Achat ${order.pack_name} (Validé par Admin)`]
        );

        // Get company and user email
        const compRes = await client.query('SELECT company_name, email_1, user_id FROM companies WHERE id = $1', [order.company_id]);
        const company = compRes.rows[0];
        const userRes = await client.query('SELECT email FROM users WHERE id = $1', [company.user_id]);
        const userEmail = company.email_1 || (userRes.rows[0] && userRes.rows[0].email);

        const mailOptions = {
          to: userEmail,
          subject: 'Crédits Activés - ' + order.pack_name,
          html: `
            <div style="font-family: Arial,sans-serif;max-width:600px;margin:0 auto;">
              <h2 style="color:#16A34A">Crédits Activés!</h2>
              <p>Bonjour ${company.company_name || ''},</p>
              <p>Votre paiement a été confirmé et <b>${order.credit_amount} crédits</b> ont été ajoutés à votre compte.</p>
            </div>
          `
        };
        await sendMail(mailOptions);
      } else if (order.user_id) {
        // STUDENT (or other user) CREDIT ACTIVATION
        await client.query(
          'UPDATE users SET credits = COALESCE(credits, 0) + $1 WHERE id = $2',
          [order.credit_amount, order.user_id]
        );

        // Get user info for email
        const userRes = await client.query('SELECT email, first_name, last_name FROM users WHERE id = $1', [order.user_id]);
        const u = userRes.rows[0];

        if (u) {
          await sendMail({
            to: u.email,
            subject: 'Crédits Activés - ' + order.pack_name,
            html: `
              <div style="font-family: Arial,sans-serif;max-width:600px;margin:0 auto;">
                <h2 style="color:#16A34A">Crédits Activés!</h2>
                <p>Bonjour ${u.first_name || ''} ${u.last_name || ''},</p>
                <p>Votre paiement a été confirmé et <b>${order.credit_amount} crédits</b> ont été ajoutés à votre compte.</p>
                <p>Vous pouvez maintenant débloquer les opportunités (Stages/Emplois) sur la plateforme.</p>
              </div>
            `
          });
        }
      }
    } else if (order.plan_type) {
      // ── PLAN ACTIVATION ──
      // Determine the user_id to update
      let targetUserId = null;
      let targetEmail = '';
      let targetName = '';

      if (order.company_id) {
        const compRes = await client.query('SELECT user_id, company_name, email_1 FROM companies WHERE id = $1', [order.company_id]);
        if (compRes.rows.length > 0) {
          targetUserId = compRes.rows[0].user_id;
          targetName = compRes.rows[0].company_name;
          const userRes = await client.query('SELECT email FROM users WHERE id = $1', [targetUserId]);
          targetEmail = compRes.rows[0].email_1 || (userRes.rows[0] && userRes.rows[0].email);
        }
      } else if (order.trainer_id) {
        const trainerRes = await client.query(
          `SELECT t.user_id, u.email, u.first_name, u.last_name
           FROM trainers t JOIN users u ON t.user_id = u.id WHERE t.id = $1`,
          [order.trainer_id]
        );
        if (trainerRes.rows.length > 0) {
          targetUserId = trainerRes.rows[0].user_id;
          targetEmail = trainerRes.rows[0].email;
          targetName = `${trainerRes.rows[0].first_name} ${trainerRes.rows[0].last_name}`;
        }
      } else if (order.user_id) {
        targetUserId = order.user_id;
        const userRes = await client.query('SELECT email, first_name, last_name FROM users WHERE id = $1', [order.user_id]);
        if (userRes.rows.length > 0) {
          targetEmail = userRes.rows[0].email;
          targetName = `${userRes.rows[0].first_name || ''} ${userRes.rows[0].last_name || ''}`.trim();
        }
      }

      if (targetUserId) {
        // Set plan and expiry (30 days from now)
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30);

        await client.query(
          `UPDATE users SET subscription_plan = $1, plan_expires_at = $2, daily_views_used = 0 WHERE id = $3`,
          [order.plan_type, expiresAt, targetUserId]
        );

        const planLabel = order.plan_type === 'premium' ? 'Premium' : 'Basic';
        console.log(`[PLAN-ACTIVATION] User ${targetUserId} activated ${planLabel} plan until ${expiresAt.toISOString()}`);

        // Send activation email
        if (targetEmail) {
          await sendMail({
            to: targetEmail,
            subject: `Abonnement ${planLabel} Activé - AL-IDHAFA`,
            html: `
              <div style="font-family: Arial,sans-serif;max-width:600px;margin:0 auto;">
                <h2 style="color:#16A34A">Abonnement ${planLabel} Activé!</h2>
                <p>Bonjour ${targetName},</p>
                <p>Votre abonnement <b>${planLabel}</b> a été activé avec succès.</p>
                <div style="background:#f0fdf4;padding:16px;border-radius:8px;margin:16px 0;border:1px solid #bbf7d0">
                  <p style="margin:4px 0"><b>Plan:</b> ${planLabel}</p>
                  <p style="margin:4px 0"><b>Valable jusqu'au:</b> ${expiresAt.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  <p style="margin:4px 0"><b>Accès:</b> ${order.plan_type === 'premium' ? 'Illimité' : '20 consultations/jour'}</p>
                </div>
                <p>Profitez de votre accès dès maintenant!</p>
                <hr/>
                <p style="font-size:12px;color:#888;">AL-IDHAFA - Plateforme de Formation</p>
              </div>
            `
          });
        }
      }
    } else {
      console.warn('Order activation: No credit amount or plan_type found.');
    }

    // REMOVED: Counter updates for subscription
    // if (order.company_id) { ... }

    // UPDATE TRANSACTION STATUS in payments_transactions
    try {
      await client.query(
        `UPDATE payments_transactions SET status = 'completed', updated_at = CURRENT_TIMESTAMP WHERE order_reference = $1`,
        [order.order_reference]
      );
    } catch (err) {
      console.warn('Failed to update transaction status:', err.message);
    }

    await client.query('COMMIT');
    res.json({ success: true });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Admin activate order error:', err);
    res.status(500).json({ error: 'Failed to activate order' });
  } finally {
    client.release();
  }
});

/* -------------------- MESSAGES MONITORING -------------------- */
// GET /api/admin/messages
router.get('/messages', authenticate, requireAdminOrModerator, async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '' } = req.query;
    const offset = (page - 1) * limit;

    let where = 'WHERE 1=1';
    const params = [];
    let paramIdx = 1;

    if (search) {
      where += ` AND (
        m.content ILIKE $${paramIdx} OR
        u_sender.first_name ILIKE $${paramIdx} OR
        u_sender.last_name ILIKE $${paramIdx} OR
        comp.company_name ILIKE $${paramIdx} OR
        u_trainer.first_name ILIKE $${paramIdx} OR
        u_trainer.last_name ILIKE $${paramIdx}
      )`;
      params.push(`%${search}%`);
      paramIdx++;
    }

    const query = `
      SELECT 
        m.id,
        m.content,
        m.created_at,
        m.conversation_id,
        m.sender_id,
        CASE 
          WHEN m.sender_id = u_trainer.id THEN u_trainer.first_name || ' ' || u_trainer.last_name 
          WHEN m.sender_id = u_comp.id THEN comp.company_name 
          ELSE 'Unknown'
        END as sender_name,
        CASE 
          WHEN m.sender_id = u_trainer.id THEN comp.company_name
          WHEN m.sender_id = u_comp.id THEN u_trainer.first_name || ' ' || u_trainer.last_name 
          ELSE 'Unknown'
        END as receiver_name,
        comp.company_name as conversation_company,
        u_trainer.first_name || ' ' || u_trainer.last_name as conversation_trainer,
        COUNT(*) OVER() as total_count
      FROM messages m
      JOIN conversations c ON m.conversation_id = c.id
      JOIN companies comp ON c.company_id = comp.id
      JOIN users u_comp ON comp.user_id = u_comp.id
      JOIN trainers t ON c.trainer_id = t.id
      JOIN users u_trainer ON t.user_id = u_trainer.id
      JOIN users u_sender ON m.sender_id = u_sender.id
      ${where}
      ORDER BY m.created_at DESC
      LIMIT $${paramIdx} OFFSET $${paramIdx + 1}
    `;

    params.push(limit, offset);

    const result = await pool.query(query, params);
    const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;

    res.json({
      messages: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    });

  } catch (err) {
    console.error('Admin messages fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

/* -------------------- FORMATION ORDERS (Admin) -------------------- */
// Ensure formation_orders table exists
const ensureFormationOrdersTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS formation_orders (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        training_id INTEGER REFERENCES trainings(id) ON DELETE SET NULL,
        order_reference VARCHAR(32) UNIQUE NOT NULL,
        training_title VARCHAR(255),
        quantity INTEGER DEFAULT 1,
        unit_price NUMERIC(10,2),
        total_amount NUMERIC(10,2) NOT NULL,
        payment_method VARCHAR(20) CHECK (payment_method IN ('card', 'transfer')),
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled')),
        billing_address TEXT,
        billing_city VARCHAR(100),
        billing_zip VARCHAR(20),
        mode VARCHAR(20),
        duration_days INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        activated_at TIMESTAMP,
        activated_by INTEGER REFERENCES users(id)
      )
    `);
  } catch (err) {
    console.warn('ensureFormationOrdersTable error:', err.message);
  }
};

// GET /api/admin/formation-orders - List all formation orders
router.get('/formation-orders', authenticate, requireAdmin, async (req, res) => {
  try {
    await ensureFormationOrdersTable();
    const { page = 1, limit = 20, status = '', search = '' } = req.query;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const offset = (pageNum - 1) * limitNum;

    let query = `
      SELECT 
        fo.*,
        u.email as user_email,
        u.first_name as user_first_name,
        u.last_name as user_last_name,
        u.phone as user_phone,
        t.image_url as training_image,
        COUNT(*) OVER() as total_count
      FROM formation_orders fo
      LEFT JOIN users u ON fo.user_id = u.id
      LEFT JOIN trainings t ON fo.training_id = t.id
      WHERE 1=1
    `;
    const params = [];
    let paramIdx = 1;

    if (status && status !== 'all') {
      query += ` AND fo.status = $${paramIdx}`;
      params.push(status);
      paramIdx++;
    }

    if (search && search.trim()) {
      query += ` AND (
        fo.order_reference ILIKE $${paramIdx} OR
        fo.training_title ILIKE $${paramIdx} OR
        u.email ILIKE $${paramIdx} OR
        u.first_name ILIKE $${paramIdx} OR
        u.last_name ILIKE $${paramIdx}
      )`;
      params.push(`%${search.trim()}%`);
      paramIdx++;
    }

    query += ` ORDER BY fo.created_at DESC LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`;
    params.push(limitNum, offset);

    const result = await pool.query(query, params);
    const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;

    res.json({
      orders: result.rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.ceil(totalCount / limitNum)
      }
    });
  } catch (err) {
    console.error('Admin formation orders list error:', err);
    res.status(500).json({ error: 'Failed to fetch formation orders' });
  }
});

// GET /api/admin/formation-orders/stats - Get statistics
router.get('/formation-orders/stats', authenticate, requireAdmin, async (req, res) => {
  try {
    await ensureFormationOrdersTable();
    const result = await pool.query(`
      SELECT
        COUNT(*) as total_orders,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
        COUNT(CASE WHEN status = 'paid' THEN 1 END) as paid_count,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_count,
        COALESCE(SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END), 0) as total_revenue,
        COUNT(CASE WHEN payment_method = 'card' THEN 1 END) as card_payments,
        COUNT(CASE WHEN payment_method = 'transfer' THEN 1 END) as transfer_payments
      FROM formation_orders
    `);

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Admin formation orders stats error:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// PUT /api/admin/formation-orders/:id/activate - Activate a formation order
router.put('/formation-orders/:id/activate', authenticate, requireAdmin, async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    await client.query('BEGIN');

    // Get order details
    const orderRes = await client.query(
      `SELECT fo.*, u.email, u.first_name, u.last_name
       FROM formation_orders fo
       JOIN users u ON fo.user_id = u.id
       WHERE fo.id = $1 FOR UPDATE`,
      [id]
    );

    if (orderRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Order not found' });
    }

    const order = orderRes.rows[0];

    if (order.status === 'paid') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Order already activated' });
    }

    if (order.status === 'cancelled') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Cannot activate cancelled order' });
    }

    // Update order status
    await client.query(
      `UPDATE formation_orders 
       SET status = 'paid', activated_at = NOW(), activated_by = $1 
       WHERE id = $2`,
      [req.user.id, id]
    );

    await client.query('COMMIT');

    // Send activation confirmation email
    try {
      await sendMail({
        to: order.email,
        subject: 'Formation Activée - AL-IDHAFA',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #16A34A 0%, #15803D 100%); padding: 20px; text-align: center; color: white; border-radius: 8px 8px 0 0;">
              <h1 style="margin: 0;">AL-IDHAFA</h1>
              <p style="margin: 5px 0 0 0;">Formation Activée !</p>
            </div>
            <div style="background: #f5f5f5; padding: 30px; border-radius: 0 0 8px 8px;">
              <p style="color: #333; font-size: 16px;">Bonjour ${order.first_name} ${order.last_name},</p>
              <p style="color: #666; font-size: 14px;">
                Excellente nouvelle ! Votre paiement a été confirmé et votre formation est maintenant active.
              </p>
              <div style="background: white; border: 2px solid #16A34A; padding: 20px; margin: 20px 0; border-radius: 8px;">
                <h3 style="color: #16A34A; margin: 0 0 15px 0;">✓ Formation activée</h3>
                <p style="color: #333; margin: 5px 0;"><strong>${order.training_title}</strong></p>
                <p style="color: #666; margin: 5px 0;">Référence: ${order.order_reference}</p>
                <p style="color: #333; margin: 10px 0 0 0; font-weight: bold;">
                  Montant: ${parseFloat(order.total_amount).toFixed(2)} DT
                </p>
              </div>
              <p style="color: #666; font-size: 14px;">
                Vous pouvez accéder à votre formation depuis la section "Mes Formations" de votre profil.
              </p>
              <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
              <p style="color: #999; font-size: 11px; text-align: center;">
                © 2025 AL-IDHAFA. Tous droits réservés.
              </p>
            </div>
          </div>
        `
      });
    } catch (emailErr) {
      console.error('Failed to send activation email:', emailErr);
      // Don't fail the request if email fails
    }

    res.json({ success: true, message: 'Formation order activated' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Admin activate formation order error:', err);
    res.status(500).json({ error: 'Failed to activate order' });
  } finally {
    client.release();
  }
});

// PUT /api/admin/formation-orders/:id/cancel - Cancel a formation order
router.put('/formation-orders/:id/cancel', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE formation_orders SET status = 'cancelled' WHERE id = $1 AND status = 'pending' RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found or cannot be cancelled' });
    }

    res.json({ success: true, message: 'Order cancelled' });
  } catch (err) {
    console.error('Admin cancel formation order error:', err);
    res.status(500).json({ error: 'Failed to cancel order' });
  }
});

/* -------------------- CATEGORIES (Admin) -------------------- */

// ✅ POST /api/admin/categories/training
router.post('/categories/training', authenticate, requireAdmin, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Nom requis' });
    const slug = name.toLowerCase().trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');

    const result = await pool.query(
      'INSERT INTO training_categories (name, slug) VALUES ($1, $2) ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING *',
      [name, slug]
    );
    res.json({ category: result.rows[0] });
  } catch (error) {
    console.error('Create training category error:', error);
    res.status(500).json({ error: 'Échec de la création' });
  }
});

// ✅ PUT /api/admin/categories/training/:id
router.put('/categories/training/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Nom requis' });
    const slug = name.toLowerCase().trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');

    const result = await pool.query(
      'UPDATE training_categories SET name = $1, slug = $2 WHERE id = $3 RETURNING *',
      [name, slug, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Catégorie non trouvée' });
    res.json({ category: result.rows[0] });
  } catch (error) {
    console.error('Update training category error:', error);
    res.status(500).json({ error: 'Échec de la mise à jour' });
  }
});

// ✅ DELETE /api/admin/categories/training/:id
router.delete('/categories/training/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM training_categories WHERE id = $1', [id]);
    res.json({ success: true, message: 'Catégorie supprimée' });
  } catch (error) {
    console.error('Delete training category error:', error);
    res.status(500).json({ error: 'Échec de la suppression' });
  }
});

// ✅ POST /api/admin/categories/tender
router.post('/categories/tender', authenticate, requireAdmin, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Nom requis' });
    const slug = name.toLowerCase().trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');

    const result = await pool.query(
      'INSERT INTO tender_categories (name, slug) VALUES ($1, $2) ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING *',
      [name, slug]
    );
    res.json({ category: result.rows[0] });
  } catch (error) {
    console.error('Create tender category error:', error);
    res.status(500).json({ error: 'Échec de la création' });
  }
});

// ✅ PUT /api/admin/categories/tender/:id
router.put('/categories/tender/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Nom requis' });
    const slug = name.toLowerCase().trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');

    const result = await pool.query(
      'UPDATE tender_categories SET name = $1, slug = $2 WHERE id = $3 RETURNING *',
      [name, slug, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Catégorie non trouvée' });
    res.json({ category: result.rows[0] });
  } catch (error) {
    console.error('Update tender category error:', error);
    res.status(500).json({ error: 'Échec de la mise à jour' });
  }
});

// ✅ DELETE /api/admin/categories/tender/:id
router.delete('/categories/tender/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM tender_categories WHERE id = $1', [id]);
    res.json({ success: true, message: 'Catégorie supprimée' });
  } catch (error) {
    console.error('Delete tender category error:', error);
    res.status(500).json({ error: 'Échec de la suppression' });
  }
});

/* -------------------- EMAIL & NOTIFICATION TRACKING -------------------- */
// GET /api/admin/email-logs — paginated email reminder logs
router.get('/email-logs', authenticate, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 30, type = '', search = '' } = req.query;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 30, 1), 100);
    const offset = (pageNum - 1) * limitNum;

    let params = [];
    let paramIdx = 1;
    let where = 'WHERE 1=1';

    if (type) {
      where += ` AND erl.reminder_type = $${paramIdx}`;
      params.push(type);
      paramIdx++;
    }

    if (search && search.trim()) {
      where += ` AND (u.email ILIKE $${paramIdx} OR u.first_name ILIKE $${paramIdx} OR u.last_name ILIKE $${paramIdx})`;
      params.push(`%${search.trim()}%`);
      paramIdx++;
    }

    const query = `
      SELECT
        erl.id, erl.user_id, erl.reminder_type, erl.sent_at,
        u.email, u.first_name, u.last_name, u.role,
        COUNT(*) OVER() AS total_count
      FROM email_reminders_log erl
      JOIN users u ON erl.user_id = u.id
      ${where}
      ORDER BY erl.sent_at DESC
      LIMIT $${paramIdx} OFFSET $${paramIdx + 1}
    `;
    params.push(limitNum, offset);

    const result = await pool.query(query, params);
    const totalCount = result.rows.length ? parseInt(result.rows[0].total_count, 10) : 0;

    // Stats
    const statsResult = await pool.query(`
      SELECT
        COUNT(*) AS total_emails,
        COUNT(*) FILTER (WHERE reminder_type = 'profile_incomplete') AS profile_emails,
        COUNT(*) FILTER (WHERE reminder_type = 'new_missions') AS mission_emails,
        COUNT(*) FILTER (WHERE reminder_type = 'new_formations') AS formation_emails,
        COUNT(*) FILTER (WHERE reminder_type = 'new_trainers') AS trainer_emails,
        COUNT(*) FILTER (WHERE sent_at > NOW() - INTERVAL '24 hours') AS last_24h,
        COUNT(*) FILTER (WHERE sent_at > NOW() - INTERVAL '7 days') AS last_7d
      FROM email_reminders_log
    `);

    res.json({
      logs: result.rows,
      stats: statsResult.rows[0] || {},
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.ceil(totalCount / limitNum)
      }
    });
  } catch (error) {
    console.error('Admin email logs fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch email logs' });
  }
});

// GET /api/admin/notification-logs — paginated notification tracking
router.get('/notification-logs', authenticate, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 30, type = '', search = '', read = '' } = req.query;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 30, 1), 100);
    const offset = (pageNum - 1) * limitNum;

    let params = [];
    let paramIdx = 1;
    let where = 'WHERE 1=1';

    if (type) {
      where += ` AND n.type = $${paramIdx}`;
      params.push(type);
      paramIdx++;
    }

    if (read === 'true') {
      where += ` AND n.read = TRUE`;
    } else if (read === 'false') {
      where += ` AND n.read = FALSE`;
    }

    if (search && search.trim()) {
      where += ` AND (u.email ILIKE $${paramIdx} OR u.first_name ILIKE $${paramIdx} OR u.last_name ILIKE $${paramIdx} OR n.title ILIKE $${paramIdx})`;
      params.push(`%${search.trim()}%`);
      paramIdx++;
    }

    const query = `
      SELECT
        n.id, n.user_id, n.type, n.title, n.message, n.read, n.created_at,
        u.email, u.first_name, u.last_name, u.role,
        COUNT(*) OVER() AS total_count
      FROM notifications n
      JOIN users u ON n.user_id = u.id
      ${where}
      ORDER BY n.created_at DESC
      LIMIT $${paramIdx} OFFSET $${paramIdx + 1}
    `;
    params.push(limitNum, offset);

    const result = await pool.query(query, params);
    const totalCount = result.rows.length ? parseInt(result.rows[0].total_count, 10) : 0;

    // Stats
    const statsResult = await pool.query(`
      SELECT
        COUNT(*) AS total_notifications,
        COUNT(*) FILTER (WHERE read = TRUE) AS read_count,
        COUNT(*) FILTER (WHERE read = FALSE) AS unread_count,
        COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '24 hours') AS last_24h,
        COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '7 days') AS last_7d,
        COUNT(*) FILTER (WHERE type = 'profile_incomplete') AS profile_notifs,
        COUNT(*) FILTER (WHERE type = 'new_missions') AS mission_notifs,
        COUNT(*) FILTER (WHERE type = 'new_formations') AS formation_notifs,
        COUNT(*) FILTER (WHERE type = 'new_trainers') AS trainer_notifs
      FROM notifications
    `);

    res.json({
      logs: result.rows,
      stats: statsResult.rows[0] || {},
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.ceil(totalCount / limitNum)
      }
    });
  } catch (error) {
    console.error('Admin notification logs fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch notification logs' });
  }
});

// GET /api/admin/email-schedule — preview of upcoming scheduled sends
router.get('/email-schedule', authenticate, requireAdmin, async (req, res) => {
  try {
    // ---- 1. Profile Incomplete: users whose cooldown (5 days) has passed ----
    const profileTrainers = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.role,
             (SELECT MAX(sent_at) FROM email_reminders_log WHERE user_id = u.id AND reminder_type = 'profile_incomplete') AS last_sent
      FROM users u
      JOIN trainers t ON t.user_id = u.id
      WHERE u.role = 'trainer'
        AND (t.bio IS NULL OR t.photo_url IS NULL OR t.city IS NULL
             OR t.specialties IS NULL OR array_length(t.specialties, 1) IS NULL
             OR t.years_experience IS NULL OR t.hourly_rate IS NULL)
        AND u.id NOT IN (
          SELECT user_id FROM email_reminders_log
          WHERE reminder_type = 'profile_incomplete' AND sent_at > NOW() - INTERVAL '5 days'
        )
      ORDER BY u.created_at DESC LIMIT 50
    `);

    const profileCompanies = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.role,
             (SELECT MAX(sent_at) FROM email_reminders_log WHERE user_id = u.id AND reminder_type = 'profile_incomplete') AS last_sent
      FROM users u
      JOIN companies c ON c.user_id = u.id
      WHERE u.role = 'company'
        AND (c.company_name IS NULL OR c.domain IS NULL OR c.email_1 IS NULL
             OR c.phone_1 IS NULL OR c.address_1 IS NULL OR c.fiscal_id IS NULL)
        AND u.id NOT IN (
          SELECT user_id FROM email_reminders_log
          WHERE reminder_type = 'profile_incomplete' AND sent_at > NOW() - INTERVAL '5 days'
        )
      ORDER BY u.created_at DESC LIMIT 50
    `);

    const profileStudents = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.role,
             (SELECT MAX(sent_at) FROM email_reminders_log WHERE user_id = u.id AND reminder_type = 'profile_incomplete') AS last_sent
      FROM users u
      WHERE u.role = 'student'
        AND (u.first_name IS NULL OR u.last_name IS NULL OR u.phone IS NULL)
        AND u.id NOT IN (
          SELECT user_id FROM email_reminders_log
          WHERE reminder_type = 'profile_incomplete' AND sent_at > NOW() - INTERVAL '5 days'
        )
      ORDER BY u.created_at DESC LIMIT 50
    `);

    const profileRecipients = [
      ...profileTrainers.rows,
      ...profileCompanies.rows,
      ...profileStudents.rows
    ];

    // ---- 2. Mission Alerts: trainers whose cooldown (10 days) has passed ----
    const missionCount = await pool.query(`
      SELECT COUNT(*) FROM missions
      WHERE status = 'active' AND (source = 'company' OR source IS NULL)
        AND created_at > NOW() - INTERVAL '15 days'
    `);

    const missionRecipients = parseInt(missionCount.rows[0].count) > 0
      ? (await pool.query(`
          SELECT u.id, u.email, u.first_name, u.last_name, u.role,
                 (SELECT MAX(sent_at) FROM email_reminders_log WHERE user_id = u.id AND reminder_type = 'new_missions') AS last_sent
          FROM users u
          JOIN trainers t ON t.user_id = u.id
          WHERE u.role = 'trainer'
            AND u.id NOT IN (
              SELECT user_id FROM email_reminders_log
              WHERE reminder_type = 'new_missions' AND sent_at > NOW() - INTERVAL '10 days'
            )
          ORDER BY u.created_at DESC LIMIT 50
        `)).rows
      : [];

    // ---- 3. Formation Reminders: students whose cooldown (12 days) has passed ----
    const formationCount = await pool.query("SELECT COUNT(*) FROM trainings WHERE status != 'archived'");

    const formationRecipients = parseInt(formationCount.rows[0].count) > 0
      ? (await pool.query(`
          SELECT u.id, u.email, u.first_name, u.last_name, u.role,
                 (SELECT MAX(sent_at) FROM email_reminders_log WHERE user_id = u.id AND reminder_type = 'new_formations') AS last_sent
          FROM users u
          WHERE u.role = 'student'
            AND u.id NOT IN (
              SELECT user_id FROM email_reminders_log
              WHERE reminder_type = 'new_formations' AND sent_at > NOW() - INTERVAL '12 days'
            )
          ORDER BY u.created_at DESC LIMIT 50
        `)).rows
      : [];

    // ---- 4. New Trainers: companies whose cooldown (10 days) has passed ----
    const newTrainerCount = await pool.query(`
      SELECT COUNT(*) FROM trainers t
      JOIN users u ON t.user_id = u.id
      WHERE u.role = 'trainer' AND t.created_at > NOW() - INTERVAL '15 days'
    `);

    const trainerRecipients = parseInt(newTrainerCount.rows[0].count) > 0
      ? (await pool.query(`
          SELECT u.id, u.email, u.first_name, u.last_name, u.role, c.company_name,
                 (SELECT MAX(sent_at) FROM email_reminders_log WHERE user_id = u.id AND reminder_type = 'new_trainers') AS last_sent
          FROM users u
          JOIN companies c ON c.user_id = u.id
          WHERE u.role = 'company'
            AND u.id NOT IN (
              SELECT user_id FROM email_reminders_log
              WHERE reminder_type = 'new_trainers' AND sent_at > NOW() - INTERVAL '10 days'
            )
          ORDER BY u.created_at DESC LIMIT 50
        `)).rows
      : [];

    // Build schedule with Africa/Tunis timezone (UTC+1)
    const now = new Date();
    const todayDate = now.toISOString().split('T')[0];

    // Calculate next run times (if today's time hasn't passed yet, it's today; otherwise tomorrow)
    const getNextRun = (hour, minute = 0) => {
      const run = new Date(todayDate + 'T' + String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0') + ':00+01:00');
      if (run <= now) run.setDate(run.getDate() + 1);
      return run.toISOString();
    };

    res.json({
      schedule: [
        {
          type: 'profile_incomplete',
          label: '⚠️ Profil incomplet',
          schedule_time: '09:00',
          cooldown_days: 5,
          next_run: getNextRun(9),
          recipients_count: profileRecipients.length,
          recipients: profileRecipients.slice(0, 30)
        },
        {
          type: 'new_missions',
          label: '🚀 Alertes Missions (Formateurs)',
          schedule_time: '10:00',
          cooldown_days: 10,
          next_run: getNextRun(10),
          recipients_count: missionRecipients.length,
          recipients: missionRecipients.slice(0, 30),
          data_available: parseInt(missionCount.rows[0].count) > 0
        },
        {
          type: 'new_formations',
          label: '📚 Rappel Formations (Étudiants)',
          schedule_time: '10:30',
          cooldown_days: 12,
          next_run: getNextRun(10, 30),
          recipients_count: formationRecipients.length,
          recipients: formationRecipients.slice(0, 30),
          data_available: parseInt(formationCount.rows[0].count) > 0
        },
        {
          type: 'new_trainers',
          label: '👥 Nouveaux Formateurs (Entreprises)',
          schedule_time: '11:00',
          cooldown_days: 10,
          next_run: getNextRun(11),
          recipients_count: trainerRecipients.length,
          recipients: trainerRecipients.slice(0, 30),
          data_available: parseInt(newTrainerCount.rows[0].count) > 0
        }
      ]
    });
  } catch (error) {
    console.error('Admin email schedule error:', error);
    res.status(500).json({ error: 'Failed to fetch email schedule' });
  }
});

export default router;

