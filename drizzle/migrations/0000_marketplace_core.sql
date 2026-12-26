
-- ========== ENUMS ==========
create type public.app_role as enum ('admin','customer');
create type public.activation_status as enum ('pending','waiting_sms','sms_received','completed','cancelled','expired','refunded');
create type public.wallet_tx_type as enum ('deposit','purchase','refund','admin_credit','admin_debit');
create type public.deposit_status as enum ('pending','approved','rejected');
create type public.ticket_status as enum ('open','answered','closed');

create or replace function public.set_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

-- ========== PROFILES / ROLES ==========
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  country_code text check (country_code is null or country_code ~ '^[A-Z]{2}$'),
  phone text,
  language text not null default 'pt' check (language in ('pt','en')),
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_email_idx on public.profiles (lower(email));
grant select on public.profiles to authenticated;
grant update (full_name, phone, language) on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "profiles select own or admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "profiles update own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "roles select own or admin" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- ========== WALLETS ==========
create table public.wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  balance numeric(14,2) not null default 0 check (balance >= 0),
  currency text not null default 'MZN',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.wallets to authenticated;
grant all on public.wallets to service_role;
alter table public.wallets enable row level security;
create policy "wallets select own or admin" on public.wallets for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create trigger wallets_updated before update on public.wallets for each row execute function public.set_updated_at();

create table public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type public.wallet_tx_type not null,
  amount numeric(14,2) not null check (amount <> 0),
  balance_after numeric(14,2) not null check (balance_after >= 0),
  description text not null default '',
  reference_type text,
  reference_id uuid,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index wallet_tx_user_idx on public.wallet_transactions (user_id, created_at desc);
create unique index wallet_tx_once_idx on public.wallet_transactions (type, reference_id)
  where reference_id is not null and type in ('deposit','purchase','refund');
