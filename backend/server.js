const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require('bcryptjs');

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createPool({
    host: '127.0.0.1',
    user: 'root',
    password: 'Yogesh@2006',
    database: 'airbnb_clone',
    waitForConnections: true,
    connectionLimit: 10
});

// AUTH: Signup
app.post('/api/signup', async (req, res) => {
    const { name, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    db.query('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', [name, email, hashedPassword], (err) => {
        if (err) return res.status(400).json({ message: "Email already exists" });
        res.status(201).json({ message: "Success" });
    });
});

// AUTH: Login
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;
    db.query('SELECT * FROM users WHERE email = ?', [email], async (err, results) => {
        if (err || results.length === 0) return res.status(401).json({ message: "Invalid credentials" });
        const isMatch = await bcrypt.compare(password, results[0].password);
        if (isMatch) {
            res.json({ user: { id: results[0].id, name: results[0].name, email: results[0].email } });
        } else {
            res.status(401).json({ message: "Invalid credentials" });
        }
    });
});

// DATA: Get Listings
app.get('/api/listings', (req, res) => {
    db.query('SELECT * FROM listings', (err, results) => {
        if (err) return res.status(500).json(err);
        res.json(results);
    });
});

app.listen(5000, () => console.log("🚀 Backend live on port 5000"));