// routes/auth.js
const express = require('express');
const bcrypt = require('bcrypt');           // ← add this
const router = express.Router();
const db = require('../db.js');    // adjust path if needed (no leading /)

router.post('/signup', async (req, res) => {
  const { fullName, email, username, password, confirmPassword } = req.body;

  if (!fullName || !email || !username || !password || !confirmPassword) {
    return res.status(400).json({ success: false, message: "All fields are required" });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({ success: false, message: "Passwords do not match" });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      'INSERT INTO users (fullName, email, username, password, role) VALUES (?, ?, ?, ?, ?)',
      [fullName, email, username, hashedPassword, 'user']
    );

    res.status(201).json({ 
      success: true, 
      message: "Account created successfully ✅",
      userId: result.insertId 
    });
  } catch (err) {
    console.error('Signup error:', err);

    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: "Username or email already exists" });
    }

    res.status(500).json({ success: false, message: "Error creating account" });
  }
});

router.post('/login', async (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password) {
    return res.status(400).json({ success: false, message: "All fields are required" });
  }

  try {
    const [rows] = await db.query(
      'SELECT * FROM users WHERE email = ? OR username = ?',
      [identifier, identifier]
    );

    if (rows.length === 0) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const user = rows[0];
    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    // For now — just welcome message
    // Later: add session / JWT here
    const message = user.role === 'admin' 
      ? "Welcome Admin 👑" 
      : "Welcome User 👤";

    res.json({ 
      success: true, 
      message,
      user: { id: user.id, username: user.username, role: user.role }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, message: "Database error" });
  }
});

module.exports = router;