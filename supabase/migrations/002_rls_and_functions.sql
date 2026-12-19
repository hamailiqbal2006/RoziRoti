-- Rozi Roti — Row Level Security & Server-Enforced Workflow Functions

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- Helper: check if current authenticated user is an active admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND suspended = FALSE
  );
$$;

-- Profiles: users read/update own basic fields; role & suspended immutable from client; admins read all
CREATE POLICY profiles_select_own_or_admin ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin());

CREATE POLICY profiles_insert_self ON public.profiles
  FOR INSERT WITH CHECK (id = auth.uid() AND role IN ('customer', 'worker') AND suspended = FALSE);

CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role = (SELECT role FROM public.profiles WHERE id = auth.uid())
    AND suspended = (SELECT suspended FROM public.profiles WHERE id = auth.uid())
  );

-- Worker profiles: public marketplace read (excluding suspended users); worker updates own non-verification fields
CREATE POLICY worker_profiles_public_read ON public.worker_profiles
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = user_id AND p.suspended = FALSE)
    OR user_id = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY worker_profiles_insert_self ON public.worker_profiles
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND verification_status = 'unverified'
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'worker')
  );

CREATE POLICY worker_profiles_update_self ON public.worker_profiles
  FOR UPDATE USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND verification_status = (SELECT verification_status FROM public.worker_profiles WHERE user_id = auth.uid())
  );

-- Service categories: public read; admin write
CREATE POLICY categories_public_read ON public.service_categories FOR SELECT USING (TRUE);
CREATE POLICY categories_admin_write ON public.service_categories FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Worker services & areas: public read; worker owns writes
CREATE POLICY worker_services_read ON public.worker_services FOR SELECT USING (TRUE);
CREATE POLICY worker_services_own ON public.worker_services FOR ALL USING (worker_id = auth.uid()) WITH CHECK (worker_id = auth.uid());

CREATE POLICY service_areas_read ON public.service_areas FOR SELECT USING (TRUE);
CREATE POLICY service_areas_own ON public.service_areas FOR ALL USING (worker_id = auth.uid()) WITH CHECK (worker_id = auth.uid());

-- Service requests: private to customer, target worker, and admin
CREATE POLICY requests_participant_select ON public.service_requests
  FOR SELECT USING (customer_id = auth.uid() OR worker_id = auth.uid() OR public.is_admin());

CREATE POLICY requests_customer_insert ON public.service_requests
  FOR INSERT WITH CHECK (
    customer_id = auth.uid()
    AND status = 'Requested'
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'customer' AND p.suspended = FALSE)
  );

-- Quotations: readable by request customer, target worker, and admin; worker creates for their assigned request
CREATE POLICY quotations_participant_select ON public.quotations
  FOR SELECT USING (
    worker_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.service_requests r WHERE r.id = request_id AND r.customer_id = auth.uid())
    OR public.is_admin()
  );

-- Bookings: readable by participants and admin; mutations strictly via RPC
CREATE POLICY bookings_participant_select ON public.bookings
  FOR SELECT USING (customer_id = auth.uid() OR worker_id = auth.uid() OR public.is_admin());

-- Conversations & messages: strict participant access
CREATE POLICY conversations_participant_select ON public.conversations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversation_participants cp
      WHERE cp.conversation_id = id AND cp.user_id = auth.uid()
    )
  );

CREATE POLICY participants_select ON public.conversation_participants
  FOR SELECT USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.conversation_participants cp2
      WHERE cp2.conversation_id = conversation_id AND cp2.user_id = auth.uid()
    )
  );

CREATE POLICY messages_participant_select ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversation_participants cp
      WHERE cp.conversation_id = conversation_id AND cp.user_id = auth.uid()
    )
  );

CREATE POLICY messages_participant_insert ON public.messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.conversation_participants cp
      WHERE cp.conversation_id = conversation_id AND cp.user_id = auth.uid()
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND cardinality(c.blocked_by) > 0
    )
  );

-- Reviews: public read; customer writes only for own Completed booking
CREATE POLICY reviews_public_read ON public.reviews FOR SELECT USING (TRUE);
CREATE POLICY reviews_completed_insert ON public.reviews
  FOR INSERT WITH CHECK (
    customer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = booking_id
        AND b.customer_id = auth.uid()
        AND b.worker_id = worker_id
        AND b.status = 'Completed'
    )
  );

