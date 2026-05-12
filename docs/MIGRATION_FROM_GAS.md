# Migration from Google Apps Script

## Overview
Old system: Google Apps Script + Google Sheets
New system: Supabase PostgreSQL + Next.js + Expo

## Sheet → Table Mapping

| Old GAS Sheet | New Supabase Table | Notes |
|---------------|-------------------|-------|
| Properties | `properties` | |
| Rooms | `rooms` | room_status mapped |
| Tenants | `profiles` + `tenants` | split: auth user + contract |
| Contracts | `tenants` | active contracts only; historical = tenants with end_date |
| Payments | `invoices` + `payments` | split: invoice (what's owed) + payment (proof) |
| Expenses | `expenses` | |
| Maintenance | `maintenance_tickets` | |
| Waitlist | `waitlist` | |
| ExitEvaluation | `tenants` (status=moved_out) + audit_logs | |

## Field Mapping

### Rooms
| GAS Field | Supabase Field |
|-----------|---------------|
| room_number | room_no |
| floor | floor |
| room_type | room_type |
| monthly_price | monthly_price |
| status (Available/Occupied) | status (available/occupied) |
| tenant_id | linked via tenants.room_id |

### Payments
| GAS Field | Supabase Field |
|-----------|---------------|
| payment_id | invoice_no |
| amount_due | invoices.amount |
| amount_paid | payments.amount |
| payment_date | invoices.period_month |
| status (Paid/Unpaid) | invoices.status (paid/unpaid) |

## Import Utility
Use `scripts/seed-from-xlsx.mjs` to import from the Excel export:
```bash
cd apps/web-admin
SUPABASE_SERVICE_KEY=<key> node scripts/seed-from-xlsx.mjs
```

## Migration Risks
1. **Auth users** — GAS had no auth; must create Supabase auth users manually or via seed script
2. **All contracts "Completed"** — GAS tracks current tenancy via rooms.tenant_id field
3. **No Maintenance sheet** — Maintenance data not in standard export; enter manually
4. **Email format** — Seed script generates `<tenant_id>@rumahku.local` as placeholder emails

## Validation Checklist
- [ ] All rooms imported (check room count)
- [ ] All tenants have auth user + profile + tenant record
- [ ] Active tenants match rooms with status=occupied
- [ ] All invoices imported with correct amounts
- [ ] Payment status (paid/unpaid) matches source
