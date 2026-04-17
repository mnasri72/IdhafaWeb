import express from 'express';
import pool from '../config/database.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.js';
import { emitToUser } from '../utils/socket.js';

const router = express.Router();

// Get all trainers with filters (public, credits charged when viewing individual profiles)
router.get('/', optionalAuthenticate, async (req, res) => {
  try {
    const { specialty, region, search, page = 1, limit = 12, category, years_experience, cv_type, professional_status, availability, featured, new_trainers } = req.query;

    // Initialize variables
    const isGuest = !req.user;
    let companyId = null;

    // Get company ID for logging purposes
    if (!isGuest && req.user.role === 'company') {
      try {
        const compRow = await pool.query(
          `SELECT id FROM companies WHERE user_id = $1`,
          [req.user.id]
        );
        if (compRow.rows.length > 0) {
          companyId = compRow.rows[0].id;
        }
      } catch (err) {
        console.warn('[trainers] failed to fetch company info:', err?.message || err);
      }
    }

    console.log(`[trainers] List request. User: ${isGuest ? 'guest' : req.user.role}, CompanyId: ${companyId}, Featured: ${featured}, New: ${new_trainers}`);

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 12;
    const offset = (pageNum - 1) * limitNum;

    // Build WHERE clause based on filters (from Develop)
    let whereConditions = ['u.is_approved = TRUE'];
    let params = [];
    let paramIndex = 1;

    // Filter by featured trainers
    if (featured === 'true') {
      whereConditions.push(`t.is_featured = TRUE`);
    }

    // Filter by new trainers (joined in last 30 days)
    if (new_trainers === 'true') {
      whereConditions.push(`u.created_at >= NOW() - INTERVAL '30 days'`);
    }

    // Filter by specialty if provided
    if (specialty && specialty.trim()) {
      whereConditions.push(`t.specialties @> $${paramIndex}::text[]`);
      params.push([specialty]);
      paramIndex++;
    }

    // Filter by category (using domain)
    if (category && category.trim()) {
      whereConditions.push(`(t.domaine ILIKE $${paramIndex} OR t.domain_focus ILIKE $${paramIndex})`);
      params.push(`%${category.trim()}%`);
      paramIndex++;
    }

    // Filter by years_experience
    if (years_experience) {
      if (years_experience === '0-2') whereConditions.push(`t.years_experience BETWEEN 0 AND 2`);
      else if (years_experience === '3-5') whereConditions.push(`t.years_experience BETWEEN 3 AND 5`);
      else if (years_experience === '5-10') whereConditions.push(`t.years_experience BETWEEN 5 AND 10`);
      else if (years_experience === '10+') whereConditions.push(`t.years_experience >= 10`);
    }

    // Filter by cv_type
    if (cv_type && cv_type !== '') {
      const hasMalek = `(t.cv_malek_url IS NOT NULL OR t.has_cv_malek = TRUE OR EXISTS (SELECT 1 FROM trainer_documents td WHERE td.trainer_id = t.id AND td.type = 'cv_malek'))`;
      const hasStandard = `(t.cv_url IS NOT NULL OR EXISTS (SELECT 1 FROM trainer_documents td WHERE td.trainer_id = t.id AND td.type = 'cv_standard'))`;

      if (cv_type === 'malek') {
        whereConditions.push(hasMalek);
      } else if (cv_type === 'standard') {
        whereConditions.push(hasStandard);
      } else if (cv_type === 'both' || cv_type === 'all') {
        whereConditions.push(`${hasMalek} AND ${hasStandard}`);
      }
    }

    // Filter by professional_status
    if (professional_status && professional_status !== '') {
      whereConditions.push(`t.professional_status ILIKE $${paramIndex}`);
      params.push(`%${professional_status}%`);
      paramIndex++;
    }

    // Filter by availability
    if (availability && availability !== '') {
      whereConditions.push(`t.availability_status = $${paramIndex}`);
      params.push(availability);
      paramIndex++;
    }

    // Filter by search (name or domain)
    if (search && search.trim()) {
      whereConditions.push(`(
        u.first_name ILIKE $${paramIndex} OR 
        u.last_name ILIKE $${paramIndex} OR 
        (u.first_name || ' ' || u.last_name) ILIKE $${paramIndex} OR
        (u.last_name || ' ' || u.first_name) ILIKE $${paramIndex} OR
        t.domaine ILIKE $${paramIndex} OR
        array_to_string(t.specialties, ' ') ILIKE $${paramIndex}
      )`);
      const searchTerm = `%${search.trim()}%`;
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
    const totalPages = Math.ceil(totalCount / limitNum);

    // Fetch trainers with pagination (HEAD structure + Develop columns)
    const query = `
      SELECT 
        t.*,
        COALESCE(t.rating, 0)::float AS rating,
        u.first_name, u.last_name, u.email, u.phone, u.created_at as member_since,
        tps.show_email, tps.show_phone, tps.show_photo, tps.show_rating, tps.show_availability,
        ROW_NUMBER() OVER (ORDER BY t.rating DESC, t.intervention_count DESC) as row_num
      FROM trainers t
      JOIN users u ON t.user_id = u.id
      LEFT JOIN trainer_privacy_settings tps ON t.user_id = tps.trainer_id
      WHERE ${whereClause}
      ORDER BY t.rating DESC, t.intervention_count DESC 
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    // Add limit and offset to params
    params.push(limitNum, offset);

    const result = await pool.query(query, params);

    // All trainers visible - credits are charged when viewing individual profiles
    const trainers = result.rows.map((trainer) => {
      // If not admin/moderator, remove administrative fields
      if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'moderator')) {
        delete trainer.can_create_trainings;
      }

      const trainerData = {
        ...trainer,
        isBlurred: false, // No blur - credits system handles access control
        canUnlock: false
      };

      // Privacy settings still apply
      const isAdminOrModerator = req.user && (req.user.role === 'admin' || req.user.role === 'moderator');
      const privacyShowEmail = trainer.show_email !== false;
      const privacyShowPhone = trainer.show_phone !== false;
      const privacyShowPhoto = trainer.show_photo !== false;

      if (!isAdminOrModerator) {
        if (!privacyShowEmail) {
          trainerData.email = 'N/A';
        }
        if (!privacyShowPhone) {
          trainerData.phone = 'N/A';
        }
        if (!privacyShowPhoto) {
          trainerData.photo_url = null;
        }
      }

      return trainerData;
    });

    // Fetch availability data for all trainers and compute their status
    const trainerIds = trainers.map(t => t.id);
    if (trainerIds.length > 0) {
      const availabilitiesResult = await pool.query(`
        SELECT trainer_id, available
        FROM trainer_availabilities
        WHERE trainer_id = ANY($1::int[])
        AND date >= date_trunc('month', CURRENT_DATE)
      `, [trainerIds]);

      // Group availabilities by trainer_id
      const availabilitiesByTrainer = {};
      availabilitiesResult.rows.forEach(row => {
        if (!availabilitiesByTrainer[row.trainer_id]) {
          availabilitiesByTrainer[row.trainer_id] = [];
        }
        availabilitiesByTrainer[row.trainer_id].push(row);
      });

      // Compute availability_status for each trainer
      trainers.forEach(trainer => {
        const trainerAvailabilities = availabilitiesByTrainer[trainer.id] || [];

        if (trainerAvailabilities.length > 0) {
          const availableCount = trainerAvailabilities.filter(a => a.available === true).length;
          const unavailableCount = trainerAvailabilities.filter(a => a.available === false).length;
          const totalDays = trainerAvailabilities.length;

          if (unavailableCount >= totalDays * 0.7) {
            trainer.availability_status = 'unavailable';
          } else if (availableCount >= totalDays * 0.7) {
            trainer.availability_status = 'available';
          } else if (availableCount > 0 || unavailableCount > 0) {
            trainer.availability_status = 'busy';
          } else {
            trainer.availability_status = 'undefined';
          }
        } else {
          // No availability data - keep existing status or set to undefined
          trainer.availability_status = trainer.availability_status || 'undefined';
        }
      });
    }

    res.json({
      trainers,
      isGuest,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalCount,
        totalPages
      }
    });
  } catch (error) {
    console.error('Get trainer error:', error);
    res.status(500).json({ error: 'Failed to fetch trainer' });
  }
});


// Get trainer's portfolio (public)
router.get('/:id/portfolio', optionalAuthenticate, async (req, res) => {
  try {
    const { id } = req.params;

    // Fetch projects linked to this trainer ID
    const result = await pool.query(
      `SELECT * FROM trainer_portfolio_projects 
       WHERE trainer_id = $1 
       ORDER BY year DESC, created_at DESC`,
      [id]
    );

    res.json({ success: true, projects: result.rows });
  } catch (error) {
    console.error('Get trainer portfolio error:', error);
    res.status(500).json({ error: 'Failed to fetch portfolio' });
  }
});

// Send invitation to trainer (protected)
router.post('/:id/invite', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;

    console.log('═══════════════════════════════════════════════════════');
    console.log('[Invite] 📨 NEW INVITATION REQUEST');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`[Invite] Trainer ID from URL: ${id}`);
    console.log(`[Invite] Sender User ID: ${req.user.id}`);
    console.log(`[Invite] Sender Role: ${req.user.role}`);
    console.log(`[Invite] Sender Email: ${req.user.email}`);
    console.log(`[Invite] Message length: ${message?.length || 0}`);
    console.log(`[Invite] Message content: "${message}"`);

    // Get trainer's user_id
    console.log(`[Invite] 🔍 Looking up trainer with ID: ${id}...`);
    const trainerResult = await pool.query('SELECT user_id FROM trainers WHERE id = $1', [id]);

    if (trainerResult.rows.length === 0) {
      console.log(`[Invite] ❌ ERROR: Trainer with ID ${id} not found in database`);
      return res.status(404).json({ error: 'Trainer not found' });
    }

    const receiver_id = trainerResult.rows[0].user_id;
    console.log(`[Invite] ✅ Found trainer! Trainer user_id: ${receiver_id}`);

    // Get receiver details for logging
    const receiverDetails = await pool.query('SELECT first_name, last_name, email FROM users WHERE id = $1', [receiver_id]);
    if (receiverDetails.rows.length > 0) {
      const r = receiverDetails.rows[0];
      console.log(`[Invite] Receiver: ${r.first_name} ${r.last_name} (${r.email})`);
    }

    // Check if invitation already exists
    console.log(`[Invite] 🔍 Checking for existing invitation (any status)...`);
    const existingInvitation = await pool.query(
      'SELECT id, status, created_at FROM invitations WHERE sender_id = $1 AND receiver_id = $2',
      [req.user.id, receiver_id]
    );

    if (existingInvitation.rows.length > 0) {
      const existing = existingInvitation.rows[0];
      console.log(`[Invite] ⚠️  Found existing invitation (ID: ${existing.id}, Status: ${existing.status})`);

      let errorMessage = 'Une invitation existe déjà pour ce formateur.';
      if (existing.status === 'sent' || existing.status === 'viewed') {
        errorMessage = 'Une invitation est déjà en attente pour ce formateur.';
      } else if (existing.status === 'accepted') {
        errorMessage = 'Vous êtes déjà connecté avec ce formateur.';
      } else if (existing.status === 'rejected') {
        errorMessage = 'Une invitation précédente a été refusée.';
      }

      return res.status(409).json({
        error: errorMessage,
        status: existing.status
      });
    }

    console.log(`[Invite] No existing invitation found, creating new one...`);

    console.log(`[Invite] 🏢 Sender is a company, checking credits...`);
    try {
      const comp = await pool.query('SELECT credits FROM companies WHERE user_id = $1', [req.user.id]);
      if (comp.rows.length > 0) {
        const c = comp.rows[0];
        const credits = c.credits || 0;
        const cost = 5; // Cost per invitation

        console.log(`[Invite] Company credits: ${credits}, Cost: ${cost}`);

        if (credits < cost) {
          console.log(`[Invite] ❌ Insufficient credits! Rejecting invitation.`);
          console.log('═══════════════════════════════════════════════════════\n');
          return res.status(403).json({ error: 'Solde insuffisant. Veuillez recharger vos crédits pour envoyer des invitations.' });
        }

        // Deduct credits
        console.log(`[Invite] Deducting ${cost} credits...`);
        await pool.query('UPDATE companies SET credits = credits - $1 WHERE user_id = $2', [cost, req.user.id]);

        // Log transaction
        const companyIdRes = await pool.query('SELECT id FROM companies WHERE user_id = $1', [req.user.id]);
        if (companyIdRes.rows.length > 0) {
          await pool.query(
            'INSERT INTO credit_transactions (company_id, amount, description) VALUES ($1, $2, $3)',
            [companyIdRes.rows[0].id, -cost, `Invitation envoyée au formateur #${id}`]
          );
        }

        console.log(`[Invite] ✅ Credits deducted. New balance: ${credits - cost}`);
      } else {
        console.log(`[Invite] ⚠️  No company record found for this user`);
      }
    } catch (err) {
      console.error(`[Invite] ⚠️  Error checking communication counter:`, err.message);
    }


    console.log(`[Invite] 💾 Creating invitation in database...`);
    const result = await pool.query(`
      INSERT INTO invitations(sender_id, receiver_id, message, status)
      VALUES($1, $2, $3, 'sent')
      RETURNING *
    `, [req.user.id, receiver_id, message]);

    const invitation = result.rows[0];
    console.log(`[Invite] ✅ SUCCESS! Invitation created with ID: ${invitation.id}`);

    // Notify trainer via socket
    emitToUser(receiver_id, 'new_invitation', {
      invitation,
      sender: {
        id: req.user.id,
        role: req.user.role
      }
    });

    res.status(201).json({ invitation });
  } catch (error) {
    console.error('[Invite] ❌ CRITICAL ERROR:', error);
    console.error('[Invite] Error stack:', error.stack);
    console.log('═══════════════════════════════════════════════════════\n');
    res.status(500).json({ error: 'Failed to send invitation' });
  }
});

