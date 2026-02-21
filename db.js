const mysql = require('mysql2');

const db = mysql.createConnection({
  host: 'localhost',
  user: 'hercycle_user',
  password: 'HerCycle@123',
  database: 'hercycle'
});

db.connect(err => {
  if (err) {
    console.error('Database connection failed:', err);
  } else {
    console.log('MySQL Connected ✅');
  }
});

module.exports = db;