// db.js
const dns = require("dns");
const { neon } = require("@neondatabase/serverless");

dns.setDefaultResultOrder("ipv4first");

// Neon's HTTP driver: talks to Postgres over HTTPS (port 443)
const sql = neon(process.env.DATABASE_URL);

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
