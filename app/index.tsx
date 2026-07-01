import { useEffect } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

export default function SplashScreen() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace('/loading');
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.center}>
        {/* Logo Circle */}
        <View style={styles.logoCircle}>
          <Text style={styles.logoIcon}>🎓</Text>
        </View>

        {/* App Name */}
        <Text style={styles.appName}>EduParent</Text>

        {/* Tagline */}
        <Text style={styles.tagline}>
          Empowering Parents,{'\n'}Inspiring Students.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    gap: 16,
  },
  logoCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#0051D5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  logoIcon: {
    fontSize: 48,
  },
  appName: {
    fontSize: 32,
    fontWeight: '700',
    color: '#0051D5',
    letterSpacing: 1,
  },
  tagline: {
    fontSize: 16,
    color: '#45464D',
    textAlign: 'center',
    lineHeight: 24,
  },
});