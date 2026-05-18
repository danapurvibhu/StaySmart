const fs = require('fs');
const path = require('path');
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bcrypt = require('bcryptjs');

function loadEnv() {
    const envPath = path.join(__dirname, '.env');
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

loadEnv();

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const config = {
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'staysmart',
    port: Number(process.env.DB_PORT || 3306),
    waitForConnections: true,
    connectionLimit: 10,
    multipleStatements: true
};

let db;
const SERVICE_FEE_RATE = 0.1;
const TAX_RATE = 0.12;
const FULL_REFUND_HOURS = 72;
const PARTIAL_REFUND_HOURS = 24;
const BLOCKING_BOOKING_STATUSES = ['pending', 'approved', 'payment_pending', 'confirmed', 'refund_requested', 'completed'];
const BLOCKING_STATUS_SQL = "'pending', 'approved', 'payment_pending', 'confirmed', 'refund_requested', 'completed'";
const REQUIRE_HOST_APPROVAL = String(process.env.REQUIRE_HOST_APPROVAL || 'false').toLowerCase() === 'true';

const cities = ['Bangalore', 'Mumbai', 'Delhi', 'Hyderabad', 'Goa', 'Chennai', 'Pune', 'Jaipur', 'Manali'];
const seedListings = [
    ['Bangalore', 'Indiranagar Loft Studio', 'Sunny design-forward studio near cafes, metro links, and coworking spaces.', 'Indiranagar 100 Feet Road', 3200, 2, 4.7, 126, ['WiFi', 'Kitchen', 'Workspace', 'AC'], ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1200&q=80']],
    ['Bangalore', 'Whitefield Business Suite', 'Quiet serviced apartment with fast WiFi and weekly housekeeping.', 'Whitefield Main Road', 4100, 3, 4.6, 88, ['WiFi', 'Parking', 'Breakfast', 'Workspace'], ['https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1200&q=80']],
    ['Mumbai', 'Bandra Sea Breeze Apartment', 'Walkable stay close to Carter Road with balcony views and soft coastal light.', 'Bandra West, Mumbai', 6800, 4, 4.8, 214, ['Sea view', 'WiFi', 'Kitchen', 'Washer'], ['https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80']],
    ['Mumbai', 'Colaba Heritage Room', 'Compact boutique room near galleries, cafes, and the Gateway promenade.', 'Colaba Causeway', 5200, 2, 4.5, 97, ['Breakfast', 'AC', 'WiFi', 'Lift'], ['https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1200&q=80']],
    ['Delhi', 'Hauz Khas Garden Stay', 'Leafy apartment with balcony seating and quick access to monuments and nightlife.', 'Hauz Khas Village', 3900, 3, 4.4, 76, ['WiFi', 'Balcony', 'Kitchen', 'AC'], ['https://images.unsplash.com/photo-1560185007-c5ca9d2c014d?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1560185008-b033106af5c3?auto=format&fit=crop&w=1200&q=80']],
    ['Delhi', 'Aerocity Transit Suite', 'Modern suite for short business stays with airport transfer options.', 'Aerocity, New Delhi', 6100, 2, 4.7, 142, ['Airport access', 'Breakfast', 'WiFi', 'Gym'], ['https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80']],
    ['Hyderabad', 'Banjara Hills Pool Studio', 'Calm studio with pool access, close to restaurants and hospitals.', 'Banjara Hills Road 12', 3600, 2, 4.6, 91, ['Pool', 'WiFi', 'Parking', 'AC'], ['https://images.unsplash.com/photo-1572120360610-d971b9d7767c?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80']],
    ['Hyderabad', 'HITEC City Executive Stay', 'Large apartment with desk setup and quick access to tech parks.', 'Madhapur, HITEC City', 4500, 4, 4.5, 83, ['Workspace', 'WiFi', 'Kitchen', 'Parking'], ['https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=80']],
    ['Goa', 'Palm Grove Villa', 'Private pool villa close to beaches, markets, and sunset shacks.', 'Assagao, North Goa', 9800, 6, 4.9, 301, ['Pool', 'Kitchen', 'Pet friendly', 'Parking'], ['https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1200&q=80']],
    ['Goa', 'Candolim Beach Cottage', 'Colorful cottage five minutes from the beach with a shaded patio.', 'Candolim Beach Road', 5400, 3, 4.6, 168, ['Beach access', 'WiFi', 'AC', 'Patio'], ['https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80']],
    ['Chennai', 'ECR Family Beach House', 'Spacious house with private garden and easy access to the East Coast Road.', 'Injambakkam, ECR', 7200, 7, 4.7, 119, ['Beach access', 'Kitchen', 'Garden', 'Parking'], ['https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80']],
    ['Chennai', 'Mylapore Heritage Suite', 'A warm stay near temples, music venues, and classic breakfast spots.', 'Mylapore, Chennai', 3100, 2, 4.4, 64, ['WiFi', 'AC', 'Breakfast', 'Lift'], ['https://images.unsplash.com/photo-1618220179428-22790b461013?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1616046229478-9901c5536a45?auto=format&fit=crop&w=1200&q=80']],
    ['Pune', 'Koregaon Park Garden Flat', 'Relaxed garden-facing flat close to restaurants and weekend markets.', 'Koregaon Park', 3700, 3, 4.5, 103, ['Garden', 'WiFi', 'Kitchen', 'Washer'], ['https://images.unsplash.com/photo-1600210492493-0946911123ea?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1200&q=80']],
    ['Pune', 'Baner Skyline Apartment', 'High-floor apartment with city views and easy access to business hubs.', 'Baner Road', 4300, 4, 4.6, 87, ['City view', 'WiFi', 'Parking', 'Gym'], ['https://images.unsplash.com/photo-1600047509358-9dc75507daeb?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1560448075-bb485b067938?auto=format&fit=crop&w=1200&q=80']],
    ['Jaipur', 'Pink City Haveli Room', 'Restored haveli room with courtyard breakfast and old-city access.', 'Johari Bazaar', 4600, 2, 4.8, 156, ['Breakfast', 'Courtyard', 'WiFi', 'AC'], ['https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1200&q=80']],
    ['Jaipur', 'Amer Fort View Retreat', 'Peaceful retreat with terrace views toward the Aravalli hills.', 'Amer Road', 5800, 4, 4.7, 132, ['Terrace', 'Breakfast', 'Parking', 'WiFi'], ['https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1200&q=80']],
    ['Manali', 'Mountain View Homestay', 'Quiet hill stay with breakfast, pine views, and warm local hosts.', 'Old Manali', 2900, 3, 4.8, 221, ['Mountain view', 'Breakfast', 'Heating', 'WiFi'], ['https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80']],
    ['Manali', 'Solang Chalet', 'Wooden chalet for families with valley views and winter heating.', 'Solang Valley Road', 7600, 6, 4.9, 184, ['Heating', 'Fireplace', 'Parking', 'Kitchen'], ['https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=80']],
    ['Bangalore', 'Cubbon Park Boutique Stay', 'Polished central stay for weekend breaks and work trips.', 'Lavelle Road', 5600, 2, 4.7, 73, ['Breakfast', 'WiFi', 'Workspace', 'AC'], ['https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1200&q=80']],
    ['Mumbai', 'Powai Lake View Stay', 'Comfortable apartment with lake views and quick business district access.', 'Powai, Mumbai', 5900, 3, 4.6, 112, ['Lake view', 'WiFi', 'Kitchen', 'Gym'], ['https://images.unsplash.com/photo-1600607688969-a5bfcd646154?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1600573472550-8090b5e0745e?auto=format&fit=crop&w=1200&q=80']],
    ['Delhi', 'Connaught Place Classic Room', 'Central room for city explorers, museums, food walks, and metro access.', 'Connaught Place', 4800, 2, 4.5, 93, ['WiFi', 'AC', 'Metro nearby', 'Breakfast'], ['https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=1200&q=80']],
    ['Goa', 'South Goa Quiet Villa', 'Serene villa near uncrowded beaches with a garden dining deck.', 'Palolem, South Goa', 8700, 5, 4.8, 145, ['Garden', 'Beach access', 'Kitchen', 'WiFi'], ['https://images.unsplash.com/photo-1602002418082-a4443e081dd1?auto=format&fit=crop&w=1200&q=80', 'https://images.unsplash.com/photo-1600607687644-c7171b42498b?auto=format&fit=crop&w=1200&q=80']]
];

function toDateString(offsetDays) {
    const date = new Date();
    date.setDate(date.getDate() + offsetDays);
    return date.toISOString().slice(0, 10);
}

async function safeAlter(sql) {
    try {
        await db.query(sql);
    } catch (err) {
        if (!['ER_DUP_FIELDNAME', 'ER_CANT_DROP_FIELD_OR_KEY', 'ER_DUP_KEYNAME', 'ER_FK_DUP_NAME', 'ER_BAD_FIELD_ERROR'].includes(err.code)) throw err;
    }
}

function addDays(date, days) {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
}

function dateOnly(value) {
    return new Date(value).toISOString().slice(0, 10);
}

function enumerateDates(start, end) {
    const dates = [];
    for (let current = new Date(start); current < new Date(end); current = addDays(current, 1)) {
        dates.push(dateOnly(current));
    }
    return dates;
}

function calculatePrice(basePrice, nights) {
    const subtotal = Number(basePrice) * Number(nights);
    const serviceFee = Math.round(subtotal * SERVICE_FEE_RATE * 100) / 100;
    const taxes = Math.round((subtotal + serviceFee) * TAX_RATE * 100) / 100;
    const totalPrice = Math.round((subtotal + serviceFee + taxes) * 100) / 100;
    return { subtotal, serviceFee, taxes, totalPrice };
}

function getRefundPolicy(checkIn, totalPrice) {
    const hoursUntilCheckIn = (new Date(checkIn) - new Date()) / 36e5;
    if (hoursUntilCheckIn <= 0) {
        return { type: 'none', percent: 0, amount: 0, label: 'No refund after check-in' };
    }
    if (hoursUntilCheckIn >= FULL_REFUND_HOURS) {
        return { type: 'full', percent: 100, amount: Number(totalPrice), label: `Full refund until ${FULL_REFUND_HOURS} hours before check-in` };
    }
    if (hoursUntilCheckIn >= PARTIAL_REFUND_HOURS) {
        return { type: 'partial', percent: 50, amount: Math.round(Number(totalPrice) * 0.5 * 100) / 100, label: `50% refund until ${PARTIAL_REFUND_HOURS} hours before check-in` };
    }
    return { type: 'none', percent: 0, amount: 0, label: 'No refund within 24 hours of check-in' };
}

async function initializeDatabase() {
    const bootstrap = await mysql.createConnection({
        host: config.host,
        user: config.user,
        password: config.password,
        port: config.port
    });
    await bootstrap.query(`CREATE DATABASE IF NOT EXISTS \`${config.database}\``);
    await bootstrap.end();

    db = mysql.createPool(config);

    await db.query(`CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role ENUM('customer', 'host', 'guest') DEFAULT 'customer',
        phone VARCHAR(40),
        bio TEXT,
        theme_preference ENUM('light', 'dark') DEFAULT 'light',
        government_id_proof VARCHAR(500),
        phone_verified BOOLEAN DEFAULT FALSE,
        address_verified BOOLEAN DEFAULT FALSE,
        profile_completed BOOLEAN DEFAULT FALSE,
        host_verification_status ENUM('pending', 'under_review', 'verified', 'rejected') DEFAULT 'pending',
        host_verification_note VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);
    await safeAlter("ALTER TABLE users MODIFY role ENUM('customer', 'host', 'guest', 'admin') DEFAULT 'customer'");
    await safeAlter('ALTER TABLE users ADD COLUMN phone VARCHAR(40)');
    await safeAlter('ALTER TABLE users ADD COLUMN bio TEXT');
    await safeAlter("ALTER TABLE users ADD COLUMN theme_preference ENUM('light', 'dark') DEFAULT 'light'");
    await safeAlter('ALTER TABLE users ADD COLUMN government_id_proof VARCHAR(500)');
    await safeAlter('ALTER TABLE users ADD COLUMN phone_verified BOOLEAN DEFAULT FALSE');
    await safeAlter('ALTER TABLE users ADD COLUMN address_verified BOOLEAN DEFAULT FALSE');
    await safeAlter('ALTER TABLE users ADD COLUMN profile_completed BOOLEAN DEFAULT FALSE');
    await safeAlter("ALTER TABLE users ADD COLUMN host_verification_status ENUM('pending', 'under_review', 'verified', 'rejected') DEFAULT 'pending'");
    await safeAlter('ALTER TABLE users ADD COLUMN host_verification_note VARCHAR(255)');
    await safeAlter("ALTER TABLE users MODIFY host_verification_status ENUM('pending', 'under_review', 'verified', 'rejected') DEFAULT 'pending'");
    await db.query("UPDATE users SET phone_verified = TRUE, address_verified = TRUE, profile_completed = TRUE, host_verification_status = 'verified' WHERE role IN ('host', 'admin') AND (host_verification_status IS NULL OR host_verification_status = 'pending')");

    await db.query(`CREATE TABLE IF NOT EXISTS listings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        host_id INT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        city VARCHAR(100) NOT NULL,
        address VARCHAR(255) NOT NULL,
        base_price DECIMAL(10,2) NOT NULL,
        max_guests INT NOT NULL DEFAULT 2,
        rating DECIMAL(3,2) DEFAULT 0,
        reviews_count INT DEFAULT 0,
        image_url VARCHAR(500),
        contact_info VARCHAR(255),
        ownership_proof_url VARCHAR(500),
        address_verification_note VARCHAR(255),
        verification_status ENUM('pending', 'under_review', 'verified', 'rejected') DEFAULT 'pending',
        verification_note VARCHAR(255),
        verified_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (host_id) REFERENCES users(id) ON DELETE SET NULL
    )`);
    await safeAlter('ALTER TABLE listings ADD COLUMN city VARCHAR(100)');
    await safeAlter('ALTER TABLE listings ADD COLUMN address VARCHAR(255)');
    await safeAlter('ALTER TABLE listings ADD COLUMN max_guests INT NOT NULL DEFAULT 2');
    await safeAlter('ALTER TABLE listings ADD COLUMN rating DECIMAL(3,2) DEFAULT 0');
    await safeAlter('ALTER TABLE listings ADD COLUMN reviews_count INT DEFAULT 0');
    await safeAlter('ALTER TABLE listings ADD COLUMN contact_info VARCHAR(255)');
    await safeAlter('ALTER TABLE listings ADD COLUMN ownership_proof_url VARCHAR(500)');
    await safeAlter('ALTER TABLE listings ADD COLUMN address_verification_note VARCHAR(255)');
    await safeAlter("ALTER TABLE listings ADD COLUMN verification_status ENUM('pending', 'under_review', 'verified', 'rejected') DEFAULT 'pending'");
    await safeAlter("ALTER TABLE listings MODIFY verification_status ENUM('pending', 'under_review', 'verified', 'rejected') DEFAULT 'pending'");
    await safeAlter('ALTER TABLE listings ADD COLUMN verification_note VARCHAR(255)');
    await safeAlter('ALTER TABLE listings ADD COLUMN verified_at TIMESTAMP NULL');
    await safeAlter('ALTER TABLE listings ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');
    await safeAlter('ALTER TABLE listings ADD COLUMN location VARCHAR(255) NULL');
    await safeAlter('ALTER TABLE listings MODIFY location VARCHAR(255) NULL');
    await db.query("UPDATE listings SET city = COALESCE(NULLIF(city, ''), location, 'Bangalore') WHERE city IS NULL OR city = ''");
    await db.query("UPDATE listings SET address = COALESCE(NULLIF(address, ''), location, 'Central district') WHERE address IS NULL OR address = ''");
    await db.query("UPDATE listings SET contact_info = COALESCE(NULLIF(contact_info, ''), 'Host contact on file') WHERE contact_info IS NULL OR contact_info = ''");
    await db.query("UPDATE listings SET ownership_proof_url = COALESCE(NULLIF(ownership_proof_url, ''), 'Seed ownership proof on file') WHERE ownership_proof_url IS NULL OR ownership_proof_url = ''");
    await db.query("UPDATE listings SET verification_status = 'verified', verified_at = COALESCE(verified_at, CURRENT_TIMESTAMP) WHERE verification_status IS NULL OR verification_status = 'pending'");

    await db.query(`CREATE TABLE IF NOT EXISTS listing_images (
        id INT AUTO_INCREMENT PRIMARY KEY,
        listing_id INT NOT NULL,
        image_url VARCHAR(500) NOT NULL,
        sort_order INT DEFAULT 0,
        FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
    )`);

    await db.query(`CREATE TABLE IF NOT EXISTS amenities (
        id INT AUTO_INCREMENT PRIMARY KEY,
        listing_id INT NOT NULL,
        name VARCHAR(80) NOT NULL,
        icon_type VARCHAR(50),
        FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
    )`);

    await db.query(`CREATE TABLE IF NOT EXISTS availability (
        id INT AUTO_INCREMENT PRIMARY KEY,
        listing_id INT NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
    )`);

    await db.query(`CREATE TABLE IF NOT EXISTS bookings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        listing_id INT NOT NULL,
        guest_id INT NOT NULL,
        check_in DATE NOT NULL,
        check_out DATE NOT NULL,
        guests INT NOT NULL DEFAULT 1,
        nights INT NOT NULL,
        price_per_night DECIMAL(10,2) NOT NULL,
        subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
        service_fee DECIMAL(10,2) NOT NULL DEFAULT 0,
        taxes DECIMAL(10,2) NOT NULL DEFAULT 0,
        total_price DECIMAL(10,2) NOT NULL,
        status ENUM('pending', 'approved', 'payment_pending', 'confirmed', 'cancelled', 'refund_requested', 'refunded', 'completed', 'rejected') DEFAULT 'pending',
        cancelled_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
        FOREIGN KEY (guest_id) REFERENCES users(id) ON DELETE CASCADE
    )`);
    await safeAlter('ALTER TABLE bookings ADD COLUMN guests INT NOT NULL DEFAULT 1');
    await safeAlter('ALTER TABLE bookings ADD COLUMN nights INT NOT NULL DEFAULT 1');
    await safeAlter('ALTER TABLE bookings ADD COLUMN price_per_night DECIMAL(10,2) NOT NULL DEFAULT 0');
    await safeAlter('ALTER TABLE bookings ADD COLUMN subtotal DECIMAL(10,2) NOT NULL DEFAULT 0');
    await safeAlter('ALTER TABLE bookings ADD COLUMN service_fee DECIMAL(10,2) NOT NULL DEFAULT 0');
    await safeAlter('ALTER TABLE bookings ADD COLUMN taxes DECIMAL(10,2) NOT NULL DEFAULT 0');
    await safeAlter('ALTER TABLE bookings ADD COLUMN total_price DECIMAL(10,2) NOT NULL DEFAULT 0');
    await safeAlter("ALTER TABLE bookings ADD COLUMN status ENUM('pending', 'approved', 'payment_pending', 'confirmed', 'cancelled', 'refund_requested', 'refunded', 'completed', 'rejected') DEFAULT 'pending'");
    await safeAlter("ALTER TABLE bookings MODIFY status ENUM('pending', 'approved', 'payment_pending', 'confirmed', 'cancelled', 'refund_requested', 'refunded', 'completed', 'rejected') DEFAULT 'pending'");
    await safeAlter('ALTER TABLE bookings ADD COLUMN cancelled_at TIMESTAMP NULL');
    await safeAlter('ALTER TABLE bookings MODIFY final_price DECIMAL(10,2) NULL');
    await db.query('UPDATE bookings SET subtotal = price_per_night * nights WHERE subtotal = 0');
    await db.query('UPDATE bookings SET service_fee = ROUND(subtotal * 0.10, 2) WHERE service_fee = 0');
    await db.query('UPDATE bookings SET taxes = ROUND((subtotal + service_fee) * 0.12, 2) WHERE taxes = 0');
    await db.query('UPDATE bookings SET total_price = subtotal + service_fee + taxes WHERE total_price = 0');
    await safeAlter('ALTER TABLE bookings ADD INDEX idx_booking_overlap (listing_id, check_in, check_out, status)');

    await db.query(`CREATE TABLE IF NOT EXISTS booking_dates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        booking_id INT NOT NULL,
        listing_id INT NOT NULL,
        booked_date DATE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
        FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
        UNIQUE KEY uniq_listing_booked_date (listing_id, booked_date),
        INDEX idx_booking_dates_booking (booking_id)
    )`);

    await db.query(`CREATE TABLE IF NOT EXISTS negotiations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        listing_id INT NOT NULL,
        guest_id INT NOT NULL,
        host_id INT NOT NULL,
        offered_price DECIMAL(10,2) NOT NULL,
        current_price DECIMAL(10,2) NOT NULL,
        last_offer_by INT NULL,
        status ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
        FOREIGN KEY (guest_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (host_id) REFERENCES users(id) ON DELETE CASCADE
    )`);
    await safeAlter('ALTER TABLE negotiations ADD COLUMN host_id INT NOT NULL DEFAULT 1');
    await safeAlter('ALTER TABLE negotiations ADD COLUMN current_price DECIMAL(10,2) NOT NULL DEFAULT 0');
    await safeAlter('ALTER TABLE negotiations ADD COLUMN last_offer_by INT NULL');
    await safeAlter('ALTER TABLE negotiations ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP');
    await db.query('UPDATE negotiations SET current_price = offered_price WHERE current_price = 0');

    await db.query(`CREATE TABLE IF NOT EXISTS chat_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        negotiation_id INT NOT NULL,
        sender_id INT NOT NULL,
        message TEXT NOT NULL,
        offer_price DECIMAL(10,2) NULL,
        message_type ENUM('message', 'offer', 'status') DEFAULT 'message',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (negotiation_id) REFERENCES negotiations(id) ON DELETE CASCADE,
        FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
    )`);
    await safeAlter('ALTER TABLE chat_messages ADD COLUMN offer_price DECIMAL(10,2) NULL');
    await safeAlter("ALTER TABLE chat_messages ADD COLUMN message_type ENUM('message', 'offer', 'status') DEFAULT 'message'");

    await db.query(`CREATE TABLE IF NOT EXISTS notifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        type ENUM('booking_confirmation', 'booking_update', 'negotiation_update', 'message', 'listing_verification', 'host_verification', 'refund_update') NOT NULL,
        title VARCHAR(160) NOT NULL,
        body TEXT NOT NULL,
        read_at TIMESTAMP NULL,
        booking_id INT NULL,
        negotiation_id INT NULL,
        listing_id INT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL,
        FOREIGN KEY (negotiation_id) REFERENCES negotiations(id) ON DELETE SET NULL,
        FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE SET NULL,
        INDEX idx_notifications_user (user_id, read_at, created_at)
    )`);
    await safeAlter("ALTER TABLE notifications MODIFY type ENUM('booking_confirmation', 'booking_update', 'negotiation_update', 'message', 'listing_verification', 'host_verification', 'refund_update') NOT NULL");

    await db.query(`CREATE TABLE IF NOT EXISTS refund_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        booking_id INT NOT NULL,
        requester_id INT NOT NULL,
        host_id INT NULL,
        reason TEXT,
        policy_type ENUM('full', 'partial', 'none') NOT NULL,
        refund_percent INT NOT NULL DEFAULT 0,
        refund_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
        status ENUM('requested', 'approved', 'rejected', 'refunded') DEFAULT 'requested',
        host_note VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
        FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (host_id) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_refund_booking (booking_id, status)
    )`);

    await reconcileBookingDateHolds();

    await db.query(`CREATE TABLE IF NOT EXISTS reviews (
        id INT AUTO_INCREMENT PRIMARY KEY,
        listing_id INT NOT NULL,
        booking_id INT NULL,
        user_id INT NOT NULL,
        rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
        comment TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE,
        FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`);
    await safeAlter('ALTER TABLE reviews ADD COLUMN booking_id INT NULL');

    await seedData();
}

async function createSeedUser(name, email, role) {
    const demoPassword = `${role}-demo-password`;
    const hashedPassword = await bcrypt.hash(demoPassword, 10);
    const [[existing]] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
        await db.query(
            `UPDATE users
             SET name = ?, password = ?, role = ?, bio = COALESCE(NULLIF(bio, ''), ?)
             WHERE id = ?`,
            [name, hashedPassword, role, `${name} is a verified StaySmart ${role}.`, existing.id]
        );
        if (role === 'host' || role === 'admin') {
            await db.query(
                "UPDATE users SET phone = COALESCE(phone, ?), government_id_proof = COALESCE(government_id_proof, ?), phone_verified = TRUE, address_verified = TRUE, profile_completed = TRUE, host_verification_status = 'verified' WHERE id = ?",
                ['9999999999', 'Seed government ID on file', existing.id]
            );
        }
        return existing.id;
    }
    const [result] = await db.query(
        'INSERT INTO users (name, email, password, role, bio) VALUES (?, ?, ?, ?, ?)',
        [name, email, hashedPassword, role, `${name} is a verified StaySmart ${role}.`]
    );
    if (role === 'host' || role === 'admin') {
        await db.query(
            "UPDATE users SET phone = ?, government_id_proof = ?, phone_verified = TRUE, address_verified = TRUE, profile_completed = TRUE, host_verification_status = 'verified' WHERE id = ?",
            ['9999999999', 'Seed government ID on file', result.insertId]
        );
    }
    return result.insertId;
}

async function seedData() {
    const hostIds = [
        await createSeedUser('Aarav Host', 'aarav.host@staysmart.local', 'host'),
        await createSeedUser('Meera Retreats', 'meera.host@staysmart.local', 'host'),
        await createSeedUser('Kabir Homes', 'kabir.host@staysmart.local', 'host')
    ];
    await createSeedUser('Demo Customer', 'customer@staysmart.local', 'customer');
    await createSeedUser('StaySmart Admin', 'admin@staysmart.local', 'admin');

    const [[listingCount]] = await db.query('SELECT COUNT(*) AS count FROM listings');
    if (listingCount.count >= 20) return;

    for (let index = 0; index < seedListings.length; index += 1) {
        const [city, title, description, address, basePrice, maxGuests, rating, reviewsCount, amenities, images] = seedListings[index];
        const hostId = hostIds[index % hostIds.length];
        const [result] = await db.query(
            `INSERT INTO listings
             (host_id, title, description, city, address, base_price, max_guests, rating, reviews_count, image_url, contact_info, ownership_proof_url, verification_status, verified_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified', CURRENT_TIMESTAMP)`,
            [hostId, title, description, city, address, basePrice, maxGuests, rating, reviewsCount, images[0], 'host@staysmart.local', 'Seed ownership proof on file']
        );
        const listingId = result.insertId;
        await db.query(
            'INSERT INTO listing_images (listing_id, image_url, sort_order) VALUES ?',
            [images.map((image, order) => [listingId, image, order])]
        );
        await db.query(
            'INSERT INTO amenities (listing_id, name, icon_type) VALUES ?',
            [amenities.map((amenity) => [listingId, amenity, amenity.toLowerCase().replace(/\s+/g, '-')])]
        );
        await db.query(
            'INSERT INTO availability (listing_id, start_date, end_date) VALUES (?, ?, ?)',
            [listingId, toDateString(1 + (index % 5)), toDateString(75 + (index % 20))]
        );
    }
}

