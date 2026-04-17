/*import express from 'express';
import pool from '../config/database.js';
import { authenticate, checkSubscription } from '../middleware/auth.js';

const router = express.Router();

// Get all trainings with filters
router.get('/', async (req, res) => {
  try {
    const { category, level, type, search, page = 1, limit = 12 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT t.id, t.title, t.slug, t.description, t.objectives, t.pedagogical_objectives,
             t.content, t.methods, t.methodology, t.category_id, t.level, t.type,
             t.duration_days, t.duration_hours, t.price, t.price_per_day, t.status, t.scheduled_date, 
             t.pdf_url, t.image_url, t.views, t.created_at, t.updated_at,
             tc.name as category_name, tc.slug as category_slug,
             COUNT(*) OVER() as total_count,
             COALESCE(
               (SELECT array_agg(tt.trainer_id)
                FROM training_trainers tt
                WHERE tt.training_id = t.id),
               '{}'
             ) as trainer_ids
      FROM trainings t
      LEFT JOIN training_categories tc ON t.category_id = tc.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 1;

    if (category) {
      query += ` AND tc.slug = $${paramCount}`;
      params.push(category);
      paramCount++;
    }

    if (level) {
      query += ` AND t.level = $${paramCount}`;
      params.push(level);
      paramCount++;
    }

    if (type) {
      query += ` AND t.type = $${paramCount}`;
      params.push(type);
      paramCount++;
    }

    if (search) {
      query += ` AND (t.title ILIKE $${paramCount} OR t.description ILIKE $${paramCount})`;
      params.push(`%${search}%`);
      paramCount++;
    }

    query += ` ORDER BY t.created_at DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
    const totalPages = Math.ceil(totalCount / limit);

    res.json({
      trainings: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        totalCount,
        totalPages
      }
    });
  } catch (error) {
    console.error('Get trainings error:', error);
    res.status(500).json({ error: 'Failed to fetch trainings' });
  }
});

// Get single training with trainers
router.get('/:id', authenticate, checkSubscription, async (req, res) => {
  try {
    const { id } = req.params;

    // Increment views
    await pool.query('UPDATE trainings SET views = views + 1 WHERE id = $1', [id]);

    const trainingResult = await pool.query(`
      SELECT t.id, t.title, t.slug, t.description, t.objectives, t.pedagogical_objectives,
             t.content, t.methods, t.methodology, t.category_id, t.level, t.type,
             t.duration_days, t.duration_hours, t.price, t.price_per_day, t.status, t.scheduled_date, 
             t.pdf_url, t.image_url, t.views, t.created_at, t.updated_at,
             tc.name as category_name, tc.slug as category_slug
      FROM trainings t
      LEFT JOIN training_categories tc ON t.category_id = tc.id
      WHERE t.id = $1
    `, [id]);

    if (trainingResult.rows.length === 0) {
      return res.status(404).json({ error: 'Training not found' });
    }

    // Get trainers for this training
    const trainersResult = await pool.query(`
      SELECT tr.id, u.first_name, u.last_name, u.email, u.phone,
             tr.specialties, tr.rating, tr.intervention_count
      FROM training_trainers tt
      JOIN trainers tr ON tt.trainer_id = tr.id
      JOIN users u ON tr.user_id = u.id
      WHERE tt.training_id = $1
    `, [id]);

    res.json({
      training: trainingResult.rows[0],
      trainers: trainersResult.rows
    });
  } catch (error) {
    console.error('Get training error:', error);
    res.status(500).json({ error: 'Failed to fetch training' });
  }
});

// Get training categories
router.get('/categories/all', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM training_categories ORDER BY name');
    res.json({ categories: result.rows });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// Create training (admin only)
router.post('/', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const {
      title, description, objectives, pedagogical_objectives,
      content, methods, methodology, category_id, level, type,
      duration_days, duration_hours, price, status, scheduled_date, pdf_url, image_url
    } = req.body;

    const slug = title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

    // Resize image if provided
    let finalImageUrl = null;
    if (image_url) {
      try {
        const { resizeBase64Image } = await import('../utils/imageResizer.js');
        finalImageUrl = await resizeBase64Image(image_url, 800, 600);
        console.log('Training image resized successfully, size:', finalImageUrl.length, 'bytes');
      } catch (error) {
        console.error('Image resize error:', error);
        // Don't use the image if resize fails - it's too large
        finalImageUrl = null;
        console.warn('Image resize failed, training created without image');
      }
    }

    const result = await pool.query(`
      INSERT INTO trainings (
        title, slug, description, objectives, pedagogical_objectives,
        content, methods, methodology, category_id, level, type,
        duration_days, duration_hours, price, status, scheduled_date, pdf_url, image_url
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
      RETURNING *
    `, [
      title, slug, description, objectives, pedagogical_objectives,
      content, methods, methodology, category_id, level, type,
      duration_days, duration_hours, price, status, scheduled_date, pdf_url, finalImageUrl
    ]);

    res.status(201).json({ training: result.rows[0] });
  } catch (error) {
    console.error('Create training error:', error);
    res.status(500).json({ error: 'Failed to create training' });
  }
});

// Update training (admin only)
router.put('/:id', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { id } = req.params;
    const updates = req.body;
    
    const fields = Object.keys(updates).map((key, index) => `${key} = $${index + 2}`).join(', ');
    const values = [id, ...Object.values(updates)];

    const result = await pool.query(
      `UPDATE trainings SET ${fields}, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *`,
      values
    );

    res.json({ training: result.rows[0] });
  } catch (error) {
    console.error('Update training error:', error);
    res.status(500).json({ error: 'Failed to update training' });
  }
});

// Delete training (admin only)
router.delete('/:id', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { id } = req.params;
    await pool.query('DELETE FROM trainings WHERE id = $1', [id]);
    res.json({ message: 'Training deleted successfully' });
  } catch (error) {
    console.error('Delete training error:', error);
    res.status(500).json({ error: 'Failed to delete training' });
  }
});

export default router;*/

