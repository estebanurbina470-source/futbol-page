-- The draft room. Every pick goes through the functions below, one at a time, and the database keeps the clock:
-- whoever looks at the draft next also makes the picks that are overdue, so nothing has to run in the background.
-- js/draft.js follows the same rules. The players come from supabase/players.sql.

create table public.players (
  id text primary key,
  name text not null,
  pos text not null check (pos in ('QB', 'RB', 'WR', 'TE')),
  team text not null,
  ranks int[] -- in PPR, half PPR and standard scoring. Empty for a player who can't be picked.
);

create table public.drafts (
  league uuid primary key references public.leagues on delete cascade,
  turns uuid[] not null, -- the teams in the order of round 1
  turn_at timestamptz not null, -- when the current pick's time started
  done_at timestamptz
);

create table public.picks (
  league uuid not null references public.leagues on delete cascade,
  number int not null,
  team uuid not null references public.teams on delete cascade,
  player text not null references public.players,
  auto boolean not null,
  picked_at timestamptz not null default now(),
  primary key (league, number),
  unique (league, player)
);
create index on public.picks (team);
create index on public.picks (player);

-- A person's own plan for the draft. Nobody else in the league can see it.
create table public.plans (
  team uuid primary key references public.teams on delete cascade,
  auto boolean not null default false,
  shortlist text[] not null default '{}' check (cardinality(shortlist) <= 100)
);

alter table public.players enable row level security;
alter table public.drafts enable row level security;
alter table public.picks enable row level security;
alter table public.plans enable row level security;
revoke all on public.players, public.drafts, public.picks, public.plans from anon, authenticated;
grant select on public.players, public.drafts, public.picks, public.plans to authenticated;

create policy "see the players" on public.players for select to authenticated using (true);
create policy "see drafts in your leagues" on public.drafts for select to authenticated
  using (league in (select private.my_leagues()));
create policy "see picks in your leagues" on public.picks for select to authenticated
  using (league in (select private.my_leagues()));
create policy "see your own plan" on public.plans for select to authenticated
  using (team in (select id from public.teams where person = (select auth.uid())));

create function private.my_league(code text) returns public.leagues language plpgsql stable security definer set search_path = '' as $$
declare me uuid := private.uid(); l public.leagues;
begin
  select x.* into l from public.leagues x join public.teams t on t.league = x.id where x.code = upper(btrim(my_league.code)) and t.person = me;
  if not found then raise exception 'You are not in this league.'; end if;
  return l;
end $$;

-- The order turns around each round.
create function private.turn(turns uuid[], number int) returns uuid language sql immutable set search_path = '' as $$
  select case when (number - 1) / n % 2 = 0 then turns[(number - 1) % n + 1] else turns[n - (number - 1) % n] end from (select cardinality(turns) n) s
$$;

-- Which positions a team may still take: it has to end with QB, 2 RB, 2 WR, TE and a flex among 13 players,
-- and nobody can hoard a position. `calm` also waits with a second QB or TE and never takes a third, for picks made on someone's behalf.
create function private.open_spots(team uuid, calm boolean) returns text[] language sql stable security definer set search_path = '' as $$
  with have as (
    select count(*) n, count(*) filter (where p.pos = 'QB') qb, count(*) filter (where p.pos = 'RB') rb, count(*) filter (where p.pos = 'WR') wr, count(*) filter (where p.pos = 'TE') te
    from public.picks k join public.players p on p.id = k.player where k.team = open_spots.team
  ), next as (
    select v.pos, h.n, h.qb + (v.pos = 'QB')::int qb, h.rb + (v.pos = 'RB')::int rb, h.wr + (v.pos = 'WR')::int wr, h.te + (v.pos = 'TE')::int te
    from have h, (values ('QB'), ('RB'), ('WR'), ('TE')) v(pos)
  )
  select coalesce(array_agg(pos), '{}') from next
  where qb <= 3 and te <= 3 and rb <= 8 and wr <= 8
    and greatest(0, 1 - qb) + greatest(0, 2 - rb) + greatest(0, 2 - wr) + greatest(0, 1 - te)
      + greatest(0, 1 - greatest(0, rb - 2) - greatest(0, wr - 2) - greatest(0, te - 1)) <= 12 - n
    and not (calm and ((pos = 'QB' and qb > case when n < 9 then 1 else 2 end) or (pos = 'TE' and te > case when n < 9 then 1 else 2 end)))