function parseCsv(value) {
    if (!value) return [];
    if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
    return String(value).split(',').map((item) => item.trim()).filter(Boolean);
}

async function hydrateListings(rows) {
    if (!rows.length) return [];
    const ids = rows.map((row) => row.id);
    const [images] = await db.query('SELECT listing_id, image_url FROM listing_images WHERE listing_id IN (?) ORDER BY sort_order, id', [ids]);
    const [amenities] = await db.query('SELECT listing_id, name FROM amenities WHERE listing_id IN (?) ORDER BY name', [ids]);
    const [availability] = await db.query('SELECT listing_id, start_date, end_date FROM availability WHERE listing_id IN (?) ORDER BY start_date', [ids]);

    return rows.map((row) => ({
        ...row,
        base_price: Number(row.base_price),
        rating: Number(row.rating || 0),
        reviews_count: Number(row.reviews_count || 0),
        images: images.filter((item) => item.listing_id === row.id).map((item) => item.image_url),
        amenities: amenities.filter((item) => item.listing_id === row.id).map((item) => item.name),
        availability: availability.filter((item) => item.listing_id === row.id)
    }));
}

async function getBookedRanges(listingId) {
    const [bookings] = await db.query(
        `SELECT id, check_in, check_out, status
         FROM bookings
         WHERE listing_id = ?
         AND status IN (${BLOCKING_STATUS_SQL})
         ORDER BY check_in`,
        [listingId]
    );
    const bookedDates = [...new Set(bookings.flatMap((booking) => enumerateDates(booking.check_in, booking.check_out)))].sort();
    return {
        bookedRanges: bookings.map((booking) => ({
            id: booking.id,
            checkIn: dateOnly(booking.check_in),
            checkOut: dateOnly(booking.check_out),
            status: booking.status
        })),
        bookedDates
    };
}