grant select on public.wallet_transactions to authenticated;
grant all on public.wallet_transactions to service_role;
alter table public.wallet_transactions enable row level security;
create policy "wallet tx select own or admin" on public.wallet_transactions for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- ========== CATALOG ==========
create table public.countries (
  id uuid primary key default gen_random_uuid(),
  iso_code text not null unique check (iso_code ~ '^[A-Z]{2}$'),
  name_pt text not null,
  name_en text not null default '',
  dial_code text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.operators (
  id uuid primary key default gen_random_uuid(),
  country_id uuid not null references public.countries(id) on delete cascade,
  name text not null,
  code text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (country_id, code)
);
create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  category text not null default 'Outros',
  icon_url text,
  is_active boolean not null default true,
  is_popular boolean not null default false,
  margin_percent numeric(7,2) not null default 0 check (margin_percent >= 0),
  supported_countries text[],
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.providers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  adapter_key text not null unique check (adapter_key ~ '^[a-z0-9_-]+$'),
  is_active boolean not null default false,
  priority integer not null default 100,
  markup_percent numeric(7,2) not null default 0 check (markup_percent >= 0),
  currency text not null default 'USD',
  exchange_rate numeric(14,6) not null default 1 check (exchange_rate > 0),
  supports_cancel boolean not null default false,
  refund_on_cancel boolean not null default true,
  refund_on_expiry boolean not null default true,
  cancel_min_wait_seconds integer not null default 0 check (cancel_min_wait_seconds >= 0),
  activation_ttl_minutes integer not null default 20 check (activation_ttl_minutes > 0),
  health_status text not null default 'unknown' check (health_status in ('unknown','ok','error')),
  last_sync_at timestamptz,
  last_error text,
  last_error_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.provider_credentials (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  label text not null default 'api_key',
  secret_name text not null check (secret_name ~ '^[A-Z_][A-Z0-9_]*$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider_id, label)
);
create table public.provider_services (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  country_id uuid not null references public.countries(id) on delete cascade,
  operator_id uuid references public.operators(id) on delete cascade,
  provider_service_code text not null,
  provider_country_code text not null,
  provider_operator_code text,
  cost_price numeric(14,4) not null check (cost_price >= 0),
  available_count integer not null default 0 check (available_count >= 0),
  is_active boolean not null default true,
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index provider_services_uniq on public.provider_services (provider_id, service_id, country_id, operator_id) nulls not distinct;
create index provider_services_country_idx on public.provider_services (country_id, service_id);
create index provider_services_service_idx on public.provider_services (service_id);
create index provider_services_operator_idx on public.provider_services (operator_id);
create index operators_country_idx on public.operators (country_id);

create table public.provider_api_logs (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers(id) on delete cascade,
  operation text not null,
  success boolean not null,
  error_message text,
  duration_ms integer,
  created_at timestamptz not null default now()
);
create index provider_api_logs_idx on public.provider_api_logs (provider_id, created_at desc);

create table public.favorite_services (
  user_id uuid not null references public.profiles(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, service_id)
);
create index favorite_services_service_idx on public.favorite_services (service_id);

-- ========== ACTIVATIONS ==========
create table public.activations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider_id uuid not null references public.providers(id),
  service_id uuid not null references public.services(id),
  country_id uuid not null references public.countries(id),
  operator_id uuid references public.operators(id),
  provider_service_id uuid references public.provider_services(id) on delete set null,
  provider_activation_id text,
  phone_number text,
  price numeric(14,2) not null check (price >= 0),
  cost_price numeric(14,4) not null default 0,
  currency text not null default 'MZN',
  status public.activation_status not null default 'pending',
  otp_code text,
  idempotency_key uuid not null,
  provider_response jsonb,
  expires_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  refunded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);
create unique index activations_provider_ref on public.activations (provider_id, provider_activation_id) where provider_activation_id is not null;
create index activations_user_idx on public.activations (user_id, created_at desc);
create index activations_status_idx on public.activations (status);
create index activations_phone_idx on public.activations (phone_number);
create index activations_service_idx on public.activations (service_id);
create index activations_country_idx on public.activations (country_id);
create index activations_operator_idx on public.activations (operator_id);
create index activations_ps_idx on public.activations (provider_service_id);
create trigger activations_updated before update on public.activations for each row execute function public.set_updated_at();

create table public.sms_messages (
  id uuid primary key default gen_random_uuid(),
  activation_id uuid not null references public.activations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  sender text,
  body text not null,
  code text,
  provider_message_id text not null,
  received_at timestamptz not null default now(),
  unique (activation_id, provider_message_id)
);
create index sms_user_idx on public.sms_messages (user_id, received_at desc);

-- ========== PAYMENTS ==========
create table public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9_-]+$'),
  name text not null,
  logo_url text,
  recipient_number text,
  account_holder text,
  currency text not null default 'MZN',
  min_amount numeric(14,2) not null default 1 check (min_amount > 0),
  max_amount numeric(14,2) not null default 100000,
  instructions text not null default '',
  ussd_code text,
  country_codes text[] not null default '{MZ}',
  is_active boolean not null default false,
  is_archived boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (max_amount >= min_amount),
  constraint active_needs_recipient check (not is_active or (coalesce(recipient_number,'') <> '' and coalesce(account_holder,'') <> ''))
);

create table public.manual_deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  payment_method_id uuid not null references public.payment_methods(id),
  method_code text not null,
  method_name text not null,
  amount numeric(14,2) not null check (amount > 0),
  currency text not null,
  transaction_id text not null check (length(btrim(transaction_id)) between 3 and 64),
  sender_phone text not null check (length(btrim(sender_phone)) between 6 and 20),
  receipt_path text,
  status public.deposit_status not null default 'pending',
  rejection_reason text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index manual_deposits_tx_uniq on public.manual_deposits (payment_method_id, upper(btrim(transaction_id)));
create index manual_deposits_user_idx on public.manual_deposits (user_id, created_at desc);
create index manual_deposits_status_idx on public.manual_deposits (status, method_code, created_at desc);

-- ========== SUPPORT / NOTIFICATIONS / AUDIT / SETTINGS ==========
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null check (length(btrim(subject)) between 3 and 150),
  status public.ticket_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index support_tickets_user_idx on public.support_tickets (user_id, updated_at desc);
