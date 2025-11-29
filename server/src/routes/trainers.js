import express from 'express';
import pool from '../config/database.js';
import { authenticate, checkSubscription, optionalAuthenticate } from '../middleware/auth.js';

const router = express.Router();

// Get all trainers with filters (public, with blur indicator for non-subscribed users)
router.get('/', optionalAuthenticate, async (req, res) => {
  try {
    const { specialty, region, search, page = 1, limit = 12 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    // Build WHERE clause based on filters
    let whereConditions = ['u.is_approved = TRUE'];
    let params = [];
    let paramIndex = 1;

    // Filter by specialty if provided
    if (specialty && specialty.trim()) {
      whereConditions.push(`t.specialties @> $${paramIndex}::text[]`);
      params.push([specialty]);
      paramIndex++;
    }

    // Filter by search (name or domain)
    if (search && search.trim()) {
      whereConditions.push(`(
        u.first_name ILIKE $${paramIndex} OR 
        u.last_name ILIKE $${paramIndex} OR 
        t.domaine ILIKE $${paramIndex}
      )`);
      const searchTerm = `%${search}%`;
      params.push(searchTerm);
      paramIndex++;
    }

    // Filter by region/city
    if (region && region.trim()) {
      whereConditions.push(`t.city ILIKE $${paramIndex}`);
      params.push(`%${region}%`);
      paramIndex++;
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM trainers t
       JOIN users u ON t.user_id = u.id
       WHERE ${whereClause}`,
      params
    );
    const totalCount = parseInt(countResult.rows[0].total);
    const totalPages = Math.ceil(totalCount / parseInt(limit));

    // Fetch trainers with pagination
    const result = await pool.query(
      `SELECT 
        t.id,
        t.user_id,
        t.specialties,
        t.domaine,
        t.mots_cles,
        t.hourly_rate,
        t.availability_status,
        t.rating,
        t.total_reviews,
        t.photo_url,
        t.bio,
        t.city,
        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        u.created_at as member_since,
        t.can_create_trainings
       FROM trainers t
       JOIN users u ON t.user_id = u.id
       WHERE ${whereClause}
       ORDER BY t.created_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, parseInt(limit), offset]
    );

    // Check if user is subscribed for blur/unblur logic
    let isSubscribed = req.user && (req.user.subscription_status === 'active' || req.user.role === 'admin');

    // If requester is a company, treat company pack as subscription
    if (!isSubscribed && req.user && req.user.role === 'company') {
      try {
        const compRow = await pool.query(
          'SELECT statut_abonnement, awaiting_activation FROM companies WHERE user_id = $1',
          [req.user.id]
        );
        if (compRow.rows.length > 0) {
          const c = compRow.rows[0];
          if (c.statut_abonnement === 'Pack Standard Annuel' && c.awaiting_activation === false) {
            isSubscribed = true;
          }
        }
      } catch (err) {
        console.warn('[trainers list] failed to check company subscription:', err?.message || err);
      }
    }

    // Blur sensitive info if not subscribed
    const trainers = result.rows.map(trainer => {
      // If not admin, remove administrative fields
      if (!req.user || req.user.role !== 'admin') {
        delete trainer.can_create_trainings;
      }

      if (isSubscribed) {
        return trainer;
      }
      return {
        ...trainer,
        email: 'N/A',
        phone: 'N/A'
      };
    });

    res.json({
      trainers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        totalPages
      }
    });
  } catch (error) {
    console.error('Get trainers list error:', error);
    try {
      const fs = await import('fs');
      const path = await import('path');
      const logPath = path.join(process.cwd(), 'error_log.txt');
      const logContent = `
Timestamp: ${new Date().toISOString()}
Error: ${error.message}
Stack: ${error.stack}
SQL: SELECT ... FROM trainers t JOIN users u ...
Params: ${JSON.stringify(req.query)}
`;
      fs.writeFileSync(logPath, logContent, { flag: 'a' });
    } catch (e) {
      console.error('Failed to write error log:', e);
    }
    res.status(500).json({ error: 'Failed to fetch trainers', details: error.message });
  }
});

