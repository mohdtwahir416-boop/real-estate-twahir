-- ============================================================
-- Twahir Real Estate Platform — Lean v1 Schema
-- Migration 001: Initial schema
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- for text search

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE subscription_plan AS ENUM ('free', 'pro');
CREATE TYPE user_role AS ENUM ('admin', 'agent', 'user');
CREATE TYPE property_type AS ENUM ('apartment', 'villa', 'plot', 'commercial');
CREATE TYPE listing_type AS ENUM ('sale', 'rent');
CREATE TYPE property_status AS ENUM ('available', 'pending', 'sold', 'rented');
CREATE TYPE furnishing_status AS ENUM ('furnished', 'semi_furnished', 'unfurnished');
CREATE TYPE inquiry_status AS ENUM ('new', 'read', 'replied');

-- ============================================================
-- ORGANIZATIONS
-- ============================================================

CREATE TABLE organizations (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            TEXT NOT NULL,
  slug            TEXT NOT NULL UNIQUE,
  logo_url        TEXT,
  subscription_plan subscription_plan NOT NULL DEFAULT 'free',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- USERS (extends Supabase auth.users)
-- ============================================================

CREATE TABLE users (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  full_name       TEXT NOT NULL,
  email           TEXT NOT NULL UNIQUE,
  phone           TEXT,
  role            user_role NOT NULL DEFAULT 'user',
  avatar_url      TEXT,
  is_verified     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- AGENT PROFILES (1:1 with users where role = 'agent')
-- ============================================================

CREATE TABLE agent_profiles (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  license_no      TEXT,
  experience_years INT DEFAULT 0,
  bio             TEXT,
  rating          DECIMAL(3,2) DEFAULT 0.00,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- LOCATIONS
-- ============================================================

CREATE TABLE locations (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  city            TEXT NOT NULL,
  state           TEXT NOT NULL,
  country         TEXT NOT NULL DEFAULT 'India',
  pincode         TEXT,
  latitude        DECIMAL(10,7),
  longitude       DECIMAL(10,7),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PROPERTIES
-- ============================================================

CREATE TABLE properties (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  agent_id        UUID REFERENCES agent_profiles(id) ON DELETE SET NULL,
  title           TEXT NOT NULL,
  description     TEXT,
  property_type   property_type NOT NULL,
  listing_type    listing_type NOT NULL,
  status          property_status NOT NULL DEFAULT 'pending',
  price           DECIMAL(15,2) NOT NULL,
  bedrooms        INT,
  bathrooms       INT,
  area_sqft       DECIMAL(10,2),
  furnishing      furnishing_status,
  location_id     UUID REFERENCES locations(id) ON DELETE SET NULL,
  amenities       TEXT[] DEFAULT '{}',
  year_built      INT,
  floor_number    INT,
  total_floors    INT,
  parking_spaces  INT DEFAULT 0,
  is_featured     BOOLEAN DEFAULT FALSE,
  view_count      INT DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PROPERTY IMAGES
-- ============================================================

CREATE TABLE property_images (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id     UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  image_url       TEXT NOT NULL,
  cloudinary_id   TEXT,
  is_primary      BOOLEAN DEFAULT FALSE,
  display_order   INT DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- FAVORITES
-- ============================================================

CREATE TABLE favorites (
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  property_id     UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, property_id)
);

-- ============================================================
-- INQUIRIES
-- ============================================================

CREATE TABLE inquiries (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  property_id     UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  agent_id        UUID REFERENCES agent_profiles(id) ON DELETE SET NULL,
  message         TEXT NOT NULL,
  status          inquiry_status NOT NULL DEFAULT 'new',
  reply           TEXT,
  replied_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================

CREATE TABLE notifications (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  message         TEXT NOT NULL,
  type            TEXT NOT NULL DEFAULT 'info', -- 'info' | 'success' | 'warning' | 'inquiry' | 'approval'
  link            TEXT,
  is_read         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PROPERTY VIEWS (analytics)
-- ============================================================

CREATE TABLE property_views (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id     UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  ip_address      TEXT,
  viewed_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- AUDIT LOGS (admin actions)
-- ============================================================

CREATE TABLE audit_logs (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action          TEXT NOT NULL,
  target_table    TEXT,
  target_id       UUID,
  details         JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================

-- Properties
CREATE INDEX idx_properties_type_status_price ON properties (property_type, status, price);
CREATE INDEX idx_properties_agent_status ON properties (agent_id, status);
CREATE INDEX idx_properties_org ON properties (organization_id);
CREATE INDEX idx_properties_listing_type ON properties (listing_type);
CREATE INDEX idx_properties_featured ON properties (is_featured) WHERE is_featured = TRUE;
CREATE INDEX idx_properties_created_at ON properties (created_at DESC);

-- Locations
CREATE INDEX idx_locations_city_state ON locations (city, state);
CREATE INDEX idx_locations_city_trgm ON locations USING GIN (city gin_trgm_ops);

-- Favorites / Inquiries
CREATE INDEX idx_favorites_user ON favorites (user_id);
CREATE INDEX idx_favorites_property ON favorites (property_id);
CREATE INDEX idx_inquiries_agent ON inquiries (agent_id, status);
CREATE INDEX idx_inquiries_property ON inquiries (property_id);
CREATE INDEX idx_inquiries_user ON inquiries (user_id);

-- Notifications
CREATE INDEX idx_notifications_user_unread ON notifications (user_id, is_read) WHERE is_read = FALSE;

-- Views
CREATE INDEX idx_property_views_property ON property_views (property_id, viewed_at);

-- ============================================================
-- TRIGGERS
-- ============================================================

-- Auto-update updated_at on properties
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_properties_updated_at
  BEFORE UPDATE ON properties
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Auto-increment view_count on properties when property_views inserted
CREATE OR REPLACE FUNCTION increment_view_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE properties SET view_count = view_count + 1 WHERE id = NEW.property_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_increment_view_count
  AFTER INSERT ON property_views
  FOR EACH ROW EXECUTE FUNCTION increment_view_count();
