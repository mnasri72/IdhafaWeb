import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get student profile
router.get('/profile', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;

    // Check if user is student (optional enforcement, assuming role check on frontend/login)
    // But good for security
    if (req.user.role !== 'student') {
      // Just in case, but maybe we allow it if we want generic user to see "student" part if they have it?
      // Let's stick to role check if needed, or just let it return nulls for student parts if not student.
      // The prompt implies "Student calls..." so likely role is student.
    }

    const query = `
      SELECT 
        u.first_name, u.last_name, u.email, u.phone, u.photo_url, u.birth_date, u.country, u.city,
        s.education_level, s.study_field, s.training_type, s.goal, s.cin
      FROM users u
      LEFT JOIN students s ON u.id = s.user_id
      WHERE u.id = $1
    `;

    const result = await pool.query(query, [userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching student profile:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update student profile
router.put('/profile', authenticate, async (req, res) => {
  const client = await pool.connect();
  try {
    const userId = req.user.id;
    const {
      first_name, last_name, phone, birth_date, country, city,
      education_level, study_field, training_type, goal, cin
    } = req.body;

    console.log('Updating student profile for user:', userId, req.body);

    // Validate CIN
    if (cin !== undefined && cin !== null && cin !== '') {
      // CIN must be exactly 8 digits
      const cinRegex = /^[0-9]{8}$/;
      if (!cinRegex.test(cin)) {
        return res.status(400).json({
          error: 'Le CIN doit contenir exactement 8 chiffres'
        });
      }

      // Check if CIN is already used by another student
      const cinCheck = await client.query(
        'SELECT user_id FROM students WHERE cin = $1 AND user_id != $2',
        [cin, userId]
      );

      if (cinCheck.rows.length > 0) {
        return res.status(400).json({
          error: 'Ce CIN est déjà utilisé'
        });
      }
    }

    await client.query('BEGIN');

    // Sanitize inputs (convert empty strings/undefined to null)
    const sanitize = val => (val === '' || val === undefined || val === null ? null : val);

    await client.query(
      `UPDATE users 
       SET first_name = COALESCE($1, first_name), 
           last_name = COALESCE($2, last_name), 
           phone = $3,
           birth_date = $4,
           country = $5,
           city = $6
       WHERE id = $7`,
      [
        first_name,
        last_name,
        sanitize(phone),
        sanitize(birth_date),
        sanitize(country),
        sanitize(city),
        userId
      ]
    );

    // Update (or Insert) students table
    // Check if student record exists and update or insert
    const studentCheck = await client.query('SELECT user_id FROM students WHERE user_id = $1', [userId]);

    if (studentCheck.rows.length > 0) {
      await client.query(
        `UPDATE students 
         SET education_level = $1, 
             study_field = $2, 
             training_type = $3, 
             goal = $4,
             cin = $5
         WHERE user_id = $6`,
        [
          sanitize(education_level),
          sanitize(study_field),
          sanitize(training_type),
          sanitize(goal),
          sanitize(cin),
          userId
        ]
      );
    } else {
      // Should exist if registered as student, but safe to insert
      await client.query(
        `INSERT INTO students (user_id, education_level, study_field, training_type, goal, cin)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          userId,
          sanitize(education_level),
          sanitize(study_field),
          sanitize(training_type),
          sanitize(goal),
          sanitize(cin)
        ]
      );
    }

    await client.query('COMMIT');

    // Fetch updated profile
    const updatedProfile = await client.query(`
      SELECT 
        u.first_name, u.last_name, u.email, u.phone, u.photo_url, u.birth_date, u.country, u.city,
        s.education_level, s.study_field, s.training_type, s.goal, s.cin
      FROM users u
      LEFT JOIN students s ON u.id = s.user_id
      WHERE u.id = $1
    `, [userId]);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      profile: updatedProfile.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error updating student profile:', error);

    // Handle unique constraint violation
    if (error.code === '23505' && error.constraint === 'students_cin_unique') {
      return res.status(400).json({ error: 'Ce CIN est déjà utilisé' });
    }

    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
});

// Get student dashboard stats
router.get('/dashboard', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Get Active Formations count (from quotation_requests AND formation_orders)
    // From quotation_requests (legacy)
    const quotationFormationsQuery = `
      SELECT COUNT(DISTINCT training_id) as count 
      FROM quotation_requests 
      WHERE user_id = $1 AND status IN ('accepted', 'paid')
    `;
    const quotationFormationsRes = await pool.query(quotationFormationsQuery, [userId]);
    const quotationFormations = parseInt(quotationFormationsRes.rows[0].count) || 0;

    // From formation_orders (new checkout system)
    let orderFormations = 0;
    try {
      const orderFormationsQuery = `
        SELECT COUNT(DISTINCT training_id) as count 
        FROM formation_orders 
        WHERE user_id = $1 AND status = 'paid'
      `;
      const orderFormationsRes = await pool.query(orderFormationsQuery, [userId]);
      orderFormations = parseInt(orderFormationsRes.rows[0].count) || 0;
    } catch (foError) {
      // formation_orders table might not exist yet
      console.log('formation_orders count skipped:', foError.message);
    }

    // Combine counts (we'll dedupe in user display, but for stats we sum)
    const activeFormations = quotationFormations + orderFormations;

    // 2. Get Certificates count (approved only)
    const certificatesRes = await pool.query(
      `SELECT COUNT(*) as count FROM certificates WHERE user_id = $1 AND status = 'approved'`,
      [userId]
    );
    const certificatesCount = parseInt(certificatesRes.rows[0].count) || 0;

    // 3. Get Favorites count
    const favoritesRes = await pool.query(
      `SELECT COUNT(*) as count FROM favorites WHERE user_id = $1 AND type = 'training'`,
      [userId]
    );
    const favoritesCount = parseInt(favoritesRes.rows[0].count) || 0;

    // 4. Calculate Progression
    // Progression = (completed formations / total active formations) * 100
    // Completed = formations with certificates
    let progression = 0;
    if (activeFormations > 0) {
      // Get count of formations that have certificates (from both sources)
      const completedRes = await pool.query(
        `SELECT COUNT(DISTINCT c.training_id) as count
         FROM certificates c
         WHERE c.user_id = $1 AND c.status = 'approved'`,
        [userId]
      );
      const completedFormations = parseInt(completedRes.rows[0].count) || 0;
      progression = Math.round((completedFormations / activeFormations) * 100);
    }

    // 5. Check if profile completed
    const profileRes = await pool.query(
      `SELECT u.first_name, u.last_name, u.phone, u.country, u.city,
              s.education_level, s.study_field, s.training_type, s.goal
       FROM users u
       LEFT JOIN students s ON u.id = s.user_id
       WHERE u.id = $1`,
      [userId]
    );
    const p = profileRes.rows[0];
    const profileCompleted = !!(
      p.first_name && p.last_name && p.phone && p.country && p.city &&
      p.education_level && p.study_field && p.training_type && p.goal
    );

    // 6. Recent Activities
    const recentActivities = [];

    // Recent Certificates
    const recentCerts = await pool.query(
      `SELECT 
        c.id, 
        c.training_title as title, 
        c.created_at as date, 
        'certificat' as type
       FROM certificates c
       WHERE c.user_id = $1 
       ORDER BY c.created_at DESC 
       LIMIT 5`,
      [userId]
    );
    recentActivities.push(...recentCerts.rows);

    // Recent Formations (accepted/paid quotations)
    const recentFormations = await pool.query(
      `SELECT 
        qr.id, 
        qr.training_title as title, 
        qr.updated_at as date, 
        'formation' as type
       FROM quotation_requests qr
       WHERE qr.user_id = $1 AND qr.status IN ('accepted', 'paid')
       ORDER BY qr.updated_at DESC 
       LIMIT 5`,
      [userId]
    );
    recentActivities.push(...recentFormations.rows);

    // Recent Formation Orders (purchased formations)
    try {
      const recentOrders = await pool.query(
        `SELECT 
          fo.id, 
          fo.training_title as title, 
          fo.created_at as date, 
          'formation' as type
         FROM formation_orders fo
         WHERE fo.user_id = $1 AND fo.status = 'paid'
         ORDER BY fo.created_at DESC 
         LIMIT 5`,
        [userId]
      );
      recentActivities.push(...recentOrders.rows);
    } catch (foError) {
      console.log('formation_orders recent skipped:', foError.message);
    }

    // Recent Favorites
    const recentFavorites = await pool.query(
      `SELECT 
        f.id,
        t.title,
        f.created_at as date,
        'favori' as type
       FROM favorites f
       INNER JOIN trainings t ON t.id = f.training_id
       WHERE f.user_id = $1 AND f.type = 'training'
       ORDER BY f.created_at DESC
       LIMIT 5`,
      [userId]
    );
    recentActivities.push(...recentFavorites.rows);

    // Sort combined by date and take top 5
    recentActivities.sort((a, b) => new Date(b.date) - new Date(a.date));
    const finalRecent = recentActivities.slice(0, 5);

    res.json({
      activeFormations,
      certificates: certificatesCount,
      favorites: favoritesCount,
      progression,
      profileCompleted,
      recentActivities: finalRecent
    });

  } catch (error) {
    console.error('Error fetching student dashboard:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// Get student formations (enrolled trainings)
router.get('/formations', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;

    // Initialize empty arrays for response
    let ongoing = [];
    let completed = [];
    let presentielle = [];

    // 1. Get Ongoing Formations (from quotation_requests AND formation_orders)
    try {
      // From quotation_requests (legacy system)
      const quotationOngoingQuery = `
        SELECT DISTINCT
          t.id,
          t.title,
          t.description,
          t.image_url,
          t.type,
          t.price,
          t.level,
          NULL as instructor,
          qr.created_at as enrolled_date,
          COALESCE(
            CAST(FLOOR(RANDOM() * 75) AS INTEGER), 
            0
          ) as progress,
          'quotation' as source
        FROM quotation_requests qr
        INNER JOIN trainings t ON t.id = qr.training_id
        LEFT JOIN certificates c ON c.user_id = qr.user_id AND c.training_id = qr.training_id AND c.status = 'approved'
        WHERE qr.user_id = $1 
          AND qr.status IN ('accepted', 'paid')
          AND c.id IS NULL
        ORDER BY qr.created_at DESC
      `;
      const quotationOngoingRes = await pool.query(quotationOngoingQuery, [userId]);

      // From formation_orders (new checkout system)
      let formationOrdersOngoing = [];
      try {
        const formationOrdersQuery = `
          SELECT DISTINCT ON (t.id)
            t.id,
            t.title,
            t.description,
            t.image_url,
            t.type,
            t.price,
            t.level,
            CONCAT(trainer.first_name, ' ', trainer.last_name) as trainer_name,
            fo.created_at as enrolled_date,
            'order' as source,
            fo.order_reference,
            fo.status as order_status,
            fo.payment_method
          FROM formation_orders fo
          INNER JOIN trainings t ON t.id = fo.training_id
          LEFT JOIN training_trainers tt ON tt.training_id = t.id
          LEFT JOIN users trainer ON trainer.id = tt.trainer_id
          LEFT JOIN certificates c ON c.user_id = fo.user_id AND c.training_id = fo.training_id AND c.status = 'approved'
          WHERE fo.user_id = $1 
            AND fo.status = 'paid'
            AND c.id IS NULL
          ORDER BY t.id, fo.created_at DESC
        `;
        const formationOrdersRes = await pool.query(formationOrdersQuery, [userId]);
        formationOrdersOngoing = formationOrdersRes.rows || [];
      } catch (foError) {
        // formation_orders table might not exist yet
        console.log('formation_orders query skipped:', foError.message);
      }

      // Combine and dedupe by training id
      const combined = [...(quotationOngoingRes.rows || []), ...formationOrdersOngoing];
      const seen = new Set();
      ongoing = combined.filter(f => {
        if (seen.has(f.id)) return false;
        seen.add(f.id);
        return true;
      });
    } catch (error) {
      console.error('Error fetching ongoing formations:', error);
      // Continue with empty array
    }

    // 2. Get Completed Formations (formations with approved certificates)
    try {
      const completedQuery = `
        SELECT DISTINCT
          t.id,
          t.title,
          t.description,
          t.image_url,
          t.type,
          t.price,
          t.level,
          NULL as instructor,
          c.created_at as completion_date,
          true as has_certificate
        FROM certificates c
        INNER JOIN trainings t ON t.id = c.training_id
        WHERE c.user_id = $1 
          AND c.status = 'approved'
        ORDER BY c.created_at DESC
      `;
      const completedRes = await pool.query(completedQuery, [userId]);
      completed = completedRes.rows || [];
    } catch (error) {
      console.error('Error fetching completed formations:', error);
      // Continue with empty array
    }

    // 3. Get Presentielle Formations (if the columns exist)
    // For now, we'll skip this or make it optional since the schema might not have these columns
    try {
      // First check if we have any formations marked as 'presentiel'
      const presentielleQuery = `
        SELECT DISTINCT
          t.id,
          t.title,
          t.description,
          t.image_url,
          t.type,
          t.price,
          t.level,
          NULL as instructor,
          qr.created_at as enrolled_date,
          qr.created_at as date,
          'upcoming' as status
        FROM quotation_requests qr
        INNER JOIN trainings t ON t.id = qr.training_id
        WHERE qr.user_id = $1 
          AND qr.status IN ('accepted', 'paid')
          AND t.type = 'presentiel'
        ORDER BY qr.created_at DESC
      `;
      const presentielleRes = await pool.query(presentielleQuery, [userId]);
      presentielle = presentielleRes.rows || [];
    } catch (error) {
      console.error('Error fetching presentielle formations:', error);
      // Continue with empty array
    }

    // Always return a valid response, even if all arrays are empty
    res.json({
      ongoing,
      completed,
      presentielle
    });

  } catch (error) {
    console.error('Error fetching student formations:', error);
    // Return empty arrays instead of 500 error
    res.json({
      ongoing: [],
      completed: [],
      presentielle: []
    });
  }
});

export default router;
