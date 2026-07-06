-- ============================================================
-- Twahir Real Estate Platform — Lean v1 Dev Seed Data
-- ============================================================

-- 1. Seed organization
INSERT INTO organizations (id, name, slug, subscription_plan) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Twahir Realty', 'twahir-realty', 'pro');

-- 2. Seed locations
INSERT INTO locations (id, city, state, country, pincode, latitude, longitude) VALUES
  ('10000000-0000-0000-0000-000000000001', 'Mumbai', 'Maharashtra', 'India', '400001', 19.0760, 72.8777),
  ('10000000-0000-0000-0000-000000000002', 'Pune', 'Maharashtra', 'India', '411001', 18.5204, 73.8567),
  ('10000000-0000-0000-0000-000000000003', 'Bangalore', 'Karnataka', 'India', '560001', 12.9716, 77.5946),
  ('10000000-0000-0000-0000-000000000004', 'Delhi', 'Delhi', 'India', '110001', 28.6139, 77.2090),
  ('10000000-0000-0000-0000-000000000005', 'Chennai', 'Tamil Nadu', 'India', '600001', 13.0827, 80.2707);

-- NOTE: Users are seeded via Supabase Dashboard or Auth API.
-- The following are placeholder UUIDs matching test accounts
-- that you'd create manually in Supabase Auth.

-- After creating test auth users, insert their user records:
-- INSERT INTO users (id, organization_id, full_name, email, role) VALUES
--   ('<admin-auth-uid>', '00000000-0000-0000-0000-000000000001', 'Admin User', 'admin@twahir.com', 'admin'),
--   ('<agent-auth-uid>', '00000000-0000-0000-0000-000000000001', 'John Agent', 'agent@twahir.com', 'agent'),
--   ('<user-auth-uid>', '00000000-0000-0000-0000-000000000001', 'Jane Buyer', 'buyer@twahir.com', 'user');
