// routes/auth.js
const express = require('express');
const bcrypt = require('bcrypt');
const router = express.Router();
const db = require('../db.js');

router.post('/signup', async (req, res) => {
  const { fullName, email, username, password, confirmPassword } = req.body;

  if (!fullName || !email || !username || !password || !confirmPassword) {
    return res.status(400).json({ 
      success: false, 
      message: "All fields are required" 
    });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({ 
      success: false, 
      message: "Passwords do not match" 
    });
  }

  // Optional: add more validation
  if (password.length < 6) {
    return res.status(400).json({ 
      success: false, 
      message: "Password must be at least 6 characters long" 
    });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      'INSERT INTO users (fullName, email, username, password, role) VALUES (?, ?, ?, ?, ?)',
      [fullName, email, username, hashedPassword, 'user']
    );

    res.status(201).json({ 
      success: true,
      message: "Account created successfully! Please log in.",
      userId: result.insertId,
      redirect: "/auth"   // frontend will redirect to login form
    });
  } catch (err) {
    console.error('Signup error:', err);

    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ 
        success: false, 
        message: "Username or email is already taken" 
      });
    }

    res.status(500).json({ 
      success: false, 
      message: "Error creating account. Please try again later." 
    });
  }
});

router.post('/login', async (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password) {
    return res.status(400).json({ 
      success: false, 
      message: "Username/email and password are required" 
    });
  }

  try {
    const [rows] = await db.query(
      'SELECT id, fullName, username, email, role, password FROM users WHERE email = ? OR username = ?',
      [identifier, identifier]
    );

    if (rows.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: "Invalid username/email or password" 
      });
    }

    const user = rows[0];
    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      return res.status(401).json({ 
        success: false, 
        message: "Invalid username/email or password" 
      });
    }

    // Remove password from response (security)
    delete user.password;

    const message = user.role === 'admin' 
      ? "Welcome Admin 👑" 
      : "Welcome back! 👤";

    res.json({ 
      success: true,
      message,
      user,                    // contains id, fullName, username, email, role
      redirect: "/index.html"            // home page or dashboard
    });

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ 
      success: false, 
      message: "Login failed. Please try again." 
    });
  }
});

module.exports = router;