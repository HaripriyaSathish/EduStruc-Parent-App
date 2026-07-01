import { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE = 'http://192.168.1.6:8000';

export default function Checkout() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const fees = params.fees ? JSON.parse(params.fees as string) : [];
  const amount = parseFloat(params.amount as string);
  const token = params.token as string;
  const feeIds = params.feeIds ? JSON.parse(params.feeIds as string) : [];
  const [loading, setLoading] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState('upi');

  const paymentMethods = [
    { id: 'upi', label: '📱 UPI' },
    { id: 'card', label: '💳 Card' },
    { id: 'netbanking', label: '🏦 Net Banking' },
    { id: 'wallet', label: '👛 Wallet' },
  ];

  const handlePay = async () => {
  setLoading(true);
  try {
    const freshToken = await AsyncStorage.getItem('access_token');
    const useToken = freshToken || token;

    console.log('Calling create-order API...');

    const res = await fetch(`${BASE}/api/payments/create-order/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${useToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amount,
        fee_item_ids: feeIds,
      }),
    });

    const data = await res.json();
    console.log('Order response:', JSON.stringify(data));

    if (res.ok && data.payment_session_id) {
      console.log('Session ID:', data.payment_session_id);
      setLoading(false); // Stop loading BEFORE navigation
      router.push({
        pathname: '/payment-webview',
        params: {
          sessionId: data.payment_session_id,
          orderId: data.order_id,
          amount: amount.toString(),
          token: useToken,
        }
      } as any);
    } else {
      console.log('Order failed:', JSON.stringify(data));
      Alert.alert('Error', JSON.stringify(data.error) || 'Could not create order');
      setLoading(false);
    }
  } catch (e: any) {
    console.error('Checkout error:', e);
    Alert.alert('Error', `Failed: ${e.message}`);
    setLoading(false);
  }
};

  return (
    <View style={styles.container}>

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Secure Checkout</Text>
        <Text style={styles.lockIcon}>🔒</Text>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* ORDER SUMMARY */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Order Summary</Text>
          <View style={styles.summaryCard}>
            {fees.map((fee: any, i: number) => (
              <View key={i} style={[
                styles.summaryRow,
                i > 0 && styles.summaryRowBorder
              ]}>
                <View style={styles.summaryLeft}>
                  <Text style={styles.summaryTitle}>{fee.title}</Text>
                  {fee.description && (
                    <Text style={styles.summaryDesc}>{fee.description}</Text>
                  )}
                </View>
                <Text style={styles.summaryAmount}>
                  {parseFloat(fee.amount).toLocaleString('en-IN', {
                    minimumFractionDigits: 2
                  })}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* TOTAL */}
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>Total Amount</Text>
          <View style={styles.totalRight}>
            <Text style={styles.totalAmount}>
              ₹{amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </Text>
            <Text style={styles.totalSub}>Inclusive of all processing fees</Text>
          </View>
        </View>

        {/* SSL */}
        <View style={styles.section}>
          <View style={styles.sslCard}>
            <Text style={styles.sslIcon}>✅</Text>
            <View style={styles.sslInfo}>
              <Text style={styles.sslTitle}>256-bit SSL Encrypted</Text>
              <Text style={styles.sslSub}>
                Your transaction is processed securely via
                enterprise-grade encryption protocols.
              </Text>
            </View>
          </View>
        </View>

        {/* PAYMENT METHOD SELECTION */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Method</Text>
          <Text style={styles.methodNote}>
            Select your preferred payment method
          </Text>
          <View style={styles.methodOptions}>
            {paymentMethods.map((m) => (
              <TouchableOpacity
                key={m.id}
                style={[
                  styles.methodChip,
                  selectedMethod === m.id && styles.methodChipActive,
                ]}
                onPress={() => setSelectedMethod(m.id)}
              >
                <Text style={[
                  styles.methodChipText,
                  selectedMethod === m.id && styles.methodChipTextActive,
                ]}>
                  {m.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Selected method info */}
          <View style={styles.selectedMethodInfo}>
            {selectedMethod === 'upi' && (
              <View style={styles.methodDetailCard}>
                <Text style={styles.methodDetailIcon}>📱</Text>
                <View>
                  <Text style={styles.methodDetailTitle}>UPI Payment</Text>
                  <Text style={styles.methodDetailSub}>
                    Pay using GPay, PhonePe, Paytm or any UPI app
                  </Text>
                </View>
              </View>
            )}
            {selectedMethod === 'card' && (
              <View style={styles.methodDetailCard}>
                <Text style={styles.methodDetailIcon}>💳</Text>
                <View>
                  <Text style={styles.methodDetailTitle}>Credit / Debit Card</Text>
                  <Text style={styles.methodDetailSub}>
                    Visa, Mastercard, Rupay and more
                  </Text>
                </View>
              </View>
            )}
            {selectedMethod === 'netbanking' && (
              <View style={styles.methodDetailCard}>
                <Text style={styles.methodDetailIcon}>🏦</Text>
                <View>
                  <Text style={styles.methodDetailTitle}>Net Banking</Text>
                  <Text style={styles.methodDetailSub}>
                    All major banks supported
                  </Text>
                </View>
              </View>
            )}
            {selectedMethod === 'wallet' && (
              <View style={styles.methodDetailCard}>
                <Text style={styles.methodDetailIcon}>👛</Text>
                <View>
                  <Text style={styles.methodDetailTitle}>Wallets</Text>
                  <Text style={styles.methodDetailSub}>
                    Paytm, Amazon Pay, Mobikwik and more
                  </Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* NOTE */}
        <View style={styles.section}>
          <View style={styles.noteCard}>
            <Text style={styles.noteIcon}>ℹ️</Text>
            <View style={styles.noteInfo}>
              <Text style={styles.noteTitle}>NOTE</Text>
              <Text style={styles.noteSub}>
                Payments are non-refundable once processed. A confirmation
                receipt will be sent to your registered email immediately
                after successful transaction.
              </Text>
            </View>
          </View>
        </View>

        {/* PAY BUTTON */}
        <View style={styles.paySection}>
          <TouchableOpacity
            style={styles.payBtn}
            onPress={handlePay}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.payBtnText}>
                Pay ₹{amount.toLocaleString('en-IN', {
                  minimumFractionDigits: 2
                })} →
              </Text>
            )}
          </TouchableOpacity>
          <Text style={styles.payNote}>
            By clicking pay, you agree to the School District's Terms of Service.
          </Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4FF' },

  // Header
  header: {
    backgroundColor: '#fff',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EFF4FF',
    elevation: 2,
  },
  backBtn: { width: 36, height: 36, justifyContent: 'center' },
  backIcon: { color: '#004AC6', fontSize: 22, fontWeight: '700' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#004AC6' },
  lockIcon: { fontSize: 20 },

  scroll: { flex: 1 },

  section: { marginHorizontal: 16, marginBottom: 16, marginTop: 16 },
  sectionTitle: {
    fontSize: 16, fontWeight: '700',
    color: '#0B1C30', marginBottom: 12,
  },

  // Summary Card
  summaryCard: {
    backgroundColor: '#fff', borderRadius: 16,
    padding: 16, elevation: 1,
  },
  summaryRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 12, alignItems: 'flex-start',
  },
  summaryRowBorder: { borderTopWidth: 1, borderTopColor: '#F0F4FF' },
  summaryLeft: { flex: 1, paddingRight: 12 },
  summaryTitle: { fontSize: 14, fontWeight: '600', color: '#0B1C30' },
  summaryDesc: { fontSize: 12, color: '#737686', marginTop: 2 },
  summaryAmount: { fontSize: 16, fontWeight: '700', color: '#0B1C30' },

  // Total Card
  totalCard: {
    backgroundColor: '#fff', marginHorizontal: 16,
    borderRadius: 16, padding: 20,
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', elevation: 1, marginBottom: 0,
  },
  totalLabel: { fontSize: 16, fontWeight: '700', color: '#0B1C30' },
  totalRight: { alignItems: 'flex-end' },
  totalAmount: { fontSize: 28, fontWeight: '800', color: '#004AC6' },
  totalSub: { fontSize: 11, color: '#737686', marginTop: 2 },

  // SSL Card
  sslCard: {
    backgroundColor: '#E5FFE5', borderRadius: 12, padding: 16,
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
  },
  sslIcon: { fontSize: 20 },
  sslInfo: { flex: 1 },
  sslTitle: { fontSize: 14, fontWeight: '700', color: '#009668' },
  sslSub: { fontSize: 12, color: '#737686', marginTop: 4, lineHeight: 18 },

  // Payment Methods
  methodNote: { fontSize: 13, color: '#737686', marginBottom: 12 },
  methodOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  methodChip: {
    backgroundColor: '#EFF4FF', borderRadius: 20,
    paddingHorizontal: 16, paddingVertical: 10,
    borderWidth: 1.5, borderColor: '#DCE9FF',
  },
  methodChipActive: {
    backgroundColor: '#004AC6',
    borderColor: '#004AC6',
  },
  methodChipText: { fontSize: 13, color: '#004AC6', fontWeight: '600' },
  methodChipTextActive: { color: '#fff' },

  // Method Detail Card
  selectedMethodInfo: { marginTop: 4 },
  methodDetailCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    flexDirection: 'row', alignItems: 'center',
    gap: 12, elevation: 1,
    borderWidth: 1.5, borderColor: '#004AC6',
  },
  methodDetailIcon: { fontSize: 28 },
  methodDetailTitle: { fontSize: 14, fontWeight: '700', color: '#0B1C30' },
  methodDetailSub: { fontSize: 12, color: '#737686', marginTop: 2 },

  // Note Card
  noteCard: {
    backgroundColor: '#EFF4FF', borderRadius: 12, padding: 16,
    flexDirection: 'row', gap: 12,
  },
  noteIcon: { fontSize: 20 },
  noteInfo: { flex: 1 },
  noteTitle: { fontSize: 13, fontWeight: '700', color: '#004AC6', marginBottom: 4 },
  noteSub: { fontSize: 12, color: '#737686', lineHeight: 18 },

  // Pay Button
  paySection: { marginHorizontal: 16, marginBottom: 16 },
  payBtn: {
    backgroundColor: '#004AC6', borderRadius: 14,
    paddingVertical: 16, alignItems: 'center', marginBottom: 10,
  },
  payBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  payNote: {
    fontSize: 11, color: '#737686',
    textAlign: 'center', lineHeight: 16,
  },
});