async function insertBookingDateHolds(connection, bookingId, listingId, checkIn, checkOut) {
    const dates = enumerateDates(checkIn, checkOut);
    if (!dates.length) return;
    await connection.query(
        'INSERT INTO booking_dates (booking_id, listing_id, booked_date) VALUES ?',
        [dates.map((date) => [bookingId, listingId, date])]
    );
}

async function releaseBookingDateHolds(connection, bookingId) {
    await connection.query('DELETE FROM booking_dates WHERE booking_id = ?', [bookingId]);
}

async function reconcileBookingDateHolds() {
    await db.query('DELETE FROM booking_dates');
    const [bookings] = await db.query(
        `SELECT id, listing_id, check_in, check_out
         FROM bookings
         WHERE status IN (${BLOCKING_STATUS_SQL})
         ORDER BY created_at, id`
    );
    for (const booking of bookings) {
        try {
            await insertBookingDateHolds(db, booking.id, booking.listing_id, booking.check_in, booking.check_out);
        } catch (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                await db.query("UPDATE bookings SET status = 'rejected' WHERE id = ?", [booking.id]);
            } else {
                throw err;
            }
        }
    }
}

async function refreshListingRating(listingId) {
    const [[stats]] = await db.query(
        'SELECT COALESCE(AVG(rating), 0) AS rating, COUNT(*) AS reviews_count FROM reviews WHERE listing_id = ?',
        [listingId]
    );
    if (stats.reviews_count > 0) {
        await db.query('UPDATE listings SET rating = ?, reviews_count = ? WHERE id = ?', [
            Number(stats.rating).toFixed(2),
            stats.reviews_count,
            listingId
        ]);
    }
}

