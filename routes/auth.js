// routes/auth.js
const nodemailer = require("nodemailer");
const crypto = require("crypto"); // for generating token
const express = require("express");
const bcrypt = require("bcrypt");
const router = express.Router();
const db = require("../db.js");

// ──────────────────────────────
// SIGNUP
// ──────────────────────────────
router.post("/signup", async (req, res) => {
  const { fullName, email, username, password, confirmPassword } =
    req.body || {};

  // Validate input
  if (!fullName || !email || !username || !password || !confirmPassword) {
    return res.status(400).json({
      success: false,
      message: "All fields are required",
    });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({
      success: false,
      message: "Passwords do not match",
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 6 characters long",
    });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    await db.query(
      "INSERT INTO users (fullName, email, username, password, role) VALUES (?, ?, ?, ?, ?)",
      [fullName.trim(), email.trim(), username.trim(), hashedPassword, "user"],
    );

    res.status(201).json({
      success: true,
      message: "Account created successfully! Please log in.",
      redirect: "/auth",
    });
  } catch (err) {
    console.error("Signup error:", err);

    if (err.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Username or email already exists",
      });
    }

    res.status(500).json({
      success: false,
      message: "Error creating account. Try again later.",
    });
  }
});

// ──────────────────────────────
// LOGIN
// ──────────────────────────────
router.post("/login", async (req, res) => {
  const { identifier, password } = req.body || {};

  if (!identifier || !password) {
    return res.status(400).json({
      success: false,
      message: "Username/email and password are required",
    });
  }

  try {
    const cleanIdentifier = identifier.trim();

    const [rows] = await db.query(
      "SELECT id, fullName, username, email, role, password FROM users WHERE email = ? OR username = ? LIMIT 1",
      [cleanIdentifier, cleanIdentifier],
    );

    if (!rows || rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid username/email or password",
      });
    }

    const user = rows[0];

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (passwordMatch) {
      //Save user to session on every successful login
      req.session.user = {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
        role: user.role,
      };

      console.log(
        "✅ Session successfully created for user:",
        user.username,
        "(ID:",
        user.id,
        ")",
      );

      // Remove password before sending to frontend
      delete user.password;

      res.json({
        success: true,
        message:
          user.role === "admin" ? "Welcome Admin 👑" : "Welcome back! 👤",
        user,
        redirect: user.role === "admin" ? "/admin.html" : "/dash.html",
      });
    } else {
      console.log("Password mismatch for:", cleanIdentifier);
      return res.status(401).json({
        success: false,
        message: "Invalid username/email or password",
      });
    }
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
});
// Logout Route
router.get("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error("Logout error:", err);
    }
    // Redirect directly to the login page (index.html)
    res.redirect("/");
  });
});
// Forgot Password Route with Real Email
router.post("/forgot-password", async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ success: false, error: "Email is required" });
  }

  try {
    // Check if user exists
    const [users] = await db.query("SELECT id FROM users WHERE email = ?", [
      email,
    ]);

    if (users.length === 0) {
      return res.json({
        success: true,
        message:
          "If an account with that email exists, a reset link has been sent.",
      });
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const resetToken = require("crypto").randomBytes(32).toString("hex");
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
      `,
    });

    console.log(`Reset email sent to: ${email}`);
    res.json({
      success: true,
      message: "A password reset link has been sent to your email.",
    });
  } catch (err) {
    console.error("Forgot Password Error:", err.message);
    res.status(500).json({
      success: false,
      error: "Failed to send reset email. Please check server logs.",
    });
  }
});
// Save New Cycle Entry from Calendar Tracker Form
router.post("/cycle", async (req, res) => {
  const { period_start_date, cycle_length, period_duration } = req.body;

  // Get user_id from session
  const user_id = req.session?.user?.id;

  if (!user_id) {
    return res.status(401).json({
      success: false,
      error: "Session expired. Please log in again.",
    });
  }

  if (!period_start_date) {
    return res.status(400).json({
      success: false,
      error: "Period start date is required",
    });
  }

  try {
    const cycleLen = parseInt(cycle_length, 10) || 28;
    const periodDur = parseInt(period_duration, 10) || 5;

    // Calculate derived fields (stored as YYYY-MM-DD for Postgres DATE columns)
    const toISODate = (d) => d.toISOString().slice(0, 10);
    const startDate = new Date(`${period_start_date}T00:00:00Z`);
    if (Number.isNaN(startDate.getTime())) {
      return res.status(400).json({ success: false, error: "Invalid period start date" });
    }

    const periodEndDate = toISODate(
      new Date(startDate.getTime() + (periodDur - 1) * 86400000),
    );
    const nextPeriodDate = toISODate(
      new Date(startDate.getTime() + cycleLen * 86400000),
    );
    const ovulationDate = toISODate(
      new Date(startDate.getTime() + (cycleLen - 14) * 86400000),
    );

    // Postgres-compatible upsert logic (schema has no unique constraint on user_id+period_start_date)
    const [existing] = await db.query(
      "SELECT id FROM cycle_tracker WHERE user_id = ? AND period_start_date = ? LIMIT 1",
      [user_id, period_start_date],
    );

    let cycleId = null;
    if (existing.length > 0) {
      cycleId = existing[0].id;
      await db.query(
        `UPDATE cycle_tracker
         SET cycle_length = ?, period_duration = ?, period_end_date = ?, next_period_date = ?, ovulation_date = ?, created_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [cycleLen, periodDur, periodEndDate, nextPeriodDate, ovulationDate, cycleId],
      );
    } else {
      const [inserted] = await db.query(
        `INSERT INTO cycle_tracker
           (user_id, period_start_date, cycle_length, period_duration,
            period_end_date, next_period_date, ovulation_date)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         RETURNING id`,
        [user_id, period_start_date, cycleLen, periodDur, periodEndDate, nextPeriodDate, ovulationDate],
      );
      cycleId = inserted[0]?.id ?? null;
    }

    res.json({
      success: true,
      message: "Cycle tracked successfully!",
      cycle_id: cycleId,
    });
  } catch (err) {
    console.error("Error saving cycle entry:", err);
    res.status(500).json({
      success: false,
      error: "Failed to save cycle. Please try again.",
    });
  }
});

