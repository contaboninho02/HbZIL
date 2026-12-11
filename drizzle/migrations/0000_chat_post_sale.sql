ALTER TABLE public.chat_conversations ADD COLUMN IF NOT EXISTS post_sale boolean NOT NULL DEFAULT false;
ALTER TABLE public.chat_conversations ADD COLUMN IF NOT EXISTS post_sale_replies integer NOT NULL DEFAULT 0;
CREATE TABLE public.chat_post_sale_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contact text NOT NULL UNIQUE,
  notified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.chat_post_sale_contacts TO authenticated;
GRANT ALL ON public.chat_post_sale_contacts TO service_role;
ALTER TABLE public.chat_post_sale_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner reads post sale contacts" ON public.chat_post_sale_contacts FOR SELECT TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role) AND ((auth.jwt() ->> 'aal'::text) = 'aal2'::text));