// Get trainer's invitations (protected)
router.get('/invitations/received', authenticate, async (req, res) => {
  try {
    console.log('\n' + '█'.repeat(70));
    console.log('█  FORCE DEBUG: FETCHING INVITATIONS');
    console.log('█'.repeat(70));
    console.log(`█  Logged-in User ID: ${req.user.id}`);
    console.log(`█  User Role: "${req.user.role}"`);
    console.log(`█  User Email: ${req.user.email}`);
    console.log('█'.repeat(70) + '\n');

    const { status, limit = 50, offset = 0 } = req.query;

    // FORCE FIX 1: Get ALL invitations for this user_id regardless of role
    let query = `
      SELECT i.*, u.first_name, u.last_name, u.email, c.company_name, c.id as company_id
      FROM invitations i
      JOIN users u ON i.sender_id = u.id
      LEFT JOIN companies c ON c.user_id = u.id
      WHERE i.receiver_id = $1
      `;
    const params = [req.user.id];

    if (status) {
      params.push(status);
      query += ` AND i.status = $${params.length} `;
    }
    query += ` ORDER BY i.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2} `;
    params.push(limit, offset);

    console.log('🔍 EXECUTING QUERY:');
    console.log('   SQL:', query.replace(/\s+/g, ' '));
    console.log('   Params:', params);
    console.log('');

    const result = await pool.query(query, params);

    console.log(`📊 QUERY RESULT: ${result.rows.length} row(s) returned from database\n`);

    // Return real data or empty array - NO MOCK DATA
    if (result.rows.length > 0) {
      console.log('✅ FOUND REAL INVITATIONS:');
      result.rows.forEach((inv, index) => {
        console.log(`\n   ${index + 1}. Invitation ID: ${inv.id}`);
        console.log(`      From: ${inv.company_name || `${inv.first_name} ${inv.last_name}`} (${inv.email})`);
        console.log(`      Status: ${inv.status}`);
        console.log(`      Message: "${inv.message?.substring(0, 50)}..."`);
        console.log(`      Created: ${inv.created_at}`);
      });
      console.log('\n✅ RETURNING REAL DATA TO FRONTEND');
      console.log('█'.repeat(70) + '\n');
    } else {
      console.log('📭 NO INVITATIONS FOUND for this trainer');
      console.log('✅ Returning empty array (no mock data)');
      console.log('█'.repeat(70) + '\n');
    }

    // Mark 'sent' invitations as 'viewed'
    const sentInvIds = result.rows.filter(i => i.status === 'sent').map(i => i.id);
    if (sentInvIds.length > 0) {
      await pool.query(`
        UPDATE invitations 
        SET status = 'viewed', is_seen = true, seen_at = CURRENT_TIMESTAMP 
        WHERE id = ANY($1)
      `, [sentInvIds]);

      // Notify senders via socket
      sentInvIds.forEach(async (id) => {
        const inv = result.rows.find(i => i.id === id);
        if (inv) {
          emitToUser(inv.sender_id, 'invitation_seen', {
            invitationId: id,
            status: 'viewed'
          });
        }
      });
    }

    return res.json({ invitations: result.rows });

  } catch (error) {
    console.error('\n' + '█'.repeat(70));
    console.error('█  CRITICAL ERROR IN GET /invitations/received');
    console.error('█'.repeat(70));
    console.error('Error:', error);
    console.error('Stack:', error.stack);
    console.error('█'.repeat(70) + '\n');

    return res.status(500).json({
      error: 'Failed to fetch invitations',
      invitations: []
    });
  }
});

