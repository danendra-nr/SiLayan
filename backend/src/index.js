const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const config = require('./config');

// Ensure SQLite schema is initialized
require('./db');

const authRoutes = require('./routes/auth');
const letterTypeRoutes = require('./routes/letterTypes');
const requestRoutes = require('./routes/requests');
const adminRoutes = require('./routes/admin');
const verifyRoutes = require('./routes/verify');

const app = express();

app.use(
  cors({
    origin: [config.frontendUrl, 'http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'SiLayan Backend API',
    village: config.village.name,
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/letter-types', letterTypeRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/verify', verifyRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Terjadi kesalahan internal pada server.' });
});

app.listen(config.port, () => {
  console.log(`SiLayan Backend API berjalan di http://localhost:${config.port}`);
  console.log(`Village: ${config.village.name} | DB: ${config.dbPath}`);
});