async function createNotification({ userId, type, title, body, bookingId = null, negotiationId = null, listingId = null }, connection = db) {
    if (!userId) return;
    await connection.query(
        `INSERT INTO notifications (user_id, type, title, body, booking_id, negotiation_id, listing_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, type, title, body, bookingId, negotiationId, listingId]
    );
}

app.get('/api/health', async (req, res) => {
    const [[result]] = await db.query('SELECT DATABASE() AS database_name, NOW() AS server_time');
    res.json({ status: 'ok', mode: 'mysql', database: result.database_name, serverTime: result.server_time });
});

app.post('/api/signup', async (req, res) => {
    const { name, email, password, role } = req.body;
    const normalizedRole = role === 'host' ? 'host' : 'customer';
    if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const [result] = await db.query(
            'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
            [name, email, hashedPassword, normalizedRole]
        );
        res.status(201).json({ user: { id: result.insertId, name, email, role: normalizedRole, theme_preference: 'light', host_verification_status: 'pending' } });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'Email already exists' });
        res.status(500).json({ message: 'Signup failed' });
    }
});

app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (!users.length) return res.status(401).json({ message: 'Invalid credentials' });
    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role === 'guest' ? 'customer' : user.role, theme_preference: user.theme_preference || 'light', host_verification_status: user.host_verification_status || 'pending' } });
});

app.get('/api/listings', async (req, res) => {
    const filters = ["listings.verification_status = 'verified'", "users.host_verification_status = 'verified'"];
    const params = [];
    if (req.query.city) {
        filters.push('listings.city LIKE ?');
        params.push(`%${req.query.city}%`);
    }
    if (req.query.minPrice) {
        filters.push('listings.base_price >= ?');
        params.push(Number(req.query.minPrice));
    }
    if (req.query.maxPrice) {
        filters.push('listings.base_price <= ?');
        params.push(Number(req.query.maxPrice));
    }
    if (req.query.rating) {
        filters.push('listings.rating >= ?');
        params.push(Number(req.query.rating));
    }
    if (req.query.guests) {
        filters.push('listings.max_guests >= ?');
        params.push(Number(req.query.guests));
    }
    if (req.query.checkIn && req.query.checkOut) {
        filters.push(`EXISTS (
            SELECT 1 FROM availability
            WHERE availability.listing_id = listings.id
            AND availability.start_date <= ?
            AND availability.end_date >= ?
        )`);
        params.push(req.query.checkIn, req.query.checkOut);
    }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    const [rows] = await db.query(
        `SELECT listings.*, users.name AS host_name
         FROM listings
         LEFT JOIN users ON users.id = listings.host_id
         AND users.host_verification_status = 'verified'
         ${where}
         ORDER BY listings.rating DESC, listings.id DESC`,
        params
    );
    res.json(await hydrateListings(rows));
});

app.get('/api/listings/:id/availability', async (req, res) => {
    const listingId = Number(req.params.id);
    if (!Number.isInteger(listingId) || listingId <= 0) {
        return res.status(400).json({ message: 'Valid listing id is required' });
    }
    try {
        const [[listing]] = await db.query('SELECT id FROM listings WHERE id = ?', [listingId]);
        if (!listing) return res.status(404).json({ message: 'Listing not found' });
        const [availability] = await db.query(
            'SELECT start_date, end_date FROM availability WHERE listing_id = ? ORDER BY start_date',
            [listingId]
        );
        const booked = await getBookedRanges(listingId);
        res.json({
            listingId,
            availableRanges: availability.map((item) => ({ startDate: dateOnly(item.start_date), endDate: dateOnly(item.end_date) })),
            ...booked,
            refundPolicy: {
                fullRefundHours: FULL_REFUND_HOURS,
                partialRefundHours: PARTIAL_REFUND_HOURS,
                partialRefundPercent: 50
            },
            fees: { serviceFeeRate: SERVICE_FEE_RATE, taxRate: TAX_RATE }
        });
    } catch (err) {
        console.error('GET /api/listings/:id/availability failed', {
            listingId: req.params.id,
            code: err.code,
            message: err.message
        });
        res.status(500).json({ message: 'Availability could not be loaded' });
    }
});

app.get('/api/listings/:id', async (req, res) => {
    const listingId = Number(req.params.id);
    if (!Number.isInteger(listingId) || listingId <= 0) {
        return res.status(400).json({ message: 'Valid listing id is required' });
    }
    try {
        const [rows] = await db.query(
            `SELECT listings.*, users.name AS host_name
             FROM listings LEFT JOIN users ON users.id = listings.host_id
             WHERE listings.id = ?`,
            [listingId]
        );
        if (!rows.length) return res.status(404).json({ message: 'Listing not found' });
        const [reviews] = await db.query(
            `SELECT reviews.*, users.name AS user_name
             FROM reviews JOIN users ON users.id = reviews.user_id
             WHERE listing_id = ?
             ORDER BY reviews.created_at DESC
             LIMIT 5`,
            [listingId]
        );
        const [listing] = await hydrateListings(rows);
        const booked = await getBookedRanges(listingId);
        res.json({ ...listing, recentReviews: reviews, ...booked });
    } catch (err) {
        console.error('GET /api/listings/:id failed', {
            listingId: req.params.id,
            code: err.code,
            message: err.message
        });
        res.status(500).json({ message: 'Stay details could not be loaded' });
    }
});

app.post('/api/listings', async (req, res) => {
    const { hostId, title, description, city, address, contactInfo, ownershipProofUrl, basePrice, maxGuests, amenities, images, availableFrom, availableTo } = req.body;
    const imageList = parseCsv(images);
    const [[host]] = await db.query('SELECT * FROM users WHERE id = ?', [hostId]);
    if (!host || host.role !== 'host') return res.status(403).json({ message: 'Only hosts can create listings' });
    if (host.host_verification_status !== 'verified') {
        return res.status(403).json({ message: 'Host verification is required before publishing listings' });
    }
    if (!host.government_id_proof || !host.phone_verified || !host.address_verified || !host.profile_completed) {
        return res.status(400).json({ message: 'Complete host verification before publishing listings' });
    }
    if (!hostId || !title || !city || !address || !contactInfo || !ownershipProofUrl || !basePrice || !maxGuests || !imageList.length) {
        return res.status(400).json({ message: 'Title, city, address, contact info, ownership proof, price, guests and property images are required' });
    }
    const amenityList = parseCsv(amenities);
    const [result] = await db.query(
        `INSERT INTO listings (host_id, title, description, city, address, contact_info, ownership_proof_url, base_price, max_guests, image_url, verification_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'under_review')`,
        [hostId, title, description || '', city, address, contactInfo, ownershipProofUrl, basePrice, maxGuests, imageList[0]]
    );
    const listingId = result.insertId;
    if (imageList.length) {
        await db.query('INSERT INTO listing_images (listing_id, image_url, sort_order) VALUES ?', [
            imageList.map((image, index) => [listingId, image, index])
        ]);
    }
    if (amenityList.length) {
        await db.query('INSERT INTO amenities (listing_id, name, icon_type) VALUES ?', [
            amenityList.map((amenity) => [listingId, amenity, amenity.toLowerCase().replace(/\s+/g, '-')])
        ]);
    }
    await db.query('INSERT INTO availability (listing_id, start_date, end_date) VALUES (?, ?, ?)', [
        listingId,
        availableFrom || toDateString(1),
        availableTo || toDateString(90)
    ]);
    await createNotification({
        userId: hostId,
        type: 'listing_verification',
        title: 'Listing submitted for verification',
        body: `${title} is under review before it appears publicly.`,
        listingId
    });
    res.status(201).json({ message: 'Listing created and under review', id: listingId, verificationStatus: 'under_review' });
});

app.put('/api/listings/:id', async (req, res) => {
    const { hostId, title, description, city, address, contactInfo, ownershipProofUrl, basePrice, maxGuests, amenities, images, availableFrom, availableTo } = req.body;
    const [[listing]] = await db.query('SELECT * FROM listings WHERE id = ?', [req.params.id]);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });
    if (Number(listing.host_id) !== Number(hostId)) return res.status(403).json({ message: 'Only the host can edit this property' });
    const imageList = parseCsv(images);
    if (!title || !city || !address || !contactInfo || !ownershipProofUrl || !basePrice || !maxGuests || !imageList.length) {
        return res.status(400).json({ message: 'Title, city, address, contact info, ownership proof, price, guests and property images are required' });
    }
    const amenityList = parseCsv(amenities);
    await db.query(
        `UPDATE listings SET title = ?, description = ?, city = ?, address = ?, contact_info = ?, ownership_proof_url = ?, base_price = ?, max_guests = ?, image_url = ?, verification_status = 'under_review', verification_note = NULL, verified_at = NULL
         WHERE id = ?`,
        [title, description || '', city, address, contactInfo, ownershipProofUrl, basePrice, maxGuests, imageList[0], req.params.id]
    );
    await db.query('DELETE FROM listing_images WHERE listing_id = ?', [req.params.id]);
    await db.query('DELETE FROM amenities WHERE listing_id = ?', [req.params.id]);
    await db.query('DELETE FROM availability WHERE listing_id = ?', [req.params.id]);
    if (imageList.length) await db.query('INSERT INTO listing_images (listing_id, image_url, sort_order) VALUES ?', [imageList.map((image, index) => [req.params.id, image, index])]);
    if (amenityList.length) await db.query('INSERT INTO amenities (listing_id, name, icon_type) VALUES ?', [amenityList.map((amenity) => [req.params.id, amenity, amenity.toLowerCase().replace(/\s+/g, '-')])]);
    await db.query('INSERT INTO availability (listing_id, start_date, end_date) VALUES (?, ?, ?)', [req.params.id, availableFrom || toDateString(1), availableTo || toDateString(90)]);
    await createNotification({
        userId: hostId,
        type: 'listing_verification',
        title: 'Listing changes need verification',
        body: `${title} is under review before it appears publicly.`,
        listingId: req.params.id
    });
    res.json({ message: 'Listing updated and pending verification' });
});

app.delete('/api/listings/:id', async (req, res) => {
    const { hostId } = req.query;
    const [[listing]] = await db.query('SELECT host_id FROM listings WHERE id = ?', [req.params.id]);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });
    if (Number(listing.host_id) !== Number(hostId)) return res.status(403).json({ message: 'Only the host can delete this property' });
    await db.query('DELETE FROM listings WHERE id = ?', [req.params.id]);
    res.json({ message: 'Listing deleted' });
});

app.post('/api/bookings', async (req, res) => {
    const { listingId, guestId, checkIn, checkOut, guests, negotiatedPrice, negotiationId } = req.body;
    if (!listingId || !guestId || !checkIn || !checkOut || !guests) return res.status(400).json({ message: 'Check-in date, check-out date and guests are required' });
    const nights = Math.ceil((new Date(checkOut) - new Date(checkIn)) / 86400000);
    if (nights <= 0) return res.status(400).json({ message: 'Check-out must be after check-in' });

    const connection = await db.getConnection();
    let lockAcquired = false;
    try {
        const [[lockResult]] = await connection.query('SELECT GET_LOCK(?, 10) AS locked', [`booking:${listingId}`]);
        lockAcquired = Number(lockResult.locked) === 1;
        if (!lockAcquired) return res.status(423).json({ message: 'Booking is busy, please try again' });
        await connection.beginTransaction();
        const [[listing]] = await connection.query(
            `SELECT listings.*, users.host_verification_status
             FROM listings JOIN users ON users.id = listings.host_id
             WHERE listings.id = ?
             FOR UPDATE`,
            [listingId]
        );
        if (!listing) {
            await connection.rollback();
            return res.status(404).json({ message: 'Listing not found' });
        }
        if (listing.verification_status !== 'verified' || listing.host_verification_status !== 'verified') {
            await connection.rollback();
            return res.status(400).json({ message: 'This stay is not verified for booking yet' });
        }
        if (Number(guests) > Number(listing.max_guests)) {
            await connection.rollback();
            return res.status(400).json({ message: 'Guest count exceeds property capacity' });
        }
        const [availabilityRows] = await connection.query(
            `SELECT id FROM availability
             WHERE listing_id = ? AND start_date <= ? AND end_date >= ?
             LIMIT 1`,
            [listingId, checkIn, checkOut]
        );
        if (!availabilityRows.length) {
            await connection.rollback();
            return res.status(409).json({ message: 'Selected dates are no longer available' });
        }
        const [overlaps] = await connection.query(
            `SELECT id FROM bookings
             WHERE listing_id = ?
             AND status IN (${BLOCKING_STATUS_SQL})
             AND check_in < ?
             AND check_out > ?
             LIMIT 1
             FOR UPDATE`,
            [listingId, checkOut, checkIn]
        );
        if (overlaps.length) {
            await connection.rollback();
            return res.status(409).json({ message: 'Selected dates are no longer available' });
        }

        const pricePerNight = negotiatedPrice ? Number(negotiatedPrice) : Number(listing.base_price);
        const { subtotal, serviceFee, taxes, totalPrice } = calculatePrice(pricePerNight, nights);
        let initialStatus = REQUIRE_HOST_APPROVAL ? 'pending' : 'payment_pending';
        if (negotiationId) {
            const [[negotiation]] = await connection.query(
                'SELECT id, status, current_price FROM negotiations WHERE id = ? AND guest_id = ? AND listing_id = ? FOR UPDATE',
                [negotiationId, guestId, listingId]
            );
            if (!negotiation || negotiation.status !== 'accepted') {
                await connection.rollback();
                return res.status(400).json({ message: 'Negotiation must be accepted before payment' });
            }
            initialStatus = 'payment_pending';
        }
        const [result] = await connection.query(
            `INSERT INTO bookings (listing_id, guest_id, check_in, check_out, guests, nights, price_per_night, subtotal, service_fee, taxes, total_price, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [listingId, guestId, checkIn, checkOut, guests, nights, pricePerNight, subtotal, serviceFee, taxes, totalPrice, initialStatus]
        );
        try {
            await insertBookingDateHolds(connection, result.insertId, listingId, checkIn, checkOut);
        } catch (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                await connection.rollback();
                return res.status(409).json({ message: 'Selected dates are no longer available' });
            }
            throw err;
        }
        if (negotiationId) {
            await connection.query('UPDATE negotiations SET status = ? WHERE id = ? AND guest_id = ?', ['accepted', negotiationId, guestId]);
        }
        await createNotification({
            userId: guestId,
            type: 'booking_update',
            title: initialStatus === 'payment_pending' ? 'Booking ready for payment' : 'Booking request sent',
            body: initialStatus === 'payment_pending'
                ? `${listing.title} is ready for payment.`
                : `${listing.title} is requested for ${nights} night${nights > 1 ? 's' : ''}. Waiting for host approval.`,
            bookingId: result.insertId,
            listingId
        }, connection);
        if (listing.host_id) {
            await createNotification({
                userId: listing.host_id,
                type: 'booking_update',
                title: 'New booking request',
                body: `${listing.title} has a booking request from ${checkIn} to ${checkOut}.`,
                bookingId: result.insertId,
                listingId
            }, connection);
        }
        await connection.commit();
        res.status(201).json({
            message: initialStatus === 'payment_pending' ? 'Booking ready for payment' : 'Booking request created',
            id: result.insertId,
            status: initialStatus,
            listingTitle: listing.title,
            checkIn,
            checkOut,
            guests,
            nights,
            subtotal,
            serviceFee,
            taxes,
            totalPrice
        });
    } catch (err) {
        await connection.rollback();
        console.error('POST /api/bookings failed', { code: err.code, message: err.message });
        res.status(500).json({ message: 'Booking failed' });
    } finally {
        if (lockAcquired) await connection.query('SELECT RELEASE_LOCK(?)', [`booking:${listingId}`]).catch(() => {});
        connection.release();
    }
});

