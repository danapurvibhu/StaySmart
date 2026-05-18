CREATE DATABASE airbnb_clone;
USE airbnb_clone;

-- 1. Users (Hosts and Guests)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('guest', 'host') DEFAULT 'guest'
);

-- 2. Listings (The Properties)
CREATE TABLE listings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    host_id INT,
    title VARCHAR(255),
    description TEXT,
    base_price DECIMAL(10,2),
    location VARCHAR(255),
    image_url VARCHAR(255),
    FOREIGN KEY (host_id) REFERENCES users(id)
);

-- 3. Bookings (The actual stays)
CREATE TABLE bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    listing_id INT,
    guest_id INT,
    check_in DATE,
    check_out DATE,
    final_price DECIMAL(10,2),
    FOREIGN KEY (listing_id) REFERENCES listings(id),
    FOREIGN KEY (guest_id) REFERENCES users(id)
);

-- 4. Negotiations (The core innovation)
CREATE TABLE negotiations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    listing_id INT,
    guest_id INT,
    offered_price DECIMAL(10,2),
    status ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (listing_id) REFERENCES listings(id),
    FOREIGN KEY (guest_id) REFERENCES users(id)
);

-- 5. Reviews
CREATE TABLE reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    listing_id INT,
    user_id INT,
    rating INT CHECK (rating <= 5),
    comment TEXT,
    FOREIGN KEY (listing_id) REFERENCES listings(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 6. Amenities
CREATE TABLE amenities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    listing_id INT,
    name VARCHAR(50),
    icon_type VARCHAR(50),
    FOREIGN KEY (listing_id) REFERENCES listings(id)
);