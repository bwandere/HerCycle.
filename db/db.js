const mysql = require('mysql');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',       // Or your MySQL username
    password: '',       // Or your MySQL password
    database: 'hercycle'
});

db.connect((err) => {
    if (err) {
        console.error('DB connection error:', err);
    } else {
        console.log('Connected to MySQL');
    }
});

module.exports = db;
