-- =========================================================
-- Rumahku — Supabase Storage Bucket Policies
-- Run AFTER creating buckets in Storage dashboard:
--   payment-proofs (private)
--   room-media (public)
--   tenant-docs (private)
--   maintenance-evidence (private)
--   property-logos (public)
-- =========================================================

-- payment-proofs: tenant can upload, admin can read
insert into storage.buckets (id, name, public) values
  ('payment-proofs', 'payment-proofs', false),
  ('room-media', 'room-media', true),
  ('tenant-docs', 'tenant-docs', false),
  ('maintenance-evidence', 'maintenance-evidence', false),
  ('property-logos', 'property-logos', true)
on conflict (id) do nothing;

-- payment-proofs
create policy "payment_proofs_tenant_upload" on storage.objects
  for insert with check (
    bucket_id = 'payment-proofs'
    and auth.uid() is not null
    and (select role from public.profiles where id = auth.uid()) = 'tenant'
  );

create policy "payment_proofs_admin_read" on storage.objects
  for select using (
    bucket_id = 'payment-proofs'
    and (
      (select role from public.profiles where id = auth.uid()) in ('super_admin','location_admin')
      or (auth.uid()::text = (storage.foldername(name))[1])
    )
  );

-- room-media (public read)
create policy "room_media_public_read" on storage.objects
  for select using (bucket_id = 'room-media');

create policy "room_media_admin_write" on storage.objects
  for insert with check (
    bucket_id = 'room-media'
    and (select role from public.profiles where id = auth.uid()) in ('super_admin','location_admin')
  );

-- maintenance-evidence
create policy "maint_evidence_tenant_upload" on storage.objects
  for insert with check (
    bucket_id = 'maintenance-evidence' and auth.uid() is not null
  );

create policy "maint_evidence_admin_read" on storage.objects
  for select using (
    bucket_id = 'maintenance-evidence'
    and (select role from public.profiles where id = auth.uid()) in ('super_admin','location_admin','tenant')
  );

-- property-logos (public read)
create policy "property_logos_public_read" on storage.objects
  for select using (bucket_id = 'property-logos');

create policy "property_logos_admin_write" on storage.objects
  for insert with check (
    bucket_id = 'property-logos'
    and (select role from public.profiles where id = auth.uid()) in ('super_admin','location_admin')
  );
