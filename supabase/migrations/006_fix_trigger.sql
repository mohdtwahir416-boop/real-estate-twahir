-- ============================================================
-- Twahir Real Estate Platform — Lean v1
-- Migration 006: Fix handle_new_user Trigger Function
-- Removes invalid schema-qualified references (public.users.phone)
-- in the ON CONFLICT clause which cause runtime database errors during signup.
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  default_full_name TEXT;
  default_role user_role;
  default_phone TEXT;
  default_avatar TEXT;
BEGIN
  default_full_name := COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', 'New User');
  
  -- Robust role parsing with fallback
  BEGIN
    default_role := COALESCE((new.raw_user_meta_data->>'role')::user_role, 'user'::user_role);
  EXCEPTION WHEN OTHERS THEN
    default_role := 'user'::user_role;
  END;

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
