-- Head coaches in the draft: every team ends with one, in a 14th round. Run it once, together with supabase/players.sql, which adds the 32 coaches.
-- Drafts that began earlier keep their 13 rounds and no coach. js/draft.js follows the same rules.
-- Afterwards set COACHES_LIVE to true in js/leagues.js.
begin;

alter table public.players drop constraint players_pos_check;
alter table public.players add constraint players_pos_check check (pos in ('QB', 'RB', 'WR', 'TE', 'HC'));
alter table public.drafts add column rounds int not null default 13 check (rounds in (13, 14));

drop function private.open_spots(uuid, boolean);
-- Which positions a team may still take, as in 0002_draft.sql, and in 14 rounds also exactly one head coach. `calm` leaves the coach for the last rounds.
create or replace function private.open_spots(team uuid, calm boolean, rounds int) returns text[] language sql stable security definer set search_path = '' as $$
  with have as (
    select count(*) n, count(*) filter (where p.pos = 'QB') qb, count(*) filter (where p.pos = 'RB') rb, count(*) filter (where p.pos = 'WR') wr, count(*) filter (where p.pos = 'TE') te, count(*) filter (where p.pos = 'HC') hc
    from public.picks k join public.players p on p.id = k.player where k.team = open_spots.team
  ), next as (
    select v.pos, h.n, h.qb + (v.pos = 'QB')::int qb, h.rb + (v.pos = 'RB')::int rb, h.wr + (v.pos = 'WR')::int wr, h.te + (v.pos = 'TE')::int te, h.hc + (v.pos = 'HC')::int hc
    from have h, (values ('QB'), ('RB'), ('WR'), ('TE'), ('HC')) v(pos)
  )
  select coalesce(array_agg(pos), '{}') from next
  where qb <= 3 and te <= 3 and rb <= 8 and wr <= 8 and hc <= case when rounds > 13 then 1 else 0 end
    and greatest(0, 1 - qb) + greatest(0, 2 - rb) + greatest(0, 2 - wr) + greatest(0, 1 - te)
      + case when rounds > 13 then greatest(0, 1 - hc) else 0 end + greatest(0, 1 - greatest(0, rb - 2) - greatest(0, wr - 2) - greatest(0, te - 1)) <= rounds - 1 - n
    and not (calm and pos = 'HC' and n < 10)
    and not (calm and ((pos = 'QB' and qb > case when n < 9 then 1 else 2 end) or (pos = 'TE' and te > case when n < 9 then 1 else 2 end)))
$$;

create or replace function private.catch_up(l public.leagues) returns void language plpgsql security definer set search_path = '' as $$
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
    spots := private.open_spots(t, true, d.rounds);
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
    if n = l.size * d.rounds then d.done_at := now(); end if;
  end loop;
  update public.drafts x set turn_at = d.turn_at, done_at = d.done_at where x.league = l.id;
end $$;

create or replace function private.make_pick(code text, player text) returns void language plpgsql security definer set search_path = '' as $$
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
  if not p.pos = any (private.open_spots(mine, false, d.rounds)) then raise exception 'You need that spot for another position.'; end if;
  insert into public.picks (league, number, team, player, auto) values (l.id, n + 1, mine, p.id, false);
  update public.drafts x set turn_at = now(), done_at = case when n + 1 = l.size * d.rounds then now() end where x.league = l.id;
  perform private.catch_up(l);
end $$;

create or replace function private.draft_state(code text, since int) returns jsonb language plpgsql security definer set search_path = '' as $$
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
  return jsonb_build_object('started', d.league is not null, 'done', d.done_at is not null, 'rounds', coalesce(d.rounds, 14), 'host', l.owner = me,
    'left', extract(epoch from d.turn_at - now()) + l.clock,
    'teams', (select jsonb_agg(jsonb_build_object('name', t.name, 'by', p.name, 'mine', t.id = mine.id, 'auto', coalesce(q.auto, false)) order by array_position(d.turns, t.id), t.joined_at)
      from public.teams t join public.profiles p on p.id = t.person left join public.plans q on q.team = t.id where t.league = l.id),
    'picks', (select coalesce(jsonb_agg(jsonb_build_array(k.number, k.player, k.auto) order by k.number), '[]') from public.picks k where k.league = l.id and k.number > draft_state.since),
    'shortlist', (select coalesce(to_jsonb(q.shortlist), '[]') from (select 1) o left join public.plans q on q.team = mine.id));
end $$;

create or replace function private.start_draft(code text) returns void language plpgsql security definer set search_path = '' as $$
declare l public.leagues := private.my_league(code);
begin
  -- The same lock as joining, so the teams can't change while the order is drawn.
  perform 1 from public.leagues x where x.id = l.id for update;
  if l.owner <> private.uid() then raise exception 'Only the person who runs the league can start the draft.'; end if;
  if (select count(*) from public.teams t where t.league = l.id) < l.size then raise exception 'The draft can start when every spot is taken.'; end if;
  -- The first pick gets a little extra time, so everyone can see the order.
  insert into public.drafts (league, turns, turn_at, rounds)
    select l.id, array_agg(t.id order by gen_random_uuid()), now() + interval '15 seconds', 14 from public.teams t where t.league = l.id
    on conflict do nothing;
end $$;

revoke execute on function private.open_spots(uuid, boolean, int) from public, anon, authenticated;

commit;
