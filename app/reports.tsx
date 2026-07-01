import { useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE = 'http://192.168.1.6:8000';

async function apiFetch(path: string, token: string) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

export default function Reports() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [child, setChild] = useState<any>(null);
  const [grades, setGrades] = useState<any[]>([]);
  const [gpa, setGpa] = useState<any>(null);
  const [insight, setInsight] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem('access_token').then(async tkn => {
      if (!tkn) { router.replace('/login'); return; }
      setToken(tkn);
      try {
        const children = await apiFetch('/api/students/my-children/', tkn);
        const firstChild = children[0] || null;
        setChild(firstChild);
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
        console.error('Reports error:', e);
      }
      setLoading(false);
    });
  }, []);

  // Group grades by course
  const gradesByCourse = grades.reduce((acc: any, g: any) => {
    const key = g.course_name || 'Other';
    if (!acc[key]) acc[key] = { grades: [], total: 0, count: 0 };
    acc[key].grades.push(g);
    acc[key].total += (g.score / g.max_score) * 100;
    acc[key].count += 1;
    return acc;
  }, {});

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#004AC6" />
        <Text style={styles.loadingText}>Loading report...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Full Report</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* STUDENT INFO */}
        {child && (
          <View style={styles.studentCard}>
            <View style={styles.studentAvatar}>
              <Text style={styles.studentAvatarText}>
                {child.full_name?.charAt(0)}
              </Text>
            </View>
            <View>
              <Text style={styles.studentName}>{child.full_name}</Text>
              <Text style={styles.studentInfo}>
                {child.class_name} {child.section} • {child.academic_year}
              </Text>
              <Text style={styles.studentRoll}>Roll No: {child.roll_number}</Text>
            </View>
          </View>
        )}

        {/* OVERALL GPA */}
        {gpa && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Overall Performance</Text>
            <View style={styles.gpaRow}>
              <View style={styles.gpaBox}>
                <Text style={styles.gpaValue}>{gpa.gpa}%</Text>
                <Text style={styles.gpaLabel}>Average</Text>
              </View>
              <View style={styles.gpaBox}>
                <Text style={styles.gpaValue}>{gpa.grade_letter}</Text>
                <Text style={styles.gpaLabel}>Grade</Text>
              </View>
              <View style={styles.gpaBox}>
                <Text style={styles.gpaValue}>{gpa.total}</Text>
                <Text style={styles.gpaLabel}>Assessments</Text>
              </View>
              {insight?.class_rank && (
                <View style={styles.gpaBox}>
                  <Text style={[styles.gpaValue, { fontSize: 12 }]}>
                    {insight.class_rank}
                  </Text>
                  <Text style={styles.gpaLabel}>Class Rank</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* SUBJECT BREAKDOWN */}
        {Object.keys(gradesByCourse).length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Subject Breakdown</Text>
            {Object.entries(gradesByCourse).map(([courseName, data]: any, i: number) => {
              const avg = Math.round(data.total / data.count);
              const color = avg >= 90 ? '#009668' : avg >= 80 ? '#004AC6' : '#FF9800';
              const letter = avg >= 90 ? 'A+' : avg >= 80 ? 'A' : avg >= 70 ? 'B+' : 'B';
              return (
                <View key={i} style={styles.subjectCard}>
                  {/* Subject Header */}
                  <View style={styles.subjectHeader}>
                    <Text style={styles.subjectName}>{courseName}</Text>
                    <View style={styles.subjectRight}>
                      <Text style={[styles.subjectAvg, { color }]}>{avg}%</Text>
                      <View style={[styles.letterBadge, { backgroundColor: color + '20' }]}>
                        <Text style={[styles.letterText, { color }]}>{letter}</Text>
                      </View>
                    </View>
                  </View>

                  {/* Progress Bar */}
                  <View style={styles.progressTrack}>
                    <View style={[
                      styles.progressFill,
                      { width: `${avg}%` as any, backgroundColor: color }
                    ]} />
                  </View>

                  {/* Individual Assessments */}
                  {data.grades.map((g: any, j: number) => (
                    <View key={j} style={styles.assessmentRow}>
                      <View style={styles.assessmentLeft}>
                        <Text style={styles.assessmentType}>{g.assessment_type}</Text>
                        <Text style={styles.assessmentName}>{g.assessment_name}</Text>
                        <Text style={styles.assessmentDate}>
                          {new Date(g.date).toLocaleDateString('en-US', {
                            month: 'short', day: 'numeric', year: 'numeric'
                          })}
                        </Text>
                      </View>
                      <View style={styles.assessmentRight}>
                        <Text style={styles.assessmentScore}>
                          {g.score}/{g.max_score}
                        </Text>
                        <View style={[
                          styles.gradeBadge,
                          { backgroundColor: g.grade_letter === 'A' ? '#E5FFE5' : '#EFF4FF' }
                        ]}>
                          <Text style={[
                            styles.gradeLetter,
                            { color: g.grade_letter === 'A' ? '#009668' : '#004AC6' }
                          ]}>
                            {g.grade_letter}
                          </Text>
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              );
            })}
          </View>
        )}

        {/* ACADEMIC INSIGHT */}
        {insight?.academic_insight && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Academic Insight</Text>
            <View style={styles.insightCard}>
              <Text style={styles.insightBody}>{insight.academic_insight}</Text>
            </View>
          </View>
        )}

        {/* PERFORMANCE STRENGTHS */}
        {insight?.performance_strengths?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Performance Strengths</Text>
            <View style={styles.strengthCard}>
              {insight.performance_strengths.map((s: string, i: number) => (
                <View key={i} style={styles.strengthRow}>
                  <Text style={styles.strengthIcon}>✅</Text>
                  <Text style={styles.strengthText}>{s}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 16,
    paddingHorizontal: 20,
  },
  backBtn: { width: 36, height: 36, justifyContent: 'center' },
  backIcon: { color: '#fff', fontSize: 22, fontWeight: '700' },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },

  scroll: { flex: 1 },

  // Student Card
  studentCard: {
    backgroundColor: '#fff', margin: 16, borderRadius: 16,
    padding: 20, flexDirection: 'row', alignItems: 'center',
    gap: 16, elevation: 2,
  },
  studentAvatar: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: '#004AC6',
    justifyContent: 'center', alignItems: 'center',
  },
  studentAvatarText: { color: '#fff', fontSize: 24, fontWeight: '700' },
  studentName: { fontSize: 18, fontWeight: '700', color: '#0B1C30' },
  studentInfo: { fontSize: 13, color: '#737686', marginTop: 2 },
  studentRoll: { fontSize: 12, color: '#004AC6', marginTop: 2 },

  // Section
  section: { marginHorizontal: 16, marginBottom: 16 },
  sectionTitle: {
    fontSize: 16, fontWeight: '700',
    color: '#0B1C30', marginBottom: 10,
  },

  // GPA Row
  gpaRow: {
    flexDirection: 'row', backgroundColor: '#fff',
    borderRadius: 16, padding: 16, gap: 8, elevation: 1,
  },
  gpaBox: {
    flex: 1, alignItems: 'center', gap: 4,
  },
  gpaValue: { fontSize: 20, fontWeight: '800', color: '#004AC6' },
  gpaLabel: { fontSize: 11, color: '#737686', textAlign: 'center' },

  // Subject
  subjectCard: {
    backgroundColor: '#fff', borderRadius: 12,
    padding: 16, marginBottom: 10, elevation: 1,
  },
  subjectHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 8,
  },
  subjectName: { fontSize: 15, fontWeight: '700', color: '#0B1C30', flex: 1 },
  subjectRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subjectAvg: { fontSize: 18, fontWeight: '800' },
  letterBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20 },
  letterText: { fontSize: 11, fontWeight: '700' },

  // Progress bar
  progressTrack: {
    height: 6, backgroundColor: '#F0F4FF',
    borderRadius: 3, marginBottom: 12, overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 3 },

  // Assessment
  assessmentRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingVertical: 8,
    borderTopWidth: 1, borderTopColor: '#F0F4FF',
  },
  assessmentLeft: { flex: 1 },
  assessmentType: { fontSize: 10, color: '#004AC6', fontWeight: '600' },
  assessmentName: { fontSize: 13, color: '#0B1C30', fontWeight: '500' },
  assessmentDate: { fontSize: 11, color: '#737686', marginTop: 2 },
  assessmentRight: { alignItems: 'flex-end', gap: 4 },
  assessmentScore: { fontSize: 13, color: '#004AC6', fontWeight: '700' },
  gradeBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20 },
  gradeLetter: { fontSize: 11, fontWeight: '700' },

  // Insight
  insightCard: {
    backgroundColor: '#004AC6', borderRadius: 16, padding: 20,
  },
  insightBody: { fontSize: 14, color: '#DCE9FF', lineHeight: 22 },

  // Strengths
  strengthCard: {
    backgroundColor: '#4EDEA3', borderRadius: 16, padding: 20, gap: 10,
  },
  strengthRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  strengthIcon: { fontSize: 16 },
  strengthText: { fontSize: 14, color: '#0B1C30', fontWeight: '600' },
});