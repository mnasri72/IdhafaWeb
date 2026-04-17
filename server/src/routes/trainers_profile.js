import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import fs from 'fs';
import path from 'path';
import multer from 'multer';

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = 'uploads/documents/';
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Create unique filename: trainerId-timestamp-originalName
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, req.user.id + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 200 * 1024 * 1024 // 200MB limit
  },
  fileFilter: (req, file, cb) => {
    console.log(`[Multer] Processing file: ${file.originalname} (${file.mimetype}) for field: ${file.fieldname}`);

    if (file.fieldname === 'cv' || file.fieldname === 'cv_malek') {
      if (file.mimetype === 'application/pdf' ||
        file.mimetype === 'application/msword' ||
        file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        cb(null, true);
      } else {
        cb(new Error('Format de fichier non supporté. Utilisez PDF, DOC ou DOCX.'));
      }
    } else if (file.fieldname === 'badge_malek' || file.fieldname === 'image') {
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Format de fichier non supporté. Utilisez une image.'));
      }
    } else if (file.fieldname === 'video') {
      if (file.mimetype.startsWith('video/') || file.mimetype === 'application/octet-stream') {
        cb(null, true);
      } else {
        cb(new Error(`Format de fichier non supporté pour la vidéo: ${file.mimetype}`));
      }
    } else if (file.fieldname === 'readme') {
      // Accept text, markdown, or PDF for readme
      // Also accept octet-stream as some systems upload markdown/text as generic binary
      if (file.mimetype.startsWith('text/') || file.mimetype === 'application/pdf' || file.mimetype === 'application/octet-stream') {
        cb(null, true);
      } else {
        cb(null, true); // Fallback to allowing it if we aren't sure, to avoid frustrating the user
      }
    } else {
      cb(null, true);
    }
  }
});

const router = express.Router();

// ============================================
// PRIVACY SETTINGS MANAGEMENT
// ============================================

// Get trainer privacy settings
router.get('/settings/privacy', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can access this' });
    }

    // Ensure column exists
    await pool.query('ALTER TABLE trainer_privacy_settings ADD COLUMN IF NOT EXISTS show_portfolio BOOLEAN DEFAULT TRUE');

    const result = await pool.query(
      `SELECT 
        id,
        show_phone,
        show_email,
        show_photo,
        show_rating,
        show_availability,
        show_hourly_rate,
        allow_direct_messages,
        allow_profile_views,
        show_profile_in_search,
        show_reviews,
        show_instagram,
        show_facebook,
        show_linkedin,
        show_whatsapp,
        show_years_experience,
        show_professional_status,
        show_city,
        show_domain_focus,
        show_portfolio
       FROM trainer_privacy_settings
       WHERE trainer_id = $1`,
      [req.user.id]
    );

    let privacySettings = {
      showPhone: true,
      showEmail: true,
      showPhoto: true,
      showRating: true,
      showAvailability: true,
      showHourlyRate: true,
      allowDirectMessages: true,
      allowProfileViews: true,
      showProfileInSearch: true,
      showReviews: true,
      showInstagram: true,
      showFacebook: true,
      showLinkedin: true,
      showWhatsapp: true,
      showYearsExperience: true,
      showProfessionalStatus: true,
      showCity: true,
      showDomainFocus: true,
      showPortfolio: true
    };

    if (result.rows.length > 0) {
      const row = result.rows[0];
      privacySettings = {
        showPhone: row.show_phone,
        showEmail: row.show_email,
        showPhoto: row.show_photo,
        showRating: row.show_rating,
        showAvailability: row.show_availability,
        showHourlyRate: row.show_hourly_rate,
        allowDirectMessages: row.allow_direct_messages,
        allowProfileViews: row.allow_profile_views,
        showProfileInSearch: row.show_profile_in_search,
        showReviews: row.show_reviews,
        showInstagram: row.show_instagram,
        showFacebook: row.show_facebook,
        showLinkedin: row.show_linkedin,
        showWhatsapp: row.show_whatsapp,
        showYearsExperience: row.show_years_experience,
        showProfessionalStatus: row.show_professional_status,
        showCity: row.show_city,
        showDomainFocus: row.show_domain_focus,
        showPortfolio: row.show_portfolio
      };
    }

    res.json({ privacy: privacySettings });
  } catch (error) {
    console.error('Error fetching privacy settings:', error);
    res.status(500).json({ error: 'Failed to fetch privacy settings' });
  }
});

