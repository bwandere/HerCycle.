// routes/auth.js
const nodemailer = require('nodemailer');
const crypto = require('crypto');   // for generating token
const express = require("express");
const bcrypt = require("bcrypt");
const router = express.Router();
const db = require("../db.js"); // mysql2 promise connection

// ──────────────────────────────
// SIGNUP
// ──────────────────────────────
router.post("/signup", async (req, res) => {

  const { fullName, email, username, password, confirmPassword } = req.body || {};

  // Validate input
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

  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 6 characters long"
    });
  }

  try {

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      "INSERT INTO users (fullName, email, username, password, role) VALUES (?, ?, ?, ?, ?)",
      [fullName.trim(), email.trim(), username.trim(), hashedPassword, "user"]
    );

    res.status(201).json({
      success: true,
      message: "Account created successfully! Please log in.",
      redirect: "/auth"
    });

  } catch (err) {

    console.error("Signup error:", err);

    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Username or email already exists"
      });
    }

    res.status(500).json({
      success: false,
      message: "Error creating account. Try again later."
    });

  }
});


// ──────────────────────────────
// LOGIN
// ──────────────────────────────
// ──────────────────────────────
// LOGIN (Updated)
// ──────────────────────────────
// ──────────────────────────────
// LOGIN - Final Fixed Version
// ──────────────────────────────
router.post("/login", async (req, res) => {

  console.log("Login request body:", req.body);

  const { identifier, password } = req.body || {};

  if (!identifier || !password) {
    return res.status(400).json({
      success: false,
      message: "Username/email and password are required"
    });
  }

  try {
    const cleanIdentifier = identifier.trim();

    const [rows] = await db.query(
      "SELECT id, fullName, username, email, role, password FROM users WHERE email = ? OR username = ? LIMIT 1",
      [cleanIdentifier, cleanIdentifier]
    );

    if (!rows || rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid username/email or password"
      });
    }

    const user = rows[0];

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (passwordMatch) {

      // === CRITICAL: Save user to session on every successful login ===
      req.session.user = {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        role: user.role
      };

      console.log("✅ Session successfully created for user:", user.username, "(ID:", user.id, ")");

      // Remove password before sending to frontend
      delete user.password;

      res.json({
        success: true,
        message: user.role === "admin" ? "Welcome Admin 👑" : "Welcome back! 👤",
        user,
        redirect: user.role === "admin" ? "/admin.html" : "/dash.html"
      });

    } else {
      console.log("Password mismatch for:", cleanIdentifier);
      return res.status(401).json({
        success: false,
        message: "Invalid username/email or password"
      });
    }

  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({
      success: false,
      message: "Login failed. Please try again."
    });
  }
});
// Logout
// Logout Route - Fixed
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error("Logout error:", err);
    }
    // Redirect directly to the login page (index.html)
    res.redirect('/');        // ← Changed to '/' because your root serves the login
  });
});
// Forgot Password Route with Real Email
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ success: false, error: "Email is required" });
  }

  try {
    // Check if user exists
    const [users] = await db.query(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      return res.json({ 
        success: true, 
        message: "If an account with that email exists, a reset link has been sent." 
      });
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    const resetToken = require('crypto').randomBytes(32).toString('hex');
    const resetLink = `http://localhost:3000/reset-pass?token=${resetToken}`;

    await transporter.sendMail({
      from: `"HerCycle Support" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "HerCycle Password Reset",
      html: `
        <h2>Reset Your Password</h2>
        <p>Click the link below to reset your password:</p>
        <a href="${resetLink}" style="background:#d81e5b;color:white;padding:12px 20px;border-radius:8px;text-decoration:none;">
          Reset Password
        </a>
        <p>This link will expire in 1 hour.</p>
      `
    });

    console.log(`Reset email sent to: ${email}`);
    res.json({ success: true, message: "A password reset link has been sent to your email." });

  } catch (err) {
    console.error("Forgot Password Error:", err.message);
    res.status(500).json({ 
      success: false, 
      error: "Failed to send reset email. Please check server logs." 
    });
  }
});
// Save New Cycle Entry from Calendar Tracker Form
// Save New Cycle Entry - Improved
router.post('/cycle', async (req, res) => {
  const { period_start_date, cycle_length, period_duration } = req.body;

  // Get user_id from session
  const user_id = req.session?.user?.id;

  // Since user must be logged in to reach this page, we can make the message softer
  if (!user_id) {
    return res.status(401).json({
      success: false,
      error: "Session expired. Please log in again."
    });
  }

  if (!period_start_date) {
    return res.status(400).json({
      success: false,
      error: "Period start date is required"
    });
  }

  try {
    // Calculate derived fields
    const periodEndDate = period_duration 
      ? new Date(new Date(period_start_date).getTime() + (period_duration - 1) * 86400000) 
      : null;

    const nextPeriodDate = cycle_length 
      ? new Date(new Date(period_start_date).getTime() + cycle_length * 86400000) 
      : null;

    const ovulationDate = cycle_length 
      ? new Date(new Date(period_start_date).getTime() + (cycle_length - 14) * 86400000) 
      : null;

    const [result] = await db.query(
      `INSERT INTO cycle_tracker 
       (user_id, period_start_date, cycle_length, period_duration, 
        period_end_date, next_period_date, ovulation_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        user_id,
        period_start_date,
        cycle_length || 28,
        period_duration || 5,
        periodEndDate,
        nextPeriodDate,
        ovulationDate
      ]
    );

    res.json({
      success: true,
      message: "Cycle tracked successfully!",
      cycle_id: result.insertId
    });

  } catch (err) {
    console.error("Error saving cycle entry:", err);
    res.status(500).json({
      success: false,
      error: "Failed to save cycle. Please try again."
    });
  }
});
module.exports = router;