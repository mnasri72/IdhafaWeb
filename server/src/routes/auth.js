import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import pool from '../config/database.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.js';
import { sendVerificationCode, verifyCode, clearVerification } from '../utils/emailService.js';
import { resizeBase64Image } from '../utils/imageResizer.js';
import { sendWhatsAppOTP, verifyWhatsAppOTP, clearWhatsAppOTP } from '../utils/whatsappService.js';

const router = express.Router();

// Register
router.post('/register', optionalAuthenticate,
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('role').isIn(['student', 'company', 'trainer', 'organisme']),
    body('firstName').trim().notEmpty().isLength({ max: 100 }).withMessage('First name must be at most 100 characters'),
    body('lastName').trim().notEmpty().isLength({ max: 100 }).withMessage('Last name must be at most 100 characters'),
    body('phone').optional().isLength({ max: 20 }).withMessage('Phone must be at most 20 characters'),
    body('cin').optional().isLength({ max: 20 }).withMessage('CIN must be at most 20 characters'),
    body('domaine').optional().isLength({ max: 255 }).withMessage('Domain must be at most 255 characters'),
    body('nationality').optional().isLength({ max: 100 }).withMessage('Nationality must be at most 100 characters')
  ],
  async (req, res) => {
    try {
      console.log('Register endpoint called with body:', req.body);
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        console.log('Validation errors:', JSON.stringify(errors.array(), null, 2));
        return res.status(400).json({
          errors: errors.array(),
          message: errors.array().map(e => `${e.path}: ${e.msg}`).join(', ')
        });
      }

      const { email, password, role, firstName, lastName, phone, cin, emailVerified, nationality } = req.body;
      console.log('Extracted data:', { email, role, firstName, lastName, phone, cin, emailVerified });

      // Email verification required for trainers and companies, optional for students
      // EXCEPT when created by an admin
      const isAdminCreating = req.user?.role === 'admin';

      if (!emailVerified && !isAdminCreating) {
        console.log('Email not verified and not created by admin');
        return res.status(400).json({ error: 'Email must be verified before registration' });
      }

      const isActuallyVerified = emailVerified || isAdminCreating;
      console.log('Verification status:', { provided: emailVerified, isAdminCreating, final: isActuallyVerified });
      console.log('Email verified');

      // Check if user exists
      console.log('Checking if user exists for email:', email);
      const userExists = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
      console.log('User exists query result:', userExists.rows.length, 'rows found');
      if (userExists.rows.length > 0) {
        console.log('User already exists with ID:', userExists.rows[0].id);
        return res.status(400).json({ error: 'Email already registered' });
      }
      console.log('User does not exist, proceeding');

      // Check if phone number is already registered (unique phone enforcement)
      if (phone && phone.trim()) {
        console.log('Checking if phone number is already registered:', phone);
        const phoneExists = await pool.query('SELECT id FROM users WHERE phone = $1', [phone.trim()]);
        if (phoneExists.rows.length > 0) {
          console.log('Phone number already registered for user ID:', phoneExists.rows[0].id);
          return res.status(400).json({ error: 'Ce numéro de téléphone est déjà utilisé pour un autre compte' });
        }
        console.log('Phone number not registered, proceeding');
      }

      // Validate field lengths before database operations
      const fieldValidations = [
        { field: 'firstName', value: firstName, max: 100 },
        { field: 'lastName', value: lastName, max: 100 },
        { field: 'phone', value: phone, max: 20 },
        { field: 'cin', value: cin, max: 20 },
        { field: 'domaine', value: req.body.domaine, max: 255 },
        { field: 'nationality', value: nationality, max: 100 }
      ];

      for (const validation of fieldValidations) {
        if (validation.value && validation.value.length > validation.max) {
          console.error(`❌ Field ${validation.field} exceeds max length of ${validation.max} characters`);
          return res.status(400).json({
            error: `${validation.field} field is too long (maximum ${validation.max} characters)`
          });
        }
      }

      // Update users table role constraint to include 'organisme' (must be before INSERT)
      try {
        await pool.query('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check');
        await pool.query("ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('student', 'company', 'trainer', 'admin', 'organisme'))");
      } catch (constraintError) {
        console.warn('Users table constraint update error:', constraintError.message);
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Handle Referral Logic
      const { referralCode } = req.body;
      let referrerUserId = null;
      let referredByTrainerId = null;

      if (referralCode) {
        // Check if it's a company referral code (REF-XXXX)
        if (referralCode.startsWith('REF-')) {
          const referrerRes = await pool.query('SELECT user_id FROM companies WHERE referral_code = $1', [referralCode]);
          if (referrerRes.rows.length > 0) {
            referrerUserId = referrerRes.rows[0].user_id;
            console.log(`User invited by company user ${referrerUserId}`);
          }
        }
        // Check if it's a trainer referral code (TRN-XXXX)
        else if (referralCode.startsWith('TRN-')) {
          const referrerRes = await pool.query('SELECT id, user_id FROM trainers WHERE referral_code = $1', [referralCode]);
          if (referrerRes.rows.length > 0) {
            referrerUserId = referrerRes.rows[0].user_id;
            referredByTrainerId = referrerRes.rows[0].id;
            console.log(`User invited by trainer ${referredByTrainerId} (user ${referrerUserId})`);
          }
        }
      }

      // Insert user with is_verified = TRUE since email is already verified
      // Auto-approve trainers and companies on registration (since email is verified)
      const isAutoApproved = role !== 'student';
      console.log('Inserting user into database...');
      const result = await pool.query(
        `INSERT INTO users (email, password, role, first_name, last_name, phone, cin, is_verified, is_approved, referred_by, nationality)
         VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, $8, $9, $10)
         RETURNING id, email, role, first_name, last_name`,
        [email, hashedPassword, role, firstName, lastName, phone, cin, isActuallyVerified, referredByTrainerId || referrerUserId, nationality]
      );

      const user = result.rows[0];

      // Award Referral Credits if applicable
      if (referrerUserId) {
        try {
          // Find referrer details
          const referrerUserRes = await pool.query('SELECT role FROM users WHERE id = $1', [referrerUserId]);
          if (referrerUserRes.rows.length > 0) {
            const referrerRole = referrerUserRes.rows[0].role;
            if (referrerRole === 'company') {
              const compRes = await pool.query('SELECT id FROM companies WHERE user_id = $1', [referrerUserId]);
              if (compRes.rows.length > 0) {
                const compId = compRes.rows[0].id;
                await pool.query('UPDATE companies SET credits = COALESCE(credits, 0) + 10 WHERE id = $1', [compId]);
                await pool.query(
                  `INSERT INTO credit_transactions (company_id, amount, description) 
                   VALUES ($1, 10, $2)`,
                  [compId, `Parrainage: ${user.first_name} ${user.last_name}`]
                );
                console.log('Company referral credits awarded');
              }
            } else if (referrerRole === 'trainer') {
              const trainRes = await pool.query('SELECT id FROM trainers WHERE user_id = $1', [referrerUserId]);
              if (trainRes.rows.length > 0) {
                const trainId = trainRes.rows[0].id;
                await pool.query('UPDATE trainers SET credits = COALESCE(credits, 0) + 10 WHERE id = $1', [trainId]);
                await pool.query(
                  `INSERT INTO credit_transactions (trainer_id, amount, description) 
                   VALUES ($1, 10, $2)`,
                  [trainId, `Parrainage: ${user.first_name} ${user.last_name}`]
                );
                console.log('Trainer referral credits awarded');
              }
            }
          }
        } catch (e) {
          console.error('Failed to award referral credits:', e);
        }
      }

      // Ensure organismes table exists
      try {
        await pool.query(`
          CREATE TABLE IF NOT EXISTS organismes (
            id SERIAL PRIMARY KEY,
            user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            organisme_name VARCHAR(255) NOT NULL,
            fiscal_id VARCHAR(50),
            logo_url VARCHAR(500),
            domain VARCHAR(255),
            address VARCHAR(500),
            phone VARCHAR(20),
            email VARCHAR(255),
            website VARCHAR(255),
            referral_code VARCHAR(50) UNIQUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          )
        `);
      } catch (tableError) {
        console.warn('Organismes table creation error:', tableError.message);
      }

      console.log('User created with ID:', user.id);

      // Create role-specific profile
      if (role === 'student') {
        console.log('Creating student profile...');
        await pool.query('INSERT INTO students (user_id) VALUES ($1)', [user.id]);
        console.log('Student profile created');
      } else if (role === 'trainer') {
        console.log('Creating trainer profile...');
        const { photo, domaine, motsCles } = req.body;
        console.log('Trainer data:', { domaine, motsCles: motsCles?.length, photoSize: photo ? `${photo.length} bytes` : 'null' });

        // Validate domaine length
        if (domaine && domaine.length > 255) {
          return res.status(400).json({ error: 'Domaine field is too long (maximum 255 characters)' });
        }

        // Validate keywords length
        if (Array.isArray(motsCles) && motsCles.length > 0) {
          for (let i = 0; i < motsCles.length; i++) {
            const keyword = motsCles[i];
            if (keyword && keyword.length > 100) {
              return res.status(400).json({ error: `Keyword "${keyword}" is too long (maximum 100 characters)` });
            }
          }
        }

        // Resize photo if provided
        let resizedPhoto = null;
        if (photo) {
          try {
            resizedPhoto = await resizeBase64Image(photo, 400, 400);
            console.log('Photo resized successfully during registration');
          } catch (error) {
            console.error('Photo resize error during registration:', error);
            // If resize fails, use original photo
            resizedPhoto = photo;
          }
        }

        // Convert motsCles array to PostgreSQL array format
        const mots_cles_array = Array.isArray(motsCles) && motsCles.length > 0 ? motsCles : null;

        // Generate referral code for new trainer
        const trainerReferralCode = 'TRN-' + Math.random().toString(36).substr(2, 6).toUpperCase();

        // Ensure referral columns exist in trainers table
        try {
          await pool.query('ALTER TABLE trainers ADD COLUMN IF NOT EXISTS referral_code VARCHAR(50) UNIQUE');
          await pool.query('ALTER TABLE trainers ADD COLUMN IF NOT EXISTS referred_by_trainer_id INTEGER');
        } catch (migrationError) {
          console.warn('Trainer referral column migration:', migrationError.message);
        }

        await pool.query(
          'INSERT INTO trainers (user_id, photo_url, domaine, mots_cles, referral_code, referred_by_trainer_id) VALUES ($1, $2, $3, $4, $5, $6)',
          [user.id, resizedPhoto || null, domaine || null, mots_cles_array, trainerReferralCode, referredByTrainerId]
        );
        console.log('Trainer profile created with referral code:', trainerReferralCode);
      } else if (role === 'company') {
        console.log('Creating company profile...');
        const { companyName, fiscalId, domain } = req.body;
        console.log('Company data:', { companyName, fiscalId, domain });

        // Validate domain length
        if (domain && domain.length > 255) {
          return res.status(400).json({ error: 'Domain field is too long (maximum 255 characters)' });
        }

        const referralCode = 'REF-' + Math.random().toString(36).substr(2, 6).toUpperCase();

        await pool.query(
          'INSERT INTO companies (user_id, company_name, fiscal_id, domain, referral_code) VALUES ($1, $2, $3, $4, $5)',
          [user.id, companyName, fiscalId, domain || null, referralCode]
        );
        console.log('Company profile created with referral code:', referralCode);
      } else if (role === 'organisme') {
        console.log('Creating organisme profile...');
        const { organismeName, fiscalId, domain, address, website } = req.body;

        const referralCode = 'ORG-' + Math.random().toString(36).substr(2, 6).toUpperCase();

        await pool.query(
          `INSERT INTO organismes (user_id, organisme_name, fiscal_id, domain, address, website, referral_code) 
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [user.id, organismeName, fiscalId, domain || null, address || null, website || null, referralCode]
        );
        console.log('Organisme profile created with referral code:', referralCode);
      }

      // Clear verification code from database
      await clearVerification(email);

      // Generate token
      const token = jwt.sign(
        { userId: user.id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
      );

      res.status(201).json({
        message: 'Registration successful',
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          firstName: user.first_name,
          lastName: user.last_name
        }
      });
    } catch (error) {
      console.error('Registration error:', error);
      console.error('Error details:', {
        message: error.message,
        code: error.code,
        detail: error.detail,
        table: error.table,
        column: error.column,
        constraint: error.constraint
      });

      // Handle specific database validation errors
      if (error.message && error.message.includes('value too long for type character varying')) {
        const match = error.message.match(/value too long for type character varying\((\d+)\)/);
        const limit = match ? match[1] : 'unknown';
        console.error(`❌ Field exceeds max length of ${limit} characters`);
        return res.status(400).json({
          error: `Field value too long. Maximum length is ${limit} characters.`,
          details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
      }

      if (error.code === '23505') { // Unique constraint violation
        return res.status(400).json({
          error: 'Email already registered'
        });
      }

      res.status(500).json({
        error: 'Registration failed',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// Helper to ensure schema
let blockedColumnEnsured = false;
const ensureBlockedColumn = async () => {
  if (blockedColumnEnsured) return;
  try {
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN DEFAULT FALSE');
    blockedColumnEnsured = true;
  } catch (e) {
    console.warn('ensureBlockedColumn error:', e.message);
  }
};

// Login
router.post('/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty()
  ],
  async (req, res) => {
    console.log('🔐 LOGIN ATTEMPT RECEIVED:', { email: req.body.email, ip: req.ip });
    try {
      await ensureBlockedColumn();
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password } = req.body;

      // Get user
      const result = await pool.query(
        'SELECT id, email, password, role, first_name, last_name, is_approved, is_blocked FROM users WHERE email = $1',
        [email]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const user = result.rows[0];

      if (user.is_blocked) {
        return res.status(403).json({ error: 'Your account has been blocked by the admin.' });
      }

      // Check if approved (except for students)
      // Students don't need approval, trainers/companies must be approved
      if (user.role !== 'student' && !user.is_approved) {
        return res.status(403).json({ error: 'Account pending approval. Please contact the administrator.' });
      }

      // Verify password
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Generate token
      const token = jwt.sign(
        { userId: user.id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
      );

      res.json({
        message: 'Login successful',
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          firstName: user.first_name,
          lastName: user.last_name
        }
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Login failed' });
    }
  }
);

// Get current user
router.get('/me', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.email, u.role, u.first_name, u.last_name, u.phone, u.photo_url,
              u.subscription_status, u.subscription_expires_at, u.free_consultations_used
       FROM users u WHERE u.id = $1`,
      [req.user.id]
    );

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user data' });
  }
});

