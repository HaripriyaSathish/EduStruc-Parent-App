import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, ActivityIndicator, Alert, Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomNav from './BottomNav';

const BASE = 'http://192.168.1.6:8000';

async function apiFetch(path: string, token: string) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

const statusColor: Record<string, string> = {
  paid: '#009668',
  pending: '#FF9800',
  overdue: '#BA1A1A',
};

const statusBg: Record<string, string> = {
  paid: '#E5FFE5',
  pending: '#FFF4E5',
  overdue: '#FFE5E5',
};

const feeIcon: Record<string, string> = {
  paid: '🎓',
  pending: '📘',
  overdue: '⚠️',
};

export default function Payment() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [fees, setFees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [parent, setParent] = useState<any>(null);
  const [child, setChild] = useState<any>(null);
  const [cards, setCards] = useState<any[]>([]);

  const loadData = async (tkn: string) => {
    try {
      const [feeData, profileData, childrenData, cardsData] = await Promise.all([
        apiFetch('/api/payments/fees/', tkn),
        apiFetch('/api/auth/profile/', tkn),
        apiFetch('/api/students/my-children/', tkn),
        apiFetch('/api/payments/cards/', tkn),
      ]);
      setFees(feeData);
      setParent(profileData);
      setChild(childrenData[0] || null);
      setCards(cardsData);
    } catch (e) {
      console.error('Payment error:', e);
    }
    setLoading(false);
  };

  useEffect(() => {
    AsyncStorage.getItem('access_token').then(async tkn => {
      if (!tkn) { router.replace('/login'); return; }
      setToken(tkn);
      await loadData(tkn);
    });
  }, []);

  // Reload cards whenever screen regains focus (e.g. coming back from Add Card)
  useEffect(() => {
    const interval = setInterval(() => {
      if (token) {
        apiFetch('/api/payments/cards/', token).then(setCards).catch(() => {});
      }
    }, 0);
    return () => clearInterval(interval);
  }, [token]);

  // Calculate totals
  const totalOutstanding = fees
    .filter(f => f.status !== 'paid')
    .reduce((sum, f) => sum + parseFloat(f.amount), 0);

  const overdueCount = fees.filter(f => f.status === 'overdue').length;

  // Next auto-pay date
  const nextAutoPay = fees
    .filter(f => f.status === 'pending' && f.due_date)
    .sort((a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime())[0];

  const handlePayNow = () => {
    const unpaidFees = fees.filter(f => f.status !== 'paid');
    if (unpaidFees.length === 0) {
      Alert.alert('All Paid ✅', 'You have no outstanding fees!');
      return;
    }
    router.push({
      pathname: '/checkout',
      params: {
        feeIds: JSON.stringify(unpaidFees.map(f => f.id)),
        amount: totalOutstanding.toFixed(2),
        fees: JSON.stringify(unpaidFees),
        token,
      }
    } as any);
  };

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#004AC6" />
        <Text style={styles.loadingText}>Loading payments...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.avatarSmall}>
            {child?.avatar_url ? (
              <Image source={{ uri: child.avatar_url }} style={styles.avatarSmallImage} />
            ) : (
              <Text style={styles.avatarText}>
                {child?.full_name?.charAt(0) || 'S'}
              </Text>
            )}
          </View>
          <Text style={styles.headerTitle}>EduParent</Text>
        </View>
        <TouchableOpacity onPress={() => router.push('/inbox')}>
          <Text style={styles.bellIcon}>🔔</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* BALANCE CARD */}
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Total Outstanding Balance</Text>
          <Text style={styles.balanceAmount}>
            {totalOutstanding.toLocaleString('en-IN', {
              minimumFractionDigits: 2, maximumFractionDigits: 2
            })}
          </Text>
          <View style={styles.balanceBtns}>
            <TouchableOpacity style={styles.payNowBtn} onPress={handlePayNow}>
              <Text style={styles.payNowIcon}>💳</Text>
              <Text style={styles.payNowText}>Pay Now</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.statementBtn}
              onPress={() => router.push('/payment-history' as any)}
            >
              <Text style={styles.statementIcon}>🕐</Text>
              <Text style={styles.statementText}>Statement</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* INFO CARDS */}
        <View style={styles.infoRow}>
          <View style={styles.infoCard}>
            <Text style={styles.infoIcon}>📅</Text>
            <Text style={styles.infoLabel}>Next Auto-pay</Text>
            <Text style={styles.infoValue}>
              {nextAutoPay
                ? new Date(nextAutoPay.due_date).toLocaleDateString('en-US', {
                    month: 'short', day: 'numeric'
                  })
                : 'None'}
            </Text>
          </View>
          <View style={[styles.infoCard, overdueCount > 0 && styles.infoCardDanger]}>
            <Text style={styles.infoIcon}>⚠️</Text>
            <Text style={[styles.infoLabel, overdueCount > 0 && { color: '#BA1A1A' }]}>
              Overdue Items
            </Text>
            <Text style={[styles.infoValue, overdueCount > 0 && { color: '#BA1A1A' }]}>
              {overdueCount}
            </Text>
          </View>
        </View>

        {/* FEE BREAKDOWN */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Fee Breakdown</Text>
            <TouchableOpacity style={styles.filterBtn}>
              <Text style={styles.filterText}>Filter ▼</Text>
            </TouchableOpacity>
          </View>

          {fees.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No fee items found</Text>
            </View>
          ) : (
            fees.map((fee: any, i: number) => (
              <TouchableOpacity
                key={i}
                style={styles.feeRow}
                onPress={() => {
                  if (fee.status !== 'paid') {
                    router.push({
                      pathname: '/checkout',
                      params: {
                        feeIds: JSON.stringify([fee.id]),
                        amount: fee.amount,
                        fees: JSON.stringify([fee]),
                        token,
                      }
                    } as any);
                  }
                }}
              >
                <View style={[styles.feeIcon, { backgroundColor: statusBg[fee.status] }]}>
                  <Text style={styles.feeIconText}>{feeIcon[fee.status]}</Text>
                </View>
                <View style={styles.feeInfo}>
                  <Text style={styles.feeTitle}>{fee.title}</Text>
                  <Text style={styles.feeDesc}>{fee.description}</Text>
                  {fee.due_date && (
                    <Text style={styles.feeDue}>
                      {fee.status === 'paid' ? 'Paid' : 'Due'}{' '}
                      {new Date(fee.due_date).toLocaleDateString('en-US', {
                        month: 'short', day: 'numeric', year: 'numeric'
                      })}
                    </Text>
                  )}
                </View>
                <View style={styles.feeRight}>
                  <Text style={[styles.feeAmount, { color: statusColor[fee.status] }]}>
                    {parseFloat(fee.amount).toLocaleString('en-IN', {
                      minimumFractionDigits: 2
                    })}
                  </Text>
                  <View style={[styles.statusBadge, { backgroundColor: statusBg[fee.status] }]}>
                    <Text style={[styles.statusText, { color: statusColor[fee.status] }]}>
                      {fee.status.toUpperCase()}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* PAYMENT METHODS */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Methods</Text>

          {cards.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No payment methods saved</Text>
            </View>
          ) : (
            cards.map((card: any, i: number) => (
              <View key={i} style={styles.methodCard}>
                <View style={styles.methodRow}>
                  <View style={styles.visaTag}>
                    <Text style={styles.visaText}>{card.card_type}</Text>
                  </View>
                  <View style={styles.methodInfo}>
                    <Text style={styles.methodName}>•••• {card.last_four}</Text>
                    <Text style={styles.methodSub}>
                      Expires {card.expiry_month}/{card.expiry_year}
                    </Text>
                  </View>
                  {card.is_default && (
                    <View style={styles.primaryBadge}>
                      <Text style={styles.primaryText}>Default</Text>
                    </View>
                  )}
                </View>
              </View>
            ))
          )}

          <TouchableOpacity
            style={styles.addMethodBtn}
            onPress={() => router.push({
              pathname: '/add-card',
              params: { token }
            } as any)}
          >
            <Text style={styles.addMethodIcon}>➕</Text>
            <Text style={styles.addMethodText}>Add Payment Method</Text>
          </TouchableOpacity>
        </View>

        {/* ENCRYPTED NOTICE */}
        <View style={styles.section}>
          <View style={styles.encryptedCard}>
            <Text style={styles.encryptedIcon}>🔒</Text>
            <View style={styles.encryptedInfo}>
              <Text style={styles.encryptedTitle}>Encrypted Payments</Text>
              <Text style={styles.encryptedSub}>
                Your payment information is stored securely with 256-bit encryption.
                EduParent never stores your full card numbers.
              </Text>
            </View>
          </View>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4FF' },
  loadingScreen: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, backgroundColor: '#F0F4FF' },
  loadingText: { color: '#45464D', fontSize: 14 },

  header: {
    backgroundColor: '#004AC6', flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
    paddingTop: 50, paddingBottom: 14, paddingHorizontal: 20,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarSmall: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#DCE9FF',
    justifyContent: 'center', alignItems: 'center',
    overflow: 'hidden',
  },
  avatarSmallImage: { width: 36, height: 36, borderRadius: 18 },
  avatarText: { color: '#004AC6', fontWeight: '700', fontSize: 16 },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  bellIcon: { fontSize: 20 },

  scroll: { flex: 1 },

  // Balance Card
  balanceCard: {
    backgroundColor: '#004AC6', margin: 16,
    borderRadius: 20, padding: 24,
  },
  balanceLabel: { fontSize: 13, color: '#DCE9FF', marginBottom: 8 },
  balanceAmount: { fontSize: 36, fontWeight: '800', color: '#fff', marginBottom: 20 },
  balanceBtns: { flexDirection: 'row', gap: 12 },
  payNowBtn: {
    flex: 1, backgroundColor: '#fff', borderRadius: 12,
    paddingVertical: 12, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  payNowIcon: { fontSize: 16 },
  payNowText: { color: '#004AC6', fontWeight: '700', fontSize: 14 },
  statementBtn: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12, paddingVertical: 12,
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 8,
  },
  statementIcon: { fontSize: 16 },
  statementText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  // Info Row
  infoRow: { flexDirection: 'row', marginHorizontal: 16, gap: 12, marginBottom: 16 },
  infoCard: {
    flex: 1, backgroundColor: '#fff', borderRadius: 16,
    padding: 16, alignItems: 'flex-start', elevation: 1,
  },
  infoCardDanger: { backgroundColor: '#FFE5E5' },
  infoIcon: { fontSize: 24, marginBottom: 8 },
  infoLabel: { fontSize: 11, color: '#737686', marginBottom: 4 },
  infoValue: { fontSize: 20, fontWeight: '800', color: '#0B1C30' },

  // Section
  section: { marginHorizontal: 16, marginBottom: 16 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0B1C30', marginBottom: 10 },
  filterBtn: { backgroundColor: '#EFF4FF', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4 },
  filterText: { fontSize: 12, color: '#004AC6', fontWeight: '600' },

  // Fee Row
  feeRow: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    flexDirection: 'row', alignItems: 'center',
    gap: 12, marginBottom: 8, elevation: 1,
  },
  feeIcon: { width: 44, height: 44, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  feeIconText: { fontSize: 22 },
  feeInfo: { flex: 1 },
  feeTitle: { fontSize: 14, fontWeight: '600', color: '#0B1C30' },
  feeDesc: { fontSize: 11, color: '#737686', marginTop: 2 },
  feeDue: { fontSize: 11, color: '#737686', marginTop: 2 },
  feeRight: { alignItems: 'flex-end', gap: 4 },
  feeAmount: { fontSize: 16, fontWeight: '800' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  statusText: { fontSize: 10, fontWeight: '700' },

  // Payment Methods
  methodCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 10, elevation: 1 },
  methodRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  visaTag: { backgroundColor: '#0B1C30', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  visaText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  methodInfo: { flex: 1 },
  methodName: { fontSize: 14, fontWeight: '600', color: '#0B1C30' },
  methodSub: { fontSize: 11, color: '#737686', marginTop: 2 },
  primaryBadge: { backgroundColor: '#E5FFE5', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  primaryText: { fontSize: 11, color: '#009668', fontWeight: '700' },
  addMethodBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, backgroundColor: '#fff', borderRadius: 12,
    padding: 14, borderWidth: 1, borderColor: '#DCE9FF',
    borderStyle: 'dashed',
  },
  addMethodIcon: { fontSize: 16 },
  addMethodText: { fontSize: 14, color: '#004AC6', fontWeight: '600' },

  // Encrypted
  encryptedCard: {
    backgroundColor: '#F0F4FF', borderRadius: 12, padding: 16,
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    borderWidth: 1, borderColor: '#DCE9FF',
  },
  encryptedIcon: { fontSize: 24 },
  encryptedInfo: { flex: 1 },
  encryptedTitle: { fontSize: 14, fontWeight: '700', color: '#004AC6', marginBottom: 4 },
  encryptedSub: { fontSize: 12, color: '#737686', lineHeight: 18 },

  emptyCard: { backgroundColor: '#fff', borderRadius: 12, padding: 20, alignItems: 'center' },
  emptyText: { fontSize: 13, color: '#737686' },
});