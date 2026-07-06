-- ============================================================
-- Twahir Real Estate Platform — Lean v1
-- Migration 002: Row Level Security (RLS) Policies
-- ============================================================

-- Enable RLS on all tenant-scoped tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- HELPER FUNCTIONS
-- ============================================================

-- Get current user's role from users table
CREATE OR REPLACE FUNCTION get_current_user_role()
RETURNS user_role AS $$
  SELECT role FROM users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Check if current user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT get_current_user_role() = 'admin';
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Check if current user is agent
CREATE OR REPLACE FUNCTION is_agent()
RETURNS BOOLEAN AS $$
  SELECT get_current_user_role() = 'agent';
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Get agent_profile id for current user
CREATE OR REPLACE FUNCTION get_agent_profile_id()
RETURNS UUID AS $$
  SELECT id FROM agent_profiles WHERE user_id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================================
-- USERS
-- ============================================================

-- Users can view their own profile; admins can view all
CREATE POLICY "users_select_own" ON users
  FOR SELECT USING (id = auth.uid() OR is_admin());

-- Users can update their own profile
CREATE POLICY "users_update_own" ON users
  FOR UPDATE USING (id = auth.uid());

-- Admins can update any user
CREATE POLICY "users_update_admin" ON users
  FOR UPDATE USING (is_admin());

-- Service role can insert (for registration)
CREATE POLICY "users_insert_service" ON users
  FOR INSERT WITH CHECK (id = auth.uid());

-- ============================================================
-- AGENT PROFILES
-- ============================================================

-- Anyone can read agent profiles (public info)
CREATE POLICY "agent_profiles_select_public" ON agent_profiles
  FOR SELECT USING (TRUE);

-- Agents can update their own profile
CREATE POLICY "agent_profiles_update_own" ON agent_profiles
  FOR UPDATE USING (user_id = auth.uid());

-- Agents can insert their own profile
CREATE POLICY "agent_profiles_insert_own" ON agent_profiles
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Admins can do anything
CREATE POLICY "agent_profiles_admin_all" ON agent_profiles
  FOR ALL USING (is_admin());

-- ============================================================
-- LOCATIONS
-- ============================================================

-- Locations are public
CREATE POLICY "locations_select_public" ON locations
  FOR SELECT USING (TRUE);

-- Only agents/admins can create locations
CREATE POLICY "locations_insert_agent_admin" ON locations
  FOR INSERT WITH CHECK (is_agent() OR is_admin());

-- Only admins can update/delete
CREATE POLICY "locations_update_admin" ON locations
  FOR UPDATE USING (is_admin());

-- ============================================================
-- PROPERTIES
-- ============================================================

-- Public: anyone can view available properties
CREATE POLICY "properties_select_available" ON properties
  FOR SELECT USING (
    status = 'available'
    OR agent_id = get_agent_profile_id()
    OR is_admin()
  );

-- Agents can insert their own properties
CREATE POLICY "properties_insert_agent" ON properties
  FOR INSERT WITH CHECK (
    agent_id = get_agent_profile_id()
    OR is_admin()
  );

-- Agents can update their own properties
CREATE POLICY "properties_update_own" ON properties
  FOR UPDATE USING (
    agent_id = get_agent_profile_id()
    OR is_admin()
  );

-- Agents can delete their own properties
CREATE POLICY "properties_delete_own" ON properties
  FOR DELETE USING (
    agent_id = get_agent_profile_id()
    OR is_admin()
  );

-- ============================================================
-- PROPERTY IMAGES
-- ============================================================

-- Public: images for available properties are visible to all
CREATE POLICY "property_images_select_public" ON property_images
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM properties p
      WHERE p.id = property_images.property_id
        AND (p.status = 'available' OR p.agent_id = get_agent_profile_id() OR is_admin())
    )
  );

-- Agents can manage images for their properties
CREATE POLICY "property_images_insert_agent" ON property_images
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM properties p
      WHERE p.id = property_images.property_id
        AND (p.agent_id = get_agent_profile_id() OR is_admin())
    )
  );

CREATE POLICY "property_images_delete_own" ON property_images
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM properties p
      WHERE p.id = property_images.property_id
        AND (p.agent_id = get_agent_profile_id() OR is_admin())
    )
  );

-- ============================================================
-- FAVORITES
-- ============================================================

-- Users can see their own favorites
CREATE POLICY "favorites_select_own" ON favorites
  FOR SELECT USING (user_id = auth.uid());

-- Users can add favorites
CREATE POLICY "favorites_insert_own" ON favorites
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Users can remove their favorites
CREATE POLICY "favorites_delete_own" ON favorites
  FOR DELETE USING (user_id = auth.uid());

-- ============================================================
-- INQUIRIES
-- ============================================================

-- Buyers see their own inquiries; agents see inquiries for their properties
CREATE POLICY "inquiries_select" ON inquiries
  FOR SELECT USING (
    user_id = auth.uid()
    OR agent_id = get_agent_profile_id()
    OR is_admin()
  );

-- Authenticated users can create inquiries
CREATE POLICY "inquiries_insert" ON inquiries
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND auth.uid() IS NOT NULL
  );

-- Agents can update (reply to) their inquiries; admins can update all
CREATE POLICY "inquiries_update" ON inquiries
  FOR UPDATE USING (
    agent_id = get_agent_profile_id()
    OR is_admin()
  );

-- ============================================================
-- NOTIFICATIONS
-- ============================================================

-- Users can view their own notifications
CREATE POLICY "notifications_select_own" ON notifications
  FOR SELECT USING (user_id = auth.uid());

-- Users can mark their notifications as read (update)
CREATE POLICY "notifications_update_own" ON notifications
  FOR UPDATE USING (user_id = auth.uid());

-- Service role / admin can insert notifications for any user
CREATE POLICY "notifications_insert_admin" ON notifications
  FOR INSERT WITH CHECK (is_admin() OR user_id = auth.uid());

-- ============================================================
-- PROPERTY VIEWS
-- ============================================================

-- Agents/admins can see view analytics for their properties
CREATE POLICY "property_views_select" ON property_views
  FOR SELECT USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM properties p
      WHERE p.id = property_views.property_id
        AND (p.agent_id = get_agent_profile_id() OR is_admin())
    )
  );

-- Anyone (including guests) can create view records
CREATE POLICY "property_views_insert" ON property_views
  FOR INSERT WITH CHECK (TRUE);

-- ============================================================
-- AUDIT LOGS
-- ============================================================

-- Only admins can view audit logs
CREATE POLICY "audit_logs_admin_select" ON audit_logs
  FOR SELECT USING (is_admin());

-- Only admins can insert audit logs
CREATE POLICY "audit_logs_admin_insert" ON audit_logs
  FOR INSERT WITH CHECK (is_admin());