import express from 'express';
import pool from '../config/database.js';
import { authenticate, checkSubscription, optionalAuthenticate } from '../middleware/auth.js';

const router = express.Router();

// Ensure columns exist
// Table columns are now verified in migrate.js

// Get my trainings (trainer only)
router.get('/my-trainings', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer') {
      return res.status(403).json({ error: 'Access denied. Trainers only.' });
    }

    const result = await pool.query(`
      SELECT t.*, tc.name as category_name
      FROM trainings t
      JOIN training_trainers tt ON t.id = tt.training_id
      JOIN trainers tr ON tt.trainer_id = tr.id
      LEFT JOIN training_categories tc ON t.category_id = tc.id
      WHERE tr.user_id = $1
      ORDER BY t.created_at DESC
    `, [req.user.id]);

    res.json({ trainings: result.rows });
  } catch (error) {
    console.error('Get my trainings error:', error);
    res.status(500).json({ error: 'Failed to fetch your trainings' });
  }
});

// Get all trainings with filters (public)
router.get('/', optionalAuthenticate, async (req, res) => {
  try {
    let { category, level, type, search, filter, learningFormat, publishedByTrainer, page = 1, limit = 12 } = req.query;

    // Enforce "formation à la carte" for students
    if (req.user && req.user.role === 'student') {
      type = 'a_la_carte';
    }

    const offset = (page - 1) * limit;

    let query = `
      SELECT t.*, tc.name as category_name, tc.slug as category_slug,
             COUNT(*) OVER() as total_count
      FROM trainings t
      LEFT JOIN training_categories tc ON t.category_id = tc.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 1;

    if (category) {
      query += ` AND tc.slug = $${paramCount}`;
      params.push(category);
      paramCount++;
    }

    if (level) {
      query += ` AND t.level = $${paramCount}`;
      params.push(level);
      paramCount++;
    }

    if (type) {
      query += ` AND t.type = $${paramCount}`;
      params.push(type);
      paramCount++;
    }

    if (learningFormat) {
      query += ` AND t.format = $${paramCount}`;
      params.push(learningFormat);
      paramCount++;
    }

    if (search && search.trim()) {
      query += ` AND (t.title ILIKE $${paramCount} OR t.description ILIKE $${paramCount})`;
      params.push(`%${search.trim()}%`);
      paramCount++;
    }

    // Filter by publisher trainer ID (from trainers table)
    if (publishedByTrainer) {
      query += ` AND t.created_by = (SELECT user_id FROM trainers WHERE id = $${paramCount})`;
      params.push(publishedByTrainer);
      paramCount++;
    }

    // Apply filters
    console.log('[Trainings] Filter param:', filter, 'Type:', typeof filter);
    if (filter === 'featured') {
      query += ` AND t.is_featured = true`;
      console.log('[Trainings] Adding featured filter');
    }

    // Apply sorting
    if (filter === 'best_seller') {
      query += ` ORDER BY t.sales_count DESC, t.created_at DESC`;
    } else if (filter === 'new') {
      query += ` ORDER BY t.created_at DESC`;
    } else {
      query += ` ORDER BY t.created_at DESC`;
    }

    query += ` LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
    const totalPages = Math.ceil(totalCount / limit);

    res.json({
      trainings: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        totalCount,
        totalPages
      }
    });
  } catch (error) {
    console.error('Get trainings error:', error);
    res.status(500).json({ error: 'Failed to fetch trainings' });
  }
});