// Get trainer's sent invitations (protected)
router.get('/invitations/sent', authenticate, async (req, res) => {
  try {
    console.log('\n[SENT INVITATIONS] Fetching for user:', req.user.id);

    const { status, limit = 50, offset = 0, trainer_id } = req.query;

    // Base params
    const params = [req.user.id];
    let query = `
      SELECT i.*, u.first_name, u.last_name, u.email, c.company_name
      FROM invitations i
      JOIN users u ON i.receiver_id = u.id
      LEFT JOIN companies c ON c.user_id = u.id
      WHERE i.sender_id = $1
    `;

    // Filter by specific trainer if requested
    if (trainer_id) {
      // First resolve the trainer's user_id
      const trainerRes = await pool.query('SELECT user_id FROM trainers WHERE id = $1', [trainer_id]);
      if (trainerRes.rows.length > 0) {
        const targetUserId = trainerRes.rows[0].user_id;
        params.push(targetUserId);
        query += ` AND i.receiver_id = $${params.length} `;
      } else {
        // Provided trainer_id invalid - return empty
        return res.json({ invitations: [] });
      }
    }

    if (status) {
      params.push(status);
      query += ` AND i.status = $${params.length} `;
    }

    query += ` ORDER BY i.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2} `;

    // Add limit and offset
    params.push(limit, offset);

    const result = await pool.query(query, params);

    console.log(`[SENT INVITATIONS] Found ${result.rows.length} sent invitations`);
    if (result.rows.length === 0) {
      console.log('[SENT INVITATIONS] No sent invitations - returning empty array');
    }

    res.json({ invitations: result.rows });
  } catch (error) {
    console.error('Get sent invitations error:', error);
    res.status(500).json({ error: 'Failed to fetch sent invitations', invitations: [] });
  }
});

