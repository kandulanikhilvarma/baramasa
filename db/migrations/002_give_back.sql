-- Preview orders are deleted after seven days. Their jars go back, or test orders would slowly empty the shop.
-- Runs as the owner because the site's own role may not delete people or payments.
create or replace function forget_preview() returns void
language plpgsql security definer set search_path = public as $$
begin
  with gone as (
    delete from orders where test and created_at < now() - interval '7 days' returning id, status
  ), back as (
    select i.lot_id, sum(i.qty)::int as n
    from items i join gone on gone.id = i.order_id
    where i.lot_id is not null and gone.status in ('held', 'paid')
    group by i.lot_id
  )
  update lots set taken = lots.taken - back.n from back where lots.id = back.lot_id;

  delete from chats where updated_at < now() - interval '7 days';
  delete from waiting where consent_at < now() - interval '7 days';
  delete from circle where consent_at < now() - interval '7 days';
  delete from users where created_at < now() - interval '30 days';
  delete from hits where seen_at < now() - interval '1 day';
end $$;

create function forget_user(p_user uuid) returns void
language sql security definer set search_path = public as $$
  delete from users where id = p_user;
$$;
