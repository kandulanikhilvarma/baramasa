-- A lot is anything with a limited count: a batch of jars or the seats at a tasting.
create table lots (
  id        text primary key,
  product   text not null,
  day       date not null,
  capacity  int  not null check (capacity >= 0),
  taken     int  not null default 0,
  closed    boolean not null default false,
  check (taken between 0 and capacity)
);

create table users (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(name) between 1 and 60),
  created_at timestamptz not null default now()
);

create table credentials (
  id         text primary key,
  user_id    uuid not null references users on delete cascade,
  public_key text not null,
  counter    bigint not null default 0,
  transports text[] not null default '{}'
);
create index credentials_user on credentials (user_id);

create table orders (
  id          uuid primary key default gen_random_uuid(),
  key_hash    text not null,
  user_id     uuid references users on delete set null,
  status      text not null default 'held' check (status in ('held', 'paid', 'expired', 'cancelled', 'refund_due')),
  lang        text not null default 'en',
  items_total int not null check (items_total >= 0),
  delivery    int not null check (delivery >= 0),
  test        boolean not null default true,
  hold_until  timestamptz not null,
  pay_ref     text,
  paid_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index orders_held on orders (hold_until) where status = 'held';
create index orders_user on orders (user_id);

create table parcels (
  id       bigint generated always as identity primary key,
  order_id uuid not null references orders on delete cascade,
  name     text not null,
  phone    text not null,
  address  text not null,
  pincode  text not null check (pincode ~ '^[1-8][0-9]{5}$'),
  gift     jsonb,
  stage    text not null default 'booked' check (stage in ('booked', 'cooked', 'packed', 'on_the_way', 'delivered')),
  tracking text
);
create index parcels_order on parcels (order_id);

create table items (
  id        bigint generated always as identity primary key,
  order_id  uuid not null references orders on delete cascade,
  parcel_id bigint references parcels on delete cascade,
  lot_id    text references lots,
  kind      text not null check (kind in ('jar', 'seat', 'plan')),
  product   text not null,
  qty       int  not null check (qty between 1 and 20),
  price     int  not null check (price >= 0),
  arrive    date,
  extra     jsonb
);
create index items_order on items (order_id);
create index items_lot on items (lot_id);

create table payments (
  event_id   text primary key,
  order_id   uuid not null references orders on delete cascade,
  provider   text not null,
  amount     int  not null,
  outcome    text not null,
  created_at timestamptz not null default now()
);
create index payments_order on payments (order_id);

create table waiting (
  product    text not null,
  contact    text not null,
  lang       text not null default 'en',
  consent_at timestamptz not null default now(),
  primary key (product, contact)
);

create table circle (
  contact    text primary key,
  lang       text not null default 'en',
  consent_at timestamptz not null default now()
);

create table chats (
  id           uuid primary key default gen_random_uuid(),
  key_hash     text not null,
  channel      text not null default 'web' check (channel in ('web', 'whatsapp')),
  contact      text unique,
  needs_person boolean not null default false,
  updated_at   timestamptz not null default now()
);

create table messages (
  id         bigint generated always as identity primary key,
  chat_id    uuid not null references chats on delete cascade,
  outside_id text unique,
  who        text not null check (who in ('buyer', 'assistant', 'person')),
  state      text not null default 'sent' check (state in ('sent', 'draft', 'dropped')),
  body       text not null,
  picks      text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index messages_chat on messages (chat_id, id);
create index messages_draft on messages (id) where state = 'draft';

create table reviews (
  id         bigint generated always as identity primary key,
  order_id   uuid references orders on delete set null,
  product    text not null,
  name       text not null,
  stars      int  not null check (stars between 1 and 5),
  body       text not null check (length(body) between 10 and 600),
  state      text not null default 'waiting' check (state in ('waiting', 'shown', 'hidden')),
  created_at timestamptz not null default now(),
  unique (order_id, product)
);
create index reviews_shown on reviews (product) where state = 'shown';

create table hits (
  key     text not null,
  slot    bigint not null,
  n       int not null default 1,
  seen_at timestamptz not null default now(),
  primary key (key, slot)
);

-- Counts one try and says whether it is still within the limit.
create function allow(p_key text, p_max int, p_seconds int) returns boolean
language plpgsql as $$
declare
  v_slot bigint := floor(extract(epoch from now()) / p_seconds);
  v_n int;
begin
  insert into hits (key, slot) values (p_key, v_slot)
  on conflict (key, slot) do update set n = hits.n + 1
  returning n into v_n;
  return v_n <= p_max;
end $$;

-- Gives jars back when a buyer does not pay within the hold.
create function release_expired() returns int
language plpgsql as $$
declare
  v_count int;
begin
  with gone as (
    update orders set status = 'expired'
    where id in (select id from orders where status = 'held' and hold_until < now() order by id for update skip locked)
    returning id
  ), back as (
    select i.lot_id, sum(i.qty)::int as n
    from items i join gone on gone.id = i.order_id
    where i.lot_id is not null
    group by i.lot_id
  ), freed as (
    update lots set taken = lots.taken - back.n from back where lots.id = back.lot_id returning 1
  )
  select count(*) into v_count from gone;
  return v_count;
end $$;

-- Takes the jars and writes the order in one step. Any full batch undoes all of it.
-- Lots are locked in id order so two buyers cannot block each other.
create function hold_order(p jsonb) returns uuid
language plpgsql as $$
declare
  v_order uuid;
  v_parcel bigint;
  v_lot record;
  r_parcel jsonb;
  r_item jsonb;
begin
  perform release_expired();

  for v_lot in
    select x->>'lot' as id, min(x->>'product') as product, min(x->>'day')::date as day,
           max((x->>'capacity')::int) as capacity, sum((x->>'qty')::int)::int as qty
    from jsonb_array_elements(p->'parcels') parcel, jsonb_array_elements(parcel->'items') x
    where x->>'lot' is not null
    group by 1 order by 1
  loop
    insert into lots (id, product, day, capacity)
    values (v_lot.id, v_lot.product, v_lot.day, v_lot.capacity)
    on conflict (id) do nothing;
    update lots set taken = taken + v_lot.qty
    where id = v_lot.id and not closed and taken + v_lot.qty <= capacity;
    if not found then
      raise exception 'full:%', v_lot.id using errcode = 'P0001';
    end if;
  end loop;

  insert into orders (key_hash, user_id, lang, items_total, delivery, test, hold_until)
  values (p->>'key_hash', (p->>'user_id')::uuid, p->>'lang', (p->>'items_total')::int, (p->>'delivery')::int,
          (p->>'test')::boolean, now() + interval '15 minutes')
  returning id into v_order;

  for r_parcel in select * from jsonb_array_elements(p->'parcels') loop
    insert into parcels (order_id, name, phone, address, pincode, gift)
    values (v_order, r_parcel->>'name', r_parcel->>'phone', r_parcel->>'address', r_parcel->>'pincode',
            nullif(r_parcel->'gift', 'null'::jsonb))
    returning id into v_parcel;
    for r_item in select * from jsonb_array_elements(r_parcel->'items') loop
      insert into items (order_id, parcel_id, lot_id, kind, product, qty, price, arrive, extra)
      values (v_order, v_parcel, r_item->>'lot', r_item->>'kind', r_item->>'product', (r_item->>'qty')::int,
              (r_item->>'price')::int, (r_item->>'arrive')::date, nullif(r_item->'extra', 'null'::jsonb));
    end loop;
  end loop;
  return v_order;
end $$;

-- Safe to call twice with the same event. A payment that lands after the hold ran out
-- takes the jars again if they are still there, and is marked for refund if not.
create function pay_order(p_order uuid, p_event text, p_provider text, p_amount int) returns text
language plpgsql as $$
declare
  v_order orders;
  v_seen text;
  v_need int;
  v_got int;
begin
  select * into v_order from orders where id = p_order for update;
  if not found then return 'missing'; end if;
  select outcome into v_seen from payments where event_id = p_event;
  if found then return v_seen; end if;

  if p_amount <> v_order.items_total + v_order.delivery then
    v_seen := 'wrong_amount';
  elsif v_order.status = 'paid' then
    v_seen := 'already_paid';
  elsif v_order.status = 'held' then
    v_seen := 'paid';
  elsif v_order.status = 'expired' then
    select count(distinct lot_id) into v_need from items where order_id = p_order;
    begin
      update lots set taken = taken + want.n
      from (select lot_id, sum(qty)::int n from items where order_id = p_order and lot_id is not null group by lot_id) want
      where lots.id = want.lot_id and not closed and taken + want.n <= capacity;
      get diagnostics v_got = row_count;
      if v_got < v_need then raise exception 'gone'; end if;
      v_seen := 'paid';
    exception when raise_exception then
      v_seen := 'refund_due';
    end;
  else
    v_seen := 'refund_due';
  end if;

  insert into payments (event_id, order_id, provider, amount, outcome)
  values (p_event, p_order, p_provider, p_amount, v_seen);
  if v_seen = 'paid' then
    update orders set status = 'paid', paid_at = now(), pay_ref = p_event where id = p_order;
  elsif v_seen = 'refund_due' then
    update orders set status = 'refund_due', pay_ref = p_event where id = p_order;
  end if;
  return v_seen;
end $$;

-- This site is a preview. What people type into it goes after seven days.
create function forget_preview() returns void
language sql as $$
  delete from orders where test and created_at < now() - interval '7 days';
  delete from chats where updated_at < now() - interval '7 days';
  delete from waiting where consent_at < now() - interval '7 days';
  delete from circle where consent_at < now() - interval '7 days';
  delete from hits where seen_at < now() - interval '1 day';
$$;
