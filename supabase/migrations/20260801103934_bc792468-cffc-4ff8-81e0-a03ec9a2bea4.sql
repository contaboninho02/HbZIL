create table public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  session_token text not null unique,
  status text not null default 'open' check (status in ('open', 'closed')),
  mode text not null default 'bot' check (mode in ('bot', 'human')),
  topic text,
  visitor_device text,
  visitor_city text,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_conversations TO authenticated;
GRANT ALL ON public.chat_conversations TO service_role;

alter table public.chat_conversations enable row level security;

create policy "Admins read conversations" on public.chat_conversations
  for select to authenticated
  using (public.has_role(auth.uid(), 'admin') and (auth.jwt() ->> 'aal') = 'aal2');

create policy "Admins update conversations" on public.chat_conversations
  for update to authenticated
  using (public.has_role(auth.uid(), 'admin') and (auth.jwt() ->> 'aal') = 'aal2')
  with check (public.has_role(auth.uid(), 'admin') and (auth.jwt() ->> 'aal') = 'aal2');

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  role text not null check (role in ('visitor', 'bot', 'admin')),
  content text not null,
  created_at timestamptz not null default now()
);

create index chat_messages_conversation_idx on public.chat_messages (conversation_id, created_at);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_messages TO authenticated;
GRANT ALL ON public.chat_messages TO service_role;

alter table public.chat_messages enable row level security;

create policy "Admins read messages" on public.chat_messages
  for select to authenticated
  using (public.has_role(auth.uid(), 'admin') and (auth.jwt() ->> 'aal') = 'aal2');

create policy "Admins insert messages" on public.chat_messages
  for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin') and (auth.jwt() ->> 'aal') = 'aal2');

create trigger set_chat_conversations_updated_at
  before update on public.chat_conversations
  for each row execute function public.update_updated_at_column();

alter publication supabase_realtime add table public.chat_conversations;
alter publication supabase_realtime add table public.chat_messages;