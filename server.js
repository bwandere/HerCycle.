require("dotenv").config();
const express = require("express");
const path = require("path");
const axios = require("axios");
const Groq = require("groq-sdk");
const authRoutes = require("./routes/auth");

const app = express();
const session = require("express-session");

app.set("trust proxy", 1);

if (!process.env.SESSION_SECRET) {
  console.error(
    "❌ SESSION_SECRET is not set in .env -- refusing to start with an insecure default.",
  );
  process.exit(1);
}

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false,
      maxAge: 1000 * 60 * 60 * 24, // 24 hours
    },
  }),
);
const db = require("./db");

// ──────────────────────────────
// Admin access guard
// Blocks anyone who isn't logged in as an admin from reaching
// the admin page or any /api/admin/* route.
// ──────────────────────────────
function requireAdmin(req, res, next) {
  if (!req.session?.user) {
    // Not logged in at all
    if (req.path.startsWith("/api/")) {
      return res
        .status(401)
        .json({ success: false, error: "Not authenticated" });
    }
    return res.redirect("/auth");
  }
  if (req.session.user.role !== "admin") {
    // Logged in, but not an admin
    if (req.path.startsWith("/api/")) {
      return res
        .status(403)
        .json({ success: false, error: "Admin access required" });
    }
    return res.redirect("/dash.html");
  }
  next();
}

// ──────────────────────────────
// Body parsing
// ──────────────────────────────
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ──────────────────────────────
// Guard admin.html BEFORE static serving can hand it out directly.
// ──────────────────────────────
app.get(["/admin", "/admin.html"], requireAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

// ──────────────────────────────
// Serve static files
// ──────────────────────────────
app.use(
  express.static(path.join(__dirname, "public"), {
    setHeaders: (res, path) => {
      if (path.endsWith(".html")) {
        res.setHeader("Content-Type", "text/html");
      }
    },
  }),
);

// ──────────────────────────────
// Serve login/signup page
// ──────────────────────────────
app.get("/auth", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});
// Serve admin page
app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "admin.html"));
});

// ──────────────────────────────
// Auth API routes
// ──────────────────────────────
app.use("/auth", authRoutes);
// Reset Password Page - Fixed
app.get("/reset-password", (req, res) => {
  const token = req.query.token;
  const email = req.query.email;

  if (!token || !email) {
    console.warn("Reset password accessed without token or email");
    return res.redirect("/reset-password.html");
  }

  // Explicitly set correct headers
  res.set({
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-cache, no-store, must-revalidate",
  });

  res.sendFile(path.join(__dirname, "public", "reset-password.html"), (err) => {
    if (err) {
      console.error("Error sending reset-password.html:", err);
      res.status(500).send("Error loading page");
    }
  });
});

// ──────────────────────────────
// Serve other HTML files
// ──────────────────────────────
app.get(/\.html$/, (req, res) => {
  res.sendFile(path.join(__dirname, "public", req.path));
});
// --- ADMIN API ROUTES ---

