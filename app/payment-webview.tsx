import { useState, useRef } from 'react';
import {
  View, StyleSheet, ActivityIndicator,
  Alert, TouchableOpacity, Text,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { WebView } from 'react-native-webview';

export default function PaymentWebView() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const sessionId = params.sessionId as string;
  const orderId = params.orderId as string;
  const amount = params.amount as string;
  const token = params.token as string;
  const [loading, setLoading] = useState(true);
  const webviewRef = useRef<any>(null);

  const formattedAmount = parseFloat(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2
  });

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>EduParent Secure Payment</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, sans-serif; background: #ffffff; }
    .amount-bar {
      background: #004AC6;
      padding: 16px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .amount-label { color: #DCE9FF; font-size: 13px; }
    .amount-value { color: #ffffff; font-size: 20px; font-weight: 800; }
    #payment-container {
      min-height: 80vh;
      background: #fff;
      padding: 0;
    }
    .loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 60vh;
      color: #737686;
      font-size: 14px;
      gap: 12px;
      background: #F0F4FF;
    }
    .spinner {
      width: 44px;
      height: 44px;
      border: 4px solid #DCE9FF;
      border-top: 4px solid #004AC6;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .loading-text { color: #0B1C30; font-weight: 600; font-size: 15px; }
    .loading-sub { color: #737686; font-size: 12px; }
  </style>
</head>
<body>

  <div class="amount-bar">
    <span class="amount-label">Amount to Pay</span>
    <span class="amount-value">₹${formattedAmount}</span>
  </div>

  <div id="payment-container">
    <div class="loading">
      <div class="spinner"></div>
      <p class="loading-text">Loading Payment Options...</p>
      <p class="loading-sub">Please wait, do not close this screen</p>
    </div>
  </div>

  <script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script>
  <script>
    window.onload = function() {
      try {
        const cashfree = Cashfree({
          mode: "sandbox",
        });

        cashfree.checkout({
          paymentSessionId: "${sessionId}",
          redirectTarget: "_self",
        }).then(function(result) {
          if (result.error) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'PAYMENT_ERROR',
              message: result.error.message
            }));
          }
          if (result.redirect) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'PAYMENT_REDIRECT'
            }));
          }
          if (result.paymentDetails) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'PAYMENT_SUCCESS',
              data: result.paymentDetails
            }));
          }
        }).catch(function(err) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            type: 'PAYMENT_ERROR',
            message: err.message || 'Unknown error'
          }));
        });

      } catch(e) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'PAYMENT_ERROR',
          message: e.message
        }));
      }
    };
  </script>

</body>
</html>
  `;

  const handleMessage = async (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      console.log('WebView message:', JSON.stringify(data));

      if (data.type === 'PAYMENT_SUCCESS') {
        await verifyPayment();
      } else if (data.type === 'PAYMENT_REDIRECT') {
  // Don't verify immediately — let user complete payment
  console.log('Payment redirecting...');
      } else if (data.type === 'PAYMENT_FAILED') {
        Alert.alert(
          '❌ Payment Failed',
          data.data?.transaction?.txMsg || 'Payment was not successful.',
          [{ text: 'Try Again', onPress: () => router.back() }]
        );
      } else if (data.type === 'PAYMENT_ERROR') {
        Alert.alert(
          '⚠️ Payment Error',
          data.message || 'Something went wrong.',
          [{ text: 'OK', onPress: () => router.back() }]
        );
      }
    } catch (e) {
      console.log('Message parse error:', e);
    }
  };

  const handleNavigationChange = async (navState: any) => {
    const url = navState.url || '';
    console.log('Nav URL:', url);
    if (
      url.includes('edustruc.com/payment/return') ||
      url.includes('order_id=' + orderId)
    ) {
      await verifyPayment();
    }
  };

  const verifyPayment = async () => {
    try {
      const res = await fetch('http://192.168.1.6:8000/api/payments/verify/', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ order_id: orderId }),
      });
      const data = await res.json();
      console.log('Verify response:', JSON.stringify(data));

      if (data.status === 'success') {
        router.replace({
          pathname: '/payment-success',
          params: { orderId, amount },
        } as any);
      } else if (data.status === 'failed') {
        Alert.alert(
          '❌ Payment Failed',
          'Your payment was not successful. Please try again.',
          [{ text: 'OK', onPress: () => router.back() }]
        );
      } else {
        Alert.alert(
          '⏳ Payment Pending',
          'Your payment is being processed. Please check statement for updates.',
          [{ text: 'OK', onPress: () => router.replace('/payment' as any) }]
        );
      }
    } catch (e) {
      console.log('Verify error:', e);
      Alert.alert('Error', 'Could not verify payment.');
      router.replace('/payment' as any);
    }
  };

  return (
    <View style={styles.container}>

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => Alert.alert(
            'Cancel Payment?',
            'Are you sure you want to cancel this payment?',
            [
              { text: 'Continue Paying', style: 'cancel' },
              {
                text: 'Cancel',
                style: 'destructive',
                onPress: () => router.back()
              },
            ]
          )}
          style={styles.backBtn}
        >
          <Text style={styles.backIcon}>✕</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Secure Payment</Text>
          <Text style={styles.headerSub}>Powered by Cashfree</Text>
        </View>
        <Text style={styles.lockIcon}>🔒</Text>
      </View>

      {/* LOADING OVERLAY */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#004AC6" />
          <Text style={styles.loadingText}>Initializing payment...</Text>
          <Text style={styles.loadingSubText}>
            Please wait, do not close this screen
          </Text>
        </View>
      )}

      <WebView
        ref={webviewRef}
        source={{ html: htmlContent }}
        style={styles.webview}
        onLoadEnd={() => setLoading(false)}
        onMessage={handleMessage}
        onNavigationStateChange={handleNavigationChange}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        originWhitelist={['*']}
        mixedContentMode="always"
        allowsInlineMediaPlayback={true}
        thirdPartyCookiesEnabled={true}
        userAgent="Mozilla/5.0 (Linux; Android 12; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Mobile Safari/537.36"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },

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
  backBtn: {
    width: 36, height: 36,
    justifyContent: 'center', alignItems: 'center',
  },
  backIcon: { color: '#BA1A1A', fontSize: 20, fontWeight: '700' },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#004AC6' },
  headerSub: { fontSize: 11, color: '#737686', marginTop: 2 },
  lockIcon: { fontSize: 20 },

  webview: { flex: 1 },

  loadingOverlay: {
    position: 'absolute',
    top: 86, left: 0, right: 0, bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F0F4FF',
    zIndex: 10,
    gap: 12,
  },
  loadingText: { color: '#0B1C30', fontSize: 15, fontWeight: '600' },
  loadingSubText: { color: '#737686', fontSize: 13 },
});