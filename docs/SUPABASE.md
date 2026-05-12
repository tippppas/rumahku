# Supabase Setup

## 1. Create Project
Go to https://supabase.com → New Project → name: `rumahku` → choose region.

## 2. Run Schema
In Supabase SQL Editor, run `supabase/migrations/0001_schema.sql`

## 3. Enable RLS
Run `supabase/policies/rls.sql`

## 4. Storage Buckets
Run `supabase/policies/storage.sql`

Or create manually in Storage → New Bucket:
- `payment-proofs` (private)
- `room-media` (public)
- `tenant-docs` (private)
- `maintenance-evidence` (private)
- `property-logos` (public)

## 5. Create Demo Users

In Supabase Dashboard → Authentication → Users:

| Email | Password | Role |
|-------|----------|------|
| superadmin@rumahku.com | Admin@2026! | super_admin |
| admin.puragabaya@rumahku.com | Admin@2026! | location_admin |
| admin.dago@rumahku.com | Admin@2026! | location_admin |

After creating, link to profiles table:
```sql
-- Replace <uuid> with the actual auth user ID from dashboard
insert into public.profiles (id, full_name, role, status)
values ('<uuid>', 'Super Admin', 'super_admin', 'active');

insert into public.admin_property_access (admin_id, property_id)
values ('<location_admin_uuid>', '00000000-0000-0000-0000-000000000001');
```

## 6. Seed Demo Data
Run `supabase/seed/demo_data.sql`

## 7. Auth Redirect URLs

In Authentication → URL Configuration:
- Site URL: `https://rumahku-admin.vercel.app` (or `http://localhost:3000`)
- Redirect URLs: add both production and localhost URLs

## Helper Functions Available
- `public.current_user_role()` — returns role of current user
- `public.is_super_admin()` — true if super_admin
- `public.can_access_property(property_id)` — true if user has access
- `public.current_tenant_id()` — active tenant ID of current user
- `public.current_profile_id()` — auth.uid()

## Environment Variables
```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon_key>
```
Service role key (server-side / seed scripts only — never expose to frontend):
```
SUPABASE_SERVICE_KEY=<service_role_key>
```
