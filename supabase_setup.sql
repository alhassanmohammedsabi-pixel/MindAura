-- AURAMIND AI SYSTEM DATABASE SETUP
-- Project: Auramind app (kjxgfefymhkxafbsixkd)
-- Instructions: Copy this entire script, paste it into the Supabase SQL Editor, and click "Run".

-- 1. Create a table for public profiles (synchronized with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL PRIMARY KEY,
  full_name TEXT,
  email TEXT UNIQUE,
  avatar_url TEXT,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create Advisor Submissions table for activity tracking
CREATE TABLE IF NOT EXISTS public.advisor_submissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  prompt TEXT NOT NULL,
  response TEXT NOT NULL,
  output_format TEXT DEFAULT 'text',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create Learning Submissions table for progress tracking
CREATE TABLE IF NOT EXISTS public.learning_submissions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  track_id TEXT,
  track_title TEXT,
  user_message TEXT,
  tutor_response TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advisor_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_submissions ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies for Profiles
-- Allow users to see their own profile and allow admin@auramind.ai to see all
CREATE POLICY "Profiles are viewable by owner and admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR (SELECT email FROM auth.users WHERE id = auth.uid()) = 'admin@auramind.ai');

-- Allow users to update their own profile
CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- 6. RLS Policies for Activity Data
-- Advisor Submissions
CREATE POLICY "Users can view own advisor data" ON public.advisor_submissions
  FOR SELECT USING (auth.uid() = user_id OR (SELECT email FROM auth.users WHERE id = auth.uid()) = 'admin@auramind.ai');

CREATE POLICY "Users can insert own advisor data" ON public.advisor_submissions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Learning Submissions
CREATE POLICY "Users can view own learning data" ON public.learning_submissions
  FOR SELECT USING (auth.uid() = user_id OR (SELECT email FROM auth.users WHERE id = auth.uid()) = 'admin@auramind.ai');

CREATE POLICY "Users can insert own learning data" ON public.learning_submissions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 7. Trigger Function: Automatically sync auth.users metadata to public.profiles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url, role)
  VALUES (
    NEW.id, 
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email), 
    NEW.email, 
    NEW.raw_user_meta_data->>'avatar_url',
    CASE WHEN NEW.email = 'admin@auramind.ai' THEN 'admin' ELSE 'user' END
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. Bind Trigger to auth.users (runs after every sign up)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 9. Admin RPC: Securely delete user account (Admin only)
CREATE OR REPLACE FUNCTION delete_user_account(target_user_id UUID)
RETURNS VOID AS $$
BEGIN
  IF (SELECT email FROM auth.users WHERE id = auth.uid()) = 'admin@auramind.ai' THEN
    DELETE FROM auth.users WHERE id = target_user_id;
  ELSE
    RAISE EXCEPTION 'Unauthorized: Requires system administrator privileges.';
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;