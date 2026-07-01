import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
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

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  const day = new Date(year, month, 1).getDay();
  return day === 0 ? 6 : day - 1; // Monday = 0
}

export default function CalendarScreen() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [child, setChild] = useState<any>(null);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('calendar');

  const now = new Date();
  const [currentMonth, setCurrentMonth] = useState(now.getMonth());
  const [currentYear, setCurrentYear] = useState(now.getFullYear());

  const loadData = async (tkn: string, month: number, year: number) => {
    try {
      const children = await apiFetch('/api/students/my-children/', tkn);
      const firstChild = children[0] || null;
      setChild(firstChild);

      const [announcementData] = await Promise.all([
        apiFetch('/api/announcements/', tkn),
      ]);
      setAnnouncements(announcementData);

      if (firstChild) {
        const attendanceData = await apiFetch(
          `/api/attendance/${firstChild.id}/?month=${month + 1}&year=${year}`,
          tkn
        );
        setAttendance(attendanceData.records || []);
        setStats(attendanceData.stats || null);
      }
    } catch (e) {
      console.error('Calendar error:', e);
    }
    setLoading(false);
  };

  useEffect(() => {
    AsyncStorage.getItem('access_token').then(tkn => {
      if (!tkn) { router.replace('/login'); return; }
      setToken(tkn);
      loadData(tkn, currentMonth, currentYear);
    });
  }, []);

  const changeMonth = (dir: number) => {
    let m = currentMonth + dir;
    let y = currentYear;
    if (m > 11) { m = 0; y++; }
    if (m < 0) { m = 11; y--; }
    setCurrentMonth(m);
    setCurrentYear(y);
    setLoading(true);
    loadData(token, m, y);
  };

  // Build attendance map by date
  const attendanceMap: Record<string, string> = {};
  attendance.forEach((a: any) => {
    const day = new Date(a.date).getDate();
    attendanceMap[day] = a.status;
  });

  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDay = getFirstDayOfMonth(currentYear, currentMonth);
  const today = now.getDate();

  // Status colors for calendar dots
  const statusColor: Record<string, string> = {
    present: '#009668',
    absent: '#BA1A1A',
    holiday: '#FF9800',
    upcoming: '#004AC6',
  };

  const statusLabel: Record<string, string> = {
    present: '✅ Present',
    absent: '🔴 Absent',
    holiday: '☀️ Holiday',
    upcoming: '🔵 Upcoming',
  };

  // Next meeting from announcements
  const nextMeeting = announcements.find((a: any) => a.event_date);

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#004AC6" />
        <Text style={styles.loadingText}>Loading calendar...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>

      <AppHeader />

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* TITLE */}
        <View style={styles.titleSection}>
          <Text style={styles.pageTitle}>Attendance & Events</Text>
          {child && (
            <Text style={styles.pageSub}>
              {MONTHS[currentMonth]} {currentYear} Overview for {child.full_name}
            </Text>
          )}
        </View>

        {/* CALENDAR */}
        <View style={styles.calendarCard}>
          {/* Month Navigation */}
          <View style={styles.monthNav}>
            <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.navArrow}>
              <Text style={styles.navArrowText}>←</Text>
            </TouchableOpacity>
            <Text style={styles.monthTitle}>
              {MONTHS[currentMonth]} {currentYear}
            </Text>
            <TouchableOpacity onPress={() => changeMonth(1)} style={styles.navArrow}>
              <Text style={styles.navArrowText}>→</Text>
            </TouchableOpacity>
          </View>

          {/* Day Headers */}
          <View style={styles.dayHeaders}>
            {DAYS.map(d => (
              <Text key={d} style={styles.dayHeader}>{d}</Text>
            ))}
          </View>

          {/* Calendar Grid */}
          <View style={styles.calendarGrid}>
            {/* Empty cells before first day */}
            {Array.from({ length: firstDay }).map((_, i) => (
              <View key={`empty-${i}`} style={styles.dayCell} />
            ))}

            {/* Day cells */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const status = attendanceMap[day];
              const isToday =
                day === today &&
                currentMonth === now.getMonth() &&
                currentYear === now.getFullYear();

              return (
                <View
                  key={day}
                  style={[
                    styles.dayCell,
                    isToday && styles.todayCell,
                    status && !isToday && styles.statusCell,
                  ]}
                >
                  <Text style={[
                    styles.dayNumber,
                    isToday && styles.todayNumber,
                    status === 'absent' && styles.absentNumber,
                  ]}>
                    {day}
                  </Text>
                  {status && (
                    <View style={[
                      styles.statusDot,
                      { backgroundColor: statusColor[status] }
                    ]} />
                  )}
                </View>
              );
            })}
          </View>

          {/* Legend */}
          <View style={styles.legend}>
            {Object.entries(statusColor).map(([key, color]) => (
              <View key={key} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: color }]} />
                <Text style={styles.legendText}>
                  {key.charAt(0).toUpperCase() + key.slice(1)}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* ATTENDANCE SCORE */}
        {stats && (
          <View style={styles.section}>
            <View style={styles.scoreCard}>
              <Text style={styles.scoreTitle}>Attendance Score</Text>
              <View style={styles.scoreRow}>
                <Text style={styles.scoreValue}>{stats.score}%</Text>
                <Text style={styles.scoreLabel}>Monthly Avg.</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[
                  styles.progressFill,
                  { width: `${stats.score}%` as any }
                ]} />
              </View>
              <Text style={styles.scoreMessage}>
                {stats.missed === 0
                  ? `${child?.full_name?.split(' ')[0]} has perfect attendance this month! 🎉`
                  : `${child?.full_name?.split(' ')[0]} has missed ${stats.missed} day${stats.missed > 1 ? 's' : ''} this month.`}
              </Text>
              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={[styles.statNum, { color: '#009668' }]}>{stats.present}</Text>
                  <Text style={styles.statLabel}>Present</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={[styles.statNum, { color: '#BA1A1A' }]}>{stats.absent}</Text>
                  <Text style={styles.statLabel}>Absent</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={[styles.statNum, { color: '#FF9800' }]}>{stats.holiday}</Text>
                  <Text style={styles.statLabel}>Holiday</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={[styles.statNum, { color: '#004AC6' }]}>{stats.total}</Text>
                  <Text style={styles.statLabel}>Total</Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* NEXT MEETING */}
        {nextMeeting && (
          <View style={styles.section}>
            <View style={styles.meetingCard}>
              <Text style={styles.meetingIcon}>📅</Text>
              <View style={styles.meetingInfo}>
                <Text style={styles.meetingLabel}>Next Meeting</Text>
                <Text style={styles.meetingTitle}>{nextMeeting.title}</Text>
                <Text style={styles.meetingTime}>
                  {new Date(nextMeeting.event_date).toLocaleDateString('en-US', {
                    month: 'short', day: 'numeric',
                    hour: '2-digit', minute: '2-digit'
                  })}
                  {nextMeeting.event_location
                    ? ` • ${nextMeeting.event_location}`
                    : ''}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* SCHEDULE & HISTORY */}
        {attendance.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {MONTHS[currentMonth]} Schedule & History
            </Text>
            {attendance.map((a: any, i: number) => {
              const date = new Date(a.date);
              const month = MONTHS[date.getMonth()].slice(0, 3).toUpperCase();
              const day = date.getDate();
              const color = statusColor[a.status] || '#737686';

              return (
                <TouchableOpacity
  key={i}
  style={styles.historyRow}
  onPress={() => router.push({
    pathname: '/attendance-detail',
    params: { record: JSON.stringify(a) },
  })}
>
                  {/* Date Box */}
                  <View style={styles.dateBox}>
                    <Text style={styles.dateMonth}>{month}</Text>
                    <Text style={styles.dateDay}>{day}</Text>
                  </View>

                  {/* Event Info */}
                  <View style={styles.eventInfo}>
                    <Text style={styles.eventName}>{a.event_name}</Text>
                    <Text style={styles.eventType}>{a.event_type}</Text>
                    {a.time && (
                      <Text style={styles.eventTime}>• {a.time}</Text>
                    )}
                  </View>

                  {/* Status Badge */}
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: color + '20' }
                  ]}>
                    <Text style={[styles.statusText, { color }]}>
                      {a.status.charAt(0).toUpperCase() + a.status.slice(1)}
                    </Text>
                  </View>

                  <Text style={styles.chevron}>›</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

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
    flex: 1, justifyContent: 'center',
    alignItems: 'center', gap: 12, backgroundColor: '#F0F4FF',
  },
  loadingText: { color: '#45464D', fontSize: 14 },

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
  },
  avatarText: { color: '#004AC6', fontWeight: '700', fontSize: 16 },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  bellIcon: { fontSize: 20 },

  scroll: { flex: 1 },

  // Title
  titleSection: { padding: 16, paddingBottom: 0 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: '#0B1C30' },
  pageSub: { fontSize: 13, color: '#737686', marginTop: 4 },

  // Calendar
  calendarCard: {
    backgroundColor: '#fff', margin: 16,
    borderRadius: 16, padding: 16, elevation: 2,
  },
  monthNav: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 16,
  },
  navArrow: { padding: 8 },
  navArrowText: { fontSize: 20, color: '#004AC6', fontWeight: '700' },
  monthTitle: { fontSize: 18, fontWeight: '700', color: '#0B1C30' },

  dayHeaders: {
    flexDirection: 'row', marginBottom: 8,
  },
  dayHeader: {
    flex: 1, textAlign: 'center',
    fontSize: 12, color: '#737686', fontWeight: '600',
  },

  calendarGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%', aspectRatio: 1,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 4,
  },
  todayCell: {
    backgroundColor: '#004AC6', borderRadius: 20,
  },
  statusCell: {
    borderRadius: 20,
  },
  dayNumber: { fontSize: 13, color: '#0B1C30', fontWeight: '500' },
  todayNumber: { color: '#fff', fontWeight: '700' },
  absentNumber: { color: '#BA1A1A' },
  statusDot: {
    width: 5, height: 5, borderRadius: 3, marginTop: 2,
  },

  // Legend
  legend: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: 12, marginTop: 12, justifyContent: 'center',
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, color: '#737686' },

  // Score Card
  section: { marginHorizontal: 16, marginBottom: 16 },
  scoreCard: {
    backgroundColor: '#004AC6', borderRadius: 16, padding: 20,
  },
  scoreTitle: { fontSize: 14, color: '#DCE9FF', fontWeight: '600' },
  scoreRow: {
    flexDirection: 'row', alignItems: 'baseline',
    gap: 8, marginTop: 4,
  },
  scoreValue: { fontSize: 36, fontWeight: '800', color: '#fff' },
  scoreLabel: { fontSize: 13, color: '#DCE9FF' },
  progressTrack: {
    height: 8, backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 4, marginVertical: 12, overflow: 'hidden',
  },
  progressFill: {
    height: '100%', backgroundColor: '#4EDEA3', borderRadius: 4,
  },
  scoreMessage: { fontSize: 13, color: '#DCE9FF', lineHeight: 20 },
  statsRow: {
    flexDirection: 'row', marginTop: 16, gap: 8,
  },
  statBox: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 10, padding: 10, alignItems: 'center',
  },
  statNum: { fontSize: 20, fontWeight: '800' },
  statLabel: { fontSize: 10, color: '#DCE9FF', marginTop: 2 },

  // Meeting Card
  meetingCard: {
    backgroundColor: '#fff', borderRadius: 16,
    padding: 16, flexDirection: 'row',
    alignItems: 'center', gap: 14, elevation: 1,
  },
  meetingIcon: { fontSize: 32 },
  meetingInfo: { flex: 1 },
  meetingLabel: { fontSize: 11, color: '#737686', fontWeight: '600' },
  meetingTitle: { fontSize: 15, fontWeight: '700', color: '#004AC6', marginTop: 2 },
  meetingTime: { fontSize: 12, color: '#737686', marginTop: 4 },

  // History
  sectionTitle: {
    fontSize: 16, fontWeight: '700', color: '#0B1C30', marginBottom: 10,
  },
  historyRow: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 14, flexDirection: 'row',
    alignItems: 'center', gap: 12,
    marginBottom: 8, elevation: 1,
  },
  dateBox: {
    width: 44, height: 44, backgroundColor: '#EFF4FF',
    borderRadius: 10, justifyContent: 'center', alignItems: 'center',
  },
  dateMonth: { fontSize: 9, color: '#004AC6', fontWeight: '700' },
  dateDay: { fontSize: 16, fontWeight: '800', color: '#0B1C30' },
  eventInfo: { flex: 1 },
  eventName: { fontSize: 13, fontWeight: '600', color: '#0B1C30' },
  eventType: { fontSize: 11, color: '#737686', marginTop: 2 },
  eventTime: { fontSize: 11, color: '#004AC6', marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
  },
  statusText: { fontSize: 11, fontWeight: '700' },
  chevron: { fontSize: 18, color: '#C3C6D7' },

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