// Update trainer privacy settings
router.put('/settings/privacy', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can update privacy settings' });
    }

    const {
      showPhone = true,
      showEmail = true,
      showPhoto = true,
      showRating = true,
      showAvailability = true,
      showHourlyRate = true,
      allowDirectMessages = true,
      allowProfileViews = true,
      showProfileInSearch = true,
      showReviews = true,
      showInstagram = true,
      showFacebook = true,
      showLinkedin = true,
      showWhatsapp = true,
      showYearsExperience = true,
      showProfessionalStatus = true,
      showCity = true,
      showDomainFocus = true,
      showPortfolio = true
    } = req.body;

    // Ensure column exists
    await pool.query('ALTER TABLE trainer_privacy_settings ADD COLUMN IF NOT EXISTS show_portfolio BOOLEAN DEFAULT TRUE');

    // Check if settings exist
    const existing = await pool.query(
      'SELECT id FROM trainer_privacy_settings WHERE trainer_id = $1',
      [req.user.id]
    );

    let result;
    if (existing.rows.length > 0) {
      result = await pool.query(
        `UPDATE trainer_privacy_settings
         SET show_phone = $1,
             show_email = $2,
             show_photo = $3,
             show_rating = $4,
             show_availability = $5,
             show_hourly_rate = $6,
             allow_direct_messages = $7,
             allow_profile_views = $8,
             show_profile_in_search = $9,
             show_reviews = $10,
             show_instagram = $11,
             show_facebook = $12,
             show_linkedin = $13,
             show_whatsapp = $14,
             show_years_experience = $15,
             show_professional_status = $16,
             show_city = $17,
             show_domain_focus = $18,
             show_portfolio = $19,
             updated_at = NOW()
         WHERE trainer_id = $20
         RETURNING *`,
        [showPhone, showEmail, showPhoto, showRating, showAvailability, showHourlyRate, allowDirectMessages, allowProfileViews, showProfileInSearch, showReviews, showInstagram, showFacebook, showLinkedin, showWhatsapp, showYearsExperience, showProfessionalStatus, showCity, showDomainFocus, showPortfolio, req.user.id]
      );
    } else {
      result = await pool.query(
        `INSERT INTO trainer_privacy_settings
         (trainer_id, show_phone, show_email, show_photo, show_rating, show_availability, show_hourly_rate, allow_direct_messages, allow_profile_views, show_profile_in_search, show_reviews, show_instagram, show_facebook, show_linkedin, show_whatsapp, show_years_experience, show_professional_status, show_city, show_domain_focus, show_portfolio, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, NOW(), NOW())
         RETURNING *`,
        [req.user.id, showPhone, showEmail, showPhoto, showRating, showAvailability, showHourlyRate, allowDirectMessages, allowProfileViews, showProfileInSearch, showReviews, showInstagram, showFacebook, showLinkedin, showWhatsapp, showYearsExperience, showProfessionalStatus, showCity, showDomainFocus, showPortfolio]
      );
    }

    res.json({
      success: true,
      privacy: {
        showPhone,
        showEmail,
        showPhoto,
        showRating,
        showAvailability,
        showHourlyRate,
        allowDirectMessages,
        allowProfileViews,
        showProfileInSearch,
        showReviews,
        showYearsExperience,
        showProfessionalStatus,
        showCity,
        showDomainFocus,
        showPortfolio
      }
    });
  } catch (error) {
    console.error('Error updating privacy settings:', error);
    res.status(500).json({ error: 'Failed to update privacy settings' });
  }
});

// ============================================
// PROFILE INFORMATION MANAGEMENT
// ============================================

// Update basic trainer profile (hourly rate, availability, specialties)
router.put('/profile', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can update trainer profile' });
    }

    const {
      phone,
      phone2,
      address,
      cin,
      username,
      hourlyRate,
      availability,
      availability_date,
      specialties,
      specialties_details,
      yearsExperience,
      domainFocus,
      certifications,
      bio,
      instagram,
      facebook,
      linkedin,
      whatsapp,
      professionalStatus,
      city
    } = req.body;

    console.log('Updating trainer profile for user:', req.user.id);

    // Process specialties
    let visibleSpecialties = specialties;
    let specialtiesDetailsJson = null;

    if (specialties_details) {
      // If we have details (new format), use them to derive the visible list
      const details = Array.isArray(specialties_details) ? specialties_details : JSON.parse(specialties_details);
      specialtiesDetailsJson = JSON.stringify(details);

      // Filter visible ones for the search index
      visibleSpecialties = details
        .filter(s => s.visible)
        .map(s => s.name);
    } else if (specialties) {
      // Legacy specialties format - just use as is
      visibleSpecialties = specialties;
    }

    // Handle user table updates (phone, cin, etc.)
    const userUpdateFields = [];
    const userUpdateValues = [];
    let paramIndex = 1;

    if (phone !== undefined) {
      userUpdateFields.push(`phone = $${paramIndex++}`);
      userUpdateValues.push(phone);
    }
    if (cin !== undefined) {
      userUpdateFields.push(`cin = $${paramIndex++}`);
      userUpdateValues.push(cin);
    }

    if (userUpdateFields.length > 0) {
      userUpdateFields.push(`updated_at = NOW()`);
      userUpdateValues.push(req.user.id);

      const userUpdateQuery = `
        UPDATE users
        SET ${userUpdateFields.join(', ')}
        WHERE id = $${paramIndex}
      `;

      await pool.query(userUpdateQuery, userUpdateValues);
      console.log('Updated user table fields');
    }

    // Check if trainer profile exists
    const existingTrainer = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [req.user.id]
    );

    let result;

    if (existingTrainer.rows.length > 0) {
      // Update existing trainer profile
      result = await pool.query(
        `UPDATE trainers
        SET hourly_rate = $1,
            availability_status = $2,
            availability_date = $3,
            specialties = $4::TEXT[],
            specialties_details = $5::JSONB,
            years_experience = $6,
            domain_focus = $7,
            domaine = $7,
            certifications = $8,
            bio = $9,
            instagram = $10,
            facebook = $11,
            linkedin = $12,
            whatsapp = $13,
            address = $14,
            phone2 = $15,
            professional_status = $16,
            social_status = $16,
            city = $17,
            updated_at = NOW()
        WHERE user_id = $18
        RETURNING *`,
        [
          hourlyRate ? parseFloat(hourlyRate) : null,
          availability || null,
          availability_date || null,
          visibleSpecialties || null,
          specialtiesDetailsJson || null,
          yearsExperience || null,
          domainFocus || null,
          certifications || null,
          bio || null,
          instagram || null,
          facebook || null,
          linkedin || null,
          whatsapp || null,
          address || null,
          phone2 || null,
          professionalStatus || null,
          city || null,
          req.user.id
        ]
      );
      console.log('Updated trainer profile');
    } else {
      // Create new trainer profile
      result = await pool.query(
        `INSERT INTO trainers (user_id, hourly_rate, availability_status, availability_date, specialties, specialties_details, years_experience, domain_focus, domaine, certifications, bio, instagram, facebook, linkedin, whatsapp, address, phone2, professional_status, social_status, city, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6::JSONB, $7, $8, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $17, $18, NOW(), NOW())
        RETURNING *`,
        [
          req.user.id,
          hourlyRate ? parseFloat(hourlyRate) : null,
          availability || 'Indéfini',
          availability_date || null,
          visibleSpecialties || null,
          specialtiesDetailsJson || null,
          yearsExperience || null,
          domainFocus || null,
          certifications || null,
          bio || null,
          instagram || null,
          facebook || null,
          linkedin || null,
          whatsapp || null,
          address || null,
          phone2 || null,
          professionalStatus || null,
          city || null
        ]
      );
      console.log('Created new trainer profile');
    }

    return res.json({
      success: true,
      trainer: result.rows[0],
      message: 'Profile updated successfully'
    });

  } catch (error) {
    console.error('ERROR in PUT /profile:', error);

    try {
      const logPath = path.join(process.cwd(), 'error_log.txt');
      const logContent = `
Timestamp: ${new Date().toISOString()}
Error: ${error.message}
Stack: ${error.stack}
Request Body: ${JSON.stringify(req.body, null, 2)}
`;
      fs.writeFileSync(logPath, logContent);
      console.log('Error log written to:', logPath);
    } catch (e) {
      console.error('Failed to write error log:', e);
    }

    return res.status(500).json({
      error: 'Failed to update trainer profile',
      details: error.message
    });
  }
});