create index support_tickets_status_idx on public.support_tickets (status, updated_at desc);
create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  is_admin boolean not null default false,
  body text not null check (length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index support_messages_ticket_idx on public.support_messages (ticket_id, created_at);
create index support_messages_sender_idx on public.support_messages (sender_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create table public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb,
  created_at timestamptz not null default now()
);
create index admin_audit_logs_idx on public.admin_audit_logs (created_at desc);

create table public.app_settings (
  id boolean primary key default true check (id),
  brand_name text not null default 'NumeroJá',
  logo_url text,
  support_email text,
  support_whatsapp text,
  updated_at timestamptz not null default now()
);

-- ========== GRANTS + RLS ==========
grant select, insert, update, delete on public.countries, public.operators, public.services, public.providers,
  public.provider_credentials, public.provider_services, public.payment_methods to authenticated;
grant select on public.provider_api_logs, public.admin_audit_logs, public.manual_deposits, public.sms_messages to authenticated;
grant select, insert, delete on public.favorite_services to authenticated;
grant select (id, user_id, provider_id, service_id, country_id, operator_id, phone_number, price, currency, status, otp_code,
  expires_at, completed_at, cancelled_at, refunded_at, created_at, updated_at) on public.activations to authenticated;
grant select, insert on public.support_tickets, public.support_messages to authenticated;
grant update (status) on public.support_tickets to authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant select on public.app_settings to anon, authenticated;
grant update on public.app_settings to authenticated;
grant all on public.countries, public.operators, public.services, public.providers, public.provider_credentials,
  public.provider_services, public.provider_api_logs, public.favorite_services, public.activations, public.sms_messages,
  public.payment_methods, public.manual_deposits, public.support_tickets, public.support_messages, public.notifications,
  public.admin_audit_logs, public.app_settings to service_role;

alter table public.countries enable row level security;
alter table public.operators enable row level security;
alter table public.services enable row level security;
alter table public.providers enable row level security;
alter table public.provider_credentials enable row level security;
alter table public.provider_services enable row level security;
alter table public.provider_api_logs enable row level security;
alter table public.favorite_services enable row level security;
alter table public.activations enable row level security;
alter table public.sms_messages enable row level security;
alter table public.payment_methods enable row level security;
alter table public.manual_deposits enable row level security;
alter table public.support_tickets enable row level security;
alter table public.support_messages enable row level security;
alter table public.notifications enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.app_settings enable row level security;

-- reference tables: everyone signed in reads, admins write
create policy "countries read" on public.countries for select to authenticated using (true);
create policy "countries admin insert" on public.countries for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "countries admin update" on public.countries for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "countries admin delete" on public.countries for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "operators read" on public.operators for select to authenticated using (true);
create policy "operators admin insert" on public.operators for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "operators admin update" on public.operators for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "operators admin delete" on public.operators for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "services read" on public.services for select to authenticated using (true);
create policy "services admin insert" on public.services for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "services admin update" on public.services for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "services admin delete" on public.services for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

-- admin-only tables
create policy "providers admin select" on public.providers for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "providers admin insert" on public.providers for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "providers admin update" on public.providers for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "providers admin delete" on public.providers for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "pcred admin select" on public.provider_credentials for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "pcred admin insert" on public.provider_credentials for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "pcred admin update" on public.provider_credentials for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "pcred admin delete" on public.provider_credentials for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "psvc admin select" on public.provider_services for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "psvc admin insert" on public.provider_services for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "psvc admin update" on public.provider_services for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "psvc admin delete" on public.provider_services for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create policy "plogs admin select" on public.provider_api_logs for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "audit admin select" on public.admin_audit_logs for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

-- payment methods: only active ones for the customer's registered country
create policy "pm select" on public.payment_methods for select to authenticated using (
  (select public.has_role((select auth.uid()), 'admin'))
  or (is_active and not is_archived and country_codes @> array[(select p.country_code from public.profiles p where p.id = (select auth.uid()))])
);
create policy "pm admin insert" on public.payment_methods for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "pm admin update" on public.payment_methods for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "pm admin delete" on public.payment_methods for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

-- owner-scoped
create policy "fav select own" on public.favorite_services for select to authenticated using (user_id = (select auth.uid()));
create policy "fav insert own" on public.favorite_services for insert to authenticated with check (user_id = (select auth.uid()));
create policy "fav delete own" on public.favorite_services for delete to authenticated using (user_id = (select auth.uid()));

create policy "activations select own or admin" on public.activations for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "sms select own or admin" on public.sms_messages for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "deposits select own or admin" on public.manual_deposits for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create policy "tickets select own or admin" on public.support_tickets for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "tickets insert own" on public.support_tickets for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'open');
create policy "tickets admin update" on public.support_tickets for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));

