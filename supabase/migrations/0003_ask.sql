-- Limits for the site's AI chat. Only the server function in supabase/functions/ask can call these.
-- Money is in millionths of a dollar. A visitor is a scrambled code that changes every day, never an address.
create table private.asks (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  visitor text,
  cost bigint not null check (cost >= 0)
);
create index on private.asks (at);
create index on private.asks (visitor, at);
alter table private.asks enable row level security;
revoke all on private.asks from public, anon, authenticated;

-- Holds the most a question can cost before it is asked, so many at once cannot run past a cap together.
create function public.ask_begin(who text, reserve bigint, minute_max int, day_max int, day_cap bigint, month_cap bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare n bigint;
begin
  if who is null or reserve is null or reserve <= 0 or minute_max is null or day_max is null or day_cap is null or month_cap is null then raise exception 'Missing value.'; end if;
  perform pg_advisory_xact_lock(7340211);
  update private.asks set visitor = null where visitor is not null and at < now() - interval '2 days';
  delete from private.asks where at < now() - interval '100 days';
  if (select count(*) from private.asks where visitor = who and at > now() - interval '1 minute') >= minute_max then return '{"stop": "minute"}'; end if;
  if (select count(*) from private.asks where visitor = who and at > now() - interval '1 day') >= day_max then return '{"stop": "day"}'; end if;
  if (select coalesce(sum(cost), 0) from private.asks where at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc') + reserve > month_cap
    or (select coalesce(sum(cost), 0) from private.asks where at > now() - interval '1 day') + reserve > day_cap then return '{"stop": "budget"}'; end if;
  insert into private.asks (visitor, cost) values (who, reserve) returning id into n;
  return jsonb_build_object('id', n);
end $$;

-- Replaces the amount held with what the question really cost.
create function public.ask_end(ask bigint, spent bigint) returns void
language sql security definer set search_path = '' as
$$ update private.asks set cost = spent where id = ask $$;

revoke execute on function public.ask_begin, public.ask_end from public, anon, authenticated;
grant execute on function public.ask_begin, public.ask_end to service_role;