// Update extended profile information (bio, experience, etc.)
router.put('/profile/info', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can update profile info' });
    }

    const {
      bio,
      yearsExperience,
      domainFocus,
      certifications
    } = req.body;

    const result = await pool.query(
      `UPDATE trainers
       SET bio = COALESCE($1, bio),
      years_experience = COALESCE($2, years_experience),
      domain_focus = COALESCE($3, domain_focus),
      domaine = COALESCE($3, domaine),
      certifications = COALESCE($4, certifications),
      updated_at = NOW()
       WHERE user_id = $5
    RETURNING * `,
      [bio || null, yearsExperience || null, domainFocus || null, certifications || null, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer profile not found' });
    }

    res.json({
      success: true,
      trainer: result.rows[0],
      message: 'Profile information updated successfully'
    });
  } catch (error) {
    console.error('Error updating profile info:', error);
    res.status(500).json({ error: 'Failed to update profile information' });
  }
});

// Update trainer photo
router.put('/profile/photo', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can update their photo' });
    }

    const { photo } = req.body;

    if (!photo) {
      return res.status(400).json({ error: 'Photo is required' });
    }

    // Validate photo size (max 5MB base64)
    if (photo.length > 5000000) {
      return res.status(400).json({ error: 'Photo is too large (max 5MB)' });
    }

    console.log('Updating trainer photo for user:', req.user.id);

    // Update photo in trainers table
    const result = await pool.query(
      `UPDATE trainers 
       SET photo_url = $1,
      updated_at = NOW()
       WHERE user_id = $2
    RETURNING * `,
      [photo, req.user.id]
    );

    if (result.rows.length === 0) {
      // Trainer profile doesn't exist, create it with photo
      const createResult = await pool.query(
        `INSERT INTO trainers(user_id, photo_url, created_at, updated_at)
    VALUES($1, $2, NOW(), NOW())
    RETURNING * `,
        [req.user.id, photo]
      );
      return res.json({
        success: true,
        trainer: createResult.rows[0],
        message: 'Photo uploaded successfully'
      });
    }

    console.log('Photo updated successfully');
    return res.json({
      success: true,
      trainer: result.rows[0],
      message: 'Photo updated successfully'
    });

  } catch (error) {
    console.error('ERROR in PUT /profile/photo:', error);
    return res.status(500).json({
      error: 'Failed to update photo',
      message: error.message
    });
  }
});

// ============================================
// DOCUMENT MANAGEMENT
// ============================================

// Get all documents for a trainer
router.get('/profile/documents-list', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can access documents' });
    }

    // Get trainer ID from trainers table
    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [req.user.id]
    );

    if (trainerResult.rows.length === 0) {
      return res.json({ success: true, documents: [] });
    }

    const trainerId = trainerResult.rows[0].id;

    const result = await pool.query(
      `SELECT * FROM trainer_documents 
       WHERE trainer_id = $1 
       ORDER BY 
        CASE 
          WHEN type = 'cv_standard' THEN 1
          WHEN type = 'cv_malek' THEN 2
          WHEN type = 'badge_malek' THEN 3
          ELSE 4
        END,
        created_at DESC`,
      [trainerId]
    );

    res.json({ success: true, documents: result.rows });
  } catch (error) {
    console.error('Error fetching documents:', error);
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

// Upload a single document with metadata
router.post('/profile/documents/upload', authenticate, upload.single('file'), async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can upload documents' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { type, title, is_visible, is_downloadable } = req.body;

    if (!type) {
      return res.status(400).json({ error: 'Document type is required' });
    }

    // Get trainer ID from trainers table
    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [req.user.id]
    );

    if (trainerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer profile not found' });
    }

    const trainerId = trainerResult.rows[0].id;

    const filePath = `/uploads/documents/${req.file.filename}`;
    const isVisible = is_visible === 'true';
    const isDownloadable = is_downloadable === 'true';

    // If uploading a core document (cv_standard, cv_malek, badge_malek), 
    // delete existing one of that type first to keep only one active
    if (['cv_standard', 'cv_malek', 'badge_malek'].includes(type)) {
      await pool.query(
        `DELETE FROM trainer_documents WHERE trainer_id = $1 AND type = $2`,
        [trainerId, type]
      );
    }

    const result = await pool.query(
      `INSERT INTO trainer_documents 
       (trainer_id, type, title, file_url, is_visible, is_downloadable, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
       RETURNING *`,
      [trainerId, type, title || null, filePath, isVisible, isDownloadable]
    );

    res.json({
      success: true,
      document: result.rows[0],
      message: 'Document uploaded successfully'
    });

  } catch (error) {
    console.error('Error uploading document:', error);
    res.status(500).json({ error: 'Failed to upload document' });
  }
});

