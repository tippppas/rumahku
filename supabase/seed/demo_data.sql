-- =========================================================
-- Rumahku — Demo / Seed Data
-- NOTE: Auth users must be created via Supabase Dashboard or CLI.
-- This seed covers profiles and property data AFTER auth users exist.
-- See docs/SUPABASE.md for step-by-step instructions.
-- =========================================================

-- Demo property
insert into public.properties (id, name, slug, address, city, owner_name, pic_phone, status)
values (
  '00000000-0000-0000-0000-000000000001',
  'Kost Rumahku Puragabaya',
  'puragabaya',
  'Jl. Puragabaya No.1, Bandung',
  'Bandung',
  'Rumahku Group',
  '08112345678',
  'active'
) on conflict (id) do nothing;

insert into public.properties (id, name, slug, address, city, owner_name, pic_phone, status)
values (
  '00000000-0000-0000-0000-000000000002',
  'Kost Rumahku Dago',
  'dago',
  'Jl. Ir. H. Juanda No.15, Bandung',
  'Bandung',
  'Rumahku Group',
  '08112345678',
  'active'
) on conflict (id) do nothing;

-- Demo rooms (property 1)
do $$
declare
  prop_id uuid := '00000000-0000-0000-0000-000000000001';
  floors int[] := array[1, 2, 3];
  fl int;
  rn int;
  rno text;
begin
  foreach fl in array floors loop
    for rn in 1..8 loop
      rno := fl::text || lpad(rn::text, 2, '0');
      insert into public.rooms (property_id, room_no, floor, room_type, monthly_price, deposit_amount, status, capacity)
      values (prop_id, rno, fl, case when fl = 1 then 'standard' when fl = 2 then 'deluxe' else 'premium' end,
        case when fl = 1 then 800000 when fl = 2 then 1000000 else 1200000 end,
        case when fl = 1 then 800000 when fl = 2 then 1000000 else 1200000 end,
        'available', 1)
      on conflict (property_id, room_no) do nothing;
    end loop;
  end loop;
end $$;

-- Finance settings
insert into public.app_settings (property_id, key, value)
values
  ('00000000-0000-0000-0000-000000000001', 'maintenance_reserve_pct', '5'),
  ('00000000-0000-0000-0000-000000000001', 'zakat_pct', '2.5'),
  ('00000000-0000-0000-0000-000000000001', 'payment_grace_days', '5'),
  ('00000000-0000-0000-0000-000000000001', 'evidence_required', 'true'),
  ('00000000-0000-0000-0000-000000000001', 'anomaly_payment_threshold', '5000000'),
  ('00000000-0000-0000-0000-000000000001', 'invoice_prefix', 'INV-PGB')
on conflict (property_id, key) do nothing;

-- Demo promo
insert into public.promo_rules (property_id, name, description, discount_type, discount_value, start_date, end_date, target_role, is_active)
values (
  '00000000-0000-0000-0000-000000000001',
  'Promo Masuk Baru',
  'Diskon 10% bulan pertama untuk penghuni baru',
  'percent', 10,
  current_date,
  current_date + interval '60 days',
  'prospect',
  true
) on conflict do nothing;

-- Demo inventory items
insert into public.inventory_items (property_id, name, category, unit, stock, min_qty)
values
  ('00000000-0000-0000-0000-000000000001', 'Lampu LED 10W', 'Listrik', 'pcs', 15, 5),
  ('00000000-0000-0000-0000-000000000001', 'Sapu', 'Kebersihan', 'pcs', 6, 3),
  ('00000000-0000-0000-0000-000000000001', 'Kemoceng', 'Kebersihan', 'pcs', 4, 2),
  ('00000000-0000-0000-0000-000000000001', 'Cairan Pembersih Lantai', 'Kebersihan', 'botol', 8, 4),
  ('00000000-0000-0000-0000-000000000001', 'Stop Kontak', 'Listrik', 'pcs', 3, 5),
  ('00000000-0000-0000-0000-000000000001', 'Kunci Cadangan', 'Keamanan', 'pcs', 2, 3)
on conflict do nothing;

-- Demo waitlist
insert into public.waitlist (property_id, name, phone, preferred_room_type, budget, source, status, priority_score)
values
  ('00000000-0000-0000-0000-000000000001', 'Budi Santoso', '081234567890', 'deluxe', 1100000, 'Instagram', 'waiting', 80),
  ('00000000-0000-0000-0000-000000000001', 'Siti Rahayu', '082345678901', 'standard', 850000, 'referral', 'contacted', 60),
  ('00000000-0000-0000-0000-000000000001', 'Ahmad Fauzi', '083456789012', 'premium', 1300000, 'website', 'waiting', 70)
on conflict do nothing;

-- ─────────────────────────────────────────────────────────────
-- MANUAL STEP: Create auth users via Supabase Dashboard
-- After creating users, run:
-- ─────────────────────────────────────────────────────────────
-- insert into public.profiles (id, full_name, role, status)
-- values ('<user_id_from_auth>', 'Super Admin', 'super_admin', 'active');
-- ─────────────────────────────────────────────────────────────
