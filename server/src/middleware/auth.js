import jwt from 'jsonwebtoken';
import pool from '../config/database.js';


// Helper to ensure schema
let blockedColumnEnsured = false;
const ensureBlockedColumn = async () => {
  if (blockedColumnEnsured) return;
  try {
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN DEFAULT FALSE');
    blockedColumnEnsured = true;
  } catch (e) {
    console.warn('ensureBlockedColumn error:', e.message); // benign if parallel
  }
};

export const authenticate = async (req, res, next) => {
  try {
    await ensureBlockedColumn();
    const authHeader = req.headers.authorization;
    // console.log('[Auth] Header:', authHeader ? 'Present' : 'Missing');

    const token = authHeader?.split(' ')[1];

    if (!token) {
      console.warn('[Auth] No token provided in header');
      return res.status(401).json({ error: 'Authentication required: No token provided' });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check if user exists
    const result = await pool.query(
      'SELECT id, email, role, subscription_status, is_blocked FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      console.warn(`[Auth] User ID ${decoded.userId} not found in database`);
      return res.status(401).json({ error: 'User not found' });
    }

    const user = result.rows[0];

    if (user.is_blocked) {
      return res.status(403).json({ error: 'Your account has been blocked by the admin.' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('[Auth] Verification failed:', error.message);
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(401).json({ error: 'Invalid token', details: error.message });
  }
};

// Optional authenticate: if a valid token is present, set req.user, otherwise continue as unauthenticated
export const optionalAuthenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return next();

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const result = await pool.query(
      'SELECT id, email, role, subscription_status, is_blocked FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0) return next();

    const user = result.rows[0];
    
    // If blocked, treat as unauthenticated
    if (user.is_blocked) {
      return next();
    }

    req.user = user;
    return next();
  } catch (error) {
    // If token invalid or any error, continue as unauthenticated (do not block public routes)
    console.warn('optionalAuthenticate: invalid token or error, continuing unauthenticated');
    return next();
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    // Admin has access to everything
    if (req.user.role === 'admin') {
      return next();
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    next();
  };
};

export const checkSubscription = async (req, res, next) => {
  try {
    const user = req.user;

    // Admin and trainers have unlimited access
    if (user.role === 'admin' || user.role === 'trainer') {
      return next();
    }

    // If user is a company, check company subscription status (admin activation should set statut_abonnement)
    if (user.role === 'company') {
      try {
        const compRes = await pool.query('SELECT statut_abonnement FROM companies WHERE user_id = $1', [user.id]);
        if (compRes.rows.length > 0) {
          const c = compRes.rows[0];
          if (c.statut_abonnement === 'Pack Standard Annuel') {
            return next();
          }
        }
      } catch (err) {
        console.warn('checkSubscription: failed to read company row', err?.message || err);
      }
    }

    // Check if user has active subscription or free consultations
    const result = await pool.query(
      'SELECT subscription_status, subscription_expires_at, free_consultations_used FROM users WHERE id = $1',
      [user.id]
    );

    const userData = result.rows[0];

    // Check if subscription is active
    if (userData.subscription_status === 'active' &&
      new Date(userData.subscription_expires_at) > new Date()) {
      return next();
    }

    // Check free consultations
    if (userData.free_consultations_used < 10) {
      // Increment free consultations used
      await pool.query(
        'UPDATE users SET free_consultations_used = free_consultations_used + 1 WHERE id = $1',
        [user.id]
      );
      return next();
    }

    return res.status(403).json({
      error: 'Subscription required',
      message: 'Please upgrade to premium to access this feature'
    });
  } catch (error) {
    return res.status(500).json({ error: 'Error checking subscription' });
  }
};