// Invitations summary for trainer
router.get('/invitations/summary', authenticate, async (req, res) => {
  try {
    const receivedRes = await pool.query(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN status IN ('sent', 'viewed') THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) AS accepted,
        SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected
       FROM invitations WHERE receiver_id = $1`,
      [req.user.id]
    );

    const sentRes = await pool.query(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN status IN ('sent', 'viewed') THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) AS accepted,
        SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected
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

    const invitation = result.rows[0];

    // Notify sender via socket
    emitToUser(invitation.sender_id, 'invitation_status_update', {
      invitationId: invitation.id,
      status: invitation.status
    });

    // If invitation is accepted, automatically create a conversation
    if (status === 'accepted') {
      console.log('[INVITATION] Invitation accepted, attempting to create conversation');
      console.log('[INVITATION] Current user (trainer) user_id:', req.user.id);

      try {
        // Get trainer_id for the current user
        const trainerResult = await pool.query(
          'SELECT id FROM trainers WHERE user_id = $1',
          [req.user.id]
        );

        if (trainerResult.rows.length > 0) {
          const trainerId = trainerResult.rows[0].id;
          const senderUserId = invitation.sender_id;

          // Get company_id from the sender user_id
          const companyResult = await pool.query(
            'SELECT id FROM companies WHERE user_id = $1',
            [senderUserId]
          );

          if (companyResult.rows.length > 0) {
            const actualCompanyId = companyResult.rows[0].id;
            let conversationId = null;

            // Check if conversation already exists
            const existingConv = await pool.query(
              'SELECT id FROM conversations WHERE company_id = $1 AND trainer_id = $2',
              [actualCompanyId, trainerId]
            );

            if (existingConv.rows.length === 0) {
              // Create new conversation
              console.log('[INVITATION] Creating conversation...');
              const convResult = await pool.query(`
                INSERT INTO conversations (company_id, trainer_id)
                VALUES ($1, $2)
                RETURNING id
              `, [actualCompanyId, trainerId]);
              conversationId = convResult.rows[0].id;

              // IMPORTANT: The invitation message MUST become the first chat message
              await pool.query(
                `INSERT INTO messages (conversation_id, sender_id, content, type)
                 VALUES ($1, $2, $3, 'invitation')`,
                [conversationId, invitation.sender_id, invitation.message]
              );
              console.log('[INVITATION] Invitation message inserted as first chat message');

              // Notify company that invitation was accepted
              emitToUser(senderUserId, 'invitation_responded', {
                invitationId: id,
                status: 'accepted',
                conversationId
              });
              console.log(`✅ [INVITATION] Conversation created:`, conversationId);
            } else {
              conversationId = existingConv.rows[0].id;
              console.log('[INVITATION] Conversation already exists:', conversationId);
            }

            // Send reply message if provided
            const { message } = req.body;
            if (conversationId && message && message.trim()) {
              console.log('[INVITATION] Sending reply message...');
              await pool.query(
                'INSERT INTO messages (conversation_id, sender_id, content) VALUES ($1, $2, $3)',
                [conversationId, req.user.id, message.trim()]
              );

              // Update conversation updated_at
              await pool.query(
                'UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = $1',
                [conversationId]
              );
              console.log('[INVITATION] Reply message sent');
            }

          } else {
            console.error('[INVITATION] ❌ No company found for user_id:', senderUserId);
          }
        } else {
          console.error('[INVITATION] ❌ No trainer found for user_id:', req.user.id);
        }
      } catch (convError) {
        console.error('[INVITATION] ❌ Error creating conversation:', convError);
        console.error('[INVITATION] Stack:', convError.stack);
        // Don't fail the invitation response if conversation creation fails
      }
    }

    res.json({ invitation });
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
      'SELECT id FROM reviews WHERE user_id = $1 AND trainer_id = $2',
      [req.user.id, reviewee_id]
    );

    if (existingReview.rows.length > 0) {
      return res.status(400).json({ error: 'Vous avez déjà évalué ce formateur' });
    }

    // Create the review
    const result = await pool.query(`
      INSERT INTO reviews(user_id, trainer_id, rating, comment)
    VALUES($1, $2, $3, $4)
      RETURNING id, user_id, trainer_id, rating, comment, created_at
      `, [req.user.id, reviewee_id, rating, comment.trim()]);

    const review = result.rows[0];

    // Update trainer's average rating and total reviews
    const ratingUpdate = await pool.query(`
      UPDATE trainers
      SET rating = (
      SELECT COALESCE(AVG(rating), 0)::float FROM reviews WHERE trainer_id = $1
      ),
  total_reviews = (
    SELECT COUNT(*) FROM reviews WHERE trainer_id = $1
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
      ADD COLUMN IF NOT EXISTS cv_type VARCHAR(50),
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
                                      ADD COLUMN IF NOT EXISTS availability_dates JSONB DEFAULT '[]',
                                        ADD COLUMN IF NOT EXISTS documents JSONB DEFAULT '[]',
                                          ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC(10, 2),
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
                                                                ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                                                                  ADD COLUMN IF NOT EXISTS credits INTEGER DEFAULT 0,
                                                                    ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT FALSE,
                                                                      ADD COLUMN IF NOT EXISTS featured_at TIMESTAMP
                                                                        `);
  } catch (error) {
    console.warn('Trainer profile columns check failed:', error.message);
  }
};

// Ensure domain_suggestions table exists
const ensureDomainSuggestionsTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS domain_suggestions(
      id SERIAL PRIMARY KEY,
      trainer_id INTEGER NOT NULL REFERENCES trainers(id) ON DELETE CASCADE,
      domain VARCHAR(255) NOT NULL,
      description TEXT,
      status VARCHAR(50) DEFAULT 'sent',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
};

// Ensure profile_views table exists
const ensureProfileViewsTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS profile_views (
      id SERIAL PRIMARY KEY,
      viewer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      viewed_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
};

// Get unique cities
router.get('/cities', async (req, res) => {
  try {
    // Ensure columns exist (including city)
    await ensureTrainerProfileColumns();

    const result = await pool.query('SELECT DISTINCT city FROM trainers WHERE city IS NOT NULL ORDER BY city');
    res.json({ cities: result.rows.map(r => r.city) });
  } catch (error) {
    console.error('Get cities error:', error);
    res.status(500).json({ error: 'Failed to fetch cities' });
  }
});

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
      `INSERT INTO domain_suggestions(trainer_id, domain, description, status)
VALUES($1, $2, $3, 'pending')
RETURNING * `,
      [trainer.rows[0].id, domain, description]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Submit domain suggestion error:', error);
    res.status(500).json({ error: 'Failed to submit domain suggestion' });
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
      show_availability = true,
      show_portfolio = true // Added show_portfolio
    } = req.body;

    // Use trainer_privacy_settings table which matches GET /:id route
    // Note: this table uses 'trainer_id' which references users(id)
    const upsert = await pool.query(
      `INSERT INTO trainer_privacy_settings (
         trainer_id, show_email, show_phone, show_photo, show_hourly_rate, 
         show_documents, show_availability, show_portfolio
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (trainer_id) DO UPDATE SET
         show_email = EXCLUDED.show_email,
         show_phone = EXCLUDED.show_phone,
         show_photo = EXCLUDED.show_photo,
         show_hourly_rate = EXCLUDED.show_hourly_rate,
         show_documents = EXCLUDED.show_documents,
         show_availability = EXCLUDED.show_availability,
         show_portfolio = EXCLUDED.show_portfolio,
         updated_at = CURRENT_TIMESTAMP
       RETURNING *
      `,
      [req.user.id, show_email, show_phone, show_photo, show_hourly_rate, show_documents, show_availability, show_portfolio]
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
    console.log('\n[PROFILE VIEWS] Fetching for user:', req.user.id);

    // Ensure profile_views table exists
    await ensureProfileViewsTable();

    // Fetch trainer user id (req.user.id is the user's id)
    const totalRes = await pool.query(
      'SELECT COUNT(*) FROM profile_views WHERE viewed_id = $1',
      [req.user.id]
    );

    const monthlyRes = await pool.query(
      `SELECT COUNT(*) FROM profile_views WHERE viewed_id = $1 AND viewed_at >= date_trunc('month', now())`,
      [req.user.id]
    );

    const viewsRes = await pool.query(
      `SELECT pv.id, pv.viewed_at as created_at, u.id as viewer_user_id, u.first_name, u.last_name, u.email, u.role, c.company_name, c.id as company_id
       FROM profile_views pv
       LEFT JOIN users u ON pv.viewer_id = u.id
       LEFT JOIN companies c ON c.user_id = u.id
       WHERE pv.viewed_id = $1
       ORDER BY pv.viewed_at DESC
       LIMIT 200`,
      [req.user.id]
    );

    const views = viewsRes.rows.map(v => ({
      id: v.id,
      viewerType: v.role || 'guest',
      viewerName: v.company_name || v.first_name || v.email || 'Visiteur anonyme',
      date: v.created_at,
      companyId: v.company_id,
      viewerUserId: v.viewer_user_id
    }));

    const totalViews = parseInt(totalRes.rows[0].count, 10) || 0;
    const monthlyViews = parseInt(monthlyRes.rows[0].count, 10) || 0;

    console.log(`[PROFILE VIEWS] Total: ${totalViews}, Monthly: ${monthlyViews}, Recent: ${views.length}`);
    if (views.length === 0) {
      console.log('[PROFILE VIEWS] No profile views - returning empty array');
    }

    res.json({
      totalViews,
      monthlyViews,
      views
    });
  } catch (error) {
    console.error('Get profile views error:', error);
    res.status(500).json({
      error: 'Failed to fetch profile views',
      totalViews: 0,
      monthlyViews: 0,
      views: []
    });
  }
});

// Get companies that viewed the trainer profile with counts
router.get('/profile/views/companies', authenticate, async (req, res) => {
  try {
    console.log('[Profile Views] 📊 Fetching companies viewing profile for user:', req.user.id);

    await ensureProfileViewsTable();

    const result = await pool.query(
      `SELECT c.id as company_id, c.company_name, u.id as user_id, COUNT(*) as view_count, MAX(pv.viewed_at) as last_viewed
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
    res.status(500).json({ error: 'Failed to fetch company views', details: error.message });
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
      trainer: trainer,
      message: 'Trainer profile retrieved successfully'
    });
  } catch (error) {
    console.error('Get trainer profile error:', error);
    res.status(500).json({ error: 'Failed to get trainer profile' });
  }
});

