-- =========================================================
-- Rumahku — Row Level Security Policies
-- Run AFTER 0001_schema.sql
-- =========================================================

-- Enable RLS on all user-facing tables
alter table public.profiles enable row level security;
alter table public.properties enable row level security;
alter table public.admin_property_access enable row level security;
alter table public.rooms enable row level security;
alter table public.room_media enable row level security;
alter table public.room_types enable row level security;
alter table public.tenants enable row level security;
alter table public.prospects enable row level security;
alter table public.bookings enable row level security;
alter table public.room_schedule enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.inventory_items enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.maintenance_tickets enable row level security;
alter table public.maintenance_updates enable row level security;
alter table public.waitlist enable row level security;
alter table public.notifications enable row level security;
alter table public.promo_rules enable row level security;
alter table public.audit_logs enable row level security;
alter table public.app_settings enable row level security;

-- ─── profiles ────────────────────────────────────────────────
create policy "profiles_own_or_admin" on public.profiles
  for all using (
    auth.uid() = id
    or public.is_super_admin()
    or (public.current_user_role() = 'location_admin'
        and public.can_access_property(property_id))
  );

-- ─── properties ──────────────────────────────────────────────
-- super_admin: all; location_admin: own assigned; tenant/prospect: only active ones
create policy "properties_read" on public.properties
  for select using (
    public.is_super_admin()
    or public.can_access_property(id)
    or status = 'active'
  );

create policy "properties_write_admin" on public.properties
  for insert with check (public.is_super_admin());

create policy "properties_update_admin" on public.properties
  for update using (public.is_super_admin() or public.can_access_property(id));

create policy "properties_delete_admin" on public.properties
  for delete using (public.is_super_admin());

-- ─── admin_property_access ───────────────────────────────────
create policy "apa_super_admin" on public.admin_property_access
  for all using (public.is_super_admin());

create policy "apa_own_read" on public.admin_property_access
  for select using (admin_id = auth.uid());

-- ─── rooms ───────────────────────────────────────────────────
create policy "rooms_read" on public.rooms
  for select using (
    public.can_access_property(property_id) or status = 'available'
  );

create policy "rooms_write_admin" on public.rooms
  for insert with check (public.can_access_property(property_id)
    and public.current_user_role() in ('super_admin','location_admin'));

create policy "rooms_update_admin" on public.rooms
  for update using (public.can_access_property(property_id)
    and public.current_user_role() in ('super_admin','location_admin'));

create policy "rooms_delete_admin" on public.rooms
  for delete using (public.is_super_admin());

-- ─── room_media ──────────────────────────────────────────────
create policy "room_media_read" on public.room_media
  for select using (exists (
    select 1 from public.rooms where id = room_id
      and (public.can_access_property(property_id) or status = 'available')
  ));

create policy "room_media_write_admin" on public.room_media
  for all using (public.current_user_role() in ('super_admin','location_admin'));

-- ─── tenants ─────────────────────────────────────────────────
create policy "tenants_admin" on public.tenants
  for all using (
    public.can_access_property(property_id)
    and public.current_user_role() in ('super_admin','location_admin')
  );

create policy "tenants_own" on public.tenants
  for select using (profile_id = auth.uid());

-- ─── invoices ────────────────────────────────────────────────
create policy "invoices_admin" on public.invoices
  for all using (
    public.can_access_property(property_id)
    and public.current_user_role() in ('super_admin','location_admin')
  );

create policy "invoices_own_tenant" on public.invoices
  for select using (profile_id = auth.uid());

-- ─── payments ────────────────────────────────────────────────
create policy "payments_admin" on public.payments
  for all using (
    public.current_user_role() in ('super_admin','location_admin')
    and exists (
      select 1 from public.invoices i
      where i.id = invoice_id and public.can_access_property(i.property_id)
    )
  );

create policy "payments_own_tenant_read" on public.payments
  for select using (profile_id = auth.uid());

create policy "payments_own_tenant_insert" on public.payments
  for insert with check (
    profile_id = auth.uid()
    and public.current_user_role() = 'tenant'
  );

-- ─── maintenance_tickets ─────────────────────────────────────
create policy "maintenance_admin" on public.maintenance_tickets
  for all using (public.can_access_property(property_id)
    and public.current_user_role() in ('super_admin','location_admin'));

