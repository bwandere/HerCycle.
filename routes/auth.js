// routes/auth.js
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

    // Find user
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

    console.log("User found:", user.username);

    // Compare password
    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      console.log("Password mismatch for:", cleanIdentifier);

      return res.status(401).json({
        success: false,
        message: "Invalid username/email or password"
      });
    }

    // Remove password before sending
    delete user.password;

    console.log("Login successful:", user.username);

    res.json({
  success: true,
  message: user.role === "admin" 
    ? "Welcome Admin 👑" 
    : "Welcome back! 👤",
  user,
  // Check the role to determine the destination
  redirect: user.role === "admin" 
    ? "/admin.html" 
    : "/index.html"
});

  } catch (err) {

    console.error("Login error:", err);

    res.status(500).json({
      success: false,
      message: "Login failed. Please try again."
    });

  }

});

module.exports = router;