SET NAMES utf8mb4;
CREATE TABLE regions (region_id INT AUTO_INCREMENT PRIMARY KEY, name_en VARCHAR(100) NOT NULL UNIQUE, name_am VARCHAR(100) NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE);
CREATE TABLE zones (zone_id INT AUTO_INCREMENT PRIMARY KEY, region_id INT NOT NULL, name_en VARCHAR(100) NOT NULL, name_am VARCHAR(100) NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE, FOREIGN KEY (region_id) REFERENCES regions(region_id));
CREATE TABLE woredas (woreda_id INT AUTO_INCREMENT PRIMARY KEY, zone_id INT NOT NULL, name_en VARCHAR(100) NOT NULL, name_am VARCHAR(100) NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE, FOREIGN KEY (zone_id) REFERENCES zones(zone_id));
CREATE TABLE categories (category_id INT AUTO_INCREMENT PRIMARY KEY, name_en VARCHAR(100) NOT NULL, name_am VARCHAR(100) NOT NULL, parent_id INT NULL, active BOOLEAN NOT NULL DEFAULT TRUE, FOREIGN KEY (parent_id) REFERENCES categories(category_id));
CREATE TABLE units (unit_code VARCHAR(12) PRIMARY KEY, name_en VARCHAR(50) NOT NULL, name_am VARCHAR(50) NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE);

CREATE TABLE users (user_id INT AUTO_INCREMENT PRIMARY KEY, full_name VARCHAR(100) NOT NULL, phone VARCHAR(13) NOT NULL UNIQUE, email VARCHAR(100) NULL UNIQUE,
 password_hash VARCHAR(255) NULL, ussd_pin_hash VARCHAR(255) NULL, role ENUM('producer','buyer','admin') NOT NULL,
 status ENUM('pending','verified','rejected','suspended') NOT NULL DEFAULT 'pending', reject_reason VARCHAR(255) NULL,
 region_id INT NULL, zone_id INT NULL, woreda_id INT NULL, kebele VARCHAR(100) NULL,
 language ENUM('am','en') NOT NULL DEFAULT 'am', email_notifications BOOLEAN NOT NULL DEFAULT FALSE, ussd_enabled BOOLEAN NOT NULL DEFAULT TRUE,
 pin_attempts INT NOT NULL DEFAULT 0, pin_locked_until DATETIME NULL, reset_token_hash VARCHAR(255) NULL, reset_expires_at DATETIME NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (region_id) REFERENCES regions(region_id), FOREIGN KEY (zone_id) REFERENCES zones(zone_id), FOREIGN KEY (woreda_id) REFERENCES woredas(woreda_id));
CREATE TABLE producer_profiles (profile_id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL UNIQUE, organization_name VARCHAR(120), license_no VARCHAR(60), farm_type VARCHAR(40), FOREIGN KEY (user_id) REFERENCES users(user_id));

CREATE TABLE listings (listing_id INT AUTO_INCREMENT PRIMARY KEY, producer_id INT NOT NULL, category_id INT NOT NULL, quantity DECIMAL(10,2) NOT NULL CHECK (quantity >= 0), unit_code VARCHAR(12) NOT NULL,
 grade VARCHAR(20), expected_price DECIMAL(10,2) NOT NULL, available_from DATE NOT NULL, available_until DATE NOT NULL,
 region_id INT NOT NULL, zone_id INT NULL, woreda_id INT NULL, location_text VARCHAR(200),
 status ENUM('pending','active','sold','expired','hidden','removed','deleted') NOT NULL DEFAULT 'pending', moderation_reason VARCHAR(255) NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (producer_id) REFERENCES users(user_id), FOREIGN KEY (category_id) REFERENCES categories(category_id), FOREIGN KEY (unit_code) REFERENCES units(unit_code),
 FOREIGN KEY (region_id) REFERENCES regions(region_id), FOREIGN KEY (zone_id) REFERENCES zones(zone_id), FOREIGN KEY (woreda_id) REFERENCES woredas(woreda_id),
 INDEX (category_id, region_id, status));
CREATE TABLE listing_photos (photo_id INT AUTO_INCREMENT PRIMARY KEY, listing_id INT NOT NULL, file_path VARCHAR(255) NOT NULL, FOREIGN KEY (listing_id) REFERENCES listings(listing_id));

