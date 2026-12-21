const http = require('http');
const path = require('path');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const connectDB = require('./config/db');
const { initRedis, getRedisHealth, closeRedis } = require('./config/redis');
const seedData = require('./seed');
const User = require('./models/User');
const { initCronJobs } = require('./services/cronService');
const { setIO } = require('./services/realtimeService');
const { getStorageHealth } = require('./services/storageService');
const { getElasticsearchHealth } = require('./services/elasticsearchService');
const { createRateLimiter } = require('./middleware/rateLimitMiddleware');

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((o) => o.trim()).filter(Boolean)
  : [];

const corsOrigin = (origin, callback) => {
  if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
    return callback(null, true);
  }
  return callback(null, true);
};

const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
});

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next();
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'campusplus_super_secret_key_2026');
    const user = await User.findById(decoded.id).select('_id role canteenId clubId name');
    if (user) {
      socket.user = user;
    }
    return next();
  } catch {
    return next();
  }
});

io.on('connection', (socket) => {
  if (socket.user) {
    socket.join(`user:${socket.user._id.toString()}`);
    socket.join(`role:${socket.user.role}`);
    if (socket.user.canteenId) {
      socket.join(`canteen:${socket.user.canteenId.toString()}`);
    }
    if (socket.user.clubId) {
      socket.join(`club:${socket.user.clubId.toString()}`);
    }
  }
});

app.set('trust proxy', 1);
setIO(io);
app.set('io', io);

// Middlewares
app.use(cors({
  origin: corsOrigin,
  credentials: true,
}));

app.use(
  express.json({
    limit: '2mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true }));

// Prevent unauthenticated access to private files when running local storage fallback
app.use('/uploads/private', (_req, res) => {
  return res.status(403).json({
    success: false,
    message: 'Private files require a short-lived signed URL.',
  });
});
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const authLimiter = createRateLimiter({
  windowSeconds: 60,
  maxRequests: 30,
  keyPrefix: 'rl:auth',
  message: 'Too many authentication attempts. Please try again in a minute.',
});

const paymentLimiter = createRateLimiter({
  windowSeconds: 60,
  maxRequests: 30,
  keyPrefix: 'rl:payments',
  message: 'Too many payment requests. Please wait briefly.',
});

const apiLimiter = createRateLimiter({
  windowSeconds: 60,
  maxRequests: 240,
  keyPrefix: 'rl:api',
  skip: (req) => req.path.startsWith('/health') || req.path.startsWith('/storage/local-download'),
});

// API Routes
const canteenRoutes = require('./routes/canteenRoutes');
app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api', require('./routes/libraryRoutes'));
app.use('/api/canteens', canteenRoutes);
app.use('/api/canteen', canteenRoutes);
app.use('/api/menu', (req, res, next) => {
  req.url = '/menu' + (req.url === '/' ? '' : req.url);
  canteenRoutes(req, res, next);
});
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/payments/create-order', paymentLimiter);
app.use('/api/payments/verify', paymentLimiter);
app.use('/api/payments', require('./routes/paymentRoutes'));
app.use('/api/updates', require('./routes/updateRoutes'));
app.use('/api/alumni', require('./routes/alumniRoutes'));
app.use('/api/events', require('./routes/eventRoutes'));
app.use('/api/clubs', require('./routes/clubRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/venues', require('./routes/venueRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/search', require('./routes/searchRoutes'));
app.use('/api/calendar', require('./routes/calendarRoutes'));
app.use('/api/notes', require('./routes/noteRoutes'));
app.use('/api/storage', require('./routes/storageRoutes'));

// Health & Readiness checks (MongoDB, Redis, Storage/CloudFront, Elasticsearch)
const buildHealthPayload = async () => {
  const mongoStates = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  const mongoStatus = mongoStates[mongoose.connection.readyState] || 'unknown';
  const [redisHealth, storageHealth, esHealth] = await Promise.all([
    getRedisHealth(),
    getStorageHealth(),
    getElasticsearchHealth(),
  ]);

  const healthy = mongoStatus === 'connected';
  return {
    healthy,
    payload: {
      status: healthy ? 'online' : 'degraded',
      system: 'Campus+ Unified College Management Ecosystem',
      version: '3.0.0-ARCH',
      realtime: 'socket.io',
      timestamp: new Date().toISOString(),
      services: {
        mongodb: { status: mongoStatus, host: mongoose.connection.host || null },
        redis: redisHealth,
        storage: storageHealth,
        elasticsearch: esHealth,
      },
    },
  };
};

app.get('/api/health', async (_req, res) => {
  try {
    const { healthy, payload } = await buildHealthPayload();
    return res.status(healthy ? 200 : 503).json(payload);
  } catch (err) {
    return res.status(503).json({ status: 'degraded', message: err.message });
  }
});

app.get('/api/health/ready', async (_req, res) => {
  try {
    const { healthy, payload } = await buildHealthPayload();
    return res.status(healthy ? 200 : 503).json({ ready: healthy, ...payload });
  } catch (err) {
    return res.status(503).json({ ready: false, message: err.message });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  });
});

// Start Server
const startServer = async () => {
  await connectDB();
  await initRedis();

  // Auto-seed database if empty
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    console.log('🚀 Initializing fresh database with realistic campus seed data...');
    await seedData();
  }

  // Start cron automation
  initCronJobs();

  server.listen(PORT, () => {
    console.log(`
  ======================================================
  🎓 CAMPUS+ BACKEND API + SOCKET.IO RUNNING ON PORT: ${PORT}
  📡 URL: http://localhost:${PORT}
  🛡️ Tagline: "Your Campus. Connected. Smarter."
  ======================================================
    `);
  });
};

const gracefulShutdown = async () => {
  await closeRedis();
  await mongoose.connection.close().catch(() => {});
  process.exit(0);
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);

if (require.main === module) {
  startServer();
}

module.exports = { app, server, startServer };
