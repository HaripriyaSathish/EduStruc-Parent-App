import { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';

const statusColor: Record<string, string> = {
  present: '#009668',
  absent: '#BA1A1A',
  holiday: '#FF9800',
  upcoming: '#004AC6',
};

const statusIcon: Record<string, string> = {
  present: '✅',
  absent: '🔴',
  holiday: '☀️',
  upcoming: '🔵',
};

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

export default function AttendanceDetail() {
  const router = useRouter();
  const params = useLocalSearchParams();

  // Parse passed params
  const record = params.record ? JSON.parse(params.record as string) : null;

  if (!record) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Event Detail</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.emptyScreen}>
          <Text style={styles.emptyText}>No record found</Text>
        </View>
      </View>
    );
  }

  const date = new Date(record.date);
  const color = statusColor[record.status] || '#737686';
  const icon = statusIcon[record.status] || '📅';

  return (
    <View style={styles.container}>

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Event Detail</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* STATUS BANNER */}
        <View style={[styles.statusBanner, { backgroundColor: color }]}>
          <Text style={styles.statusBannerIcon}>{icon}</Text>
          <Text style={styles.statusBannerText}>
            {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
          </Text>
        </View>

        {/* DATE CARD */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Date</Text>
          <Text style={styles.cardValue}>
            {date.toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </Text>
        </View>

        {/* EVENT NAME */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Event</Text>
          <Text style={styles.cardValue}>{record.event_name}</Text>
        </View>

        {/* EVENT TYPE */}
        {record.event_type ? (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Type</Text>
            <Text style={styles.cardValue}>{record.event_type}</Text>
          </View>
        ) : null}

        {/* TIME */}
        {record.time ? (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Time</Text>
            <Text style={styles.cardValue}>{record.time}</Text>
          </View>
        ) : null}

        {/* NOTES */}
        {record.notes ? (
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Notes</Text>
            <Text style={styles.cardValue}>{record.notes}</Text>
          </View>
        ) : null}

        {/* STATUS DETAIL */}
        <View style={[styles.card, { borderLeftWidth: 4, borderLeftColor: color }]}>
          <Text style={styles.cardLabel}>Attendance Status</Text>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: color }]} />
            <Text style={[styles.statusValueText, { color }]}>
              {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
            </Text>
          </View>
          <Text style={styles.statusDescription}>
            {record.status === 'present' && 'Student was present for this day.'}
            {record.status === 'absent' && 'Student was absent for this day.'}
            {record.status === 'holiday' && 'This was a school holiday. No attendance required.'}
            {record.status === 'upcoming' && 'This event is upcoming. Attendance not yet recorded.'}
          </Text>
        </View>

        {/* BACK BUTTON */}
        <TouchableOpacity
          style={styles.backToCalBtn}
          onPress={() => router.back()}
        >
          <Text style={styles.backToCalText}>← Back to Calendar</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4FF' },

  // Header
  header: {
    backgroundColor: '#004AC6',
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingTop: 50,
    paddingBottom: 16, paddingHorizontal: 20,
  },
  backBtn: { width: 36, height: 36, justifyContent: 'center' },
  backIcon: { color: '#fff', fontSize: 22, fontWeight: '700' },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },

  scroll: { flex: 1 },

  // Status Banner
  statusBanner: {
    margin: 16, borderRadius: 16,
    padding: 24, alignItems: 'center', gap: 8,
  },
  statusBannerIcon: { fontSize: 48 },
  statusBannerText: {
    fontSize: 22, fontWeight: '800', color: '#fff',
  },

  // Cards
  card: {
    backgroundColor: '#fff', marginHorizontal: 16,
    marginBottom: 10, borderRadius: 12,
    padding: 16, elevation: 1,
  },
  cardLabel: {
    fontSize: 11, color: '#737686',
    fontWeight: '600', marginBottom: 4,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  cardValue: {
    fontSize: 16, color: '#0B1C30', fontWeight: '500',
  },

  // Status
  statusRow: {
    flexDirection: 'row', alignItems: 'center',
    gap: 8, marginBottom: 6,
  },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusValueText: { fontSize: 16, fontWeight: '700' },
  statusDescription: { fontSize: 13, color: '#737686', lineHeight: 20 },

  // Back button
  backToCalBtn: {
    margin: 16, backgroundColor: '#fff',
    borderRadius: 12, padding: 16,
    alignItems: 'center', elevation: 1,
  },
  backToCalText: { color: '#004AC6', fontWeight: '700', fontSize: 14 },

  // Empty
  emptyScreen: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
  },
  emptyText: { fontSize: 14, color: '#737686' },
});