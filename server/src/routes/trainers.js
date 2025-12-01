import express from 'express';
import pool from '../config/database.js';
import { authenticate, checkSubscription, optionalAuthenticate } from '../middleware/auth.js';

const router = express.Router();

// Get all trainers with filters (public, with blur indicator for non-subscribed users)
router.get('/', optionalAuthenticate, async (req, res) => {
  try {
    const { specialty, region, search, page = 1, limit = 12 } = req.query;

    // Determine user type and access level
    const isGuest = !req.user;
    let hasActivePaidSubscription = false;
    let clearVisibleCount = 5; // Default for guests
    let freeViewsUsed = 0;
    let freeViewsRemaining = 0;
    let unlockedTrainerIds = [];
    let companyId = null;

    // Check if user is a company and determine their subscription status
    if (!isGuest && req.user.role === 'company') {
      try {
        const compRow = await pool.query(
          `SELECT id, statut_abonnement, awaiting_activation, free_profile_views_used 
           FROM companies WHERE user_id = $1`,
          [req.user.id]
        );

        if (compRow.rows.length > 0) {
          const company = compRow.rows[0];
          companyId = company.id;
          freeViewsUsed = company.free_profile_views_used || 0;

          // Check if company has active PAID subscription
          // Pack Gratuit is NOT a paid subscription
          const paidPacks = ['Pack Standard Annuel', 'Pack Premium', 'Pack Enterprise'];
          hasActivePaidSubscription = paidPacks.includes(company.statut_abonnement) &&
            company.awaiting_activation === false;

          if (hasActivePaidSubscription) {
            // Paid subscription: unlimited access
            clearVisibleCount = 9999;
          } else {
            // Free pack or no pack: 10 total views (5 guest + 5 free pack)
            clearVisibleCount = 10;
            freeViewsRemaining = Math.max(0, 10 - freeViewsUsed);

            // Get list of trainers this company has already unlocked
            const unlockedResult = await pool.query(
              'SELECT trainer_id FROM company_trainer_views WHERE company_id = $1',
              [companyId]
            );
            unlockedTrainerIds = unlockedResult.rows.map(row => row.trainer_id);
          }

          console.log(`[trainers] company=${companyId} pack=${company.statut_abonnement} paid=${hasActivePaidSubscription} freeUsed=${freeViewsUsed} remaining=${freeViewsRemaining} unlocked=${unlockedTrainerIds.length}`);
        }
      } catch (err) {
        console.warn('[trainers] failed to fetch company info:', err?.message || err);
      }
    }

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 12;
    const offset = (pageNum - 1) * limitNum;

    let query = `
      SELECT 
        t.*,
        COALESCE(t.rating, 0)::float AS rating,
        u.first_name, u.last_name, u.email, u.phone,
        ROW_NUMBER() OVER (ORDER BY t.rating DESC, t.intervention_count DESC) as row_num,
        COUNT(*) OVER() as total_count
      FROM trainers t
      JOIN users u ON t.user_id = u.id
      WHERE u.is_approved = TRUE
    `;
    const params = [];
    let paramCount = 1;

    if (specialty) {
      query += ` AND $${paramCount} = ANY(t.specialties)`;
      params.push(specialty);
      paramCount++;
    }

    if (search) {
      query += ` AND (u.first_name ILIKE $${paramCount} OR u.last_name ILIKE $${paramCount} OR array_to_string(t.specialties, ' ') ILIKE $${paramCount})`;
      params.push(`%${search}%`);
      paramCount++;
    }

    query += ` ORDER BY t.rating DESC, t.intervention_count DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limitNum, offset);

    const result = await pool.query(query, params);

    const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
    const totalPages = Math.ceil(totalCount / limitNum);

    // Determine blur status for each trainer
    const trainers = result.rows.map((trainer, index) => {
      const rowNum = trainer.row_num;
      let isBlurred = false;
      let canUnlock = false;

      if (hasActivePaidSubscription) {
        // Paid subscription: no blur, full access
        isBlurred = false;
      } else if (isGuest) {
        // Guest: first 5 clear, rest blurred
        isBlurred = rowNum > 5;
      } else if (req.user.role === 'company') {
        // Company with free pack
        const isUnlocked = unlockedTrainerIds.includes(trainer.id);

        if (isUnlocked) {
          // Already unlocked by this company
          isBlurred = false;
        } else if (rowNum <= 5) {
          // First 5 are always visible (guest level)
          isBlurred = false;
        } else if (freeViewsRemaining > 0) {
          // Can be unlocked with remaining free views
          isBlurred = true;
          canUnlock = true;
        } else {
          // No free views remaining
          isBlurred = true;
          canUnlock = false;
        }
      } else {
        // Other user types (students, trainers, etc.)
        isBlurred = rowNum > 10;
      }

      const trainerData = {
        ...trainer,
        isBlurred,
        canUnlock
      };

      // Mask sensitive info if blurred or not paid subscriber
      if (isBlurred || !hasActivePaidSubscription) {
        trainerData.email = 'N/A';
        trainerData.phone = 'N/A';
        trainerData.cv_url = null;
      }

      return trainerData;
    });

    console.log(`[trainers] user=${req.user?.id || 'guest'} paid=${hasActivePaidSubscription} freeRemaining=${freeViewsRemaining} totalTrainers=${totalCount}`);

    res.json({
      trainers,
      isGuest,
      hasActivePaidSubscription,
      freeViewsUsed,
      freeViewsRemaining,
      clearVisibleCount,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages
      }
    });
  } catch (error) {
    console.error('Get trainers error:', error);
    res.status(500).json({ error: 'Failed to fetch trainers' });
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
      competencies,
      keywords,
      showCompetencies,
      showKeywords,
      socialMedia,
      mobility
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

    if (trainerExists.rows.length === 0) {
      // Create trainer profile if doesn't exist
      await pool.query(
        `INSERT INTO trainers (
          user_id, civilite, date_of_birth, address, city, mobile_phone,
          website, vehicled, professional_address, social_status, hourly_rate,
          availability_status, competencies, keywords, show_competencies,
          show_keywords, social_media, mobility, availability_dates, documents
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)`,
        [
          req.user.id,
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
          JSON.stringify(competenciesData),
          keywordsData || [],
          showCompetencies !== false,
          showKeywords !== false,
          JSON.stringify(socialMediaData),
          JSON.stringify(mobilityData),
          JSON.stringify(req.body.availabilityDates || []),
          JSON.stringify(req.body.documents || [])
        ]
      );
    } else {
      // Update existing trainer profile
      await pool.query(
        `UPDATE trainers 
         SET civilite = $2, date_of_birth = $3, address = $4, city = $5,
             mobile_phone = $6, website = $7, vehicled = $8, professional_address = $9,
             social_status = $10, hourly_rate = $11, availability_status = $12,
             competencies = $13, keywords = $14, show_competencies = $15,
             show_keywords = $16, social_media = $17, mobility = $18,
             availability_dates = $19, documents = $20
         WHERE user_id = $1`,
        [
          req.user.id,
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
          JSON.stringify(competenciesData),
          keywordsData || [],
          showCompetencies !== false,
          showKeywords !== false,
          JSON.stringify(socialMediaData),
          JSON.stringify(mobilityData),
          JSON.stringify(req.body.availabilityDates || []),
          JSON.stringify(req.body.documents || [])
        ]
      );
    }

    // Update User table for Name/Surname changes
    if (firstName || lastName) {
      await pool.query(
        `UPDATE users SET first_name = COALESCE($1, first_name), last_name = COALESCE($2, last_name) WHERE id = $3`,
        [firstName, lastName, req.user.id]
      );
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

// Upload document (PDF, DOC, DOCX)
router.post('/upload-doc', authenticate, async (req, res) => {
  try {
    const { file, fileName } = req.body; // file is base64

    if (!file) {
      return res.status(400).json({ error: 'File is required' });
    }

    // Basic validation (size check usually handled by express limit, but good to have)
    // 5MB = 5 * 1024 * 1024 * 1.33 (base64 overhead) approx 7MB string length
    if (file.length > 7000000) {
      return res.status(400).json({ error: 'File is too large (max 5MB)' });
    }

    // In a real app, we would upload to S3 or similar. 
    // Here we'll just return the base64 as the "url" for simplicity, 
    // or save to disk if we had a proper file upload middleware.
    // Since we are using base64 in body, we can just return it or save it.
    // For this implementation, let's assume we just return it to be stored in the JSONB column.
    // Ideally, we should save to disk and return a URL.

    // Let's try to save to disk using a helper if available, or just echo back for now 
    // as the frontend seems to handle base64 for images. 
    // However, for documents, storing 5MB strings in DB JSONB is bad practice.
    // Let's check if we can use the existing /uploads logic.

    // Since we don't have a file write helper exposed easily here without fs, 
    // and to keep it simple and consistent with the image upload pattern seen in users.js (which updates DB directly),
    // we will return the base64 string. 
    // BUT, the user asked for "multi upload". Storing many 5MB files in a JSONB column will bloat the DB.
    // A better approach for this environment is to assume the client sends the file, we save it to `uploads/` and return the URL.

    const fs = await import('fs');
    const path = await import('path');
    const crypto = await import('crypto');

    const buffer = Buffer.from(file.split(',')[1], 'base64');
    const randomName = crypto.randomBytes(16).toString('hex');
    const extension = fileName.split('.').pop();
    const newFileName = `${randomName}.${extension}`;
    const uploadDir = 'uploads/documents';

    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filePath = path.join(uploadDir, newFileName);

    fs.writeFileSync(filePath, buffer);

    const fileUrl = `/uploads/documents/${newFileName}`;

    res.json({
      success: true,
      url: fileUrl,
      name: fileName
    });

  } catch (error) {
    console.error('Upload doc error:', error);
    res.status(500).json({ error: 'Failed to upload document' });
  }
});


router.get('/:id', optionalAuthenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const trainerId = parseInt(id);

    // Check access permissions first
    const isGuest = !req.user;
    let hasAccess = false;
    let hasActivePaidSubscription = false;
    let canUnlockWithFreeView = false;
    let freeViewsRemaining = 0;
    let accessDeniedReason = '';

    if (isGuest) {
      // Guests cannot access individual trainer profiles
      return res.status(403).json({
        error: 'Access denied',
        message: 'Please create an account to view trainer profiles',
        requiresAuth: true
      });
    }

    // Admin always has access
    if (req.user.role === 'admin') {
      hasAccess = true;
      hasActivePaidSubscription = true;
    }
    // Check company access
    else if (req.user.role === 'company') {
      try {
        const compRow = await pool.query(
          `SELECT id, statut_abonnement, awaiting_activation, free_profile_views_used 
           FROM companies WHERE user_id = $1`,
          [req.user.id]
        );

        if (compRow.rows.length > 0) {
          const company = compRow.rows[0];
          const companyId = company.id;
          const freeViewsUsed = company.free_profile_views_used || 0;

          // Check if company has active PAID subscription
          const paidPacks = ['Pack Standard Annuel', 'Pack Premium', 'Pack Enterprise'];
          hasActivePaidSubscription = paidPacks.includes(company.statut_abonnement) &&
            company.awaiting_activation === false;

          if (hasActivePaidSubscription) {
            // Paid subscription: full access
            hasAccess = true;
          } else {
            // Free pack: check if trainer is already unlocked or can be unlocked
            const viewCheck = await pool.query(
              'SELECT id FROM company_trainer_views WHERE company_id = $1 AND trainer_id = $2',
              [companyId, trainerId]
            );

            if (viewCheck.rows.length > 0) {
              // Already unlocked
              hasAccess = true;
            } else {
              // Check if free views remaining
              freeViewsRemaining = Math.max(0, 10 - freeViewsUsed);

              if (freeViewsRemaining > 0) {
                // Can unlock with free view
                hasAccess = true;
                canUnlockWithFreeView = true;

                // Record the view and increment counter
                await pool.query(
                  'INSERT INTO company_trainer_views (company_id, trainer_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
                  [companyId, trainerId]
                );
                await pool.query(
                  'UPDATE companies SET free_profile_views_used = free_profile_views_used + 1 WHERE id = $1',
                  [companyId]
                );

                console.log(`[trainer-profile] company=${companyId} unlocked trainer=${trainerId} with free view (${freeViewsUsed + 1}/10)`);
              } else {
                // No free views remaining
                hasAccess = false;
                accessDeniedReason = 'You have used all 10 free trainer views. Please upgrade to a paid subscription to view more profiles.';
              }
            }
          }
        }
      } catch (err) {
        console.error('[trainer-profile] error checking company access:', err);
        return res.status(500).json({ error: 'Failed to check access permissions' });
      }
    }
    // Other user types (students, trainers) have limited access
    else {
      hasAccess = true; // Allow other users to view profiles
    }

    // If access denied, return error
    if (!hasAccess) {
      return res.status(403).json({
        error: 'Access denied',
        message: accessDeniedReason || 'You do not have permission to view this profile',
        requiresSubscription: true,
        freeViewsRemaining
      });
    }

    // Fetch trainer data
    const result = await pool.query(`
      SELECT 
        t.*,
        COALESCE(t.rating, 0)::float AS rating,
        u.first_name, u.last_name, u.email, u.phone, u.created_at as member_since
      FROM trainers t
      JOIN users u ON t.user_id = u.id
      WHERE t.id = $1 AND u.is_approved = TRUE
    `, [trainerId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer not found' });
    }

    const trainer = result.rows[0];

    // Track profile view
    if (req.user?.id && req.user.id !== trainer.user_id) {
      await pool.query(
        'INSERT INTO profile_views (viewer_id, viewed_id) VALUES ($1, $2)',
        [req.user.id, trainer.user_id]
      );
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

    // Mask sensitive info if not paid subscriber
    const safeTrainer = hasActivePaidSubscription
      ? trainer
      : { ...trainer, email: 'N/A', phone: 'N/A', cv_url: null };

    res.json({
      trainer: safeTrainer,
      reviews: reviewsResult.rows,
      accessInfo: {
        hasActivePaidSubscription,
        unlockedWithFreeView: canUnlockWithFreeView,
        freeViewsRemaining: canUnlockWithFreeView ? freeViewsRemaining - 1 : freeViewsRemaining
      }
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
    const result = await pool.query(`
      SELECT i.*, u.first_name, u.last_name, u.email, c.company_name
      FROM invitations i
      JOIN users u ON i.sender_id = u.id
      LEFT JOIN companies c ON c.user_id = u.id
      WHERE i.receiver_id = $1
      ORDER BY i.created_at DESC
    `, [req.user.id]);

    res.json({ invitations: result.rows });
  } catch (error) {
    console.error('Get invitations error:', error);
    res.status(500).json({ error: 'Failed to fetch invitations' });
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
    // Add all the new columns for enhanced trainer profile
    await pool.query(`
      ALTER TABLE trainers 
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
      ADD COLUMN IF NOT EXISTS availability_dates JSONB DEFAULT '[]',
      ADD COLUMN IF NOT EXISTS documents JSONB DEFAULT '[]'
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
