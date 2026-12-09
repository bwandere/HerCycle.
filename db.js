// db.js
const dns = require("dns");
const { neon } = require("@neondatabase/serverless");

dns.setDefaultResultOrder("ipv4first");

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

async function query(sqlText, params = []) {
  const pgSql = toPgPlaceholders(sqlText);
  const rows = await sql.query(pgSql, params);
  return [rows];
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
