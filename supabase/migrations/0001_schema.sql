-- =========================================================
-- Rumahku Kost Management System — Full Schema
-- Run in Supabase SQL Editor
-- =========================================================

create extension if not exists pgcrypto;

-- ─────────────────────────────────────────────────────────────
-- Helper functions
-- ─────────────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create or replace function public.current_user_role()
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'anonymous');
$$;

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_user_role() = 'super_admin';
$$;

create or replace function public.current_profile_id()
returns uuid language sql stable security definer set search_path = public as $$
  select auth.uid();
$$;

create or replace function public.can_access_property(target_property_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_user_role() = 'super_admin'
    or (public.current_user_role() = 'location_admin'
        and exists (
          select 1 from public.admin_property_access
          where admin_id = auth.uid() and property_id = target_property_id
        ))
    or (public.current_user_role() in ('tenant', 'prospect')
        and exists (
          select 1 from public.profiles
          where id = auth.uid() and property_id = target_property_id
        ));
$$;

create or replace function public.current_tenant_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.tenants where profile_id = auth.uid() and status = 'active' limit 1;
$$;

-- ─────────────────────────────────────────────────────────────
-- Core tables
-- ─────────────────────────────────────────────────────────────

-- profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'tenant'
    check (role in ('super_admin','location_admin','tenant','prospect')),
  property_id uuid,
  status text not null default 'active' check (status in ('active','inactive','suspended')),
  avatar_url text,
  emergency_contact text,
  emergency_phone text,
  identity_number text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- properties
create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique,
  address text,
  city text default 'Bandung',
  owner_name text,
  pic_phone text,
  description text,
  logo_url text,
  status text not null default 'active' check (status in ('active','inactive','setup')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_properties_updated before update on public.properties
  for each row execute function public.set_updated_at();

-- admin_property_access (location_admin ↔ properties)
create table if not exists public.admin_property_access (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (admin_id, property_id)
);

-- ─────────────────────────────────────────────────────────────
-- Rooms
-- ─────────────────────────────────────────────────────────────

create table if not exists public.room_types (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  name text not null,
  monthly_price numeric(12,2) not null default 0,
  daily_price numeric(12,2) not null default 0,
  deposit_amount numeric(12,2) not null default 0,
  facilities text[],
  created_at timestamptz not null default now()
);

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  room_no text not null,
  floor integer not null default 1,
  room_type text not null default 'standard',
  monthly_price numeric(12,2) not null default 0,
  daily_price numeric(12,2) not null default 0,
  deposit_amount numeric(12,2) not null default 0,
  status text not null default 'available'
    check (status in ('available','occupied','maintenance','blocked')),
  capacity integer not null default 1,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, room_no)
);
create trigger trg_rooms_updated before update on public.rooms
  for each row execute function public.set_updated_at();

create table if not exists public.room_media (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  url text not null,
  is_cover boolean not null default false,
  created_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- Tenants & Prospects
-- ─────────────────────────────────────────────────────────────

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id),
  room_id uuid not null references public.rooms(id),
  profile_id uuid not null references public.profiles(id),
  start_date date not null,
  end_date date,
  status text not null default 'active'
    check (status in ('active','inactive','moved_out','blacklisted')),
  deposit_paid numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_tenants_updated before update on public.tenants
  for each row execute function public.set_updated_at();

create table if not exists public.prospects (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id),
  profile_id uuid references public.profiles(id),
  name text not null,
  phone text,
  email text,
  preferred_room_type text,
  budget numeric(12,2),
  status text not null default 'new'
    check (status in ('new','contacted','viewing','approved','rejected','converted')),
  source text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_prospects_updated before update on public.prospects
  for each row execute function public.set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- Bookings & Contracts & Schedule
-- ─────────────────────────────────────────────────────────────

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id),
  room_id uuid not null references public.rooms(id),
  profile_id uuid not null references public.profiles(id),
  check_in date not null,
  check_out date,
  status text not null default 'pending'
    check (status in ('pending','confirmed','checked_in','checked_out','cancelled')),
  deposit_amount numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_bookings_updated before update on public.bookings
  for each row execute function public.set_updated_at();

create table if not exists public.room_schedule (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  date date not null,
  status text not null default 'available'
    check (status in ('available','occupied','maintenance','blocked','checkout')),
  tenant_id uuid references public.tenants(id),
  booking_id uuid references public.bookings(id),
  notes text,
  created_at timestamptz not null default now(),
  unique (room_id, date)
);

