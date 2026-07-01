import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Share, Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE = 'http://192.168.1.6:8000';

export default function PaymentSuccess() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const orderId = params.orderId as string;
  const amount = parseFloat(params.amount as string);
  const [paymentDetails, setPaymentDetails] = useState<any>(null);

  useEffect(() => {
    AsyncStorage.getItem('access_token').then(async tkn => {
      if (!tkn) return;
      try {
        const res = await fetch(`${BASE}/api/payments/history/`, {
          headers: { Authorization: `Bearer ${tkn}` },
        });
        const data = await res.json();
        const payment = data.find((p: any) => p.order_id === orderId);
        setPaymentDetails(payment);
      } catch (e) {}
    });
  }, []);

  const handleDownloadReceipt = async () => {
    const receiptText = `
EduParent Payment Receipt
═══════════════════════════
Transaction ID: ${orderId}
Date: ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
Amount Paid: ₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
Status: PAID ✅
Paid to: EduStruc School
═══════════════════════════
Thank you for your payment!
    `.trim();

    try {
      await Share.share({
        message: receiptText,
        title: 'EduParent Payment Receipt',
      });
    } catch (e) {
      Alert.alert('Error', 'Could not share receipt');
    }
  };

  const transactionId = `#EP-${orderId?.slice(-8)?.toUpperCase()}`;
  const paymentDate = new Date().toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  });

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* SUCCESS ICON */}
        <View style={styles.successSection}>
          <View style={styles.successCircle}>
            <Text style={styles.successIcon}>✓</Text>
          </View>
          <Text style={styles.successTitle}>Payment Successful!</Text>
          <Text style={styles.successSub}>
            Your payment of ₹{amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })} has
            been processed successfully. A receipt has been sent to your registered email.
          </Text>
        </View>

        {/* TRANSACTION DETAILS */}
        <View style={styles.detailsCard}>
          <Text style={styles.detailsTitle}>TRANSACTION DETAILS</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Date</Text>
            <Text style={styles.detailValue}>{paymentDate}</Text>
          </View>

          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Transaction ID</Text>
            <Text style={styles.detailValue}>{transactionId}</Text>
          </View>

          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Amount</Text>
            <Text style={[styles.detailValue, { color: '#009668', fontWeight: '800' }]}>
              ₹{amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </Text>
          </View>

          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Paid to</Text>
            <Text style={styles.detailValue}>EduStruc School</Text>
          </View>

          <View style={styles.detailDivider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Status</Text>
            <View style={styles.paidBadge}>
              <Text style={styles.paidBadgeText}>✅ PAID</Text>
            </View>
          </View>
        </View>

        {/* SECURE BADGE */}
        <View style={styles.secureBadge}>
          <Text style={styles.secureIcon}>🔒</Text>
          <Text style={styles.secureText}>EduParent Secure Payment</Text>
        </View>

        {/* BUTTONS */}
        <TouchableOpacity
          style={styles.dashboardBtn}
          onPress={() => router.replace('/dashboard')}
        >
          <Text style={styles.dashboardBtnText}>Back to Dashboard</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.receiptBtn}
          onPress={handleDownloadReceipt}
        >
          <Text style={styles.receiptBtnIcon}>📄</Text>
          <Text style={styles.receiptBtnText}>Download Receipt</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4FF' },
  scroll: { flex: 1 },
  scrollContent: { padding: 24, alignItems: 'center' },

  successSection: { alignItems: 'center', marginTop: 40, marginBottom: 32 },
  successCircle: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: '#4EDEA3',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 20, elevation: 4,
  },
  successIcon: { fontSize: 48, color: '#fff', fontWeight: '800' },
  successTitle: { fontSize: 26, fontWeight: '800', color: '#0B1C30', marginBottom: 12, textAlign: 'center' },
  successSub: { fontSize: 14, color: '#737686', textAlign: 'center', lineHeight: 22, paddingHorizontal: 16 },

  detailsCard: {
    backgroundColor: '#fff', borderRadius: 20,
    padding: 24, width: '100%', elevation: 2, marginBottom: 16,
  },
  detailsTitle: {
    fontSize: 11, fontWeight: '700', color: '#737686',
    letterSpacing: 1, marginBottom: 16,
  },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 },
  detailLabel: { fontSize: 14, color: '#737686' },
  detailValue: { fontSize: 14, fontWeight: '600', color: '#0B1C30' },
  detailDivider: { height: 1, backgroundColor: '#F0F4FF' },
  paidBadge: { backgroundColor: '#E5FFE5', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4 },
  paidBadgeText: { fontSize: 12, color: '#009668', fontWeight: '700' },

  secureBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#EFF4FF', borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 8, marginBottom: 24,
  },
  secureIcon: { fontSize: 16 },
  secureText: { fontSize: 12, color: '#004AC6', fontWeight: '600' },

  dashboardBtn: {
    backgroundColor: '#004AC6', borderRadius: 14,
    paddingVertical: 16, width: '100%',
    alignItems: 'center', marginBottom: 12,
  },
  dashboardBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },

  receiptBtn: {
    backgroundColor: '#fff', borderRadius: 14,
    paddingVertical: 16, width: '100%',
    alignItems: 'center', flexDirection: 'row',
    justifyContent: 'center', gap: 8,
    borderWidth: 1, borderColor: '#DCE9FF', elevation: 1,
  },
  receiptBtnIcon: { fontSize: 18 },
  receiptBtnText: { color: '#004AC6', fontWeight: '700', fontSize: 16 },
});