// Get training categories (public)
router.get('/categories/all', async (req, res) => {
  try {
    const result = await pool.query('SELECT DISTINCT ON (name) * FROM training_categories ORDER BY name');
    res.json({ categories: result.rows });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// Create training category (trainer or admin)
router.post('/categories', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'trainer') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });

    const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

    const result = await pool.query(
      'INSERT INTO training_categories (name, slug) VALUES ($1, $2) ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING *',
      [name, slug]
    );

    res.json({ category: result.rows[0] });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

// Get single training with trainers (PUBLIC READ; mask sensitive fields if not subscribed)
router.get('/:id', optionalAuthenticate, async (req, res) => {
  try {
    const { id } = req.params;

    // Increment views
    await pool.query('UPDATE trainings SET views = views + 1 WHERE id = $1', [id]);

    const trainingResult = await pool.query(`
      SELECT t.*, tc.name as category_name, tc.slug as category_slug
      FROM trainings t
      LEFT JOIN training_categories tc ON t.category_id = tc.id
      WHERE t.id = $1
    `, [id]);

    if (trainingResult.rows.length === 0) {
      return res.status(404).json({ error: 'Training not found' });
    }

    const training = trainingResult.rows[0];

    // Enforce "formation à la carte" for students on details view
    if (req.user && req.user.role === 'student' && training.type !== 'a_la_carte') {
      return res.status(403).json({ error: 'Accès limité aux formations à la carte pour les étudiants.' });
    }

    // Get trainers for this training (cast rating -> float)
    const trainersResult = await pool.query(`
      SELECT 
        tr.id, 
        u.first_name, 
        u.last_name, 
        u.email, 
        u.phone,
        tr.specialties, 
        COALESCE(tr.rating, 0)::float AS rating, 
        tr.intervention_count
      FROM training_trainers tt
      JOIN trainers tr ON tt.trainer_id = tr.id
      JOIN users u ON tr.user_id = u.id
      WHERE tt.training_id = $1
    `, [id]);

    // Determine subscription (req.user may not exist here)
    const isSubscribed = req.user && (req.user.subscription_status === 'active' || req.user.role === 'admin');

    const trainers = trainersResult.rows.map(tr => {
      if (isSubscribed) return tr;
      return {
        ...tr,
        email: 'N/A',
        phone: 'N/A'
      };
    });

    // Get sponsoring organisme if any
    const collaborationResult = await pool.query(`
      SELECT o.organisme_name, o.logo_url
      FROM training_collaborations tc
      JOIN organismes o ON tc.organisme_id = o.id
      WHERE tc.training_id = $1 AND tc.status = 'accepted'
    `, [id]);

    res.json({
      training: trainingResult.rows[0],
      trainers,
      sponsoring_organisme: collaborationResult.rows[0] || null
    });
  } catch (error) {
    console.error('Get training error:', error);
    res.status(500).json({ error: 'Failed to fetch training' });
  }
});

/*
// Create training (admin only)
router.post('/', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const {
      title, description, objectives, pedagogical_objectives,
      content, methods, methodology, category_id, level, type,
      duration_days, duration_hours, price, status, scheduled_date, pdf_url
    } = req.body;

    const slug = title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

    const result = await pool.query(`
      INSERT INTO trainings (
        title, slug, description, objectives, pedagogical_objectives,
        content, methods, methodology, category_id, level, type,
        duration_days, duration_hours, price, status, scheduled_date, pdf_url
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
      RETURNING *
    `, [
      title, slug, description, objectives, pedagogical_objectives,
      content, methods, methodology, category_id, level, type,
      duration_days, duration_hours, price, status, scheduled_date, pdf_url
    ]);

    res.status(201).json({ training: result.rows[0] });
  } catch (error) {
    console.error('Create training error:', error);
    res.status(500).json({ error: 'Failed to create training' });
  }
});
*/

// Create training (admin or trainer)
router.post('/', authenticate, async (req, res) => {
  try {
    // Allow admin or trainer
    if (req.user.role !== 'admin' && req.user.role !== 'trainer') {
      return res.status(403).json({ error: 'Access denied. Trainers or Admins only.' });
    }

    // Check if trainer has permission to create trainings
    if (req.user.role === 'trainer') {
      const trainerCheck = await pool.query('SELECT can_create_trainings FROM trainers WHERE user_id = $1', [req.user.id]);
      if (trainerCheck.rows.length > 0 && trainerCheck.rows[0].can_create_trainings === false) {
        return res.status(403).json({ error: 'Vous n\'avez pas la permission de créer des formations. Veuillez contacter l\'administrateur.' });
      }
    }

    // helpers to normalize values
    const toInt = (v, def = 0) => {
      if (v === undefined || v === null || v === '') return def;
      const n = parseInt(v, 10);
      return Number.isFinite(n) ? n : def;
    };
    const toFloat = (v, def = 0) => {
      if (v === undefined || v === null || v === '') return def;
      const n = parseFloat(v);
      return Number.isFinite(n) ? n : def;
    };
    const toNullIfEmpty = (v) => (v === undefined || v === null || v === '' ? null : v);

    const {
      title,
      description,
      objectives,
      pedagogical_objectives,
      content,
      methods,
      methodology,
      category_id,
      level,
      type,
      duration_days,
      duration_hours,
      price,
      price_per_day,
      status,
      scheduled_date,
      pdf_url,
      trainer_ids // Array of trainer IDs
    } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }
    if (!category_id) {
      return res.status(400).json({ error: 'Category is required' });
    }

    // Normalize/sanitize inputs
    const slug = title.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') + '-' + Date.now(); // Ensure unique slug
    const categoryId = toInt(category_id, null);               // allow null if needed
    const durationDays = toInt(duration_days, 0);              // default 0
    const durationHours = toInt(duration_hours, 0);            // default 0 (prevents 22P02)
    const priceValue = toFloat(price, 0);                      // default 0
    const pricePerDayValue = toFloat(price_per_day, 0);        // default 0
    const statusValue = toNullIfEmpty(status) || 'scheduled';  // default scheduled
    const scheduledDate = toNullIfEmpty(scheduled_date);       // null if empty
    const pdfUrl = toNullIfEmpty(pdf_url);

    // Handle image - get from request body if sent as base64
    let imageUrl = toNullIfEmpty(req.body.image_url || null);

    // If image field was sent as base64 string, use it
    if (req.body.image_data) {
      imageUrl = req.body.image_data;
    }

    // Resize image if provided
    let finalImageUrl = null;
    if (imageUrl) {
      try {
        const { resizeBase64Image } = await import('../utils/imageResizer.js');
        finalImageUrl = await resizeBase64Image(imageUrl, 800, 600);
        console.log('Training image resized successfully, size:', finalImageUrl.length, 'bytes');
      } catch (error) {
        console.error('Image resize error:', error);
        // Don't use the image if resize fails - it's too large
        finalImageUrl = null;
        console.warn('Image resize failed, training created without image');
      }
    }

    // Start transaction
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const result = await client.query(`
        INSERT INTO trainings (
          title, slug, description, objectives, pedagogical_objectives,
          content, methods, methodology, category_id, level, type,
          duration_days, duration_hours, price, price_per_day, status, scheduled_date, pdf_url, image_url, 
          hours_per_day, format,
          created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, NOW(), NOW())
        RETURNING *
      `, [
        title,
        slug,
        toNullIfEmpty(description),
        toNullIfEmpty(objectives),
        toNullIfEmpty(pedagogical_objectives),
        toNullIfEmpty(content),
        toNullIfEmpty(methods),
        toNullIfEmpty(methodology),
        categoryId,
        toNullIfEmpty(level) || 'beginner',
        toNullIfEmpty(type) || 'continue',
        durationDays,
        durationHours,
        priceValue,
        pricePerDayValue,
        statusValue,
        scheduledDate,
        pdfUrl,
        finalImageUrl,
        toInt(req.body.hours_per_day, 0),
        toNullIfEmpty(req.body.format) || 'online'
      ]);

      const newTraining = result.rows[0];

      // If user is a trainer, link them to the training
      if (req.user.role === 'trainer') {
        // Find trainer_id for this user
        const trainerRes = await client.query('SELECT id FROM trainers WHERE user_id = $1', [req.user.id]);
        if (trainerRes.rows.length > 0) {
          const trainerId = trainerRes.rows[0].id;
          await client.query(`
            INSERT INTO training_trainers (training_id, trainer_id)
            VALUES ($1, $2)
            ON CONFLICT DO NOTHING
          `, [newTraining.id, trainerId]);
        }
      }

      // Handle explicit trainer assignments (admin or trainer)
      if (trainer_ids && Array.isArray(trainer_ids) && trainer_ids.length > 0) {
        for (const trainerId of trainer_ids) {
          await client.query(`
            INSERT INTO training_trainers (training_id, trainer_id)
            VALUES ($1, $2)
            ON CONFLICT DO NOTHING
          `, [newTraining.id, trainerId]);
        }
      }

      await client.query('COMMIT');
      res.status(201).json({ training: newTraining });
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }

  } catch (error) {
    console.error('Create training error:', error); // will show error.detail in server console if present
    console.error('Error message:', error.message);
    console.error('Error detail:', error.detail);
    // surface a friendlier message + raw detail for debugging
    return res.status(500).json({ error: 'Failed to create training', detail: error.detail || error.message });
  }
});