-- Reports: reporter sees own; admin sees and resolves all
CREATE POLICY reports_select ON public.reports
  FOR SELECT USING (reporter_id = auth.uid() OR public.is_admin());
CREATE POLICY reports_insert ON public.reports
  FOR INSERT WITH CHECK (reporter_id = auth.uid() AND status = 'Open');
CREATE POLICY reports_admin_update ON public.reports
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Atomic quotation acceptance RPC
CREATE OR REPLACE FUNCTION public.accept_quotation(p_quotation_id UUID)
RETURNS public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_quote public.quotations;
  v_req public.service_requests;
  v_booking public.bookings;
BEGIN
  SELECT * INTO v_quote FROM public.quotations WHERE id = p_quotation_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Quotation not found';
  END IF;

  SELECT * INTO v_req FROM public.service_requests WHERE id = v_quote.request_id FOR UPDATE;
  IF v_req.customer_id <> auth.uid() THEN
    RAISE EXCEPTION 'Only the owning customer can accept this quotation';
  END IF;
  IF v_req.status NOT IN ('Requested', 'Quoted') THEN
    RAISE EXCEPTION 'Request is no longer open for quotation acceptance';
  END IF;

  UPDATE public.quotations SET status = 'Accepted' WHERE id = p_quotation_id;
  UPDATE public.quotations SET status = 'Declined' WHERE request_id = v_req.id AND id <> p_quotation_id;
  UPDATE public.service_requests SET status = 'Confirmed' WHERE id = v_req.id;

  UPDATE public.bookings
  SET status = 'Confirmed',
      quotation_id = p_quotation_id,
      agreed_amount_pkr = v_quote.amount_pkr,
      updated_at = NOW()
  WHERE request_id = v_req.id
  RETURNING * INTO v_booking;

  RETURN v_booking;
END;
$$;

-- Server-enforced booking status transition RPC
CREATE OR REPLACE FUNCTION public.transition_booking_status(p_booking_id UUID, p_next_status TEXT, p_note TEXT DEFAULT '')
RETURNS public.bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking public.bookings;
  v_actor UUID := auth.uid();
BEGIN
  SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  IF p_next_status = 'In progress' THEN
    IF v_actor <> v_booking.worker_id OR v_booking.status <> 'Confirmed' THEN
      RAISE EXCEPTION 'Only the assigned worker can start a confirmed booking';
    END IF;
  ELSIF p_next_status = 'Completed' THEN
    IF (v_actor <> v_booking.worker_id AND v_actor <> v_booking.customer_id) OR v_booking.status <> 'In progress' THEN
      RAISE EXCEPTION 'Only booking participants can complete an in-progress booking';
    END IF;
  ELSIF p_next_status = 'Cancelled' THEN
    IF (v_actor <> v_booking.customer_id AND v_actor <> v_booking.worker_id) OR v_booking.status IN ('Completed', 'Cancelled') THEN
      RAISE EXCEPTION 'Cannot cancel a terminal booking';
    END IF;
  ELSE
    RAISE EXCEPTION 'Invalid transition target';
  END IF;

  UPDATE public.bookings
  SET status = p_next_status,
      updated_at = NOW()
  WHERE id = p_booking_id
  RETURNING * INTO v_booking;

  UPDATE public.service_requests SET status = p_next_status WHERE id = v_booking.request_id;
  RETURN v_booking;
END;
$$;

-- Admin-only worker verification RPC
CREATE OR REPLACE FUNCTION public.admin_verify_worker(p_worker_id UUID, p_status TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;
  IF p_status NOT IN ('unverified', 'pending', 'verified') THEN
    RAISE EXCEPTION 'Invalid verification status';
  END IF;
  UPDATE public.worker_profiles
  SET verification_status = p_status, updated_at = NOW()
  WHERE user_id = p_worker_id;
END;
$$;

-- Admin-only account suspension RPC
CREATE OR REPLACE FUNCTION public.admin_suspend_profile(p_user_id UUID, p_suspended BOOLEAN)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;
  UPDATE public.profiles
  SET suspended = p_suspended, updated_at = NOW()
  WHERE id = p_user_id AND role <> 'admin';
END;
$$;

REVOKE ALL ON FUNCTION public.accept_quotation(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_quotation(UUID) TO authenticated;
REVOKE ALL ON FUNCTION public.transition_booking_status(UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.transition_booking_status(UUID, TEXT, TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.admin_verify_worker(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_verify_worker(UUID, TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.admin_suspend_profile(UUID, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_suspend_profile(UUID, BOOLEAN) TO authenticated;
