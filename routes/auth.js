const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../db/db'); // your MySQL connection

// Signup route
router.post('/signup', async (req, res) => {
    const { username, email, password, confirmPassword } = req.body;

    if (password !== confirmPassword) return res.send('Passwords do not match');

    const hashedPassword = await bcrypt.hash(password, 10);

    db.query(
        'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
        [username, email, hashedPassword],
        (err, result) => {
            if (err) return res.send('Error: ' + err.message);
            res.send('Signup successful!');
        }
    );
});

// Login route
router.post('/login', (req, res) => {
    const { email, password } = req.body;

    db.query('SELECT * FROM users WHERE email = ?', [email], async (err, results) => {
        if (err) return res.send('Error: ' + err.message);
        if (results.length === 0) return res.send('User not found');

        const user = results[0];
        const match = await bcrypt.compare(password, user.password);
        if (match) res.send('Login successful!');
        else res.send('Incorrect password');
    });
});

module.exports = router;