$$;

-- Make every pick that is due. Call it with the draft's row locked.
create function private.catch_up(l public.leagues) returns void language plpgsql security definer set search_path = '' as $$
declare d public.drafts; n int; t uuid; plan public.plans; late boolean; who text; spots text[]; ends timestamptz;
begin
  select * into d from public.drafts x where x.league = l.id;
  select count(*) into n from public.picks k where k.league = l.id;
  while d.done_at is null loop
    t := private.turn(d.turns, n + 1);
    select * into plan from public.plans x where x.team = t;
    ends := d.turn_at + make_interval(secs => l.clock);
    -- Two spare seconds, so a pick sent at the last moment still counts.
    late := now() >= ends + interval '2 seconds';
    exit when not late and not coalesce(plan.auto, false);
    spots := private.open_spots(t, true);
    select p.id into who from public.players p
      where p.ranks is not null and p.pos = any (spots) and not exists (select 1 from public.picks k where k.league = l.id and k.player = p.id)
      order by array_position(plan.shortlist, p.id) nulls last, p.ranks[case l.scoring when 'ppr' then 1 when 'half' then 2 else 3 end], p.id limit 1;
    n := n + 1;
    insert into public.picks (league, number, team, player, auto) values (l.id, n, t, who, true);
    if late and not coalesce(plan.auto, false) then
      d.turn_at := ends;
      -- Whoever misses a turn is probably away, so the next ones don't keep everybody waiting. Slow drafts give the full time every round.
      if l.clock < 3600 then insert into public.plans (team, auto) values (t, true) on conflict (team) do update set auto = true; end if;
    end if;
    if n = l.size * 13 then d.done_at := now(); end if;
  end loop;
  update public.drafts x set turn_at = d.turn_at, done_at = d.done_at where x.league = l.id;
end $$;