// Update trainer profile
router.put('/profile', authenticate, async (req, res) => {
  try {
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
          certifications, instagram, facebook, linkedin, whatsapp, availability_dates, documents
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31)`,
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
          normalizeEmptyToNull(whatsapp),
          JSON.stringify(req.body.availabilityDates || []),
          JSON.stringify(req.body.documents || [])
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

      // Add HEAD fields
      addField('availability_dates', JSON.stringify(req.body.availabilityDates || []));
      addField('documents', JSON.stringify(req.body.documents || []));

      // Add other fields from HEAD if needed (competencies, etc.)
      addField('competencies', JSON.stringify(competenciesData));
      addField('keywords', keywordsData || []);
      addField('show_competencies', showCompetencies !== false);
      addField('show_keywords', showKeywords !== false);
      addField('social_media', JSON.stringify(socialMediaData));
      addField('mobility', JSON.stringify(mobilityData));

      // Always update updated_at timestamp
      updateFields.push(`updated_at = NOW()`);

      // Add user_id at the end for WHERE clause
      updateValues.push(req.user.id);

      if (updateFields.length > 1) { // More than just updated_at
        const updateQuery = `UPDATE trainers SET ${updateFields.join(', ')} WHERE user_id = $${paramIndex}`;
        await pool.query(updateQuery, updateValues);
      }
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

    if (file.length > 7000000) {
      return res.status(400).json({ error: 'File is too large (max 5MB)' });
    }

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

// Ensure detailed trainer tables exist
const ensureTrainerDetailTables = async () => {
  try {
    // 1. trainer_availabilities
    await pool.query(`
      CREATE TABLE IF NOT EXISTS trainer_availabilities (
        id SERIAL PRIMARY KEY,
        trainer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        date DATE NOT NULL,
        available BOOLEAN NOT NULL DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(trainer_id, date)
      )
    `);

    // 2. trainer_privacy_settings
    await pool.query(`
      CREATE TABLE IF NOT EXISTS trainer_privacy_settings (
        id SERIAL PRIMARY KEY,
        trainer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        show_phone BOOLEAN DEFAULT TRUE,
        show_email BOOLEAN DEFAULT TRUE,
        show_photo BOOLEAN DEFAULT TRUE,
        show_rating BOOLEAN DEFAULT TRUE,
        show_availability BOOLEAN DEFAULT TRUE,
        show_hourly_rate BOOLEAN DEFAULT TRUE,
        show_documents BOOLEAN DEFAULT TRUE,
        show_reviews BOOLEAN DEFAULT TRUE,
        show_instagram BOOLEAN DEFAULT TRUE, 
        show_facebook BOOLEAN DEFAULT TRUE,
        show_linkedin BOOLEAN DEFAULT TRUE,
        show_whatsapp BOOLEAN DEFAULT TRUE,
        show_years_experience BOOLEAN DEFAULT TRUE,
        show_professional_status BOOLEAN DEFAULT TRUE,
        show_city BOOLEAN DEFAULT TRUE,
        show_domain_focus BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(trainer_id)
      )
    `);

    // Ensure columns exist if table already existed without them
    await pool.query(`
      ALTER TABLE trainer_privacy_settings
      ADD COLUMN IF NOT EXISTS show_instagram BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS show_facebook BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS show_linkedin BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS show_whatsapp BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS show_years_experience BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS show_professional_status BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS show_city BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS show_domain_focus BOOLEAN DEFAULT TRUE,
      ADD COLUMN IF NOT EXISTS show_portfolio BOOLEAN DEFAULT TRUE
    `);

    // 3. trainer_documents
    await pool.query(`
      CREATE TABLE IF NOT EXISTS trainer_documents (
        id SERIAL PRIMARY KEY,
        trainer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type VARCHAR(50) NOT NULL,
        title VARCHAR(255),
        file_url VARCHAR(255) NOT NULL,
        is_visible BOOLEAN DEFAULT TRUE,
        is_downloadable BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
  } catch (error) {
    console.warn('Ensure trainer detail tables error:', error.message);
  }
};

// ============================================
// TRAINER REFERRAL SYSTEM
// ============================================

// Get trainer referral stats
router.get('/referral-stats', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only trainers or admins can check referral stats' });
    }

    const trainerRes = await pool.query('SELECT id, referral_code FROM trainers WHERE user_id = $1', [req.user.id]);
    if (trainerRes.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer not found' });
    }
    const trainer = trainerRes.rows[0];

    // Generate referral code if not exists
    if (!trainer.referral_code) {
      const newCode = 'TRN-' + Math.random().toString(36).substr(2, 6).toUpperCase();
      await pool.query('UPDATE trainers SET referral_code = $1 WHERE id = $2', [newCode, trainer.id]);
      trainer.referral_code = newCode;
    }

    // Count trainers referred by this trainer
    const statsRes = await pool.query(
      `SELECT COUNT(*) as referral_count
       FROM trainers
       WHERE referred_by_trainer_id = $1`,
      [trainer.id]
    );

    // Get list of referred trainers
    const referredTrainersRes = await pool.query(
      `SELECT t.id, u.first_name, u.last_name, u.email, u.created_at
       FROM trainers t
       JOIN users u ON t.user_id = u.id
       WHERE t.referred_by_trainer_id = $1
       ORDER BY u.created_at DESC`,
      [trainer.id]
    );

    // Count total referrals via users table (includes companies and students)
    const totalReferralsRes = await pool.query(
      `SELECT COUNT(*) as total_count FROM users WHERE referred_by = $1`,
      [req.user.id]
    );

    // Calculate total earned credits from referrals
    const earningsRes = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) as total FROM credit_transactions 
       WHERE trainer_id = $1 AND description LIKE 'Parrainage%'`,
      [trainer.id]
    );

    res.json({
      referral_code: trainer.referral_code,
      referral_count: parseInt(statsRes.rows[0].referral_count), // Compatibility with frontend
      trainer_referrals: parseInt(statsRes.rows[0].referral_count),
      total_referrals: parseInt(totalReferralsRes.rows[0].total_count),
      earned_credits: parseInt(earningsRes.rows[0].total),
      referred_trainers: referredTrainersRes.rows
    });
  } catch (error) {
    console.error('Error fetching trainer referral stats:', error);
    res.status(500).json({ error: 'Failed to fetch referral stats' });
  }
});

router.get('/:id', optionalAuthenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const trainerId = parseInt(id);

    // Ensure all necessary tables and columns exist
    await ensureTrainerProfileColumns();
    await ensureTrainerDetailTables();

    // Check access permissions first
    const isGuest = !req.user;
    let hasAccess = false;
    let hasActivePaidSubscription = false;
    let canUnlockWithFreeView = false;
    let freeViewsRemaining = 0;
    let accessDeniedReason = '';
    let isUnlocked = false;

    // ─── Helper: Check active subscription plan ───
    const checkPlanAccess = async (userId) => {
      try {
        const planRes = await pool.query(
          'SELECT subscription_plan, plan_expires_at, daily_views_used, daily_views_reset_date FROM users WHERE id = $1',
          [userId]
        );
        const u = planRes.rows[0];
        if (!u || !u.subscription_plan || !u.plan_expires_at) return { hasPlan: false };
        if (new Date(u.plan_expires_at) <= new Date()) return { hasPlan: false }; // expired

        if (u.subscription_plan === 'premium') {
          return { hasPlan: true, planType: 'premium', unlimited: true };
        }

        if (u.subscription_plan === 'basic') {
          const today = new Date().toISOString().split('T')[0];
          let viewsUsed = u.daily_views_used || 0;
          const resetDate = u.daily_views_reset_date ? u.daily_views_reset_date.toISOString().split('T')[0] : null;

          // Reset counter if it's a new day
          if (resetDate !== today) {
            viewsUsed = 0;
            await pool.query(
              'UPDATE users SET daily_views_used = 0, daily_views_reset_date = $1 WHERE id = $2',
              [today, userId]
            );
          }

          if (viewsUsed < 20) {
            // Increment daily views counter
            await pool.query(
              'UPDATE users SET daily_views_used = daily_views_used + 1 WHERE id = $1',
              [userId]
            );
            return { hasPlan: true, planType: 'basic', viewsUsed: viewsUsed + 1, viewsRemaining: 19 - viewsUsed };
          } else {
            return { hasPlan: true, planType: 'basic', limitReached: true, viewsUsed };
          }
        }

        return { hasPlan: false };
      } catch (err) {
        console.error('[PLAN-CHECK] Error:', err);
        return { hasPlan: false };
      }
    };

    if (isGuest) {
      return res.status(403).json({
        error: 'Access denied',
        message: 'Please create an account to view trainer profiles',
        requiresAuth: true
      });
    }

    if (req.user.role === 'admin') {
      hasAccess = true;
      hasActivePaidSubscription = true;
    } else if (req.user.role === 'company') {
      try {
        // ── Check plan first ──
        const planResult = await checkPlanAccess(req.user.id);
        if (planResult.hasPlan && !planResult.limitReached) {
          console.log(`[PLAN] Company user ${req.user.id} has active ${planResult.planType} plan. Access granted.`);
          hasAccess = true;
          hasActivePaidSubscription = true;
          isUnlocked = true;
        } else {
          // ── Fall back to credits ──
          const compRow = await pool.query(
            `SELECT id, free_profile_views_used, credits 
             FROM companies WHERE user_id = $1`,
            [req.user.id]
          );

          if (compRow.rows.length > 0) {
            const company = compRow.rows[0];
            const companyId = company.id;
            const credits = company.credits || 0;

            console.log(`[CREDIT-DEBUG] Company ${companyId} viewing trainer ${trainerId}. Credits: ${credits}`);

            if (credits >= 5) {
              console.log(`[CREDIT-DEBUG] Deducting 5 credits from Company ${companyId}...`);
              const updateResult = await pool.query(
                'UPDATE companies SET credits = credits - 5 WHERE id = $1 RETURNING credits',
                [companyId]
              );
              console.log(`[CREDIT-DEBUG] Company ${companyId} NEW credits: ${updateResult.rows[0]?.credits}`);

              await pool.query(
                'INSERT INTO credit_transactions (company_id, amount, description) VALUES ($1, -5, $2)',
                [companyId, `Consultation profil formateur #${trainerId}`]
              );

              hasAccess = true;
              isUnlocked = true;
            } else {
              hasAccess = false;
              accessDeniedReason = planResult.limitReached
                ? 'Vous avez atteint votre limite de 20 consultations/jour (Plan Basic). Passez au Premium pour un accès illimité.'
                : 'Solde insuffisant. Rechargez vos crédits ou souscrivez à un abonnement.';
              console.log(`[CREDIT-DEBUG] Company ${companyId} access denied. Credits: ${credits}, PlanLimit: ${planResult.limitReached}`);
            }
          }
        }
      } catch (err) {
        console.error('[trainer-profile] error checking company access:', err);
        return res.status(500).json({ error: 'Failed to check access permissions' });
      }
    } else if (req.user.role === 'trainer') {
      try {
        const trainerRow = await pool.query(
          `SELECT id, credits FROM trainers WHERE user_id = $1`,
          [req.user.id]
        );

        if (trainerRow.rows.length > 0) {
          const viewerTrainer = trainerRow.rows[0];
          const viewerTrainerId = viewerTrainer.id;

          // Check if viewing own profile (free)
          if (viewerTrainerId === trainerId) {
            console.log(`[CREDIT-DEBUG] Trainer ${viewerTrainerId} viewing own profile. FREE.`);
            hasAccess = true;
          } else {
            // ── Check plan first ──
            const planResult = await checkPlanAccess(req.user.id);
            if (planResult.hasPlan && !planResult.limitReached) {
              console.log(`[PLAN] Trainer ${viewerTrainerId} has active ${planResult.planType} plan. Access granted.`);
              hasAccess = true;
              isUnlocked = true;
            } else {
              // ── Fall back to credits ──
              const credits = viewerTrainer.credits || 0;
              console.log(`[CREDIT-DEBUG] Trainer ${viewerTrainerId} viewing trainer ${trainerId}. Credits: ${credits}`);

              if (credits >= 5) {
                console.log(`[CREDIT-DEBUG] Deducting 5 credits from Trainer ${viewerTrainerId}...`);
                const updateResult = await pool.query(
                  'UPDATE trainers SET credits = credits - 5 WHERE id = $1 RETURNING credits',
                  [viewerTrainerId]
                );
                console.log(`[CREDIT-DEBUG] Trainer ${viewerTrainerId} NEW credits: ${updateResult.rows[0]?.credits}`);

                hasAccess = true;
                isUnlocked = true;
              } else {
                hasAccess = false;
                accessDeniedReason = planResult.limitReached
                  ? 'Vous avez atteint votre limite de 20 consultations/jour (Plan Basic). Passez au Premium pour un accès illimité.'
                  : 'Solde insuffisant. Rechargez vos crédits ou souscrivez à un abonnement.';
                console.log(`[CREDIT-DEBUG] Trainer ${viewerTrainerId} access denied.`);
              }
            }
          }
        } else {
          hasAccess = false;
          accessDeniedReason = 'Profil formateur non trouvé.';
        }
      } catch (err) {
        console.error('[trainer-profile] error checking trainer access:', err);
        return res.status(500).json({ error: 'Failed to check access permissions' });
      }
    } else {
      hasAccess = true;
    }

    if (!hasAccess) {
      return res.status(403).json({
        error: 'Access denied',
        message: accessDeniedReason || 'You do not have permission to view this profile',
        requiresSubscription: true,
        freeViewsRemaining
      });
    }

    const result = await pool.query(`
      SELECT 
        t.*,
        COALESCE(t.rating, 0)::float AS rating,
        u.first_name, u.last_name, u.email, u.phone, u.created_at as member_since,
        tps.show_email, tps.show_phone, tps.show_photo, tps.show_rating, tps.show_availability,
        tps.show_hourly_rate, tps.show_reviews, tps.show_instagram, tps.show_facebook,
        tps.show_linkedin, tps.show_whatsapp, tps.show_years_experience,
        tps.show_professional_status, tps.show_city, tps.show_domain_focus, tps.show_portfolio
      FROM trainers t
      JOIN users u ON t.user_id = u.id
      LEFT JOIN trainer_privacy_settings tps ON t.user_id = tps.trainer_id
      WHERE t.id = $1 AND u.is_approved = TRUE
    `, [trainerId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer not found' });
    }

    const trainer = result.rows[0];

    if (req.user?.id && req.user.id !== trainer.user_id) {
      // Ensure profile_views table exists
      await pool.query(`
        CREATE TABLE IF NOT EXISTS profile_views (
          id SERIAL PRIMARY KEY,
          viewer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
          viewed_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      await pool.query(
        'INSERT INTO profile_views (viewer_id, viewed_id) VALUES ($1, $2)',
        [req.user.id, trainer.user_id]
      );
    }

    const reviewsResult = await pool.query(`
      SELECT r.*, u.first_name, u.last_name
      FROM reviews r
      LEFT JOIN users u ON COALESCE(r.user_id, r.company_id) = u.id
      WHERE r.trainer_id = $1
      ORDER BY r.created_at DESC
      LIMIT 10
    `, [trainer.user_id]);

    const availResult = await pool.query(`
      SELECT date, available
      FROM trainer_availabilities
      WHERE trainer_id = $1
      AND date >= date_trunc('month', CURRENT_DATE)
    `, [trainer.user_id]);

    trainer.availabilities = availResult.rows;

    const documentsResult = await pool.query(`
      SELECT * FROM trainer_documents 
      WHERE trainer_id = $1 AND is_visible = TRUE
      ORDER BY 
        CASE 
          WHEN type = 'cv_standard' THEN 1
          WHEN type = 'cv_malek' THEN 2
          WHEN type = 'badge_malek' THEN 3
          ELSE 4
        END,
        created_at DESC
    `, [trainer.user_id]);

    // Attach documents to trainer object so frontend receives them
    // We prioritize these documents over any legacy 'documents' JSON column
    trainer.documents = documentsResult.rows;

    // Privacy and Masking Logic
    const isAdmin = req.user && req.user.role === 'admin';
    const privacyShowEmail = trainer.show_email !== false;
    const privacyShowPhone = trainer.show_phone !== false;
    const privacyShowPhoto = trainer.show_photo !== false;

    const showEmail = isAdmin || privacyShowEmail;
    const showPhone = isAdmin || privacyShowPhone;
    const showPricing = isAdmin || trainer.show_pricing_publicly;

    const safeTrainer = { ...trainer };

    if (!showEmail) safeTrainer.email = 'N/A';
    if (!showPhone) safeTrainer.phone = 'N/A';

    if (!showPricing) {
      safeTrainer.hourly_rate = null;
      safeTrainer.daily_rate = null;
      safeTrainer.custom_offers = null;
    }

    if (!isAdmin && !privacyShowPhoto) {
      safeTrainer.photo_url = null;
    }

    const isOwnProfile = req.user && req.user.id == trainer.user_id;
    if (!isAdmin && !hasActivePaidSubscription && !isUnlocked && !isOwnProfile) {
      safeTrainer.cv_url = null;
    }

    // Compute availability_status based on trainer_availabilities
    if (trainer.availabilities && trainer.availabilities.length > 0) {
      const availableCount = trainer.availabilities.filter(a => a.available === true).length;
      const unavailableCount = trainer.availabilities.filter(a => a.available === false).length;
      const totalDays = trainer.availabilities.length;

      if (unavailableCount >= totalDays * 0.7) {
        // More than 70% unavailable -> unavailable
        safeTrainer.availability_status = 'unavailable';
      } else if (availableCount >= totalDays * 0.7) {
        // More than 70% available -> available
        safeTrainer.availability_status = 'available';
      } else if (availableCount > 0 || unavailableCount > 0) {
        // Mix of available and unavailable -> busy (partially available)
        safeTrainer.availability_status = 'busy';
      } else {
        // No data or all undefined
        safeTrainer.availability_status = 'undefined';
      }
    } else {
      // No availability data
      safeTrainer.availability_status = trainer.availability_status || 'undefined';
    }

    res.json({
      trainer: safeTrainer,
      reviews: reviewsResult.rows,
      accessInfo: {
        hasActivePaidSubscription: isAdmin, // Only admins have "subscription" (unlimited) status effectively
        unlockedWithFreeView: canUnlockWithFreeView,
        freeViewsRemaining: canUnlockWithFreeView ? freeViewsRemaining - 1 : freeViewsRemaining
      }
    });
  } catch (error) {
    console.error('Get trainer error:', error);
    res.status(500).json({ error: 'Failed to fetch trainer' });
  }
});

// ============================================
// CV DOWNLOAD TRACKING
// ============================================

// Record CV Download
router.post('/:id/cv-download', optionalAuthenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { cv_type, timestamp } = req.body;

    // Determine downloader_id
    // If authenticated, use req.user.id
    // If user_id is passed in body (and we trust it? better to use token), use it.
    // For now, prioritize authenticated user.
    let downloaderId = req.user ? req.user.id : null;

    // If not authenticated but client sent user_id (maybe from local storage?), we could use it, 
    // but that's insecure. The requirement says "user_id or company_id". 
    // We'll stick to req.user.id if available. 
    // If not available, we record it as anonymous (NULL).

    await pool.query(
      'INSERT INTO cv_downloads (trainer_id, downloader_id, cv_type, downloaded_at) VALUES ($1, $2, $3, $4)',
      [id, downloaderId, cv_type || 'cv_standard', timestamp || new Date()]
    );

    res.json({ success: true, message: 'Download recorded' });
  } catch (error) {
    console.error('Error recording CV download:', error);
    res.status(500).json({ error: 'Failed to record download' });
  }
});

// Get CV Download Stats (Protected: Trainer only)
router.get('/:id/cv-downloads', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    // Ensure cv_downloads table exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS cv_downloads (
        id SERIAL PRIMARY KEY,
        trainer_id INTEGER REFERENCES trainers(id),
        downloader_id INTEGER REFERENCES users(id),
        cv_type VARCHAR(50) DEFAULT 'cv_standard',
        downloaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const trainerCheck = await pool.query('SELECT user_id FROM trainers WHERE id = $1', [id]);

    if (trainerCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer not found' });
    }

    // Allow admin or the trainer themselves
    if (req.user.role !== 'admin' && trainerCheck.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized to view these stats' });
    }

    // Get detailed list
    // Join with users and companies to get info about who downloaded
    const downloadsResult = await pool.query(`
      SELECT 
        cd.downloaded_at,
        cd.cv_type,
        u.first_name, u.last_name, u.email,
        comp.id as company_id,
        comp.company_name, comp.logo_url
      FROM cv_downloads cd
      LEFT JOIN users u ON cd.downloader_id = u.id
      LEFT JOIN companies comp ON u.id = comp.user_id
      WHERE cd.trainer_id = $1
      ORDER BY cd.downloaded_at DESC
    `, [id]);

    const downloads = downloadsResult.rows;

    // Group by type
    const byType = downloads.reduce((acc, curr) => {
      const type = curr.cv_type || 'cv_standard';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});

    res.json({
      total: downloads.length,
      byType,
      downloads: downloads
    });
  } catch (error) {
    console.error('Error fetching CV downloads:', error);
    res.status(500).json({ error: 'Failed to fetch usage stats' });
  }
});



// Update trainer permissions (Admin only)
router.put('/:userId/permissions', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can update permissions' });
    }
    const { userId } = req.params;
    const { can_create_trainings } = req.body;

    const result = await pool.query(
      'UPDATE trainers SET can_create_trainings = $1 WHERE user_id = $2 RETURNING *',
      [can_create_trainings, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer not found' });
    }

    res.json({ success: true, trainer: result.rows[0] });
  } catch (error) {
    console.error('Error updating trainer permissions:', error);
    res.status(500).json({ error: 'Failed to update permissions' });
  }
});


// Get trainer referral stats

// Admin: Toggle trainer featured status (Mettre en vedette)
router.put('/:id/toggle-featured', authenticate, async (req, res) => {
  try {
    // Only admin can toggle featured status
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can toggle featured status' });
    }

    const trainerId = req.params.id;

    // Get current featured status
    const currentStatus = await pool.query(
      'SELECT is_featured FROM trainers WHERE id = $1',
      [trainerId]
    );

    if (currentStatus.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer not found' });
    }

    const newFeaturedStatus = !currentStatus.rows[0].is_featured;

    // Update featured status
    const result = await pool.query(
      `UPDATE trainers 
       SET is_featured = $1, 
           featured_at = $2 
       WHERE id = $3 
       RETURNING id, is_featured, featured_at`,
      [newFeaturedStatus, newFeaturedStatus ? new Date() : null, trainerId]
    );

    console.log(`[Admin] Trainer ${trainerId} featured status changed to: ${newFeaturedStatus}`);

    res.json({
      success: true,
      trainer: result.rows[0],
      message: newFeaturedStatus ? 'Formateur mis en vedette' : 'Formateur retiré de la vedette'
    });
  } catch (error) {
    console.error('Error toggling trainer featured status:', error);
    res.status(500).json({ error: 'Failed to toggle featured status' });
  }
});

export default router;