-- ─────────────────────────────────────────────────────────────
-- Finance
-- ─────────────────────────────────────────────────────────────

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id),
  room_id uuid not null references public.rooms(id),
  profile_id uuid not null references public.profiles(id),
  invoice_no text not null unique,
  period_month date not null,
  due_date date not null,
  amount numeric(12,2) not null default 0,
  penalty_amount numeric(12,2) not null default 0,
  paid_amount numeric(12,2) not null default 0,
  status text not null default 'unpaid'
    check (status in ('unpaid','partial','paid','overdue','cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_invoices_updated before update on public.invoices
  for each row execute function public.set_updated_at();

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id),
  profile_id uuid not null references public.profiles(id),
  amount numeric(12,2) not null default 0,
  payment_method text not null default 'transfer'
    check (payment_method in ('transfer','cash','virtual_account','qris','other')),
  status text not null default 'pending'
    check (status in ('pending','verified','rejected')),
  proof_url text,
  rejection_reason text,
  verified_by uuid references public.profiles(id),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_payments_updated before update on public.payments
  for each row execute function public.set_updated_at();

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id),
  category text not null,
  description text not null,
  amount numeric(12,2) not null default 0,
  date date not null default current_date,
  evidence_url text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_expenses_updated before update on public.expenses
  for each row execute function public.set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- Inventory
-- ─────────────────────────────────────────────────────────────

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  name text not null,
  category text,
  unit text not null default 'pcs',
  stock integer not null default 0,
  min_qty integer not null default 1,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_inventory_updated before update on public.inventory_items
  for each row execute function public.set_updated_at();

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.inventory_items(id) on delete cascade,
  type text not null check (type in ('in','out','adjustment')),
  quantity integer not null,
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- Maintenance
-- ─────────────────────────────────────────────────────────────

create table if not exists public.maintenance_tickets (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id),
  room_id uuid references public.rooms(id),
  profile_id uuid not null references public.profiles(id),
  assigned_to uuid references public.profiles(id),
  title text not null,
  description text,
  priority text not null default 'medium'
    check (priority in ('low','medium','high','urgent')),
  status text not null default 'open'
    check (status in ('open','in_progress','resolved','cancelled')),
  estimated_cost numeric(12,2),
  actual_cost numeric(12,2),
  evidence_url text,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_maint_updated before update on public.maintenance_tickets
  for each row execute function public.set_updated_at();

create table if not exists public.maintenance_updates (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.maintenance_tickets(id) on delete cascade,
  profile_id uuid not null references public.profiles(id),
  status text not null,
  notes text,
  photo_url text,
  created_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- Waitlist
-- ─────────────────────────────────────────────────────────────

create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id),
  name text not null,
  phone text,
  email text,
  preferred_room_type text,
  budget numeric(12,2),
  source text,
  status text not null default 'waiting'
    check (status in ('waiting','contacted','converted','cancelled')),
  priority_score integer not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_waitlist_updated before update on public.waitlist
  for each row execute function public.set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- Notifications
-- ─────────────────────────────────────────────────────────────

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id),
  type text not null,
  title text not null,
  body text not null,
  entity_type text,
  entity_id uuid,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_notif_recipient on public.notifications(recipient_id, is_read);

-- ─────────────────────────────────────────────────────────────
-- Promo
-- ─────────────────────────────────────────────────────────────

create table if not exists public.promo_rules (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id),
  name text not null,
  description text,
  discount_type text not null check (discount_type in ('percent','fixed','free_days')),
  discount_value numeric(12,2) not null default 0,
  start_date date not null,
  end_date date not null,
  target_role text check (target_role in ('tenant','prospect','all')),
  room_type text,
  is_active boolean not null default true,
  usage_count integer not null default 0,
  max_usage integer,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_promo_updated before update on public.promo_rules
  for each row execute function public.set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- Audit Logs
-- ─────────────────────────────────────────────────────────────

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id),
  actor_id uuid references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  status text not null default 'success' check (status in ('success','failed')),
  change_summary text,
  before_data jsonb,
  after_data jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_entity on public.audit_logs(entity_type, entity_id);
create index if not exists idx_audit_actor on public.audit_logs(actor_id);

-- ─────────────────────────────────────────────────────────────
-- App Settings
-- ─────────────────────────────────────────────────────────────

create table if not exists public.app_settings (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id),
  key text not null,
  value text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (property_id, key)
);
create trigger trg_settings_updated before update on public.app_settings
  for each row execute function public.set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- Data Import Batches
-- ─────────────────────────────────────────────────────────────

create table if not exists public.data_import_batches (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id),
  imported_by uuid references public.profiles(id),
  source_file text,
  status text not null default 'pending' check (status in ('pending','processing','done','failed')),
  total_rows integer not null default 0,
  success_rows integer not null default 0,
  failed_rows integer not null default 0,
  error_log jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_import_updated before update on public.data_import_batches
  for each row execute function public.set_updated_at();
