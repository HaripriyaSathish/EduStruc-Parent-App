import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE = 'http://192.168.1.6:8000';

export default function PaymentHistory() {
  const router = useRouter();
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem('access_token').then(async tkn => {
      if (!tkn) { router.replace('/login'); return; }
      try {
        const res = await fetch(`${BASE}/api/payments/history/`, {
          headers: { Authorization: `Bearer ${tkn}` },
        });
        const data = await res.json();
        setPayments(data);
      } catch (e) {}
      setLoading(false);
    });
  }, []);

  const statusColor: Record<string, string> = {
    success: '#009668',
    pending: '#FF9800',
    failed: '#BA1A1A',
  };

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#004AC6" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Payment Statement</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {payments.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>📄</Text>
            <Text style={styles.emptyText}>No payment history yet</Text>
          </View>
        ) : (
          <View style={styles.section}>
            {payments.map((p: any, i: number) => (
              <View key={i} style={styles.paymentRow}>
                <View style={[styles.paymentIcon, {
                  backgroundColor: p.status === 'success' ? '#E5FFE5' : '#FFE5E5'
                }]}>
                  <Text style={styles.paymentIconText}>
                    {p.status === 'success' ? '✅' : p.status === 'failed' ? '❌' : '⏳'}
                  </Text>
                </View>
                <View style={styles.paymentInfo}>
                  <Text style={styles.paymentId}>Order #{p.order_id?.slice(-8)?.toUpperCase()}</Text>
                  <Text style={styles.paymentDate}>
                    {new Date(p.created_at).toLocaleDateString('en-US', {
                      month: 'short', day: 'numeric', year: 'numeric'
                    })}
                  </Text>
                </View>
                <View style={styles.paymentRight}>
                  <Text style={styles.paymentAmount}>
                    ₹{parseFloat(p.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </Text>
                  <Text style={[styles.paymentStatus, { color: statusColor[p.status] }]}>
                    {p.status.toUpperCase()}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4FF' },
  loadingScreen: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    backgroundColor: '#004AC6', flexDirection: 'row',
    justifyContent: 'space-between', alignItems: 'center',
    paddingTop: 50, paddingBottom: 16, paddingHorizontal: 20,
  },
  backBtn: { width: 36, height: 36, justifyContent: 'center' },
  backIcon: { color: '#fff', fontSize: 22, fontWeight: '700' },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  scroll: { flex: 1 },
  section: { margin: 16 },
  paymentRow: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    flexDirection: 'row', alignItems: 'center',
    gap: 12, marginBottom: 8, elevation: 1,
  },
  paymentIcon: { width: 44, height: 44, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  paymentIconText: { fontSize: 22 },
  paymentInfo: { flex: 1 },
  paymentId: { fontSize: 14, fontWeight: '600', color: '#0B1C30' },
  paymentDate: { fontSize: 11, color: '#737686', marginTop: 2 },
  paymentRight: { alignItems: 'flex-end' },
  paymentAmount: { fontSize: 15, fontWeight: '800', color: '#0B1C30' },
  paymentStatus: { fontSize: 10, fontWeight: '700', marginTop: 2 },
  emptyCard: { margin: 32, alignItems: 'center', gap: 12 },
  emptyIcon: { fontSize: 48 },
  emptyText: { fontSize: 14, color: '#737686' },
});