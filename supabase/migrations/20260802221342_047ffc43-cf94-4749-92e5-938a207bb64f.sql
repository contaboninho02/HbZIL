CREATE TABLE public.store_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamp with time zone not null default now()
);

GRANT SELECT ON public.store_settings TO anon;
GRANT SELECT, INSERT, UPDATE ON public.store_settings TO authenticated;
GRANT ALL ON public.store_settings TO service_role;

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read store settings"
  ON public.store_settings FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can insert store settings"
  ON public.store_settings FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) AND ((auth.jwt() ->> 'aal') = 'aal2'));

CREATE POLICY "Admins can update store settings"
  ON public.store_settings FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role) AND ((auth.jwt() ->> 'aal') = 'aal2'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) AND ((auth.jwt() ->> 'aal') = 'aal2'));

CREATE TRIGGER update_store_settings_updated_at
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER PUBLICATION supabase_realtime ADD TABLE public.store_settings;