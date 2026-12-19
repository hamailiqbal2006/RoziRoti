-- Rozi Roti — Initial Relational Schema
-- Covers all core marketplace, booking, messaging, review, and moderation entities.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. User profiles (bound to Supabase Auth users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('customer', 'worker', 'admin')),
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 100),
  email TEXT NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  city_id TEXT,
  area_id TEXT,
  suspended BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Worker profiles (public service details; never holds customer addresses)
CREATE TABLE IF NOT EXISTS public.worker_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  profession TEXT NOT NULL CHECK (char_length(trim(profession)) BETWEEN 2 AND 120),
  bio TEXT NOT NULL DEFAULT '' CHECK (char_length(bio) <= 1200),
  years_experience INTEGER NOT NULL DEFAULT 1 CHECK (years_experience BETWEEN 0 AND 60),
  skills TEXT[] NOT NULL DEFAULT '{}',
  available BOOLEAN NOT NULL DEFAULT TRUE,
  city_id TEXT NOT NULL,
  pricing_note TEXT NOT NULL DEFAULT '',
  starting_price_pkr INTEGER CHECK (starting_price_pkr IS NULL OR starting_price_pkr > 0),
  portfolio JSONB NOT NULL DEFAULT '[]'::JSONB,
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Service categories (editable by admin)
CREATE TABLE IF NOT EXISTS public.service_categories (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  headline TEXT NOT NULL,
  description TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- 4. Worker <-> Category join table
CREATE TABLE IF NOT EXISTS public.worker_services (
  worker_id UUID NOT NULL REFERENCES public.worker_profiles(user_id) ON DELETE CASCADE,
  category_slug TEXT NOT NULL REFERENCES public.service_categories(slug) ON DELETE CASCADE,
  PRIMARY KEY (worker_id, category_slug)
);

-- 5. Service areas covered by each worker
CREATE TABLE IF NOT EXISTS public.service_areas (
  worker_id UUID NOT NULL REFERENCES public.worker_profiles(user_id) ON DELETE CASCADE,
  area_id TEXT NOT NULL,
  PRIMARY KEY (worker_id, area_id)
);

-- 6. Service requests (contains private customer address — restricted to customer & assigned worker)
CREATE TABLE IF NOT EXISTS public.service_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  worker_id UUID NOT NULL REFERENCES public.worker_profiles(user_id) ON DELETE CASCADE,
  category_slug TEXT NOT NULL REFERENCES public.service_categories(slug),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 4 AND 140),
  description TEXT NOT NULL CHECK (char_length(trim(description)) BETWEEN 10 AND 2000),
  city_id TEXT NOT NULL,
  area_id TEXT NOT NULL,
  private_address TEXT NOT NULL CHECK (char_length(trim(private_address)) BETWEEN 4 AND 300),
  preferred_date DATE NOT NULL,
  preferred_window TEXT NOT NULL,
  attachment_urls TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'Requested' CHECK (status IN ('Requested', 'Quoted', 'Confirmed', 'In progress', 'Completed', 'Cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT no_self_request CHECK (customer_id <> worker_id)
);

-- 7. Quotations submitted by the requested worker
CREATE TABLE IF NOT EXISTS public.quotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
  worker_id UUID NOT NULL REFERENCES public.worker_profiles(user_id) ON DELETE CASCADE,
  amount_pkr INTEGER NOT NULL CHECK (amount_pkr BETWEEN 100 AND 2000000),
  estimated_duration TEXT NOT NULL CHECK (char_length(trim(estimated_duration)) BETWEEN 2 AND 80),
  note TEXT NOT NULL DEFAULT '' CHECK (char_length(note) <= 1000),
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Accepted', 'Declined')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Bookings lifecycle (server-enforced transitions)
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID UNIQUE NOT NULL REFERENCES public.service_requests(id) ON DELETE CASCADE,
  quotation_id UUID REFERENCES public.quotations(id),
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  worker_id UUID NOT NULL REFERENCES public.worker_profiles(user_id) ON DELETE CASCADE,
  category_slug TEXT NOT NULL REFERENCES public.service_categories(slug),
  title TEXT NOT NULL,
  agreed_amount_pkr INTEGER CHECK (agreed_amount_pkr IS NULL OR agreed_amount_pkr > 0),
  city_id TEXT NOT NULL,
  area_id TEXT NOT NULL,
  private_address TEXT NOT NULL,
  scheduled_date DATE NOT NULL,
  scheduled_window TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Requested' CHECK (status IN ('Requested', 'Quoted', 'Confirmed', 'In progress', 'Completed', 'Cancelled')),
  events JSONB NOT NULL DEFAULT '[]'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Conversations
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  request_id UUID REFERENCES public.service_requests(id) ON DELETE SET NULL,
  blocked_by UUID[] NOT NULL DEFAULT '{}',
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Conversation participants
CREATE TABLE IF NOT EXISTS public.conversation_participants (
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (conversation_id, user_id)
);

-- 11. Messages
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 2000),
  attachment_url TEXT,
  read_by UUID[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Reviews (completed bookings only; max 1 review per booking)
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID UNIQUE NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  worker_id UUID NOT NULL REFERENCES public.worker_profiles(user_id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL CHECK (char_length(trim(comment)) BETWEEN 4 AND 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Safety reports
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE SET NULL,
  reason TEXT NOT NULL CHECK (char_length(trim(reason)) BETWEEN 3 AND 160),
  details TEXT NOT NULL DEFAULT '' CHECK (char_length(details) <= 1500),
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Reviewed', 'Resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_worker_profiles_city_avail ON public.worker_profiles (city_id, available);
CREATE INDEX IF NOT EXISTS idx_service_requests_worker ON public.service_requests (worker_id, status);
CREATE INDEX IF NOT EXISTS idx_service_requests_customer ON public.service_requests (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_customer ON public.bookings (customer_id, status);
CREATE INDEX IF NOT EXISTS idx_bookings_worker ON public.bookings (worker_id, status);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages (conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_reviews_worker ON public.reviews (worker_id, created_at DESC);
