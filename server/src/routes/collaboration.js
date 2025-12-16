import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { createNotification } from '../utils/notifications.js';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/trainer-documents';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'doc-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /pdf|doc|docx|jpg|jpeg|png/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, DOC, DOCX, JPG, JPEG, PNG files are allowed'));
    }
  }
});

// ==================== COLLABORATION REQUESTS ====================

// Company: Send collaboration request to trainer
router.post('/requests', authenticate, async (req, res) => {
  try {
    const { trainer_id, title, message } = req.body;
    const userId = req.user.id;

    // Get company_id from user
    const companyResult = await pool.query(
      'SELECT id FROM companies WHERE user_id = $1',
      [userId]
    );

    if (companyResult.rows.length === 0) {
      return res.status(403).json({ error: 'Only companies can send collaboration requests' });
    }

    const company_id = companyResult.rows[0].id;

    // Check if request already exists
    const existingRequest = await pool.query(
      'SELECT id FROM collaboration_requests WHERE trainer_id = $1 AND company_id = $2',
      [trainer_id, company_id]
    );

    if (existingRequest.rows.length > 0) {
      return res.status(400).json({ error: 'You have already sent a request to this trainer' });
    }

    const result = await pool.query(
      `INSERT INTO collaboration_requests (trainer_id, company_id, title, message, status, visibility)
       VALUES ($1, $2, $3, $4, 'pending', false)
       RETURNING *`,
      [trainer_id, company_id, title, message]
    );

    // Get trainer's user_id and company name for notification
    const trainerUserResult = await pool.query(
      'SELECT user_id FROM trainers WHERE id = $1',
      [trainer_id]
    );

    const companyNameResult = await pool.query(
      'SELECT company_name FROM companies WHERE id = $1',
      [company_id]
    );

    if (trainerUserResult.rows.length > 0) {
      const trainerUserId = trainerUserResult.rows[0].user_id;
      const companyName = companyNameResult.rows[0]?.company_name || 'Une entreprise';

      // Create notification for trainer
      await createNotification(
        trainerUserId,
        'collaboration_request',
        'Nouvelle Demande de Collaboration',
        `${companyName} vous a envoyé une demande de collaboration pour: ${title}`,
        {
          requestId: result.rows[0].id,
          companyId: company_id,
          companyName: companyName,
          title: title
        }
      );
    }

    res.status(201).json({ request: result.rows[0] });
  } catch (error) {
    console.error('Error creating collaboration request:', error);
    res.status(500).json({ error: 'Failed to send collaboration request' });
  }
});

// Trainer: Get all collaboration requests received
router.get('/requests/received', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get trainer_id from user
    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [userId]
    );

    if (trainerResult.rows.length === 0) {
      return res.status(403).json({ error: 'Only trainers can view received requests' });
    }

    const trainer_id = trainerResult.rows[0].id;

    const result = await pool.query(
      `SELECT 
        cr.*,
        c.company_name,
        c.domain as company_domain,
        c.email as company_email,
        c.phone as company_phone,
        u.first_name as company_contact_first_name,
        u.last_name as company_contact_last_name
       FROM collaboration_requests cr
       JOIN companies c ON cr.company_id = c.id
       LEFT JOIN users u ON c.user_id = u.id
       WHERE cr.trainer_id = $1
       ORDER BY cr.created_at DESC`,
      [trainer_id]
    );

    res.json({ requests: result.rows });
  } catch (error) {
    console.error('Error fetching received requests:', error);
    res.status(500).json({ error: 'Failed to fetch collaboration requests' });
  }
});

// Company: Get all collaboration requests sent
router.get('/requests/sent', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get company_id from user
    const companyResult = await pool.query(
      'SELECT id FROM companies WHERE user_id = $1',
      [userId]
    );

    if (companyResult.rows.length === 0) {
      return res.status(403).json({ error: 'Only companies can view sent requests' });
    }

    const company_id = companyResult.rows[0].id;

    const result = await pool.query(
      `SELECT 
        cr.*,
        t.first_name as trainer_first_name,
        t.last_name as trainer_last_name,
        t.email as trainer_email,
        t.phone as trainer_phone,
        t.specialties as trainer_specialties
       FROM collaboration_requests cr
       JOIN trainers t ON cr.trainer_id = t.id
       WHERE cr.company_id = $1
       ORDER BY cr.created_at DESC`,
      [company_id]
    );

    // Filter contact info based on visibility
    const requests = result.rows.map(req => ({
      ...req,
      trainer_email: req.visibility ? req.trainer_email : 'Hidden',
      trainer_phone: req.visibility ? req.trainer_phone : 'Hidden'
    }));

    res.json({ requests });
  } catch (error) {
    console.error('Error fetching sent requests:', error);
    res.status(500).json({ error: 'Failed to fetch collaboration requests' });
  }
});