-- Everything the draft page shows. `since` is the last pick the page already has.
create function private.draft_state(code text, since int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := private.uid(); l public.leagues := private.my_league(code); d public.drafts; n int; mine public.teams; due boolean;
begin
  select * into mine from public.teams t where t.league = l.id and t.person = me;
  select * into d from public.drafts x where x.league = l.id;
  if found and d.done_at is null then
    select count(*) into n from public.picks k where k.league = l.id;
    select now() >= d.turn_at + make_interval(secs => l.clock + 2) or exists (select 1 from public.plans p where p.auto and p.team = private.turn(d.turns, n + 1)) into due;
    if due then
      perform 1 from public.drafts x where x.league = l.id for update;
      perform private.catch_up(l);
      select * into d from public.drafts x where x.league = l.id;
    end if;
  end if;
  return jsonb_build_object('started', d.league is not null, 'done', d.done_at is not null, 'host', l.owner = me,
    'left', extract(epoch from d.turn_at - now()) + l.clock,
    'teams', (select jsonb_agg(jsonb_build_object('name', t.name, 'by', p.name, 'mine', t.id = mine.id, 'auto', coalesce(q.auto, false)) order by array_position(d.turns, t.id), t.joined_at)
      from public.teams t join public.profiles p on p.id = t.person left join public.plans q on q.team = t.id where t.league = l.id),
    'picks', (select coalesce(jsonb_agg(jsonb_build_array(k.number, k.player, k.auto) order by k.number), '[]') from public.picks k where k.league = l.id and k.number > draft_state.since),
    'shortlist', (select coalesce(to_jsonb(q.shortlist), '[]') from (select 1) o left join public.plans q on q.team = mine.id));
end $$;

create function private.start_draft(code text) returns void language plpgsql security definer set search_path = '' as $$
declare l public.leagues := private.my_league(code);
begin
  -- The same lock as joining, so the teams can't change while the order is drawn.
  perform 1 from public.leagues x where x.id = l.id for update;
  if l.owner <> private.uid() then raise exception 'Only the person who runs the league can start the draft.'; end if;
  if (select count(*) from public.teams t where t.league = l.id) < l.size then raise exception 'The draft can start when every spot is taken.'; end if;
  -- The first pick gets a little extra time, so everyone can see the order.
  insert into public.drafts (league, turns, turn_at)
    select l.id, array_agg(t.id order by gen_random_uuid()), now() + interval '15 seconds' from public.teams t where t.league = l.id
    on conflict do nothing;
end $$;

create function private.make_pick(code text, player text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.uid(); l public.leagues := private.my_league(code); d public.drafts; n int; mine uuid; p public.players;
begin
  select id into mine from public.teams t where t.league = l.id and t.person = me;
  perform 1 from public.drafts x where x.league = l.id for update;
  if not found then raise exception 'The draft has not started yet.'; end if;
  perform private.catch_up(l);
  select * into d from public.drafts x where x.league = l.id;
  select count(*) into n from public.picks k where k.league = l.id;
  -- Say no without an error: an error would also undo the overdue picks made above.
  if d.done_at is not null or private.turn(d.turns, n + 1) <> mine then return; end if;
  select * into p from public.players x where x.id = make_pick.player and x.ranks is not null;
  if not found then raise exception 'That player is not in this draft.'; end if;
  if exists (select 1 from public.picks k where k.league = l.id and k.player = p.id) then raise exception '% is already taken.', p.name; end if;
  if not p.pos = any (private.open_spots(mine, false)) then raise exception 'You need that spot for another position.'; end if;
  insert into public.picks (league, number, team, player, auto) values (l.id, n + 1, mine, p.id, false);
  update public.drafts x set turn_at = now(), done_at = case when n + 1 = l.size * 13 then now() end where x.league = l.id;
  perform private.catch_up(l);
end $$;

create function private.set_plan(code text, auto boolean, shortlist text[]) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.uid(); l public.leagues := private.my_league(code); mine uuid; d public.drafts;
begin
  select id into mine from public.teams t where t.league = l.id and t.person = me;
  select * into d from public.drafts x where x.league = l.id for update;
  if found then perform private.catch_up(l); select * into d from public.drafts x where x.league = l.id; end if;
  insert into public.plans (team, auto, shortlist) values (mine, coalesce(set_plan.auto, false), coalesce(set_plan.shortlist, '{}'))
    on conflict (team) do update set auto = coalesce(set_plan.auto, plans.auto), shortlist = coalesce(set_plan.shortlist, plans.shortlist);
  if set_plan.auto and d.done_at is null and private.turn(d.turns, 1 + (select count(*)::int from public.picks k where k.league = l.id)) = mine then
    update public.drafts x set turn_at = now() where x.league = l.id;
    perform private.catch_up(l);
  end if;
end $$;

-- Once a draft has started its teams and its time are fixed.
create or replace function private.leave_league(code text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := private.uid(); l public.leagues;
begin
  select * into l from public.leagues x where x.code = leave_league.code for update;
  if l.owner = me then delete from public.leagues x where x.id = l.id; return; end if;
  if exists (select 1 from public.drafts d where d.league = l.id) then raise exception 'The draft has started, so teams can no longer leave.'; end if;
  delete from public.teams t where t.league = l.id and t.person = me;
end $$;

create or replace function private.set_draft(code text, draft timestamptz) returns void language plpgsql security definer set search_path = '' as $$
begin
  if set_draft.draft < now() then raise exception 'Pick a draft time in the future.'; end if;
  if exists (select 1 from public.drafts d join public.leagues l on l.id = d.league where l.code = set_draft.code) then raise exception 'The draft has already started.'; end if;
  update public.leagues l set draft = set_draft.draft where l.code = set_draft.code and l.owner = private.uid();
  if not found then raise exception 'Only the person who runs the league can do that.'; end if;
end $$;

create function public.draft_state(code text, since int default 0) returns jsonb language sql set search_path = '' as $$ select private.draft_state(code, since) $$;
create function public.start_draft(code text) returns void language sql set search_path = '' as $$ select private.start_draft(code) $$;
create function public.make_pick(code text, player text) returns void language sql set search_path = '' as $$ select private.make_pick(code, player) $$;
create function public.set_plan(code text, auto boolean default null, shortlist text[] default null) returns void language sql set search_path = '' as $$ select private.set_plan(code, auto, shortlist) $$;

revoke execute on function private.my_league, private.turn, private.open_spots, private.catch_up, private.draft_state, private.start_draft, private.make_pick, private.set_plan from public, anon, authenticated;
revoke execute on function public.draft_state, public.start_draft, public.make_pick, public.set_plan from public, anon, authenticated;
grant execute on function private.draft_state, private.start_draft, private.make_pick, private.set_plan to authenticated;
grant execute on function public.draft_state, public.start_draft, public.make_pick, public.set_plan to authenticated;
