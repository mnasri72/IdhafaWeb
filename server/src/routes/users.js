import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { resizeBase64Image } from '../utils/imageResizer.js';

const router = express.Router();

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Upload user profile photo (supports students, trainers, and companies)
router.post('/upload-photo', authenticate, async (req, res) => {
  console.log('🚀 ENTERING /upload-photo endpoint');
  try {
    const { photo } = req.body;
    
    if (!photo) {
      console.error('❌ Request body is missing photo');
      return res.status(400).json({ error: 'Photo is required' });
    }

    // Validate Base64
    if (!photo.startsWith('data:image/')) {
       console.error('❌ Invalid photo format');
       return res.status(400).json({ error: 'Invalid photo format' });
    }

    // Extract Base64 Data
    const matches = photo.match(/^data:image\/([A-Za-z-+\/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      return res.status(400).json({ error: 'Invalid base64 string' });
    }
    
    const imageType = matches[1];
    const imageBuffer = Buffer.from(matches[2], 'base64');
    const extension = imageType === 'jpeg' ? 'jpg' : imageType; // Normalize jpg
    
    // Create filename: profile_{userId}_{timestamp}.{ext}
    const filename = `profile_${req.user.id}_${Date.now()}.${extension}`;
    const uploadDir = path.join(__dirname, '../../uploads');
    const filepath = path.join(uploadDir, filename);
    const publicUrl = `${process.env.API_URL || 'http://localhost:6002'}/uploads/${filename}`;

    // Ensure uploads dir exists
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // Write file
    console.log('💾 Saving file to disk:', filepath);
    fs.writeFileSync(filepath, imageBuffer);

    // Update Database with URL
    console.log('💾 Updating database with URL:', publicUrl);
    const query = 'UPDATE users SET photo_url = $1 WHERE id = $2 RETURNING id, photo_url';
    const values = [publicUrl, req.user.id];
    
    const result = await pool.query(query, values);

    if (result.rows.length === 0) {
      // If db update fails, maybe delete the file? But keep it simple for now.
      return res.status(404).json({ error: 'User not found' });
    }

    console.log('✅ Photo uploaded and saved successfully');
    
    res.json({ 
      success: true, 
      photo_url: publicUrl,
      message: 'Photo uploaded successfully' 
    });

  } catch (error) {
    console.error('❌ FATAL ERROR in POST /upload-photo:', error);
    if (!res.headersSent) {
      res.status(500).json({ 
        error: 'Failed to upload photo',
        details: error.message 
      });
    }
  }
});

export default router;