// Trainer: Update collaboration request status
router.patch('/requests/:id/status', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, visibility } = req.body;
    const userId = req.user.id;

    // Validate status
    if (!['pending', 'accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    // Get trainer_id from user
    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [userId]
    );

    if (trainerResult.rows.length === 0) {
      return res.status(403).json({ error: 'Only trainers can update request status' });
    }

    const trainer_id = trainerResult.rows[0].id;

    // Update request
    const result = await pool.query(
      `UPDATE collaboration_requests 
       SET status = $1, visibility = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3 AND trainer_id = $4
       RETURNING *`,
      [status, visibility !== undefined ? visibility : false, id, trainer_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Request not found or unauthorized' });
    }

    const request = result.rows[0];

    // Handle Conversation Creation and Initial Message
    if (status === 'accepted') {
      const { message, createConversation } = req.body;
      
      if (createConversation || (message && message.trim())) {
        try {
          // Check if conversation already exists
          let conversationId;
          const convResult = await pool.query(
            'SELECT id FROM conversations WHERE company_id = $1 AND trainer_id = $2',
            [request.company_id, request.trainer_id]
          );

          if (convResult.rows.length > 0) {
            conversationId = convResult.rows[0].id;
          } else {
            // Create new conversation
            const newConv = await pool.query(
              'INSERT INTO conversations (company_id, trainer_id) VALUES ($1, $2) RETURNING id',
              [request.company_id, request.trainer_id]
            );
            conversationId = newConv.rows[0].id;
          }

          // Send message if provided
          if (message && message.trim()) {
            await pool.query(
              'INSERT INTO messages (conversation_id, sender_id, content) VALUES ($1, $2, $3)',
              [conversationId, userId, message.trim()]
            );
            
            // Update conversation updated_at
            await pool.query(
              'UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = $1',
              [conversationId]
            );
          }
        } catch (convError) {
          console.error('Error creating conversation/message:', convError);
          // Don't fail the request status update if chat operations fail
        }
      }
    }

    // Send notification to company if status changed to accepted or rejected
    if (status === 'accepted' || status === 'rejected') {
      try {
        // Get company user_id and trainer name
        const companyUserResult = await pool.query(
          'SELECT user_id, company_name FROM companies WHERE id = $1',
          [request.company_id]
        );

        const trainerNameResult = await pool.query(
          'SELECT first_name, last_name FROM trainers WHERE id = $1',
          [trainer_id]
        );

        if (companyUserResult.rows.length > 0 && trainerNameResult.rows.length > 0) {
          const companyUserId = companyUserResult.rows[0].user_id;
          const companyName = companyUserResult.rows[0].company_name;
          const trainerName = `${trainerNameResult.rows[0].first_name} ${trainerNameResult.rows[0].last_name}`;

          const notificationTitle = status === 'accepted'
            ? '✅ Demande Acceptée!'
            : '❌ Demande Refusée';

          const notificationMessage = status === 'accepted'
            ? `${trainerName} a accepté votre demande de collaboration pour: ${request.title}`
            : `${trainerName} a refusé votre demande de collaboration pour: ${request.title}`;

          await createNotification(
            companyUserId,
            `collaboration_${status}`,
            notificationTitle,
            notificationMessage,
            {
              requestId: request.id,
              trainerId: trainer_id,
              trainerName: trainerName,
              title: request.title,
              visibility: request.visibility
            }
          );
        }
      } catch (notifError) {
        console.error('Error creating notification:', notifError);
        // Don't fail the request if notification fails
      }
    }

    res.json({ request });
  } catch (error) {
    console.error('Error updating request status:', error);
    res.status(500).json({ error: 'Failed to update request status' });
  }
});

// ==================== TRAINER DOCUMENTS ====================

// Trainer: Upload document
router.post('/documents', authenticate, upload.single('file'), async (req, res) => {
  try {
    const userId = req.user.id;
    const { document_type } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Get trainer_id from user
    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [userId]
    );

    if (trainerResult.rows.length === 0) {
      return res.status(403).json({ error: 'Only trainers can upload documents' });
    }

    const trainer_id = trainerResult.rows[0].id;

    // Normalize path to use forward slashes for URL
    const fileUrl = req.file.path.replace(/\\/g, '/');

    const result = await pool.query(
      `INSERT INTO trainer_documents (trainer_id, title, file_url, type)
       VALUES ($1, $2, $3, $4)
       RETURNING *, type as document_type, title as file_name, file_url as file_path`,
      [trainer_id, req.file.originalname, fileUrl, document_type]
    );

    res.status(201).json({ document: result.rows[0] });
  } catch (error) {
    console.error('Error uploading document:', error);
    res.status(500).json({ error: 'Failed to upload document' });
  }
});

// Trainer: Get own documents
router.get('/documents', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get trainer_id from user
    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [userId]
    );

    if (trainerResult.rows.length === 0) {
      return res.status(403).json({ error: 'Only trainers can view documents' });
    }

    const trainer_id = trainerResult.rows[0].id;

    const result = await pool.query(
      `SELECT *, type as document_type, title as file_name, file_url as file_path 
       FROM trainer_documents 
       WHERE trainer_id = $1 
       ORDER BY created_at DESC`,
      [trainer_id]
    );

    res.json({ documents: result.rows });
  } catch (error) {
    console.error('Error fetching documents:', error);
    res.status(500).json({ error: 'Failed to fetch documents' });
  }
});

