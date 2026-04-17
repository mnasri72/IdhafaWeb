import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { sendMail } from '../utils/emailService.js';


const router = express.Router();

// Ensure companies table exists
const ensureCompaniesTable = async () => {
  try {
    // First create the table if it doesn't exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS companies (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        company_name VARCHAR(255) NOT NULL,
        fiscal_id VARCHAR(50) UNIQUE NOT NULL,
        logo_url VARCHAR(500),
        nom_utilisateur VARCHAR(255),
        domain VARCHAR(255),
        domaine_activites VARCHAR(255),
        address_1 VARCHAR(500),
        address_2 VARCHAR(500),
        phone_1 VARCHAR(20),
        phone_2 VARCHAR(20),
        email_1 VARCHAR(255),
        email_2 VARCHAR(255),
        responsible_name VARCHAR(255),
        responsible_title VARCHAR(255),
        responsible_email VARCHAR(255),
        responsible_phone VARCHAR(20),
        company_type VARCHAR(100)[],
        statut_abonnement VARCHAR(100) DEFAULT 'Test Gratuit',
        consultations_restantes_formateur_detail INTEGER DEFAULT 10,
        communications_restantes_formateur INTEGER DEFAULT 10,
        consultations_restantes_appels_offres INTEGER DEFAULT 10,
        date_fin_abonnement_gratuit DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Add missing columns if they don't exist
    const columnsToAdd = [
      'nom_utilisateur VARCHAR(255)',
      'domaine_activites VARCHAR(255)',
      'phone_1 VARCHAR(20)',
      'phone_2 VARCHAR(20)',
      'email_1 VARCHAR(255)',
      'email_2 VARCHAR(255)',
      'responsible_name VARCHAR(255)',
      'responsible_title VARCHAR(255)',
      'responsible_email VARCHAR(255)',
      'responsible_phone VARCHAR(20)',
      'company_type VARCHAR(100)[]',
      'statut_abonnement VARCHAR(100) DEFAULT \'Test Gratuit\'',
      'consultations_restantes_formateur_detail INTEGER DEFAULT 10',
      'communications_restantes_formateur INTEGER DEFAULT 10',
      'consultations_restantes_appels_offres INTEGER DEFAULT 10',
      'date_fin_abonnement_gratuit DATE'
    ];

    for (const columnDef of columnsToAdd) {
      const columnName = columnDef.split(' ')[0];
      try {
        await pool.query(`ALTER TABLE companies ADD COLUMN IF NOT EXISTS ${columnDef}`);
        console.log(`✓ Added column ${columnName} to companies table`);
      } catch (error) {
        // Column might already exist or other error
        console.log(`Note: Column ${columnName} check:`, error.message.substring(0, 50));
      }
    }

    // Subscription plan columns on users table
    const planColumns = [
      'subscription_plan VARCHAR(20)',
      'plan_expires_at TIMESTAMP',
      'daily_views_used INTEGER DEFAULT 0',
      'daily_views_reset_date DATE'
    ];
    for (const col of planColumns) {
      try {
        await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS ${col}`);
      } catch (e) { /* already exists */ }
    }

  } catch (error) {
    console.warn('Companies table setup error:', error.message);
  }
};

const ensureConsultationRequestsTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS consultation_requests (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        subject VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        preferred_date DATE,
        status VARCHAR(50) DEFAULT 'pending',
        admin_response TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
  } catch (error) {
    console.warn('Consultation requests table may already exist:', error.message);
  }
};

// Ensure company_orders table exists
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
  } catch (error) {
    console.warn('company_orders table setup error:', error.message);
  }
};

// Helper to generate unique order reference
function generateOrderReference() {
  return 'CMD-' + Math.random().toString(36).substr(2, 8).toUpperCase() + Date.now().toString().slice(-5);
}

// Finalize offline payment (virement bancaire) for credits
router.post('/credits/buy', authenticate, async (req, res) => {
  try {
    await ensureCompaniesTable();
    await ensureCompanyOrdersTable();

    // Ensure columns exist
    try {
      await pool.query('ALTER TABLE company_orders ADD COLUMN IF NOT EXISTS credit_amount INTEGER');
      await pool.query('ALTER TABLE company_orders ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50)');
      await pool.query('ALTER TABLE company_orders ADD COLUMN IF NOT EXISTS plan_type VARCHAR(20)'); // 'basic' | 'premium'

      // Referral System Columns
      await pool.query('ALTER TABLE companies ADD COLUMN IF NOT EXISTS referral_code VARCHAR(50) UNIQUE');
      await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS referred_by INTEGER'); // Stores company_id
    } catch (e) { console.log('Columns likely exist'); }

    if (req.user.role !== 'company' && req.user.role !== 'trainer' && req.user.role !== 'student') {
      return res.status(403).json({ error: 'Only companies, trainers and students can purchase credits' });
    }

    const { packType, creditAmount, paymentMethod = 'virement' } = req.body;

    let entityId = null;
    let entityName = '';
    let entityEmail = '';

    // Get entity info based on role
    if (req.user.role === 'company') {
      const companyRes = await pool.query('SELECT * FROM companies WHERE user_id = $1', [req.user.id]);
      if (companyRes.rows.length === 0) {
        return res.status(404).json({ error: 'Company profile not found' });
      }
      const company = companyRes.rows[0];
      entityId = company.id;
      entityName = company.company_name;
      entityEmail = company.email_1 || '';
    } else if (req.user.role === 'trainer') {
      const trainerRes = await pool.query(
        `SELECT t.id, t.credits, u.email, u.first_name, u.last_name
         FROM trainers t
         JOIN users u ON t.user_id = u.id
         WHERE t.user_id = $1`,
        [req.user.id]
      );
      if (trainerRes.rows.length === 0) {
        return res.status(404).json({ error: 'Trainer profile not found' });
      }
      const trainer = trainerRes.rows[0];
      entityId = trainer.id;
      entityName = `${trainer.first_name} ${trainer.last_name}`;
      entityEmail = trainer.email;
    } else if (req.user.role === 'student') {
      entityId = req.user.id;
      entityName = `${req.user.first_name || ''} ${req.user.last_name || ''}`.trim();
      entityEmail = req.user.email;
    }

    // Create order
    const orderReference = generateOrderReference();
    let packName = 'Pack Standard Annuel';
    let amount = 100.00;
    let finalCreditAmount = 0;

    // Credit packs logic
    if (packType === 'credits') {
      finalCreditAmount = parseInt(creditAmount);
      if (creditAmount == 250) {
        packName = 'Pack 250 Crédits';
        amount = 100.00;
      } else if (creditAmount == 500) {
        packName = 'Pack 500 Crédits';
        amount = 180.00;
      } else if (creditAmount == 1000) {
        packName = 'Pack 1000 Crédits';
        amount = 250.00;
      } else {
        return res.status(400).json({ error: 'Invalid credit amount' });
      }
    } else if (packType === 'plan_basic') {
      packName = 'Abonnement Basic (Mensuel)';
      amount = 150.00;
    } else if (packType === 'plan_premium') {
      packName = 'Abonnement Premium (Mensuel)';
      amount = 350.00;
    } else {
      return res.status(400).json({ error: 'Invalid pack type' });
    }

    const planType = packType === 'plan_basic' ? 'basic' : packType === 'plan_premium' ? 'premium' : null;

    // Table columns are verified in migrate.js

    // Insert order with correct ID column based on role
    let orderRes;
    if (req.user.role === 'company') {
      orderRes = await pool.query(
        `INSERT INTO company_orders (company_id, order_reference, pack_name, amount, credit_amount, payment_method, user_role, plan_type)
         VALUES ($1, $2, $3, $4, $5, $6, 'company', $7) RETURNING *`,
        [entityId, orderReference, packName, amount, finalCreditAmount, paymentMethod, planType]
      );
    } else if (req.user.role === 'trainer') {
      orderRes = await pool.query(
        `INSERT INTO company_orders (trainer_id, order_reference, pack_name, amount, credit_amount, payment_method, user_role, plan_type)
         VALUES ($1, $2, $3, $4, $5, $6, 'trainer', $7) RETURNING *`,
        [entityId, orderReference, packName, amount, finalCreditAmount, paymentMethod, planType]
      );
    } else {
      // Student - use user_id column
      orderRes = await pool.query(
        `INSERT INTO company_orders (user_id, order_reference, pack_name, amount, credit_amount, payment_method, user_role, plan_type)
         VALUES ($1, $2, $3, $4, $5, $6, 'student', $7) RETURNING *`,
        [req.user.id, orderReference, packName, amount, finalCreditAmount, paymentMethod, planType]
      );
    }

    // RECORD TRANSACTION in payments_transactions for Admin Dashboard
    try {
      await pool.query(`
        INSERT INTO payments_transactions (
          transaction_type,
          order_reference,
          payer_name,
          payer_email,
          company_name,
          user_email,
          pack_name,
          amount,
          currency,
          status,
          payment_method
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      `, [
        'subscription', // Categorized as subscription for stats consistency
        orderReference,
        entityName,
        entityEmail || req.user.email,
        req.user.role === 'company' ? entityName : null,
        req.user.email,
        packName,
        amount,
        'DT',
        'pending',
        paymentMethod === 'virement' ? 'virement_bancaire' : 'carte'
      ]);
    } catch (err) {
      console.warn('Failed to record transaction in payments_transactions:', err.message);
    }

    // Send email with RIB and order reference
    const rib = process.env.RIB_BANCAIRE || 'RIB: 08 066 0220210005811 60 - Banque: BIAT';
    let emailSubject = 'Confirmation de Commande';
    let paymentInstructions = '';

    if (paymentMethod === 'virement') {
      emailSubject += ' - Paiement par Virement Bancaire';
      paymentInstructions = `
          <p>Merci d'effectuer le virement sur le compte suivant :</p>
          <div style="background:#F3F4F6;padding:16px;border-radius:8px;margin:16px 0;">
            <b>${rib}</b>
          </div>
          <p>Merci d'indiquer la référence de commande dans le motif du virement.</p>
        `;
    } else {
      emailSubject += ' - Paiement par Carte';
      paymentInstructions = `<p>Votre paiement par carte est en cours de validation.</p>`;
    }

    const mailOptions = {
      to: entityEmail || req.user.email,
      subject: emailSubject,
      html: `
        <div style="font-family: Arial,sans-serif;max-width:600px;margin:0 auto;">
          <h2 style="color:#4F46E5;">Confirmation de Commande</h2>
          <p>Bonjour ${entityName},</p>
          <p>Votre commande pour le <b>${packName}</b> (${amount} DT) a bien été enregistrée.</p>
          <p><b>Référence de commande :</b> <span style="color:#4F46E5;">${orderReference}</span></p>
          ${paymentInstructions}
          <p>Vos crédits ou votre accès seront activés dès validation du paiement par l'administrateur.</p>
          <hr/>
          <p style="font-size:12px;color:#888;">AL-IDHAFA - Plateforme de Formation</p>
        </div>
      `
    };
    await sendMail(mailOptions);

    // REMOVED AUTO-ADD CREDITS LOGIC - Now strictly requires admin validation

    res.json({ success: true, order: orderRes.rows[0], reference: orderReference });
  } catch (error) {
    console.error('Error finalizing offline payment:', error);
    res.status(500).json({ error: 'Erreur lors de la finalisation de la commande' });
  }
});

// Get credit history
router.get('/credits/history', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const companyRes = await pool.query('SELECT id, credits FROM companies WHERE user_id = $1', [req.user.id]);
    if (companyRes.rows.length === 0) {
      return res.status(404).json({ error: 'Company not found' });
    }
    const company = companyRes.rows[0];

    // Create table if not exists (handling migration timing issues primarily)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS credit_transactions (
        id SERIAL PRIMARY KEY,
        company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
        amount INTEGER NOT NULL,
        description VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const historyRes = await pool.query(
      'SELECT * FROM credit_transactions WHERE company_id = $1 ORDER BY created_at DESC',
      [company.id]
    );

    res.json({
      credits: company.credits,
      history: historyRes.rows
    });
  } catch (error) {
    console.error('Error fetching credit history:', error);
    res.status(500).json({ error: 'Failed to fetch credit history' });
  }
});

// GET /api/companies/credits/info - returns pack info and payment details (RIB)
router.get('/credits/info', authenticate, async (req, res) => {
  try {
    await ensureCompaniesTable();

    // Get company if exists
    const companyRes = await pool.query('SELECT id, company_name FROM companies WHERE user_id = $1', [req.user.id]);
    const company = companyRes.rows[0] || null;

    const packName = 'Pack Standard Annuel';
    const amount = 100.00;
    const rib = process.env.RIB_BANCAIRE || 'RIB: 08 066 0220210005811 60 - Banque: BIAT';

    res.json({
      pack: { name: packName, amount },
      payment: { rib },
      company: company ? { id: company.id, company_name: company.company_name } : null
    });
  } catch (error) {
    console.error('Error fetching credits info:', error);
    res.status(500).json({ error: 'Failed to fetch credits info' });
  }
});

// GET /api/companies/credits/plan-info - returns active plan status
router.get('/credits/plan-info', authenticate, async (req, res) => {
  try {
    const userRes = await pool.query(
      'SELECT subscription_plan, plan_expires_at, daily_views_used, daily_views_reset_date FROM users WHERE id = $1',
      [req.user.id]
    );
    const user = userRes.rows[0];
    if (!user) return res.status(404).json({ error: 'User not found' });

    let activePlan = null;
    let planExpiresAt = null;
    let dailyViewsUsed = 0;
    let dailyViewsLimit = 0;

    if (user.subscription_plan && user.plan_expires_at && new Date(user.plan_expires_at) > new Date()) {
      activePlan = user.subscription_plan; // 'basic' or 'premium'
      planExpiresAt = user.plan_expires_at;

      if (activePlan === 'basic') {
        dailyViewsLimit = 20;
        // Reset daily views if date changed
        const today = new Date().toISOString().split('T')[0];
        if (!user.daily_views_reset_date || user.daily_views_reset_date.toISOString().split('T')[0] !== today) {
          dailyViewsUsed = 0;
        } else {
          dailyViewsUsed = user.daily_views_used || 0;
        }
      } else if (activePlan === 'premium') {
        dailyViewsLimit = -1; // unlimited
        dailyViewsUsed = 0;
      }
    }

    res.json({
      activePlan,
      planExpiresAt,
      dailyViewsUsed,
      dailyViewsLimit,
      dailyViewsRemaining: dailyViewsLimit === -1 ? -1 : Math.max(0, dailyViewsLimit - dailyViewsUsed)
    });
  } catch (error) {
    console.error('Error fetching plan info:', error);
    res.status(500).json({ error: 'Failed to fetch plan info' });
  }
});

// Configure multer for logo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', 'logos');
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'logo-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5242880 // 5MB default
  },
  fileFilter: (req, file, cb) => {
    // Check if file is an image
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});



// Get referral stats
router.get('/referral-stats', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can check referral stats' });
    }

    const companyRes = await pool.query('SELECT id, referral_code, user_id FROM companies WHERE user_id = $1', [req.user.id]);
    if (companyRes.rows.length === 0) {
      return res.status(404).json({ error: 'Company not found' });
    }
    const company = companyRes.rows[0];

    // Ensure referral code exists
    if (!company.referral_code) {
      const newCode = 'REF-' + Math.random().toString(36).substr(2, 6).toUpperCase();
      await pool.query('UPDATE companies SET referral_code = $1 WHERE id = $2', [newCode, company.id]);
      company.referral_code = newCode;
    }

    // Count referrals
    const referralsRes = await pool.query(
      `SELECT COUNT(*) as count FROM users WHERE referred_by = $1`,
      [company.user_id]
    );

    // Calculate total earned credits from referrals
    const earningsRes = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) as total FROM credit_transactions 
       WHERE company_id = $1 AND description LIKE 'Parrainage%'`,
      [company.id]
    );

    res.json({
      referral_code: company.referral_code,
      total_referrals: parseInt(referralsRes.rows[0].count),
      earned_credits: parseInt(earningsRes.rows[0].total)
    });
  } catch (error) {
    console.error('Referral stats error:', error);
    res.status(500).json({ error: 'Failed to fetch referral stats' });
  }
});

// Get company profile
router.get('/profile', authenticate, async (req, res) => {
  try {
    await ensureCompaniesTable();

    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can access company profile' });
    }

    const result = await pool.query(
      `SELECT c.* FROM companies c 
       JOIN users u ON c.user_id = u.id 
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      // Company doesn't have profile yet, return user data
      const userResult = await pool.query(
        `SELECT id, email, role, first_name, last_name, phone FROM users WHERE id = $1`,
        [req.user.id]
      );
      return res.json({ company: userResult.rows[0] });
    }

    // Logo URL is typically relative or handled by the frontend BASE_URL config
    const company = result.rows[0];

    res.json({ company });
  } catch (error) {
    console.error('Error fetching company profile:', error);
    res.status(500).json({ error: 'Failed to fetch company profile' });
  }
});

// Get company activity/history
router.get('/history', authenticate, async (req, res) => {
  try {
    await ensureCompaniesTable();

    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can access company history' });
    }

    // Get company record
    const compRes = await pool.query('SELECT id, user_id, company_name FROM companies WHERE user_id = $1', [req.user.id]);
    if (compRes.rows.length === 0) {
      return res.status(404).json({ error: 'Company profile not found' });
    }

    const company = compRes.rows[0];

    // 1) Trainers consulted by this company (via profile_views)
    const trainersConsultedRes = await pool.query(
      `SELECT DISTINCT t.id, u.first_name, u.last_name, t.cv_url, t.photo_url, pv.viewed_at
       FROM profile_views pv
       JOIN users u ON u.id = pv.viewed_id
       JOIN trainers t ON t.user_id = u.id
       WHERE pv.viewer_id = $1
       ORDER BY pv.viewed_at DESC
       LIMIT 100`,
      [req.user.id]
    );

    // 2) Trainings consulted by this company (via profile_views with training IDs)
    const trainingsConsultedRes = await pool.query(
      `SELECT DISTINCT tr.id, tr.title, tr.slug, tr.price, tr.duration_days, tr.image_url, pv.viewed_at
       FROM profile_views pv
       JOIN trainings tr ON tr.id::text = pv.viewed_id::text
       WHERE pv.viewer_id = $1 AND pv.viewed_id::text ~ '^[0-9]+$'
       ORDER BY pv.viewed_at DESC
       LIMIT 100`,
      [req.user.id]
    );

    // 3) Tenders consulted by this company (via tenders views counter, but we can track via profile_views too)
    const tendersConsultedRes = await pool.query(
      `SELECT DISTINCT t.id, t.title, t.description, t.location, t.deadline, t.views, pv.viewed_at
       FROM profile_views pv
       JOIN tenders t ON t.id::text = pv.viewed_id::text
       WHERE pv.viewer_id = $1 AND pv.viewed_id::text ~ '^[0-9]+$'
       ORDER BY pv.viewed_at DESC
       LIMIT 100`,
      [req.user.id]
    );

    // 2) Trainers this company invited (invitations sent)
    const invitationsSentRes = await pool.query(
      `SELECT i.id, i.receiver_id, i.message, i.status, i.created_at, u.first_name, u.last_name, c.company_name as receiver_company
       FROM invitations i
       LEFT JOIN users u ON u.id = i.receiver_id
       LEFT JOIN companies c ON c.user_id = i.receiver_id
       WHERE i.sender_id = $1
       ORDER BY i.created_at DESC
       LIMIT 100`,
      [req.user.id]
    );

    // 3) Consultation requests submitted by this company
    const consultationRequestsRes = await pool.query(
      `SELECT id, subject, message, preferred_date, status, created_at, updated_at
       FROM consultation_requests
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 100`,
      [req.user.id]
    );

    // 4) Tenders (appels d'offres) published by this company
    const tendersRes = await pool.query(
      `SELECT id, title, status, created_at, deadline
       FROM tenders
       WHERE company_id = $1
       ORDER BY created_at DESC
       LIMIT 100`,
      [company.id]
    );

    // 5) Views on the company's profile (who viewed this company's page)
    const profileViewsRes = await pool.query(
      `SELECT pv.id, pv.viewer_id, pv.viewed_at, u.first_name, u.last_name, u.role
       FROM profile_views pv
       LEFT JOIN users u ON u.id = pv.viewer_id
       WHERE pv.viewed_id = $1
       ORDER BY pv.viewed_at DESC
       LIMIT 100`,
      [req.user.id]
    );

    // 6) Aggregated subscription info
    const userRes = await pool.query('SELECT subscription_status, subscription_expires_at FROM users WHERE id = $1', [req.user.id]);

    // Build flattened history array
    const history = [
      ...trainersConsultedRes.rows.map(r => ({
        date: r.viewed_at,
        action: 'Consultation Formateur',
        details: `Formateur: ${r.first_name} ${r.last_name}`
      })),
      ...trainingsConsultedRes.rows.map(r => ({
        date: r.viewed_at,
        action: 'Consultation Formation',
        details: `Formation: ${r.title}`
      })),
      ...tendersConsultedRes.rows.map(r => ({
        date: r.viewed_at,
        action: 'Consultation Appel d\'offre',
        details: `Appel d'offre: ${r.title}`
      })),
      ...invitationsSentRes.rows.map(r => ({
        date: r.created_at,
        action: 'Invitation envoyée',
        details: `À: ${r.first_name || '—'} ${r.last_name || '—'} ${r.receiver_company ? `(${r.receiver_company})` : ''}`
      })),
      ...consultationRequestsRes.rows.map(r => ({
        date: r.created_at,
        action: 'Demande de consultation',
        details: `Sujet: ${r.subject}`
      })),
      ...tendersRes.rows.map(r => ({
        date: r.created_at,
        action: 'Appel d\'offre publié',
        details: `Titre: ${r.title}`
      })),
      ...profileViewsRes.rows.map(r => ({
        date: r.viewed_at,
        action: 'Visite de profil',
        details: `Visiteur: ${r.first_name || 'Anonyme'} ${r.last_name || ''} (${r.role || '—'})`
      }))
    ];

    // Sort by date descending
    history.sort((a, b) => new Date(b.date) - new Date(a.date));

    res.json(history);
  } catch (error) {
    console.error('Error fetching company history:', error);
    res.status(500).json({ error: 'Failed to fetch company history' });
  }
});

