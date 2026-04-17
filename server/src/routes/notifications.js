import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { createNotification } from '../utils/notifications.js';

const router = express.Router();

// Get all notifications for current user
router.get('/', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM notifications 
       WHERE user_id = $1 
       ORDER BY created_at DESC 
       LIMIT 50`,
      [req.user.id]
    );

    res.json({ notifications: result.rows });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// Get unread notifications count
router.get('/unread-count', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND read = false',
      [req.user.id]
    );

    res.json({ count: parseInt(result.rows[0].count) });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ error: 'Failed to fetch unread count' });
  }
});

// Mark notification as read
router.patch('/:id/read', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `UPDATE notifications 
       SET read = true 
       WHERE id = $1 AND user_id = $2 
       RETURNING *`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    res.json({ notification: result.rows[0] });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
});

// Mark all notifications as read
router.patch('/mark-all-read', authenticate, async (req, res) => {
  try {
    await pool.query(
      'UPDATE notifications SET read = true WHERE user_id = $1 AND read = false',
      [req.user.id]
    );

    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Error marking all as read:', error);
    res.status(500).json({ error: 'Failed to mark all as read' });
  }
});

// Delete notification
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM notifications WHERE id = $1 AND user_id = $2 RETURNING *',
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    res.json({ message: 'Notification deleted' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ error: 'Failed to delete notification' });
  }
});

// Check profile completeness and create notification if needed
// Called on user login / first page load — has 24h cooldown
router.post('/check-profile', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;
    let missingFields = [];
    let completionPercent = 100;

    if (role === 'trainer') {
      const trainerResult = await pool.query(
        `SELECT t.*, u.phone, u.email
         FROM trainers t
         JOIN users u ON t.user_id = u.id
         WHERE t.user_id = $1`,
        [userId]
      );
      if (trainerResult.rows.length > 0) {
        const t = trainerResult.rows[0];
        if (!t.first_name) missingFields.push('Prénom');
        if (!t.last_name) missingFields.push('Nom');
        if (!t.phone && !t.phone) missingFields.push('Téléphone');
        if (!t.bio) missingFields.push('Biographie');
        if (!t.photo_url) missingFields.push('Photo de profil');
        if (!t.city) missingFields.push('Ville');
        if (!t.specialties || (Array.isArray(t.specialties) && t.specialties.length === 0)) missingFields.push('Spécialités');
        if (!t.years_experience) missingFields.push("Années d'expérience");
        if (!t.hourly_rate) missingFields.push('Tarif horaire');
        const totalFields = 9;
        completionPercent = Math.round(((totalFields - missingFields.length) / totalFields) * 100);
      }
    } else if (role === 'company') {
      const companyResult = await pool.query(
        'SELECT * FROM companies WHERE user_id = $1',
        [userId]
      );
      if (companyResult.rows.length > 0) {
        const c = companyResult.rows[0];
        if (!c.company_name) missingFields.push("Nom de l'entreprise");
        if (!c.domain) missingFields.push('Domaine');
        if (!c.email_1) missingFields.push('Email');
        if (!c.phone_1) missingFields.push('Téléphone');
        if (!c.address) missingFields.push('Adresse');
        if (!c.matricule_fiscal) missingFields.push('Matricule Fiscal');
        const totalFields = 6;
        completionPercent = Math.round(((totalFields - missingFields.length) / totalFields) * 100);
      }
    } else if (role === 'organisme') {
      const orgResult = await pool.query(
        'SELECT * FROM organismes WHERE user_id = $1',
        [userId]
      );
      if (orgResult.rows.length > 0) {
        const o = orgResult.rows[0];
        if (!o.organisme_name) missingFields.push("Nom de l'organisme");
        if (!o.domain) missingFields.push('Domaine');
        if (!o.email) missingFields.push('Email');
        if (!o.phone) missingFields.push('Téléphone');
        if (!o.address) missingFields.push('Adresse');
        if (!o.logo_url) missingFields.push('Logo');
        const totalFields = 6;
        completionPercent = Math.round(((totalFields - missingFields.length) / totalFields) * 100);
      }
    } else if (role === 'student') {
      const userResult = await pool.query(
        'SELECT * FROM users WHERE id = $1',
        [userId]
      );
      if (userResult.rows.length > 0) {
        const u = userResult.rows[0];
        if (!u.first_name) missingFields.push('Prénom');
        if (!u.last_name) missingFields.push('Nom');
        if (!u.phone) missingFields.push('Téléphone');
        const totalFields = 3;
        completionPercent = Math.round(((totalFields - missingFields.length) / totalFields) * 100);
      }
    }

    if (missingFields.length > 0 && completionPercent < 100) {
      // Check cooldown: don't create if a profile_incomplete notification was sent in the last 24h
      const recentNotif = await pool.query(
        `SELECT id FROM notifications 
         WHERE user_id = $1 AND type = 'profile_incomplete' AND created_at > NOW() - INTERVAL '24 hours'
         LIMIT 1`,
        [userId]
      );

      if (recentNotif.rows.length === 0) {
        const missingList = missingFields.slice(0, 3).join(', ');
        const extra = missingFields.length > 3 ? ` et ${missingFields.length - 3} autre(s)` : '';
        await createNotification(
          userId,
          'profile_incomplete',
          `⚠️ Profil complété à ${completionPercent}%`,
          `Il vous manque: ${missingList}${extra}. Complétez votre profil pour une meilleure visibilité!`,
          { missingFields, completionPercent }
        );
      }
    }

    res.json({ completionPercent, missingFields });
  } catch (error) {
    console.error('Error checking profile completeness:', error);
    res.status(500).json({ error: 'Failed to check profile' });
  }
});

// Re-export createNotification for backward compatibility
export { createNotification };

export default router;
