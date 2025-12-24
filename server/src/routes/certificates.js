import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { generateCertificatePDF } from '../utils/certificateGenerator.js';

const router = express.Router();

// Get student certificates
router.get('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM certificates 
       WHERE user_id = $1 
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.json({ certificates: result.rows });
  } catch (error) {
    console.error('Error fetching certificates:', error);
    res.status(500).json({ error: 'Failed to fetch certificates' });
  }
});

// Admin: Approve/Create certificate
router.post('/approve', authenticate, async (req, res) => {
  // Simple check for admin or trainer role
  if (!['admin', 'trainer'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  const client = await pool.connect();
  try {
    const { 
      userId, 
      trainingId, 
      trainingTitle,
      trainerId,
      trainerName,
      issueDate,
      type = 'presentiel'
    } = req.body;

    await client.query('BEGIN');

    // 1. Fetch student info (Name and CIN)
    const userRes = await client.query(
      `SELECT u.first_name, u.last_name, s.cin 
       FROM users u 
       LEFT JOIN students s ON u.id = s.user_id 
       WHERE u.id = $1`,
      [userId]
    );

    if (userRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Student not found' });
    }

    const student = userRes.rows[0];
    const studentName = `${student.first_name} ${student.last_name}`;

    // 2. Fetch training dates if trainingId is provided
    let startDate = 'N/A';
    let endDate = 'N/A';
    let finalTitle = trainingTitle;

    if (trainingId) {
      const trainingRes = await client.query(
        'SELECT title, scheduled_date, duration_days FROM trainings WHERE id = $1',
        [trainingId]
      );
      if (trainingRes.rows.length > 0) {
        const t = trainingRes.rows[0];
        finalTitle = t.title;
        if (t.scheduled_date) {
          const sDate = new Date(t.scheduled_date);
          startDate = sDate.toLocaleDateString('fr-FR');
          
          if (t.duration_days) {
            const eDate = new Date(sDate);
            eDate.setDate(eDate.getDate() + t.duration_days);
            endDate = eDate.toLocaleDateString('fr-FR');
          } else {
            endDate = startDate;
          }
        }
      }
    }

    // 3. Generate a unique Certificate ID
    const nanoId = Math.random().toString(36).substring(2, 8).toUpperCase();
    const certificateId = `CERT-${new Date().getFullYear()}-${nanoId}`;

    // 4. Generate the PDF certificate
    const issueDateStr = new Date(issueDate || Date.now()).toLocaleDateString('fr-FR');
    
    const pdfPath = await generateCertificatePDF({
      studentName,
      cin: student.cin,
      trainingTitle: finalTitle,
      startDate,
      endDate,
      issueDate: issueDateStr,
      certificateId
    });

    // 5. Save to database
    // Ensure the path is properly formatted for the URL
    const baseUrl = process.env.API_URL || 'http://localhost:6002';
    const certificateUrl = `${baseUrl}/${pdfPath.replace(/\\/g, '/')}`;

    const insertResult = await client.query(
      `INSERT INTO certificates (
        user_id, training_id, training_title, trainer_id, trainer_name, 
        issue_date, type, status, certificate_url, 
        formation_start_date, formation_end_date, unique_id
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'approved', $8, $9, $10, $11)
      RETURNING *`,
      [
        userId, 
        trainingId || null, 
        finalTitle, 
        trainerId || req.user.id,
        trainerName || (req.user.first_name + ' ' + req.user.last_name), 
        issueDate || new Date(), 
        type,
        certificateUrl,
        startDate,
        endDate,
        certificateId
      ]
    );

    await client.query('COMMIT');
    res.status(201).json({ certificate: insertResult.rows[0] });
  } catch (error) {
    if (client) await client.query('ROLLBACK');
    console.error('Error creating certificate:', error);
    res.status(500).json({ error: 'Failed to create certificate', details: error.message });
  } finally {
    if (client) client.release();
  }
});

// Download certificate (returns the URL)
router.get('/:id/download', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Verify ownership
    const cert = await pool.query('SELECT * FROM certificates WHERE id = $1', [id]);
    
    if (cert.rows.length === 0) {
      return res.status(404).json({ error: 'Certificate not found' });
    }

    if (cert.rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    if (cert.rows[0].status !== 'approved') {
        return res.status(400).json({ error: 'Certificate not yet available' });
    }

    res.json({ url: cert.rows[0].certificate_url });
    
  } catch (error) {
    console.error('Error downloading certificate:', error);
    res.status(500).json({ error: 'Failed to download certificate' });
  }
});

export default router;
