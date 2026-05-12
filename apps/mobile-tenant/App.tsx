import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import type { Session } from '@supabase/supabase-js';
import {
  createMaintenanceTicket,
  createRentalApplication,
  fetchApplications,
  fetchInvoices,
  fetchNotifications,
  fetchProfile,
  fetchPromos,
  fetchProperties,
  fetchRooms,
  fetchTickets,
  getSession,
  markAllNotificationsRead,
  markNotificationRead,
  signIn,
  signOut,
  signUp,
  submitPayment,
  subscribeTenantRealtime,
  updateProfile,
  uploadEvidence,
} from './src/lib/api';
import { rupiah, shortDate } from './src/lib/money';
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
} from './src/types';

type TabKey = 'home' | 'rooms' | 'apply' | 'activity' | 'notifications' | 'account';

const tabItems: { key: TabKey; label: string; icon: string }[] = [
  { key: 'home', label: 'Beranda', icon: '□' },
  { key: 'rooms', label: 'Kamar', icon: '▣' },
  { key: 'apply', label: 'Ajukan', icon: '+' },
  { key: 'activity', label: 'Aktivitas', icon: '≡' },
  { key: 'notifications', label: 'Notif', icon: '•' },
  { key: 'account', label: 'Akun', icon: '○' },
];

function toastMessage(title: string, detail?: string) {
  Alert.alert(title, detail || undefined);
}

function Pill({ label, tone = 'neutral' }: { label: string; tone?: 'dark' | 'neutral' | 'warn' | 'danger' | 'success' }) {
  const toneStyle = tone === 'dark' ? styles.pill_dark : tone === 'warn' ? styles.pill_warn : tone === 'danger' ? styles.pill_danger : tone === 'success' ? styles.pill_success : styles.pill_neutral;
  return <Text style={[styles.pill, toneStyle]}>{label}</Text>;
}

function PrimaryButton({ label, onPress, disabled = false, ghost = false }: { label: string; onPress: () => void; disabled?: boolean; ghost?: boolean }) {
  return (
    <TouchableOpacity
      activeOpacity={0.86}
      style={[styles.button, ghost ? styles.buttonGhost : styles.buttonPrimary, disabled && styles.buttonDisabled]}
      disabled={disabled}
      onPress={onPress}
    >
      <Text style={[styles.buttonText, ghost && styles.buttonGhostText]}>{label}</Text>
    </TouchableOpacity>
  );
}

function Field({ label, value, onChangeText, placeholder, secureTextEntry, keyboardType = 'default', multiline = false }: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'numeric';
  multiline?: boolean;
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        multiline={multiline}
        placeholderTextColor="#9B9B9B"
        style={[styles.input, multiline && styles.textarea]}
      />
    </View>
  );
}