// Update document metadata (visibility, downloadability)
router.put('/profile/documents/:id', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can update documents' });
    }

    const { id } = req.params;
    const { is_visible, is_downloadable } = req.body;

    // Get trainer ID from trainers table
    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [req.user.id]
    );

    if (trainerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer profile not found' });
    }

    const trainerId = trainerResult.rows[0].id;

    const result = await pool.query(
      `UPDATE trainer_documents 
       SET is_visible = COALESCE($1, is_visible),
           is_downloadable = COALESCE($2, is_downloadable),
           updated_at = NOW()
       WHERE id = $3 AND trainer_id = $4
       RETURNING *`,
      [is_visible, is_downloadable, id, trainerId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Document not found' });
    }

    res.json({
      success: true,
      document: result.rows[0],
      message: 'Document updated successfully'
    });

  } catch (error) {
    console.error('Error updating document:', error);
    res.status(500).json({ error: 'Failed to update document' });
  }
});

// Delete a document
router.delete('/profile/documents/:id', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can delete documents' });
    }

    const { id } = req.params;

    // Get trainer ID from trainers table
    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [req.user.id]
    );

    if (trainerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer profile not found' });
    }

    const trainerId = trainerResult.rows[0].id;

    const result = await pool.query(
      `DELETE FROM trainer_documents 
       WHERE id = $1 AND trainer_id = $2
       RETURNING *`,
      [id, trainerId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Optionally delete file from filesystem here
    // const filePath = path.join(process.cwd(), result.rows[0].file_url);
    // if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    res.json({
      success: true,
      message: 'Document deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({ error: 'Failed to delete document' });
  }
});

// Get profile completion and handle reward
router.get('/profile/completion', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer') {
      return res.status(403).json({ error: 'Only trainers can access this' });
    }

    // Ensure reward column exists
    await pool.query('ALTER TABLE trainers ADD COLUMN IF NOT EXISTS profile_reward_claimed BOOLEAN DEFAULT FALSE');

    // Get user and trainer data
    const trainerResult = await pool.query(`
      SELECT t.*, u.phone, u.cin 
      FROM trainers t 
      JOIN users u ON t.user_id = u.id 
      WHERE t.user_id = $1
    `, [req.user.id]);

    if (trainerResult.rows.length === 0) {
      return res.json({ completion: 0, rewardGranted: false, credits: 0, isClaimed: false });
    }

    const trainer = trainerResult.rows[0];

    // Get documents count to see if CV uploaded
    const docsResult = await pool.query('SELECT COUNT(*) FROM trainer_documents WHERE trainer_id = $1', [trainer.id]);
    const hasDocuments = parseInt(docsResult.rows[0].count) > 0;

    let percentage = 0;
    const missing = [];

    // Calculation Breakdown (100% total):
    // 1. Photo (20%)
    if (trainer.photo_url) percentage += 20;
    else missing.push('Ajouter une photo de profil (+20%)');

    // 2. Bio (10%)
    if (trainer.bio && trainer.bio.trim() !== '') percentage += 10;
    else missing.push('Rédiger une biographie (+10%)');

    // 3. Specialties & Domain (20%)
    if (trainer.domaine && trainer.specialties && trainer.specialties.length > 0) percentage += 20;
    else missing.push('Définir votre domaine et spécialités (+20%)');

    // 4. Contact/Address details (Phone, City) (20%)
    if (trainer.phone && trainer.city) percentage += 20;
    else missing.push('Renseigner votre téléphone et ville (+20%)');

    // 5. Hourly Rate & Availability (10%)
    if (trainer.hourly_rate && trainer.availability_status) percentage += 10;
    else missing.push('Définir votre tarif et disponibilité (+10%)');

    // 6. Documents (20%)
    if (hasDocuments) percentage += 20;
    else missing.push('Uploader un document ou CV (+20%)');

    // Cap at 100
    if (percentage > 100) percentage = 100;

    let rewardGranted = false;
    let credits = trainer.credits || 0;

    if (percentage === 100 && !trainer.profile_reward_claimed) {
      // Award 100 credits
      await pool.query(`
        UPDATE trainers 
        SET credits = credits + 100, profile_reward_claimed = TRUE 
        WHERE id = $1
      `, [trainer.id]);
      
      credits += 100;
      rewardGranted = true;
      console.log(`[REWARD] Triggered 100 profile completion credits for Trainer ${trainer.id}`);
    }

    res.json({
      completion: percentage,
      rewardGranted,
      credits,
      isClaimed: trainer.profile_reward_claimed || rewardGranted,
      missingFields: missing
    });

  } catch (error) {
    console.error('Error fetching profile completion:', error);
    res.status(500).json({ error: 'Failed to calc profile completion' });
  }
});

// Get trainer profile
router.get('/profile', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can access this' });
    }

    // Join with users table to get user fields
    // Note: t.* includes phone2, address, etc. from trainers table
    const result = await pool.query(
      `SELECT t.*, u.email, u.first_name, u.last_name, u.phone as user_phone, u.cin as user_cin
       FROM trainers t
       JOIN users u ON t.user_id = u.id
       WHERE t.user_id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      // Return empty trainer profile with user data
      // Only select columns that actually exist in users table
      const userResult = await pool.query(
        'SELECT phone, cin, email, first_name, last_name FROM users WHERE id = $1',
        [req.user.id]
      );

      const userData = userResult.rows[0];

      return res.json({
        trainer: {
          user_id: req.user.id,
          phone: userData.phone,
          cin: userData.cin,
          email: userData.email,
          first_name: userData.first_name,
          last_name: userData.last_name,
          // Initialize other fields that would normally come from trainers table
          phone2: null,
          address: null,
          username: null, // or construct from first/last name if needed
          bio: null
        }
      });
    }

    console.log('GET /profile result:', result.rows[0]);
    res.json({ trainer: result.rows[0] });
  } catch (error) {
    console.error('Error fetching trainer profile:', error);
    res.status(500).json({ error: 'Failed to fetch trainer profile' });
  }
});

// Submit domain suggestions
router.post('/domain-suggestions', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can submit domain suggestions' });
    }

    const { domains } = req.body;

    if (!domains || !domains.trim()) {
      return res.status(400).json({ error: 'Domain text is required' });
    }

    // Create table if doesn't exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS domain_suggestions(
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        domain VARCHAR(255) NOT NULL,
        status VARCHAR(50) DEFAULT 'pending',
        admin_feedback TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const domainList = domains.split(/,|\n/).map(d => d.trim()).filter(d => d);

    const results = await Promise.all(
      domainList.map(domain =>
        pool.query(
          `INSERT INTO domain_suggestions(user_id, domain, status, created_at)
    VALUES($1, $2, 'pending', NOW())
    RETURNING * `,
          [req.user.id, domain]
        )
      )
    );

    res.status(201).json({
      suggestions: results.map(r => r.rows[0]),
      count: results.length
    });
  } catch (error) {
    console.error('Error submitting domain suggestions:', error);
    res.status(500).json({ error: 'Failed to submit suggestions' });
  }
});

// Get trainer's domain suggestions
router.get('/domain-suggestions', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can view domain suggestions' });
    }

    const result = await pool.query(
      `SELECT id, domain, status, created_at, admin_feedback
       FROM domain_suggestions
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json({ suggestions: result.rows || [] });
  } catch (error) {
    console.error('Error fetching domain suggestions:', error);
    res.status(500).json({ error: 'Failed to fetch suggestions' });
  }
});

