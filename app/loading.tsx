import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { useRouter } from 'expo-router';

export default function Loading() {
  const router = useRouter();
  const [progress] = useState(new Animated.Value(0));
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    // Update percent text as progress animates
    const interval = setInterval(() => {
      setPercent(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 1;
      });
    }, 30);

    // Animate the progress bar over 3 seconds
    Animated.timing(progress, {
      toValue: 1,
      duration: 3000,
      useNativeDriver: false,
    }).start(() => {
      router.replace('/login');
    });

    return () => clearInterval(interval);
  }, []);

  return (
    <View style={styles.container}>

      {/* CENTER — Logo + App Name */}
      <View style={styles.center}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoIcon}>🎓</Text>
        </View>
        <Text style={styles.appName}>EduParent</Text>
        <Text style={styles.tagline}>
          Empowering Parents,{'\n'}Inspiring Students.
        </Text>
      </View>

      {/* BOTTOM — Single Progress Bar */}
      <View style={styles.bottom}>
        <Text style={styles.loadingText}>Loading ...</Text>
        <View style={styles.trackBar}>
          <Animated.View
            style={[
              styles.fillBar,
              {
                width: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              },
            ]}
          />
        </View>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0F4FF',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },

  // Center section
  center: {
    flex: 1,
    justifyContent: 'center',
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

  // Bottom section
  bottom: {
    width: '100%',
    gap: 8,
  },
  loadingText: {
    fontSize: 14,
    color: '#45464D',
    textAlign: 'center',
  },
  trackBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#DCE9FF',
    borderRadius: 4,
    overflow: 'hidden',
  },
  fillBar: {
    height: '100%',
    backgroundColor: '#0051D5',
    borderRadius: 4,
  },
});