import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { emitToUser, emitToConversation } from '../utils/socket.js';

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = 'uploads/chat/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, req.user.id + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    // Accept images, videos, and common documents
    if (file.mimetype.startsWith('image/') || 
        file.mimetype.startsWith('video/') ||
        file.mimetype === 'application/pdf' ||
        file.mimetype === 'application/msword' ||
        file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        file.mimetype === 'text/plain') {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

const router = express.Router();

// Upload endpoint
router.post('/upload', authenticate, upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    // Construct URL (relative path)
    const fileUrl = `/uploads/chat/${req.file.filename}`;
    
    res.json({
      url: fileUrl,
      type: req.file.mimetype,
      originalName: req.file.originalname
    });
  } catch (error) {
    console.error('File upload error:', error);
    res.status(500).json({ error: 'File upload failed' });
  }
});

// Get all conversations for the authenticated user
router.get('/conversations', authenticate, async (req, res) => {
  try {
    let conversations = [];
    
    if (req.user.role === 'company') {
      // Get company's conversations
      const companyResult = await pool.query(
        'SELECT id FROM companies WHERE user_id = $1',
        [req.user.id]
      );
      
      if (companyResult.rows.length === 0) {
        return res.json({ conversations: [] });
      }
      
      const companyId = companyResult.rows[0].id;
      
      const result = await pool.query(`
        SELECT 
          c.id,
          c.company_id,
          c.trainer_id,
          c.created_at,
          c.updated_at,
          t.id as trainer_profile_id,
          u.first_name,
          u.last_name,
          t.photo_url,
          (SELECT content FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message,
          (SELECT created_at FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message_at,
          (SELECT count(*)::int FROM messages WHERE conversation_id = c.id AND sender_id != $2 AND is_read = false) as unread_count
        FROM conversations c
        JOIN trainers t ON c.trainer_id = t.id
        JOIN users u ON t.user_id = u.id
        WHERE c.company_id = $1
        ORDER BY c.updated_at DESC
      `, [companyId, req.user.id]);
      
      conversations = result.rows;
      
    } else if (req.user.role === 'trainer') {
      // Get trainer's conversations
      console.log('[CHAT] Trainer requesting conversations, user.id:', req.user.id);
      
      const trainerResult = await pool.query(
        'SELECT id FROM trainers WHERE user_id = $1',
        [req.user.id]
      );
      
      console.log('[CHAT] Trainer query result:', trainerResult.rows);
      
      if (trainerResult.rows.length === 0) {
        console.log('[CHAT] No trainer profile found for user_id:', req.user.id);
        return res.json({ conversations: [] });
      }
      
      const trainerId = trainerResult.rows[0].id;
      console.log('[CHAT] Found trainer_id:', trainerId);
      
      const result = await pool.query(`
        SELECT 
          c.id,
          c.company_id,
          c.trainer_id,
          c.created_at,
          c.updated_at,
          comp.id as company_profile_id,
          comp.company_name as first_name,
          '' as last_name,
          comp.logo_url as photo_url,
          (SELECT content FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message,
          (SELECT created_at FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message_at,
          (SELECT count(*)::int FROM messages WHERE conversation_id = c.id AND sender_id != $2 AND is_read = false) as unread_count
        FROM conversations c
        JOIN companies comp ON c.company_id = comp.id
        WHERE c.trainer_id = $1
        ORDER BY c.updated_at DESC
      `, [trainerId, req.user.id]);
      
      console.log('[CHAT] Conversations found for trainer:', result.rows.length);
      console.log('[CHAT] Conversations:', result.rows);
      
      conversations = result.rows;
    }
    
    console.log('[CHAT] Returning conversations:', conversations.length);
    res.json({ conversations });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

// Get messages for a specific conversation
router.get('/conversations/:id/messages', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Verify user has access to this conversation
    let hasAccess = false;
    
    if (req.user.role === 'company') {
      const companyResult = await pool.query(
        'SELECT id FROM companies WHERE user_id = $1',
        [req.user.id]
      );
      
      if (companyResult.rows.length > 0) {
        const checkAccess = await pool.query(
          'SELECT id FROM conversations WHERE id = $1 AND company_id = $2',
          [id, companyResult.rows[0].id]
        );
        hasAccess = checkAccess.rows.length > 0;
      }
    } else if (req.user.role === 'trainer') {
      const trainerResult = await pool.query(
        'SELECT id FROM trainers WHERE user_id = $1',
        [req.user.id]
      );
      
      if (trainerResult.rows.length > 0) {
        const checkAccess = await pool.query(
          'SELECT id FROM conversations WHERE id = $1 AND trainer_id = $2',
          [id, trainerResult.rows[0].id]
        );
        hasAccess = checkAccess.rows.length > 0;
      }
    }
    
    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied to this conversation' });
    }
    
    // Get messages
    const result = await pool.query(`
      SELECT 
        m.id,
        m.conversation_id,
        m.sender_id,
        m.content,
        m.type,
        m.is_read,
        m.created_at,
        u.first_name,
        u.last_name,
        u.role
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.conversation_id = $1
      ORDER BY m.created_at ASC
    `, [id]);
    
    res.json({ messages: result.rows });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// Get interactions for the company (replaces conversations for company dashboard)
router.get('/interactions', authenticate, async (req, res) => {
  if (req.user.role !== 'company') {
    return res.status(403).json({ error: 'Only companies can view interactions' });
  }

  try {
    const companyResult = await pool.query(
      'SELECT id FROM companies WHERE user_id = $1',
      [req.user.id]
    );
    
    if (companyResult.rows.length === 0) {
      return res.json({ interactions: [] });
    }
    
    const companyId = companyResult.rows[0].id;

    const result = await pool.query(`
      SELECT * FROM (
        SELECT DISTINCT ON (t.id)
          i.id as invitation_id,
          i.status as invitation_status,
          i.message as invitation_message,
          i.is_seen as invitation_is_seen,
          i.created_at as invitation_created_at,
          c.id as conversation_id,
          t.id as trainer_profile_id,
          u.first_name,
          u.last_name,
          t.photo_url,
          (SELECT content FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message,
          (SELECT created_at FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message_at,
          (SELECT count(*) FROM messages WHERE conversation_id = c.id AND sender_id != $1 AND is_read = false) as unread_count
        FROM invitations i
        JOIN trainers t ON i.receiver_id = t.user_id
        JOIN users u ON t.user_id = u.id
        LEFT JOIN conversations c ON c.company_id = $2 AND c.trainer_id = t.id
        WHERE i.sender_id = $1
        ORDER BY t.id, i.created_at DESC
      ) sub
      ORDER BY COALESCE(last_message_at, invitation_created_at) DESC
    `, [req.user.id, companyId]);

    res.json({ interactions: result.rows });
  } catch (error) {
    console.error('Get interactions error:', error);
    res.status(500).json({ error: 'Failed to fetch interactions' });
  }
});

// Send a message
router.post('/conversations/:id/messages', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Message content is required' });
    }
    
    // Verify user has access to this conversation
    let hasAccess = false;
    
    if (req.user.role === 'company') {
      const companyResult = await pool.query(
        'SELECT id FROM companies WHERE user_id = $1',
        [req.user.id]
      );
      
      if (companyResult.rows.length > 0) {
        const checkAccess = await pool.query(
          'SELECT id FROM conversations WHERE id = $1 AND company_id = $2',
          [id, companyResult.rows[0].id]
        );
        hasAccess = checkAccess.rows.length > 0;
      }
    } else if (req.user.role === 'trainer') {
      const trainerResult = await pool.query(
        'SELECT id FROM trainers WHERE user_id = $1',
        [req.user.id]
      );
      
      if (trainerResult.rows.length > 0) {
        const checkAccess = await pool.query(
          'SELECT id FROM conversations WHERE id = $1 AND trainer_id = $2',
          [id, trainerResult.rows[0].id]
        );
        hasAccess = checkAccess.rows.length > 0;
      }
    }
    
    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied to this conversation' });
    }
    
    // Insert message
    const result = await pool.query(`
      INSERT INTO messages (conversation_id, sender_id, content)
      VALUES ($1, $2, $3)
      RETURNING *
    `, [id, req.user.id, content.trim()]);
    
    // Update conversation's updated_at
    await pool.query(
      'UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [id]
    );
    
    // Get full message with sender info
    const messageResult = await pool.query(`
      SELECT 
        m.id,
        m.conversation_id,
        m.sender_id,
        m.content,
        m.type,
        m.is_read,
        m.created_at,
        u.first_name,
        u.last_name,
        u.role
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.id = $1
    `, [result.rows[0].id]);
    
    res.status(201).json({ message: messageResult.rows[0] });

    // Emit Socket events
    emitToConversation(id, 'new_message', messageResult.rows[0]);
    
    // Also emit to the recipient for global notifications
    const conversation = await pool.query('SELECT company_id, trainer_id FROM conversations WHERE id = $1', [id]);
    if (conversation.rows.length > 0) {
      const { company_id, trainer_id } = conversation.rows[0];
      let recipientUserId;
      
      if (req.user.role === 'company') {
        const trainer = await pool.query('SELECT user_id FROM trainers WHERE id = $1', [trainer_id]);
        recipientUserId = trainer.rows[0]?.user_id;
      } else {
        const company = await pool.query('SELECT user_id FROM companies WHERE id = $1', [company_id]);
        recipientUserId = company.rows[0]?.user_id;
      }
      
      if (recipientUserId) {
        emitToUser(recipientUserId, 'message_notification', {
          conversationId: id,
          message: messageResult.rows[0]
        });
      }
    }
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
});