CREATE TABLE market_prices (price_id INT AUTO_INCREMENT PRIMARY KEY, category_id INT NOT NULL, region_id INT NOT NULL, market_name VARCHAR(100) NOT NULL, price DECIMAL(10,2) NOT NULL, unit_code VARCHAR(12) NOT NULL, price_date DATE NOT NULL, source VARCHAR(150) NOT NULL, entered_by INT NOT NULL,
 FOREIGN KEY (category_id) REFERENCES categories(category_id), FOREIGN KEY (region_id) REFERENCES regions(region_id), FOREIGN KEY (unit_code) REFERENCES units(unit_code), FOREIGN KEY (entered_by) REFERENCES users(user_id));
CREATE TABLE notifications (notification_id BIGINT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, type VARCHAR(30) NOT NULL, message VARCHAR(255) NOT NULL, channel ENUM('in_app','email') NOT NULL DEFAULT 'in_app', is_read BOOLEAN NOT NULL DEFAULT FALSE, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(user_id));

CREATE TABLE inquiries (inquiry_id INT AUTO_INCREMENT PRIMARY KEY, listing_id INT NOT NULL, buyer_id INT NOT NULL, message TEXT NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (listing_id) REFERENCES listings(listing_id), FOREIGN KEY (buyer_id) REFERENCES users(user_id));
CREATE TABLE offers (offer_id INT AUTO_INCREMENT PRIMARY KEY, listing_id INT NOT NULL, buyer_id INT NOT NULL, created_by INT NOT NULL, quantity DECIMAL(10,2) NOT NULL, price DECIMAL(10,2) NOT NULL, proposed_date DATE NOT NULL,
 status ENUM('offered','countered','accepted','rejected','cancelled') NOT NULL DEFAULT 'offered', ref_code CHAR(6) NOT NULL UNIQUE, parent_offer_id INT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (listing_id) REFERENCES listings(listing_id), FOREIGN KEY (buyer_id) REFERENCES users(user_id), FOREIGN KEY (created_by) REFERENCES users(user_id), FOREIGN KEY (parent_offer_id) REFERENCES offers(offer_id));
CREATE TABLE transactions (transaction_id INT AUTO_INCREMENT PRIMARY KEY, offer_id INT NOT NULL UNIQUE, status ENUM('accepted','completed','cancelled') NOT NULL DEFAULT 'accepted', completed_at DATETIME NULL, FOREIGN KEY (offer_id) REFERENCES offers(offer_id));
CREATE TABLE ratings (rating_id INT AUTO_INCREMENT PRIMARY KEY, transaction_id INT NOT NULL, rater_id INT NOT NULL, score TINYINT NOT NULL CHECK (score BETWEEN 1 AND 5), comment VARCHAR(500), UNIQUE (transaction_id, rater_id), FOREIGN KEY (transaction_id) REFERENCES transactions(transaction_id), FOREIGN KEY (rater_id) REFERENCES users(user_id));

CREATE TABLE delivery_arrangements (delivery_id INT AUTO_INCREMENT PRIMARY KEY, transaction_id INT NOT NULL UNIQUE, method VARCHAR(30) NOT NULL, delivery_location VARCHAR(200) NOT NULL, planned_date DATE NOT NULL, note VARCHAR(500), issue_note VARCHAR(500),
 status ENUM('planned','ready','in_transit','delivered','received','issue_reported') NOT NULL DEFAULT 'planned', updated_by INT NOT NULL, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY (transaction_id) REFERENCES transactions(transaction_id), FOREIGN KEY (updated_by) REFERENCES users(user_id));
CREATE TABLE favorites (favorite_id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, listing_id INT NOT NULL, UNIQUE (user_id, listing_id), FOREIGN KEY (user_id) REFERENCES users(user_id), FOREIGN KEY (listing_id) REFERENCES listings(listing_id));
CREATE TABLE subscriptions (subscription_id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, category_id INT NOT NULL, region_id INT NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE, UNIQUE (user_id, category_id, region_id), FOREIGN KEY (user_id) REFERENCES users(user_id), FOREIGN KEY (category_id) REFERENCES categories(category_id), FOREIGN KEY (region_id) REFERENCES regions(region_id));

CREATE TABLE ussd_sessions (session_id VARCHAR(64) PRIMARY KEY, user_id INT NULL, phone VARCHAR(13) NOT NULL, menu_state VARCHAR(50) NOT NULL DEFAULT 'main', started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, ended_at DATETIME NULL, outcome ENUM('open','completed','failed','expired') NOT NULL DEFAULT 'open', action_summary VARCHAR(100), FOREIGN KEY (user_id) REFERENCES users(user_id), INDEX (phone, started_at));
CREATE TABLE audit_log (log_id BIGINT AUTO_INCREMENT PRIMARY KEY, admin_id INT NOT NULL, action VARCHAR(80) NOT NULL, target VARCHAR(255) NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (admin_id) REFERENCES users(user_id));