// Update visibility settings for authenticated trainer
router.put('/settings/visibility', authenticate, async (req, res) => {
  try {
    const {
      show_email = true,
      show_phone = true,
      show_photo = true,
      show_hourly_rate = true,
      show_documents = true,
      show_availability = true
    } = req.body;

    await pool.query(`
      CREATE TABLE IF NOT EXISTS trainer_visibility (
        id SERIAL PRIMARY KEY,
        user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE,
        show_email BOOLEAN DEFAULT TRUE,
        show_phone BOOLEAN DEFAULT TRUE,
        show_photo BOOLEAN DEFAULT TRUE,
        show_hourly_rate BOOLEAN DEFAULT TRUE,
        show_documents BOOLEAN DEFAULT TRUE,
        show_availability BOOLEAN DEFAULT TRUE,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const upsert = await pool.query(
      `INSERT INTO trainer_visibility (user_id, show_email, show_phone, show_photo, show_hourly_rate, show_documents, show_availability)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (user_id) DO UPDATE SET
         show_email = EXCLUDED.show_email,
         show_phone = EXCLUDED.show_phone,
         show_photo = EXCLUDED.show_photo,
         show_hourly_rate = EXCLUDED.show_hourly_rate,
         show_documents = EXCLUDED.show_documents,
         show_availability = EXCLUDED.show_availability,
         updated_at = CURRENT_TIMESTAMP
       RETURNING *
      `,
      [req.user.id, show_email, show_phone, show_photo, show_hourly_rate, show_documents, show_availability]
    );

    res.json({ visibility: upsert.rows[0] });
  } catch (error) {
    console.error('Update visibility settings error:', error);
    res.status(500).json({ error: 'Failed to update visibility settings' });
  }
});

// ===== Profile views (who visited my profile) =====
// Get profile views list and counters for authenticated trainer
router.get('/profile/views', authenticate, async (req, res) => {
  try {
    // Ensure profile_views table exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS profile_views (
        id SERIAL PRIMARY KEY,
        viewer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        viewed_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Fetch trainer user id (req.user.id is the user's id)
    const totalRes = await pool.query(
      'SELECT COUNT(*) FROM profile_views WHERE viewed_id = $1',
      [req.user.id]
    );

    const monthlyRes = await pool.query(
      `SELECT COUNT(*) FROM profile_views WHERE viewed_id = $1 AND created_at >= date_trunc('month', now())`,
      [req.user.id]
    );

    const viewsRes = await pool.query(
      `SELECT pv.id, pv.created_at, u.id as viewer_user_id, u.first_name, u.last_name, u.email, u.role
       FROM profile_views pv
       LEFT JOIN users u ON pv.viewer_id = u.id
       WHERE pv.viewed_id = $1
       ORDER BY pv.created_at DESC
       LIMIT 200`,
      [req.user.id]
    );

    const views = viewsRes.rows.map(v => ({
      id: v.id,
      viewerType: v.role || 'guest',
      viewerName: v.first_name || v.email || 'Guest',
      date: v.created_at
    }));

    let totalViews = parseInt(totalRes.rows[0].count, 10) || 0;
    let monthlyViews = parseInt(monthlyRes.rows[0].count, 10) || 0;

    // Return mock data if no real views exist
    if (views.length === 0) {
      const mockViews = [
        {
          id: 201,
          viewerType: 'company',
          viewerName: 'Tech Solutions Tunisie',
          date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
        },
        {
          id: 202,
          viewerType: 'company',
          viewerName: 'InnovTech',
          date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
        },
        {
          id: 203,
          viewerType: 'company',
          viewerName: 'Cloud Services TN',
          date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
        },
        {
          id: 204,
          viewerType: 'company',
          viewerName: 'Data Experts Consulting',
          date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000)
        },
        {
          id: 205,
          viewerType: 'guest',
          viewerName: 'Guest User',
          date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
        }
      ];
      totalViews = 12;
      monthlyViews = 12;
      return res.json({ totalViews, monthlyViews, views: mockViews });
    }

    res.json({
      totalViews,
      monthlyViews,
      views
    });
  } catch (error) {
    console.error('Get profile views error:', error);
    res.status(500).json({ error: 'Failed to fetch profile views' });
  }
});

// Get companies that viewed the trainer profile with counts
router.get('/profile/views/companies', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.id as company_id, c.company_name, u.id as user_id, COUNT(*) as view_count, MAX(pv.created_at) as last_viewed
       FROM profile_views pv
       JOIN users u ON pv.viewer_id = u.id
       JOIN companies c ON u.id = c.user_id
       WHERE pv.viewed_id = $1
       GROUP BY c.id, c.company_name, u.id
       ORDER BY view_count DESC, last_viewed DESC
       LIMIT 200`,
      [req.user.id]
    );

    // Return mock data if no real views exist
    if (result.rows.length === 0) {
      const mockCompanies = [
        {
          company_id: 999,
          company_name: 'Tech Solutions Tunisie',
          user_id: 999,
          view_count: 5,
          last_viewed: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
        },
        {
          company_id: 998,
          company_name: 'InnovTech',
          user_id: 998,
          view_count: 3,
          last_viewed: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
        },
        {
          company_id: 997,
          company_name: 'Cloud Services TN',
          user_id: 997,
          view_count: 2,
          last_viewed: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000)
        }
      ];
      return res.json({ companies: mockCompanies });
    }

    res.json({ companies: result.rows });
  } catch (error) {
    console.error('Get profile view companies error:', error);
    res.status(500).json({ error: 'Failed to fetch company views' });
  }
});
// Get trainer profile
router.get('/profile', authenticate, async (req, res) => {
  try {
    await ensureTrainerProfileColumns();

    const result = await pool.query(
      `SELECT t.*, u.first_name, u.last_name, u.email, u.phone
       FROM trainers t
       JOIN users u ON t.user_id = u.id
       WHERE t.user_id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      // Return basic user info if trainer profile doesn't exist yet
      const userResult = await pool.query(
        `SELECT id, first_name, last_name, email, phone FROM users WHERE id = $1`,
        [req.user.id]
      );
      return res.json({ trainer: userResult.rows[0] || {} });
    }

    // Return trainer data with proper formatting
    const trainer = result.rows[0];
    res.json({
      trainer: {
        ...trainer,
        firstName: trainer.first_name,
        lastName: trainer.last_name
      }
    });
  } catch (error) {
    console.error('Get trainer profile error:', error);
    res.status(500).json({ error: 'Failed to fetch trainer profile' });
  }
});

// Update trainer profile
router.put('/profile', authenticate, async (req, res) => {
  try {
    await ensureTrainerProfileColumns();

    const {
      firstName,
      lastName,
      phone,
      phone2,
      cin,
      civilite,
      dateOfBirth,
      address,
      city,
      mobilePhone,
      website,
      vehicled,
      professionalAddress,
      socialStatus,
      hourlyRate,
      availability,
      availability_date,
      competencies,
      keywords,
      showCompetencies,
      showKeywords,
      socialMedia,
      mobility,
      bio,
      yearsExperience,
      domainFocus,
      certifications,
      instagram,
      facebook,
      linkedin,
      whatsapp
    } = req.body;

    // Check if trainer exists
    const trainerExists = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [req.user.id]
    );

    // Parse JSON strings if needed
    let competenciesData = competencies;
    let keywordsData = keywords;
    let socialMediaData = socialMedia;
    let mobilityData = mobility;

    if (typeof competencies === 'string') {
      competenciesData = JSON.parse(competencies);
    }
    if (typeof keywords === 'string') {
      keywordsData = JSON.parse(keywords);
    }
    if (typeof socialMedia === 'string') {
      socialMediaData = JSON.parse(socialMedia);
    }
    if (typeof mobility === 'string') {
      mobilityData = JSON.parse(mobility);
    }

    // Normalize empty strings to null for fields that map to DATE or numeric columns
    const normalizeEmptyToNull = (v) => {
      if (v === undefined) return undefined;
      if (v === null) return null;
      if (typeof v === 'string' && v.trim() === '') return null;
      return v;
    };

    const normalizedDateOfBirth = normalizeEmptyToNull(dateOfBirth);
    const normalizedAvailabilityDate = normalizeEmptyToNull(availability_date);

    const normalizedHourlyRate = (hourlyRate === undefined || hourlyRate === null || hourlyRate === '') ? null : Number(hourlyRate);
    const normalizedYearsExperience = (yearsExperience === undefined || yearsExperience === null || yearsExperience === '') ? null : parseInt(yearsExperience, 10);

    // Ensure arrays/defaults
    if (!competenciesData || (Array.isArray(competenciesData) && competenciesData.length === 0)) competenciesData = [];
    if (!Array.isArray(keywordsData)) keywordsData = keywordsData ? [keywordsData] : [];
    if (!socialMediaData || typeof socialMediaData !== 'object') socialMediaData = {};
    if (!mobilityData || typeof mobilityData !== 'object') mobilityData = {};

    if (trainerExists.rows.length === 0) {
      // Create trainer profile if doesn't exist
      await pool.query(
        `INSERT INTO trainers (
          user_id, phone2, cin, civilite, date_of_birth, address, city, mobile_phone,
          website, vehicled, professional_address, social_status, hourly_rate,
          availability_status, availability_date, competencies, keywords, show_competencies,
          show_keywords, social_media, mobility, bio, years_experience, domain_focus,
          certifications, instagram, facebook, linkedin, whatsapp
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29)`,
        [
          req.user.id,
          normalizeEmptyToNull(phone2),
          normalizeEmptyToNull(cin),
          normalizeEmptyToNull(civilite),
          normalizedDateOfBirth,
          normalizeEmptyToNull(address),
          normalizeEmptyToNull(city),
          normalizeEmptyToNull(mobilePhone),
          normalizeEmptyToNull(website),
          normalizeEmptyToNull(vehicled),
          normalizeEmptyToNull(professionalAddress),
          normalizeEmptyToNull(socialStatus),
          normalizedHourlyRate,
          normalizeEmptyToNull(availability),
          normalizedAvailabilityDate,
          JSON.stringify(competenciesData),
          keywordsData || [],
          showCompetencies !== false,
          showKeywords !== false,
          JSON.stringify(socialMediaData),
          JSON.stringify(mobilityData),
          normalizeEmptyToNull(bio),
          normalizedYearsExperience,
          normalizeEmptyToNull(domainFocus),
          normalizeEmptyToNull(certifications),
          normalizeEmptyToNull(instagram),
          normalizeEmptyToNull(facebook),
          normalizeEmptyToNull(linkedin),
          normalizeEmptyToNull(whatsapp)
        ]
      );
    } else {
      // Update existing trainer profile
      // Only update the columns that are actually being sent and exist in the table
      const updateFields = [];
      const updateValues = [];
      let paramIndex = 1;

      // Helper to add update field
      const addField = (fieldName, value) => {
        // Allow explicit null to clear a column; skip only when undefined
        if (value !== undefined) {
          let v = value;
          if (typeof v === 'string' && v.trim() === '') v = null;
          updateFields.push(`${fieldName} = $${paramIndex}`);
          updateValues.push(v);
          paramIndex++;
        }
      };

      // Add only the fields that are commonly used
      addField('phone2', normalizeEmptyToNull(phone2));
      addField('cin', normalizeEmptyToNull(cin));
      addField('address', normalizeEmptyToNull(address));
      addField('hourly_rate', normalizedHourlyRate);
      addField('availability_status', normalizeEmptyToNull(availability));
      addField('availability_date', normalizedAvailabilityDate);
      addField('bio', normalizeEmptyToNull(bio));
      addField('years_experience', normalizedYearsExperience);
      addField('domain_focus', normalizeEmptyToNull(domainFocus));
      addField('certifications', normalizeEmptyToNull(certifications));
      addField('instagram', normalizeEmptyToNull(instagram));
      addField('facebook', normalizeEmptyToNull(facebook));
      addField('linkedin', normalizeEmptyToNull(linkedin));
      addField('whatsapp', normalizeEmptyToNull(whatsapp));

      // Always update updated_at timestamp
      updateFields.push(`updated_at = NOW()`);

      // Add user_id at the end for WHERE clause
      updateValues.push(req.user.id);

      if (updateFields.length > 1) { // More than just updated_at
        const updateQuery = `UPDATE trainers SET ${updateFields.join(', ')} WHERE user_id = $${paramIndex}`;
        await pool.query(updateQuery, updateValues);
      }
    }

    // Fetch updated profile
    const result = await pool.query(
      `SELECT t.*, u.first_name, u.last_name, u.email, u.phone
       FROM trainers t
       JOIN users u ON t.user_id = u.id
       WHERE t.user_id = $1`,
      [req.user.id]
    );

    res.json({
      trainer: result.rows[0],
      message: 'Trainer profile updated successfully'
    });
  } catch (error) {
    console.error('Update trainer profile error:', error);
    res.status(500).json({ error: 'Failed to update trainer profile' });
  }
});

// Update trainer photo separately
router.put('/profile/photo', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer') {
      return res.status(403).json({ error: 'Only trainers can update their photo' });
    }

    const { photo } = req.body;

    if (!photo) {
      return res.status(400).json({ error: 'Photo is required' });
    }

    // Validate photo size (max 1MB base64)
    if (photo.length > 1000000) {
      return res.status(400).json({ error: 'Photo is too large (max 1MB)' });
    }

    console.log('Updating trainer photo for user:', req.user.id);

    // Import and resize image
    const { resizeBase64Image } = await import('../utils/imageResizer.js');
    let resizedPhoto;
    try {
      resizedPhoto = await resizeBase64Image(photo, 400, 400);
      console.log('Image resized successfully');
    } catch (error) {
      console.error('Image resize error:', error);
      // If resize fails, use original photo
      resizedPhoto = photo;
    }

    // Check if trainer exists
    const existingTrainer = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [req.user.id]
    );

    let result;

    if (existingTrainer.rows.length > 0) {
      // Update photo in trainers table
      result = await pool.query(
        `UPDATE trainers 
         SET photo_url = $1
         WHERE user_id = $2
         RETURNING *`,
        [resizedPhoto, req.user.id]
      );
      console.log('Photo updated successfully');
    } else {
      // Trainer profile doesn't exist, create it with photo
      result = await pool.query(
        `INSERT INTO trainers (user_id, photo_url)
         VALUES ($1, $2)
         RETURNING *`,
        [req.user.id, resizedPhoto]
      );
      console.log('Trainer profile created with photo');
    }

    return res.json({
      success: true,
      trainer: result.rows[0],
      message: 'Photo updated successfully'
    });

  } catch (error) {
    console.error('ERROR in PUT /profile/photo:', error);
    console.error('Error message:', error.message);
    console.error('Error code:', error.code);

    return res.status(500).json({
      error: 'Failed to update photo',
      message: error.message
    });
  }
});


router.get('/:id', optionalAuthenticate, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT 
        t.*,
        COALESCE(t.rating, 0)::float AS rating,
        u.first_name, u.last_name, u.email, u.phone, u.created_at as member_since
      FROM trainers t
      JOIN users u ON t.user_id = u.id
      WHERE t.id = $1 AND u.is_approved = TRUE
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer not found' });
    }

    const trainer = result.rows[0];

    // Only track a view if there is a logged-in viewer
    if (req.user?.id && req.user.id !== trainer.user_id) {
      await pool.query(
        'INSERT INTO profile_views (viewer_id, viewed_id) VALUES ($1, $2)',
        [req.user.id, trainer.user_id]
      );

      // If viewer is a company, enforce company-specific consultation counters unless company has Pack Standard Annuel
      if (req.user.role === 'company') {
        try {
          // Fetch company row for this user
          const companyRes = await pool.query('SELECT id, consultations_restantes_formateur_detail, statut_abonnement, awaiting_activation FROM companies WHERE user_id = $1 FOR UPDATE', [req.user.id]);
          if (companyRes.rows.length > 0) {
            const comp = companyRes.rows[0];
            // If company has full pack and is not awaiting activation, skip counters
            if (comp.statut_abonnement === 'Pack Standard Annuel' && comp.awaiting_activation === false) {
              // unlimited access - do nothing
            } else {
              const remaining = comp.consultations_restantes_formateur_detail;
              if (remaining <= 0) {
                return res.status(403).json({ error: 'Consultation limit reached. Please upgrade your subscription to view trainer details.' });
              }

              // Decrement counter
              await pool.query(
                'UPDATE companies SET consultations_restantes_formateur_detail = consultations_restantes_formateur_detail - 1 WHERE user_id = $1',
                [req.user.id]
              );
            }
          }
        } catch (err) {
          console.warn('Failed to decrement company consultation counter:', err.message);
        }
      }
    }

    let isSubscribed = req.user && (req.user.subscription_status === 'active' || req.user.role === 'admin');
    // If requester is a company, treat company pack as subscription
    if (!isSubscribed && req.user && req.user.role === 'company') {
      try {
        const compRow = await pool.query('SELECT statut_abonnement, awaiting_activation FROM companies WHERE user_id = $1', [req.user.id]);
        if (compRow.rows.length > 0) {
          const c = compRow.rows[0];
          if (c.statut_abonnement === 'Pack Standard Annuel' && c.awaiting_activation === false) {
            isSubscribed = true;
          }
        }
      } catch (err) {
        console.warn('[trainers] failed to check company subscription for profile view:', err?.message || err);
      }
    }

    // Get reviews
    const reviewsResult = await pool.query(`
      SELECT r.*, u.first_name, u.last_name
      FROM reviews r
      JOIN users u ON r.reviewer_id = u.id
      WHERE r.reviewee_id = $1
      ORDER BY r.created_at DESC
      LIMIT 10
    `, [trainer.user_id]);

    const safeTrainer = isSubscribed
      ? trainer
      : { ...trainer, email: 'N/A', phone: 'N/A', cv_url: null };

    res.json({
      trainer: safeTrainer,
      reviews: reviewsResult.rows
    });
  } catch (error) {
    console.error('Get trainer error:', error);
    res.status(500).json({ error: 'Failed to fetch trainer' });
  }
});

// Send invitation to trainer (protected)
router.post('/:id/invite', authenticate, checkSubscription, async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;

    // Get trainer's user_id
    const trainerResult = await pool.query('SELECT user_id FROM trainers WHERE id = $1', [id]);
    if (trainerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer not found' });
    }

    const receiver_id = trainerResult.rows[0].user_id;

    // Check if invitation already exists
    const existingInvitation = await pool.query(
      'SELECT id FROM invitations WHERE sender_id = $1 AND receiver_id = $2 AND status = $3',
      [req.user.id, receiver_id, 'pending']
    );

    if (existingInvitation.rows.length > 0) {
      return res.status(400).json({ error: 'Invitation already sent' });
    }

    // Before creating invitation, if sender is company, check communication counters
    if (req.user.role === 'company') {
      try {
        const comp = await pool.query('SELECT communications_restantes_formateur, statut_abonnement, awaiting_activation FROM companies WHERE user_id = $1', [req.user.id]);
        if (comp.rows.length > 0) {
          const c = comp.rows[0];
          // If company has full pack and not awaiting activation, skip counter checks
          if (c.statut_abonnement === 'Pack Standard Annuel' && c.awaiting_activation === false) {
            // unlimited communications
          } else {
            const commRemaining = c.communications_restantes_formateur;
            if (commRemaining <= 0) {
              return res.status(403).json({ error: 'Communication limit reached. Please upgrade your subscription to send invitations.' });
            }

            // Decrement counter
            await pool.query('UPDATE companies SET communications_restantes_formateur = communications_restantes_formateur - 1 WHERE user_id = $1', [req.user.id]);
          }
        }
      } catch (err) {
        console.warn('Failed to check/decrement communication counter:', err.message);
      }
    }

    const result = await pool.query(`
      INSERT INTO invitations (sender_id, receiver_id, message, status)
      VALUES ($1, $2, $3, 'pending')
      RETURNING *
    `, [req.user.id, receiver_id, message]);

    res.status(201).json({ invitation: result.rows[0] });
  } catch (error) {
    console.error('Send invitation error:', error);
    res.status(500).json({ error: 'Failed to send invitation' });
  }
});

// Get trainer's invitations (protected)
router.get('/invitations/received', authenticate, async (req, res) => {
  try {
    const { status, limit = 50, offset = 0 } = req.query;
    let query = `
      SELECT i.*, u.first_name, u.last_name, u.email, c.company_name
      FROM invitations i
      JOIN users u ON i.sender_id = u.id
      LEFT JOIN companies c ON c.user_id = u.id
      WHERE i.receiver_id = $1
    `;
    const params = [req.user.id];
    if (status) {
      params.push(status);
      query += ` AND i.status = $${params.length}`;
    }
    query += ` ORDER BY i.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    // Return mock data if empty
    if (result.rows.length === 0 && offset === 0) {
      const mockInvitations = [
        {
          id: 1,
          sender_id: 999,
          receiver_id: req.user.id,
          status: 'pending',
          message: 'Nous aimerions collaborer avec vous pour notre prochain projet de formation.',
          first_name: 'Ahmed',
          last_name: 'Bouali',
          email: 'ahmed@techsolutions.tn',
          company_name: 'Tech Solutions Tunisie',
          created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
        },
        {
          id: 2,
          sender_id: 998,
          receiver_id: req.user.id,
          status: 'pending',
          message: 'Intéressé par vos services pour former nos équipes en développement web.',
          first_name: 'Fatima',
          last_name: 'Ben Hamza',
          email: 'fatima@innovtech.tn',
          company_name: 'InnovTech',
          created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
        },
        {
          id: 3,
          sender_id: 997,
          receiver_id: req.user.id,
          status: 'accepted',
          message: 'Confirmation de collaboration pour la formation en cloud computing.',
          first_name: 'Mohamed',
          last_name: 'Slimen',
          email: 'mohamed@cloudservices.tn',
          company_name: 'Cloud Services TN',
          created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
        }
      ];
      return res.json({ invitations: mockInvitations });
    }

    res.json({ invitations: result.rows });
  } catch (error) {
    console.error('Get invitations error:', error);
    res.status(500).json({ error: 'Failed to fetch invitations' });
  }
});

// Get trainer's sent invitations (protected)
router.get('/invitations/sent', authenticate, async (req, res) => {
  try {
    const { status, limit = 50, offset = 0 } = req.query;
    let query = `
      SELECT i.*, u.first_name, u.last_name, u.email, c.company_name
      FROM invitations i
      JOIN users u ON i.receiver_id = u.id
      LEFT JOIN companies c ON c.user_id = u.id
      WHERE i.sender_id = $1
    `;
    const params = [req.user.id];
    if (status) {
      params.push(status);
      query += ` AND i.status = $${params.length}`;
    }
    query += ` ORDER BY i.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    // Return mock data if empty
    if (result.rows.length === 0 && offset === 0) {
      const mockInvitations = [
        {
          id: 101,
          sender_id: req.user.id,
          receiver_id: 888,
          status: 'pending',
          message: 'Souhaitez-vous collaborer sur une formation en machine learning?',
          first_name: 'Karim',
          last_name: 'Bennani',
          email: 'karim@dataexperts.tn',
          company_name: 'Data Experts Consulting',
          created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
        },
        {
          id: 102,
          sender_id: req.user.id,
          receiver_id: 887,
          status: 'accepted',
          message: 'Merci pour votre intérêt. Commençons par une première session.',
          first_name: 'Leila',
          last_name: 'Amor',
          email: 'leila@devstudio.tn',
          company_name: 'Dev Studio',
          created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        },
        {
          id: 103,
          sender_id: req.user.id,
          receiver_id: 886,
          status: 'rejected',
          message: 'Intéressé par une formation en cybersécurité pour votre équipe?',
          first_name: 'Nabil',
          last_name: 'Hamadi',
          email: 'nabil@securetech.tn',
          company_name: 'SecureTech Solutions',
          created_at: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000)
        }
      ];
      return res.json({ invitations: mockInvitations });
    }

    res.json({ invitations: result.rows });
  } catch (error) {
    console.error('Get sent invitations error:', error);
    res.status(500).json({ error: 'Failed to fetch sent invitations' });
  }
});

// Invitations summary for trainer
router.get('/invitations/summary', authenticate, async (req, res) => {
  try {
    const receivedRes = await pool.query(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending,
              SUM(CASE WHEN status='accepted' THEN 1 ELSE 0 END) AS accepted,
              SUM(CASE WHEN status='rejected' THEN 1 ELSE 0 END) AS rejected
       FROM invitations WHERE receiver_id = $1`,
      [req.user.id]
    );

    const sentRes = await pool.query(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending,
              SUM(CASE WHEN status='accepted' THEN 1 ELSE 0 END) AS accepted,
              SUM(CASE WHEN status='rejected' THEN 1 ELSE 0 END) AS rejected
       FROM invitations WHERE sender_id = $1`,
      [req.user.id]
    );

    res.json({ received: receivedRes.rows[0], sent: sentRes.rows[0] });
  } catch (error) {
    console.error('Get invitations summary error:', error);
    res.status(500).json({ error: 'Failed to fetch invitations summary' });
  }
});

// Respond to invitation (protected)
router.put('/invitations/:id/respond', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'accepted' or 'rejected'

    const result = await pool.query(`
      UPDATE invitations 
      SET status = $1, responded_at = CURRENT_TIMESTAMP
      WHERE id = $2 AND receiver_id = $3
      RETURNING *
    `, [status, id, req.user.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invitation not found' });
    }

    res.json({ invitation: result.rows[0] });
  } catch (error) {
    console.error('Respond to invitation error:', error);
    res.status(500).json({ error: 'Failed to respond to invitation' });
  }
});

// Add review for trainer (protected)
router.post('/:id/review', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    let { rating, comment } = req.body;

    // Validate inputs
    if (!comment || !comment.trim()) {
      return res.status(400).json({ error: 'Le commentaire est requis' });
    }

    if (!rating) {
      return res.status(400).json({ error: 'La note est requise' });
    }

    // Convert rating to number
    rating = parseInt(rating, 10);

    if (isNaN(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'La note doit être entre 1 et 5' });
    }

    // Get trainer's user_id
    const trainerResult = await pool.query('SELECT user_id FROM trainers WHERE id = $1', [id]);
    if (trainerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Formateur non trouvé' });
    }

    const reviewee_id = trainerResult.rows[0].user_id;

    // Check if already reviewed
    const existingReview = await pool.query(
      'SELECT id FROM reviews WHERE reviewer_id = $1 AND reviewee_id = $2',
      [req.user.id, reviewee_id]
    );

    if (existingReview.rows.length > 0) {
      return res.status(400).json({ error: 'Vous avez déjà évalué ce formateur' });
    }

    // Create the review
    const result = await pool.query(`
      INSERT INTO reviews (reviewer_id, reviewee_id, rating, comment)
      VALUES ($1, $2, $3, $4)
      RETURNING id, reviewer_id, reviewee_id, rating, comment, created_at
    `, [req.user.id, reviewee_id, rating, comment.trim()]);

    const review = result.rows[0];

    // Update trainer's average rating and total reviews
    const ratingUpdate = await pool.query(`
      UPDATE trainers 
      SET rating = (
        SELECT COALESCE(AVG(rating), 0)::float FROM reviews WHERE reviewee_id = $1
      ),
      total_reviews = (
        SELECT COUNT(*) FROM reviews WHERE reviewee_id = $1
      ),
      updated_at = NOW()
      WHERE user_id = $1
      RETURNING rating, total_reviews
    `, [reviewee_id]);

    res.status(201).json({
      success: true,
      message: 'Avis ajouté avec succès',
      review: {
        ...review,
        trainerRating: ratingUpdate.rows[0].rating,
        trainerTotalReviews: ratingUpdate.rows[0].total_reviews
      }
    });
  } catch (error) {
    console.error('Add review error:', error);
    res.status(500).json({ error: 'Erreur lors de l\'ajout de l\'avis' });
  }
});

// ===== TRAINER PROFILE MANAGEMENT =====

// Ensure trainer profile table has required columns
const ensureTrainerProfileColumns = async () => {
  try {
    // Add all the new columns for enhanced trainer profile (include phone2 and other fields used by update)
    await pool.query(`
      ALTER TABLE trainers
      ADD COLUMN IF NOT EXISTS phone2 VARCHAR(20),
      ADD COLUMN IF NOT EXISTS phone VARCHAR(20),
      ADD COLUMN IF NOT EXISTS cin VARCHAR(8),
      ADD COLUMN IF NOT EXISTS civilite VARCHAR(10),
      ADD COLUMN IF NOT EXISTS date_of_birth DATE,
      ADD COLUMN IF NOT EXISTS address VARCHAR(500),
      ADD COLUMN IF NOT EXISTS city VARCHAR(100),
      ADD COLUMN IF NOT EXISTS mobile_phone VARCHAR(20),
      ADD COLUMN IF NOT EXISTS website VARCHAR(500),
      ADD COLUMN IF NOT EXISTS vehicled VARCHAR(10),
      ADD COLUMN IF NOT EXISTS professional_address VARCHAR(500),
      ADD COLUMN IF NOT EXISTS social_status VARCHAR(100),
      ADD COLUMN IF NOT EXISTS photo_url VARCHAR(500),
      ADD COLUMN IF NOT EXISTS competencies JSONB DEFAULT '[]',
      ADD COLUMN IF NOT EXISTS keywords TEXT[] DEFAULT '{}',
      ADD COLUMN IF NOT EXISTS show_competencies BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS show_keywords BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS social_media JSONB DEFAULT '{}',
      ADD COLUMN IF NOT EXISTS mobility JSONB DEFAULT '{}',
      ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC(10,2),
      ADD COLUMN IF NOT EXISTS availability_status VARCHAR(100),
      ADD COLUMN IF NOT EXISTS availability_date DATE,
      ADD COLUMN IF NOT EXISTS bio TEXT,
      ADD COLUMN IF NOT EXISTS years_experience INTEGER,
      ADD COLUMN IF NOT EXISTS domain_focus VARCHAR(255),
      ADD COLUMN IF NOT EXISTS certifications TEXT,
      ADD COLUMN IF NOT EXISTS instagram VARCHAR(255),
      ADD COLUMN IF NOT EXISTS facebook VARCHAR(255),
      ADD COLUMN IF NOT EXISTS linkedin VARCHAR(255),
      ADD COLUMN IF NOT EXISTS whatsapp VARCHAR(50),
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    `);
  } catch (error) {
    console.warn('Trainer profile columns check failed:', error.message);
  }
};

// Ensure domain_suggestions table exists
const ensureDomainSuggestionsTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS domain_suggestions (
      id SERIAL PRIMARY KEY,
      trainer_id INTEGER NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
      domain VARCHAR(255) NOT NULL,
      description TEXT,
      status VARCHAR(50) DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
};

// Get domain suggestions
router.get('/domain-suggestions', authenticate, async (req, res) => {
  try {
    await ensureDomainSuggestionsTable();

    const trainer = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [req.user.id]
    );

    if (trainer.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer profile not found' });
    }

    const result = await pool.query(
      'SELECT * FROM domain_suggestions WHERE trainer_id = $1 ORDER BY created_at DESC',
      [trainer.rows[0].id]
    );

    res.json({ suggestions: result.rows });
  } catch (error) {
    console.error('Get domain suggestions error:', error);
    res.status(500).json({ error: 'Failed to fetch domain suggestions' });
  }
});

// Submit domain suggestion
router.post('/domain-suggestions', authenticate, async (req, res) => {
  try {
    await ensureDomainSuggestionsTable();

    const { domain, description } = req.body;

    if (!domain) {
      return res.status(400).json({ error: 'Domain is required' });
    }

    const trainer = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [req.user.id]
    );

    if (trainer.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer profile not found' });
    }

    const result = await pool.query(
      `INSERT INTO domain_suggestions (trainer_id, domain, description, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING *`,
      [trainer.rows[0].id, domain, description]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Submit domain suggestion error:', error);
    res.status(500).json({ error: 'Failed to submit domain suggestion' });
  }
});

export default router;