// Update company profile
router.put('/profile', authenticate, async (req, res) => {
  try {
    await ensureCompaniesTable();

    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can update company profile' });
    }

    const {
      companyName,
      fiscalId,
      logoUrl,
      nomUtilisateur,
      domain,
      domaineActivites,
      address,
      address2,
      city,
      phone1,
      phone2,
      email1,
      email2,
      responsiblePerson,
      responsibleTitle,
      responsibleEmail,
      responsiblePhone,
      companyType,
      consultationsRestantesFormateurDetail,
      communicationsRestantesFormateur,
      consultationsRestantesAppelsOffres,
      dateFinAbonnementGratuit
    } = req.body;

    // Required fields validation
    if (!companyName || !fiscalId) {
      return res.status(400).json({ error: 'Company name and fiscal ID are required' });
    }

    // Check if company profile exists
    const existingCompany = await pool.query(
      'SELECT id FROM companies WHERE user_id = $1',
      [req.user.id]
    );

    let result;

    // Normalize companyType if it's a JSON/string
    let companyTypeArr = companyType;
    if (typeof companyType === 'string' && companyType.trim().startsWith('[')) {
      try {
        companyTypeArr = JSON.parse(companyType);
      } catch (e) {
        companyTypeArr = companyType.split(',').map(s => s.trim()).filter(Boolean);
      }
    }

    if (existingCompany.rows.length > 0) {
      // Update existing company profile with extended fields
      result = await pool.query(
        `UPDATE companies
         SET company_name = $1,
             fiscal_id = $2,
             logo_url = $3,
             nom_utilisateur = $4,
             domain = $5,
             domaine_activites = $6,
             address_1 = $7,
             address_2 = $8,
             phone_1 = $9,
             phone_2 = $10,
             email_1 = $11,
             email_2 = $12,
             responsible_name = $13,
             responsible_title = $14,
             responsible_email = $15,
             responsible_phone = $16,
             company_type = $17,
             consultations_restantes_formateur_detail = $18,
             communications_restantes_formateur = $19,
             consultations_restantes_appels_offres = $20,
             date_fin_abonnement_gratuit = $21
         WHERE user_id = $22
         RETURNING *`,
        [
          companyName,
          fiscalId,
          logoUrl || null,
          nomUtilisateur || null,
          domain || null,
          domaineActivites || null,
          address || null,
          address2 || null,
          phone1 || null,
          phone2 || null,
          email1 || null,
          email2 || null,
          responsiblePerson || null,
          responsibleTitle || null,
          responsibleEmail || null,
          responsiblePhone || null,
          companyTypeArr || null,
          consultationsRestantesFormateurDetail || 10,
          communicationsRestantesFormateur || 10,
          consultationsRestantesAppelsOffres || 10,
          dateFinAbonnementGratuit || null,
          req.user.id
        ]
      );
    } else {
      // Create new company profile with extended fields
      result = await pool.query(
        `INSERT INTO companies (
           user_id, company_name, fiscal_id, logo_url, nom_utilisateur, domain, domaine_activites,
           address_1, address_2, phone_1, phone_2, email_1, email_2,
           responsible_name, responsible_title, responsible_email, responsible_phone,
           company_type, consultations_restantes_formateur_detail,
           communications_restantes_formateur, consultations_restantes_appels_offres, date_fin_abonnement_gratuit
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
         RETURNING *`,
        [
          req.user.id,
          companyName,
          fiscalId,
          logoUrl || null,
          nomUtilisateur || null,
          domain || null,
          domaineActivites || null,
          address || null,
          address2 || null,
          phone1 || null,
          phone2 || null,
          email1 || null,
          email2 || null,
          responsiblePerson || null,
          responsibleTitle || null,
          responsibleEmail || null,
          responsiblePhone || null,
          companyTypeArr || null,
          consultationsRestantesFormateurDetail || 10,
          communicationsRestantesFormateur || 10,
          consultationsRestantesAppelsOffres || 10,
          dateFinAbonnementGratuit || null
        ]
      );
    }

    res.json({ company: result.rows[0], message: 'Company profile updated successfully' });
  } catch (error) {
    console.error('Error updating company profile:', error);
    res.status(500).json({ error: 'Failed to update company profile' });
  }
});

