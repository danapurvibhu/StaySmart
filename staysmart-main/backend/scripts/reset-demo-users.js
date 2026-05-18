const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

function loadEnv() {
    const envPath = path.join(__dirname, '..', '.env');
    if (!fs.existsSync(envPath)) return;

    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const index = trimmed.indexOf('=');
        if (index === -1) continue;
        const key = trimmed.slice(0, index).trim();
        const value = trimmed.slice(index + 1).trim().replace(/^["']|["']$/g, '');
        if (key && process.env[key] === undefined) process.env[key] = value;
    }
}

const demoUsers = [
    { name: 'Demo Customer', email: 'customer@staysmart.local', role: 'customer' },
    { name: 'Aarav Host', email: 'aarav.host@staysmart.local', role: 'host' },
    { name: 'Meera Retreats', email: 'meera.host@staysmart.local', role: 'host' },
    { name: 'Kabir Homes', email: 'kabir.host@staysmart.local', role: 'host' },
    { name: 'StaySmart Admin', email: 'admin@staysmart.local', role: 'admin' }
];

async function main() {
    loadEnv();
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || '127.0.0.1',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'staysmart',
        port: Number(process.env.DB_PORT || 3306)
    });

    for (const user of demoUsers) {
        const hashedPassword = await bcrypt.hash(`${user.role}-demo-password`, 10);
        const [[existing]] = await connection.query('SELECT id FROM users WHERE email = ?', [user.email]);
        if (existing) {
            await connection.query(
                `UPDATE users
                 SET name = ?, password = ?, role = ?, bio = ?
                 WHERE id = ?`,
                [user.name, hashedPassword, user.role, `${user.name} is a verified StaySmart ${user.role}.`, existing.id]
            );
            if (user.role === 'host' || user.role === 'admin') {
                await connection.query(
                    "UPDATE users SET phone = COALESCE(phone, ?), government_id_proof = COALESCE(government_id_proof, ?), phone_verified = TRUE, address_verified = TRUE, profile_completed = TRUE, host_verification_status = 'verified' WHERE id = ?",
                    ['9999999999', 'Seed government ID on file', existing.id]
                );
            }
        } else {
            const [result] = await connection.query(
                'INSERT INTO users (name, email, password, role, bio) VALUES (?, ?, ?, ?, ?)',
                [user.name, user.email, hashedPassword, user.role, `${user.name} is a verified StaySmart ${user.role}.`]
            );
            if (user.role === 'host' || user.role === 'admin') {
                await connection.query(
                    "UPDATE users SET phone = ?, government_id_proof = ?, phone_verified = TRUE, address_verified = TRUE, profile_completed = TRUE, host_verification_status = 'verified' WHERE id = ?",
                    ['9999999999', 'Seed government ID on file', result.insertId]
                );
            }
        }
    }

    await connection.end();
    console.log('Demo users reset with bcrypt-hashed passwords.');
}

main().catch((err) => {
    console.error('Demo user reset failed.');
    console.error(err.message);
    process.exit(1);
});