// ============================================
// REVIEWS & RATINGS MANAGEMENT
// ============================================

// Get all reviews for a trainer
router.get('/reviews', authenticate, async (req, res) => {
  try {
    console.log('📝 [Reviews] Request from user:', req.user.id, 'Role:', req.user.role);

    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      console.log('❌ [Reviews] User is not a trainer');
      return res.status(403).json({ error: 'Only trainers can view their reviews' });
    }

    console.log('🔍 [Reviews] Fetching reviews for trainer:', req.user.id);
    const result = await pool.query(
      `SELECT
    id,
      rating,
      comment,
      author_name,
      company_name,
      created_at
       FROM reviews
       WHERE trainer_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    console.log('✅ [Reviews] Found', result.rows.length, 'reviews');

    // Calculate average rating
    const avgResult = await pool.query(
      `SELECT AVG(rating):: DECIMAL(3, 2) as average_rating, COUNT(*) as total_reviews
       FROM reviews
       WHERE trainer_id = $1`,
      [req.user.id]
    );

    const averageRating = avgResult.rows[0].average_rating || 0;
    const totalReviews = avgResult.rows[0].total_reviews || 0;

    console.log('📊 [Reviews] Average rating:', averageRating, 'Total reviews:', totalReviews);

    res.json({
      success: true,
      reviews: result.rows || [],
      averageRating: parseFloat(averageRating),
      totalReviews: parseInt(totalReviews),
      fiveStarCount: result.rows.filter(r => r.rating === 5).length,
      fourPlusCount: result.rows.filter(r => r.rating >= 4).length
    });
  } catch (error) {
    console.error('❌ [Reviews] Error fetching reviews:', error.message);
    console.error('❌ [Reviews] Full error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch reviews' });
  }
});

// Get public reviews for a trainer (read-only, for trainers' public profile view)
router.get('/reviews/public/:trainerId', async (req, res) => {
  try {
    const { trainerId } = req.params;

    const result = await pool.query(
      `SELECT
    id,
      rating,
      comment,
      author_name,
      company_name,
      created_at
       FROM reviews
       WHERE trainer_id = $1
       ORDER BY created_at DESC`,
      [trainerId]
    );

    // Calculate average rating
    const avgResult = await pool.query(
      `SELECT AVG(rating):: DECIMAL(3, 2) as average_rating, COUNT(*) as total_reviews
       FROM reviews
       WHERE trainer_id = $1`,
      [trainerId]
    );

    const averageRating = avgResult.rows[0].average_rating || 0;
    const totalReviews = avgResult.rows[0].total_reviews || 0;

    res.json({
      success: true,
      reviews: result.rows || [],
      averageRating: parseFloat(averageRating),
      totalReviews: parseInt(totalReviews),
      fiveStarCount: result.rows.filter(r => r.rating === 5).length,
      fourPlusCount: result.rows.filter(r => r.rating >= 4).length
    });
  } catch (error) {
    console.error('Error fetching public reviews:', error);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

// Add a review for a trainer (companies/students leave reviews)
router.post('/reviews/add', authenticate, async (req, res) => {
  try {
    const { trainerId, rating, comment, companyName, authorName } = req.body;

    if (!trainerId || !rating || !comment) {
      return res.status(400).json({ error: 'Missing required fields: trainerId, rating, comment' });
    }

    if (rating < 0 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 0 and 5' });
    }

    const result = await pool.query(
      `INSERT INTO reviews
      (trainer_id, company_id, user_id, rating, comment, author_name, company_name, created_at, updated_at)
    VALUES($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
    RETURNING * `,
      [
        trainerId,
        req.user.role === 'company' ? null : null,
        req.user.id,
        rating,
        comment,
        authorName || req.user.firstName || 'Anonymous',
        companyName || 'Unknown Company'
      ]
    );

    res.status(201).json({
      success: true,
      review: result.rows[0]
    });
  } catch (error) {
    console.error('Error adding review:', error);
    res.status(500).json({ error: 'Failed to add review' });
  }
});

// ============================================
// AVAILABILITY MANAGEMENT
// ============================================

// Get trainer's availabilities for current/specified month
router.get('/availabilities', authenticate, async (req, res) => {
  try {
    console.log('📅 [Availability] GET request from trainer:', req.user.id);

    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can access availabilities' });
    }

    const { month, year } = req.query;
    let dateFilter = '';
    const params = [req.user.id];

    if (month !== undefined && year !== undefined) {
      const startDate = new Date(parseInt(year), parseInt(month), 1);
      const endDate = new Date(parseInt(year), parseInt(month) + 1, 0);

      dateFilter = ' AND date >= $2 AND date <= $3';
      params.push(startDate.toISOString().split('T')[0]);
      params.push(endDate.toISOString().split('T')[0]);
    }

    const result = await pool.query(
      `SELECT id, to_char(date, 'YYYY-MM-DD') as date, available, created_at, updated_at
       FROM trainer_availabilities
       WHERE trainer_id = $1 ${dateFilter}
       ORDER BY date ASC`,
      params
    );

    console.log('✅ [Availability] Found', result.rows.length, 'availabilities');

    res.json({
      success: true,
      availabilities: result.rows.map(row => ({
        id: row.id,
        date: row.date,
        available: row.available
      }))
    });
  } catch (error) {
    console.error('❌ [Availability] Error fetching availabilities:', error.message);
    res.status(500).json({ error: 'Failed to fetch availabilities' });
  }
});

// Save/update trainer's availabilities (bulk update)
router.post('/availabilities', authenticate, async (req, res) => {
  try {
    console.log('📅 [Availability] POST request from trainer:', req.user.id);

    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can update availabilities' });
    }

    const { availabilities } = req.body;

    if (!Array.isArray(availabilities)) {
      return res.status(400).json({ error: 'Availabilities must be an array' });
    }

    console.log('💾 [Availability] Saving', availabilities.length, 'availability records');

    // Use transaction for bulk update
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      let savedCount = 0;
      for (const avail of availabilities) {
        const { date, available } = avail;

        if (!date) {
          console.warn('⚠️ [Availability] Skipping entry with missing date');
          continue;
        }

        // Upsert: insert or update
        await client.query(
          `INSERT INTO trainer_availabilities(trainer_id, date, available, created_at, updated_at)
    VALUES($1, $2, $3, NOW(), NOW())
           ON CONFLICT(trainer_id, date) 
           DO UPDATE SET available = $3, updated_at = NOW()`,
          [req.user.id, date, available === true]
        );

        savedCount++;
      }

      await client.query('COMMIT');

      console.log('✅ [Availability] Successfully saved', savedCount, 'records');

      // Auto-compute general availability status from calendar data
      const futureAvailabilities = await pool.query(
        `SELECT date, available FROM trainer_availabilities 
         WHERE trainer_id = $1 AND date >= CURRENT_DATE
         ORDER BY date ASC`,
        [req.user.id]
      );

      let computedStatus = 'Indéfini';
      if (futureAvailabilities.rows.length > 0) {
        const availableDates = futureAvailabilities.rows.filter(r => r.available === true);
        const unavailableDates = futureAvailabilities.rows.filter(r => r.available === false);

        if (availableDates.length > 0 && unavailableDates.length === 0) {
          // Only available dates
          computedStatus = 'Disponible';
        } else if (availableDates.length > 0 && unavailableDates.length > 0) {
          // Mix of available and unavailable dates
          computedStatus = 'Partiellement défini';
        } else {
          // Only unavailable dates or no dates marked available
          computedStatus = 'Indisponible';
        }
      }

      // Update trainer's general availability status
      await pool.query(
        `UPDATE trainers 
         SET availability_status = $1, updated_at = NOW() 
         WHERE user_id = $2`,
        [computedStatus, req.user.id]
      );

      console.log('🔄 [Availability] Auto-computed status:', computedStatus);

      res.json({
        success: true,
        message: `${savedCount} availabilities saved successfully`,
        savedCount,
        computedStatus
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('❌ [Availability] Error saving availabilities:', error.message);
    res.status(500).json({ error: 'Failed to save availabilities' });
  }
});

// Delete availability for specific date
router.delete('/availabilities/:date', authenticate, async (req, res) => {
  try {
    console.log('📅 [Availability] DELETE request from trainer:', req.user.id);

    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can delete availabilities' });
    }

    const { date } = req.params;

    if (!date) {
      return res.status(400).json({ error: 'Date is required' });
    }

    const result = await pool.query(
      `DELETE FROM trainer_availabilities
       WHERE trainer_id = $1 AND date = $2
    RETURNING * `,
      [req.user.id, date]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Availability not found' });
    }

    console.log('✅ [Availability] Deleted availability for', date);

    // Auto-compute general availability status after deletion
    const futureAvailabilities = await pool.query(
      `SELECT date, available FROM trainer_availabilities 
       WHERE trainer_id = $1 AND date >= CURRENT_DATE
       ORDER BY date ASC`,
      [req.user.id]
    );

    let computedStatus = 'undefined';
    if (futureAvailabilities.rows.length > 0) {
      const availableDates = futureAvailabilities.rows.filter(r => r.available === true);
      const unavailableDates = futureAvailabilities.rows.filter(r => r.available === false);

      if (availableDates.length > 0 && unavailableDates.length === 0) {
        computedStatus = 'available';
      } else if (availableDates.length > 0 && unavailableDates.length > 0) {
        computedStatus = 'busy';
      } else {
        computedStatus = 'unavailable';
      }
    }

    await pool.query(
      `UPDATE trainers 
       SET availability_status = $1, updated_at = NOW() 
       WHERE user_id = $2`,
      [computedStatus, req.user.id]
    );

    console.log('🔄 [Availability] Auto-computed status after deletion:', computedStatus);

    res.json({
      success: true,
      message: 'Availability deleted successfully',
      deleted: result.rows[0],
      computedStatus
    });
  } catch (error) {
    console.error('❌ [Availability] Error deleting availability:', error.message);
    res.status(500).json({ error: 'Failed to delete availability' });
  }
});

// ============================================
// PRICING MANAGEMENT
// ============================================

// Get trainer's pricing
router.get('/pricing', authenticate, async (req, res) => {
  try {
    console.log('💰 [Pricing] GET request from trainer:', req.user.id);

    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can access this' });
    }

    // Check if trainers table has pricing fields
    const result = await pool.query(
      `SELECT
    id,
      daily_rate,
      hourly_rate,
      custom_offers,
      show_pricing_publicly
       FROM trainers
       WHERE user_id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      // Create default entry if trainer doesn't exist
      const createResult = await pool.query(
        `INSERT INTO trainers(user_id, created_at, updated_at)
    VALUES($1, NOW(), NOW())
         RETURNING id, daily_rate, hourly_rate, custom_offers, show_pricing_publicly`,
        [req.user.id]
      );

      return res.json({
        success: true,
        pricing: {
          daily_rate: null,
          hourly_rate: null,
          custom_offers: null,
          show_publicly: false
        }
      });
    }

    const trainer = result.rows[0];
    console.log('✅ [Pricing] Found pricing for trainer:', req.user.id);

    res.json({
      success: true,
      pricing: {
        daily_rate: trainer.daily_rate,
        hourly_rate: trainer.hourly_rate,
        custom_offers: trainer.custom_offers,
        show_publicly: trainer.show_pricing_publicly || false
      }
    });
  } catch (error) {
    console.error('❌ [Pricing] Error fetching pricing:', error.message);
    res.status(500).json({ error: 'Failed to fetch pricing' });
  }
});

