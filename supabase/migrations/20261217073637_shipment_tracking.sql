-- Shipment tracking: tables, access rules, write functions and live-update signals.

create type public.shipment_status as enum (
  'created', 'in_transit', 'delayed', 'missing', 'out_for_delivery', 'delivered'
);

-- The legal moves are data, so changing the workflow is an insert or delete here.
create table public.shipment_status_transitions (
  from_status public.shipment_status not null,
  to_status public.shipment_status not null,
  primary key (from_status, to_status)
);

insert into public.shipment_status_transitions (from_status, to_status) values
  ('created', 'in_transit'),
  ('created', 'delayed'),
  ('in_transit', 'in_transit'),
  ('in_transit', 'delayed'),
  ('in_transit', 'missing'),
  ('in_transit', 'out_for_delivery'),
  ('delayed', 'in_transit'),
  ('delayed', 'missing'),
  ('delayed', 'out_for_delivery'),
  ('missing', 'in_transit'),
  ('out_for_delivery', 'delayed'),
  ('out_for_delivery', 'missing'),
  ('out_for_delivery', 'delivered');

-- 80 random bits: knowing the number is what grants access to the public page.
create function public.generate_tracking_number() returns text
language sql volatile set search_path = ''
as $$ select 'DM-' || upper(encode(extensions.gen_random_bytes(10), 'hex')) $$;

create table public.shipments (
  id uuid primary key default gen_random_uuid(),
  tracking_number text not null unique default public.generate_tracking_number(),
  customer_name text not null check (char_length(customer_name) between 1 and 120),
  origin text not null check (char_length(origin) between 1 and 120),
  destination text not null check (char_length(destination) between 1 and 120),
  contents text not null check (char_length(contents) between 1 and 200),
  reams integer not null check (reams between 1 and 100000),
  promised_on date not null,
  status public.shipment_status not null default 'created',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index shipments_updated_at_idx on public.shipments (updated_at desc);
create index shipments_status_idx on public.shipments (status);

-- Append-only: no role is granted update or delete.
create table public.shipment_events (
  id bigint generated always as identity primary key,
  shipment_id uuid not null references public.shipments (id) on delete cascade,
  status public.shipment_status not null,
  location text not null check (char_length(location) between 1 and 120),
  note text not null default '' check (char_length(note) <= 500),
  recorded_by uuid references auth.users (id) on delete set null,
  recorded_at timestamptz not null default now()
);

create index shipment_events_shipment_idx on public.shipment_events (shipment_id, id desc);

create view public.shipment_status_counts with (security_invoker = true) as
  select status, count(*)::integer as total from public.shipments group by status;

-- Access rules ---------------------------------------------------------------

-- app_metadata can only be set with the secret key, so a self-made account is never staff.
create function public.is_staff() returns boolean
language sql stable set search_path = ''
as $$ select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'staff' $$;

alter table public.shipments enable row level security;
alter table public.shipment_events enable row level security;
alter table public.shipment_status_transitions enable row level security;

create policy "Staff read shipments" on public.shipments
  for select to authenticated using ((select public.is_staff()));
create policy "Staff read events" on public.shipment_events
  for select to authenticated using ((select public.is_staff()));
create policy "Staff read transitions" on public.shipment_status_transitions
  for select to authenticated using ((select public.is_staff()));

revoke all on public.shipments, public.shipment_events,
  public.shipment_status_transitions, public.shipment_status_counts
  from public, anon, authenticated;
grant select on public.shipments, public.shipment_events,
  public.shipment_status_transitions, public.shipment_status_counts
  to authenticated;
grant select, insert, update, delete on public.shipments, public.shipment_events to service_role;

-- Writes: the only way in -----------------------------------------------------

create function public.create_shipment(
  p_customer_name text,
  p_origin text,
  p_destination text,
  p_contents text,
  p_reams integer,
  p_promised_on date
) returns public.shipments
language plpgsql security definer set search_path = ''
as $$
declare
  v_shipment public.shipments;
begin
  if not public.is_staff() then
    raise exception 'not_staff' using errcode = '42501';
  end if;

  insert into public.shipments
    (customer_name, origin, destination, contents, reams, promised_on, created_by)
  values
    (p_customer_name, p_origin, p_destination, p_contents, p_reams, p_promised_on, auth.uid())
  returning * into v_shipment;

  insert into public.shipment_events (shipment_id, status, location, recorded_by)
  values (v_shipment.id, v_shipment.status, v_shipment.origin, auth.uid());

  return v_shipment;
end $$;

create function public.record_shipment_status(
  p_shipment_id uuid,
  p_status public.shipment_status,
  p_location text,
  p_note text default ''
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_current public.shipment_status;
begin
  if not public.is_staff() then
    raise exception 'not_staff' using errcode = '42501';
  end if;

  -- The lock makes two people updating the same shipment take turns.
  select status into v_current from public.shipments where id = p_shipment_id for update;
  if not found then
    raise exception 'shipment_not_found' using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.shipment_status_transitions
    where from_status = v_current and to_status = p_status
  ) then
    raise exception 'illegal_transition' using errcode = 'P0001';
  end if;

  update public.shipments set status = p_status, updated_at = now() where id = p_shipment_id;
  insert into public.shipment_events (shipment_id, status, location, note, recorded_by)
  values (p_shipment_id, p_status, p_location, p_note, auth.uid());
end $$;

-- Public tracking: one shipment, by exact number, without the customer's name.
create function public.track_shipment(p_tracking_number text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'trackingNumber', s.tracking_number,
    'status', s.status,
    'origin', s.origin,
    'destination', s.destination,
    'contents', s.contents,
    'reams', s.reams,
    'promisedOn', s.promised_on,
    'events', (
      select jsonb_agg(jsonb_build_object(
        'id', e.id, 'status', e.status, 'location', e.location,
        'note', e.note, 'recordedAt', e.recorded_at
      ) order by e.id desc)
      from public.shipment_events e where e.shipment_id = s.id
    )
  )
  from public.shipments s
  where s.tracking_number = p_tracking_number
$$;

-- Live updates ----------------------------------------------------------------

-- Signals are empty. Screens refetch when they hear one, so access is checked on every read.
create function public.announce_shipment_event() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform realtime.send('{}'::jsonb, 'changed', 'staff:shipments', true);
  perform realtime.send('{}'::jsonb, 'changed', 'tracking:' || s.tracking_number, true)
    from public.shipments s where s.id = new.shipment_id;
  return null;
end $$;

create trigger announce_shipment_event
  after insert on public.shipment_events
  for each row execute function public.announce_shipment_event();

-- Select only: with no insert policy, clients can listen but never send.
create policy "Staff hear board signals" on realtime.messages
  for select to authenticated
  using (
    extension = 'broadcast'
    and (select realtime.topic()) = 'staff:shipments'
    and (select public.is_staff())
  );
create policy "Holders of a tracking number hear its signals" on realtime.messages
  for select to anon, authenticated
  using (extension = 'broadcast' and (select realtime.topic()) like 'tracking:%');

-- Functions are callable by everyone unless revoked.
revoke execute on function
  public.generate_tracking_number(),
  public.is_staff(),
  public.create_shipment(text, text, text, text, integer, date),
  public.record_shipment_status(uuid, public.shipment_status, text, text),
  public.track_shipment(text),
  public.announce_shipment_event()
  from public, anon, authenticated;
grant execute on function
  public.is_staff(),
  public.create_shipment(text, text, text, text, integer, date),
  public.record_shipment_status(uuid, public.shipment_status, text, text)
  to authenticated;
grant execute on function public.track_shipment(text) to anon, authenticated;