// 1. Get Overall Stats
app.get("/api/admin/stats", async (req, res) => {
  try {
    const [uCount] = await db.query("SELECT COUNT(*) as count FROM users");
    const [oSum] = await db.query(
      "SELECT SUM(amount) as total FROM one_time_donations WHERE status='completed'",
    );
    const [sCount] = await db.query(
      "SELECT COUNT(*) as count FROM monthly_subscriptions WHERE status='active'",
    );

    res.json({
      success: true,
      data: {
        totalUsers: uCount[0].count,
        totalDonations: oSum[0].total || 0,
        activeSubscriptions: sCount[0].count,
      },
    });
  } catch (err) {
    console.error("Stats Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. Get Users
app.get("/api/admin/users", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, fullName, username, email, role, created_at FROM users ORDER BY created_at DESC",
    );
    res.json({ success: true, users: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. Get One-Time Donations
app.get("/api/admin/recent-donations", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT amount, phone, status, transaction_ref, created_at FROM one_time_donations ORDER BY created_at DESC LIMIT 20",
    );
    res.json({ success: true, donations: rows });
  } catch (err) {
    console.error("Donations Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. Get Monthly Subscriptions (Crucial: This was the 404 error)
app.get("/api/admin/subscriptions", async (req, res) => {
  try {
    // Joining with users table to get the username
    const query = `
      SELECT s.*, u.username 
      FROM monthly_subscriptions s 
      LEFT JOIN users u ON s.user_id = u.id 
      ORDER BY s.created_at DESC
    `;
    const [rows] = await db.query(query);
    res.json({ success: true, subscriptions: rows });
  } catch (err) {
    console.error("Subscriptions Error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────
// Transaction status check (frontend polls this after STK Push)
// ──────────────────────────────
app.get("/api/transaction-status/:checkoutRequestId", async (req, res) => {
  const { checkoutRequestId } = req.params;

  try {
    const [donationRows] = await db.query(
      "SELECT status FROM one_time_donations WHERE checkout_request_id = ?",
      [checkoutRequestId],
    );
    if (donationRows.length > 0) {
      return res.json({
        success: true,
        type: "donation",
        status: donationRows[0].status,
      });
    }

    const [subRows] = await db.query(
      "SELECT status FROM monthly_subscriptions WHERE checkout_request_id = ?",
      [checkoutRequestId],
    );
    if (subRows.length > 0) {
      return res.json({
        success: true,
        type: "subscription",
        status: subRows[0].status,
      });
    }

    res.status(404).json({ success: false, error: "Transaction not found" });
  } catch (err) {
    console.error("Transaction status check error:", err);
    res
      .status(500)
      .json({ success: false, error: "Could not check transaction status" });
  }
});

// ──────────────────────────────
// Daraja / M-Pesa Config
// ──────────────────────────────
const consumerKey = process.env.CONSUMER_KEY;
const consumerSecret = process.env.CONSUMER_SECRET;
const shortCode = process.env.SHORTCODE;
const passkey = process.env.PASSKEY;
const environment = process.env.ENVIRONMENT || "sandbox";

// Reusable axios instance with fixes for timeout/reset issues
const axiosInstance = axios.create({
  timeout: 90000, // 90 seconds – Daraja can be slow
  proxy: false, // Bypass any local/system proxy
  family: 4, // Force IPv4 (sometimes IPv6 causes resets)
  headers: {
    "User-Agent": "HerCycle STK Client/1.0",
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

// ──────────────────────────────
// Generate Access Token
// ──────────────────────────────
async function getAccessToken() {
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString(
    "base64",
  );

  const url =
    environment === "sandbox"
      ? "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials"
      : "https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials";

  console.log(`Fetching token from: ${url}`);
  console.log(`Using auth (first 10 chars): ${auth.substring(0, 10)}...`);

  try {
    const response = await axiosInstance.get(url, {
      headers: { Authorization: `Basic ${auth}` },
    });

    const token = response.data.access_token;
    console.log(
      `Token received (first 10 chars): ${token.substring(0, 10)}...`,
    );

    return token;
  } catch (err) {
    console.error("Token fetch failed:", err.message);
    if (err.response) {
      console.error("Token response status:", err.response.status);
      console.error("Token response data:", err.response.data);
    }
    throw err;
  }
}

// ──────────────────────────────
// One-time Donation STK Push Endpoint (your original code)
// ──────────────────────────────
app.post("/donate", async (req, res) => {
  try {
    let { phone, amount } = req.body;

    if (!phone || !amount) {
      return res
        .status(400)
        .json({ error: "Phone number and amount are required" });
    }

    // Normalize phone number
    phone = phone.replace(/\D/g, "");
    if (phone.startsWith("0")) {
      phone = "254" + phone.slice(1);
    }
    if (!phone.startsWith("254") || phone.length !== 12) {
      return res
        .status(400)
        .json({ error: "Invalid phone number format. Use 2547XXXXXXXX" });
    }
    console.log(`Donation request: phone=${phone}, amount=${amount}`);

    const token = await getAccessToken();

    const timestamp = new Date()
      .toISOString()
      .replace(/[-:.TZ]/g, "")
      .slice(0, 14);

    const password = Buffer.from(shortCode + passkey + timestamp).toString(
      "base64",
    );

    const callbackUrl = `${process.env.BASE_URL}/callback`;
    if (!process.env.BASE_URL || !process.env.BASE_URL.startsWith("https://")) {
      console.warn(
        "WARNING: CallBackURL is not valid HTTPS – Safaricom will reject it",
      );
    }

    const stkData = {
      BusinessShortCode: shortCode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: amount,
      PartyA: phone,
      PartyB: shortCode,
      PhoneNumber: phone,
      CallBackURL: callbackUrl,
      AccountReference: "HerCycle",
      TransactionDesc: "HerCycle Donation",
    };

    console.log(
      "Sending one-time STK Push to:",
      environment === "sandbox" ? "sandbox" : "production",
    );

    const response = await axiosInstance.post(
      environment === "sandbox"
        ? "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest"
        : "https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      stkData,
      { headers: { Authorization: `Bearer ${token}` } },
    );

    console.log("One-time STK Push success:", response.data);

    const checkoutRequestId = response.data.CheckoutRequestID;

    // Record the transaction as pending right away
    if (checkoutRequestId) {
      const userId = req.session?.user?.id || null;
      await db.query(
        `INSERT INTO one_time_donations
         (user_id, amount, phone, checkout_request_id, status, created_at)
         VALUES (?, ?, ?, ?, 'pending', NOW())`,
        [userId, amount, phone, checkoutRequestId],
      );
    }

    res.json({
      success: true,
      message: "STK Push initiated. Check your phone for prompt.",
      data: response.data,
    });
  } catch (error) {
    console.error("DONATE FULL ERROR:", error);
    if (error.response) {
      console.error("Response status:", error.response.status);
      console.error("Response data:", error.response.data);
    } else if (error.request) {
      console.error("No response received – network issue:", error.message);
    } else {
      console.error("Axios setup error:", error.message);
    }

    res.status(500).json({
      success: false,
      error: "STK Push failed",
      details: error.message,
    });
  }
});

// ──────────────────────────────
// Monthly Subscription STK Push Endpoint (new)
// ──────────────────────────────
app.post("/subscribe", async (req, res) => {
  try {
    let { phone, amount, tier } = req.body;

    if (!phone || !amount || !tier) {
      return res.status(400).json({
        success: false,
        error: "Phone number, amount, and subscription tier are required",
      });
    }

    // Validate tier
    const validTiers = ["gold", "silver", "bronze"];
    tier = tier.toLowerCase();
    if (!validTiers.includes(tier)) {
      return res.status(400).json({
        success: false,
        error: "Invalid tier. Must be gold, silver, or bronze",
      });
    }

    // Enforce minimum amount per tier (safety check)
    const minAmounts = { gold: 5000, silver: 2000, bronze: 1000 };
    if (parseFloat(amount) < minAmounts[tier]) {
      return res.status(400).json({
        success: false,
        error: `Minimum amount for ${tier} tier is KSh ${minAmounts[tier]}`,
      });
    }

    // Normalize phone number
    phone = phone.replace(/\D/g, "");
    if (phone.startsWith("0")) {
      phone = "254" + phone.slice(1);
    }
    if (!phone.startsWith("254") || phone.length !== 12) {
      return res
        .status(400)
        .json({ error: "Invalid phone number format. Use 2547XXXXXXXX" });
    }

    console.log(
      `Subscription request: tier=${tier}, phone=${phone}, amount=${amount}`,
    );

    const token = await getAccessToken();

    const timestamp = new Date()
      .toISOString()
      .replace(/[-:.TZ]/g, "")
      .slice(0, 14);

    const password = Buffer.from(shortCode + passkey + timestamp).toString(
      "base64",
    );

    const callbackUrl = `${process.env.BASE_URL}/callback`;
    if (!process.env.BASE_URL || !process.env.BASE_URL.startsWith("https://")) {
      console.warn("WARNING: Subscription CallBackURL is not valid HTTPS");
    }

    const stkData = {
      BusinessShortCode: shortCode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: amount,
      PartyA: phone,
      PartyB: shortCode,
      PhoneNumber: phone,
      CallBackURL: callbackUrl,
      AccountReference: `HerCycle-${tier.toUpperCase()}-Monthly`,
      TransactionDesc: `Monthly ${tier.toUpperCase()} Subscription – HerCycle`,
    };

    console.log(
      "Sending subscription STK Push to:",
      environment === "sandbox" ? "sandbox" : "production",
    );
    console.log("Callback URL:", callbackUrl);

    const response = await axiosInstance.post(
      environment === "sandbox"
        ? "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest"
        : "https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      stkData,
      { headers: { Authorization: `Bearer ${token}` } },
    );

    console.log("Subscription STK Push success:", response.data);

    const subCheckoutRequestId = response.data.CheckoutRequestID;

    if (subCheckoutRequestId) {
      const userId = req.session?.user?.id || null;
      await db.query(
        `INSERT INTO monthly_subscriptions
         (user_id, tier, amount, phone, checkout_request_id, status, created_at)
         VALUES (?, ?, ?, ?, ?, 'pending', NOW())`,
        [userId, tier, amount, phone, subCheckoutRequestId],
      );
    }

    res.json({
      success: true,
      message: `Monthly ${tier.toUpperCase()} subscription initiated. Check your phone for prompt.`,
      data: response.data,
      tier,
      amount,
    });
  } catch (error) {
    console.error("SUBSCRIPTION FULL ERROR:", error);
    if (error.response) {
      console.error("Response status:", error.response.status);
      console.error("Response data:", error.response.data);
    } else if (error.request) {
      console.error("No response received – network issue:", error.message);
    } else {
      console.error("Axios setup error:", error.message);
    }

    res.status(500).json({
      success: false,
      error: "Subscription STK Push failed",
      details: error.message,
    });
  }
});

// ====================== MPESA CALLBACK - UPDATES DATABASE ======================
app.post("/callback", async (req, res) => {
  console.log(
    "✅ FULL MPESA CALLBACK RECEIVED:",
    JSON.stringify(req.body, null, 2),
  );

  try {
    const callback = req.body;
    const stkCallback = callback.Body?.stkCallback;
    const checkoutRequestId = stkCallback?.CheckoutRequestID;

    // Check if transaction was successful
    if (!checkoutRequestId) {
      console.error(
        "❌ Callback missing CheckoutRequestID -- cannot match to a transaction",
      );
      return res.json({ ResultCode: 0, ResultDesc: "Accepted" });
    }

    if (stkCallback.ResultCode === 0 || stkCallback.ResultCode === "0") {
      // Payment succeeded
      const items = stkCallback.CallbackMetadata?.Item || [];
      const metadata = {};
      items.forEach((item) => {
        metadata[item.Name] = item.Value;
      });
      const { TransactionId } = metadata;

      const [donationUpdate] = await db.query(
        `UPDATE one_time_donations
         SET status = 'completed', transaction_ref = ?
         WHERE checkout_request_id = ?
         RETURNING id`,
        [TransactionId, checkoutRequestId],
      );

      if (donationUpdate.length > 0) {
        console.log(`✅ Donation completed, ref ${TransactionId}`);
      } else {
        const [subUpdate] = await db.query(
          `UPDATE monthly_subscriptions
           SET status = 'active', transaction_ref = ?
           WHERE checkout_request_id = ?
           RETURNING id`,
          [TransactionId, checkoutRequestId],
        );
        if (subUpdate.length > 0) {
          console.log(`✅ Subscription activated, ref ${TransactionId}`);
        } else {
          console.warn(
            `⚠️  Callback succeeded but no matching pending row for ${checkoutRequestId}`,
          );
        }
      }
    } else {
      // Payment failed or was cancelled by the user
      console.log(
        `❌ Transaction failed or cancelled: ${stkCallback.ResultDesc}`,
      );

      const [donationUpdate] = await db.query(
        `UPDATE one_time_donations SET status = 'failed' WHERE checkout_request_id = ? RETURNING id`,
        [checkoutRequestId],
      );
      if (donationUpdate.length === 0) {
        await db.query(
          `UPDATE monthly_subscriptions SET status = 'failed' WHERE checkout_request_id = ? RETURNING id`,
          [checkoutRequestId],
        );
      }
    }
  } catch (error) {
    console.error("❌ Error processing M-Pesa callback:", error);
  }

  // Always acknowledge to Safaricom
  res.json({
    ResultCode: 0,
    ResultDesc: "Accepted",
  });
});
// ──────────────────────────────
// AI Chat Endpoint using Groq (Free & Fast)
// ──────────────────────────────
app.post("/api/ai-chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== "string" || message.trim().length < 3) {
      return res.status(400).json({
        success: false,
        error: "Please type a proper question",
      });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      console.error("GROQ_API_KEY is missing from .env");
      return res.status(500).json({
        success: false,
        error: "AI is not configured yet. Please add GROQ_API_KEY to the server .env.",
      });
    }

    console.log("Groq AI Request:", message.substring(0, 80) + "...");

    const groq = new Groq({ apiKey });

    // Prefer GROQ_MODEL from .env; otherwise try models that are commonly available on Groq.
    const preferred = (process.env.GROQ_MODEL || "").trim();
    const modelCandidates = [
      preferred,
      "openai/gpt-oss-20b",
      "openai/gpt-oss-120b",
    ].filter(Boolean).filter((m, i, arr) => arr.indexOf(m) === i);

    const messages = [
      {
        role: "system",
        content: `You are a warm, friendly, and empowering AI assistant for HerCycle — a Kenyan platform that supports menstrual health and dignity for girls and women. 
                    Speak in simple, positive, encouraging language. Use emojis sparingly 🌸. Be helpful and respectful.`,
      },
      { role: "user", content: message.trim() },
    ];

    let completion;
    let usedModel = modelCandidates[0];
    let lastError;
    for (const model of modelCandidates) {
      try {
        usedModel = model;
        completion = await groq.chat.completions.create({
          model,
          messages,
          temperature: 0.7,
          max_tokens: 500,
        });
        lastError = null;
        break;
      } catch (err) {
        lastError = err;
        // If the selected model is unavailable for this key, try the next fallback.
        if (!(err && err.status === 404 && err.code === "model_not_found")) {
          throw err;
        }
        console.warn(`Groq model unavailable (${model}), trying fallback...`);
      }
    }
    if (!completion) throw lastError;

    const reply =
      completion.choices?.[0]?.message?.content?.trim() ||
      "Sorry, I couldn't generate a response.";

    console.log(`Groq AI Response sent successfully (model: ${usedModel})`);

    console.log("Groq AI Response sent successfully");

    res.json({
      success: true,
      reply: reply,
    });
  } catch (error) {
    console.error("=== GROQ ERROR ===");
    console.error("Status:", error.status);
    console.error("Message:", error.message);

    if (error.status === 401) {
      return res.status(500).json({
        success: false,
        error: "AI API key is invalid. Please update GROQ_API_KEY in .env with a valid key from console.groq.com.",
      });
    }

    if (error.status === 404 && error.code === "model_not_found") {
      return res.status(500).json({
        success: false,
        error: `AI model "${process.env.GROQ_MODEL || "openai/gpt-oss-120b"}" is not available for this API key. Set GROQ_MODEL in .env to a model your Groq account can access.`,
      });
    }

    res.status(500).json({
      success: false,
      error: "AI is taking a short break 🌿 Please try again in a moment.",
    });
  }
});

// ──────────────────────────────
// 404 fallback
// ──────────────────────────────
app.use((req, res) => {
  res.status(404).send("Page not found");
});

// ──────────────────────────────
// Start server
// ──────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`😎 HerCycle server running at http://localhost:${PORT}`);
});
