
create policy "brand assets read" on storage.objects for select to anon, authenticated using (bucket_id = 'brand-assets');

alter table public.activations add column provider_name text not null default '';
grant select (provider_name) on public.activations to authenticated;
create or replace function public.activation_set_provider_name() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select p.name into new.provider_name from public.providers p where p.id = new.provider_id;
  new.provider_name := coalesce(new.provider_name, '');
  return new;
end $$;
revoke execute on function public.activation_set_provider_name() from public, anon, authenticated;
create trigger t_provider_name before insert on public.activations for each row execute function public.activation_set_provider_name();

create or replace function public.wallet_summary()
returns table (total_deposits numeric, total_purchases numeric, total_refunds numeric)
language sql stable security invoker set search_path = public as $$
  select coalesce(sum(amount) filter (where type = 'deposit'), 0),
         coalesce(-sum(amount) filter (where type = 'purchase'), 0),
         coalesce(sum(amount) filter (where type = 'refund'), 0)
  from public.wallet_transactions where user_id = (select auth.uid())
$$;
revoke execute on function public.wallet_summary() from public, anon;
grant execute on function public.wallet_summary() to authenticated, service_role;
