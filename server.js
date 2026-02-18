const express = require('express');
const app = express();
const authRoutes = require('./routes/auth');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/auth', authRoutes);  // This makes /auth/signup and /auth/login work

app.listen(3000, () => console.log('Server running on http://localhost:3000'));
