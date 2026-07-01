import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter email and password');
      return;
    }

    setLoading(true);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch('http://192.168.1.6:8000/api/auth/login/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const data = await response.json();

      if (response.ok) {
        // Check role — only parent allowed
        if (data.user?.role !== 'parent') {
          Alert.alert('Access Denied', 'Only parents can log in to EduParent app.');
          setLoading(false);
          return;
        }
        // Save tokens — response has data.tokens.access
        await AsyncStorage.setItem('access_token', data.tokens.access);
        await AsyncStorage.setItem('refresh_token', data.tokens.refresh);
        await AsyncStorage.setItem('user', JSON.stringify(data.user));
        router.replace('/dashboard');
      } else {
        Alert.alert('Login Failed', data.error || data.detail || 'Invalid credentials');
      }
    } catch (error: any) {
      clearTimeout(timeout);
      if (error.name === 'AbortError') {
        Alert.alert('Timeout', 'Server took too long. Check if Django is running.');
      } else {
        Alert.alert('Error', `Cannot connect: ${error.message}`);
      }
    }

    setLoading(false);
  };

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.pageContent}
      keyboardShouldPersistTaps="handled"
    >
      {/* TOP BLUE HEADER */}
      <View style={styles.header}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoIcon}>🎓</Text>
        </View>
        <Text style={styles.appName}>EduParent</Text>
        <Text style={styles.appSubtitle}>
          Your quiet assistant in your child's{'\n'}educational journey.
        </Text>
      </View>

      {/* WHITE CARD */}
      <View style={styles.card}>
        <Text style={styles.welcomeTitle}>Welcome Back</Text>
        <Text style={styles.welcomeSub}>
          Log in to manage your child's progress.
        </Text>

        {/* Email Field */}
        <Text style={styles.label}>Parent Email</Text>
        <View style={styles.inputRow}>
          <Text style={styles.inputIcon}>@</Text>
          <TextInput
            style={styles.input}
            placeholder="email@example.com"
            placeholderTextColor="#C3C6D7"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        {/* Password Field */}
        <View style={styles.passwordHeader}>
          <Text style={styles.label}>Password</Text>
          <TouchableOpacity>
            <Text style={styles.forgotText}>Forgot Password?</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.inputRow}>
          <Text style={styles.inputIcon}>🔒</Text>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor="#C3C6D7"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
          />
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
            <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁️'}</Text>
          </TouchableOpacity>
        </View>

        {/* Log In Button */}
        <TouchableOpacity
          style={styles.loginBtn}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.loginBtnText}>Log In</Text>
          )}
        </TouchableOpacity>

        {/* Register Link */}
        <View style={styles.registerRow}>
          <Text style={styles.registerText}>Don't have an account? </Text>
          <TouchableOpacity onPress={() => router.push('/register')}>
            <Text style={styles.registerLink}>Register</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#F0F4FF',
  },
  pageContent: {
    flexGrow: 1,
  },

  // Header
  header: {
    backgroundColor: '#0051D5',
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 40,
    paddingHorizontal: 24,
    gap: 10,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  logoIcon: {
    fontSize: 36,
  },
  appName: {
    fontSize: 26,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 1,
  },
  appSubtitle: {
    fontSize: 13,
    color: '#DCE9FF',
    textAlign: 'center',
    lineHeight: 20,
  },

  // Card
  card: {
    flex: 1,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -16,
    padding: 28,
    paddingTop: 32,
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0B1C30',
    marginBottom: 4,
  },
  welcomeSub: {
    fontSize: 13,
    color: '#737686',
    marginBottom: 24,
  },

  // Labels
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0B1C30',
    marginBottom: 6,
  },

  // Input
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C3C6D7',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
    backgroundColor: '#F8F9FF',
    gap: 8,
  },
  inputIcon: {
    fontSize: 16,
    color: '#737686',
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#0B1C30',
  },
  eyeIcon: {
    fontSize: 16,
  },

  // Password row header
  passwordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  forgotText: {
    fontSize: 12,
    color: '#004AC6',
    fontWeight: '500',
    marginBottom: 6,
  },

  // Button
  loginBtn: {
    backgroundColor: '#004AC6',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  loginBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },

  // Register
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  registerText: {
    fontSize: 13,
    color: '#737686',
  },
  registerLink: {
    fontSize: 13,
    color: '#004AC6',
    fontWeight: '600',
  },
});