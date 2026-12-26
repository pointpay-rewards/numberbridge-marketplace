
create table public.admin_invites (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
grant all on public.admin_invites to service_role;
alter table public.admin_invites enable row level security;

create or replace function public.grant_invited_admin() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null and exists (select 1 from public.admin_invites where email = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
    delete from public.admin_invites where email = lower(new.email);
  end if;
  return new;
end $$;
revoke execute on function public.grant_invited_admin() from public, anon, authenticated;
create trigger on_auth_user_confirmed after insert or update of email_confirmed_at on auth.users
  for each row execute function public.grant_invited_admin();

insert into public.admin_invites (email) values ('gtb18net@gmail.com');