// Save trainer's pricing
router.post('/pricing', authenticate, async (req, res) => {
  try {
    console.log('💾 [Pricing] POST request from trainer:', req.user.id);

    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can update pricing' });
    }

    const { dailyRate, hourlyRate, customOffers, showPublicly } = req.body;

    console.log('📝 [Pricing] Received data:', { dailyRate, hourlyRate, customOffers, showPublicly });

    // Validate numeric values
    if (dailyRate !== null && dailyRate !== undefined && isNaN(parseFloat(dailyRate))) {
      return res.status(400).json({ error: 'Daily rate must be a valid number' });
    }

    if (hourlyRate !== null && hourlyRate !== undefined && isNaN(parseFloat(hourlyRate))) {
      return res.status(400).json({ error: 'Hourly rate must be a valid number' });
    }

    // Update or insert trainer pricing
    const result = await pool.query(
      `UPDATE trainers 
       SET daily_rate = $1,
      hourly_rate = $2,
      custom_offers = $3,
      show_pricing_publicly = $4,
      updated_at = NOW()
       WHERE user_id = $5
       RETURNING id, daily_rate, hourly_rate, custom_offers, show_pricing_publicly`,
      [
        dailyRate || null,
        hourlyRate || null,
        customOffers || null,
        showPublicly || false,
        req.user.id
      ]
    );

    if (result.rows.length === 0) {
      // Trainer doesn't exist, create new entry
      const createResult = await pool.query(
        `INSERT INTO trainers(user_id, daily_rate, hourly_rate, custom_offers, show_pricing_publicly, created_at, updated_at)
    VALUES($1, $2, $3, $4, $5, NOW(), NOW())
         RETURNING id, daily_rate, hourly_rate, custom_offers, show_pricing_publicly`,
        [req.user.id, dailyRate || null, hourlyRate || null, customOffers || null, showPublicly || false]
      );

      const trainer = createResult.rows[0];
      console.log('✅ [Pricing] Created new pricing entry');

      return res.json({
        success: true,
        pricing: {
          daily_rate: trainer.daily_rate,
          hourly_rate: trainer.hourly_rate,
          custom_offers: trainer.custom_offers,
          show_publicly: trainer.show_pricing_publicly
        }
      });
    }

    const trainer = result.rows[0];
    console.log('✅ [Pricing] Updated pricing successfully');

    res.json({
      success: true,
      pricing: {
        daily_rate: trainer.daily_rate,
        hourly_rate: trainer.hourly_rate,
        custom_offers: trainer.custom_offers,
        show_publicly: trainer.show_pricing_publicly
      }
    });
  } catch (error) {
    console.error('❌ [Pricing] Error saving pricing:', error.message);
    res.status(500).json({ error: 'Failed to save pricing' });
  }
});

