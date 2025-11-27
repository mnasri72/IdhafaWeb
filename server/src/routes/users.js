import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { resizeBase64Image } from '../utils/imageResizer.js';

const router = express.Router();

// Upload user profile photo (supports students, trainers, and companies)
router.post('/upload-photo', authenticate, async (req, res) => {
  try {
    const { photo } = req.body;
    
    if (!photo) {
      return res.status(400).json({ error: 'Photo is required' });
    }

    // Validate photo size (max 1MB base64)
    if (photo.length > 1000000) {
      return res.status(400).json({ error: 'Photo is too large (max 1MB)' });
    }

    // Resize photo
    let photoUrl = photo;
    try {
      photoUrl = await resizeBase64Image(photo, 400, 400);
      console.log('Photo resized successfully');
    } catch (error) {
      console.error('Photo resize error:', error);
      // If resize fails, use original photo
      photoUrl = photo;
    }

    // Update user photo in users table
    const result = await pool.query(
      'UPDATE users SET photo_url = $1 WHERE id = $2 RETURNING id, photo_url',
      [photoUrl, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ 
      success: true, 
      photo_url: result.rows[0].photo_url,
      message: 'Photo uploaded successfully' 
    });
  } catch (error) {
    console.error('ERROR in POST /upload-photo:', error);
    res.status(500).json({ error: 'Failed to upload photo' });
  }
});

export default router;