app.get('/api/bookings', async (req, res) => {
    const { userId, hostId } = req.query;
    const params = [];
    let where = '';
    if (userId) {
        where = 'WHERE bookings.guest_id = ?';
        params.push(userId);
    }
    if (hostId) {
        where = 'WHERE listings.host_id = ?';
        params.push(hostId);
    }
    const [rows] = await db.query(
        `SELECT bookings.*, listings.title, listings.city, listings.image_url, users.name AS guest_name, users.email AS guest_email, users.phone AS guest_phone
         FROM bookings
         JOIN listings ON listings.id = bookings.listing_id
         JOIN users ON users.id = bookings.guest_id
         ${where}
         ORDER BY bookings.created_at DESC`,
        params
    );
    res.json(rows);
});

app.patch('/api/bookings/:id/pay', async (req, res) => {
    const { userId, paymentMethod } = req.body;
    const connection = await db.getConnection();
    let lockAcquired = false;
    let lockName = '';
    try {
        await connection.beginTransaction();
        const [[booking]] = await connection.query(
            `SELECT bookings.*, listings.host_id, listings.title
             FROM bookings JOIN listings ON listings.id = bookings.listing_id
             WHERE bookings.id = ?
             FOR UPDATE`,
            [req.params.id]
        );
        if (!booking) {
            await connection.rollback();
            return res.status(404).json({ message: 'Booking not found' });
        }
        if (Number(booking.guest_id) !== Number(userId)) {
            await connection.rollback();
            return res.status(403).json({ message: 'Only the guest can pay for this booking' });
        }
        if (booking.status !== 'payment_pending' && booking.status !== 'approved') {
            await connection.rollback();
            return res.status(400).json({ message: 'Booking must be approved before payment' });
        }
        if (String(paymentMethod || '').toLowerCase() === 'fail') {
            await connection.rollback();
            return res.status(402).json({ message: 'Payment failed. Booking was not confirmed.' });
        }
        lockName = `booking:${booking.listing_id}`;
        const [[lockResult]] = await connection.query('SELECT GET_LOCK(?, 10) AS locked', [lockName]);
        lockAcquired = Number(lockResult.locked) === 1;
        if (!lockAcquired) {
            await connection.rollback();
            return res.status(423).json({ message: 'Booking is busy, please try again' });
        }
        const [overlaps] = await connection.query(
            `SELECT id FROM bookings
             WHERE listing_id = ?
             AND id <> ?
             AND status IN (${BLOCKING_STATUS_SQL})
             AND check_in < ?
             AND check_out > ?
             LIMIT 1
             FOR UPDATE`,
            [booking.listing_id, booking.id, booking.check_out, booking.check_in]
        );
        if (overlaps.length) {
            await connection.rollback();
            return res.status(409).json({ message: 'Selected dates are no longer available' });
        }
        await connection.query("UPDATE bookings SET status = 'confirmed' WHERE id = ?", [booking.id]);
        await createNotification({
            userId,
            type: 'booking_confirmation',
            title: 'Booking confirmed',
            body: `${booking.title} is confirmed. Payment method: ${paymentMethod || 'Demo payment'}.`,
            bookingId: booking.id,
            listingId: booking.listing_id
        }, connection);
        if (booking.host_id) {
            await createNotification({
                userId: booking.host_id,
                type: 'booking_confirmation',
                title: 'Booking paid and confirmed',
                body: `${booking.title} is confirmed from ${dateOnly(booking.check_in)} to ${dateOnly(booking.check_out)}.`,
                bookingId: booking.id,
                listingId: booking.listing_id
            }, connection);
        }
        await connection.commit();
        res.json({ message: 'Payment confirmed', status: 'confirmed', bookingId: booking.id });
    } catch (err) {
        await connection.rollback();
        console.error('PATCH /api/bookings/:id/pay failed', { bookingId: req.params.id, code: err.code, message: err.message });
        res.status(500).json({ message: 'Payment confirmation failed' });
    } finally {
        if (lockAcquired) await connection.query('SELECT RELEASE_LOCK(?)', [lockName]).catch(() => {});
        connection.release();
    }
});

