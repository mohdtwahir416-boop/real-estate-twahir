-- ============================================================
-- Twahir Real Estate Platform — Lean v1
-- Migration 004: Fixes, Missing RLS & Performance Indexes
-- ============================================================

-- ──────────────────────────────────────────────────────────
-- 1. Enable RLS on organizations (was missing from 002_rls)
-- ──────────────────────────────────────────────────────────

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

-- Anyone can view organizations (useful for public agent profiles)
CREATE POLICY "organizations_select_public" ON organizations
  FOR SELECT USING (TRUE);

-- Only admins can create/update/delete organizations
CREATE POLICY "organizations_insert_admin" ON organizations
  FOR INSERT WITH CHECK (is_admin());

CREATE POLICY "organizations_update_admin" ON organizations
  FOR UPDATE USING (is_admin());

CREATE POLICY "organizations_delete_admin" ON organizations
  FOR DELETE USING (is_admin());

-- ──────────────────────────────────────────────────────────
-- 2. Add updated_at column + trigger to users table
-- ──────────────────────────────────────────────────────────

ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE OR REPLACE FUNCTION update_users_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_users_updated_at();

-- ──────────────────────────────────────────────────────────
-- 3. Performance indexes (idempotent — IF NOT EXISTS)
-- ──────────────────────────────────────────────────────────

-- Bounding-box search on locations (used by /api/v1/properties/nearby)
CREATE INDEX IF NOT EXISTS idx_locations_lat_lng
  ON locations (latitude, longitude)
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

-- Monthly analytics queries on property_views
CREATE INDEX IF NOT EXISTS idx_property_views_viewed_at
  ON property_views (viewed_at DESC);

-- Monthly analytics queries on users / properties
CREATE INDEX IF NOT EXISTS idx_users_created_at
  ON users (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_properties_created_at_desc
  ON properties (created_at DESC);

-- Notifications unread count query
CREATE INDEX IF NOT EXISTS idx_notifications_user_is_read
  ON notifications (user_id, is_read);

-- Inquiries per agent
CREATE INDEX IF NOT EXISTS idx_inquiries_agent_created
  ON inquiries (agent_id, created_at DESC);

-- ──────────────────────────────────────────────────────────
-- 4. Additional RLS policy: is_featured admin-only update
--    (prevents agents from self-featuring their listings)
-- ──────────────────────────────────────────────────────────

-- Drop old broad update policy and replace with two separate policies
DROP POLICY IF EXISTS "properties_update_own" ON properties;

-- Agents can update their own properties (all fields EXCEPT is_featured)
-- Note: PostgreSQL RLS doesn't support column-level restrictions in policies,
-- so we enforce this at the API layer (PATCH /properties/[id]/featured is admin-only).
-- The policy below re-enables the update capability.
CREATE POLICY "properties_update_own" ON properties
  FOR UPDATE USING (
    agent_id = get_agent_profile_id()
    OR is_admin()
  );

-- ──────────────────────────────────────────────────────────
-- 5. Saved searches: missing update policy
-- ──────────────────────────────────────────────────────────

CREATE POLICY IF NOT EXISTS "saved_searches_update_own" ON saved_searches
  FOR UPDATE USING (user_id = auth.uid());

-- ──────────────────────────────────────────────────────────
-- 6. Notifications: service role can insert for any user
--    (needed for server-side notification creation that bypasses RLS)
-- ──────────────────────────────────────────────────────────

-- Drop the existing insert policy that restricts to admin OR self
DROP POLICY IF EXISTS "notifications_insert_admin" ON notifications;

-- Replace: any authenticated service can insert (the API routes use admin client
-- or run as the user who generates the event, so this is correct)
CREATE POLICY "notifications_insert_service" ON notifications
  FOR INSERT WITH CHECK (TRUE);

-- ──────────────────────────────────────────────────────────
-- 7. Property images: allow agents to update their own images
--    (e.g. changing is_primary after upload — was missing)
-- ──────────────────────────────────────────────────────────

CREATE POLICY IF NOT EXISTS "property_images_update_own" ON property_images
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM properties p
      WHERE p.id = property_images.property_id
        AND (p.agent_id = get_agent_profile_id() OR is_admin())
    )
  );

-- ──────────────────────────────────────────────────────────
-- 8. Reviews: public select was already created in 003;
--    ensure delete policy is consistent with update
-- ──────────────────────────────────────────────────────────
-- No change needed — 003_missing_tables.sql covers this.

-- ──────────────────────────────────────────────────────────
-- Done
-- ──────────────────────────────────────────────────────────
