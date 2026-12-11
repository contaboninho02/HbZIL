create table public.review_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  rating int not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 2 and 1000),
  created_at timestamptz not null default now()
);

GRANT INSERT ON public.review_submissions TO anon;
GRANT INSERT, SELECT ON public.review_submissions TO authenticated;
GRANT ALL ON public.review_submissions TO service_role;

alter table public.review_submissions enable row level security;

create policy "Anyone can submit a review" on public.review_submissions
  for insert to anon, authenticated
  with check (true);

create policy "Admins read review submissions" on public.review_submissions
  for select to authenticated
  using (public.has_role(auth.uid(), 'admin') and (auth.jwt() ->> 'aal') = 'aal2');