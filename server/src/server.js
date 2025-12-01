import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import trainingsRoutes from './routes/trainings.js';
import tendersRoutes from './routes/tenders.js';
import trainersRoutes from './routes/trainers.js';
import adminRoutes from './routes/admin.js';
import companiesRoutes from './routes/companies.js';
import favoritesRoutes from './routes/favorites.js';
import historyRoutes from './routes/history.js';
import collaborationRoutes from './routes/collaboration.js';
import notificationsRoutes from './routes/notifications.js';
import missionsRoutes from './routes/missions.js';
import usersRoutes from './routes/users.js';
import contentRoutes from './routes/content.js';
import runMigrations from './config/migrate.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Run migrations on startup
(async () => {
  try {
    await runMigrations();
  } catch (error) {
    console.error('Failed to run migrations:', error);
    process.exit(1);
  }
})();

// Middleware
app.use((req, res, next) => {
  console.log('Request Origin:', req.headers.origin);
  next();
});
app.use(cors({
  origin: [process.env.CLIENT_URL || 'http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175'],
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve static files from uploads directory
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/trainings', trainingsRoutes);
app.use('/api/tenders', tendersRoutes);
app.use('/api/trainers', trainersRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/companies', companiesRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/collaboration', collaborationRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/missions', missionsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/content', contentRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'AL-IDHAFA API is running' });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 API URL: http://localhost:${PORT}`);
});

export default app;