// Get user profile
router.get('/profile', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, email, role, first_name, last_name, phone, photo_url, subscription_status, subscription_expires_at 
       FROM users WHERE id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Update user profile
router.put('/profile', authenticate, async (req, res) => {
  try {
    const { firstName, lastName, phone } = req.body;

    // Validation
    if (!firstName || !lastName) {
      return res.status(400).json({ error: 'First and last name are required' });
    }

    // Update database
    const result = await pool.query(
      `UPDATE users SET first_name = $1, last_name = $2, phone = $3 WHERE id = $4 
       RETURNING id, email, role, first_name, last_name, phone, photo_url, subscription_status`,
      [firstName, lastName, phone || null, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Check if CIN/Matricule Fiscale is unique
router.post('/check-cin', async (req, res) => {
  try {
    const { cin, role } = req.body;

    if (!role) {
      return res.status(400).json({ error: 'Le rôle est requis' });
    }

    if (!cin) {
      return res.json({ available: true });
    }

    let query;
    let params;

    if (role === 'company') {
      // Check in companies table for fiscal_id
      query = 'SELECT id FROM companies WHERE fiscal_id = $1';
      params = [cin];
    } else if (role === 'organisme') {
      // Ensure organismes table exists before checking
      try {
        await pool.query(`
          CREATE TABLE IF NOT EXISTS organismes (
            id SERIAL PRIMARY KEY,
            user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
            organisme_name VARCHAR(255) NOT NULL,
            fiscal_id VARCHAR(50),
            logo_url VARCHAR(500),
            domain VARCHAR(255),
            address VARCHAR(500),
            phone VARCHAR(20),
            email VARCHAR(255),
            website VARCHAR(255),
            referral_code VARCHAR(50) UNIQUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          )
        `);
      } catch (tableError) {
        console.warn('Organismes table creation error in check-cin:', tableError.message);
      }

      // Check in organismes table for fiscal_id
      query = 'SELECT id FROM organismes WHERE fiscal_id = $1';
      params = [cin];
    } else {
      // Check in users table for cin
      query = 'SELECT id FROM users WHERE cin = $1';
      params = [cin];
    }

    const result = await pool.query(query, params);

    if (result.rows.length > 0) {
      return res.status(400).json({
        error: 'Ce CIN/Matricule est déjà utilisé. Vous ne pouvez vous inscrire qu\'une seule fois.'
      });
    }

    res.json({ available: true });
  } catch (error) {
    console.error('Check CIN error:', error);
    res.status(500).json({ error: 'Erreur lors de la vérification' });
  }
});

// Send verification code to email
// Send verification code via email
// NOTE: This endpoint calls sendVerificationCode() which sends an email
// If you get 500 errors here, the issue is likely:
// 1. EMAIL_USER or EMAIL_PASSWORD not set in .env
// 2. Gmail app password incorrect (use 2FA app password, not regular password)
// 3. SMTP host/port configuration doesn't match email provider
// Check server console logs for specific error details
router.post('/send-verification-code', async (req, res) => {
  try {
    const { email } = req.body;

    // Validation: Check email is provided
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Validation: Check email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Email invalide' });
    }

    // Validation: Check if email already exists
    const userExists = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (userExists.rows.length > 0) {
      console.log('Email already registered:', email);
      return res.status(400).json({ error: 'Cette Email est déjà utilisé pour un autre compte. Veuillez utiliser un autre Email.' });
    }

    // Call sendVerificationCode - may throw error if SMTP fails
    const result = await sendVerificationCode(email);

    // Success response
    res.json({
      success: true,
      message: 'Code de vérification envoyé avec succès. Veuillez vérifier votre boîte mail.',
      email
    });
  } catch (error) {
    // Log detailed error information for debugging
    console.error('Send verification code error:', error.message);

    // Return 500 with the actual error message (which now includes helpful context)
    res.status(500).json({
      error: error.message || 'Erreur lors de l\'envoi du code'
    });
  }
});

// Verify the code submitted by user
router.post('/verify-code', async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({ error: 'Email and code are required' });
    }

    // Verify the code
    const result = await verifyCode(email, code);

    if (!result.success) {
      return res.status(400).json({
        error: result.message
      });
    }

    res.json({
      success: true,
      message: 'Code vérifié avec succès',
      email
    });
  } catch (error) {
    console.error('Verify code error:', error);
    res.status(500).json({ error: error.message || 'Erreur lors de la vérification' });
  }
});

/**
 * TEST ENDPOINT: Send a test email to verify SMTP configuration
 * Usage: POST /api/auth/test-email with body { email: "your-email@example.com" }
 * This helps debug email configuration issues
 * 
 * Returns:
 * - 200 success: Email was sent successfully
 * - 500 error: SMTP configuration issue (check .env and server logs)
 */
router.post('/test-email', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Send a simple test email
    const nodemailer = (await import('nodemailer')).default;
    const testTransport = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });

    const info = await testTransport.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'AL-IDHAFA Email Configuration Test',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Email Configuration Test</h2>
          <p>✅ If you received this email, your SMTP configuration is correct!</p>
          <p><strong>From:</strong> ${process.env.EMAIL_USER}</p>
          <p><strong>SMTP Host:</strong> ${process.env.EMAIL_HOST || 'smtp.gmail.com'}</p>
          <p><strong>SMTP Port:</strong> ${process.env.EMAIL_PORT || 587}</p>
          <p>You can now use the verification code feature in registration.</p>
        </div>
      `
    });

    res.json({
      success: true,
      message: 'Test email sent successfully',
      messageId: info.messageId
    });
  } catch (error) {
    console.error('Test email error:', error.message);
    res.status(500).json({
      error: `Email test failed: ${error.message}`,
      hint: 'Check EMAIL_USER, EMAIL_PASSWORD, EMAIL_HOST, and EMAIL_PORT in .env file'
    });
  }
});

// ============================================
// WHATSAPP OTP VERIFICATION
// ============================================

// Send WhatsApp OTP
router.post('/send-whatsapp-otp', async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ error: 'Numéro de téléphone requis' });
    }

    // Validate phone format (basic check)
    const phoneRegex = /^[\+]?[0-9]{8,15}$/;
    const cleanPhone = phone.replace(/[\s-]/g, '');
    if (!phoneRegex.test(cleanPhone)) {
      return res.status(400).json({ error: 'Numéro de téléphone invalide' });
    }

    // Check if phone number is already registered to another user
    const phoneExists = await pool.query('SELECT id FROM users WHERE phone = $1', [cleanPhone]);
    if (phoneExists.rows.length > 0) {
      console.log('Phone number already registered:', cleanPhone);
      return res.status(400).json({
        error: 'Ce numéro de téléphone est déjà utilisé pour un autre compte. Veuillez utiliser un autre numéro.'
      });
    }

    const result = await sendWhatsAppOTP(phone);

    res.json({
      success: true,
      message: 'Code de vérification envoyé via WhatsApp',
      phone: result.phone
    });
  } catch (error) {
    console.error('Send WhatsApp OTP error:', error);
    res.status(500).json({
      error: error.message || 'Erreur lors de l\'envoi du code WhatsApp'
    });
  }
});

// Verify WhatsApp OTP
router.post('/verify-whatsapp-otp', async (req, res) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ error: 'Téléphone et code requis' });
    }

    const result = await verifyWhatsAppOTP(phone, otp);

    if (!result.success) {
      return res.status(400).json({
        error: result.message
      });
    }

    res.json({
      success: true,
      message: 'Numéro vérifié avec succès',
      phone: result.phone
    });
  } catch (error) {
    console.error('Verify WhatsApp OTP error:', error);
    res.status(500).json({ error: error.message || 'Erreur lors de la vérification' });
  }
});

// Change Password
router.post('/change-password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new passwords are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }

    // Get user with password
    const result = await pool.query(
      'SELECT id, password FROM users WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Mot de passe actuel incorrect' });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await pool.query(
      'UPDATE users SET password = $1 WHERE id = $2',
      [hashedPassword, req.user.id]
    );

    res.json({ message: 'Mot de passe modifié avec succès' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

// ============================================
// PASSWORD RESET
// ============================================

// Request password reset code
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email est requis' });
    }

    // Check if user exists
    const userResult = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (userResult.rows.length === 0) {
      return res.json({ success: true, message: 'Si un compte existe, un code sera envoyé.' });
    }

    await sendVerificationCode(email, 'password_reset');
    res.json({ success: true, message: 'Code de réinitialisation envoyé avec succès.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Erreur lors de l\'envoi du code.' });
  }
});

// Verify reset code
router.post('/verify-reset-code', async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) {
      return res.status(400).json({ error: 'Email et code requis' });
    }

    const result = await verifyCode(email, code, 'password_reset');
    if (!result.success) {
      return res.status(400).json({ error: result.message });
    }

    const resetToken = jwt.sign(
      { email, purpose: 'password_reset' },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    res.json({ success: true, resetToken });
  } catch (error) {
    console.error('Verify reset code error:', error);
    res.status(500).json({ error: 'Erreur lors de la vérification.' });
  }
});

// Reset password using token
router.post('/reset-password', [
  body('email').isEmail(),
  body('token').notEmpty(),
  body('newPassword').isLength({ min: 6 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, token, newPassword } = req.body;

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded.email !== email || decoded.purpose !== 'password_reset') {
        return res.status(400).json({ error: 'Token de réinitialisation invalide.' });
      }
    } catch (err) {
      return res.status(400).json({ error: 'Token expiré ou invalide.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password = $1 WHERE email = $2', [hashedPassword, email]);
    res.json({ success: true, message: 'Votre mot de passe a été réinitialisé avec succès.' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Erreur lors de la réinitialisation du mot de passe.' });
  }
});

export default router;
