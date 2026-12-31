-- AgriConnect PostgreSQL Schema

CREATE TABLE IF NOT EXISTS regions (
  region_id SERIAL PRIMARY KEY,
  name_en VARCHAR(100) NOT NULL UNIQUE,
  name_am VARCHAR(100) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS zones (
  zone_id SERIAL PRIMARY KEY,
  region_id INT NOT NULL REFERENCES regions(region_id),
  name_en VARCHAR(100) NOT NULL,
  name_am VARCHAR(100) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS woredas (
  woreda_id SERIAL PRIMARY KEY,
  zone_id INT NOT NULL REFERENCES zones(zone_id),
  name_en VARCHAR(100) NOT NULL,
  name_am VARCHAR(100) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS categories (
  category_id SERIAL PRIMARY KEY,
  name_en VARCHAR(100) NOT NULL,
  name_am VARCHAR(100) NOT NULL,
  parent_id INT NULL REFERENCES categories(category_id),
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS units (
  unit_code VARCHAR(12) PRIMARY KEY,
  name_en VARCHAR(50) NOT NULL,
  name_am VARCHAR(50) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS users (
  user_id SERIAL PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  phone VARCHAR(13) NOT NULL UNIQUE,
  email VARCHAR(100) NULL UNIQUE,
  password_hash VARCHAR(255) NULL,
  ussd_pin_hash VARCHAR(255) NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('producer', 'buyer', 'admin')),
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected', 'suspended')),
  reject_reason VARCHAR(255) NULL,
  region_id INT NULL REFERENCES regions(region_id),
  zone_id INT NULL REFERENCES zones(zone_id),
  woreda_id INT NULL REFERENCES woredas(woreda_id),
  kebele VARCHAR(100) NULL,
  language VARCHAR(5) NOT NULL DEFAULT 'am' CHECK (language IN ('am', 'en')),
  email_notifications BOOLEAN NOT NULL DEFAULT FALSE,
  ussd_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  pin_attempts INT NOT NULL DEFAULT 0,
  pin_locked_until TIMESTAMP NULL,
  reset_token_hash VARCHAR(255) NULL,
  reset_expires_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS producer_profiles (
  profile_id SERIAL PRIMARY KEY,
  user_id INT NOT NULL UNIQUE REFERENCES users(user_id),
  organization_name VARCHAR(120),
  license_no VARCHAR(60),
  farm_type VARCHAR(40)
);

CREATE TABLE IF NOT EXISTS listings (
  listing_id SERIAL PRIMARY KEY,
  producer_id INT NOT NULL REFERENCES users(user_id),
  category_id INT NOT NULL REFERENCES categories(category_id),
  quantity DECIMAL(10,2) NOT NULL CHECK (quantity >= 0),
  unit_code VARCHAR(12) NOT NULL REFERENCES units(unit_code),
  grade VARCHAR(20),
  expected_price DECIMAL(10,2) NOT NULL,
  available_from DATE NOT NULL,
  available_until DATE NOT NULL,
  region_id INT NOT NULL REFERENCES regions(region_id),
  zone_id INT NULL REFERENCES zones(zone_id),
  woreda_id INT NULL REFERENCES woredas(woreda_id),
  location_text VARCHAR(200),
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'sold', 'expired', 'hidden', 'removed', 'deleted')),
  moderation_reason VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_listings_category_region_status
  ON listings (category_id, region_id, status);

CREATE TABLE IF NOT EXISTS listing_photos (
  photo_id SERIAL PRIMARY KEY,
  listing_id INT NOT NULL REFERENCES listings(listing_id),
  file_path VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS market_prices (
  price_id SERIAL PRIMARY KEY,
  category_id INT NOT NULL REFERENCES categories(category_id),
  region_id INT NOT NULL REFERENCES regions(region_id),
  market_name VARCHAR(100) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  unit_code VARCHAR(12) NOT NULL REFERENCES units(unit_code),
  price_date DATE NOT NULL,
  source VARCHAR(150) NOT NULL,
  entered_by INT NOT NULL REFERENCES users(user_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  notification_id BIGSERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(user_id),
  type VARCHAR(30) NOT NULL,
  message VARCHAR(255) NOT NULL,
  channel VARCHAR(10) NOT NULL DEFAULT 'in_app' CHECK (channel IN ('in_app', 'email')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inquiries (
  inquiry_id SERIAL PRIMARY KEY,
  listing_id INT NOT NULL REFERENCES listings(listing_id),
  buyer_id INT NOT NULL REFERENCES users(user_id),
  message TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS offers (
  offer_id SERIAL PRIMARY KEY,
  listing_id INT NOT NULL REFERENCES listings(listing_id),
  buyer_id INT NOT NULL REFERENCES users(user_id),
  created_by INT NOT NULL REFERENCES users(user_id),
  quantity DECIMAL(10,2) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  proposed_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'offered' CHECK (status IN ('offered', 'countered', 'accepted', 'rejected', 'cancelled')),
  ref_code CHAR(6) NOT NULL UNIQUE,
  parent_offer_id INT NULL REFERENCES offers(offer_id),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transactions (
  transaction_id SERIAL PRIMARY KEY,
  offer_id INT NOT NULL UNIQUE REFERENCES offers(offer_id),
  status VARCHAR(20) NOT NULL DEFAULT 'accepted' CHECK (status IN ('accepted', 'completed', 'cancelled')),
  completed_at TIMESTAMP NULL
);

CREATE TABLE IF NOT EXISTS ratings (
  rating_id SERIAL PRIMARY KEY,
  transaction_id INT NOT NULL REFERENCES transactions(transaction_id),
  rater_id INT NOT NULL REFERENCES users(user_id),
  score SMALLINT NOT NULL CHECK (score BETWEEN 1 AND 5),
  comment VARCHAR(500),
  UNIQUE (transaction_id, rater_id)
);

CREATE TABLE IF NOT EXISTS delivery_arrangements (
  delivery_id SERIAL PRIMARY KEY,
  transaction_id INT NOT NULL UNIQUE REFERENCES transactions(transaction_id),
  method VARCHAR(30) NOT NULL,
  delivery_location VARCHAR(200) NOT NULL,
  planned_date DATE NOT NULL,
  note VARCHAR(500),
  issue_note VARCHAR(500),
  status VARCHAR(20) NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'ready', 'in_transit', 'delivered', 'received', 'issue_reported')),
  updated_by INT NOT NULL REFERENCES users(user_id),
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE OR REPLACE FUNCTION set_delivery_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_delivery_updated_at ON delivery_arrangements;
CREATE TRIGGER trg_delivery_updated_at
  BEFORE UPDATE ON delivery_arrangements
  FOR EACH ROW
  EXECUTE FUNCTION set_delivery_updated_at();

CREATE TABLE IF NOT EXISTS favorites (
  favorite_id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(user_id),
  listing_id INT NOT NULL REFERENCES listings(listing_id),
  UNIQUE (user_id, listing_id)
);

CREATE TABLE IF NOT EXISTS subscriptions (
  subscription_id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(user_id),
  category_id INT NOT NULL REFERENCES categories(category_id),
  region_id INT NOT NULL REFERENCES regions(region_id),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (user_id, category_id, region_id)
);

CREATE TABLE IF NOT EXISTS ussd_sessions (
  session_id VARCHAR(64) PRIMARY KEY,
  user_id INT NULL REFERENCES users(user_id),
  phone VARCHAR(13) NOT NULL,
  menu_state VARCHAR(50) NOT NULL DEFAULT 'main',
  started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at TIMESTAMP NULL,
  outcome VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (outcome IN ('open', 'completed', 'failed', 'expired')),
  action_summary VARCHAR(100)
);

CREATE INDEX IF NOT EXISTS idx_ussd_sessions_phone_started
  ON ussd_sessions (phone, started_at);

CREATE TABLE IF NOT EXISTS audit_log (
  log_id BIGSERIAL PRIMARY KEY,
  admin_id INT NOT NULL REFERENCES users(user_id),
  action VARCHAR(80) NOT NULL,
  target VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