// Update training (admin or owner trainer)
router.put('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    // Check permissions
    if (req.user.role !== 'admin') {
      if (req.user.role !== 'trainer') {
        return res.status(403).json({ error: 'Access denied' });
      }
      // Check if trainer owns this training
      const ownershipCheck = await pool.query(`
        SELECT 1 FROM training_trainers tt
        JOIN trainers tr ON tt.trainer_id = tr.id
        WHERE tt.training_id = $1 AND tr.user_id = $2
      `, [id, req.user.id]);

      if (ownershipCheck.rows.length === 0) {
        return res.status(403).json({ error: 'You do not have permission to update this training' });
      }
    }

    const updates = req.body;

    // Helper functions to normalize values
    const toInt = (v, def = 0) => {
      if (v === undefined || v === null || v === '') return def;
      const n = parseInt(v, 10);
      return Number.isFinite(n) ? n : def;
    };
    const toFloat = (v, def = 0) => {
      if (v === undefined || v === null || v === '') return def;
      const n = parseFloat(v);
      return Number.isFinite(n) ? n : def;
    };
    const toNullIfEmpty = (v) => (v === undefined || v === null || v === '' ? null : v);

    // Ensure image_url column exists with proper type (TEXT for large base64 strings)
    try {
      await pool.query(`
        ALTER TABLE trainings
        ADD COLUMN IF NOT EXISTS image_url TEXT
      `);
    } catch (err) {
      // Column might exist with wrong type, try to alter it
      try {
        await pool.query(`
          ALTER TABLE trainings
          ALTER COLUMN image_url TYPE TEXT
        `);
      } catch (e) {
        // Column might not exist yet, that's ok
        console.log('Could not alter image_url column:', e.message);
      }
    }

    // Handle image data - convert from image_data to image_url
    if (updates.image_data) {
      updates.image_url = updates.image_data;
      delete updates.image_data;
    }

    // Allowed fields to update
    const allowedFields = [
      'title', 'slug', 'description', 'objectives', 'pedagogical_objectives',
      'content', 'methods', 'methodology', 'category_id', 'level', 'type',
      'duration_days', 'duration_hours', 'price', 'format', 'price_per_day', 'hours_per_day',

      'status', 'scheduled_date', 'pdf_url', 'image_url', 'is_featured'
    ];

    // Filter and normalize updates
    const normalizedUpdates = {};
    for (const [key, value] of Object.entries(updates)) {
      if (!allowedFields.includes(key)) continue;

      // Normalize specific field types
      if (key === 'category_id') {
        normalizedUpdates[key] = toInt(value, null);
      } else if (key === 'duration_days' || key === 'duration_hours' || key === 'hours_per_day') {
        normalizedUpdates[key] = toInt(value, 0);
      } else if (key === 'price' || key === 'price_per_day') {
        normalizedUpdates[key] = toFloat(value, 0);
      } else if (key === 'scheduled_date' || key === 'pdf_url') {
        normalizedUpdates[key] = toNullIfEmpty(value);
      } else if (key === 'image_url') {
        // Keep image_url as-is (could be very long base64 string or null)
        normalizedUpdates[key] = value === undefined || value === null ? null : value;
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

    console.log('UPDATE query - Fields:', fields);

    const sqlQuery = `UPDATE trainings SET ${fields}, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *`;

    const result = await pool.query(
      sqlQuery,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Training not found' });
    }

    // Handle trainer updates if provided
    if (updates.trainer_ids && Array.isArray(updates.trainer_ids)) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // Remove existing assignments
        await client.query('DELETE FROM training_trainers WHERE training_id = $1', [id]);

        // Add new assignments
        if (updates.trainer_ids.length > 0) {
          for (const trainerId of updates.trainer_ids) {
            await client.query(`
              INSERT INTO training_trainers (training_id, trainer_id)
              VALUES ($1, $2)
              ON CONFLICT DO NOTHING
            `, [id, trainerId]);
          }
        }

        await client.query('COMMIT');
      } catch (e) {
        await client.query('ROLLBACK');
        console.error('Failed to update training trainers:', e);
        // Don't fail the whole request, but log it
      } finally {
        client.release();
      }
    }

    res.json({ training: result.rows[0] });
  } catch (error) {
    console.error('Update training error:', error);
    res.status(500).json({ error: 'Failed to update training', detail: error.message });
  }
});

