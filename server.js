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

// Reusable axios instance with fixes for timeout/reset issues
const axiosInstance = axios.create({
  timeout: 90000,                    // 90 seconds – Daraja can be slow
  proxy: false,                      // Bypass any local/system proxy
  family: 4,                         // Force IPv4 (sometimes IPv6 causes resets)
  headers: {
    'User-Agent': 'HerCycle STK Client/1.0',
    'Accept': 'application/json',
    'Content-Type': 'application/json'
  }
});

// ──────────────────────────────
// Generate Access Token
// ──────────────────────────────
async function getAccessToken() {
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");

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
    console.log(`Token received (first 10 chars): ${token.substring(0, 10)}...`);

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
// Donation STK Push Endpoint
// ──────────────────────────────
app.post("/donate", async (req, res) => {
  try {
    let { phone, amount } = req.body;

    if (!phone || !amount) {
      return res.status(400).json({ error: "Phone number and amount are required" });
    }

    // Normalize phone number (convert 07xx → 2547xx, remove non-digits)
    phone = phone.replace(/\D/g, "");
    if (phone.startsWith("0")) {
      phone = "254" + phone.slice(1);
    }
    if (!phone.startsWith("254") || phone.length !== 12) {
      return res.status(400).json({ error: "Invalid phone number format. Use 2547XXXXXXXX" });
    }

    console.log(`Donation request: phone=${phone}, amount=${amount}`);

    const token = await getAccessToken();

    // Generate timestamp and password
    const timestamp = new Date()
      .toISOString()
      .replace(/[-:.TZ]/g, "")
      .slice(0, 14);

    const password = Buffer.from(shortCode + passkey + timestamp).toString("base64");

    // Validate callback URL
    const callbackUrl = `${process.env.BASE_URL}/callback`;
    if (!process.env.BASE_URL || !process.env.BASE_URL.startsWith("https://")) {
      console.warn("WARNING: CallBackURL is not valid HTTPS – Safaricom will reject it");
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

    console.log("Sending STK Push to:", environment === "sandbox" ? "sandbox" : "production");
    console.log("Callback URL:", callbackUrl);

    const response = await axiosInstance.post(
      environment === "sandbox"
        ? "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest"
        : "https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      stkData,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    console.log("STK Push success:", response.data);

    res.json({ 
      success: true, 
      message: "STK Push initiated. Check your phone for prompt.", 
      data: response.data 
    });
  } catch (error) {
    console.error("STK FULL ERROR:", error);
    if (error.response) {
      console.error("Response status:", error.response.status);
      console.error("Response data:", error.response.data);
    } else if (error.request) {
      console.error("No response received – network issue:", error.message);
      console.error("Request details:", error.request);
    } else {
      console.error("Axios setup error:", error.message);
    }

    res.status(500).json({ 
      success: false, 
      error: "STK Push failed", 
      details: error.message 
    });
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