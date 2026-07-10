-- ============================================================
-- Twahir Real Estate Platform — Lean v1
-- Migration 003: Missing Tables & Triggers
-- ============================================================

-- 1. Create missing tables

-- SAVED SEARCHES
CREATE TABLE IF NOT EXISTS saved_searches (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  filters         JSONB NOT NULL DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- MESSAGES
CREATE TABLE IF NOT EXISTS messages (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  property_id     UUID REFERENCES properties(id) ON DELETE SET NULL,
  message         TEXT NOT NULL,
  is_read         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- REVIEWS
CREATE TABLE IF NOT EXISTS reviews (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id     UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating          INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment         TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- APPOINTMENTS
CREATE TABLE IF NOT EXISTS appointments (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id     UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  buyer_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  agent_id        UUID NOT NULL REFERENCES agent_profiles(id) ON DELETE CASCADE,
  appointment_date TIMESTAMPTZ NOT NULL,
  status          TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS on new tables
ALTER TABLE saved_searches ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- 2. Indexes for performance
CREATE INDEX IF NOT EXISTS idx_saved_searches_user ON saved_searches (user_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_receiver ON messages (sender_id, receiver_id);
CREATE INDEX IF NOT EXISTS idx_messages_unread ON messages (receiver_id, is_read) WHERE is_read = FALSE;
CREATE INDEX IF NOT EXISTS idx_reviews_property ON reviews (property_id);
CREATE INDEX IF NOT EXISTS idx_appointments_buyer ON appointments (buyer_id);
CREATE INDEX IF NOT EXISTS idx_appointments_agent ON appointments (agent_id);

-- 3. RLS Policies

-- SAVED SEARCHES
CREATE POLICY "saved_searches_select_own" ON saved_searches
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "saved_searches_insert_own" ON saved_searches
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "saved_searches_delete_own" ON saved_searches
  FOR DELETE USING (user_id = auth.uid());

-- MESSAGES
CREATE POLICY "messages_select" ON messages
  FOR SELECT USING (sender_id = auth.uid() OR receiver_id = auth.uid() OR is_admin());

CREATE POLICY "messages_insert" ON messages
  FOR INSERT WITH CHECK (sender_id = auth.uid());

-- REVIEWS
CREATE POLICY "reviews_select_public" ON reviews
  FOR SELECT USING (TRUE);

CREATE POLICY "reviews_insert_own" ON reviews
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "reviews_update_own" ON reviews
  FOR UPDATE USING (user_id = auth.uid() OR is_admin());

CREATE POLICY "reviews_delete_own" ON reviews
  FOR DELETE USING (user_id = auth.uid() OR is_admin());

-- APPOINTMENTS
CREATE POLICY "appointments_select" ON appointments
  FOR SELECT USING (
    buyer_id = auth.uid()
    OR agent_id = get_agent_profile_id()
    OR is_admin()
  );

CREATE POLICY "appointments_insert" ON appointments
  FOR INSERT WITH CHECK (buyer_id = auth.uid());

CREATE POLICY "appointments_update" ON appointments
  FOR UPDATE USING (
    buyer_id = auth.uid()
    OR agent_id = get_agent_profile_id()
    OR is_admin()
  );

-- 4. Trigger to handle new auth users registration automatically (for email and OAuth signups)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  default_full_name TEXT;
  default_role user_role;
  default_phone TEXT;
  default_avatar TEXT;
BEGIN
  default_full_name := COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', 'New User');
  default_role := COALESCE((new.raw_user_meta_data->>'role')::user_role, 'user'::user_role);
  default_phone := new.raw_user_meta_data->>'phone';
  default_avatar := new.raw_user_meta_data->>'avatar_url';

  INSERT INTO public.users (id, full_name, email, phone, role, avatar_url, is_verified)
  VALUES (
    new.id,
    default_full_name,
    new.email,
    default_phone,
    default_role,
    default_avatar,
    false
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    phone = COALESCE(EXCLUDED.phone, users.phone),
    avatar_url = COALESCE(EXCLUDED.avatar_url, users.avatar_url);

  -- If agent, create agent profile
  IF default_role = 'agent'::user_role THEN
    INSERT INTO public.agent_profiles (user_id, experience_years, rating)
    VALUES (new.id, 0, 5.0)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger execution
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
