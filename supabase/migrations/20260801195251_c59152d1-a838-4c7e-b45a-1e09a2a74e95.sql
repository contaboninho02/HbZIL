CREATE TABLE public.panel_access_log (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ip text,
  city text,
  state text,
  country text,
  device text,
  phase text NOT NULL,
  user_agent text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT ON public.panel_access_log TO authenticated;
GRANT ALL ON public.panel_access_log TO service_role;

ALTER TABLE public.panel_access_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins read panel access log"
ON public.panel_access_log
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) AND ((auth.jwt() ->> 'aal'::text) = 'aal2'::text));