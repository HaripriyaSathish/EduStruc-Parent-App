import {
  View, Text, StyleSheet, TouchableOpacity,
  Image, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function LoggedOut() {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      const token = await AsyncStorage.getItem('refresh_token');
      const access = await AsyncStorage.getItem('access_token');

      // Call logout API
      if (token && access) {
        await fetch('http://192.168.1.6:8000/api/auth/logout/', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${access}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ refresh: token }),
        });
      }
    } catch (e) {
      // Even if API fails, clear local storage
    }

    // Clear all stored data
    await AsyncStorage.multiRemove([
      'access_token',
      'refresh_token',
      'user',
      'app_preferences',
    ]);

    router.replace('/login');
  };

  const handleStayLoggedIn = () => {
    router.back();
  };

  return (
    <View style={styles.container}>

      {/* BACKGROUND TOP */}
      <View style={styles.topSection} />

      {/* CARD */}
      <View style={styles.card}>

        {/* IMAGE */}
        <View style={styles.imageContainer}>
          <View style={styles.imagePlaceholder}>
            <Text style={styles.imageEmoji}>📚</Text>
          </View>
        </View>

        {/* TEXT */}
        <Text style={styles.title}>See you soon?</Text>
        <Text style={styles.subtitle}>
          Are you sure you want to log out? We'll be right here whenever
          you need to check on your child's progress.
        </Text>

        {/* STAY LOGGED IN */}
        <TouchableOpacity
          style={styles.stayBtn}
          onPress={handleStayLoggedIn}
        >
          <Text style={styles.stayBtnText}>Stay Logged In</Text>
        </TouchableOpacity>

        {/* LOG OUT */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => {
            Alert.alert(
              'Log Out',
              'Are you sure you want to log out?',
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Log Out',
                  style: 'destructive',
                  onPress: handleLogout,
                },
              ]
            );
          }}
        >
          <Text style={styles.logoutIcon}>🚪</Text>
          <Text style={styles.logoutBtnText}>Log Out</Text>
        </TouchableOpacity>

      </View>

      {/* FOOTER */}
      <Text style={styles.footer}>EduParent Secure Logout © 2024</Text>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EFF4FF',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },

  topSection: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: '35%',
    backgroundColor: '#F8FAFF',
  },

  // Card
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 28,
    width: '100%',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 16,
  },

  // Image
  imageContainer: {
    marginBottom: 24,
    marginTop: -60,
  },
  imagePlaceholder: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#EFF4FF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#DCE9FF',
  },
  imageEmoji: { fontSize: 64 },

  // Text
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0B1C30',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#737686',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
    paddingHorizontal: 8,
  },

  // Stay Logged In Button
  stayBtn: {
    backgroundColor: '#004AC6',
    borderRadius: 14,
    paddingVertical: 15,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
    elevation: 2,
  },
  stayBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },

  // Log Out Button
  logoutBtn: {
    backgroundColor: '#F0F4FF',
    borderRadius: 14,
    paddingVertical: 15,
    width: '100%',
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#DCE9FF',
  },
  logoutIcon: { fontSize: 18 },
  logoutBtnText: {
    color: '#0B1C30',
    fontSize: 16,
    fontWeight: '600',
  },

  // Footer
  footer: {
    position: 'absolute',
    bottom: 30,
    fontSize: 12,
    color: '#A0AEC0',
    textAlign: 'center',
  },
});