-- Accounts and private leagues. Signed-in people can read only their own leagues; every change goes through
-- the functions at the end, which check who is asking. js/leagues.js uses the same names.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 30)
);

create table public.leagues (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 40),
  owner uuid not null references public.profiles on delete cascade,
  season int not null,
  size int not null check (size in (8, 10, 12, 14)),
  scoring text not null check (scoring in ('ppr', 'half', 'standard')),
  clock int not null check (clock in (30, 60, 90, 28800)),
  draft timestamptz,
  created_at timestamptz not null default now()
);
create index on public.leagues (owner);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  league uuid not null references public.leagues on delete cascade,
  person uuid not null references public.profiles on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 30),
  joined_at timestamptz not null default now(),
  unique (league, person)
);
create unique index on public.teams (league, lower(name));
create index on public.teams (person);

-- Helpers that must see past the row rules live outside the public API.
create schema private;
grant usage on schema private to authenticated;

create function private.my_leagues() returns setof uuid
language sql stable security definer set search_path = '' as
$$ select league from public.teams where person = (select auth.uid()) $$;

create function private.new_code() returns text
language sql volatile set search_path = '' as
$$ select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + get_byte(b, i) % 31, 1), '') from (select extensions.gen_random_bytes(8) b) r, generate_series(0, 7) i $$;

alter table public.profiles enable row level security;
alter table public.leagues enable row level security;
alter table public.teams enable row level security;
revoke all on public.profiles, public.leagues, public.teams from anon, authenticated;
grant select on public.profiles, public.leagues, public.teams to authenticated;

create policy "see yourself and people in your leagues" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or id in (select person from public.teams where league in (select private.my_leagues())));
create policy "see leagues you are in" on public.leagues for select to authenticated
  using (id in (select private.my_leagues()));
create policy "see teams in your leagues" on public.teams for select to authenticated
  using (league in (select private.my_leagues()));

-- The work behind each function, kept out of the public API.
create function private.uid() returns uuid language plpgsql stable set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'Sign in first.'; end if;
  return (select auth.uid());
end $$;

create function private.set_name(name text) returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles values (private.uid(), btrim(set_name.name))
  on conflict (id) do update set name = excluded.name;
end $$;

create function private.create_league(name text, team text, season int, size int, scoring text, clock int, draft timestamptz)
returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := private.uid(); l public.leagues;
begin
  if draft < now() then raise exception 'Pick a draft time in the future.'; end if;
  if (select count(*) from public.leagues x where x.owner = me) >= 10 then raise exception 'You can run up to 10 leagues.'; end if;
  insert into public.leagues (code, name, owner, season, size, scoring, clock, draft)
    values (private.new_code(), btrim(create_league.name), me, create_league.season, create_league.size, create_league.scoring, create_league.clock, create_league.draft) returning * into l;
  insert into public.teams (league, person, name) values (l.id, me, btrim(team));
  return l.code;
end $$;

-- What someone holding an invite may see before joining: the league, but not who is in it beyond the host.
create function private.peek_league(code text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('code', l.code, 'name', l.name, 'season', l.season, 'size', l.size, 'scoring', l.scoring,
    'clock', l.clock, 'draft', l.draft, 'host', p.name, 'count', (select count(*) from public.teams t where t.league = l.id))
  from public.leagues l join public.profiles p on p.id = l.owner where l.code = upper(btrim(peek_league.code))
$$;

create function private.join_league(code text, team text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.uid(); l public.leagues;
begin
  -- The lock keeps two people from taking the last spot at once.
  select * into l from public.leagues x where x.code = upper(btrim(join_league.code)) for update;
  if not found then raise exception 'No league has that code. Check it with the person who invited you.'; end if;
  if exists (select 1 from public.teams t where t.league = l.id and t.person = me) then return; end if;
  if (select count(*) from public.teams t where t.league = l.id) >= l.size then raise exception 'This league is full.'; end if;
  if exists (select 1 from public.teams t where t.league = l.id and lower(t.name) = lower(btrim(team))) then raise exception 'Another team in this league has that name.'; end if;
  insert into public.teams (league, person, name) values (l.id, me, btrim(team));
end $$;

-- The person who runs a league deletes it. Anyone else gives up their spot.
create function private.leave_league(code text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.uid();
begin
  delete from public.leagues l where l.code = leave_league.code and l.owner = me;
  if not found then
    delete from public.teams t using public.leagues l where t.league = l.id and l.code = leave_league.code and t.person = me;
  end if;
end $$;

-- Only the person who runs the league can move the draft.
create function private.set_draft(code text, draft timestamptz) returns void language plpgsql security definer set search_path = '' as $$
begin
  if set_draft.draft < now() then raise exception 'Pick a draft time in the future.'; end if;
  update public.leagues l set draft = set_draft.draft where l.code = set_draft.code and l.owner = private.uid();
  if not found then raise exception 'Only the person who runs the league can do that.'; end if;
end $$;

-- The public API: thin calls that run as the person asking.
create function public.set_name(name text) returns void language sql set search_path = '' as $$ select private.set_name(name) $$;
create function public.create_league(name text, team text, season int, size int, scoring text, clock int, draft timestamptz default null)
returns text language sql set search_path = '' as $$ select private.create_league(name, team, season, size, scoring, clock, draft) $$;
create function public.peek_league(code text) returns jsonb language sql stable set search_path = '' as $$ select private.peek_league(code) $$;
create function public.join_league(code text, team text) returns void language sql set search_path = '' as $$ select private.join_league(code, team) $$;
create function public.leave_league(code text) returns void language sql set search_path = '' as $$ select private.leave_league(code) $$;
create function public.set_draft(code text, draft timestamptz) returns void language sql set search_path = '' as $$ select private.set_draft(code, draft) $$;

-- Functions are open to everyone by default. Signed-out visitors get only the invite preview.
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.set_name, public.create_league, public.peek_league, public.join_league, public.leave_league, public.set_draft from public, anon, authenticated;
grant usage on schema private to anon;
grant execute on function private.my_leagues, private.uid, private.set_name, private.create_league, private.peek_league, private.join_league, private.leave_league, private.set_draft to authenticated;
grant execute on function public.set_name, public.create_league, public.peek_league, public.join_league, public.leave_league, public.set_draft to authenticated;
grant execute on function private.peek_league, public.peek_league to anon;
