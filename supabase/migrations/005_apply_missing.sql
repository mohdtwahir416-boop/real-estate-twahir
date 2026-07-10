-- ============================================================
-- Twahir Real Estate Platform — Lean v1
-- Migration 005: Apply Missing Tables from 003 & Fixes from 004
-- Safe to run repeatedly — uses IF NOT EXISTS throughout.
-- ============================================================

-- ──────────────────────────────────────────────────────────
-- 1. SAVED SEARCHES
-- ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS saved_searches (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  filters         JSONB NOT NULL DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE saved_searches ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_saved_searches_user ON saved_searches (user_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'saved_searches' AND policyname = 'saved_searches_select_own'
  ) THEN
    CREATE POLICY "saved_searches_select_own" ON saved_searches
      FOR SELECT USING (user_id = auth.uid());
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'saved_searches' AND policyname = 'saved_searches_insert_own'
  ) THEN
    CREATE POLICY "saved_searches_insert_own" ON saved_searches
      FOR INSERT WITH CHECK (user_id = auth.uid());
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'saved_searches' AND policyname = 'saved_searches_update_own'
  ) THEN
    CREATE POLICY "saved_searches_update_own" ON saved_searches
      FOR UPDATE USING (user_id = auth.uid());
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'saved_searches' AND policyname = 'saved_searches_delete_own'
  ) THEN
    CREATE POLICY "saved_searches_delete_own" ON saved_searches
      FOR DELETE USING (user_id = auth.uid());
  END IF;
END$$;

-- ──────────────────────────────────────────────────────────
-- 2. MESSAGES
-- ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS messages (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  property_id     UUID REFERENCES properties(id) ON DELETE SET NULL,
  message         TEXT NOT NULL,
  is_read         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_messages_sender_receiver ON messages (sender_id, receiver_id);
CREATE INDEX IF NOT EXISTS idx_messages_unread ON messages (receiver_id, is_read) WHERE is_read = FALSE;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'messages' AND policyname = 'messages_select'
  ) THEN
    CREATE POLICY "messages_select" ON messages
      FOR SELECT USING (sender_id = auth.uid() OR receiver_id = auth.uid() OR is_admin());
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'messages' AND policyname = 'messages_insert'
  ) THEN
    CREATE POLICY "messages_insert" ON messages
      FOR INSERT WITH CHECK (sender_id = auth.uid());
  END IF;
END$$;

-- ──────────────────────────────────────────────────────────
-- 3. REVIEWS
-- ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS reviews (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id     UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating          INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment         TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_reviews_property ON reviews (property_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'reviews' AND policyname = 'reviews_select_public'
  ) THEN
    CREATE POLICY "reviews_select_public" ON reviews
      FOR SELECT USING (TRUE);
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'reviews' AND policyname = 'reviews_insert_own'
  ) THEN
    CREATE POLICY "reviews_insert_own" ON reviews
      FOR INSERT WITH CHECK (user_id = auth.uid());
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'reviews' AND policyname = 'reviews_update_own'
  ) THEN
    CREATE POLICY "reviews_update_own" ON reviews
      FOR UPDATE USING (user_id = auth.uid() OR is_admin());
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'reviews' AND policyname = 'reviews_delete_own'
  ) THEN
    CREATE POLICY "reviews_delete_own" ON reviews
      FOR DELETE USING (user_id = auth.uid() OR is_admin());
  END IF;
END$$;

-- ──────────────────────────────────────────────────────────
-- 4. APPOINTMENTS
-- ──────────────────────────────────────────────────────────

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

ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_appointments_buyer ON appointments (buyer_id);
CREATE INDEX IF NOT EXISTS idx_appointments_agent ON appointments (agent_id);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'appointments' AND policyname = 'appointments_select'
  ) THEN
    CREATE POLICY "appointments_select" ON appointments
      FOR SELECT USING (
        buyer_id = auth.uid()
        OR agent_id = get_agent_profile_id()
        OR is_admin()
      );
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'appointments' AND policyname = 'appointments_insert'
  ) THEN
    CREATE POLICY "appointments_insert" ON appointments
      FOR INSERT WITH CHECK (buyer_id = auth.uid());
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'appointments' AND policyname = 'appointments_update'
  ) THEN
    CREATE POLICY "appointments_update" ON appointments
      FOR UPDATE USING (
        buyer_id = auth.uid()
        OR agent_id = get_agent_profile_id()
        OR is_admin()
      );
  END IF;
END$$;

-- ──────────────────────────────────────────────────────────
-- 5. Trigger to handle new auth user registration
--    (only creates if not already present)
-- ──────────────────────────────────────────────────────────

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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ──────────────────────────────────────────────────────────
-- 6. Add updated_at to users (idempotent)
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
-- 7. Performance indexes (idempotent)
-- ──────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_locations_lat_lng
  ON locations (latitude, longitude)
  WHERE latitude IS NOT NULL AND longitude IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_property_views_viewed_at
  ON property_views (viewed_at DESC);

CREATE INDEX IF NOT EXISTS idx_users_created_at
  ON users (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_properties_created_at_desc
  ON properties (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_user_is_read
  ON notifications (user_id, is_read);

CREATE INDEX IF NOT EXISTS idx_inquiries_agent_created
  ON inquiries (agent_id, created_at DESC);

-- ──────────────────────────────────────────────────────────
-- 8. Organizations RLS (idempotent via IF NOT EXISTS)
-- ──────────────────────────────────────────────────────────

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'organizations' AND policyname = 'organizations_select_public'
  ) THEN
    CREATE POLICY "organizations_select_public" ON organizations
      FOR SELECT USING (TRUE);
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'organizations' AND policyname = 'organizations_insert_admin'
  ) THEN
    CREATE POLICY "organizations_insert_admin" ON organizations
      FOR INSERT WITH CHECK (is_admin());
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'organizations' AND policyname = 'organizations_update_admin'
  ) THEN
    CREATE POLICY "organizations_update_admin" ON organizations
      FOR UPDATE USING (is_admin());
  END IF;
END$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'organizations' AND policyname = 'organizations_delete_admin'
  ) THEN
    CREATE POLICY "organizations_delete_admin" ON organizations
      FOR DELETE USING (is_admin());
  END IF;
END$$;

-- ──────────────────────────────────────────────────────────
-- 9. Notifications: service role can insert (fix from 004)
-- ──────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "notifications_insert_admin" ON notifications;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'notifications' AND policyname = 'notifications_insert_service'
  ) THEN
    CREATE POLICY "notifications_insert_service" ON notifications
      FOR INSERT WITH CHECK (TRUE);
  END IF;
END$$;

-- ──────────────────────────────────────────────────────────
-- 10. Property images: update policy for agents
-- ──────────────────────────────────────────────────────────

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'property_images' AND policyname = 'property_images_update_own'
  ) THEN
    CREATE POLICY "property_images_update_own" ON property_images
      FOR UPDATE USING (
        EXISTS (
          SELECT 1 FROM properties p
          WHERE p.id = property_images.property_id
            AND (p.agent_id = get_agent_profile_id() OR is_admin())
        )
      );
  END IF;
END$$;

-- ──────────────────────────────────────────────────────────
-- Done
-- ──────────────────────────────────────────────────────────