// Upload company logo
router.post('/upload-logo', authenticate, upload.single('logo'), async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can upload logos' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Create logo URL - use relative path
    const logoUrl = `/uploads/logos/${req.file.filename}`;

    // Update company profile with logo URL
    await pool.query(
      'UPDATE companies SET logo_url = $1 WHERE user_id = $2',
      [logoUrl, req.user.id]
    );

    res.json({
      logoUrl,
      message: 'Logo uploaded successfully'
    });
  } catch (error) {
    console.error('Error uploading logo:', error);
    res.status(500).json({ error: 'Failed to upload logo' });
  }
});

// Get company favorites (trainers)
router.get('/favorites/trainers', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can access this' });
    }

    const result = await pool.query(
      `SELECT t.* FROM trainers t
       WHERE t.id IN (
         SELECT trainer_id FROM favorites WHERE user_id = $1 AND type = 'trainer'
       )
       ORDER BY t.created_at DESC`,
      [req.user.id]
    );

    res.json({ trainers: result.rows });
  } catch (error) {
    console.error('Error fetching favorite trainers:', error);
    res.status(500).json({ error: 'Failed to fetch favorite trainers' });
  }
});

// Remove favorite trainer
router.delete('/favorites/trainers/:trainerId', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can manage favorites' });
    }

    const { trainerId } = req.params;

    await pool.query(
      'DELETE FROM favorites WHERE user_id = $1 AND trainer_id = $2 AND type = $3',
      [req.user.id, trainerId, 'trainer']
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error removing favorite trainer:', error);
    res.status(500).json({ error: 'Failed to remove favorite trainer' });
  }
});

