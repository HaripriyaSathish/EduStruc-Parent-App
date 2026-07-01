import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, Alert, ActivityIndicator, Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

const BASE = 'http://192.168.1.6:8000';

export default function EditProfile() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [timezone, setTimezone] = useState('');

  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('access_token').then(async tkn => {
      if (!tkn) { router.replace('/login'); return; }
      setToken(tkn);
      try {
        const res = await fetch(`${BASE}/api/auth/profile/`, {
          headers: { Authorization: `Bearer ${tkn}` },
        });
        const data = await res.json();
        setFullName(data.full_name || '');
        setEmail(data.email || '');
        setPhone(data.phone || '');
        setJobTitle(data.job_title || '');
        setTimezone(data.timezone || '');
        setAvatarUrl(data.avatar_url || null);
      } catch (e) {
        Alert.alert('Error', 'Could not load profile');
      }
      setLoading(false);
    });
  }, []);

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please allow photo access to upload an avatar.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
      await uploadAvatar(result.assets[0].uri);
    }
  };

 const uploadAvatar = async (uri: string) => {
  setUploadingPhoto(true);
  try {
    // Get child ID first
    const childRes = await fetch(`${BASE}/api/students/my-children/`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const children = await childRes.json();
    const child = children[0];

    if (!child) {
      Alert.alert('Error', 'No student linked to your account');
      setUploadingPhoto(false);
      return;
    }

    const formData = new FormData();
    formData.append('avatar', {
      uri,
      name: 'avatar.jpg',
      type: 'image/jpeg',
    } as any);

    const res = await fetch(`${BASE}/api/students/${child.id}/avatar/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const data = await res.json();
    if (res.ok) {
      setAvatarUrl(data.avatar_url);
      Alert.alert('✅ Success', "Student's profile photo updated!");
    } else {
      Alert.alert('Error', data.error || 'Could not upload photo');
    }
  } catch (e) {
    Alert.alert('Error', 'Network error while uploading photo');
  }
  setUploadingPhoto(false);
};

  const handleSave = async () => {
    if (!fullName || !email) {
      Alert.alert('Error', 'Name and email are required');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${BASE}/api/auth/profile/`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          full_name: fullName,
          email,
          phone,
          job_title: jobTitle,
          timezone,
        }),
      });
      if (res.ok) {
        Alert.alert('Success ✅', 'Profile updated successfully', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      } else {
        const data = await res.json();
        Alert.alert('Error', data.detail || 'Could not update profile');
      }
    } catch (e) {
      Alert.alert('Error', 'Network error');
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#004AC6" />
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
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <TouchableOpacity onPress={handleSave} disabled={saving}>
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.saveBtn}>Save</Text>
          }
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* AVATAR */}
        <View style={styles.avatarSection}>
          <TouchableOpacity onPress={pickImage} disabled={uploadingPhoto}>
            <View style={styles.avatarCircle}>
              {avatarUri || avatarUrl ? (
                <Image
                  source={{ uri: avatarUri || avatarUrl || '' }}
                  style={styles.avatarImage}
                />
              ) : (
                <Text style={styles.avatarInitial}>
                  {fullName?.charAt(0) || 'P'}
                </Text>
              )}
              {uploadingPhoto && (
                <View style={styles.avatarLoadingOverlay}>
                  <ActivityIndicator color="#fff" />
                </View>
              )}
            </View>
            <View style={styles.cameraIconBadge}>
              <Text style={styles.cameraIcon}>📷</Text>
            </View>
          </TouchableOpacity>
          <Text style={styles.avatarName}>{fullName}</Text>
          <Text style={styles.avatarRole}>Tap photo to change</Text>
        </View>

        {/* FORM */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Personal Information</Text>

          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Enter full name"
            placeholderTextColor="#C3C6D7"
          />

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="Enter email"
            placeholderTextColor="#C3C6D7"
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.label}>Phone</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="Enter phone number"
            placeholderTextColor="#C3C6D7"
            keyboardType="phone-pad"
          />

          <Text style={styles.label}>Job Title</Text>
          <TextInput
            style={styles.input}
            value={jobTitle}
            onChangeText={setJobTitle}
            placeholder="Enter job title"
            placeholderTextColor="#C3C6D7"
          />

          <Text style={styles.label}>Timezone</Text>
          <TextInput
            style={styles.input}
            value={timezone}
            onChangeText={setTimezone}
            placeholder="e.g. Asia/Kolkata"
            placeholderTextColor="#C3C6D7"
          />
        </View>

        {/* SAVE BUTTON */}
        <TouchableOpacity
          style={styles.saveFullBtn}
          onPress={handleSave}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.saveBtnText}>Save Changes</Text>
          }
        </TouchableOpacity>

        {/* CANCEL */}
        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={() => router.back()}
        >
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4FF' },
  loadingScreen: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
  },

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
  saveBtn: { color: '#fff', fontSize: 15, fontWeight: '700' },

  scroll: { flex: 1 },

  // Avatar Section
  avatarSection: {
    alignItems: 'center', padding: 24, paddingBottom: 8,
  },
  avatarCircle: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: '#004AC6',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 12, borderWidth: 3, borderColor: '#DCE9FF',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 90, height: 90, borderRadius: 45,
  },
  avatarLoadingOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: 45, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center', alignItems: 'center',
  },
  cameraIconBadge: {
    position: 'absolute', bottom: 14, right: -4,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: '#004AC6',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: '#fff',
  },
  cameraIcon: { fontSize: 12 },
  avatarInitial: { fontSize: 36, color: '#fff', fontWeight: '800' },
  avatarName: { fontSize: 18, fontWeight: '700', color: '#0B1C30' },
  avatarRole: { fontSize: 13, color: '#737686', marginTop: 4 },

  // Form
  formCard: {
    backgroundColor: '#fff', margin: 16,
    borderRadius: 16, padding: 20, elevation: 1,
  },
  formTitle: {
    fontSize: 15, fontWeight: '700',
    color: '#0B1C30', marginBottom: 16,
  },
  label: {
    fontSize: 12, fontWeight: '600',
    color: '#737686', marginBottom: 6,
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1, borderColor: '#C3C6D7',
    borderRadius: 10, paddingHorizontal: 14,
    paddingVertical: 12, fontSize: 14,
    color: '#0B1C30', backgroundColor: '#F8F9FF',
    marginBottom: 16,
  },

  // Buttons
  saveFullBtn: {
    backgroundColor: '#004AC6', marginHorizontal: 16,
    borderRadius: 12, paddingVertical: 15,
    alignItems: 'center', marginBottom: 10,
  },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  cancelBtn: {
    backgroundColor: '#fff', marginHorizontal: 16,
    borderRadius: 12, paddingVertical: 15,
    alignItems: 'center', elevation: 1,
  },
  cancelBtnText: { color: '#737686', fontWeight: '600', fontSize: 15 },
});