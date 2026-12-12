-- Dán vào Supabase → SQL Editor → Run
create table public.scores (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 30),
  score int not null check (score between 0 and 10000),
  created_at timestamptz not null default now()
);

alter table public.scores enable row level security;

-- Khách (anon) chỉ được xem và thêm điểm, không sửa/xoá được
create policy "anon read"   on public.scores for select to anon using (true);
create policy "anon insert" on public.scores for insert to anon with check (true);
grant select, insert on public.scores to anon;