function MoneyMetric({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <View style={styles.metricCard}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
      {note ? <Text style={styles.metricNote}>{note}</Text> : null}
    </View>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <View style={styles.emptyBox}>
      <Text style={styles.emptyIcon}>□</Text>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

function AuthScreen({ onAuthenticated }: { onAuthenticated: () => Promise<void> }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    try {
      setLoading(true);
      if (!email || !password) throw new Error('Email dan password wajib diisi.');
      if (mode === 'register') {
        if (!fullName) throw new Error('Nama lengkap wajib diisi.');
        await signUp(email.trim(), password, fullName.trim(), phone.trim());
        toastMessage('Registrasi masuk', 'Kalau email confirmation aktif di Supabase, cek email dulu sebelum login.');
        setMode('login');
      } else {
        await signIn(email.trim(), password);
        await onAuthenticated();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Terjadi error tidak dikenal.';
      toastMessage('Gagal', message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.authRoot}>
      <ExpoStatusBar style="light" />
      <StatusBar barStyle="light-content" />
      <View style={styles.authHeader}>
        <View style={styles.logoMark}><Text style={styles.logoText}>R</Text></View>
        <Text style={styles.authTitle}>Rumahku</Text>
        <Text style={styles.authSubtitle}>Tenant & calon penyewa mobile app</Text>
      </View>

      <View style={styles.authCard}>
        <View style={styles.authSwitch}>
          <TouchableOpacity onPress={() => setMode('login')} style={[styles.switchItem, mode === 'login' && styles.switchActive]}>
            <Text style={[styles.switchText, mode === 'login' && styles.switchTextActive]}>Login</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setMode('register')} style={[styles.switchItem, mode === 'register' && styles.switchActive]}>
            <Text style={[styles.switchText, mode === 'register' && styles.switchTextActive]}>Daftar</Text>
          </TouchableOpacity>
        </View>

        {mode === 'register' ? (
          <>
            <Field label="Nama lengkap" value={fullName} onChangeText={setFullName} placeholder="Nama penghuni/calon penyewa" />
            <Field label="No. HP" value={phone} onChangeText={setPhone} placeholder="08xxxxxxxxxx" keyboardType="phone-pad" />
          </>
        ) : null}
        <Field label="Email" value={email} onChangeText={setEmail} placeholder="nama@email.com" keyboardType="email-address" />
        <Field label="Password" value={password} onChangeText={setPassword} placeholder="Minimal 6 karakter" secureTextEntry />
        <PrimaryButton label={loading ? 'Memproses...' : mode === 'login' ? 'Masuk' : 'Buat Akun'} onPress={submit} disabled={loading} />
        <Text style={styles.smallHelp}>Untuk testing cepat, di Supabase bisa matikan email confirmation dulu. Production sebaiknya aktifkan lagi.</Text>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<UUID | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [applications, setApplications] = useState<RentalApplication[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [promos, setPromos] = useState<PromoRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [liveBanner, setLiveBanner] = useState<string | null>(null);

  const unreadCount = useMemo(() => notifications.filter((item) => !item.read_at).length, [notifications]);
  const selectedProperty = properties.find((p) => p.id === selectedPropertyId) || properties[0];
  const availableRooms = rooms.filter((room) => room.status === 'available');
  const unpaidTotal = invoices.filter((inv) => inv.status !== 'paid').reduce((sum, inv) => sum + Number(inv.amount || 0) + Number(inv.penalty_amount || 0), 0);

  const reload = useCallback(async () => {
    const currentSession = await getSession();
    setSession(currentSession);
    if (!currentSession) {
      setProfile(null);
      return;
    }

    const [nextProfile, nextProperties] = await Promise.all([fetchProfile(), fetchProperties()]);
    setProfile(nextProfile);
    setProperties(nextProperties);

    const preferredPropertyId = nextProfile?.property_id || selectedPropertyId || nextProperties[0]?.id || null;
    setSelectedPropertyId(preferredPropertyId);

    const [nextRooms, nextApplications, nextInvoices, nextTickets, nextNotifications, nextPromos] = await Promise.all([
      fetchRooms(preferredPropertyId),
      fetchApplications(),
      fetchInvoices(),
      fetchTickets(),
      fetchNotifications(),
      fetchPromos(),
    ]);
    setRooms(nextRooms);
    setApplications(nextApplications);
    setInvoices(nextInvoices);
    setTickets(nextTickets);
    setNotifications(nextNotifications);
    setPromos(nextPromos);
  }, [selectedPropertyId]);

  useEffect(() => {
    reload().catch((error) => toastMessage('Gagal load data', error.message)).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!profile?.id) return undefined;
    return subscribeTenantRealtime(
      profile.id,
      () => reload().catch((error) => console.warn(error.message)),
      (title) => {
        setLiveBanner(title);
        setTimeout(() => setLiveBanner(null), 4200);
      },
    );
  }, [profile?.id, reload]);

  async function onRefresh() {
    try {
      setRefreshing(true);
      await reload();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal refresh data.';
      toastMessage('Gagal refresh', message);
    } finally {
      setRefreshing(false);
    }
  }

  async function handleSelectProperty(propertyId: UUID) {
    try {
      setSelectedPropertyId(propertyId);
      const nextRooms = await fetchRooms(propertyId);
      setRooms(nextRooms);
    } catch (error) {
      toastMessage('Gagal ganti properti', error instanceof Error ? error.message : 'Error tidak dikenal.');
    }
  }

  async function handleSignOut() {
    await signOut();
    setSession(null);
    setProfile(null);
    setActiveTab('home');
  }

  if (loading) {
    return (
      <View style={styles.loadingRoot}>
        <ActivityIndicator color="#C49A3C" />
        <Text style={styles.loadingText}>Menyiapkan Rumahku Tenant...</Text>
      </View>
    );
  }

  if (!session) return <AuthScreen onAuthenticated={reload} />;

  return (
    <SafeAreaView style={styles.appRoot}>
      <ExpoStatusBar style="dark" />
      <StatusBar barStyle="dark-content" />
      <View style={styles.topbar}>
        <View>
          <Text style={styles.topKicker}>Rumahku Tenant</Text>
          <Text style={styles.topTitle}>{selectedProperty?.name || 'Kost Rumahku'}</Text>
        </View>
        <TouchableOpacity onPress={() => setActiveTab('notifications')} style={styles.notifButton}>
          <Text style={styles.notifIcon}>•</Text>
          {unreadCount > 0 ? <Text style={styles.notifBadge}>{unreadCount}</Text> : null}
        </TouchableOpacity>
      </View>

      {liveBanner ? (
        <TouchableOpacity style={styles.liveBanner} onPress={() => setActiveTab('notifications')}>
          <Text style={styles.liveBannerTitle}>Update baru</Text>
          <Text style={styles.liveBannerText}>{liveBanner}</Text>
        </TouchableOpacity>
      ) : null}

      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={styles.mainContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {activeTab === 'home' ? (
          <HomeScreen
            profile={profile}
            properties={properties}
            selectedPropertyId={selectedPropertyId}
            onSelectProperty={handleSelectProperty}
            rooms={rooms}
            promos={promos}
            applications={applications}
            unpaidTotal={unpaidTotal}
            unreadCount={unreadCount}
            setActiveTab={setActiveTab}
          />
        ) : null}
        {activeTab === 'rooms' ? <RoomsScreen rooms={rooms} property={selectedProperty} setActiveTab={setActiveTab} /> : null}
        {activeTab === 'apply' ? (
          <ApplyScreen
            profile={profile}
            properties={properties}
            rooms={rooms}
            selectedPropertyId={selectedPropertyId}
            setSelectedPropertyId={handleSelectProperty}
            afterSubmit={async () => {
              await reload();
              setActiveTab('activity');
            }}
          />
        ) : null}
        {activeTab === 'activity' ? (
          <ActivityScreen
            applications={applications}
            invoices={invoices}
            tickets={tickets}
            rooms={rooms}
            properties={properties}
            afterSubmit={reload}
          />
        ) : null}
        {activeTab === 'notifications' ? (
          <NotificationsScreen
            items={notifications}
            promos={promos}
            onMarkRead={async (id) => {
              await markNotificationRead(id);
              await reload();
            }}
            onMarkAll={async () => {
              await markAllNotificationsRead();
              await reload();
            }}
          />
        ) : null}
        {activeTab === 'account' ? <AccountScreen profile={profile} onLogout={handleSignOut} afterUpdate={reload} /> : null}
      </ScrollView>

      <View style={styles.bottomTabs}>
        {tabItems.map((tab) => (
          <TouchableOpacity key={tab.key} style={styles.tabItem} onPress={() => setActiveTab(tab.key)}>
            <Text style={[styles.tabIcon, activeTab === tab.key && styles.tabActive]}>{tab.icon}</Text>
            <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabActive]}>{tab.label}</Text>
            {tab.key === 'notifications' && unreadCount > 0 ? <View style={styles.tabDot} /> : null}
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

function HomeScreen({
  profile,
  properties,
  selectedPropertyId,
  onSelectProperty,
  rooms,
  promos,
  applications,
  unpaidTotal,
  unreadCount,
  setActiveTab,
}: {
  profile: Profile | null;
  properties: Property[];
  selectedPropertyId: UUID | null;
  onSelectProperty: (id: UUID) => void;
  rooms: Room[];
  promos: PromoRule[];
  applications: RentalApplication[];
  unpaidTotal: number;
  unreadCount: number;
  setActiveTab: (tab: TabKey) => void;
}) {
  const lastApplication = applications[0];
  const available = rooms.filter((room) => room.status === 'available').length;

  return (
    <>
      <View style={styles.heroCard}>
        <Text style={styles.heroKicker}>Selamat datang</Text>
        <Text style={styles.heroTitle}>{profile?.full_name || 'Penghuni Rumahku'}</Text>
        <Text style={styles.heroText}>Cek kamar kosong, ajukan sewa, pantau invoice, maintenance, promo, dan update dari admin lokasi.</Text>
        <View style={styles.heroActions}>
          <TouchableOpacity style={styles.heroAction} onPress={() => setActiveTab('apply')}><Text style={styles.heroActionText}>Ajukan Sewa</Text></TouchableOpacity>
          <TouchableOpacity style={styles.heroActionGhost} onPress={() => setActiveTab('rooms')}><Text style={styles.heroActionGhostText}>Lihat Kamar</Text></TouchableOpacity>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Pilih Properti</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.propertyScroller}>
        {properties.map((item) => (
          <TouchableOpacity key={item.id} style={[styles.propertyChip, selectedPropertyId === item.id && styles.propertyChipActive]} onPress={() => onSelectProperty(item.id)}>
            <Text style={[styles.propertyChipTitle, selectedPropertyId === item.id && styles.propertyChipTitleActive]}>{item.name}</Text>
            <Text style={[styles.propertyChipSub, selectedPropertyId === item.id && styles.propertyChipSubActive]}>{item.city || 'Indonesia'}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.metricGrid}>
        <MoneyMetric label="Kamar Tersedia" value={`${available}`} note="Siap diajukan" />
        <MoneyMetric label="Tagihan Aktif" value={rupiah(unpaidTotal)} note="Belum lunas" />
        <MoneyMetric label="Notif Baru" value={`${unreadCount}`} note="Promo/update" />
        <MoneyMetric label="Status Pengajuan" value={lastApplication?.status || '-'} note={lastApplication ? shortDate(lastApplication.created_at) : 'Belum ada'} />
      </View>

      <Text style={styles.sectionTitle}>Promo Aktif</Text>
      {promos.length === 0 ? <EmptyState text="Belum ada promo aktif." /> : promos.slice(0, 3).map((promo) => <PromoCard key={promo.id} promo={promo} />)}
    </>
  );
}

function RoomsScreen({ rooms, property, setActiveTab }: { rooms: Room[]; property?: Property; setActiveTab: (tab: TabKey) => void }) {
  return (
    <>
      <View style={styles.screenHeader}>
        <Text style={styles.screenKicker}>{property?.name || 'Kost Rumahku'}</Text>
        <Text style={styles.screenTitle}>Katalog Kamar</Text>
        <Text style={styles.screenSub}>Kamar maintenance tetap ditampilkan supaya calon penyewa tahu kamar mana yang sedang disiapkan.</Text>
      </View>
      {rooms.length === 0 ? <EmptyState text="Belum ada kamar tersedia untuk properti ini." /> : null}
      {rooms.map((room) => (
        <RoomCard key={room.id} room={room} onApply={() => setActiveTab('apply')} />
      ))}
    </>
  );
}

function RoomCard({ room, onApply }: { room: Room; onApply: () => void }) {
  return (
    <View style={styles.roomCard}>
      <View style={styles.roomHeader}>
        <View>
          <Text style={styles.roomNo}>Kamar {room.room_no}</Text>
          <Text style={styles.roomMeta}>Lantai {room.floor || '-'} · {room.room_type || 'standard'} · {room.size_sqm || '-'} m²</Text>
        </View>
        <Pill label={room.status} tone={room.status === 'available' ? 'success' : 'warn'} />
      </View>
      <Text style={styles.roomPrice}>{rupiah(room.monthly_price)} / bulan</Text>
      <Text style={styles.roomDeposit}>Deposit {rupiah(room.deposit_amount)}</Text>
      <View style={styles.facilityWrap}>
        {(room.facilities || []).slice(0, 6).map((facility) => <Text key={facility} style={styles.facility}>{facility}</Text>)}
      </View>
      {room.notes ? <Text style={styles.roomNote}>{room.notes}</Text> : null}
      <PrimaryButton label={room.status === 'available' ? 'Ajukan Kamar Ini' : 'Tanya Ketersediaan'} onPress={onApply} ghost={room.status !== 'available'} />
    </View>
  );
}

function ApplyScreen({
  profile,
  properties,
  rooms,
  selectedPropertyId,
  setSelectedPropertyId,
  afterSubmit,
}: {
  profile: Profile | null;
  properties: Property[];
  rooms: Room[];
  selectedPropertyId: UUID | null;
  setSelectedPropertyId: (id: UUID) => void;
  afterSubmit: () => Promise<void>;
}) {
  const [roomId, setRoomId] = useState<UUID | null>(rooms.find((room) => room.status === 'available')?.id || null);
  const [name, setName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [startDate, setStartDate] = useState('');
  const [duration, setDuration] = useState('12');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    try {
      if (!selectedPropertyId) throw new Error('Pilih properti dulu.');
      if (!name.trim()) throw new Error('Nama wajib diisi.');
      setLoading(true);
      await createRentalApplication({
        property_id: selectedPropertyId,
        room_id: roomId,
        applicant_name: name.trim(),
        phone: phone.trim(),
        desired_start_date: startDate || null,
        duration_months: Number(duration || 12),
        notes: notes.trim() || null,
      });
      toastMessage('Sukses', 'Pengajuan sewa sudah masuk dan tercatat di sistem.');
      setNotes('');
      await afterSubmit();
    } catch (error) {
      toastMessage('Gagal ajukan sewa', error instanceof Error ? error.message : 'Error tidak dikenal.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <View style={styles.screenHeader}>
        <Text style={styles.screenKicker}>Onboarding penyewa</Text>
        <Text style={styles.screenTitle}>Ajukan Sewa Kamar</Text>
        <Text style={styles.screenSub}>Begitu submit, admin lokasi dapat notifikasi dan semua event tercatat di audit log.</Text>
      </View>

      <Text style={styles.fieldLabel}>Properti</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.propertyScrollerSmall}>
        {properties.map((item) => (
          <TouchableOpacity key={item.id} style={[styles.smallSelect, selectedPropertyId === item.id && styles.smallSelectActive]} onPress={() => setSelectedPropertyId(item.id)}>
            <Text style={[styles.smallSelectText, selectedPropertyId === item.id && styles.smallSelectTextActive]}>{item.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <Text style={styles.fieldLabel}>Kamar pilihan</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.propertyScrollerSmall}>
        <TouchableOpacity style={[styles.smallSelect, roomId === null && styles.smallSelectActive]} onPress={() => setRoomId(null)}>
          <Text style={[styles.smallSelectText, roomId === null && styles.smallSelectTextActive]}>Belum pilih</Text>
        </TouchableOpacity>
        {rooms.filter((room) => room.status === 'available').map((room) => (
          <TouchableOpacity key={room.id} style={[styles.smallSelect, roomId === room.id && styles.smallSelectActive]} onPress={() => setRoomId(room.id)}>
            <Text style={[styles.smallSelectText, roomId === room.id && styles.smallSelectTextActive]}>Kamar {room.room_no}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.formCard}>
        <Field label="Nama" value={name} onChangeText={setName} placeholder="Nama lengkap" />
        <Field label="No. HP" value={phone} onChangeText={setPhone} placeholder="08xxxxxxxxxx" keyboardType="phone-pad" />
        <Field label="Tanggal mulai" value={startDate} onChangeText={setStartDate} placeholder="YYYY-MM-DD" />
        <Field label="Durasi bulan" value={duration} onChangeText={setDuration} keyboardType="numeric" />
        <Field label="Catatan" value={notes} onChangeText={setNotes} placeholder="Preferensi kamar, jadwal survey, dsb." multiline />
        <PrimaryButton label={loading ? 'Mengirim...' : 'Submit Pengajuan'} onPress={submit} disabled={loading} />
      </View>
    </>
  );
}

function ActivityScreen({ applications, invoices, tickets, rooms, properties, afterSubmit }: {
  applications: RentalApplication[];
  invoices: Invoice[];
  tickets: MaintenanceTicket[];
  rooms: Room[];
  properties: Property[];
  afterSubmit: () => Promise<void>;
}) {
  const [ticketModal, setTicketModal] = useState(false);
  const [paymentModal, setPaymentModal] = useState<Invoice | null>(null);

  return (
    <>
      <View style={styles.screenHeaderRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.screenKicker}>Status & transaksi</Text>
          <Text style={styles.screenTitle}>Aktivitas</Text>
        </View>
        <PrimaryButton label="Lapor" onPress={() => setTicketModal(true)} ghost />
      </View>

      <Text style={styles.sectionTitle}>Pengajuan Sewa</Text>
      {applications.length === 0 ? <EmptyState text="Belum ada pengajuan." /> : applications.map((app) => (
        <View key={app.id} style={styles.activityCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.activityTitle}>{app.applicant_name}</Text>
            <Pill label={app.status} tone={app.status === 'approved' ? 'success' : app.status === 'rejected' ? 'danger' : 'neutral'} />
          </View>
          <Text style={styles.activitySub}>Mulai {shortDate(app.desired_start_date)} · {app.duration_months || 12} bulan</Text>
          <Text style={styles.activitySub}>Dibuat {shortDate(app.created_at)}</Text>
        </View>
      ))}

      <Text style={styles.sectionTitle}>Invoice</Text>
      {invoices.length === 0 ? <EmptyState text="Belum ada invoice." /> : invoices.map((invoice) => (
        <View key={invoice.id} style={styles.activityCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.activityTitle}>{invoice.invoice_no}</Text>
            <Pill label={invoice.status} tone={invoice.status === 'paid' ? 'success' : invoice.status === 'overdue' ? 'danger' : 'warn'} />
          </View>
          <Text style={styles.invoiceAmount}>{rupiah(Number(invoice.amount) + Number(invoice.penalty_amount || 0))}</Text>
          <Text style={styles.activitySub}>Jatuh tempo {shortDate(invoice.due_date)}</Text>
          {invoice.status !== 'paid' ? <PrimaryButton label="Upload Bukti Bayar" onPress={() => setPaymentModal(invoice)} ghost /> : null}
        </View>
      ))}

      <Text style={styles.sectionTitle}>Maintenance</Text>
      {tickets.length === 0 ? <EmptyState text="Belum ada laporan maintenance." /> : tickets.map((ticket) => (
        <View key={ticket.id} style={styles.activityCard}>
          <View style={styles.rowBetween}>
            <Text style={styles.activityTitle}>{ticket.title}</Text>
            <Pill label={ticket.status} tone={ticket.status === 'resolved' || ticket.status === 'closed' ? 'success' : ticket.priority === 'urgent' ? 'danger' : 'neutral'} />
          </View>
          <Text style={styles.activitySub}>{ticket.description || '-'} </Text>
          <Text style={styles.activitySub}>Priority {ticket.priority} · {shortDate(ticket.created_at)}</Text>
        </View>
      ))}

      <TicketModal
        visible={ticketModal}
        onClose={() => setTicketModal(false)}
        rooms={rooms}
        properties={properties}
        afterSubmit={async () => {
          setTicketModal(false);
          await afterSubmit();
        }}
      />
      <PaymentModal
        invoice={paymentModal}
        onClose={() => setPaymentModal(null)}
        afterSubmit={async () => {
          setPaymentModal(null);
          await afterSubmit();
        }}
      />
    </>
  );
}

function NotificationsScreen({ items, promos, onMarkRead, onMarkAll }: {
  items: NotificationItem[];
  promos: PromoRule[];
  onMarkRead: (id: UUID) => Promise<void>;
  onMarkAll: () => Promise<void>;
}) {
  const unread = items.filter((item) => !item.read_at).length;
  return (
    <>
      <View style={styles.screenHeaderRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.screenKicker}>Realtime update</Text>
          <Text style={styles.screenTitle}>Notifikasi</Text>
          <Text style={styles.screenSub}>Klik notifikasi untuk tandai dibaca dan cek detail perubahan/update-nya.</Text>
        </View>
        {unread > 0 ? <PrimaryButton label="Baca Semua" onPress={() => onMarkAll()} ghost /> : null}
      </View>

      <Text style={styles.sectionTitle}>Promo</Text>
      {promos.length === 0 ? <EmptyState text="Belum ada promo aktif." /> : promos.map((promo) => <PromoCard key={promo.id} promo={promo} />)}

      <Text style={styles.sectionTitle}>Update Sistem</Text>
      {items.length === 0 ? <EmptyState text="Belum ada notifikasi." /> : items.map((item) => (
        <TouchableOpacity key={item.id} style={[styles.notifCard, !item.read_at && styles.notifCardUnread]} onPress={() => onMarkRead(item.id)}>
          <View style={styles.rowBetween}>
            <Text style={styles.notifTitle}>{item.title}</Text>
            <Pill label={item.category} tone={!item.read_at ? 'dark' : 'neutral'} />
          </View>
          <Text style={styles.notifBody}>{item.body || '-'}</Text>
          <Text style={styles.notifTime}>{shortDate(item.created_at)} · Source: {item.source_table || 'system'}</Text>
          {item.change_summary && Object.keys(item.change_summary).length > 0 ? (
            <View style={styles.changeBox}>
              <Text style={styles.changeTitle}>Detail perubahan</Text>
              <Text style={styles.changeText}>{JSON.stringify(item.change_summary, null, 2)}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      ))}
    </>
  );
}

function AccountScreen({ profile, onLogout, afterUpdate }: { profile: Profile | null; onLogout: () => Promise<void>; afterUpdate: () => Promise<void> }) {
  const [name, setName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [loading, setLoading] = useState(false);

  async function save() {
    try {
      setLoading(true);
      await updateProfile({ full_name: name, phone });
      await afterUpdate();
      toastMessage('Sukses', 'Profil tersimpan dan tercatat di audit log.');
    } catch (error) {
      toastMessage('Gagal simpan profil', error instanceof Error ? error.message : 'Error tidak dikenal.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <View style={styles.screenHeader}>
        <Text style={styles.screenKicker}>Pengaturan akun</Text>
        <Text style={styles.screenTitle}>Akun Saya</Text>
        <Text style={styles.screenSub}>Data ini tersimpan ke PostgreSQL/Supabase dan dipakai untuk pengajuan, notifikasi, invoice, dan maintenance.</Text>
      </View>
      <View style={styles.formCard}>
        <Field label="Nama" value={name} onChangeText={setName} />
        <Field label="No. HP" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <View style={styles.accountMeta}>
          <Text style={styles.accountMetaText}>Role: {profile?.role || '-'}</Text>
          <Text style={styles.accountMetaText}>Status: {profile?.status || '-'}</Text>
        </View>
        <PrimaryButton label={loading ? 'Menyimpan...' : 'Simpan Profil'} onPress={save} disabled={loading} />
        <PrimaryButton label="Logout" onPress={onLogout} ghost />
      </View>
    </>
  );
}

function PromoCard({ promo }: { promo: PromoRule }) {
  const discount = promo.discount_type === 'percent' ? `${promo.discount_value}%` : promo.discount_type === 'amount' ? rupiah(promo.discount_value) : promo.discount_type;
  return (
    <View style={styles.promoCard}>
      <View style={styles.rowBetween}>
        <Text style={styles.promoTitle}>{promo.title}</Text>
        <Pill label={discount} tone="dark" />
      </View>
      <Text style={styles.promoBody}>{promo.body || 'Promo aktif tersedia.'}</Text>
      <Text style={styles.promoCode}>Kode: {promo.code || '-'}</Text>
      <Text style={styles.activitySub}>Berlaku sampai {shortDate(promo.end_date)}</Text>
    </View>
  );
}

function TicketModal({ visible, onClose, rooms, properties, afterSubmit }: {
  visible: boolean;
  onClose: () => void;
  rooms: Room[];
  properties: Property[];
  afterSubmit: () => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [propertyId, setPropertyId] = useState<UUID | null>(properties[0]?.id || null);
  const [roomId, setRoomId] = useState<UUID | null>(rooms[0]?.id || null);
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function pickPhoto() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toastMessage('Izin dibutuhkan', 'Beri izin akses galeri untuk upload foto bukti.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.75, allowsEditing: false });
    if (!result.canceled && result.assets[0]?.uri) {
      try {
        setLoading(true);
        const path = await uploadEvidence(result.assets[0].uri, 'maintenance');
        setPhotoPath(path);
        toastMessage('Foto terupload', 'Bukti foto sudah siap ikut dikirim.');
      } catch (error) {
        toastMessage('Gagal upload foto', error instanceof Error ? error.message : 'Error tidak dikenal.');
      } finally {
        setLoading(false);
      }
    }
  }

  async function submit() {
    try {
      if (!propertyId) throw new Error('Properti belum tersedia.');
      if (!title.trim()) throw new Error('Judul laporan wajib diisi.');
      setLoading(true);
      await createMaintenanceTicket({ property_id: propertyId, room_id: roomId, title: title.trim(), description: description.trim(), priority, photo_url: photoPath });
      toastMessage('Sukses', 'Laporan maintenance terkirim dan tercatat.');
      setTitle('');
      setDescription('');
      setPhotoPath(null);
      await afterSubmit();
    } catch (error) {
      toastMessage('Gagal kirim laporan', error instanceof Error ? error.message : 'Error tidak dikenal.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.modalRoot}>
        <View style={styles.modalTop}><Text style={styles.modalTitle}>Lapor Maintenance</Text><TouchableOpacity onPress={onClose}><Text style={styles.modalClose}>×</Text></TouchableOpacity></View>
        <ScrollView contentContainerStyle={styles.modalContent}>
          <Text style={styles.fieldLabel}>Properti</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.propertyScrollerSmall}>
            {properties.map((item) => <TouchableOpacity key={item.id} style={[styles.smallSelect, propertyId === item.id && styles.smallSelectActive]} onPress={() => setPropertyId(item.id)}><Text style={[styles.smallSelectText, propertyId === item.id && styles.smallSelectTextActive]}>{item.name}</Text></TouchableOpacity>)}
          </ScrollView>
          <Text style={styles.fieldLabel}>Kamar</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.propertyScrollerSmall}>
            <TouchableOpacity style={[styles.smallSelect, roomId === null && styles.smallSelectActive]} onPress={() => setRoomId(null)}><Text style={[styles.smallSelectText, roomId === null && styles.smallSelectTextActive]}>Area umum</Text></TouchableOpacity>
            {rooms.map((room) => <TouchableOpacity key={room.id} style={[styles.smallSelect, roomId === room.id && styles.smallSelectActive]} onPress={() => setRoomId(room.id)}><Text style={[styles.smallSelectText, roomId === room.id && styles.smallSelectTextActive]}>{room.room_no}</Text></TouchableOpacity>)}
          </ScrollView>
          <Field label="Judul" value={title} onChangeText={setTitle} placeholder="Contoh: AC bocor" />
          <Field label="Deskripsi" value={description} onChangeText={setDescription} multiline placeholder="Detail keluhan" />
          <Text style={styles.fieldLabel}>Prioritas</Text>
          <View style={styles.segmentRow}>
            {(['low', 'medium', 'high', 'urgent'] as const).map((item) => <TouchableOpacity key={item} style={[styles.segment, priority === item && styles.segmentActive]} onPress={() => setPriority(item)}><Text style={[styles.segmentText, priority === item && styles.segmentTextActive]}>{item}</Text></TouchableOpacity>)}
          </View>
          <PrimaryButton label={photoPath ? 'Foto Sudah Terupload' : 'Upload Foto Opsional'} onPress={pickPhoto} ghost />
          <PrimaryButton label={loading ? 'Mengirim...' : 'Kirim Laporan'} onPress={submit} disabled={loading} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function PaymentModal({ invoice, onClose, afterSubmit }: {
  invoice: Invoice | null;
  onClose: () => void;
  afterSubmit: () => Promise<void>;
}) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('transfer');
  const [notes, setNotes] = useState('');
  const [proofPath, setProofPath] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (invoice) setAmount(String(Number(invoice.amount) + Number(invoice.penalty_amount || 0)));
  }, [invoice?.id]);

  async function pickProof() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toastMessage('Izin dibutuhkan', 'Beri izin akses galeri untuk upload bukti transfer.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.75, allowsEditing: false });
    if (!result.canceled && result.assets[0]?.uri) {
      try {
        setLoading(true);
        const path = await uploadEvidence(result.assets[0].uri, 'payments');
        setProofPath(path);
        toastMessage('Bukti terupload', 'Bukti pembayaran siap dikirim ke admin.');
      } catch (error) {
        toastMessage('Gagal upload bukti', error instanceof Error ? error.message : 'Error tidak dikenal.');
      } finally {
        setLoading(false);
      }
    }
  }

  async function submit() {
    if (!invoice) return;
    try {
      if (!proofPath) throw new Error('Upload bukti pembayaran dulu.');
      setLoading(true);
      await submitPayment({ invoice_id: invoice.id, amount: Number(amount), payment_method: method, proof_url: proofPath, notes });
      toastMessage('Sukses', 'Bukti pembayaran terkirim dan tercatat.');
      setProofPath(null);
      setNotes('');
      await afterSubmit();
    } catch (error) {
      toastMessage('Gagal submit pembayaran', error instanceof Error ? error.message : 'Error tidak dikenal.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal visible={!!invoice} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.modalRoot}>
        <View style={styles.modalTop}><Text style={styles.modalTitle}>Upload Bukti Bayar</Text><TouchableOpacity onPress={onClose}><Text style={styles.modalClose}>×</Text></TouchableOpacity></View>
        <ScrollView contentContainerStyle={styles.modalContent}>
          <View style={styles.auditBox}>
            <Text style={styles.auditBoxTitle}>{invoice?.invoice_no}</Text>
            <Text style={styles.auditBoxText}>Total tagihan {rupiah(Number(invoice?.amount || 0) + Number(invoice?.penalty_amount || 0))}</Text>
          </View>
          <Field label="Nominal" value={amount} onChangeText={setAmount} keyboardType="numeric" />
          <Field label="Metode" value={method} onChangeText={setMethod} placeholder="transfer / cash / QRIS" />
          <Field label="Catatan" value={notes} onChangeText={setNotes} multiline placeholder="Nama pengirim, bank, jam transfer" />
          <PrimaryButton label={proofPath ? 'Bukti Sudah Terupload' : 'Upload Bukti'} onPress={pickProof} ghost />
          <PrimaryButton label={loading ? 'Mengirim...' : 'Kirim Bukti Pembayaran'} onPress={submit} disabled={loading} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  authRoot: { flex: 1, backgroundColor: '#0E0E0E', justifyContent: 'center', padding: 20 },
  authHeader: { alignItems: 'center', marginBottom: 28 },
  logoMark: { width: 72, height: 72, borderRadius: 22, borderWidth: 1, borderColor: '#C49A3C', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  logoText: { color: '#C49A3C', fontSize: 32, fontWeight: '700' },
  authTitle: { color: '#FFFFFF', fontSize: 36, fontWeight: '800', letterSpacing: -1 },
  authSubtitle: { color: '#A9A9A9', marginTop: 8, fontSize: 13 },
  authCard: { backgroundColor: '#FFFFFF', borderRadius: 26, padding: 20, gap: 14 },
  authSwitch: { flexDirection: 'row', backgroundColor: '#F2F2F2', borderRadius: 16, padding: 4, marginBottom: 4 },
  switchItem: { flex: 1, paddingVertical: 12, borderRadius: 13, alignItems: 'center' },
  switchActive: { backgroundColor: '#0E0E0E' },
  switchText: { fontSize: 13, fontWeight: '700', color: '#6E6E6E' },
  switchTextActive: { color: '#FFFFFF' },
  smallHelp: { fontSize: 11, lineHeight: 16, color: '#777', textAlign: 'center' },
  loadingRoot: { flex: 1, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: 12, color: '#555', fontSize: 13 },
  appRoot: { flex: 1, backgroundColor: '#F7F7F4' },
  topbar: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E8E4DA', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  topKicker: { fontSize: 10, letterSpacing: 1.6, color: '#A67C28', textTransform: 'uppercase', fontWeight: '800' },
  topTitle: { fontSize: 18, fontWeight: '800', color: '#111111', marginTop: 2, maxWidth: 275 },
  notifButton: { width: 42, height: 42, borderRadius: 15, backgroundColor: '#0E0E0E', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  notifIcon: { color: '#C49A3C', fontSize: 24, lineHeight: 24 },
  notifBadge: { position: 'absolute', right: -4, top: -4, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: '#C49A3C', color: '#FFFFFF', fontSize: 11, fontWeight: '800', textAlign: 'center', paddingTop: 2 },
  liveBanner: { marginHorizontal: 14, marginTop: 10, borderRadius: 16, padding: 14, backgroundColor: '#111111', borderWidth: 1, borderColor: '#C49A3C' },
  liveBannerTitle: { color: '#C49A3C', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1.4, fontWeight: '800' },
  liveBannerText: { color: '#FFFFFF', marginTop: 4, fontSize: 13, fontWeight: '700' },
  mainScroll: { flex: 1 },
  mainContent: { padding: 14, paddingBottom: 108 },
  bottomTabs: { position: 'absolute', left: 12, right: 12, bottom: 10, backgroundColor: '#0E0E0E', borderRadius: 24, minHeight: 72, flexDirection: 'row', paddingHorizontal: 6, paddingVertical: 8, shadowColor: '#000', shadowOpacity: 0.24, shadowRadius: 20, elevation: 10 },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  tabIcon: { color: '#9D9D9D', fontSize: 16, fontWeight: '800' },
  tabLabel: { color: '#9D9D9D', fontSize: 9, marginTop: 4, fontWeight: '700' },
  tabActive: { color: '#C49A3C' },
  tabDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#C49A3C', position: 'absolute', top: 8, right: 14 },
  heroCard: { backgroundColor: '#0E0E0E', borderRadius: 28, padding: 22, overflow: 'hidden', borderWidth: 1, borderColor: '#C49A3C' },
  heroKicker: { color: '#C49A3C', fontSize: 10, letterSpacing: 1.8, fontWeight: '900', textTransform: 'uppercase' },
  heroTitle: { color: '#FFFFFF', fontSize: 32, fontWeight: '900', letterSpacing: -1, marginTop: 8 },
  heroText: { color: '#D4D4D4', lineHeight: 21, marginTop: 8, fontSize: 13 },
  heroActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  heroAction: { backgroundColor: '#C49A3C', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 15 },
  heroActionText: { color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
  heroActionGhost: { borderColor: '#555', borderWidth: 1, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 15 },
  heroActionGhostText: { color: '#FFFFFF', fontWeight: '900', fontSize: 12 },
  sectionTitle: { marginTop: 22, marginBottom: 10, color: '#111', fontSize: 16, fontWeight: '900' },
  propertyScroller: { marginHorizontal: -14, paddingLeft: 14 },
  propertyScrollerSmall: { marginBottom: 12 },
  propertyChip: { width: 190, padding: 15, borderRadius: 18, backgroundColor: '#FFFFFF', marginRight: 10, borderWidth: 1, borderColor: '#E7E1D6' },
  propertyChipActive: { backgroundColor: '#111111', borderColor: '#C49A3C' },
  propertyChipTitle: { color: '#111', fontSize: 14, fontWeight: '900' },
  propertyChipTitleActive: { color: '#FFFFFF' },
  propertyChipSub: { color: '#777', marginTop: 5, fontSize: 11 },
  propertyChipSubActive: { color: '#C49A3C' },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  metricCard: { width: '48.5%', backgroundColor: '#FFFFFF', borderRadius: 20, padding: 15, borderWidth: 1, borderColor: '#E8E4DA' },
  metricLabel: { fontSize: 9, letterSpacing: 1.2, textTransform: 'uppercase', color: '#777', fontWeight: '800' },
  metricValue: { marginTop: 7, color: '#111', fontSize: 21, fontWeight: '900' },
  metricNote: { marginTop: 4, color: '#898989', fontSize: 11 },
  promoCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: '#E8E4DA' },
  promoTitle: { color: '#111', fontSize: 16, fontWeight: '900', flex: 1, paddingRight: 8 },
  promoBody: { color: '#555', lineHeight: 19, marginTop: 8, fontSize: 13 },
  promoCode: { color: '#A67C28', fontWeight: '900', marginTop: 10, fontSize: 12 },
  screenHeader: { marginBottom: 14 },
  screenHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  screenKicker: { color: '#A67C28', fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase', fontWeight: '900' },
  screenTitle: { color: '#111', fontSize: 30, fontWeight: '900', letterSpacing: -1, marginTop: 4 },
  screenSub: { color: '#666', lineHeight: 20, marginTop: 6, fontSize: 13 },
  roomCard: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#E8E4DA' },
  roomHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  roomNo: { color: '#111', fontSize: 22, fontWeight: '900' },
  roomMeta: { color: '#777', marginTop: 4, fontSize: 12 },
  roomPrice: { color: '#111', fontSize: 20, fontWeight: '900', marginTop: 14 },
  roomDeposit: { color: '#777', marginTop: 3, fontSize: 12 },
  facilityWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 12, marginBottom: 12 },
  facility: { backgroundColor: '#F4F0E7', color: '#5F4B20', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 999, fontSize: 11, fontWeight: '700' },
  roomNote: { color: '#666', fontSize: 12, marginBottom: 12 },
  formCard: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 16, gap: 12, borderWidth: 1, borderColor: '#E8E4DA' },
  fieldWrap: { gap: 6 },
  fieldLabel: { color: '#777', fontSize: 10, letterSpacing: 1.3, textTransform: 'uppercase', fontWeight: '900', marginBottom: 5 },
  input: { minHeight: 48, borderRadius: 15, borderWidth: 1, borderColor: '#E1DDD5', backgroundColor: '#FBFAF7', paddingHorizontal: 14, color: '#111', fontSize: 14 },
  textarea: { minHeight: 96, paddingTop: 12, textAlignVertical: 'top' },
  button: { minHeight: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  buttonPrimary: { backgroundColor: '#111111' },
  buttonGhost: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D8D2C7' },
  buttonDisabled: { opacity: 0.55 },
  buttonText: { color: '#FFFFFF', fontWeight: '900', fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase' },
  buttonGhostText: { color: '#111111' },
  smallSelect: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1DDD5', marginRight: 8 },
  smallSelectActive: { backgroundColor: '#111111', borderColor: '#C49A3C' },
  smallSelectText: { color: '#555', fontWeight: '800', fontSize: 12 },
  smallSelectTextActive: { color: '#FFFFFF' },
  activityCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 15, marginBottom: 10, borderWidth: 1, borderColor: '#E8E4DA', gap: 6 },
  activityTitle: { color: '#111', fontSize: 15, fontWeight: '900', flex: 1, paddingRight: 8 },
  activitySub: { color: '#777', fontSize: 12, lineHeight: 18 },
  invoiceAmount: { color: '#111', fontSize: 22, fontWeight: '900', marginTop: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  emptyBox: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: '#E8E4DA' },
  emptyIcon: { fontSize: 34, color: '#D5CEC1', fontWeight: '900' },
  emptyText: { color: '#777', marginTop: 8, textAlign: 'center' },
  pill: { overflow: 'hidden', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5, fontSize: 9, textTransform: 'uppercase', fontWeight: '900' },
  pill_dark: { backgroundColor: '#111111', color: '#FFFFFF' },
  pill_neutral: { backgroundColor: '#EFEFEF', color: '#555555' },
  pill_warn: { backgroundColor: '#FFF4D9', color: '#8A5F00' },
  pill_danger: { backgroundColor: '#FFE8E8', color: '#A51515' },
  pill_success: { backgroundColor: '#E9F7EF', color: '#146A39' },
  notifCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 15, marginBottom: 10, borderWidth: 1, borderColor: '#E8E4DA' },
  notifCardUnread: { borderColor: '#C49A3C', backgroundColor: '#FFFDF7' },
  notifTitle: { color: '#111', fontSize: 15, fontWeight: '900', flex: 1, paddingRight: 8 },
  notifBody: { color: '#555', lineHeight: 19, marginTop: 8 },
  notifTime: { color: '#999', marginTop: 8, fontSize: 11 },
  changeBox: { backgroundColor: '#F4F0E7', padding: 12, borderRadius: 14, marginTop: 10 },
  changeTitle: { fontSize: 10, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: '900', color: '#A67C28' },
  changeText: { color: '#333', fontSize: 11, marginTop: 6, fontFamily: 'monospace' },
  accountMeta: { borderRadius: 16, backgroundColor: '#F4F0E7', padding: 14, gap: 4 },
  accountMetaText: { color: '#555', fontSize: 12, fontWeight: '700' },
  modalRoot: { flex: 1, backgroundColor: '#F7F7F4' },
  modalTop: { padding: 18, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E8E4DA' },
  modalTitle: { color: '#111', fontSize: 22, fontWeight: '900' },
  modalClose: { fontSize: 34, color: '#111', lineHeight: 36 },
  modalContent: { padding: 16, gap: 12, paddingBottom: 38 },
  segmentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  segment: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 999, borderWidth: 1, borderColor: '#D8D2C7', backgroundColor: '#FFFFFF' },
  segmentActive: { backgroundColor: '#111111', borderColor: '#C49A3C' },
  segmentText: { color: '#666', fontSize: 12, fontWeight: '800' },
  segmentTextActive: { color: '#FFFFFF' },
  auditBox: { backgroundColor: '#111111', borderRadius: 18, padding: 16 },
  auditBoxTitle: { color: '#FFFFFF', fontWeight: '900', fontSize: 16 },
  auditBoxText: { color: '#C49A3C', marginTop: 5, fontWeight: '800' },
});