// Get trainer's pricing (public view)
router.get('/pricing/public/:trainerId', async (req, res) => {
  try {
    const { trainerId } = req.params;

    const result = await pool.query(
      `SELECT
    daily_rate,
      hourly_rate,
      custom_offers,
      show_pricing_publicly
       FROM trainers
       WHERE user_id = $1`,
      [trainerId]
    );

    if (result.rows.length === 0 || !result.rows[0].show_pricing_publicly) {
      return res.json({
        success: true,
        pricing: null,
        message: 'Pricing is not publicly visible'
      });
    }

    const trainer = result.rows[0];

    res.json({
      success: true,
      pricing: {
        daily_rate: trainer.daily_rate,
        hourly_rate: trainer.hourly_rate,
        custom_offers: trainer.custom_offers
      }
    });
  } catch (error) {
    console.error('❌ [Pricing] Error fetching public pricing:', error.message);
    res.status(500).json({ error: 'Failed to fetch pricing' });
  }
});

// ============================================
// DASHBOARD METRICS
// ============================================

// Get trainer dashboard metrics
router.get('/dashboard/metrics', authenticate, async (req, res) => {
  try {
    console.log('📊 [Dashboard] GET metrics request from trainer:', req.user.id);

    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can access metrics' });
    }

    // Get profile views count
    const viewsResult = await pool.query(
      `SELECT COUNT(*) as count FROM profile_views WHERE viewed_id = $1`,
      [req.user.id]
    );
    const profileViews = parseInt(viewsResult.rows[0].count) || 0;

    // Get CV downloads count (from trainers table)
    const trainerResult = await pool.query(
      `SELECT cv_downloads FROM trainers WHERE user_id = $1`,
      [req.user.id]
    );
    const cvDownloads = trainerResult.rows.length > 0 ? (parseInt(trainerResult.rows[0].cv_downloads) || 0) : 0;

    // Get pending invitations count
    const invitationsResult = await pool.query(
      `SELECT COUNT(*) as count FROM invitations 
       WHERE receiver_id = $1 AND status IN ('sent', 'viewed')`,
      [req.user.id]
    );
    const pendingInvitations = parseInt(invitationsResult.rows[0].count) || 0;

    // Get companies visited count (unique companies from interactions)
    // Join with companies table to get company info from invitations
    const companiesResult = await pool.query(
      `SELECT COUNT(DISTINCT c.id) as count 
       FROM invitations i
       JOIN users u ON i.sender_id = u.id
       JOIN companies c ON u.id = c.user_id
       WHERE i.receiver_id = $1`,
      [req.user.id]
    );
    const companiesVisited = parseInt(companiesResult.rows[0].count) || 0;

    console.log('✅ [Dashboard] Metrics retrieved:', { profileViews, cvDownloads, pendingInvitations, companiesVisited });

    res.json({
      success: true,
      metrics: {
        profileViews,
        cvDownloads,
        pendingInvitations,
        companiesVisited
      }
    });
  } catch (error) {
    console.error('❌ [Dashboard] Error fetching metrics:', error.message);
    res.status(500).json({ error: 'Failed to fetch metrics' });
  }
});


