import type { Session } from '@supabase/supabase-js';
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { supabase } from './supabase';
import type {
  Invoice,
  MaintenanceTicket,
  NotificationItem,
  Profile,
  PromoRule,
  Property,
  RentalApplication,
  Room,
  UUID,
} from '../types';

export async function getSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signUp(email: string, password: string, fullName: string, phone: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        phone,
        role: 'prospect',
      },
    },
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function fetchProfile(): Promise<Profile | null> {
  const { data: userResult, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  const user = userResult.user;
  if (!user) return null;

  const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error) throw error;
  return data as Profile | null;
}

export async function updateProfile(payload: Partial<Pick<Profile, 'full_name' | 'phone'>>) {
  const { data: userResult, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  const user = userResult.user;
  if (!user) throw new Error('User belum login.');

  const { error } = await supabase.from('profiles').update(payload).eq('id', user.id);
  if (error) throw error;
  await logClientEvent('update_profile', 'profiles', user.id, 'success', 'Tenant updated profile', payload);
}

export async function fetchProperties(): Promise<Property[]> {
  const { data, error } = await supabase
    .from('properties')
    .select('*')
    .eq('status', 'active')
    .order('name');
  if (error) throw error;
  return (data || []) as Property[];
}

export async function fetchRooms(propertyId?: UUID | null): Promise<Room[]> {
  let query = supabase
    .from('rooms')
    .select('*')
    .in('status', ['available', 'maintenance'])
    .order('floor')
    .order('room_no');
  if (propertyId) query = query.eq('property_id', propertyId);
  const { data, error } = await query;
  if (error) throw error;
  return (data || []) as Room[];
}

export async function fetchApplications(): Promise<RentalApplication[]> {
  const { data, error } = await supabase
    .from('rental_applications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(25);
  if (error) throw error;
  return (data || []) as RentalApplication[];
}

export async function fetchInvoices(): Promise<Invoice[]> {
  const { data, error } = await supabase
    .from('invoices')
    .select('*')
    .order('due_date', { ascending: true })
    .limit(25);
  if (error) throw error;
  return (data || []) as Invoice[];
}

export async function fetchTickets(): Promise<MaintenanceTicket[]> {
  const { data, error } = await supabase
    .from('maintenance_tickets')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(25);
  if (error) throw error;
  return (data || []) as MaintenanceTicket[];
}

export async function fetchNotifications(): Promise<NotificationItem[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(60);
  if (error) throw error;
  return (data || []) as NotificationItem[];
}

export async function fetchPromos(): Promise<PromoRule[]> {
  const { data, error } = await supabase
    .from('promo_rules')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw error;
  return (data || []) as PromoRule[];
}

export async function createRentalApplication(input: {
  property_id: UUID;
  room_id?: UUID | null;
  applicant_name: string;
  phone?: string | null;
  desired_start_date?: string | null;
  duration_months?: number | null;
  notes?: string | null;
}) {
  const { data: userResult, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  const user = userResult.user;
  if (!user) throw new Error('User belum login.');

  const payload = {
    ...input,
    profile_id: user.id,
    source: 'tenant_app',
    status: 'submitted',
  };

  const { data, error } = await supabase
    .from('rental_applications')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    await logClientEvent('create_rental_application', 'rental_applications', null, 'failed', error.message, payload).catch(() => {});
    throw error;
  }

  await logClientEvent('create_rental_application', 'rental_applications', data.id, 'success', 'Rental application created', data).catch(() => {});
  return data as RentalApplication;
}

export async function createMaintenanceTicket(input: {
  property_id: UUID;
  room_id?: UUID | null;
  title: string;
  description?: string | null;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  photo_url?: string | null;
}) {
  const { data: userResult, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  const user = userResult.user;
  if (!user) throw new Error('User belum login.');

  const payload = {
    ...input,
    profile_id: user.id,
    priority: input.priority || 'medium',
    status: 'open',
  };

  const { data, error } = await supabase
    .from('maintenance_tickets')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    await logClientEvent('create_maintenance_ticket', 'maintenance_tickets', null, 'failed', error.message, payload).catch(() => {});
    throw error;
  }

  await logClientEvent('create_maintenance_ticket', 'maintenance_tickets', data.id, 'success', 'Maintenance ticket created', data).catch(() => {});
  return data as MaintenanceTicket;
}

export async function submitPayment(input: {
  invoice_id: UUID;
  amount: number;
  payment_method: string;
  proof_url?: string | null;
  notes?: string | null;
}) {
  const { data: userResult, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  const user = userResult.user;
  if (!user) throw new Error('User belum login.');

  const payload = { ...input, profile_id: user.id, status: 'submitted' };
  const { data, error } = await supabase.from('payments').insert(payload).select('*').single();
  if (error) {
    await logClientEvent('submit_payment', 'payments', null, 'failed', error.message, payload).catch(() => {});
    throw error;
  }
  await logClientEvent('submit_payment', 'payments', data.id, 'success', 'Payment proof submitted', data).catch(() => {});
  return data;
}

export async function markNotificationRead(notificationId: UUID) {
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', notificationId);
  if (error) throw error;
}

export async function markAllNotificationsRead() {
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .is('read_at', null);
  if (error) throw error;
}

export async function uploadEvidence(uri: string, pathPrefix: 'payments' | 'maintenance') {
  const rawExtension = uri.split('.').pop()?.split('?')[0]?.toLowerCase() || 'jpg';
  const extension = ['jpg', 'jpeg', 'png', 'webp', 'pdf'].includes(rawExtension) ? rawExtension : 'jpg';
  const contentType = extension === 'png'
    ? 'image/png'
    : extension === 'webp'
      ? 'image/webp'
      : extension === 'pdf'
        ? 'application/pdf'
        : 'image/jpeg';
  const filename = `${pathPrefix}/${Date.now()}-${Math.random().toString(16).slice(2)}.${extension}`;
  const base64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
  const arrayBuffer = decode(base64);
  const { data, error } = await supabase.storage.from('rumahku-evidence').upload(filename, arrayBuffer, {
    cacheControl: '3600',
    contentType,
    upsert: false,
  });
  if (error) throw error;
  return data.path;
}

export async function logClientEvent(
  action: string,
  entityTable: string | null,
  entityId: UUID | null,
  result: 'success' | 'failed' | 'blocked',
  message: string,
  afterData?: unknown,
) {
  const { data: userResult } = await supabase.auth.getUser();
  const actor = userResult.user?.id || null;
  const payload = {
    actor_profile_id: actor,
    action,
    entity_table: entityTable,
    entity_id: entityId,
    after_data: afterData ? JSON.parse(JSON.stringify(afterData)) : {},
    result,
    message,
    client_meta: {
      app: 'rumahku-tenant-app',
      platform: 'mobile',
    },
  };
  const { error } = await supabase.from('audit_logs').insert(payload);
  if (error) {
    // Jangan bikin operasi utama gagal hanya gara-gara audit logging.
    console.warn('audit log failed', error.message);
  }
}

export function subscribeTenantRealtime(profileId: UUID, onChange: () => void, onNotif?: (title: string) => void) {
  const channel = supabase
    .channel(`rumahku-tenant-live-${profileId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'notifications', filter: `recipient_profile_id=eq.${profileId}` },
      (payload) => {
        const next = payload.new as { title?: string } | null;
        if (next?.title && onNotif) onNotif(next.title);
        onChange();
      },
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'rental_applications', filter: `profile_id=eq.${profileId}` },
      onChange,
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'maintenance_tickets', filter: `profile_id=eq.${profileId}` },
      onChange,
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'invoices', filter: `profile_id=eq.${profileId}` },
      onChange,
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
