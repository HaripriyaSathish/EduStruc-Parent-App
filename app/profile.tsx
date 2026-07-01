import { useEffect, useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, ActivityIndicator, Switch, Alert, Linking, Image,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomNav from './BottomNav';
import { useTheme } from '../context/ThemeContext';

const BASE = 'http://192.168.1.6:8000';

async function apiFetch(path: string, token: string) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

export default function Profile() {
  const router = useRouter();
  const { darkMode, toggleDarkMode, colors } = useTheme();
  const [token, setToken] = useState('');
  const [parent, setParent] = useState<any>(null);
  const [child, setChild] = useState<any>(null);
  const [insight, setInsight] = useState<any>(null);
  const [gpa, setGpa] = useState<any>(null);
  const [attendance, setAttendance] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [pushNotifications, setPushNotifications] = useState(true);
  const [emailDigest, setEmailDigest] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem('access_token').then(async tkn => {
      if (!tkn) { router.replace('/login'); return; }
      setToken(tkn);

      const prefs = await AsyncStorage.getItem('app_preferences');
      if (prefs) {
        const p = JSON.parse(prefs);
        setPushNotifications(p.pushNotifications ?? true);
        setEmailDigest(p.emailDigest ?? true);
      }

      try {
        const [profileData, childrenData] = await Promise.all([
          apiFetch('/api/auth/profile/', tkn),
          apiFetch('/api/students/my-children/', tkn),
        ]);
        setParent(profileData);
        const firstChild = childrenData[0] || null;
        setChild(firstChild);

        if (firstChild) {
          const [insightData, gpaData, attendanceData] = await Promise.all([
            apiFetch(`/api/insights/${firstChild.id}/`, tkn),
            apiFetch(`/api/grades/gpa/${firstChild.id}/`, tkn),
            apiFetch(`/api/attendance/${firstChild.id}/`, tkn),
          ]);
          setInsight(insightData);
          setGpa(gpaData);
          setAttendance(attendanceData.stats || null);
        }
      } catch (e) {
        console.error('Profile error:', e);
      }
      setLoading(false);
    });
  }, []);

  // Refresh child data (avatar etc.) every time Profile tab comes into focus
  useFocusEffect(
    useCallback(() => {
      if (token) {
        apiFetch('/api/students/my-children/', token).then(childrenData => {
          const firstChild = childrenData[0] || null;
          setChild(firstChild);
        }).catch(e => console.error('Refresh error:', e));
      }
    }, [token])
  );

  const savePreference = async (key: string, value: boolean) => {
    const prefs = await AsyncStorage.getItem('app_preferences');
    const current = prefs ? JSON.parse(prefs) : {};
    const updated = { ...current, [key]: value };
    await AsyncStorage.setItem('app_preferences', JSON.stringify(updated));
  };

  const handleLogout = () => {
    router.push('/logged-out' as any);
  };

  if (loading) {
    return (
      <View style={[styles.loadingScreen, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color="#004AC6" />
        <Text style={[styles.loadingText, { color: colors.subText }]}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>

      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.avatarSmall}>
            {child?.avatar_url ? (
              <Image source={{ uri: child.avatar_url }} style={styles.avatarSmallImage} />
            ) : (
              <Text style={styles.avatarText}>
                {child?.full_name?.charAt(0) || 'S'}
              </Text>
            )}
          </View>
          <Text style={styles.headerTitle}>EduParent</Text>
        </View>
        <TouchableOpacity onPress={() => router.push('/inbox')}>
          <Text style={styles.bellIcon}>🔔</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* STUDENT PROFILE CARD */}
        {child && (
          <View style={[styles.profileCard, { backgroundColor: colors.card }]}>
            <View style={styles.photoContainer}>
              <View style={styles.photoCircle}>
                {child.avatar_url ? (
                  <Image source={{ uri: child.avatar_url }} style={styles.photoImage} />
                ) : (
                  <Text style={styles.photoInitial}>
                    {child.full_name?.charAt(0)}
                  </Text>
                )}
              </View>
              <View style={styles.gradeBadge}>
                <Text style={styles.gradeBadgeText}>
                  {child.class_name || 'Grade 10'}
                </Text>
              </View>
            </View>

            <Text style={[styles.studentName, { color: colors.text }]}>{child.full_name}</Text>
            <View style={styles.studentIdRow}>
              <Text style={styles.studentIdIcon}>🎓</Text>
              <Text style={[styles.studentId, { color: colors.subText }]}>
                Student ID: #{child.roll_number}
              </Text>
            </View>

            {insight?.extracurriculars?.length > 0 && (
              <View style={styles.tagsRow}>
                {insight.extracurriculars.map((tag: string, i: number) => (
                  <View key={i} style={styles.tag}>
                    <Text style={styles.tagIcon}>✅</Text>
                    <Text style={styles.tagText}>{tag}</Text>
                  </View>
                ))}
              </View>
            )}

            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => router.push('/edit-profile' as any)}
            >
              <Text style={styles.editBtnText}>Edit Profile</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* MEDICAL ALERTS */}
        {insight?.medical_alerts?.length > 0 && (
          <View style={styles.section}>
            <View style={styles.medicalCard}>
              <View style={styles.medicalHeader}>
                <View style={styles.medicalIconCircle}>
                  <Text style={styles.medicalIcon}>🏥</Text>
                </View>
                <Text style={styles.medicalTitle}>Medical Alerts</Text>
              </View>
              {insight.medical_alerts.map((alert: any, i: number) => (
                <View key={i} style={styles.medicalItem}>
                  <Text style={styles.medicalAlertTitle}>{alert.title}</Text>
                  <Text style={styles.medicalAlertDetail}>{alert.detail}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* EMERGENCY CONTACTS */}
        {insight?.emergency_contacts?.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Emergency Contacts</Text>
            {insight.emergency_contacts.map((contact: any, i: number) => (
              <View key={i} style={[
                styles.contactCard,
                { backgroundColor: colors.card },
                contact.is_primary && styles.contactCardPrimary,
              ]}>
                <View style={styles.contactAvatar}>
                  <Text style={styles.contactAvatarText}>👤</Text>
                </View>
                <View style={styles.contactInfo}>
                  <Text style={[styles.contactName, { color: colors.text }]}>{contact.name}</Text>
                  <Text style={[styles.contactRelation, { color: colors.subText }]}>{contact.relation}</Text>
                  {contact.is_primary && (
                    <View style={styles.primaryBadge}>
                      <Text style={styles.primaryBadgeText}>Primary</Text>
                    </View>
                  )}
                </View>
                <TouchableOpacity
                  style={[
                    styles.callBtn,
                    contact.is_primary && styles.callBtnPrimary,
                  ]}
                  onPress={() => Linking.openURL(`tel:${contact.phone}`)}
                >
                  <Text style={styles.callBtnIcon}>📞</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* APP PREFERENCES */}
        <View style={styles.section}>
          <View style={[styles.preferencesCard, { backgroundColor: colors.card }]}>
            <View style={styles.prefHeader}>
              <Text style={styles.prefHeaderIcon}>⚙️</Text>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>App Preferences</Text>
            </View>

            <View style={styles.prefRow}>
              <View style={styles.prefLeft}>
                <Text style={styles.prefIcon}>🔔</Text>
                <View>
                  <Text style={[styles.prefTitle, { color: colors.text }]}>Push Notifications</Text>
                  <Text style={[styles.prefSub, { color: colors.subText }]}>Attendance & Grade alerts</Text>
                </View>
              </View>
              <Switch
                value={pushNotifications}
                onValueChange={async val => {
                  setPushNotifications(val);
                  await savePreference('pushNotifications', val);
                }}
                trackColor={{ false: '#C3C6D7', true: '#004AC6' }}
                thumbColor="#fff"
              />
            </View>

            <View style={[styles.prefDivider, { backgroundColor: colors.background }]} />

            <View style={styles.prefRow}>
              <View style={styles.prefLeft}>
                <Text style={styles.prefIcon}>✉️</Text>
                <View>
                  <Text style={[styles.prefTitle, { color: colors.text }]}>Email Weekly Digest</Text>
                  <Text style={[styles.prefSub, { color: colors.subText }]}>Summary of child's progress</Text>
                </View>
              </View>
              <Switch
                value={emailDigest}
                onValueChange={async val => {
                  setEmailDigest(val);
                  await savePreference('emailDigest', val);
                }}
                trackColor={{ false: '#C3C6D7', true: '#004AC6' }}
                thumbColor="#fff"
              />
            </View>

            <View style={[styles.prefDivider, { backgroundColor: colors.background }]} />

            <View style={styles.prefRow}>
              <View style={styles.prefLeft}>
                <Text style={styles.prefIcon}>🌙</Text>
                <View>
                  <Text style={[styles.prefTitle, { color: colors.text }]}>Dark Mode</Text>
                  <Text style={[styles.prefSub, { color: colors.subText }]}>Reduce eye strain at night</Text>
                </View>
              </View>
              <Switch
                value={darkMode}
                onValueChange={val => {
                  toggleDarkMode(val);
                  savePreference('darkMode', val);
                }}
                trackColor={{ false: '#C3C6D7', true: '#004AC6' }}
                thumbColor="#fff"
              />
            </View>

            <View style={[styles.prefDivider, { backgroundColor: colors.background }]} />

            <TouchableOpacity style={styles.logoutRow} onPress={handleLogout}>
              <Text style={styles.logoutIcon}>🚪</Text>
              <Text style={styles.logoutText}>Log Out</Text>
              <Text style={styles.logoutChevron}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ACADEMIC STATUS */}
        {(gpa || attendance) && (
          <View style={styles.section}>
            <View style={styles.academicCard}>
              <Text style={styles.academicTitle}>Academic Status</Text>
              <View style={styles.academicGrid}>
                <View style={styles.academicItem}>
                  <Text style={styles.academicLabel}>GPA</Text>
                  <Text style={styles.academicValue}>{gpa?.gpa || '--'}</Text>
                </View>
                <View style={styles.academicItem}>
                  <Text style={styles.academicLabel}>Attendance</Text>
                  <Text style={styles.academicValue}>
                    {attendance?.score ? `${attendance.score}%` : '--'}
                  </Text>
                </View>
                <View style={styles.academicItem}>
                  <Text style={styles.academicLabel}>Assessments</Text>
                  <Text style={styles.academicValue}>{gpa?.total || '--'}</Text>
                </View>
                <View style={styles.academicItem}>
                  <Text style={styles.academicLabel}>Ranking</Text>
                  <Text style={[styles.academicValue, { fontSize: 16 }]}>
                    {insight?.class_rank || '--'}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingScreen: {
    flex: 1, justifyContent: 'center',
    alignItems: 'center', gap: 12,
  },
  loadingText: { fontSize: 14 },

  // Header
  header: {
    backgroundColor: '#004AC6',
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingTop: 50,
    paddingBottom: 14, paddingHorizontal: 20,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarSmall: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#DCE9FF',
    justifyContent: 'center', alignItems: 'center',
    overflow: 'hidden',
  },
  avatarSmallImage: { width: 36, height: 36, borderRadius: 18 },
  avatarText: { color: '#004AC6', fontWeight: '700', fontSize: 16 },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  bellIcon: { fontSize: 20 },

  scroll: { flex: 1 },

  // Profile Card
  profileCard: {
    margin: 16,
    borderRadius: 20, padding: 24,
    alignItems: 'center', elevation: 2,
  },
  photoContainer: { position: 'relative', marginBottom: 16 },
  photoCircle: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: '#004AC6',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: '#DCE9FF',
    overflow: 'hidden',
  },
  photoImage: { width: 100, height: 100, borderRadius: 50 },
  photoInitial: { fontSize: 40, color: '#fff', fontWeight: '800' },
  gradeBadge: {
    position: 'absolute', bottom: 0, right: -10,
    backgroundColor: '#009668', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  gradeBadgeText: { fontSize: 11, color: '#fff', fontWeight: '700' },
  studentName: {
    fontSize: 22, fontWeight: '800',
    marginBottom: 6,
  },
  studentIdRow: {
    flexDirection: 'row', alignItems: 'center',
    gap: 6, marginBottom: 16,
  },
  studentIdIcon: { fontSize: 14 },
  studentId: { fontSize: 13 },
  tagsRow: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: 8, marginBottom: 20, justifyContent: 'center',
  },
  tag: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#EFF4FF', borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 6, gap: 6,
  },
  tagIcon: { fontSize: 12 },
  tagText: { fontSize: 12, color: '#004AC6', fontWeight: '600' },
  editBtn: {
    backgroundColor: '#004AC6', borderRadius: 12,
    paddingVertical: 14, paddingHorizontal: 60,
    alignItems: 'center',
  },
  editBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  // Section
  section: { marginHorizontal: 16, marginBottom: 16 },
  sectionTitle: {
    fontSize: 16, fontWeight: '700', marginBottom: 10,
  },

  // Medical Alerts
  medicalCard: {
    backgroundColor: '#FFF5F5', borderRadius: 16,
    padding: 16, borderWidth: 1, borderColor: '#FFD0D0',
  },
  medicalHeader: {
    flexDirection: 'row', alignItems: 'center',
    gap: 10, marginBottom: 14,
  },
  medicalIconCircle: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#BA1A1A',
    justifyContent: 'center', alignItems: 'center',
  },
  medicalIcon: { fontSize: 18 },
  medicalTitle: { fontSize: 16, fontWeight: '700', color: '#BA1A1A' },
  medicalItem: {
    backgroundColor: '#fff', borderRadius: 10,
    padding: 12, marginBottom: 8,
  },
  medicalAlertTitle: {
    fontSize: 13, fontWeight: '700', color: '#BA1A1A', marginBottom: 2,
  },
  medicalAlertDetail: { fontSize: 13, color: '#434655' },

  // Emergency Contacts
  contactCard: {
    borderRadius: 12,
    padding: 14, flexDirection: 'row',
    alignItems: 'center', gap: 12,
    marginBottom: 8, elevation: 1,
  },
  contactCardPrimary: {
    borderWidth: 1.5, borderColor: '#004AC6',
  },
  contactAvatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#EFF4FF',
    justifyContent: 'center', alignItems: 'center',
  },
  contactAvatarText: { fontSize: 22 },
  contactInfo: { flex: 1 },
  contactName: { fontSize: 15, fontWeight: '700' },
  contactRelation: { fontSize: 12, marginTop: 2 },
  primaryBadge: {
    backgroundColor: '#004AC6', borderRadius: 20,
    paddingHorizontal: 8, paddingVertical: 2,
    alignSelf: 'flex-start', marginTop: 4,
  },
  primaryBadgeText: { fontSize: 10, color: '#fff', fontWeight: '700' },
  callBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: '#EFF4FF',
    justifyContent: 'center', alignItems: 'center',
  },
  callBtnPrimary: { backgroundColor: '#004AC6' },
  callBtnIcon: { fontSize: 18 },

  // Preferences
  preferencesCard: {
    borderRadius: 16,
    padding: 16, elevation: 1,
  },
  prefHeader: {
    flexDirection: 'row', alignItems: 'center',
    gap: 8, marginBottom: 16,
  },
  prefHeaderIcon: { fontSize: 20 },
  prefRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingVertical: 10,
  },
  prefLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  prefIcon: { fontSize: 20 },
  prefTitle: { fontSize: 14, fontWeight: '600' },
  prefSub: { fontSize: 11, marginTop: 2 },
  prefDivider: { height: 1, marginVertical: 4 },

  // Logout
  logoutRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12, gap: 12,
  },
  logoutIcon: { fontSize: 20 },
  logoutText: { flex: 1, fontSize: 14, fontWeight: '600', color: '#BA1A1A' },
  logoutChevron: { fontSize: 20, color: '#BA1A1A' },

  // Academic Status
  academicCard: {
    backgroundColor: '#004AC6', borderRadius: 16, padding: 20,
  },
  academicTitle: {
    fontSize: 16, fontWeight: '700',
    color: '#fff', marginBottom: 16,
  },
  academicGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 12,
  },
  academicItem: {
    width: '45%', backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12, padding: 12,
  },
  academicLabel: { fontSize: 11, color: '#DCE9FF', marginBottom: 4 },
  academicValue: {
    fontSize: 22, fontWeight: '800', color: '#fff',
  },
});