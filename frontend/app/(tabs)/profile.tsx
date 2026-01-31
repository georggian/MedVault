import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useLanguage } from '../../src/context/LanguageContext';
import { useAuth } from '../../src/context/AuthContext';
import { api, Profile } from '../../src/services/api';
import { colors, spacing, borderRadius, typography } from '../../src/constants/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const { t, language, setLanguage } = useLanguage();
  const { isPinSet, isBiometricEnabled, isBiometricAvailable, enableBiometric, logout, resetAuth } = useAuth();
  
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  
  const [name, setName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const data = await api.getProfile();
      if (data) {
        setProfile(data);
        setName(data.name || '');
        setDateOfBirth(data.date_of_birth || '');
        setGender(data.gender || '');
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const data = await api.updateProfile({
        name: name.trim() || undefined,
        date_of_birth: dateOfBirth.trim() || undefined,
        gender: gender || undefined,
        language,
      });
      setProfile(data);
      setEditMode(false);
      Alert.alert(t('success'), 'Profile saved');
    } catch (error) {
      console.error('Error saving profile:', error);
      Alert.alert(t('error'), 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleBiometricToggle = async (value: boolean) => {
    await enableBiometric(value);
  };

  const handleLock = () => {
    logout();
    router.replace('/');
  };

  const handleResetSecurity = () => {
    Alert.alert(
      t('confirm'),
      'Reset PIN and biometric settings?',
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('confirm'),
          style: 'destructive',
          onPress: async () => {
            await resetAuth();
            router.replace('/');
          },
        },
      ]
    );
  };

  const renderGenderOption = (value: string, label: string) => (
    <TouchableOpacity
      style={[styles.genderOption, gender === value && styles.genderOptionActive]}
      onPress={() => setGender(value)}
      disabled={!editMode}
    >
      <Text style={[styles.genderText, gender === value && styles.genderTextActive]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('profile')}</Text>
        {editMode ? (
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={() => setEditMode(false)}>
              <Text style={styles.cancelText}>{t('cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.saveText}>{t('save')}</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={() => setEditMode(true)}>
            <Ionicons name="create-outline" size={24} color={colors.primary} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Personal Info Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('personalInfo')}</Text>
          
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{t('name')}</Text>
            <TextInput
              style={[styles.input, !editMode && styles.inputDisabled]}
              placeholder={t('name')}
              placeholderTextColor={colors.textMuted}
              value={name}
              onChangeText={setName}
              editable={editMode}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{t('dateOfBirth')}</Text>
            <TextInput
              style={[styles.input, !editMode && styles.inputDisabled]}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={colors.textMuted}
              value={dateOfBirth}
              onChangeText={setDateOfBirth}
              editable={editMode}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>{t('gender')}</Text>
            <View style={styles.genderOptions}>
              {renderGenderOption('male', t('male'))}
              {renderGenderOption('female', t('female'))}
              {renderGenderOption('other', t('other'))}
            </View>
          </View>
        </View>

        {/* Language Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('language')}</Text>
          <View style={styles.languageOptions}>
            <TouchableOpacity
              style={[styles.languageOption, language === 'en' && styles.languageOptionActive]}
              onPress={() => setLanguage('en')}
            >
              <Text style={styles.languageFlag}>EN</Text>
              <Text style={[styles.languageText, language === 'en' && styles.languageTextActive]}>
                {t('english')}
              </Text>
              {language === 'en' && (
                <Ionicons name="checkmark" size={20} color={colors.primary} />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.languageOption, language === 'el' && styles.languageOptionActive]}
              onPress={() => setLanguage('el')}
            >
              <Text style={styles.languageFlag}>ΕΛ</Text>
              <Text style={[styles.languageText, language === 'el' && styles.languageTextActive]}>
                {t('greek')}
              </Text>
              {language === 'el' && (
                <Ionicons name="checkmark" size={20} color={colors.primary} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Security Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('security')}</Text>
          
          {isBiometricAvailable && (
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Ionicons name="finger-print" size={24} color={colors.primary} />
                <Text style={styles.settingText}>{t('enableBiometric')}</Text>
              </View>
              <Switch
                value={isBiometricEnabled}
                onValueChange={handleBiometricToggle}
                trackColor={{ false: colors.border, true: colors.primaryLight }}
                thumbColor={isBiometricEnabled ? colors.primary : colors.textMuted}
              />
            </View>
          )}

          <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/')}>
            <View style={styles.settingInfo}>
              <Ionicons name="key" size={24} color={colors.primary} />
              <Text style={styles.settingText}>{t('changePin')}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.settingRow} onPress={handleLock}>
            <View style={styles.settingInfo}>
              <Ionicons name="lock-closed" size={24} color={colors.warning} />
              <Text style={styles.settingText}>Lock App</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </TouchableOpacity>

          {isPinSet && (
            <TouchableOpacity style={styles.dangerRow} onPress={handleResetSecurity}>
              <View style={styles.settingInfo}>
                <Ionicons name="trash" size={24} color={colors.error} />
                <Text style={styles.dangerText}>Reset Security Settings</Text>
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* Disclaimer */}
        <View style={styles.disclaimerSection}>
          <Ionicons name="information-circle" size={20} color={colors.textMuted} />
          <Text style={styles.disclaimerText}>{t('disclaimerText')}</Text>
        </View>

        {/* App Info */}
        <View style={styles.appInfo}>
          <Text style={styles.appName}>{t('appName')}</Text>
          <Text style={styles.version}>Version 1.0.0</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.text,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  cancelText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  saveButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  saveText: {
    ...typography.body,
    color: colors.white,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  section: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.md,
  },
  field: {
    marginBottom: spacing.md,
  },
  fieldLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.text,
    ...typography.body,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputDisabled: {
    backgroundColor: colors.surfaceLight,
  },
  genderOptions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  genderOption: {
    flex: 1,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  genderOptionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  genderText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  genderTextActive: {
    color: colors.white,
  },
  languageOptions: {
    gap: spacing.sm,
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  languageOptionActive: {
    borderColor: colors.primary,
  },
  languageFlag: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  languageText: {
    flex: 1,
    ...typography.body,
    color: colors.text,
  },
  languageTextActive: {
    color: colors.primary,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  settingText: {
    ...typography.body,
    color: colors.text,
  },
  dangerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 71, 87, 0.1)',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  dangerText: {
    ...typography.body,
    color: colors.error,
  },
  disclaimerSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.lg,
    gap: spacing.sm,
  },
  disclaimerText: {
    flex: 1,
    ...typography.caption,
    color: colors.textMuted,
  },
  appInfo: {
    alignItems: 'center',
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  appName: {
    ...typography.h3,
    color: colors.textSecondary,
  },
  version: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