app.patch('/api/bookings/:id/payment-cancel', async (req, res) => {
    const { userId } = req.body;
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [[booking]] = await connection.query(
            `SELECT bookings.*, listings.host_id, listings.title
             FROM bookings JOIN listings ON listings.id = bookings.listing_id
             WHERE bookings.id = ?
             FOR UPDATE`,
            [req.params.id]
        );
        if (!booking) {
            await connection.rollback();
            return res.status(404).json({ message: 'Booking not found' });
        }
        if (Number(booking.guest_id) !== Number(userId)) {
            await connection.rollback();
            return res.status(403).json({ message: 'Only the guest can cancel this payment' });
        }
        if (!['payment_pending', 'approved'].includes(booking.status)) {
            await connection.rollback();
            return res.status(400).json({ message: 'Only unpaid approved bookings can be cancelled' });
        }
        await releaseBookingDateHolds(connection, booking.id);
        await connection.query("UPDATE bookings SET status = 'cancelled', cancelled_at = CURRENT_TIMESTAMP WHERE id = ?", [booking.id]);
        await createNotification({
            userId,
            type: 'booking_update',
            title: 'Payment cancelled',
            body: `${booking.title} was not confirmed because payment was cancelled.`,
            bookingId: booking.id,
            listingId: booking.listing_id
        }, connection);
        if (booking.host_id) {
            await createNotification({
                userId: booking.host_id,
                type: 'booking_update',
                title: 'Booking payment cancelled',
                body: `${booking.title} payment was cancelled by the customer.`,
                bookingId: booking.id,
                listingId: booking.listing_id
            }, connection);
        }
        await connection.commit();
        res.json({ message: 'Payment cancelled', status: 'cancelled', bookingId: booking.id });
    } catch (err) {
        await connection.rollback();
        console.error('PATCH /api/bookings/:id/payment-cancel failed', { bookingId: req.params.id, code: err.code, message: err.message });
        res.status(500).json({ message: 'Payment cancellation failed' });
    } finally {
        connection.release();
    }
});

app.patch('/api/bookings/:id/status', async (req, res) => {
    const { status, hostId } = req.body;
    if (!['pending', 'approved', 'payment_pending', 'confirmed', 'cancelled', 'refund_requested', 'refunded', 'completed', 'rejected'].includes(status)) return res.status(400).json({ message: 'Invalid booking status' });
    const connection = await db.getConnection();
    let lockAcquired = false;
    let lockName = '';
    try {
        await connection.beginTransaction();
        const [[booking]] = await connection.query(
            `SELECT bookings.*, listings.host_id, listings.title
             FROM bookings JOIN listings ON listings.id = bookings.listing_id
             WHERE bookings.id = ?
             FOR UPDATE`,
            [req.params.id]
        );
        if (!booking) {
            await connection.rollback();
            return res.status(404).json({ message: 'Booking not found' });
        }
        if (hostId && Number(hostId) !== Number(booking.host_id)) {
            await connection.rollback();
            return res.status(403).json({ message: 'Only the host can update this booking' });
        }
        if (['approved', 'payment_pending', 'confirmed'].includes(status)) {
            lockName = `booking:${booking.listing_id}`;
            const [[lockResult]] = await connection.query('SELECT GET_LOCK(?, 10) AS locked', [lockName]);
            lockAcquired = Number(lockResult.locked) === 1;
            if (!lockAcquired) {
                await connection.rollback();
                return res.status(423).json({ message: 'Booking is busy, please try again' });
            }
            const [overlaps] = await connection.query(
                `SELECT id FROM bookings
                 WHERE listing_id = ?
                 AND id <> ?
                 AND status IN (${BLOCKING_STATUS_SQL})
                 AND check_in < ?
                 AND check_out > ?
                 LIMIT 1
                 FOR UPDATE`,
                [booking.listing_id, booking.id, booking.check_out, booking.check_in]
            );
            if (overlaps.length) {
                await connection.rollback();
                return res.status(409).json({ message: 'These dates are already booked.' });
            }
        }
        const nextStatus = status === 'approved' ? 'payment_pending' : status;
        if (['cancelled', 'rejected', 'refunded'].includes(nextStatus)) {
            await releaseBookingDateHolds(connection, req.params.id);
        }
        await connection.query('UPDATE bookings SET status = ? WHERE id = ?', [nextStatus, req.params.id]);
        await createNotification({
            userId: booking.guest_id,
            type: 'booking_update',
            title: `Booking ${nextStatus}`,
            body: `${booking.title} booking status is ${nextStatus}.`,
            bookingId: req.params.id,
            listingId: booking.listing_id
        }, connection);
        await connection.commit();
        res.json({ message: 'Booking status updated' });
    } catch (err) {
        await connection.rollback();
        console.error('PATCH /api/bookings/:id/status failed', { bookingId: req.params.id, code: err.code, message: err.message });
        res.status(500).json({ message: 'Booking status update failed' });
    } finally {
        if (lockAcquired) await connection.query('SELECT RELEASE_LOCK(?)', [lockName]).catch(() => {});
        connection.release();
    }
});

app.get('/api/bookings/:id/refund-preview', async (req, res) => {
    const [[booking]] = await db.query('SELECT * FROM bookings WHERE id = ?', [req.params.id]);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    res.json(getRefundPolicy(booking.check_in, booking.total_price));
});

