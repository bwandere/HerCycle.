// server.js
const express = require('express');
const path = require('path');
const authRoutes = require('./routes/auth');

const app = express();

// ──────────────────────────────
// Body parsing for forms & JSON
// ──────────────────────────────
app.use(express.urlencoded({ extended: true })); // HTML form POST
app.use(express.json()); // JSON POST (fetch/AJAX)

// ──────────────────────────────
// Serve static files from 'public'
// ──────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ──────────────────────────────
// Serve login/signup page
// ──────────────────────────────
app.get('/auth', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'auth.html'));
});

// ──────────────────────────────
// API routes for auth
// ──────────────────────────────
app.use('/auth', authRoutes);

// ──────────────────────────────
// Serve homepage (index.html)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ──────────────────────────────
// Catch-all for other HTML pages in 'public'
// ──────────────────────────────
app.get('/*.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', req.path));
});

// ──────────────────────────────
// Fallback for non-HTML routes (optional)
// ──────────────────────────────
app.use((req, res) => {
  res.status(404).send('Page not found');
});

// ──────────────────────────────
// Start server
// ──────────────────────────────
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});