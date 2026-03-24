require("dotenv").config();
const express = require("express");
const path = require("path");
const axios = require("axios");
const OpenAI = require("openai");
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
// Serve admin page
app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "views", "admin.html"));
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
// One-time Donation STK Push Endpoint (your original code)
// ──────────────────────────────
app.post("/donate", async (req, res) => {
  try {
    let { phone, amount } = req.body;

    if (!phone || !amount) {
      return res.status(400).json({ error: "Phone number and amount are required" });
    }

    // Normalize phone number
    phone = phone.replace(/\D/g, "");
    if (phone.startsWith("0")) {
      phone = "254" + phone.slice(1);
    }
    if (!phone.startsWith("254") || phone.length !== 12) {
      return res.status(400).json({ error: "Invalid phone number format. Use 2547XXXXXXXX" });
    }

    console.log(`Donation request: phone=${phone}, amount=${amount}`);

    const token = await getAccessToken();

    const timestamp = new Date()
      .toISOString()
      .replace(/[-:.TZ]/g, "")
      .slice(0, 14);

    const password = Buffer.from(shortCode + passkey + timestamp).toString("base64");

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

    console.log("Sending one-time STK Push to:", environment === "sandbox" ? "sandbox" : "production");

    const response = await axiosInstance.post(
      environment === "sandbox"
        ? "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest"
        : "https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      stkData,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    console.log("One-time STK Push success:", response.data);

    res.json({ 
      success: true, 
      message: "STK Push initiated. Check your phone for prompt.", 
      data: response.data 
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
      details: error.message 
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
        error: "Phone number, amount, and subscription tier are required" 
      });
    }

    // Validate tier
    const validTiers = ["gold", "silver", "bronze"];
    tier = tier.toLowerCase();
    if (!validTiers.includes(tier)) {
      return res.status(400).json({ 
        success: false, 
        error: "Invalid tier. Must be gold, silver, or bronze" 
      });
    }

    // Enforce minimum amount per tier (safety check)
    const minAmounts = { gold: 5000, silver: 2000, bronze: 1000 };
    if (parseFloat(amount) < minAmounts[tier]) {
      return res.status(400).json({ 
        success: false, 
        error: `Minimum amount for ${tier} tier is KSh ${minAmounts[tier]}` 
      });
    }

    // Normalize phone number
    phone = phone.replace(/\D/g, "");
    if (phone.startsWith("0")) {
      phone = "254" + phone.slice(1);
    }
    if (!phone.startsWith("254") || phone.length !== 12) {
      return res.status(400).json({ 
        success: false, 
        error: "Invalid phone number format. Use 2547XXXXXXXX" 
      });
    }

    console.log(`Subscription request: tier=${tier}, phone=${phone}, amount=${amount}`);

    const token = await getAccessToken();

    const timestamp = new Date()
      .toISOString()
      .replace(/[-:.TZ]/g, "")
      .slice(0, 14);

    const password = Buffer.from(shortCode + passkey + timestamp).toString("base64");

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

    console.log("Sending subscription STK Push to:", environment === "sandbox" ? "sandbox" : "production");
    console.log("Callback URL:", callbackUrl);

    const response = await axiosInstance.post(
      environment === "sandbox"
        ? "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest"
        : "https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      stkData,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    console.log("Subscription STK Push success:", response.data);

    res.json({ 
      success: true, 
      message: `Monthly ${tier.toUpperCase()} subscription initiated. Check your phone for prompt.`, 
      data: response.data,
      tier,
      amount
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
// Improved Mock AI Chat (No OpenAI needed)
// ──────────────────────────────
app.post("/api/ai-chat", async (req, res) => {
  try {
    const { message } = req.body;
    const lowerMsg = message.toLowerCase().trim();

    console.log("Mock AI received:", message);

    let reply = "Thank you for your question! 🌸 I'm here to help with HerCycle. What would you like to know?";

    // Smart keyword-based responses
    if (lowerMsg.includes("hello") || lowerMsg.includes("hi") || lowerMsg.includes("hey")) {
      reply = "Hello! 👋 Welcome to HerCycle. How can I support you today?";
    } 
    else if (lowerMsg.includes("donat") || lowerMsg.includes("give") || lowerMsg.includes("support")) {
      reply = "Your donations help provide sanitary pads, education, and dignity to girls and women in Kenya. Every contribution makes a big difference! 💖 Would you like to know about one-time or monthly donations?";
    } 
    else if (lowerMsg.includes("subscribe") || lowerMsg.includes("monthly")) {
      reply = "Monthly subscriptions are the most impactful way to support us! We have three tiers:\n\n• Bronze (KSh 1,000)\n• Silver (KSh 2,000)\n• Gold (KSh 5,000)\n\nWhich one interests you?";
    } 
    else if (lowerMsg.includes("impact") || lowerMsg.includes("help") || lowerMsg.includes("girls")) {
      reply = "So far, HerCycle has supported over 950 girls and women with menstrual products and education. Your support helps us reach even more! 🌍";
    } 
    else if (lowerMsg.includes("how") && lowerMsg.includes("use")) {
      reply = "You can make a one-time donation or become a monthly supporter. Just click the Donate or Subscribe button on the homepage.";
    } 
    else if (lowerMsg.includes("thank")) {
      reply = "You're very welcome! Thank you for being part of the HerCycle family 💕";
    }

    // Small delay to feel more natural
    await new Promise(resolve => setTimeout(resolve, 600));

    res.json({
      success: true,
      reply: reply
    });

  } catch (error) {
    console.error("Mock AI Error:", error);
    res.status(500).json({
      success: false,
      error: "Something went wrong. Please try again."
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
  console.log(`🚀 HerCycle server running at http://localhost:${PORT}`);
});