// Get saved cycle entries for logged-in user
router.get("/cycle", async (req, res) => {
  const user_id = req.session?.user?.id;
  if (!user_id) {
    return res.status(401).json({ success: false, error: "Not authenticated" });
  }

  try {
    const [rows] = await db.query(
      `SELECT period_start_date, cycle_length, period_duration, period_end_date, next_period_date, ovulation_date, created_at
       FROM cycle_tracker
       WHERE user_id = ?
       ORDER BY period_start_date DESC
       LIMIT 24`,
      [user_id]
    );

    // Return DATE fields as YYYY-MM-DD strings to avoid timezone-shift bugs in the browser.
    const toDateStr = (v) => {
      if (!v) return null;
      if (v instanceof Date) {
        // Neon/pg may deserialize DATE as a JS Date at local midnight; use local components
        // to preserve the calendar date the user saved.
        const y = v.getFullYear();
        const m = String(v.getMonth() + 1).padStart(2, "0");
        const d = String(v.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
      }
      const s = String(v);
      // Handles "2026-11-26", "2026-11-26T00:00:00.000Z", etc.
      return s.length >= 10 ? s.slice(0, 10) : s;
    };

    const cycles = rows.map((r) => ({
      ...r,
      period_start_date: toDateStr(r.period_start_date),
      period_end_date: toDateStr(r.period_end_date),
      next_period_date: toDateStr(r.next_period_date),
      ovulation_date: toDateStr(r.ovulation_date),
    }));

    res.json({ success: true, cycles });
  } catch (err) {
    console.error("Error fetching cycle entries:", err);
    res.status(500).json({ success: false, error: "Failed to fetch cycle entries" });
  }
});
module.exports = router;
