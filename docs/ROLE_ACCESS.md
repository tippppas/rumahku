# Role & Access Control

## Roles

| Role | Description |
|------|-------------|
| `super_admin` | Full access to all properties, users, finance, settings |
| `location_admin` | Access only to assigned property/properties |
| `tenant` | Mobile app only — own room, invoices, payments, maintenance |
| `prospect` | Mobile app — browse rooms, apply, join waitlist |

## Access Matrix

| Feature | super_admin | location_admin | tenant | prospect |
|---------|-------------|----------------|--------|---------|
| All properties | ✅ | ❌ own only | ❌ | ❌ |
| Create property | ✅ | ❌ | ❌ | ❌ |
| Create admin | ✅ | ❌ | ❌ | ❌ |
| Assign admin | ✅ | ❌ | ❌ | ❌ |
| Manage rooms | ✅ | ✅ own | ❌ | ❌ |
| Manage tenants | ✅ | ✅ own | ❌ | ❌ |
| Finance full | ✅ | ✅ own | ❌ | ❌ |
| Upload payment proof | ❌ | ❌ | ✅ | ❌ |
| Verify payment | ✅ | ✅ own | ❌ | ❌ |
| Create maintenance ticket | ✅ | ✅ own | ✅ | ❌ |
| View own invoice | ❌ | ❌ | ✅ | ❌ |
| Browse available rooms | ✅ | ✅ | ✅ | ✅ |
| Apply/booking | ❌ | ❌ | ✅ | ✅ |
| Audit logs | ✅ | ✅ own | ❌ | ❌ |
| Promo management | ✅ | ✅ own* | ❌ | ❌ |
| Inventory | ✅ | ✅ own | ❌ | ❌ |
| Waitlist | ✅ | ✅ own | ❌ | ✅ |
| Notifications | ✅ | ✅ | ✅ | ✅ |
| App settings | ✅ | ✅ own | ❌ | ❌ |
| Web admin access | ✅ | ✅ | ❌ | ❌ |

*location_admin can only manage promos if `can_manage_promo` permission is set.

## RLS Enforcement
All access rules are enforced at the database level via PostgreSQL RLS policies.
Frontend menu hiding is supplementary only — security is guaranteed by the DB.

## Key SQL Functions
```sql
public.current_user_role()       -- 'super_admin' | 'location_admin' | 'tenant' | 'prospect'
public.is_super_admin()          -- boolean
public.can_access_property(id)   -- boolean (checks admin_property_access table)
public.current_tenant_id()       -- active tenant record id
```