// Delete training (admin or owner trainer)
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    // Check permissions
    if (req.user.role !== 'admin') {
      if (req.user.role !== 'trainer') {
        return res.status(403).json({ error: 'Access denied' });
      }
      // Check if trainer owns this training
      const ownershipCheck = await pool.query(`
        SELECT 1 FROM training_trainers tt
        JOIN trainers tr ON tt.trainer_id = tr.id
        WHERE tt.training_id = $1 AND tr.user_id = $2
      `, [id, req.user.id]);

      if (ownershipCheck.rows.length === 0) {
        return res.status(403).json({ error: 'You do not have permission to delete this training' });
      }
    }

    await pool.query('DELETE FROM trainings WHERE id = $1', [id]);
    res.json({ message: 'Training deleted successfully' });
  } catch (error) {
    console.error('Delete training error:', error);
    res.status(500).json({ error: 'Failed to delete training' });
  }
});

// Add review for training (protected)
router.post('/:id/review', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    let { rating, comment } = req.body;

    // Convert rating to number
    rating = parseInt(rating, 10);

    if (!rating || !comment) {
      return res.status(400).json({ error: 'Rating and comment are required' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    // Check if training exists
    const trainingResult = await pool.query(
      'SELECT id FROM trainings WHERE id = $1',
      [id]
    );

    if (trainingResult.rows.length === 0) {
      return res.status(404).json({ error: 'Training not found' });
    }

    // Check if already reviewed
    const existingReview = await pool.query(
      'SELECT id FROM training_reviews WHERE reviewer_id = $1 AND training_id = $2',
      [req.user.id, id]
    );

    if (existingReview.rows.length > 0) {
      return res.status(400).json({ error: 'You have already reviewed this training' });
    }

    // Insert review
    await pool.query(
      `INSERT INTO training_reviews (reviewer_id, training_id, rating, comment, created_at)
       VALUES ($1, $2, $3, $4, NOW())`,
      [req.user.id, id, rating, comment]
    );

    res.json({ message: 'Review submitted successfully' });
  } catch (error) {
    console.error('Add training review error:', error);
    res.status(500).json({ error: 'Failed to submit review' });
  }
});

// Log quotation request (PDF generation)
router.post('/:id/quotation-request', async (req, res) => {
  try {
    const { id } = req.params;
    const { numParticipants, subtotal, tva, total, userEmail, userFirstName, userLastName, userPhone, userRole } = req.body;

    // Get training details
    const trainingRes = await pool.query(
      'SELECT id, title, price FROM trainings WHERE id = $1',
      [id]
    );

    if (trainingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Training not found' });
    }

    const training = trainingRes.rows[0];

    // Insert quotation request
    const result = await pool.query(
      `INSERT INTO quotation_requests (
        user_id, training_id, num_participants, subtotal, tva, total,
        user_email, user_first_name, user_last_name, user_phone, user_role,
        training_title, training_price, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'pending')
       RETURNING *`,
      [
        null, // user_id (optional for non-logged users)
        id,
        numParticipants,
        subtotal,
        tva,
        total,
        userEmail,
        userFirstName,
        userLastName,
        userPhone,
        userRole,
        training.title,
        training.price
      ]
    );

    console.log('✅ Quotation request logged:', result.rows[0]);

    res.json({
      success: true,
      message: 'Quotation request recorded',
      quotationId: result.rows[0].id
    });
  } catch (error) {
    console.error('Log quotation request error:', error);
    res.status(500).json({ error: 'Failed to log quotation request' });
  }
});
// ═══════════════════════════════════════════════════════════════
// AI Auto-Fill Formation using xAI Grok
// ═══════════════════════════════════════════════════════════════
router.post('/ai-autofill', authenticate, async (req, res) => {
  try {
    const { title, categories } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Le titre est requis.' });
    }

    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Clé API xAI non configurée.' });
    }

    const categoryNames = (categories || []).map(c => c.name).join(', ');

    const prompt = `Tu es un expert en formation professionnelle en Tunisie. À partir du titre de formation suivant, génère les informations complètes pour remplir un formulaire de création de formation.

Titre de la formation: "${title}"

Catégories disponibles (choisis la plus adaptée parmi celles-ci): ${categoryNames || 'Développement Web, DevOps, Intelligence Artificielle, Cybersécurité, Data Science, Cloud Computing, Marketing Digital, Gestion de Projet, Bureautique, Réseaux'}

Réponds UNIQUEMENT en JSON valide, sans commentaires, sans markdown, avec exactement cette structure:
{
  "improved_title": "Version améliorée et professionnelle du titre (concis, accrocheur, en français)",
  "description": "Description courte et professionnelle de la formation (2-3 phrases en français)",
  "category_name": "Le nom exact de la catégorie la plus adaptée parmi la liste fournie",
  "level": "beginner ou intermediate ou advanced ou expert",
  "duration_days": nombre de jours (entier entre 1 et 30),
  "duration_hours": nombre d'heures total (entier entre 4 et 200),
  "price": prix en DT (entier entre 100 et 5000),
  "price_per_day": prix par jour intra-entreprise en DT (entier entre 500 et 3000),
  "objectives": "Liste d'objectifs séparés par des retours à la ligne, chaque ligne commence par -",
  "methodology": "Description de la méthodologie pédagogique (2-3 phrases en français)"
}`;

    console.log('🤖 AI auto-fill for:', title);

    const grokResponse = await fetch('https://api.x.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'grok-3-mini',
        messages: [
          { role: 'system', content: 'Tu es un assistant expert en formation professionnelle. Réponds uniquement en JSON valide.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
      }),
    });

    if (!grokResponse.ok) {
      const errData = await grokResponse.json().catch(() => ({}));
      console.error('Grok chat error:', grokResponse.status, errData);
      return res.status(502).json({ error: 'Erreur du service IA. Réessayez.' });
    }

    const grokData = await grokResponse.json();
    let aiText = grokData?.choices?.[0]?.message?.content || '';
    
    // Clean markdown code blocks if present
    aiText = aiText.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();

    let aiResult;
    try {
      aiResult = JSON.parse(aiText);
    } catch (parseErr) {
      console.error('Failed to parse AI response:', aiText.substring(0, 500));
      return res.status(502).json({ error: "L'IA n'a pas retourné un format valide. Réessayez." });
    }

    console.log('✅ AI auto-fill completed for:', title);

    res.json({
      success: true,
      data: aiResult,
      message: 'Formulaire rempli avec succès par IA'
    });

  } catch (error) {
    console.error('AI auto-fill error:', error);
    res.status(500).json({ error: 'Erreur lors du remplissage automatique.' });
  }
});