create policy "tmsg select own or admin" on public.support_messages for select to authenticated using (
  (select public.has_role((select auth.uid()), 'admin'))
  or ticket_id in (select t.id from public.support_tickets t where t.user_id = (select auth.uid()))
);
create policy "tmsg insert" on public.support_messages for insert to authenticated with check (
  sender_id = (select auth.uid()) and (
    (is_admin and (select public.has_role((select auth.uid()), 'admin')))
    or (not is_admin and ticket_id in (select t.id from public.support_tickets t where t.user_id = (select auth.uid()) and t.status <> 'closed'))
  )
);

create policy "notif select own" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "notif update own" on public.notifications for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "settings read" on public.app_settings for select to anon, authenticated using (true);
create policy "settings admin update" on public.app_settings for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));

-- updated_at triggers
create trigger t_upd before update on public.countries for each row execute function public.set_updated_at();
create trigger t_upd before update on public.operators for each row execute function public.set_updated_at();
create trigger t_upd before update on public.services for each row execute function public.set_updated_at();
create trigger t_upd before update on public.providers for each row execute function public.set_updated_at();
create trigger t_upd before update on public.provider_credentials for each row execute function public.set_updated_at();
create trigger t_upd before update on public.provider_services for each row execute function public.set_updated_at();
create trigger t_upd before update on public.payment_methods for each row execute function public.set_updated_at();
create trigger t_upd before update on public.manual_deposits for each row execute function public.set_updated_at();
create trigger t_upd before update on public.app_settings for each row execute function public.set_updated_at();

-- ========== SIGNUP ==========
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare cc text;
begin
  cc := upper(coalesce(new.raw_user_meta_data->>'country_code',''));
  if cc !~ '^[A-Z]{2}$' then cc := null; end if;
  insert into public.profiles (id, email, full_name, country_code)
  values (new.id, coalesce(new.email,''), left(coalesce(new.raw_user_meta_data->>'full_name',''), 120), cc)
  on conflict (id) do nothing;
  insert into public.wallets (user_id) values (new.id) on conflict do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'customer') on conflict do nothing;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ========== AUDIT TRIGGER FOR ADMIN CONFIG ==========
create or replace function public.audit_config_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if auth.uid() is null then return coalesce(new, old); end if;
  r := to_jsonb(coalesce(new, old));
  insert into public.admin_audit_logs (admin_id, action, entity_type, entity_id, details)
  values (auth.uid(), lower(tg_op), tg_table_name, r->>'id', r);
  return coalesce(new, old);
end $$;
revoke execute on function public.audit_config_change() from public, anon, authenticated;
create trigger t_audit after insert or update or delete on public.countries for each row execute function public.audit_config_change();
create trigger t_audit after insert or update or delete on public.operators for each row execute function public.audit_config_change();
create trigger t_audit after insert or update or delete on public.services for each row execute function public.audit_config_change();
create trigger t_audit after insert or update or delete on public.providers for each row execute function public.audit_config_change();
create trigger t_audit after insert or update or delete on public.provider_credentials for each row execute function public.audit_config_change();
create trigger t_audit after insert or update or delete on public.payment_methods for each row execute function public.audit_config_change();
create trigger t_audit after update on public.app_settings for each row execute function public.audit_config_change();

-- ========== SUPPORT MESSAGE TRIGGER ==========
create or replace function public.on_support_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid; subj text;
begin
  update public.support_tickets
     set status = case when new.is_admin then 'answered'::public.ticket_status else 'open'::public.ticket_status end,
         updated_at = now()
   where id = new.ticket_id returning user_id, subject into owner, subj;
  if new.is_admin then
    insert into public.notifications (user_id, type, title, body)
    values (owner, 'support_reply', 'Resposta do suporte', subj);
  end if;
  return new;
end $$;
revoke execute on function public.on_support_message() from public, anon, authenticated;
create trigger t_support_msg after insert on public.support_messages for each row execute function public.on_support_message();

-- ========== CATALOG (customer-safe, hides provider cost) ==========
create or replace function public.offer_price(_cost numeric, _rate numeric, _markup numeric, _margin numeric)
returns numeric language sql immutable set search_path = public as $$
  select round(_cost * _rate * (1 + _markup/100) * (1 + _margin/100), 2)
$$;

create or replace function public.catalog_countries()
returns table (id uuid, iso_code text, name_pt text, name_en text, dial_code text)
language sql stable security definer set search_path = public as $$
  select distinct c.id, c.iso_code, c.name_pt, c.name_en, c.dial_code
  from public.countries c
  join public.provider_services ps on ps.country_id = c.id and ps.is_active and ps.available_count > 0
  join public.providers p on p.id = ps.provider_id and p.is_active
  join public.services s on s.id = ps.service_id and s.is_active
  where c.is_active and (s.supported_countries is null or c.iso_code = any (s.supported_countries))