app.post('/api/bookings/:id/cancel', async (req, res) => {
    const { userId, reason } = req.body;
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [[booking]] = await connection.query(
            `SELECT bookings.*, listings.host_id, listings.title
             FROM bookings JOIN listings ON listings.id = bookings.listing_id
             WHERE bookings.id = ?
             FOR UPDATE`,
            [req.params.id]
        );
        if (!booking) {
            await connection.rollback();
            return res.status(404).json({ message: 'Booking not found' });
        }
        if (Number(booking.guest_id) !== Number(userId)) {
            await connection.rollback();
            return res.status(403).json({ message: 'Only the guest can request cancellation' });
        }
        if (!['confirmed', 'refund_requested'].includes(booking.status)) {
            await connection.rollback();
            return res.status(400).json({ message: 'This booking cannot be cancelled' });
        }
        const policy = getRefundPolicy(booking.check_in, booking.total_price);
        const [refund] = await connection.query(
            `INSERT INTO refund_requests (booking_id, requester_id, host_id, reason, policy_type, refund_percent, refund_amount)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [booking.id, userId, booking.host_id, reason || '', policy.type, policy.percent, policy.amount]
        );
        await connection.query("UPDATE bookings SET status = 'refund_requested', cancelled_at = CURRENT_TIMESTAMP WHERE id = ?", [booking.id]);
        await createNotification({
            userId: booking.host_id,
            type: 'refund_update',
            title: 'Refund requested',
            body: `${booking.title} has a ${policy.type} refund request for INR ${policy.amount}.`,
            bookingId: booking.id,
            listingId: booking.listing_id
        }, connection);
        await connection.commit();
        res.status(201).json({ message: 'Cancellation/refund requested', refundRequestId: refund.insertId, policy });
    } catch (err) {
        await connection.rollback();
        res.status(500).json({ message: 'Cancellation failed' });
    } finally {
        connection.release();
    }
});

app.patch('/api/refunds/:id/status', async (req, res) => {
    const { hostId, status, note } = req.body;
    if (!['approved', 'rejected', 'refunded'].includes(status)) return res.status(400).json({ message: 'Invalid refund status' });
    const [[refund]] = await db.query(
        `SELECT refund_requests.*, bookings.guest_id, bookings.listing_id, bookings.check_in, bookings.check_out, listings.title
         FROM refund_requests
         JOIN bookings ON bookings.id = refund_requests.booking_id
         JOIN listings ON listings.id = bookings.listing_id
         WHERE refund_requests.id = ?`,
        [req.params.id]
    );
    if (!refund) return res.status(404).json({ message: 'Refund request not found' });
    if (Number(refund.host_id) !== Number(hostId)) return res.status(403).json({ message: 'Only the host can update this refund' });
    await db.query('UPDATE refund_requests SET status = ?, host_note = ? WHERE id = ?', [status, note || null, req.params.id]);
    if (status === 'refunded') {
        await db.query("UPDATE bookings SET status = 'refunded' WHERE id = ?", [refund.booking_id]);
        await db.query('DELETE FROM booking_dates WHERE booking_id = ?', [refund.booking_id]);
    } else if (status === 'rejected') {
        await db.query("UPDATE bookings SET status = 'confirmed', cancelled_at = NULL WHERE id = ?", [refund.booking_id]);
        await db.query(
            'INSERT IGNORE INTO booking_dates (booking_id, listing_id, booked_date) VALUES ?',
            [enumerateDates(refund.check_in, refund.check_out).map((date) => [refund.booking_id, refund.listing_id, date])]
        );
    }
    await createNotification({
        userId: refund.guest_id,
        type: 'refund_update',
        title: `Refund ${status}`,
        body: `${refund.title} refund request is ${status}.`,
        bookingId: refund.booking_id,
        listingId: refund.listing_id
    });
    res.json({ message: 'Refund updated' });
});

app.post('/api/negotiations', async (req, res) => {
    const { listingId, guestId, offeredPrice, message } = req.body;
    if (!listingId || !guestId || !offeredPrice) return res.status(400).json({ message: 'Listing, guest and offer price are required' });
    const [[listing]] = await db.query('SELECT host_id, title FROM listings WHERE id = ?', [listingId]);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });
    const [result] = await db.query(
        'INSERT INTO negotiations (listing_id, guest_id, host_id, offered_price, current_price, last_offer_by) VALUES (?, ?, ?, ?, ?, ?)',
        [listingId, guestId, listing.host_id, offeredPrice, offeredPrice, guestId]
    );
    await db.query('INSERT INTO chat_messages (negotiation_id, sender_id, message) VALUES (?, ?, ?)', [
        result.insertId,
        guestId,
        message || `Offer submitted for ₹${offeredPrice}`
    ]);
    await createNotification({
        userId: listing.host_id,
        type: 'negotiation_update',
        title: 'New offer received',
        body: `${listing.title} received a custom offer of INR ${offeredPrice}.`,
        negotiationId: result.insertId,
        listingId
    });
    res.status(201).json({ message: 'Offer submitted', id: result.insertId });
});

app.get('/api/negotiations', async (req, res) => {
    const { userId, hostId } = req.query;
    const params = [];
    const filters = [];
    if (userId) {
        filters.push('negotiations.guest_id = ?');
        params.push(userId);
    }
    if (hostId) {
        filters.push('negotiations.host_id = ?');
        params.push(hostId);
    }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    const [rows] = await db.query(
        `SELECT negotiations.*, listings.title AS listing_title, listings.city, listings.base_price, guests.name AS guest_name, hosts.name AS host_name
         FROM negotiations
         JOIN listings ON listings.id = negotiations.listing_id
         JOIN users guests ON guests.id = negotiations.guest_id
         JOIN users hosts ON hosts.id = negotiations.host_id
         ${where}
         ORDER BY negotiations.updated_at DESC`,
        params
    );
    res.json(rows);
});

app.get('/api/negotiations/:id/messages', async (req, res) => {
    const [rows] = await db.query(
        `SELECT chat_messages.*, users.name AS sender_name, users.role AS sender_role
         FROM chat_messages JOIN users ON users.id = chat_messages.sender_id
         WHERE negotiation_id = ?
         ORDER BY chat_messages.created_at`,
        [req.params.id]
    );
    res.json(rows);
});

app.post('/api/negotiations/:id/messages', async (req, res) => {
    const { senderId, message, offerPrice } = req.body;
    if (!senderId || (!message && !offerPrice)) return res.status(400).json({ message: 'Sender and message or offer are required' });
    const [[thread]] = await db.query(
        `SELECT negotiations.*, listings.title AS listing_title
         FROM negotiations JOIN listings ON listings.id = negotiations.listing_id
         WHERE negotiations.id = ?`,
        [req.params.id]
    );
    if (!thread) return res.status(404).json({ message: 'Negotiation not found' });
    const recipientId = Number(senderId) === Number(thread.guest_id) ? thread.host_id : thread.guest_id;
    const messageType = offerPrice ? 'offer' : 'message';
    const body = message || `Counter offer submitted for INR ${offerPrice}`;
    await db.query('INSERT INTO chat_messages (negotiation_id, sender_id, message, offer_price, message_type) VALUES (?, ?, ?, ?, ?)', [
        req.params.id,
        senderId,
        body,
        offerPrice || null,
        messageType
    ]);
    if (offerPrice) {
        await db.query(
            "UPDATE negotiations SET current_price = ?, last_offer_by = ?, status = 'pending', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
            [offerPrice, senderId, req.params.id]
        );
    } else {
        await db.query('UPDATE negotiations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [req.params.id]);
    }
    await createNotification({
        userId: recipientId,
        type: messageType === 'offer' ? 'negotiation_update' : 'message',
        title: messageType === 'offer' ? 'Negotiation offer updated' : 'New message',
        body: messageType === 'offer' ? `${thread.listing_title} has a new offer of INR ${offerPrice}.` : `New message about ${thread.listing_title}.`,
        negotiationId: req.params.id,
        listingId: thread.listing_id
    });
    res.status(201).json({ message: 'Message sent' });
});

app.patch('/api/negotiations/:id/status', async (req, res) => {
    const { status, senderId } = req.body;
    if (!['accepted', 'rejected', 'pending'].includes(status)) return res.status(400).json({ message: 'Invalid status' });
    const [[thread]] = await db.query('SELECT * FROM negotiations WHERE id = ?', [req.params.id]);
    if (!thread) return res.status(404).json({ message: 'Negotiation not found' });
    await db.query('UPDATE negotiations SET status = ? WHERE id = ?', [status, req.params.id]);
    if (senderId) {
        await db.query('INSERT INTO chat_messages (negotiation_id, sender_id, message, message_type) VALUES (?, ?, ?, ?)', [
            req.params.id,
            senderId,
            `Offer ${status}`,
            'status'
        ]);
    }
    const recipientId = Number(senderId) === Number(thread.guest_id) ? thread.host_id : thread.guest_id;
    await createNotification({
        userId: recipientId,
        type: 'negotiation_update',
        title: `Offer ${status}`,
        body: `A negotiation was ${status}.`,
        negotiationId: req.params.id,
        listingId: thread.listing_id
    });
    res.json({ message: 'Negotiation updated' });
});

app.get('/api/notifications', async (req, res) => {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ message: 'User is required' });
    try {
        const [rows] = await db.query(
            `SELECT * FROM notifications
             WHERE user_id = ?
             ORDER BY created_at DESC
             LIMIT 30`,
            [userId]
        );
        res.json(rows);
    } catch (err) {
        if (err.code === 'ER_NO_SUCH_TABLE') return res.json([]);
        res.status(500).json({ message: 'Notifications could not be loaded' });
    }
});

app.patch('/api/notifications/:id/read', async (req, res) => {
    const { userId } = req.body;
    await db.query('UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?', [req.params.id, userId]);
    res.json({ message: 'Notification marked as read' });
});

app.patch('/api/profile/:id/theme', async (req, res) => {
    const theme = req.body.theme === 'dark' ? 'dark' : 'light';
    await db.query('UPDATE users SET theme_preference = ? WHERE id = ?', [theme, req.params.id]);
    res.json({ message: 'Theme preference saved', theme });
});

app.patch('/api/host/:id/verification-profile', async (req, res) => {
    const { phone, bio, governmentIdProof, phoneVerified, addressVerified } = req.body;
    const profileCompleted = Boolean(phone && bio && governmentIdProof && phoneVerified && addressVerified);
    const status = profileCompleted ? 'under_review' : 'pending';
    await db.query(
        `UPDATE users
         SET phone = ?, bio = ?, government_id_proof = ?, phone_verified = ?, address_verified = ?, profile_completed = ?, host_verification_status = ?, host_verification_note = NULL
         WHERE id = ? AND role = 'host'`,
        [phone || null, bio || null, governmentIdProof || null, Boolean(phoneVerified), Boolean(addressVerified), profileCompleted, status, req.params.id]
    );
    await createNotification({
        userId: req.params.id,
        type: 'host_verification',
        title: 'Host verification submitted',
        body: profileCompleted ? 'Your host profile is under review.' : 'Complete all host verification fields to submit for review.'
    });
    res.json({ message: 'Host verification profile saved', status });
});

app.patch('/api/host/:id/verification-status', async (req, res) => {
    const { status, note } = req.body;
    if (!['pending', 'under_review', 'verified', 'rejected'].includes(status)) return res.status(400).json({ message: 'Invalid host verification status' });
    await db.query('UPDATE users SET host_verification_status = ?, host_verification_note = ? WHERE id = ? AND role = ?', [status, note || null, req.params.id, 'host']);
    await createNotification({
        userId: req.params.id,
        type: 'host_verification',
        title: `Host verification ${status}`,
        body: `Your host verification status is ${status}.${note ? ` ${note}` : ''}`
    });
    res.json({ message: 'Host verification status updated' });
});

app.patch('/api/listings/:id/verification', async (req, res) => {
    const { status, note } = req.body;
    if (!['pending', 'under_review', 'verified', 'rejected'].includes(status)) return res.status(400).json({ message: 'Invalid verification status' });
    const [[listing]] = await db.query('SELECT host_id, title FROM listings WHERE id = ?', [req.params.id]);
    if (!listing) return res.status(404).json({ message: 'Listing not found' });
    await db.query(
        `UPDATE listings
         SET verification_status = ?, verification_note = ?, verified_at = IF(? = 'verified', CURRENT_TIMESTAMP, NULL)
         WHERE id = ?`,
        [status, note || null, status, req.params.id]
    );
    await createNotification({
        userId: listing.host_id,
        type: 'listing_verification',
        title: status === 'verified' ? 'Listing verified' : status === 'rejected' ? 'Listing rejected' : 'Listing pending verification',
        body: `${listing.title} is now ${status}.${note ? ` ${note}` : ''}`,
        listingId: req.params.id
    });
    res.json({ message: 'Verification updated' });
});

app.post('/api/reviews', async (req, res) => {
    const { listingId, bookingId, userId, rating, comment } = req.body;
    if (!listingId || !userId || !rating) return res.status(400).json({ message: 'Listing, user and rating are required' });
    const [result] = await db.query(
        'INSERT INTO reviews (listing_id, booking_id, user_id, rating, comment) VALUES (?, ?, ?, ?, ?)',
        [listingId, bookingId || null, userId, rating, comment || '']
    );
    await refreshListingRating(listingId);
    res.status(201).json({ message: 'Review saved', id: result.insertId });
});

app.get('/api/profile/:id', async (req, res) => {
    const [[user]] = await db.query('SELECT id, name, email, role, phone, bio, theme_preference, created_at FROM users WHERE id = ?', [req.params.id]);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const [bookings] = await db.query(
        `SELECT bookings.*, listings.title, listings.city, listings.image_url
         FROM bookings JOIN listings ON listings.id = bookings.listing_id
         WHERE bookings.guest_id = ?
         ORDER BY bookings.check_in DESC`,
        [req.params.id]
    );
    const [reviews] = await db.query(
        `SELECT reviews.*, listings.title
         FROM reviews JOIN listings ON listings.id = reviews.listing_id
         WHERE reviews.user_id = ?
         ORDER BY reviews.created_at DESC`,
        [req.params.id]
    );
    const [properties] = await db.query('SELECT * FROM listings WHERE host_id = ? ORDER BY created_at DESC', [req.params.id]);
    const [hostBookings] = await db.query(
        `SELECT bookings.*, listings.title, listings.city, users.name AS guest_name, users.email AS guest_email, users.phone AS guest_phone
         FROM bookings JOIN listings ON listings.id = bookings.listing_id JOIN users ON users.id = bookings.guest_id
         WHERE listings.host_id = ?
         ORDER BY bookings.created_at DESC`,
        [req.params.id]
    );
    const [[earnings]] = await db.query(
        `SELECT COALESCE(SUM(bookings.total_price), 0) AS total
         FROM bookings JOIN listings ON listings.id = bookings.listing_id
         WHERE listings.host_id = ? AND bookings.status IN ('payment_pending', 'confirmed', 'completed', 'refund_requested')`,
        [req.params.id]
    );
    const [refunds] = await db.query(
        `SELECT refund_requests.*, bookings.check_in, bookings.check_out, listings.title, users.name AS guest_name
         FROM refund_requests
         JOIN bookings ON bookings.id = refund_requests.booking_id
         JOIN listings ON listings.id = bookings.listing_id
         JOIN users ON users.id = refund_requests.requester_id
         WHERE listings.host_id = ? OR refund_requests.requester_id = ?
         ORDER BY refund_requests.created_at DESC`,
        [req.params.id, req.params.id]
    );
    res.json({ user, bookings, reviews, properties, hostBookings, refunds, earnings: Number(earnings.total || 0) });
});

app.get('/api/host/:id/dashboard', async (req, res) => {
    const [[host]] = await db.query('SELECT id, name, email, phone, bio, government_id_proof, phone_verified, address_verified, profile_completed, host_verification_status, host_verification_note FROM users WHERE id = ?', [req.params.id]);
    const [properties] = await db.query('SELECT * FROM listings WHERE host_id = ? ORDER BY created_at DESC', [req.params.id]);
    const hydrated = await hydrateListings(properties);
    const [bookings] = await db.query(
        `SELECT bookings.*, listings.title, listings.city, users.name AS guest_name, users.email AS guest_email, users.phone AS guest_phone
         FROM bookings JOIN listings ON listings.id = bookings.listing_id JOIN users ON users.id = bookings.guest_id
         WHERE listings.host_id = ?
         ORDER BY bookings.created_at DESC`,
        [req.params.id]
    );
    const [negotiations] = await db.query(
        `SELECT negotiations.*, listings.title AS listing_title, listings.base_price, users.name AS guest_name
         FROM negotiations JOIN listings ON listings.id = negotiations.listing_id JOIN users ON users.id = negotiations.guest_id
         WHERE negotiations.host_id = ?
         ORDER BY negotiations.updated_at DESC`,
        [req.params.id]
    );
    const [[earnings]] = await db.query(
        `SELECT COALESCE(SUM(bookings.total_price), 0) AS total
         FROM bookings JOIN listings ON listings.id = bookings.listing_id
         WHERE listings.host_id = ? AND bookings.status IN ('payment_pending', 'confirmed', 'completed', 'refund_requested')`,
        [req.params.id]
    );
    const [refunds] = await db.query(
        `SELECT refund_requests.*, bookings.check_in, bookings.check_out, listings.title, users.name AS guest_name
         FROM refund_requests
         JOIN bookings ON bookings.id = refund_requests.booking_id
         JOIN listings ON listings.id = bookings.listing_id
         JOIN users ON users.id = refund_requests.requester_id
         WHERE listings.host_id = ?
         ORDER BY refund_requests.created_at DESC`,
        [req.params.id]
    );
    const [occupancy] = await db.query(
        `SELECT bookings.id, bookings.check_in, bookings.check_out, bookings.status, listings.title, listings.id AS listing_id
         FROM bookings JOIN listings ON listings.id = bookings.listing_id
         WHERE listings.host_id = ? AND bookings.status IN (${BLOCKING_STATUS_SQL})
         ORDER BY bookings.check_in`,
        [req.params.id]
    );
    res.json({ host, properties: hydrated, bookings, negotiations, refunds, occupancy, earnings: Number(earnings.total || 0) });
});

async function start() {
    try {
        await initializeDatabase();
        const port = process.env.PORT || 5000;
        app.listen(port, () => {
            console.log(`Backend live on port ${port}`);
            console.log(`Connected to MySQL database "${config.database}"`);
        });
    } catch (err) {
        console.error('Failed to connect to MySQL. Check backend/.env and make sure MySQL is running.');
        console.error(err.message);
        process.exit(1);
    }
}

start();
