const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

function loadEnv() {
    const envPath = path.join(__dirname, '..', '.env');
    if (!fs.existsSync(envPath)) return;

    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;

        const separatorIndex = trimmed.indexOf('=');
        if (separatorIndex === -1) continue;

        const key = trimmed.slice(0, separatorIndex).trim();
        const value = trimmed.slice(separatorIndex + 1).trim().replace(/^["']|["']$/g, '');
        if (key && process.env[key] === undefined) {
            process.env[key] = value;
        }
    }
}

async function main() {
    loadEnv();

    const config = {
        host: process.env.DB_HOST || '127.0.0.1',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'staysmart',
        port: Number(process.env.DB_PORT || 3306)
    };

    const email = `persist-${Date.now()}@staysmart.local`;
    const password = await bcrypt.hash('verify-password', 10);

    let connection = await mysql.createConnection(config);
    await connection.query(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        ['Persistence Check', email, password, 'guest']
    );
    await connection.end();

    connection = await mysql.createConnection(config);
    const [rows] = await connection.query('SELECT id, name, email, role FROM users WHERE email = ?', [email]);
    await connection.end();

    if (rows.length !== 1) {
        throw new Error('Persistence check failed: inserted user was not found after reconnect.');
    }

    console.log('Persistence verified.');
    console.log(`Inserted and re-read user id ${rows[0].id} from database "${config.database}".`);
}

main().catch((err) => {
    console.error('Persistence verification failed.');
    console.error(err.message);
    process.exit(1);
});