// Mark messages as seen (Exact implementation requested)
router.post('/messages/mark-as-seen', authenticate, async (req, res) => {
  try {
    const { conversationId } = req.body;
    
    if (!conversationId) {
      return res.status(400).json({ error: 'conversationId is required' });
    }

    // Logic: UPDATE messages SET seen = true WHERE conversationId = ? AND receiverId = currentUserId AND seen = false
    // Mapping 'seen' to 'is_read' in DB
    const result = await pool.query(`
      UPDATE messages 
      SET is_read = true, read_at = CURRENT_TIMESTAMP 
      WHERE conversation_id = $1 AND sender_id != $2 AND is_read = false
    `, [conversationId, req.user.id]);
    
    res.json({ success: true, updated: result.rowCount });
    
    // Notify the other user that messages were seen
    emitToConversation(conversationId, 'messages_seen', { conversationId, seenBy: req.user.id });
    
  } catch (error) {
    console.error('Mark as seen error:', error);
    res.status(500).json({ error: 'Failed to mark messages as seen' });
  }
});

    // Create or get conversation (used when accepting invitation)
    router.post('/conversations', authenticate, async (req, res) => {
      try {
        console.log('[CHAT] POST /conversations called');
        console.log('[CHAT] Body:', req.body);
        console.log('[CHAT] User:', req.user);

        let { trainerId, trainer_id, companyId, company_id } = req.body;
        
        // Normalize IDs (support both camelCase and snake_case)
        trainerId = trainerId || trainer_id;
        companyId = companyId || company_id;

        console.log(`[CHAT] Normalized IDs - Trainer: ${trainerId}, Company: ${companyId}`);

        const userId = req.user.id;
        const userRole = req.user.role;
        
        // 1. Resolve Trainer ID
        if (userRole === 'trainer') {
          // If logged in as trainer, strictly use their profile ID
          const trainerRes = await pool.query('SELECT id FROM trainers WHERE user_id = $1', [userId]);
          if (trainerRes.rows.length > 0) {
            trainerId = trainerRes.rows[0].id;
            console.log('[CHAT] Resolved Trainer ID from User (Self):', trainerId);
          } else {
            console.error('[CHAT] Trainer profile lookup failed for user:', userId);
          }
        } 
        // If external initiation (e.g. company contacting trainer) - Smart Resolution
        else if (trainerId) {
           // A. Try as direct Trainer Profile ID
           const directTrnRes = await pool.query('SELECT id FROM trainers WHERE id = $1', [trainerId]);
           if (directTrnRes.rows.length > 0) {
             trainerId = directTrnRes.rows[0].id;
             console.log('[CHAT] Resolved Trainer ID (Direct Link):', trainerId);
           } else {
             // B. Fallback: Try as Trainer User ID
             const userTrnRes = await pool.query('SELECT id FROM trainers WHERE user_id = $1', [trainerId]);
             if (userTrnRes.rows.length > 0) {
               trainerId = userTrnRes.rows[0].id;
               console.log('[CHAT] Resolved Trainer ID from User ID (Smart):', trainerId);
             } else {
                console.warn('[CHAT] Provided trainerId could not be resolved to a profile. Using raw value:', trainerId);
             }
           }
        }
        
        if (!trainerId) {
          return res.status(400).json({ error: 'trainer_id is required' });
        }

        // 2. Resolve Company ID (Smart Resolution)
        // If logged in as company, use their profile ID
        if (userRole === 'company') {
          const companyRes = await pool.query('SELECT id FROM companies WHERE user_id = $1', [userId]);
          if (companyRes.rows.length > 0) {
            companyId = companyRes.rows[0].id;
          }
        } 
        // If not company (e.g. trainer initiating), resolve provided companyId
        else if (companyId) {
          // A. Try as direct Company Profile ID
          const directRes = await pool.query('SELECT id FROM companies WHERE id = $1', [companyId]);
          
          if (directRes.rows.length > 0) {
            companyId = directRes.rows[0].id; // Valid ID confirmed
            console.log('[CHAT] Resolved Company ID (Direct):', companyId);
          } else {
            // B. Fallback: Try as Company User ID (sender_id)
            const userRes = await pool.query('SELECT id FROM companies WHERE user_id = $1', [companyId]);
            if (userRes.rows.length > 0) {
              companyId = userRes.rows[0].id;
              console.log('[CHAT] Resolved Company ID (via User ID):', companyId);
            } else {
              // Failed to resolve
              console.error('[CHAT] Company resolution failed for ID:', companyId);
              return res.status(400).json({ error: 'Invalid company_id or company user_id' });
            }
          }
        } else {
           return res.status(400).json({ error: 'company_id is required' });
        }

        console.log(`[CHAT] Final IDs - Trainer: ${trainerId}, Company: ${companyId}`);

        if (!trainerId || !companyId) {
          const missing = [];
          if (!trainerId) missing.push('trainer_id');
          if (!companyId) missing.push('company_id');
          return res.status(400).json({ error: `${missing.join(' and ')} are required` });
        }
        
        // Check if conversation already exists
        const existing = await pool.query(
          'SELECT * FROM conversations WHERE company_id = $1 AND trainer_id = $2',
          [companyId, trainerId]
        );
        
        if (existing.rows.length > 0) {
          return res.json({ conversation: existing.rows[0], created: false });
        }

        // RESTRICTION: Only companies can initiate new conversations
        // AND an invitation must exist
        if (userRole !== 'company') {
          return res.status(403).json({ error: 'Formateurs cannot initiate new conversations' });
        }

        const invitationCheck = await pool.query(`
          SELECT 1 FROM invitations i 
          JOIN trainers t ON i.receiver_id = t.user_id 
          WHERE i.sender_id = $1 AND t.id = $2 AND i.status = 'accepted'
        `, [userId, trainerId]);
        
        if (invitationCheck.rows.length === 0) {
          return res.status(403).json({ error: 'Chat is available ONLY after the invitation is accepted.' });
        }
        
        // Create new conversation
        const result = await pool.query(`
          INSERT INTO conversations (company_id, trainer_id)
          VALUES ($1, $2)
          RETURNING *
        `, [companyId, trainerId]);
    
    res.status(201).json({ conversation: result.rows[0], created: true });
  } catch (error) {
    console.error('Create conversation error:', error);
    res.status(500).json({ error: 'Failed to create conversation' });
  }
});

export default router;
