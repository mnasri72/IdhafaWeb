import express from 'express'; // Restart trigger 5 - trainer_name join
import cors from 'cors';
import dotenv from 'dotenv';
import http from 'http';
import { initSocket } from './utils/socket.js';
import authRoutes from './routes/auth.js';
import trainingsRoutes from './routes/trainings.js';
import tendersRoutes from './routes/tenders.js';
import trainersRoutes from './routes/trainers.js';
import trainersProfileRoutes from './routes/trainers_profile.js';
import adminRoutes from './routes/admin.js';
import companiesRoutes from './routes/companies.js';
import favoritesRoutes from './routes/favorites.js';
import historyRoutes from './routes/history.js';
import collaborationRoutes from './routes/collaboration.js';
import notificationsRoutes from './routes/notifications.js';
import missionsRoutes from './routes/missions.js';
import usersRoutes from './routes/users.js';
import contentRoutes from './routes/content.js';
import chatRoutes from './routes/chat.js';
import studentsRoutes from './routes/students.js';
import certificatesRoutes from './routes/certificates.js';
import opportunitiesRoutes from './routes/opportunities.js';
import formationOrdersRoutes from './routes/formation-orders.js';
import organismesRoutes from './routes/organismes.js';
import runMigrations from './config/migrate.js';
import { startEmailScheduler } from './utils/emailScheduler.js';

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

// CORS: allow one or more origins configured via CLIENT_URL (comma-separated)
const defaultClientUrls = 'http://localhost:5173,http://localhost:5174';
const allowedOrigins = (process.env.CLIENT_URL || defaultClientUrls).split(',').map(u => u.trim());

app.use(cors({
  origin: function (origin, callback) {
    console.log('Request Origin:', origin);
    console.log('Allowed Origins:', allowedOrigins);

    // allow non-browser requests like curl/postman (no origin)
    if (!origin) return callback(null, true);

    // explicit allowlist (supports '*' or exact origins)
    if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    // In development allow any localhost or 127.0.0.1 origins (any port)
    if (process.env.NODE_ENV !== 'production') {
      try {
        const url = new URL(origin);
        const host = url.hostname;
        if (host === 'localhost' || host === '127.0.0.1') {
          return callback(null, true);
        }
      } catch (e) {
        // If parsing fails, fall through to reject
      }
    }

    return callback(new Error('CORS policy: Origin not allowed'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve static files from uploads directory
// Serve static files from uploads directory with proper content-type headers
import path from 'path';
const uploadsDir = path.join(process.cwd(), 'uploads');
app.use('/uploads', (req, res, next) => {
  // Set proper content-type headers for different file types
  const ext = req.path.toLowerCase().split('.').pop();

  if (ext === 'pdf') {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline'); // Display in browser instead of download
  } else if (ext === 'doc' || ext === 'docx') {
    res.setHeader('Content-Type', 'application/msword');
  } else if (['jpg', 'jpeg'].includes(ext)) {
    res.setHeader('Content-Type', 'image/jpeg');
  } else if (ext === 'png') {
    res.setHeader('Content-Type', 'image/png');
  } else if (ext === 'gif') {
    res.setHeader('Content-Type', 'image/gif');
  } else if (ext === 'webp') {
    res.setHeader('Content-Type', 'image/webp');
  } else if (ext === 'svg') {
    res.setHeader('Content-Type', 'image/svg+xml');
  } else if (ext === 'mp4') {
    res.setHeader('Content-Type', 'video/mp4');
  }

  // Allow cross-origin access to uploaded files
  res.setHeader('Access-Control-Allow-Origin', '*');
  next();
}, express.static(uploadsDir));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/trainings', trainingsRoutes);
app.use('/api/tenders', tendersRoutes);
app.use('/api/trainers', trainersRoutes);
app.use('/api/appels-offres', tendersRoutes); // Alias for tenders
app.use('/api/trainers-profile', trainersProfileRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/companies', companiesRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/collaboration', collaborationRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/missions', missionsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/students', studentsRoutes);
app.use('/api/certificates', certificatesRoutes);
app.use('/api/opportunities', opportunitiesRoutes);
app.use('/api/formation-orders', formationOrdersRoutes);
app.use('/api/organismes', organismesRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'AL-IDHAFA API is running' });
});

// Error handling
app.use((err, req, res, next) => {
  console.error('GLOBAL ERROR:', err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    details: err.message,
    stack: err.stack
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const server = http.createServer(app);
initSocket(server);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 SERVER RESTARTED AND LISTENING ON 0.0.0.0:${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 API URL: http://localhost:${PORT}`);

  // Start scheduled email reminders
  startEmailScheduler();
});

export default app;
