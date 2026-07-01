import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';

const BASE = 'http://192.168.1.6:8000';

export default function AddCard() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const token = params.token as string;

  const [cardNumber, setCardNumber] = useState('');
  const [cardHolderName, setCardHolderName] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [saving, setSaving] = useState(false);

  const detectCardType = (num: string) => {
    if (num.startsWith('4')) return 'VISA';
    if (num.startsWith('5')) return 'MASTERCARD';
    if (num.startsWith('3')) return 'AMEX';
    if (num.startsWith('6')) return 'RUPAY';
    return 'CARD';
  };

  const formatCardNumber = (text: string) => {
    const cleaned = text.replace(/\s/g, '').replace(/\D/g, '');
    const formatted = cleaned.match(/.{1,4}/g)?.join(' ') || cleaned;
    return formatted.slice(0, 19);
  };

  const formatExpiry = (text: string) => {
    const cleaned = text.replace(/\D/g, '');
    if (cleaned.length >= 3) {
      return `${cleaned.slice(0, 2)}/${cleaned.slice(2, 4)}`;
    }
    return cleaned;
  };

  const handleSave = async () => {
    const cleanedNumber = cardNumber.replace(/\s/g, '');
    if (cleanedNumber.length < 13) {
      Alert.alert('Error', 'Please enter a valid card number');
      return;
    }
    if (!cardHolderName.trim()) {
      Alert.alert('Error', 'Please enter card holder name');
      return;
    }
    if (expiry.length !== 5) {
      Alert.alert('Error', 'Please enter a valid expiry date (MM/YY)');
      return;
    }
    if (cvv.length < 3) {
      Alert.alert('Error', 'Please enter a valid CVV');
      return;
    }

    const [month, year] = expiry.split('/');

    setSaving(true);
    try {
      const res = await fetch(`${BASE}/api/payments/cards/`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          card_holder_name: cardHolderName,
          last_four: cleanedNumber.slice(-4),
          card_type: detectCardType(cleanedNumber),
          expiry_month: month,
          expiry_year: year,
        }),
      });

      if (res.ok) {
        Alert.alert('✅ Success', 'Card added successfully!', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      } else {
        const data = await res.json();
        Alert.alert('Error', data.error || 'Could not save card');
      }
    } catch (e) {
      Alert.alert('Error', 'Network error');
    }
    setSaving(false);
  };

  return (
    <View style={styles.container}>

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Payment Method</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* CARD PREVIEW */}
        <View style={styles.cardPreview}>
          <Text style={styles.cardPreviewType}>
            {detectCardType(cardNumber.replace(/\s/g, ''))}
          </Text>
          <Text style={styles.cardPreviewNumber}>
            {cardNumber || '•••• •••• •••• ••••'}
          </Text>
          <View style={styles.cardPreviewBottom}>
            <View>
              <Text style={styles.cardPreviewLabel}>CARD HOLDER</Text>
              <Text style={styles.cardPreviewValue}>
                {cardHolderName || 'YOUR NAME'}
              </Text>
            </View>
            <View>
              <Text style={styles.cardPreviewLabel}>EXPIRES</Text>
              <Text style={styles.cardPreviewValue}>
                {expiry || 'MM/YY'}
              </Text>
            </View>
          </View>
        </View>

        {/* FORM */}
        <View style={styles.formCard}>
          <Text style={styles.label}>Card Number</Text>
          <TextInput
            style={styles.input}
            value={cardNumber}
            onChangeText={t => setCardNumber(formatCardNumber(t))}
            placeholder="1234 5678 9012 3456"
            placeholderTextColor="#C3C6D7"
            keyboardType="number-pad"
            maxLength={19}
          />

          <Text style={styles.label}>Card Holder Name</Text>
          <TextInput
            style={styles.input}
            value={cardHolderName}
            onChangeText={setCardHolderName}
            placeholder="Enter name as on card"
            placeholderTextColor="#C3C6D7"
            autoCapitalize="words"
          />

          <View style={styles.row}>
            <View style={styles.halfInput}>
              <Text style={styles.label}>Expiry Date</Text>
              <TextInput
                style={styles.input}
                value={expiry}
                onChangeText={t => setExpiry(formatExpiry(t))}
                placeholder="MM/YY"
                placeholderTextColor="#C3C6D7"
                keyboardType="number-pad"
                maxLength={5}
              />
            </View>
            <View style={styles.halfInput}>
              <Text style={styles.label}>CVV</Text>
              <TextInput
                style={styles.input}
                value={cvv}
                onChangeText={t => setCvv(t.replace(/\D/g, '').slice(0, 4))}
                placeholder="123"
                placeholderTextColor="#C3C6D7"
                keyboardType="number-pad"
                secureTextEntry
                maxLength={4}
              />
            </View>
          </View>
        </View>

        {/* SECURITY NOTE */}
        <View style={styles.secureNote}>
          <Text style={styles.secureIcon}>🔒</Text>
          <Text style={styles.secureText}>
            Your card details are encrypted and stored securely. We never store your CVV.
          </Text>
        </View>

        {/* SAVE BUTTON */}
        <TouchableOpacity
          style={styles.saveBtn}
          onPress={handleSave}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.saveBtnText}>Save Card</Text>
          }
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4FF' },

  header: {
    backgroundColor: '#004AC6',
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingTop: 50,
    paddingBottom: 16, paddingHorizontal: 20,
  },
  backBtn: { width: 36, height: 36, justifyContent: 'center' },
  backIcon: { color: '#fff', fontSize: 22, fontWeight: '700' },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },

  scroll: { flex: 1 },

  // Card Preview
  cardPreview: {
    backgroundColor: '#0B1C30', margin: 16,
    borderRadius: 16, padding: 20, height: 180,
    justifyContent: 'space-between',
  },
  cardPreviewType: {
    color: '#fff', fontWeight: '800', fontSize: 14, letterSpacing: 1,
  },
  cardPreviewNumber: {
    color: '#fff', fontSize: 22, fontWeight: '600', letterSpacing: 2,
  },
  cardPreviewBottom: {
    flexDirection: 'row', justifyContent: 'space-between',
  },
  cardPreviewLabel: { color: '#A0AEC0', fontSize: 9, marginBottom: 2 },
  cardPreviewValue: { color: '#fff', fontSize: 13, fontWeight: '600' },

  // Form
  formCard: {
    backgroundColor: '#fff', marginHorizontal: 16,
    borderRadius: 16, padding: 20, elevation: 1,
  },
  label: {
    fontSize: 12, fontWeight: '600', color: '#737686',
    marginBottom: 6, textTransform: 'uppercase',
  },
  input: {
    borderWidth: 1, borderColor: '#C3C6D7',
    borderRadius: 10, paddingHorizontal: 14,
    paddingVertical: 12, fontSize: 14,
    color: '#0B1C30', backgroundColor: '#F8F9FF',
    marginBottom: 16,
  },
  row: { flexDirection: 'row', gap: 12 },
  halfInput: { flex: 1 },

  // Secure Note
  secureNote: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: 16, marginTop: 16, marginBottom: 16,
    gap: 8,
  },
  secureIcon: { fontSize: 16 },
  secureText: { fontSize: 12, color: '#737686', flex: 1 },

  // Save Button
  saveBtn: {
    backgroundColor: '#004AC6', marginHorizontal: 16,
    borderRadius: 14, paddingVertical: 16,
    alignItems: 'center',
  },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});