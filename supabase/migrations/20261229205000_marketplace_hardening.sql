-- NumberBridge Marketplace: additional security and operational safeguards.
-- Existing project migrations are preserved. Apply with: supabase db push.
begin;

-- A user may read their own profile but cannot change their role or suspension state.
alter table if exists public.profiles enable row level security;
drop policy if exists "profiles_update_own_safe" on public.profiles;
create policy "profiles_update_own_safe" on public.profiles
for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

-- The role and suspension fields are protected by column privileges and a trigger.
create or replace function public.protect_profile_privileges()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is not null and auth.uid() = old.id then
    if new.role is distinct from old.role
       or new.is_suspended is distinct from old.is_suspended then
      raise exception 'PROFILE_PRIVILEGE_CHANGE_FORBIDDEN';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists protect_profile_privileges on public.profiles;
create trigger protect_profile_privileges before update on public.profiles
for each row execute function public.protect_profile_privileges();

-- Prevent a customer from writing wallet balances or financial ledger entries directly.
alter table if exists public.wallets enable row level security;
alter table if exists public.wallet_transactions enable row level security;
drop policy if exists "wallets_read_own" on public.wallets;
create policy "wallets_read_own" on public.wallets
for select to authenticated using (user_id = auth.uid());
drop policy if exists "wallet_transactions_read_own" on public.wallet_transactions;
create policy "wallet_transactions_read_own" on public.wallet_transactions
for select to authenticated using (user_id = auth.uid());

-- Customers can only read their own activations and messages.
alter table if exists public.activations enable row level security;
alter table if exists public.sms_messages enable row level security;
drop policy if exists "activations_read_own" on public.activations;
create policy "activations_read_own" on public.activations
for select to authenticated using (user_id = auth.uid());
drop policy if exists "sms_messages_read_own" on public.sms_messages;
create policy "sms_messages_read_own" on public.sms_messages
for select to authenticated using (
  exists (select 1 from public.activations a where a.id = activation_id and a.user_id = auth.uid())
);

-- Deposit requests are user-readable/insertable only for the authenticated owner.
alter table if exists public.manual_deposits enable row level security;
drop policy if exists "manual_deposits_read_own" on public.manual_deposits;
create policy "manual_deposits_read_own" on public.manual_deposits
for select to authenticated using (user_id = auth.uid());
drop policy if exists "manual_deposits_submit_own" on public.manual_deposits;
create policy "manual_deposits_submit_own" on public.manual_deposits
for insert to authenticated with check (user_id = auth.uid() and status = 'pending');

-- Customers can only see their own notifications and support tickets.
alter table if exists public.notifications enable row level security;
drop policy if exists "notifications_read_own" on public.notifications;
create policy "notifications_read_own" on public.notifications
for select to authenticated using (user_id = auth.uid());
alter table if exists public.support_tickets enable row level security;
drop policy if exists "support_tickets_read_own" on public.support_tickets;
create policy "support_tickets_read_own" on public.support_tickets
for select to authenticated using (user_id = auth.uid());
drop policy if exists "support_tickets_create_own" on public.support_tickets;
create policy "support_tickets_create_own" on public.support_tickets
for insert to authenticated with check (user_id = auth.uid());

commit;
