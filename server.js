// server.js
const express = require('express');
const path = require('path');
const authRoutes = require('./routes/auth');

const app = express();

// Body parsing
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Serve login/signup page
app.get('/auth', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'auth.html'));
});

// Auth API routes
app.use('/auth', authRoutes);

// Homepage
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 404 fallback
app.use((req, res) => {
  res.status(404).send("Page not found");
});

// Start server
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 HerCycle server running at http://localhost:${PORT}`);
});