export type UserRole = 'super_admin' | 'location_admin' | 'tenant' | 'prospect'
export type RoomStatus = 'available' | 'occupied' | 'maintenance' | 'blocked'
export type TenantStatus = 'active' | 'inactive' | 'moved_out' | 'blacklisted'
export type InvoiceStatus = 'unpaid' | 'partial' | 'paid' | 'overdue'
export type PaymentStatus = 'pending' | 'verified' | 'rejected'
export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'cancelled'
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent'
export type NotifStatus = 'unread' | 'read'

export interface Profile {
  id: string
  full_name: string | null
  phone: string | null
  role: UserRole
  property_id: string | null
  status: string
  created_at: string
  updated_at: string
}

export interface Property {
  id: string
  name: string
  slug: string | null
  address: string | null
  city: string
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
  floor: number
  room_type: string
  monthly_price: number
  deposit_amount: number
  status: RoomStatus
  capacity: number
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Tenant {
  id: string
  property_id: string
  room_id: string
  profile_id: string
  start_date: string
  end_date: string | null
  status: TenantStatus
  created_at: string
  updated_at: string
}

export interface Invoice {
  id: string
  property_id: string
  room_id: string
  profile_id: string
  invoice_no: string
  period_month: string
  due_date: string
  amount: number
  penalty_amount: number
  status: InvoiceStatus
  created_at: string
  updated_at: string
}

export interface Payment {
  id: string
  invoice_id: string
  profile_id: string
  amount: number
  payment_method: string
  status: PaymentStatus
  proof_url: string | null
  rejection_reason: string | null
  created_at: string
  updated_at: string
}

export interface MaintenanceTicket {
  id: string
  property_id: string
  room_id: string | null
  profile_id: string
  title: string
  description: string | null
  priority: TicketPriority
  status: TicketStatus
  estimated_cost: number | null
  actual_cost: number | null
  created_at: string
  updated_at: string
}

export interface AuditLog {
  id: string
  property_id: string | null
  actor_id: string | null
  action: string
  entity_type: string
  entity_id: string | null
  status: 'success' | 'failed'
  change_summary: string | null
  before_data: Record<string, unknown> | null
  after_data: Record<string, unknown> | null
  created_at: string
}

export interface Notification {
  id: string
  property_id: string | null
  recipient_id: string
  actor_id: string | null
  type: string
  title: string
  body: string
  entity_type: string | null
  entity_id: string | null
  is_read: boolean
  created_at: string
}

export interface InventoryItem {
  id: string
  property_id: string
  name: string
  category: string | null
  unit: string
  stock: number
  min_qty: number
  notes: string | null
  created_at: string
  updated_at: string
}

export interface WaitlistEntry {
  id: string
  property_id: string
  name: string
  phone: string | null
  email: string | null
  preferred_room_type: string | null
  budget: number | null
  source: string | null
  status: 'waiting' | 'contacted' | 'converted' | 'cancelled'
  notes: string | null
  created_at: string
  updated_at: string
}