// Company: Get trainer documents (only if request is accepted and visible)
router.get('/documents/trainer/:trainerId', authenticate, async (req, res) => {
  try {
    const { trainerId } = req.params;
    const userId = req.user.id;

    // Get company_id from user
    const companyResult = await pool.query(
      'SELECT id FROM companies WHERE user_id = $1',
      [userId]
    );

    if (companyResult.rows.length === 0) {
      return res.status(403).json({ error: 'Only companies can view trainer documents' });
    }

    const company_id = companyResult.rows[0].id;

    // Check if there's an accepted request with visibility
    const requestResult = await pool.query(
      `SELECT id FROM collaboration_requests 
       WHERE trainer_id = $1 AND company_id = $2 AND status = 'accepted' AND visibility = true`,
      [trainerId, company_id]
    );

    if (requestResult.rows.length === 0) {
      return res.status(403).json({ error: 'Access denied. Request must be accepted with visibility enabled.' });
    }

    const result = await pool.query(
      `SELECT *, type as document_type, title as file_name, file_url as file_path 
       FROM trainer_documents 
       WHERE trainer_id = $1 
       ORDER BY created_at DESC`,
      [trainerId]
    );

    res.json({ documents: result.rows });
  } catch (error) {
    console.error('Error fetching trainer documents:', error);
    res.status(500).json({ error: 'Failed to fetch trainer documents' });
  }
});

// Trainer: Delete document
router.delete('/documents/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Get trainer_id from user
    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [userId]
    );

    if (trainerResult.rows.length === 0) {
      return res.status(403).json({ error: 'Only trainers can delete documents' });
    }

    const trainer_id = trainerResult.rows[0].id;

    // Get document to delete file
    const docResult = await pool.query(
      'SELECT file_url FROM trainer_documents WHERE id = $1 AND trainer_id = $2',
      [id, trainer_id]
    );

    if (docResult.rows.length === 0) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Delete file from filesystem
    const filePath = docResult.rows[0].file_url;
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Delete from database
    await pool.query('DELETE FROM trainer_documents WHERE id = $1', [id]);

    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({ error: 'Failed to delete document' });
  }
});

// ==================== TRAINER AVAILABILITY ====================

// Trainer: Add availability slot
router.post('/availability', authenticate, async (req, res) => {
  try {
    const { start_date, end_date, notes } = req.body;
    const userId = req.user.id;

    // Get trainer_id from user
    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [userId]
    );

    if (trainerResult.rows.length === 0) {
      return res.status(403).json({ error: 'Only trainers can add availability' });
    }

    const trainer_id = trainerResult.rows[0].id;

    const result = await pool.query(
      `INSERT INTO trainer_availability (trainer_id, start_date, end_date, notes)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [trainer_id, start_date, end_date, notes]
    );

    res.status(201).json({ availability: result.rows[0] });
  } catch (error) {
    console.error('Error adding availability:', error);
    res.status(500).json({ error: 'Failed to add availability' });
  }
});

// Get trainer availability (public for companies)
router.get('/availability/trainer/:trainerId', async (req, res) => {
  try {
    const { trainerId } = req.params;

    const result = await pool.query(
      `SELECT * FROM trainer_availability 
       WHERE trainer_id = $1 AND end_date >= CURRENT_DATE
       ORDER BY start_date ASC`,
      [trainerId]
    );

    res.json({ availability: result.rows });
  } catch (error) {
    console.error('Error fetching availability:', error);
    res.status(500).json({ error: 'Failed to fetch availability' });
  }
});

// Trainer: Get own availability
router.get('/availability', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get trainer_id from user
    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [userId]
    );

    if (trainerResult.rows.length === 0) {
      return res.status(403).json({ error: 'Only trainers can view availability' });
    }

    const trainer_id = trainerResult.rows[0].id;

    const result = await pool.query(
      'SELECT * FROM trainer_availability WHERE trainer_id = $1 ORDER BY start_date ASC',
      [trainer_id]
    );

    res.json({ availability: result.rows });
  } catch (error) {
    console.error('Error fetching availability:', error);
    res.status(500).json({ error: 'Failed to fetch availability' });
  }
});

// Trainer: Delete availability slot
router.delete('/availability/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Get trainer_id from user
    const trainerResult = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [userId]
    );

    if (trainerResult.rows.length === 0) {
      return res.status(403).json({ error: 'Only trainers can delete availability' });
    }

    const trainer_id = trainerResult.rows[0].id;

    const result = await pool.query(
      'DELETE FROM trainer_availability WHERE id = $1 AND trainer_id = $2 RETURNING *',
      [id, trainer_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Availability slot not found' });
    }

    res.json({ message: 'Availability deleted successfully' });
  } catch (error) {
    console.error('Error deleting availability:', error);
    res.status(500).json({ error: 'Failed to delete availability' });
  }
});

export default router;
