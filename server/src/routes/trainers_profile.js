import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Update trainer profile
router.put('/profile', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer') {
      return res.status(403).json({ error: 'Only trainers can update trainer profile' });
    }

    const { firstName, lastName, phone, mobilePhone, hourlyRate, availability } = req.body;

    console.log('Updating trainer profile for user:', req.user.id);
    console.log('Data received:', { firstName, lastName, hourlyRate, availability });

    // First, update user table
    if (firstName || lastName || mobilePhone || phone) {
      console.log('Updating user table...');
      await pool.query(
        `UPDATE users 
         SET first_name = COALESCE($1, first_name),
             last_name = COALESCE($2, last_name),
             phone = COALESCE($3, phone)
         WHERE id = $4`,
        [firstName || null, lastName || null, mobilePhone || phone || null, req.user.id]
      );
      console.log('User table updated');
    }

    // Then, update or create trainer profile
    console.log('Checking if trainer profile exists...');
    const existingTrainer = await pool.query(
      'SELECT id FROM trainers WHERE user_id = $1',
      [req.user.id]
    );

    let result;

    if (existingTrainer.rows.length > 0) {
      console.log('Trainer profile exists, updating...');
      // Simple update without conditionals
      result = await pool.query(
        `UPDATE trainers 
         SET hourly_rate = $1,
             availability_status = $2
         WHERE user_id = $3
         RETURNING *`,
        [hourlyRate ? parseFloat(hourlyRate) : null, availability || 'available', req.user.id]
      );
      console.log('Trainer profile updated');
    } else {
      console.log('Trainer profile does not exist, creating...');
      result = await pool.query(
        `INSERT INTO trainers (user_id, hourly_rate, availability_status)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [req.user.id, hourlyRate ? parseFloat(hourlyRate) : null, availability || 'available']
      );
      console.log('Trainer profile created');
    }

    console.log('Profile update completed successfully');
    return res.json({ 
      success: true,
      trainer: result.rows[0], 
      message: 'Profile updated successfully' 
    });

  } catch (error) {
    console.error('ERROR in PUT /profile:', error);
    console.error('Error message:', error.message);
    console.error('Error code:', error.code);
    console.error('SQL:', error.sql);
    
    return res.status(500).json({ 
      error: 'Failed to update trainer profile',
      message: error.message
    });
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

    // Update photo in trainers table
    const result = await pool.query(
      `UPDATE trainers 
       SET photo_url = $1
       WHERE user_id = $2
       RETURNING *`,
      [photo, req.user.id]
    );

    if (result.rows.length === 0) {
      // Trainer profile doesn't exist, create it with photo
      const createResult = await pool.query(
        `INSERT INTO trainers (user_id, photo_url)
         VALUES ($1, $2)
         RETURNING *`,
        [req.user.id, photo]
      );
      return res.json({ success: true, trainer: createResult.rows[0], message: 'Photo uploaded successfully' });
    }

    console.log('Photo updated successfully');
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

// Get trainer profile
router.get('/profile', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer') {
      return res.status(403).json({ error: 'Only trainers can access this' });
    }

    const result = await pool.query(
      'SELECT * FROM trainers WHERE user_id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer profile not found' });
    }

    res.json({ trainer: result.rows[0] });
  } catch (error) {
    console.error('Error fetching trainer profile:', error);
    res.status(500).json({ error: 'Failed to fetch trainer profile' });
  }
});

// Submit domain suggestions
router.post('/domain-suggestions', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'trainer') {
      return res.status(403).json({ error: 'Only trainers can submit domain suggestions' });
    }

    const { domains } = req.body;

    if (!domains || !domains.trim()) {
      return res.status(400).json({ error: 'Domain text is required' });
    }

    // Create table if doesn't exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS domain_suggestions (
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
          `INSERT INTO domain_suggestions (user_id, domain, status, created_at)
           VALUES ($1, $2, 'pending', NOW())
           RETURNING *`,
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
    if (req.user.role !== 'trainer') {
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

export default router;
