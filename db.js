// db.js  ← overwrite everything with this

const mysql = require('mysql2/promise');  // ← important: /promise here

const pool = mysql.createPool({
  host: 'localhost',
  user: 'hercycle_user',
  password: 'HerCycle@123',
  database: 'hercycle',
  waitForConnections: true,
  connectionLimit: 10,          // allows multiple simultaneous queries
  queueLimit: 0
});

// Optional but very helpful: test connection when server starts
(async () => {
  try {
    const connection = await pool.getConnection();
    console.log('✅ MySQL pool created and test connection successful');
    
    // Quick test query
    await connection.query('SELECT 1');
    console.log('✅ Test query passed');
    
    connection.release();
  } catch (err) {
    console.error('❌ Database pool failed to initialize:');
    console.error(err.message);
    if (err.code) console.error('Error code:', err.code);
  }
})();

module.exports = pool;  // ← export the pool (supports await db.query())