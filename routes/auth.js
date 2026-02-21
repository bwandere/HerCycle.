const express = require('express');
const path = require('path');
const router = express.Router();

// Use absolute path to avoid module-not-found
const db = require(path.join(__dirname, '/db.js'));

// SIGNUP
router.post('/signup', (req, res) => {
  const { fullName, email, username, password, confirmPassword } = req.body;

  if (!fullName || !email || !username || !password || !confirmPassword) {
    return res.send("All fields are required");
  }

  // Check password match
  if (password !== confirmPassword) {
    return res.send("Passwords do not match");
  }

  const sql = `
    INSERT INTO users (fullName, email, username, password, role)
    VALUES (?, ?, ?, ?, 'user')
  `;

  db.query(sql, [fullName, email, username, password], (err, result) => {
    if (err) {
      console.error(err);
      return res.send("Error creating account (maybe username/email exists)");
    }
    res.send("Account created successfully ✅");
  });
});

// LOGIN
router.post('/login', (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password) return res.send("All fields are required");

  const sql = `
    SELECT * FROM users
    WHERE (email = ? OR username = ?) AND password = ?
  `;

  db.query(sql, [identifier, identifier, password], (err, results) => {
    if (err) return res.send("Database error");

    if (results.length === 0) return res.send("Invalid credentials ❌");

    const user = results[0];
    if (user.role === 'admin') {
      return res.send("Welcome Admin 👑");
    } else {
      return res.send("Welcome User 👤");
    }
  });
});

module.exports = router;