$$;

create or replace function public.catalog_offers(_country_id uuid, _operator_id uuid default null)
returns table (provider_service_id uuid, service_id uuid, slug text, name text, category text, icon_url text,
               is_popular boolean, price numeric, currency text, available_count integer)
language sql stable security definer set search_path = public as $$
  select distinct on (s.id) ps.id, s.id, s.slug, s.name, s.category, s.icon_url, s.is_popular,
         public.offer_price(ps.cost_price, p.exchange_rate, p.markup_percent, s.margin_percent), 'MZN'::text, ps.available_count
  from public.provider_services ps
  join public.providers p on p.id = ps.provider_id and p.is_active
  join public.services s on s.id = ps.service_id and s.is_active
  join public.countries c on c.id = ps.country_id and c.is_active
  left join public.operators o on o.id = ps.operator_id
  where ps.country_id = _country_id and ps.is_active and ps.available_count > 0
    and (ps.operator_id is null or o.is_active)
    and (_operator_id is null or ps.operator_id = _operator_id)
    and (s.supported_countries is null or c.iso_code = any (s.supported_countries))
  order by s.id, p.priority asc, ps.cost_price asc
$$;

create or replace function public.catalog_operators(_country_id uuid)
returns table (id uuid, name text)
language sql stable security definer set search_path = public as $$
  select distinct o.id, o.name
  from public.operators o
  join public.provider_services ps on ps.operator_id = o.id and ps.is_active and ps.available_count > 0
  join public.providers p on p.id = ps.provider_id and p.is_active
  where o.country_id = _country_id and o.is_active
$$;
revoke execute on function public.catalog_countries(), public.catalog_offers(uuid, uuid), public.catalog_operators(uuid) from public, anon;
grant execute on function public.catalog_countries(), public.catalog_offers(uuid, uuid), public.catalog_operators(uuid) to authenticated, service_role;

-- ========== PURCHASE (server only) ==========
create or replace function public.purchase_reserve(_user_id uuid, _provider_service_id uuid, _idempotency_key uuid, _expected_price numeric)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.activations; o record; v_price numeric; v_bal numeric;
begin
  select * into a from public.activations where user_id = _user_id and idempotency_key = _idempotency_key;
  if found then return jsonb_build_object('activation_id', a.id, 'duplicate', true); end if;

  if exists (select 1 from public.profiles where id = _user_id and is_suspended) then raise exception 'ACCOUNT_SUSPENDED'; end if;

  select ps.id, ps.provider_id, ps.service_id, ps.country_id, ps.operator_id, ps.cost_price, ps.available_count,
         p.exchange_rate, p.markup_percent, p.activation_ttl_minutes, s.margin_percent, s.name as service_name
    into o
    from public.provider_services ps
    join public.providers p on p.id = ps.provider_id and p.is_active
    join public.services s on s.id = ps.service_id and s.is_active
    join public.countries c on c.id = ps.country_id and c.is_active
   where ps.id = _provider_service_id and ps.is_active;
  if not found then raise exception 'OFFER_UNAVAILABLE'; end if;

  v_price := public.offer_price(o.cost_price, o.exchange_rate, o.markup_percent, o.margin_percent);
  if v_price <= 0 then raise exception 'OFFER_UNAVAILABLE'; end if;
  if v_price <> _expected_price then raise exception 'PRICE_CHANGED'; end if;

  update public.wallets set balance = balance - v_price where user_id = _user_id and balance >= v_price returning balance into v_bal;
  if not found then raise exception 'INSUFFICIENT_BALANCE'; end if;

  insert into public.activations (user_id, provider_id, service_id, country_id, operator_id, provider_service_id, price, cost_price, idempotency_key, status)
  values (_user_id, o.provider_id, o.service_id, o.country_id, o.operator_id, o.id, v_price, o.cost_price, _idempotency_key, 'pending')
  returning * into a;

  insert into public.wallet_transactions (user_id, type, amount, balance_after, description, reference_type, reference_id)
  values (_user_id, 'purchase', -v_price, v_bal, 'Compra de número: ' || o.service_name, 'activation', a.id);

  return jsonb_build_object('activation_id', a.id, 'duplicate', false, 'price', v_price, 'ttl_minutes', o.activation_ttl_minutes);
