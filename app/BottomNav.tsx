import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE = 'http://192.168.1.6:8000';

const tabs = [
  { key: 'dashboard', icon: '🏠', label: 'Home', route: '/dashboard' },
  { key: 'payment', icon: '💳', label: 'Payments', route: '/payment' },
  { key: 'calendar', icon: '📅', label: 'Calendar', route: '/calendar' },
  { key: 'inbox', icon: '📬', label: 'Inbox', route: '/inbox' },
  { key: 'profile', icon: '👤', label: 'Profile', route: '/profile' },
];

export default function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();
  const [paymentAlert, setPaymentAlert] = useState(0);
  const [inboxUnread, setInboxUnread] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem('access_token').then(async tkn => {
      if (!tkn) return;
      try {
        const [feesRes, unreadRes] = await Promise.all([
          fetch(`${BASE}/api/payments/fees/`, {
            headers: { Authorization: `Bearer ${tkn}` },
          }),
          fetch(`${BASE}/api/inbox/unread/`, {
            headers: { Authorization: `Bearer ${tkn}` },
          }),
        ]);
        const fees = await feesRes.json();
        const unreadData = await unreadRes.json();

        const alertCount = fees.filter(
          (f: any) => f.status === 'overdue' || f.status === 'pending'
        ).length;
        setPaymentAlert(alertCount);
        setInboxUnread(unreadData.unread || 0);
      } catch (e) {}
    });
  }, [pathname]);

  return (
    <View style={styles.bottomNav}>
      {tabs.map(tab => {
        const isActive = pathname === tab.route ||
          (tab.route === '/dashboard' && pathname === '/');
        const badgeCount =
          tab.key === 'payment' ? paymentAlert :
          tab.key === 'inbox' ? inboxUnread : 0;

        return (
          <TouchableOpacity
            key={tab.key}
            style={styles.navTab}
            onPress={() => router.push(tab.route as any)}
          >
            <View style={styles.iconWrapper}>
              <Text style={styles.navIcon}>{tab.icon}</Text>
              {badgeCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {badgeCount > 9 ? '9+' : badgeCount}
                  </Text>
                </View>
              )}
            </View>
            <Text style={[
              styles.navLabel,
              isActive && styles.navLabelActive,
            ]}>
              {tab.label}
            </Text>
            {isActive && <View style={styles.activeDot} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#EFF4FF',
    paddingBottom: 20,
    paddingTop: 10,
  },
  navTab: { flex: 1, alignItems: 'center', gap: 2 },
  iconWrapper: { position: 'relative' },
  navIcon: { fontSize: 20 },
  badge: {
    position: 'absolute', top: -6, right: -8,
    backgroundColor: '#BA1A1A', borderRadius: 9,
    minWidth: 16, height: 16,
    justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  navLabel: { fontSize: 10, color: '#737686' },
  navLabelActive: { color: '#004AC6', fontWeight: '700' },
  activeDot: {
    width: 4, height: 4, borderRadius: 2,
    backgroundColor: '#004AC6', marginTop: 2,
  },
});