// Get company favorites (trainings)
router.get('/favorites/trainings', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can access this' });
    }

    const result = await pool.query(
      `SELECT t.* FROM trainings t
       WHERE t.id IN (
         SELECT training_id FROM favorites WHERE user_id = $1 AND type = 'training'
       )
       ORDER BY t.created_at DESC`,
      [req.user.id]
    );

    res.json({ trainings: result.rows });
  } catch (error) {
    console.error('Error fetching favorite trainings:', error);
    res.status(500).json({ error: 'Failed to fetch favorite trainings' });
  }
});

// Remove favorite training
router.delete('/favorites/trainings/:trainingId', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can manage favorites' });
    }

    const { trainingId } = req.params;

    await pool.query(
      'DELETE FROM favorites WHERE user_id = $1 AND training_id = $2 AND type = $3',
      [req.user.id, trainingId, 'training']
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error removing favorite training:', error);
    res.status(500).json({ error: 'Failed to remove favorite training' });
  }
});

// Get consultation requests
router.get('/consultation-requests', authenticate, async (req, res) => {
  try {
    await ensureConsultationRequestsTable();

    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can access this' });
    }

    const result = await pool.query(
      `SELECT * FROM consultation_requests 
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json({ requests: result.rows || [] });
  } catch (error) {
    console.error('Error fetching consultation requests:', error);
    res.status(500).json({ error: 'Failed to fetch consultation requests' });
  }
});

// Submit consultation request
router.post('/consultation-request', authenticate, async (req, res) => {
  try {
    await ensureConsultationRequestsTable();

    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can submit consultation requests' });
    }

    const { subject, message, preferredDate } = req.body;

    if (!subject || !message) {
      return res.status(400).json({ error: 'Subject and message are required' });
    }

    const result = await pool.query(
      `INSERT INTO consultation_requests (user_id, subject, message, preferred_date, status, created_at)
       VALUES ($1, $2, $3, $4, 'pending', NOW())
       RETURNING *`,
      [req.user.id, subject, message, preferredDate || null]
    );

    res.status(201).json({ request: result.rows[0] });
  } catch (error) {
    console.error('Error submitting consultation request:', error);
    res.status(500).json({ error: 'Failed to submit consultation request' });
  }
});

// Update company subscription status
router.put('/abonnement', authenticate, async (req, res) => {
  try {
    await ensureCompaniesTable();

    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can update subscription' });
    }

    const { statut_abonnement } = req.body;

    if (!statut_abonnement) {
      return res.status(400).json({ error: 'Subscription status is required' });
    }

    // Check if company profile exists
    const existingCompany = await pool.query(
      'SELECT id FROM companies WHERE user_id = $1',
      [req.user.id]
    );

    if (existingCompany.rows.length === 0) {
      return res.status(404).json({ error: 'Company profile not found' });
    }

    // Update subscription status
    const result = await pool.query(
      `UPDATE companies
       SET statut_abonnement = $1
       WHERE user_id = $2
       RETURNING *`,
      [statut_abonnement, req.user.id]
    );

    res.json({
      company: result.rows[0],
      message: 'Subscription updated successfully'
    });
  } catch (error) {
    console.error('Error updating subscription:', error);
    res.status(500).json({ error: 'Failed to update subscription' });
  }
});



// Get referral stats
router.get('/referral-stats', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ error: 'Only companies can check referral stats' });
    }

    const companyRes = await pool.query('SELECT id, referral_code FROM companies WHERE user_id = $1', [req.user.id]);
    if (companyRes.rows.length === 0) {
      return res.status(404).json({ error: 'Company not found' });
    }
    const company = companyRes.rows[0];

    // Ensure referral code exists
    if (!company.referral_code) {
      const newCode = 'REF-' + Math.random().toString(36).substr(2, 6).toUpperCase();
      await pool.query('UPDATE companies SET referral_code = $1 WHERE id = $2', [newCode, company.id]);
      company.referral_code = newCode;
    }

    const statsRes = await pool.query(
      `SELECT COUNT(*) as referral_count, 
              COALESCE(SUM(amount), 0) as total_credits_earned
       FROM credit_transactions
       WHERE company_id = $1 AND description LIKE 'Referral bonus%'`,
      [company.id]
    );

    res.json({
      referral_code: company.referral_code,
      referral_count: parseInt(statsRes.rows[0].referral_count),
      total_credits_earned: parseInt(statsRes.rows[0].total_credits_earned)
    });
  } catch (error) {
    console.error('Error fetching referral stats:', error);
    res.status(500).json({ error: 'Failed to fetch referral stats' });
  }
});

// Get company public profile by ID
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ID is a number
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid company ID' });
    }

    const result = await pool.query(
      `SELECT c.id, c.company_name, c.logo_url, c.domaine_activites, c.domain, 
              c.address_1, c.company_type, 
              c.responsible_name, c.responsible_title,
              c.statut_abonnement,
              -- Use company specific contact info if available, otherwise fallback to user info
              COALESCE(NULLIF(c.phone_1, ''), NULLIF(c.phone_2, ''), u.phone) as phone,
              COALESCE(NULLIF(c.email_1, ''), NULLIF(c.email_2, ''), u.email) as email
       FROM companies c
       JOIN users u ON c.user_id = u.id
       WHERE c.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Company not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching company details:', error);
    res.status(500).json({ error: 'Failed to fetch company details' });
  }
});


export default router;