exception when unique_violation then
  select * into a from public.activations where user_id = _user_id and idempotency_key = _idempotency_key;
  if found then return jsonb_build_object('activation_id', a.id, 'duplicate', true); end if;
  raise;
end $$;

create or replace function public.activation_refund(_activation_id uuid, _status public.activation_status, _reason text)
returns boolean language plpgsql security definer set search_path = public as $$
declare a public.activations; v_bal numeric;
begin
  select * into a from public.activations where id = _activation_id for update;
  if not found or a.refunded_at is not null then return false; end if;
  update public.wallets set balance = balance + a.price where user_id = a.user_id returning balance into v_bal;
  insert into public.wallet_transactions (user_id, type, amount, balance_after, description, reference_type, reference_id)
  values (a.user_id, 'refund', a.price, v_bal, coalesce(_reason, 'Reembolso de ativação'), 'activation', a.id);
  update public.activations set status = _status, refunded_at = now(),
         cancelled_at = case when _status = 'cancelled' then now() else cancelled_at end
   where id = a.id;
  insert into public.notifications (user_id, type, title, body)
  values (a.user_id, 'refund_issued', 'Reembolso emitido', coalesce(_reason, 'O valor da ativação foi devolvido à sua carteira.'));
  return true;
end $$;
revoke execute on function public.purchase_reserve(uuid, uuid, uuid, numeric), public.activation_refund(uuid, public.activation_status, text) from public, anon, authenticated;
grant execute on function public.purchase_reserve(uuid, uuid, uuid, numeric), public.activation_refund(uuid, public.activation_status, text) to service_role;

-- ========== MANUAL DEPOSITS ==========
create or replace function public.submit_manual_deposit(_payment_method_id uuid, _amount numeric, _transaction_id text, _sender_phone text, _receipt_path text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); pm public.payment_methods; pr public.profiles; d_id uuid;
begin
  if uid is null then raise exception 'UNAUTHENTICATED'; end if;
  select * into pr from public.profiles where id = uid;
  if not found or pr.is_suspended then raise exception 'ACCOUNT_SUSPENDED'; end if;
  select * into pm from public.payment_methods where id = _payment_method_id and is_active and not is_archived;
  if not found then raise exception 'METHOD_UNAVAILABLE'; end if;
  if pr.country_code is null or not (pm.country_codes @> array[pr.country_code]) then raise exception 'METHOD_UNAVAILABLE'; end if;
  if _amount is null or _amount < pm.min_amount or _amount > pm.max_amount then raise exception 'AMOUNT_OUT_OF_RANGE'; end if;
  if _receipt_path is not null and split_part(_receipt_path, '/', 1) <> uid::text then raise exception 'INVALID_RECEIPT'; end if;
  begin
    insert into public.manual_deposits (user_id, payment_method_id, method_code, method_name, amount, currency, transaction_id, sender_phone, receipt_path)
    values (uid, pm.id, pm.code, pm.name, round(_amount, 2), pm.currency, btrim(_transaction_id), btrim(_sender_phone), _receipt_path)
    returning id into d_id;
  exception when unique_violation then raise exception 'DUPLICATE_TRANSACTION';
  end;
  insert into public.notifications (user_id, type, title, body)
  values (uid, 'deposit_submitted', 'Depósito enviado', 'O seu depósito de ' || round(_amount,2) || ' ' || pm.currency || ' via ' || pm.name || ' aguarda aprovação.');
  return d_id;
end $$;

