ALTER TABLE public.chat_conversations ADD COLUMN IF NOT EXISTS attendant_name text;

ALTER TABLE public.chat_conversations DROP CONSTRAINT IF EXISTS chat_conversations_mode_check;
ALTER TABLE public.chat_conversations ADD CONSTRAINT chat_conversations_mode_check CHECK (mode = ANY (ARRAY['bot'::text, 'human'::text, 'human_ai'::text]));

CREATE TABLE IF NOT EXISTS public.chat_pending_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.chat_conversations(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'reply' CHECK (kind = ANY (ARRAY['join'::text, 'reply'::text])),
  due_at timestamptz NOT NULL,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.chat_pending_replies TO service_role;
ALTER TABLE public.chat_pending_replies ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS chat_pending_replies_due_idx ON public.chat_pending_replies (conversation_id) WHERE processed_at IS NULL;

UPDATE public.chat_conversations SET attendant_name = 'Mariana' WHERE attendant_name IS NULL;