// ═══════════════════════════════════════════════════════════════
// AI Image Generation using xAI Grok (with Pollinations fallback)
// ═══════════════════════════════════════════════════════════════
router.post('/generate-image', authenticate, async (req, res) => {
  try {
    const { title, description, category, level } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Le titre de la formation est requis pour générer une image.' });
    }

    // Build a rich prompt from formation data
    const promptParts = [
      'Professional, modern, visually stunning cover image for an educational training course.',
      'Clean, high-quality, suitable for a professional training catalog website.',
      'Do NOT include any text, titles, or words in the image. Only visual elements.',
      `Course title: "${title}".`,
    ];
    if (description) promptParts.push(`Description: "${description}".`);
    if (category) promptParts.push(`Category: "${category}".`);
    if (level) promptParts.push(`Level: "${level}".`);
    promptParts.push('Style: professional, modern, tech-inspired, clean design with subtle gradients, deep blues, purples, teals, and warm accent colors. Evokes professionalism, learning, and growth. 16:9 landscape format.');

    const prompt = promptParts.join(' ');
    console.log('🎨 Generating AI image via Grok for:', title);

    // ── Try xAI Grok first ──
    const apiKey = process.env.XAI_API_KEY;
    if (apiKey) {
      try {
        const grokResponse = await fetch('https://api.x.ai/v1/images/generations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: 'grok-imagine-image',
            prompt: prompt,
            n: 1,
            response_format: 'b64_json',
          }),
        });

        if (grokResponse.ok) {
          const grokData = await grokResponse.json();
          const imageB64 = grokData?.data?.[0]?.b64_json;
          if (imageB64) {
            const dataUri = `data:image/png;base64,${imageB64}`;
            console.log('✅ Grok AI image generated successfully for:', title);
            return res.json({
              success: true,
              image_data: dataUri,
              message: 'Image générée avec succès par Grok AI'
            });
          }
          // If b64 not found, try URL format
          const imageUrl = grokData?.data?.[0]?.url;
          if (imageUrl) {
            const imgResponse = await fetch(imageUrl);
            if (imgResponse.ok) {
              const arrayBuffer = await imgResponse.arrayBuffer();
              const buffer = Buffer.from(arrayBuffer);
              const base64 = buffer.toString('base64');
              const contentType = imgResponse.headers.get('content-type') || 'image/png';
              const dataUri = `data:${contentType};base64,${base64}`;
              console.log('✅ Grok AI image generated (URL) for:', title, `(${Math.round(buffer.length / 1024)}KB)`);
              return res.json({
                success: true,
                image_data: dataUri,
                message: 'Image générée avec succès par Grok AI'
              });
            }
          }
        } else {
          const errData = await grokResponse.json().catch(() => ({}));
          console.warn('⚠️ Grok API error:', grokResponse.status, errData?.error?.message || '');
        }
      } catch (grokErr) {
        console.warn('⚠️ Grok API failed, falling back to Pollinations:', grokErr.message);
      }
    }

    // ── Fallback: Pollinations.ai (free) ──
    console.log('🔄 Falling back to Pollinations.ai for:', title);
    const encodedPrompt = encodeURIComponent(prompt);
    const seed = Math.floor(Math.random() * 999999);
    const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1024&height=576&seed=${seed}&nologo=true&model=flux`;

    const response = await fetch(pollinationsUrl, {
      redirect: 'follow',
      headers: { 'Accept': 'image/*' }
    });

    if (!response.ok) {
      console.error('Pollinations API error:', response.status);
      return res.status(502).json({
        error: `Erreur du service de génération d'image (${response.status}). Réessayez.`
      });
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64 = buffer.toString('base64');
    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const dataUri = `data:${contentType};base64,${base64}`;

    console.log('✅ Pollinations image generated for:', title, `(${Math.round(buffer.length / 1024)}KB)`);

    res.json({
      success: true,
      image_data: dataUri,
      message: 'Image générée avec succès par IA'
    });

  } catch (error) {
    console.error('AI image generation error:', error);
    res.status(500).json({ error: 'Erreur lors de la génération de l\'image IA. Réessayez.' });
  }
});

export default router;
