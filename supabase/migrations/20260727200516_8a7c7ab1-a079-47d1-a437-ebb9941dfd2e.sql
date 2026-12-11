CREATE TABLE public.site_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL UNIQUE,
  ip text,
  city text,
  state text,
  country text,
  lat numeric,
  lng numeric,
  status text NOT NULL DEFAULT 'visit',
  last_product text,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.site_sessions TO authenticated;
GRANT ALL ON public.site_sessions TO service_role;

ALTER TABLE public.site_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read sessions"
  ON public.site_sessions
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX site_sessions_last_seen_at_idx ON public.site_sessions (last_seen_at);

ALTER TABLE public.site_sessions REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.site_sessions;