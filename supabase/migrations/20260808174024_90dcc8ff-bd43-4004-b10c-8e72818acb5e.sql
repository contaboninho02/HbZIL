CREATE TABLE public.funnel_events (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  stage text not null,
  device text,
  product_handle text,
  created_at timestamptz not null default now(),
  unique (session_id, stage)
);

GRANT ALL ON public.funnel_events TO service_role;
GRANT SELECT ON public.funnel_events TO authenticated;

ALTER TABLE public.funnel_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins read funnel events"
  ON public.funnel_events
  FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role) AND ((auth.jwt() ->> 'aal') = 'aal2'));

CREATE INDEX funnel_events_created_at_idx ON public.funnel_events (created_at);
CREATE INDEX funnel_events_stage_idx ON public.funnel_events (stage);