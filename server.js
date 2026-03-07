require("dotenv").config();
const express = require("express");
const path = require("path");
const axios = require("axios");
const authRoutes = require("./routes/auth");

const app = express();

// ──────────────────────────────
// Body parsing
// ──────────────────────────────
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ──────────────────────────────
// Serve static files
// ──────────────────────────────
app.use(express.static(path.join(__dirname, "public")));

// ──────────────────────────────
// Serve login/signup page
// ──────────────────────────────
app.get("/auth", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "auth.html"));
});

// ──────────────────────────────
// Auth API routes
// ──────────────────────────────
app.use("/auth", authRoutes);

// ──────────────────────────────
// Serve other HTML files
// ──────────────────────────────
app.get(/\.html$/, (req, res) => {
  res.sendFile(path.join(__dirname, "public", req.path));
});

// ──────────────────────────────
// Daraja / M-Pesa Config
// ──────────────────────────────
const consumerKey = process.env.CONSUMER_KEY;
const consumerSecret = process.env.CONSUMER_SECRET;
const shortCode = process.env.SHORTCODE;
const passkey = process.env.PASSKEY;
const environment = process.env.ENVIRONMENT || "sandbox";

// ──────────────────────────────
// Generate Access Token
// ──────────────────────────────
async function getAccessToken() {
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");

  const url =
    environment === "sandbox"
      ? "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials"
      : "https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials";

  const response = await axios.get(url, {
    headers: { Authorization: `Basic ${auth}` },
  });

  return response.data.access_token;
}

// ──────────────────────────────
// Donation STK Push Endpoint
// ──────────────────────────────
app.post("/donate", async (req, res) => {
  try {
    const { phone, amount } = req.body;

    if (!phone || !amount) {
      return res.status(400).json({ error: "Phone number and amount are required" });
    }

    const token = await getAccessToken();

    // Generate timestamp and password
    const timestamp = new Date()
      .toISOString()
      .replace(/[-:.TZ]/g, "")
      .slice(0, 14);
    const password = Buffer.from(shortCode + passkey + timestamp).toString("base64");

    // STK Push data
    const stkData = {
      BusinessShortCode: shortCode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: amount,
      PartyA: phone,
      PartyB: shortCode,
      PhoneNumber: phone,
      CallBackURL: `${process.env.BASE_URL}/callback`,
      AccountReference: "HerCycle",
      TransactionDesc: "HerCycle Donation",
    };

    const response = await axios.post(
      environment === "sandbox"
        ? "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest"
        : "https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      stkData,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    res.json({ success: true, message: "STK Push initiated. Check your phone.", data: response.data });
  } catch (error) {
    console.error("STK ERROR:", error.response?.data || error.message);
    res.status(500).json({ success: false, error: "STK Push failed" });
  }
});

// ──────────────────────────────
// M-Pesa Callback Endpoint
// ──────────────────────────────
app.post("/callback", (req, res) => {
  console.log("MPESA CALLBACK RECEIVED:", JSON.stringify(req.body, null, 2));

  res.json({
    ResultCode: 0,
    ResultDesc: "Accepted",
  });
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
  console.log(`🚀 HerCycle server running at http://localhost:${PORT}`);
});