create or replace function public.admin_review_deposit(_deposit_id uuid, _approve boolean, _reason text default null)
returns public.deposit_status language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); d public.manual_deposits; v_bal numeric;
begin
  if uid is null or not public.has_role(uid, 'admin') then raise exception 'FORBIDDEN'; end if;
  select * into d from public.manual_deposits where id = _deposit_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if d.status <> 'pending' then raise exception 'ALREADY_REVIEWED'; end if;
  if _approve then
    update public.wallets set balance = balance + d.amount where user_id = d.user_id returning balance into v_bal;
    if not found then raise exception 'WALLET_NOT_FOUND'; end if;
    insert into public.wallet_transactions (user_id, type, amount, balance_after, description, reference_type, reference_id, created_by)
    values (d.user_id, 'deposit', d.amount, v_bal, 'Depósito via ' || d.method_name || ' (' || d.transaction_id || ')', 'manual_deposit', d.id, uid);
    update public.manual_deposits set status = 'approved', reviewed_by = uid, reviewed_at = now() where id = d.id;
    insert into public.notifications (user_id, type, title, body)
    values (d.user_id, 'deposit_approved', 'Depósito aprovado', d.amount || ' ' || d.currency || ' foram creditados na sua carteira.');
  else
    if coalesce(btrim(_reason),'') = '' then raise exception 'REASON_REQUIRED'; end if;
    update public.manual_deposits set status = 'rejected', rejection_reason = btrim(_reason), reviewed_by = uid, reviewed_at = now() where id = d.id;
    insert into public.notifications (user_id, type, title, body)
    values (d.user_id, 'deposit_rejected', 'Depósito rejeitado', 'Motivo: ' || btrim(_reason));
  end if;
  insert into public.admin_audit_logs (admin_id, action, entity_type, entity_id, details)
  values (uid, case when _approve then 'deposit_approved' else 'deposit_rejected' end, 'manual_deposits', d.id::text,
          jsonb_build_object('user_id', d.user_id, 'amount', d.amount, 'transaction_id', d.transaction_id, 'reason', _reason));
  return case when _approve then 'approved'::public.deposit_status else 'rejected'::public.deposit_status end;
end $$;

create or replace function public.admin_adjust_wallet(_user_id uuid, _amount numeric, _is_credit boolean, _reason text)
returns numeric language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); v_bal numeric; v_delta numeric;
begin
  if uid is null or not public.has_role(uid, 'admin') then raise exception 'FORBIDDEN'; end if;
  if _amount is null or _amount <= 0 then raise exception 'INVALID_AMOUNT'; end if;
  if coalesce(btrim(_reason),'') = '' then raise exception 'REASON_REQUIRED'; end if;
  v_delta := case when _is_credit then round(_amount,2) else -round(_amount,2) end;
  update public.wallets set balance = balance + v_delta where user_id = _user_id and balance + v_delta >= 0 returning balance into v_bal;
  if not found then raise exception 'INSUFFICIENT_BALANCE'; end if;
  insert into public.wallet_transactions (user_id, type, amount, balance_after, description, reference_type, created_by)
  values (_user_id, case when _is_credit then 'admin_credit'::public.wallet_tx_type else 'admin_debit'::public.wallet_tx_type end,
          v_delta, v_bal, btrim(_reason), 'admin_adjustment', uid);
  insert into public.admin_audit_logs (admin_id, action, entity_type, entity_id, details)
  values (uid, case when _is_credit then 'wallet_credit' else 'wallet_debit' end, 'wallets', _user_id::text,
          jsonb_build_object('amount', v_delta, 'balance_after', v_bal, 'reason', btrim(_reason)));
  return v_bal;
end $$;

create or replace function public.admin_set_suspended(_user_id uuid, _suspended boolean)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not public.has_role(uid, 'admin') then raise exception 'FORBIDDEN'; end if;
  if _user_id = uid then raise exception 'CANNOT_SUSPEND_SELF'; end if;
  update public.profiles set is_suspended = _suspended where id = _user_id;
  insert into public.admin_audit_logs (admin_id, action, entity_type, entity_id, details)
  values (uid, case when _suspended then 'account_suspended' else 'account_restored' end, 'profiles', _user_id::text, null);
end $$;

create or replace function public.admin_activation_detail(_activation_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then raise exception 'FORBIDDEN'; end if;
  select jsonb_build_object(
    'activation', to_jsonb(a),
    'provider', (select p.name from public.providers p where p.id = a.provider_id),
    'sms', coalesce((select jsonb_agg(to_jsonb(m) order by m.received_at) from public.sms_messages m where m.activation_id = a.id), '[]'::jsonb),
    'transactions', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at) from public.wallet_transactions t where t.reference_id = a.id), '[]'::jsonb)
  ) into r from public.activations a where a.id = _activation_id;
  return r;
end $$;

