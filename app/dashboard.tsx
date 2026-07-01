import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, ActivityIndicator, RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import AppHeader from '@/components/AppHeader';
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

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function getDayLabel() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'short', day: 'numeric'
  });
}

function GradeCircle({ percentage, label }: { percentage: number; label?: string }) {
  const color = percentage >= 90 ? '#009668' : percentage >= 70 ? '#004AC6' : '#FF6B6B';
  return (
    <View style={[styles.gradeCircle, { borderColor: color }]}>
      <Text style={[styles.gradePercent, { color }]}>{percentage}%</Text>
      {label && <Text style={styles.gradeCircleLabel}>{label}</Text>}
    </View>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [parent, setParent] = useState<any>(null);
  const [child, setChild] = useState<any>(null);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [grades, setGrades] = useState<any[]>([]);
  const [gpa, setGpa] = useState<any>(null);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [insight, setInsight] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('home');

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  // Group grades by course
  const gradesByCourse = grades.reduce((acc: any, g: any) => {
    const key = g.course_name || 'Other';
    if (!acc[key]) acc[key] = { grades: [], total: 0, count: 0 };
    acc[key].grades.push(g);
    acc[key].total += (g.score / g.max_score) * 100;
    acc[key].count += 1;
    return acc;
  }, {});

  const loadData = async (tkn: string) => {
    try {
      const [profileData, childrenData, scheduleData, announcementData] =
        await Promise.all([
          apiFetch('/api/auth/profile/', tkn),
          apiFetch('/api/students/my-children/', tkn),
          apiFetch('/api/schedules/', tkn),
          apiFetch('/api/announcements/', tkn),
        ]);

      setParent(profileData);
      const firstChild = childrenData[0] || null;
      setChild(firstChild);

      const todaySchedules = scheduleData.filter(
        (s: any) => s.day?.toLowerCase() === today.toLowerCase()
      );
      setSchedules(todaySchedules);
      setAnnouncements(announcementData);

      if (firstChild) {
        const [gradeData, gpaData, insightData] = await Promise.all([
          apiFetch(`/api/grades/?student=${firstChild.id}`, tkn),
          apiFetch(`/api/grades/gpa/${firstChild.id}/`, tkn),
          apiFetch(`/api/insights/${firstChild.id}/`, tkn),
        ]);
        setGrades(gradeData);
        setGpa(gpaData);
        setInsight(insightData);
      }
    } catch (e) {
      console.error('Dashboard error:', e);
    }
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    AsyncStorage.getItem('access_token').then(tkn => {
      if (!tkn) { router.replace('/login'); return; }
      setToken(tkn);
      loadData(tkn);
    });
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData(token);
  };

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#004AC6" />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>

    <AppHeader />

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* GREETING */}
        <View style={styles.greetingCard}>
          <Text style={styles.greetingText}>
            {getGreeting()}, {parent?.full_name?.split(' ')[0] || 'Parent'} 👋
          </Text>
          <Text style={styles.greetingSub}>
            {child
              ? `Here is what's happening with ${child.full_name.split(' ')[0]} today.`
              : 'No child linked to your account yet.'}
          </Text>
        </View>

        {/* TODAY'S SCHEDULE */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Today's Schedule</Text>
            <View style={styles.dayBadge}>
              <Text style={styles.dayBadgeText}>{getDayLabel()}</Text>
            </View>
          </View>

          {schedules.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No classes scheduled today</Text>
            </View>
          ) : (
            schedules.map((s: any, i: number) => (
              <View key={i} style={styles.scheduleCard}>
                <View style={[
                  styles.scheduleIcon,
                  { backgroundColor: ['#EFF4FF', '#FFF4E5', '#E5FFE5', '#FFE5E5', '#F5E5FF'][i % 5] }
                ]}>
                  <Text style={styles.scheduleEmoji}>
                    {['📘', '🧪', '🎨', '📐', '📖'][i % 5]}
                  </Text>
                </View>
                <View style={styles.scheduleInfo}>
                  <Text style={styles.scheduleTime}>
                    {s.start_time} – {s.end_time}
                  </Text>
                  <Text style={styles.scheduleName}>{s.course_name}</Text>
                  {s.room && (
                    <Text style={styles.scheduleRoom}>Room {s.room}</Text>
                  )}
                </View>
              </View>
            ))
          )}
        </View>

        {/* GPA OVERALL */}
        {child && gpa && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>GPA / Overall Average</Text>
            <View style={styles.gpaCard}>
              <GradeCircle percentage={gpa.gpa} />
              <View style={styles.gpaInfo}>
                <Text style={styles.gpaGrade}>{gpa.grade_letter}</Text>
                {insight?.class_rank ? (
                  <Text style={styles.gpaSub}>{insight.class_rank}</Text>
                ) : null}
                <Text style={styles.gpaCount}>
                  {gpa.total} assessment{gpa.total !== 1 ? 's' : ''}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* SUBJECT BREAKDOWN */}
        {child && Object.keys(gradesByCourse).length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Subject Breakdown</Text>
            {Object.entries(gradesByCourse).map(([courseName, data]: any, i: number) => {
              const avg = Math.round(data.total / data.count);
              const letter = avg >= 90 ? 'A+' : avg >= 80 ? 'A' : avg >= 70 ? 'B+' : 'B';
              const color = avg >= 90 ? '#009668' : avg >= 80 ? '#004AC6' : '#FF9800';
              const icons = ['Σ', '🧪', '📖', '📐', '🎨'];
              const bgColors = ['#EFF4FF', '#E5FFE5', '#FFF4E5', '#F5E5FF', '#FFE5E5'];
              return (
                <View key={i} style={styles.subjectCard}>
                  <View style={styles.subjectHeader}>
                    <View style={[styles.subjectIcon, { backgroundColor: bgColors[i % 5] }]}>
                      <Text style={styles.subjectIconText}>{icons[i % 5]}</Text>
                    </View>
                    <View style={styles.subjectTitleBox}>
                      <Text style={styles.subjectName}>{courseName}</Text>
                    </View>
                    <View style={styles.subjectAvgBox}>
                      <Text style={[styles.subjectAvg, { color }]}>{avg}%</Text>
                      <View style={[styles.letterBadge, { backgroundColor: color + '20' }]}>
                        <Text style={[styles.letterText, { color }]}>{letter}</Text>
                      </View>
                    </View>
                  </View>
                  {data.grades.map((g: any, j: number) => (
                    <View key={j} style={styles.assessmentRow}>
                      <Text style={styles.assessmentName} numberOfLines={1}>
                        {g.assessment_name}
                      </Text>
                      <Text style={styles.assessmentScore}>
                        {g.score}/{g.max_score}
                      </Text>
                    </View>
                  ))}
                </View>
              );
            })}

            {/* VIEW FULL REPORT BUTTON */}
            <TouchableOpacity
              style={styles.viewReportBtn}
              onPress={() => router.push('/reports' as any)}
            >
              <Text style={styles.viewReportText}>View Full Report</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ANNOUNCEMENTS */}
        {announcements.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>School Announcements</Text>
            {announcements.map((a: any, i: number) => (
              <View key={i} style={styles.announcementCard}>
                <Text style={styles.announcementTag}>📢 SCHOOL ANNOUNCEMENT</Text>
                <Text style={styles.announcementTitle}>{a.title}</Text>
                <Text style={styles.announcementBody}>{a.body}</Text>
                {a.event_date && (
                  <View style={styles.announcementDateBox}>
                    <Text style={styles.announcementDateLabel}>Date & Time</Text>
                    <Text style={styles.announcementDateText}>
                      {new Date(a.event_date).toLocaleDateString('en-US', {
                        weekday: 'long', hour: '2-digit', minute: '2-digit'
                      })}
                    </Text>
                  </View>
                )}
                {a.event_location && (
                  <Text style={styles.announcementLocation}>📍 {a.event_location}</Text>
                )}
                <TouchableOpacity
  style={styles.confirmBtn}
  onPress={() => Alert.alert('✅ Confirmed!', `Your attendance for "${a.title}" has been confirmed.`)}
>
  <Text style={styles.confirmBtnText}>Confirm Attendance</Text>
</TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* ACADEMIC INSIGHT */}
        {insight?.academic_insight ? (
          <View style={styles.section}>
            <View style={styles.insightCard}>
              <Text style={styles.insightTitle}>Academic Insight</Text>
              <Text style={styles.insightBody}>{insight.academic_insight}</Text>
            </View>
          </View>
        ) : null}

        {/* PERFORMANCE STRENGTHS */}
        {insight?.performance_strengths?.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.strengthCard}>
              <Text style={styles.strengthTitle}>Performance Strengths</Text>
              <View style={styles.strengthTags}>
                {insight.performance_strengths.map((s: string, i: number) => (
                  <View key={i} style={styles.strengthTag}>
                    <Text style={styles.strengthTagText}>✅ {s}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        ) : null}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* BOTTOM NAV */}
      <BottomNav />

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4FF' },
  loadingScreen: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    gap: 12, backgroundColor: '#F0F4FF',
  },
  loadingText: { color: '#45464D', fontSize: 14 },

  // Header
  header: {
    backgroundColor: '#004AC6',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 14,
    paddingHorizontal: 20,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarSmall: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#DCE9FF',
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { color: '#004AC6', fontWeight: '700', fontSize: 16 },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  bellBtn: { padding: 4 },
  bellIcon: { fontSize: 20 },

  scroll: { flex: 1 },

  // Greeting
  greetingCard: {
    backgroundColor: '#fff',
    margin: 16, borderRadius: 16, padding: 20,
    elevation: 2,
  },
  greetingText: { fontSize: 20, fontWeight: '700', color: '#0B1C30' },
  greetingSub: { fontSize: 13, color: '#737686', marginTop: 4 },

  // Section
  section: { marginHorizontal: 16, marginBottom: 16 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16, fontWeight: '700', color: '#0B1C30', marginBottom: 10,
  },
  dayBadge: {
    backgroundColor: '#DCE9FF', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  dayBadgeText: { fontSize: 11, color: '#004AC6', fontWeight: '600' },

  // Schedule
  scheduleCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    marginBottom: 8, elevation: 1,
  },
  scheduleIcon: {
    width: 44, height: 44, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
  },
  scheduleEmoji: { fontSize: 22 },
  scheduleInfo: { flex: 1 },
  scheduleTime: { fontSize: 11, color: '#004AC6', fontWeight: '600' },
  scheduleName: { fontSize: 14, fontWeight: '600', color: '#0B1C30', marginTop: 2 },
  scheduleRoom: { fontSize: 11, color: '#737686', marginTop: 2 },

  // GPA
  gpaCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 20,
    flexDirection: 'row', alignItems: 'center', gap: 20, elevation: 1,
  },
  gradeCircle: {
    width: 90, height: 90, borderRadius: 45,
    borderWidth: 5, justifyContent: 'center', alignItems: 'center',
  },
  gradePercent: { fontSize: 20, fontWeight: '800' },
  gradeCircleLabel: { fontSize: 10, color: '#737686', textAlign: 'center' },
  gpaInfo: { flex: 1 },
  gpaGrade: { fontSize: 28, fontWeight: '800', color: '#0B1C30' },
  gpaSub: { fontSize: 12, color: '#737686', marginTop: 2 },
  gpaCount: { fontSize: 11, color: '#737686', marginTop: 4 },

  // Subject Breakdown
  subjectCard: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 16, marginBottom: 10, elevation: 1,
  },
  subjectHeader: {
    flexDirection: 'row', alignItems: 'center',
    gap: 10, marginBottom: 12,
  },
  subjectIcon: {
    width: 44, height: 44, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
  },
  subjectIconText: { fontSize: 18 },
  subjectTitleBox: { flex: 1 },
  subjectName: { fontSize: 14, fontWeight: '700', color: '#0B1C30' },
  subjectAvgBox: { alignItems: 'flex-end', gap: 4 },
  subjectAvg: { fontSize: 18, fontWeight: '800' },
  letterBadge: {
    paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20,
  },
  letterText: { fontSize: 11, fontWeight: '700' },
  assessmentRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 6, borderTopWidth: 1, borderTopColor: '#F0F4FF',
  },
  assessmentName: { fontSize: 13, color: '#45464D', flex: 1 },
  assessmentScore: { fontSize: 13, color: '#004AC6', fontWeight: '600' },

  // View Full Report
  viewReportBtn: {
    borderWidth: 1, borderColor: '#004AC6',
    borderRadius: 10, paddingVertical: 12,
    alignItems: 'center', marginTop: 8,
    backgroundColor: '#fff',
  },
  viewReportText: { color: '#004AC6', fontWeight: '600', fontSize: 14 },

  // Announcement
  announcementCard: {
    backgroundColor: '#0B1C30', borderRadius: 16,
    padding: 20, marginBottom: 10,
  },
  announcementTag: { fontSize: 11, color: '#DCE9FF', fontWeight: '600', marginBottom: 8 },
  announcementTitle: { fontSize: 18, fontWeight: '800', color: '#fff', marginBottom: 8 },
  announcementBody: { fontSize: 13, color: '#C3C6D7', lineHeight: 20, marginBottom: 12 },
  announcementDateBox: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8, padding: 10, marginBottom: 12,
  },
  announcementDateLabel: { fontSize: 10, color: '#DCE9FF', marginBottom: 2 },
  announcementDateText: { fontSize: 13, color: '#fff', fontWeight: '600' },
  announcementLocation: { fontSize: 12, color: '#C3C6D7', marginBottom: 12 },
  confirmBtn: {
    backgroundColor: '#004AC6', borderRadius: 8,
    paddingVertical: 12, alignItems: 'center',
  },
  confirmBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  // Insight
  insightCard: {
    backgroundColor: '#004AC6', borderRadius: 16, padding: 20,
  },
  insightTitle: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 8 },
  insightBody: { fontSize: 13, color: '#DCE9FF', lineHeight: 20 },

  // Strengths
  strengthCard: {
    backgroundColor: '#4EDEA3', borderRadius: 16, padding: 20,
  },
  strengthTitle: { fontSize: 16, fontWeight: '700', color: '#0B1C30', marginBottom: 12 },
  strengthTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  strengthTag: {
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6,
  },
  strengthTagText: { fontSize: 13, color: '#0B1C30', fontWeight: '600' },

  // Empty
  emptyCard: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 20, alignItems: 'center', elevation: 1,
  },
  emptyText: { fontSize: 13, color: '#737686' },

  // Bottom Nav
  bottomNav: {
    flexDirection: 'row', backgroundColor: '#fff',
    borderTopWidth: 1, borderTopColor: '#EFF4FF',
    paddingBottom: 20, paddingTop: 10,
  },
  navTab: { flex: 1, alignItems: 'center', gap: 4 },
  navIcon: { fontSize: 20 },
  navLabel: { fontSize: 10, color: '#737686' },
  navLabelActive: { color: '#004AC6', fontWeight: '700' },
});