// ============================================
// PORTFOLIO MANAGEMENT
// ============================================

// Get trainer portfolio projects
router.get('/profile/portfolio', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can access portfolio' });
    }

    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [req.user.id]
    );

    if (trainerResult.rows.length === 0) {
      return res.json({ success: true, projects: [] });
    }

    const trainerId = trainerResult.rows[0].id;

    const result = await pool.query(
      `SELECT * FROM trainer_portfolio_projects 
       WHERE trainer_id = $1 
       ORDER BY year DESC, created_at DESC`,
      [trainerId]
    );

    res.json({ success: true, projects: result.rows });
  } catch (error) {
    console.error('Error fetching portfolio:', error);
    res.status(500).json({ error: 'Failed to fetch portfolio projects' });
  }
});

// Create new portfolio project
router.post('/profile/portfolio', authenticate, upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'readme', maxCount: 1 },
  { name: 'video', maxCount: 1 }
]), async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can create portfolio projects' });
    }

    const { title, year, description, tags } = req.body;
    let tagsArray = [];
    if (tags) {
      tagsArray = typeof tags === 'string' ? tags.split(',').map(t => t.trim()) : tags;
    }

    // Get trainer ID
    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [req.user.id]
    );

    if (trainerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer profile not found' });
    }

    const trainerId = trainerResult.rows[0].id;
    let imageUrl = null;
    let readmeUrl = null;
    let videoUrl = null;

    if (req.files['image']) imageUrl = `/uploads/documents/${req.files['image'][0].filename}`;
    if (req.files['readme']) readmeUrl = `/uploads/documents/${req.files['readme'][0].filename}`;
    if (req.files['video']) videoUrl = `/uploads/documents/${req.files['video'][0].filename}`;

    const result = await pool.query(
      `INSERT INTO trainer_portfolio_projects 
       (trainer_id, title, year, description, tags, image_url, readme_url, video_url, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
       RETURNING *`,
      [trainerId, title, year ? parseInt(year) : null, description, tagsArray, imageUrl, readmeUrl, videoUrl]
    );

    res.json({
      success: true,
      project: result.rows[0],
      message: 'Project created successfully'
    });
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

// Update portfolio project
router.put('/profile/portfolio/:id', authenticate, upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'readme', maxCount: 1 },
  { name: 'video', maxCount: 1 }
]), async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can update portfolio projects' });
    }

    const { id } = req.params;
    const { title, year, description, tags } = req.body;

    // Get trainer ID
    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [req.user.id]
    );

    if (trainerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer profile not found' });
    }

    const trainerId = trainerResult.rows[0].id;

    // Build update query dynamically
    let updateFields = [];
    let updateValues = [];
    let paramIndex = 1;

    if (title !== undefined) {
      updateFields.push(`title = $${paramIndex++}`);
      updateValues.push(title);
    }
    if (year !== undefined) {
      updateFields.push(`year = $${paramIndex++}`);
      updateValues.push(parseInt(year));
    }
    if (description !== undefined) {
      updateFields.push(`description = $${paramIndex++}`);
      updateValues.push(description);
    }
    if (tags !== undefined) {
      let tagsArray = typeof tags === 'string' ? tags.split(',').map(t => t.trim()) : tags;
      updateFields.push(`tags = $${paramIndex++}`);
      updateValues.push(tagsArray);
    }

    // Handle files
    if (req.files) {
      if (req.files['image']) {
        updateFields.push(`image_url = $${paramIndex++}`);
        updateValues.push(`/uploads/documents/${req.files['image'][0].filename}`);
      }
      if (req.files['readme']) {
        updateFields.push(`readme_url = $${paramIndex++}`);
        updateValues.push(`/uploads/documents/${req.files['readme'][0].filename}`);
      }
      if (req.files['video']) {
        updateFields.push(`video_url = $${paramIndex++}`);
        updateValues.push(`/uploads/documents/${req.files['video'][0].filename}`);
      }
    }

    updateFields.push(`updated_at = NOW()`);

    // Add ID and trainerId to constraints
    updateValues.push(id);
    updateValues.push(trainerId);

    const query = `
      UPDATE trainer_portfolio_projects
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex++} AND trainer_id = $${paramIndex++}
      RETURNING *
    `;

    const result = await pool.query(query, updateValues);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json({
      success: true,
      project: result.rows[0],
      message: 'Project updated successfully'
    });

  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({ error: 'Failed to update project' });
  }
});

// Delete portfolio project
router.delete('/profile/portfolio/:id', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers can delete portfolio projects' });
    }

    const { id } = req.params;

    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [req.user.id]
    );

    if (trainerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer profile not found' });
    }

    const trainerId = trainerResult.rows[0].id;

    const result = await pool.query(
      `DELETE FROM trainer_portfolio_projects 
       WHERE id = $1 AND trainer_id = $2
       RETURNING *`,
      [id, trainerId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json({
      success: true,
      message: 'Project deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

export default router;