create policy "maintenance_tenant_read" on public.maintenance_tickets
  for select using (profile_id = auth.uid());

create policy "maintenance_tenant_insert" on public.maintenance_tickets
  for insert with check (
    profile_id = auth.uid()
    and public.current_user_role() = 'tenant'
  );

-- ─── maintenance_updates ─────────────────────────────────────
create policy "maint_updates_admin" on public.maintenance_updates
  for all using (public.current_user_role() in ('super_admin','location_admin'));

create policy "maint_updates_own_read" on public.maintenance_updates
  for select using (profile_id = auth.uid());

-- ─── expenses ────────────────────────────────────────────────
create policy "expenses_admin" on public.expenses
  for all using (public.can_access_property(property_id)
    and public.current_user_role() in ('super_admin','location_admin'));

-- ─── inventory ───────────────────────────────────────────────
create policy "inventory_admin" on public.inventory_items
  for all using (public.can_access_property(property_id)
    and public.current_user_role() in ('super_admin','location_admin'));

create policy "inventory_movements_admin" on public.inventory_movements
  for all using (
    public.current_user_role() in ('super_admin','location_admin')
    and exists (
      select 1 from public.inventory_items i
      where i.id = item_id and public.can_access_property(i.property_id)
    )
  );

-- ─── waitlist ────────────────────────────────────────────────
create policy "waitlist_admin" on public.waitlist
  for all using (public.current_user_role() in ('super_admin','location_admin'));

create policy "waitlist_prospect_insert" on public.waitlist
  for insert with check (public.current_user_role() in ('prospect','tenant'));

-- ─── notifications ───────────────────────────────────────────
create policy "notifications_own" on public.notifications
  for select using (recipient_id = auth.uid());

create policy "notifications_own_update" on public.notifications
  for update using (recipient_id = auth.uid());

create policy "notifications_admin_insert" on public.notifications
  for insert with check (public.current_user_role() in ('super_admin','location_admin'));

-- ─── promo_rules ─────────────────────────────────────────────
create policy "promos_read_all" on public.promo_rules
  for select using (is_active = true or public.current_user_role() in ('super_admin','location_admin'));

create policy "promos_admin_write" on public.promo_rules
  for all using (public.current_user_role() in ('super_admin','location_admin'));

-- ─── audit_logs ──────────────────────────────────────────────
create policy "audit_admin" on public.audit_logs
  for select using (
    public.is_super_admin()
    or (public.current_user_role() = 'location_admin'
        and (property_id is null or public.can_access_property(property_id)))
  );

create policy "audit_insert_service" on public.audit_logs
  for insert with check (true);

-- ─── app_settings ────────────────────────────────────────────
create policy "settings_admin" on public.app_settings
  for all using (public.current_user_role() in ('super_admin','location_admin'));

-- ─── room_schedule ───────────────────────────────────────────
create policy "schedule_read" on public.room_schedule
  for select using (exists (
    select 1 from public.rooms r where r.id = room_id
      and (public.can_access_property(r.property_id) or r.status = 'available')
  ));

create policy "schedule_admin_write" on public.room_schedule
  for all using (public.current_user_role() in ('super_admin','location_admin'));

-- ─── bookings ────────────────────────────────────────────────
create policy "bookings_admin" on public.bookings
  for all using (public.can_access_property(property_id)
    and public.current_user_role() in ('super_admin','location_admin'));

create policy "bookings_own" on public.bookings
  for select using (profile_id = auth.uid());

create policy "bookings_own_insert" on public.bookings
  for insert with check (profile_id = auth.uid());

-- ─── prospects ───────────────────────────────────────────────
create policy "prospects_admin" on public.prospects
  for all using (public.current_user_role() in ('super_admin','location_admin'));

create policy "prospects_own" on public.prospects
  for select using (profile_id = auth.uid());

create policy "prospects_own_insert" on public.prospects
  for insert with check (profile_id = auth.uid());

-- ─── room_types ──────────────────────────────────────────────
create policy "room_types_read" on public.room_types
  for select using (public.can_access_property(property_id) or true);

create policy "room_types_admin_write" on public.room_types
  for all using (public.current_user_role() in ('super_admin','location_admin'));
