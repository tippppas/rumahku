export type UUID = string;

export type Profile = {
  id: UUID;
  full_name: string | null;
  phone: string | null;
  role: 'super_admin' | 'location_admin' | 'staff' | 'tenant' | 'prospect';
  property_id: UUID | null;
  avatar_url: string | null;
  status: 'active' | 'suspended' | 'inactive';
};

export type Property = {
  id: UUID;
  name: string;
  slug: string | null;
  address: string | null;
  city: string | null;
  owner_name: string | null;
  pic_phone: string | null;
  description: string | null;
  status: 'active' | 'inactive' | 'setup';
};

export type Room = {
  id: UUID;
  property_id: UUID;
  room_no: string;
  floor: number | null;
  room_type: string | null;
  monthly_price: number;
  deposit_amount: number;
  status: 'available' | 'occupied' | 'maintenance' | 'blocked';
  capacity: number;
  size_sqm: number | null;
  facilities: string[] | null;
  photo_url: string | null;
  notes: string | null;
};

export type RentalApplication = {
  id: UUID;
  property_id: UUID;
  room_id: UUID | null;
  profile_id: UUID;
  applicant_name: string;
  phone: string | null;
  desired_start_date: string | null;
  duration_months: number | null;
  notes: string | null;
  status: 'draft' | 'submitted' | 'review' | 'approved' | 'rejected' | 'cancelled';
  created_at: string;
};

export type Invoice = {
  id: UUID;
  property_id: UUID;
  room_id: UUID | null;
  profile_id: UUID;
  invoice_no: string;
  period_month: string;
  due_date: string;
  amount: number;
  penalty_amount: number;
  status: 'unpaid' | 'partial' | 'paid' | 'overdue' | 'void';
  created_at: string;
};

export type MaintenanceTicket = {
  id: UUID;
  property_id: UUID;
  room_id: UUID | null;
  profile_id: UUID;
  title: string;
  description: string | null;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved' | 'closed' | 'cancelled';
  photo_url: string | null;
  created_at: string;
};

export type NotificationItem = {
  id: UUID;
  recipient_profile_id: UUID | null;
  property_id: UUID | null;
  title: string;
  body: string | null;
  category: 'system' | 'promo' | 'booking' | 'payment' | 'maintenance' | 'data_update' | 'security';
  source_table: string | null;
  source_id: UUID | null;
  change_summary: Record<string, unknown> | null;
  read_at: string | null;
  created_at: string;
};

export type PromoRule = {
  id: UUID;
  property_id: UUID | null;
  title: string;
  body: string | null;
  discount_type: 'amount' | 'percent' | 'free_night' | 'custom';
  discount_value: number;
  code: string | null;
  start_date: string;
  end_date: string | null;
  is_active: boolean;
  terms: string | null;
};
