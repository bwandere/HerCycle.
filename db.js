// db.js
const dns = require("dns");
const https = require("https");
const { neon, neonConfig } = require("@neondatabase/serverless");

dns.setDefaultResultOrder("ipv4first");

// Node's built-in fetch can hit ETIMEDOUT in some environments; use https for reliable Neon HTTP queries.
neonConfig.fetchFunction = (url, options = {}) => {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const body = options.body;
    const headers = { ...(options.headers || {}) };
    if (body && !headers["content-length"] && !headers["Content-Length"]) {
      headers["content-length"] = Buffer.byteLength(body);
    }

    const req = https.request(
      {
        protocol: u.protocol,
        hostname: u.hostname,
        port: u.port || 443,
        path: u.pathname + u.search,
        method: options.method || "GET",
        headers,
        family: 4,
        timeout: 15000,
      },
      (res) => {
        let data = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          data += chunk;
        });
        res.on("end", () => {
          resolve(new Response(data, { status: res.statusCode, headers: res.headers }));
        });
      },
    );

    req.on("timeout", () => {
      req.destroy(new Error("Neon request timeout"));
    });
    req.on("error", reject);

    if (body) req.write(body);
    req.end();
  });
};

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("❌ Missing DATABASE_URL environment variable.");
  console.error("");
  console.error("How to fix:");
  console.error("  1. Open (or create) the .env file in the project root.");
  console.error("  2. Add your Neon Postgres connection string:");
  console.error("     DATABASE_URL=postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require");
  console.error("");
  console.error("Where to get it:");
  console.error("  - Go to https://console.neon.tech and open your project.");
  console.error("  - Copy the connection string from the dashboard (Connection Details).");
  console.error("");
  process.exit(1);
}

// Neon's HTTP driver: talks to Postgres over HTTPS (port 443)
const sql = neon(connectionString);

// ──────────────────────────────
// Compatibility wrapper
// ──────────────────────────────
function toPgPlaceholders(sqlText) {
  let i = 0;
  return sqlText.replace(/\?/g, () => `$${++i}`);
}

function isTransientDbError(err) {
  const msg = String(err?.message || "");
  const code = String(err?.sourceError?.cause?.code || err?.cause?.code || err?.code || "");
  return (
    code === "ETIMEDOUT" ||
    code === "ECONNRESET" ||
    code === "ECONNREFUSED" ||
    code === "EAI_AGAIN" ||
    msg.includes("fetch failed") ||
    msg.includes("Error connecting to database")
  );
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function query(sqlText, params = []) {
  const pgSql = toPgPlaceholders(sqlText);
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const rows = await sql.query(pgSql, params);
      return [rows];
    } catch (err) {
      lastErr = err;
      if (!isTransientDbError(err) || attempt === 3) throw err;
      console.warn(`Transient DB error (attempt ${attempt}/3), retrying...`);
      await sleep(250 * attempt);
    }
  }
  throw lastErr;
}

// Test the database connection when the server starts
(async () => {
  try {
    await sql.query("SELECT 1", []);
    console.log("✅ Postgres (Neon HTTP driver) connection successful");
  } catch (err) {
    console.error("❌ Database connection failed:");
    console.error(err.message);
    if (err.code) console.error("Error code:", err.code);
  }
})();

module.exports = { query };
