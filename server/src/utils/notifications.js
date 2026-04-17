import pool from '../config/database.js';
import { emitToUser } from './socket.js';

// Helper function to create notification
export const createNotification = async (userId, type, title, message, data = {}) => {
  try {
    const result = await pool.query(
      `INSERT INTO notifications (user_id, type, title, message, data)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, type, title, message, JSON.stringify(data)]
    );

    const notification = result.rows[0];

    // Emit real-time notification via socket
    try {
      emitToUser(userId, 'new_notification', notification);
    } catch (socketError) {
      console.error('Socket emission failed:', socketError.message);
    }

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
};
