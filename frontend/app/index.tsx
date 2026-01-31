import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { useLanguage } from '../src/context/LanguageContext';
import { colors, spacing, borderRadius, typography } from '../src/constants/theme';

export default function IndexScreen() {
  const router = useRouter();
  const { isAuthenticated, isFirstLaunch, isPinSet, isBiometricEnabled, isBiometricAvailable, setPin, verifyPin, authenticateWithBiometric, skipSetup } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  
  const [mode, setMode] = useState<'welcome' | 'setPin' | 'confirmPin' | 'enterPin'>('welcome');
  const [pin, setLocalPin] = useState('');
  const [confirmPinValue, setConfirmPinValue] = useState('');
  const [error, setError] = useState('');
  const [fadeAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();

    // Determine initial mode
    if (isAuthenticated) {
      router.replace('/(tabs)');
    } else if (isFirstLaunch) {
      setMode('welcome');
    } else if (isPinSet) {
      setMode('enterPin');
      // Try biometric first if enabled
      if (isBiometricEnabled && isBiometricAvailable) {
        handleBiometricAuth();
      }
    }
  }, [isAuthenticated]);

  const handleBiometricAuth = async () => {
    const success = await authenticateWithBiometric();
    if (success) {
      router.replace('/(tabs)');
    }
  };

  const handlePinInput = (digit: string) => {
    setError('');
    if (mode === 'setPin') {
      if (pin.length < 4) {
        const newPin = pin + digit;
        setLocalPin(newPin);
        if (newPin.length === 4) {
          setMode('confirmPin');
          setLocalPin('');
          setConfirmPinValue(newPin);
        }
      }
    } else if (mode === 'confirmPin') {
      if (pin.length < 4) {
        const newPin = pin + digit;
        setLocalPin(newPin);
        if (newPin.length === 4) {
          if (newPin === confirmPinValue) {
            handleSetPin(newPin);
          } else {
            setError(t('pinMismatch'));
            setLocalPin('');
            setConfirmPinValue('');
            setMode('setPin');
          }
        }
      }
    } else if (mode === 'enterPin') {
      if (pin.length < 4) {
        const newPin = pin + digit;
        setLocalPin(newPin);
        if (newPin.length === 4) {
          handleVerifyPin(newPin);
        }
      }
    }
  };

  const handleBackspace = () => {
    setError('');
    setLocalPin(pin.slice(0, -1));
  };

  const handleSetPin = async (pinValue: string) => {
    const success = await setPin(pinValue);
    if (success) {
      router.replace('/(tabs)');
    } else {
      setError(t('error'));
      setLocalPin('');
    }
  };

  const handleVerifyPin = async (pinValue: string) => {
    const success = await verifyPin(pinValue);
    if (success) {
      router.replace('/(tabs)');
    } else {
      setError(t('wrongPin'));
      setLocalPin('');
    }
  };

  const handleSkip = async () => {
    await skipSetup();
    router.replace('/(tabs)');
  };

  const renderPinDots = () => (
    <View style={styles.pinDotsContainer}>
      {[0, 1, 2, 3].map((i) => (
        <View
          key={i}
          style={[
            styles.pinDot,
            pin.length > i && styles.pinDotFilled,
          ]}
        />
      ))}
    </View>
  );

  const renderNumpad = () => (
    <View style={styles.numpad}>
      {[[1, 2, 3], [4, 5, 6], [7, 8, 9], ['bio', 0, 'del']].map((row, rowIndex) => (
        <View key={rowIndex} style={styles.numpadRow}>
          {row.map((item, colIndex) => {
            if (item === 'bio') {
              return (
                <TouchableOpacity
                  key={colIndex}
                  style={styles.numpadKey}
                  onPress={isBiometricEnabled && isBiometricAvailable && mode === 'enterPin' ? handleBiometricAuth : undefined}
                  disabled={!isBiometricEnabled || !isBiometricAvailable || mode !== 'enterPin'}
                >
                  {isBiometricEnabled && isBiometricAvailable && mode === 'enterPin' ? (
                    <Ionicons name="finger-print" size={28} color={colors.primary} />
                  ) : (
                    <View />
                  )}
                </TouchableOpacity>
              );
            }
            if (item === 'del') {
              return (
                <TouchableOpacity
                  key={colIndex}
                  style={styles.numpadKey}
                  onPress={handleBackspace}
                >
                  <Ionicons name="backspace-outline" size={28} color={colors.text} />
                </TouchableOpacity>
              );
            }
            return (
              <TouchableOpacity
                key={colIndex}
                style={styles.numpadKey}
                onPress={() => handlePinInput(item.toString())}
              >
                <Text style={styles.numpadKeyText}>{item}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );

  if (mode === 'welcome') {
    return (
      <SafeAreaView style={styles.container}>
        <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
          {/* Language Toggle */}
          <View style={styles.languageToggle}>
            <TouchableOpacity
              style={[styles.langButton, language === 'en' && styles.langButtonActive]}
              onPress={() => setLanguage('en')}
            >
              <Text style={[styles.langText, language === 'en' && styles.langTextActive]}>EN</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.langButton, language === 'el' && styles.langButtonActive]}
              onPress={() => setLanguage('el')}
            >
              <Text style={[styles.langText, language === 'el' && styles.langTextActive]}>ΕΛ</Text>
            </TouchableOpacity>
          </View>

          {/* Logo and Welcome */}
          <View style={styles.logoContainer}>
            <View style={styles.logoCircle}>
              <Ionicons name="medical" size={64} color={colors.white} />
            </View>
            <Text style={styles.appName}>{t('appName')}</Text>
            <Text style={styles.subtitle}>{t('welcomeSubtitle')}</Text>
          </View>

          {/* Features */}
          <View style={styles.features}>
            <View style={styles.featureItem}>
              <Ionicons name="shield-checkmark" size={24} color={colors.primary} />
              <Text style={styles.featureText}>{t('securityDescription')}</Text>
            </View>
          </View>

          {/* Disclaimer */}
          <View style={styles.disclaimerBox}>
            <Ionicons name="information-circle" size={20} color={colors.textSecondary} />
            <Text style={styles.disclaimerText}>{t('disclaimerText')}</Text>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => setMode('setPin')}
            >
              <Ionicons name="lock-closed" size={20} color={colors.white} />
              <Text style={styles.primaryButtonText}>{t('setupSecurity')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleSkip}
            >
              <Text style={styles.secondaryButtonText}>{t('skip')}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </SafeAreaView>
    );
  }

  // PIN Entry/Setup Screen
  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.pinContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.pinHeader}>
          {mode !== 'enterPin' && (
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => {
                setLocalPin('');
                setConfirmPinValue('');
                setError('');
                setMode('welcome');
              }}
            >
              <Ionicons name="arrow-back" size={24} color={colors.text} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.pinContent}>
          <View style={styles.pinIconCircle}>
            <Ionicons
              name={mode === 'enterPin' ? 'lock-closed' : 'key'}
              size={40}
              color={colors.white}
            />
          </View>
          
          <Text style={styles.pinTitle}>
            {mode === 'setPin' ? t('setPin') : mode === 'confirmPin' ? t('confirmPin') : t('enterPin')}
          </Text>

          {renderPinDots()}

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>

        {renderNumpad()}

        {mode === 'enterPin' && (
          <TouchableOpacity
            style={styles.skipLink}
            onPress={handleSkip}
          >
            <Text style={styles.skipLinkText}>{t('skip')}</Text>
          </TouchableOpacity>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    justifyContent: 'space-between',
    paddingVertical: spacing.xl,
  },
  languageToggle: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  langButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surface,
  },
  langButtonActive: {
    backgroundColor: colors.primary,
  },
  langText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  langTextActive: {
    color: colors.white,
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: spacing.xxl,
  },
  logoCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  appName: {
    ...typography.h1,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  features: {
    gap: spacing.md,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    gap: spacing.md,
  },
  featureText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    flex: 1,
  },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surfaceLight,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    gap: spacing.sm,
  },
  disclaimerText: {
    ...typography.caption,
    color: colors.textMuted,
    flex: 1,
  },
  actions: {
    gap: spacing.md,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    gap: spacing.sm,
  },
  primaryButtonText: {
    ...typography.body,
    color: colors.white,
    fontWeight: '600',
  },
  secondaryButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  secondaryButtonText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  // PIN Screen Styles
  pinContainer: {
    flex: 1,
  },
  pinHeader: {
    height: 60,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  pinIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  pinTitle: {
    ...typography.h2,
    color: colors.text,
    marginBottom: spacing.xl,
  },
  pinDotsContainer: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: 'transparent',
  },
  pinDotFilled: {
    backgroundColor: colors.primary,
  },
  errorText: {
    ...typography.bodySmall,
    color: colors.error,
    marginTop: spacing.md,
  },
  numpad: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  numpadRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: spacing.md,
  },
  numpadKey: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  numpadKeyText: {
    ...typography.h2,
    color: colors.text,
  },
  skipLink: {
    alignItems: 'center',
    paddingBottom: spacing.lg,
  },
  skipLinkText: {
    ...typography.body,
    color: colors.textSecondary,
  },
});
