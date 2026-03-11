// db.js
const mysql = require('mysql2/promise');  // promise-based connection

// Create a connection pool
const pool = mysql.createPool({
  host: 'localhost',
  user: 'hercycle_user',        // your MySQL username
  password: 'HerCycle@123',     // your MySQL password
  database: 'hercycle',         // your project database
  waitForConnections: true,
  connectionLimit: 10,          // allows multiple simultaneous queries
  queueLimit: 0
});

// Test the database connection when server starts
(async () => {
  try {
    const connection = await pool.getConnection();
    console.log('✅ MySQL pool created and test connection successful');

    // Optional: quick test query
    await connection.query('SELECT 1');
    console.log('✅ Test query passed');

    connection.release();
  } catch (err) {
    console.error('❌ Database pool failed to initialize:');
    console.error(err.message);
    if (err.code) console.error('Error code:', err.code);
  }
})();

module.exports = pool;  // export the pool for async/await queries