create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then raise exception 'FORBIDDEN'; end if;
  return jsonb_build_object(
    'total_customers', (select count(*) from public.profiles),
    'total_revenue', (select coalesce(sum(price),0) from public.activations where refunded_at is null and status in ('waiting_sms','sms_received','completed','expired','cancelled')),
    'total_wallet_balance', (select coalesce(sum(balance),0) from public.wallets),
    'total_purchases', (select count(*) from public.activations where refunded_at is null and status <> 'pending'),
    'active_activations', (select count(*) from public.activations where status in ('pending','waiting_sms','sms_received')),
    'pending_deposits', (select count(*) from public.manual_deposits where status = 'pending'),
    'approved_deposits', (select count(*) from public.manual_deposits where status = 'approved'),
    'rejected_deposits', (select count(*) from public.manual_deposits where status = 'rejected'),
    'approved_deposit_amount', (select coalesce(sum(amount),0) from public.manual_deposits where status = 'approved'),
    'providers', coalesce((select jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.name, 'is_active', p.is_active, 'health_status', p.health_status, 'last_error', p.last_error,
        'total', (select count(*) from public.activations a where a.provider_id = p.id),
        'with_sms', (select count(*) from public.activations a where a.provider_id = p.id and a.status in ('sms_received','completed')),
        'refunded', (select count(*) from public.activations a where a.provider_id = p.id and a.refunded_at is not null),
        'errors_24h', (select count(*) from public.provider_api_logs l where l.provider_id = p.id and not l.success and l.created_at > now() - interval '24 hours')
      ) order by p.priority) from public.providers p), '[]'::jsonb)
  );
end $$;

revoke execute on function public.submit_manual_deposit(uuid, numeric, text, text, text), public.admin_review_deposit(uuid, boolean, text),
  public.admin_adjust_wallet(uuid, numeric, boolean, text), public.admin_set_suspended(uuid, boolean),
  public.admin_activation_detail(uuid), public.admin_stats() from public, anon;
grant execute on function public.submit_manual_deposit(uuid, numeric, text, text, text), public.admin_review_deposit(uuid, boolean, text),
  public.admin_adjust_wallet(uuid, numeric, boolean, text), public.admin_set_suspended(uuid, boolean),
  public.admin_activation_detail(uuid), public.admin_stats() to authenticated, service_role;

-- ========== STORAGE POLICIES ==========
create policy "receipts upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "receipts read own or admin" on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.has_role((select auth.uid()), 'admin'))));
create policy "brand assets admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'brand-assets' and (select public.has_role((select auth.uid()), 'admin')));
create policy "brand assets admin update" on storage.objects for update to authenticated
  using (bucket_id = 'brand-assets' and (select public.has_role((select auth.uid()), 'admin')));
create policy "brand assets admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'brand-assets' and (select public.has_role((select auth.uid()), 'admin')));

-- ========== SEED (reference rows only; no prices, stock or recipient numbers) ==========
insert into public.app_settings (id, brand_name) values (true, 'NumeroJá');
insert into public.services (slug, name, category, is_popular) values
  ('whatsapp','WhatsApp','Mensagens', true),
  ('telegram','Telegram','Mensagens', true),
  ('instagram','Instagram','Redes sociais', true),
  ('facebook','Facebook','Redes sociais', false),
  ('tiktok','TikTok','Redes sociais', false),
  ('google','Google','Contas', false);
insert into public.countries (iso_code, name_pt, name_en, dial_code) values
  ('MZ','Moçambique','Mozambique','+258'),
  ('ZA','África do Sul','South Africa','+27'),
  ('PT','Portugal','Portugal','+351'),
  ('BR','Brasil','Brazil','+55'),
  ('AO','Angola','Angola','+244'),
  ('US','Estados Unidos','United States','+1'),
  ('GB','Reino Unido','United Kingdom','+44'),
  ('IN','Índia','India','+91'),
  ('ID','Indonésia','Indonesia','+62'),
  ('KE','Quénia','Kenya','+254');
insert into public.payment_methods (code, name, ussd_code, instructions, country_codes, sort_order) values
  ('emola','E-Mola','*898#','Marque *898# no seu telemóvel, escolha transferir dinheiro e envie o valor para o número indicado. Depois preencha os dados abaixo.','{MZ}',1),
  ('mpesa','M-Pesa','*150#','Marque *150# no seu telemóvel, escolha transferir dinheiro e envie o valor para o número indicado. Depois preencha os dados abaixo.','{MZ}',2),
  ('mkesh','M-Kesh',null,'Envie o valor para o número indicado a partir da sua conta M-Kesh. Depois preencha os dados abaixo.','{MZ}',3);
