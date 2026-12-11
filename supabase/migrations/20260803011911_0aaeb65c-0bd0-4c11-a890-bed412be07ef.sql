alter table public.chat_conversations
  add column if not exists visitor_name text,
  add column if not exists visitor_phone text,
  add column if not exists visitor_email text;