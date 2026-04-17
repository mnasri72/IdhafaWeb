import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Ensure favorites table exists
const ensureFavoritesTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS favorites (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      training_id INTEGER REFERENCES trainings(id) ON DELETE CASCADE,
      trainer_id INTEGER REFERENCES trainers(id) ON DELETE CASCADE,
      type VARCHAR(50) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, training_id, type),
      UNIQUE(user_id, trainer_id, type)
    )
  `);
};

// Get favorite trainings
router.get('/trainings', authenticate, async (req, res) => {
  try {
    await ensureFavoritesTable();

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

// Add training to favorites
router.post('/trainings/:trainingId', authenticate, async (req, res) => {
  try {
    await ensureFavoritesTable();

    const { trainingId } = req.params;

    // Check if training exists
    const trainingExists = await pool.query(
      'SELECT id FROM trainings WHERE id = $1',
      [trainingId]
    );

    if (trainingExists.rows.length === 0) {
      return res.status(404).json({ error: 'Training not found' });
    }

    // Check if already favorited
    const existing = await pool.query(
      'SELECT id FROM favorites WHERE user_id = $1 AND training_id = $2 AND type = $3',
      [req.user.id, trainingId, 'training']
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Already favorited' });
    }

    // Add to favorites
    const result = await pool.query(
      'INSERT INTO favorites (user_id, training_id, type, created_at) VALUES ($1, $2, $3, NOW()) RETURNING *',
      [req.user.id, trainingId, 'training']
    );

    res.status(201).json({ favorite: result.rows[0] });
  } catch (error) {
    console.error('Error adding favorite training:', error);
    res.status(500).json({ error: 'Failed to add favorite training' });
  }
});

// Remove training from favorites
router.delete('/trainings/:trainingId', authenticate, async (req, res) => {
  try {
    await ensureFavoritesTable();

    const { trainingId } = req.params;

    const result = await pool.query(
      'DELETE FROM favorites WHERE user_id = $1 AND training_id = $2 AND type = $3 RETURNING *',
      [req.user.id, trainingId, 'training']
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Favorite not found' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error removing favorite training:', error);
    res.status(500).json({ error: 'Failed to remove favorite training' });
  }
});

// Get favorite trainers
router.get('/trainers', authenticate, async (req, res) => {
  try {
    await ensureFavoritesTable();

    const result = await pool.query(
      `SELECT u.first_name, u.last_name, u.email, t.* 
       FROM trainers t
       JOIN users u ON t.user_id = u.id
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

// Add trainer to favorites
router.post('/trainers/:trainerId', authenticate, async (req, res) => {
  try {
    await ensureFavoritesTable();

    const { trainerId } = req.params;

    // Check if trainer exists
    const trainerExists = await pool.query(
      'SELECT id FROM trainers WHERE id = $1',
      [trainerId]
    );

    if (trainerExists.rows.length === 0) {
      return res.status(404).json({ error: 'Trainer not found' });
    }

    // Check if already favorited
    const existing = await pool.query(
      'SELECT id FROM favorites WHERE user_id = $1 AND trainer_id = $2 AND type = $3',
      [req.user.id, trainerId, 'trainer']
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Already favorited' });
    }

    // Add to favorites
    const result = await pool.query(
      'INSERT INTO favorites (user_id, trainer_id, type, created_at) VALUES ($1, $2, $3, NOW()) RETURNING *',
      [req.user.id, trainerId, 'trainer']
    );

    res.status(201).json({ favorite: result.rows[0] });
  } catch (error) {
    console.error('Error adding favorite trainer:', error);
    res.status(500).json({ error: 'Failed to add favorite trainer' });
  }
});

// Remove trainer from favorites
router.delete('/trainers/:trainerId', authenticate, async (req, res) => {
  try {
    await ensureFavoritesTable();

    const { trainerId } = req.params;

    const result = await pool.query(
      'DELETE FROM favorites WHERE user_id = $1 AND trainer_id = $2 AND type = $3 RETURNING *',
      [req.user.id, trainerId, 'trainer']
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Favorite not found' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error removing favorite trainer:', error);
    res.status(500).json({ error: 'Failed to remove favorite trainer' });
  }
});


export default router;
