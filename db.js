const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

function toPgPlaceholders(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

async function query(sql, params = []) {
  const pgSql = toPgPlaceholders(sql);
  const result = await pool.query(pgSql, params);
  return [result.rows];
}

// Test the database connection when the server starts
(async () => {
  try {
    await pool.query("SELECT 1");
    console.log("✅ Postgres pool created and test connection successful");
  } catch (err) {
    console.error("❌ Database pool failed to initialize:");
    console.error(err.message);
    if (err.code) console.error("Error code:", err.code);
  }
})();

module.exports = { query };
