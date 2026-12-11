CREATE TABLE public.site_event_log (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid NOT NULL UNIQUE,
  event_name text NOT NULL,
  occurred_at timestamp with time zone NOT NULL DEFAULT now(),
  visitor_id text,
  site_session_id text,
  journey_id text,
  page_url text,
  page_path text,
  referrer text,
  product_id text,
  product_handle text,
  variant_id text,
  price_cents integer NOT NULL DEFAULT 0,
  cart_items_count integer NOT NULL DEFAULT 0,
  cart_value_cents integer NOT NULL DEFAULT 0,
  active_time_ms integer NOT NULL DEFAULT 0,
  max_scroll_percent integer NOT NULL DEFAULT 0,
  attribution jsonb NOT NULL DEFAULT '{}'::jsonb,
  device text,
  city text,
  state text,
  country text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  forward_status text NOT NULL DEFAULT 'pending',
  forward_attempts integer NOT NULL DEFAULT 0,
  forwarded_at timestamp with time zone,
  forward_error text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX site_event_log_occurred_at_idx ON public.site_event_log (occurred_at DESC);
CREATE INDEX site_event_log_session_idx ON public.site_event_log (site_session_id);
CREATE INDEX site_event_log_journey_idx ON public.site_event_log (journey_id);
CREATE INDEX site_event_log_visitor_idx ON public.site_event_log (visitor_id);
CREATE INDEX site_event_log_name_idx ON public.site_event_log (event_name, occurred_at DESC);
CREATE INDEX site_event_log_pending_idx ON public.site_event_log (forward_status, created_at) WHERE forward_status <> 'sent';

GRANT ALL ON public.site_event_log TO service_role;
GRANT SELECT ON public.site_event_log TO authenticated;

ALTER TABLE public.site_event_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins read site event log"
ON public.site_event_log
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role) AND ((auth.jwt() ->> 'aal') = 'aal2'));

CREATE TRIGGER update_site_event_log_updated_at
BEFORE UPDATE ON public.site_event_log
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.site_sessions
  ADD COLUMN IF NOT EXISTS visitor_id text,
  ADD COLUMN IF NOT EXISTS journey_id text,
  ADD COLUMN IF NOT EXISTS campaign_id text,
  ADD COLUMN IF NOT EXISTS gclid text,
  ADD COLUMN IF NOT EXISTS gbraid text,
  ADD COLUMN IF NOT EXISTS wbraid text,
  ADD COLUMN IF NOT EXISTS landing_page text,
  ADD COLUMN IF NOT EXISTS original_referrer text,
  ADD COLUMN IF NOT EXISTS first_touch jsonb,
  ADD COLUMN IF NOT EXISTS session_touch jsonb,
  ADD COLUMN IF NOT EXISTS last_non_direct_touch jsonb;

CREATE INDEX IF NOT EXISTS site_sessions_visitor_idx ON public.site_sessions (visitor_id);
CREATE INDEX IF NOT EXISTS site_sessions_campaign_idx ON public.site_sessions (campaign_id);