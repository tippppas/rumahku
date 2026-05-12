export interface Property {
  id: string
  name: string
  slug: string | null
  address: string | null
  city: string | null
  owner_name: string | null
  pic_phone: string | null
  description: string | null
  status: 'active' | 'inactive' | 'setup'
  created_at: string
  updated_at: string
}

export interface Room {
  id: string
  property_id: string
  room_no: string
  floor: number | null
  room_type: string | null
  monthly_price: number
  deposit_amount: number
  status: 'available' | 'occupied' | 'maintenance' | 'blocked'
  capacity: number
  size_sqm: number | null
  facilities: string[]
  photo_url: string | null
  notes: string | null
  created_at: string
  updated_at: string
  properties?: Property
}

export interface Profile {
  id: string
  full_name: string | null
  phone: string | null
  role: 'super_admin' | 'location_admin' | 'staff' | 'tenant' | 'prospect'
  property_id: string | null
  avatar_url: string | null
  status: 'active' | 'suspended' | 'inactive'
  created_at: string
  updated_at: string
}

export interface RentalApplication {
  id: string
  property_id: string
  room_id: string | null
  profile_id: string
  applicant_name: string
  phone: string | null
  desired_start_date: string | null
  duration_months: number | null
  source: string | null
  notes: string | null
  status: 'draft' | 'submitted' | 'review' | 'approved' | 'rejected' | 'cancelled'
  created_at: string
  updated_at: string
  properties?: Property
  rooms?: Room
  profiles?: Profile
}

export interface Tenant {
  id: string
  property_id: string
  room_id: string
  profile_id: string
  start_date: string
  end_date: string | null
  status: 'active' | 'checked_out' | 'terminated' | 'pending'
  created_at: string
  updated_at: string
  properties?: Property
  rooms?: Room
  profiles?: Profile
}

export interface Invoice {
  id: string
  tenant_id: string | null
  property_id: string
  room_id: string | null
  profile_id: string
  invoice_no: string
  period_month: string
  due_date: string
  amount: number
  penalty_amount: number
  status: 'unpaid' | 'partial' | 'paid' | 'overdue' | 'void'
  created_at: string
  updated_at: string
  properties?: Property
  rooms?: Room
  profiles?: Profile
}

export interface Payment {
  id: string
  invoice_id: string | null
  profile_id: string
  amount: number
  payment_method: string | null
  proof_url: string | null
  status: 'submitted' | 'verified' | 'rejected' | 'cancelled'
  notes: string | null
  created_at: string
  updated_at: string
  invoices?: Invoice
  profiles?: Profile
}

export interface MaintenanceTicket {
  id: string
  property_id: string
  room_id: string | null
  profile_id: string
  title: string
  description: string | null
  priority: 'low' | 'medium' | 'high' | 'urgent'
  status: 'open' | 'in_progress' | 'resolved' | 'closed' | 'cancelled'
  photo_url: string | null
  created_at: string
  updated_at: string
  properties?: Property
  rooms?: Room
  profiles?: Profile
}
