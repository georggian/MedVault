import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Secure storage abstraction that falls back to AsyncStorage on web
const secureStorage = {
  getItemAsync: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      return AsyncStorage.getItem(key);
    }
    return SecureStore.getItemAsync(key);
  },
  setItemAsync: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      return AsyncStorage.setItem(key, value);
    }
    return SecureStore.setItemAsync(key, value);
  },
  deleteItemAsync: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      return AsyncStorage.removeItem(key);
    }
    return SecureStore.deleteItemAsync(key);
  },
};

interface AuthContextType {
  isAuthenticated: boolean;
  isFirstLaunch: boolean;
  isPinSet: boolean;
  isBiometricEnabled: boolean;
  isBiometricAvailable: boolean;
  setPin: (pin: string) => Promise<boolean>;
  verifyPin: (pin: string) => Promise<boolean>;
  authenticateWithBiometric: () => Promise<boolean>;
  enableBiometric: (enabled: boolean) => Promise<void>;
  logout: () => void;
  authenticate: () => void;
  skipSetup: () => Promise<void>;
  resetAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isFirstLaunch, setIsFirstLaunch] = useState(true);
  const [isPinSet, setIsPinSet] = useState(false);
  const [isBiometricEnabled, setIsBiometricEnabled] = useState(false);
  const [isBiometricAvailable, setIsBiometricAvailable] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      // Check biometric availability
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setIsBiometricAvailable(compatible && enrolled);

      // Check if first launch
      const hasLaunched = await AsyncStorage.getItem('medvault_has_launched');
      setIsFirstLaunch(hasLaunched !== 'true');

      // Check if PIN is set
      const pin = await secureStorage.getItemAsync('medvault_pin');
      setIsPinSet(!!pin);

      // Check biometric preference
      const biometricPref = await AsyncStorage.getItem('medvault_biometric_enabled');
      setIsBiometricEnabled(biometricPref === 'true');

      // If no security is set, authenticate automatically
      if (!pin && hasLaunched === 'true') {
        setIsAuthenticated(true);
      }
    } catch (error) {
      console.error('Error initializing auth:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const setPin = async (pin: string): Promise<boolean> => {
    try {
      await secureStorage.setItemAsync('medvault_pin', pin);
      setIsPinSet(true);
      setIsAuthenticated(true);
      await AsyncStorage.setItem('medvault_has_launched', 'true');
      setIsFirstLaunch(false);
      return true;
    } catch (error) {
      console.error('Error setting PIN:', error);
      return false;
    }
  };

  const verifyPin = async (pin: string): Promise<boolean> => {
    try {
      const storedPin = await secureStorage.getItemAsync('medvault_pin');
      if (storedPin === pin) {
        setIsAuthenticated(true);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error verifying PIN:', error);
      return false;
    }
  };

  const authenticateWithBiometric = async (): Promise<boolean> => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to access MedVault',
        fallbackLabel: 'Use PIN',
        disableDeviceFallback: true,
      });
      
      if (result.success) {
        setIsAuthenticated(true);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Biometric auth error:', error);
      return false;
    }
  };

  const enableBiometric = async (enabled: boolean): Promise<void> => {
    try {
      await AsyncStorage.setItem('medvault_biometric_enabled', enabled ? 'true' : 'false');
      setIsBiometricEnabled(enabled);
    } catch (error) {
      console.error('Error setting biometric preference:', error);
    }
  };

  const logout = () => {
    setIsAuthenticated(false);
  };

  const authenticate = () => {
    setIsAuthenticated(true);
  };

  const skipSetup = async (): Promise<void> => {
    try {
      await AsyncStorage.setItem('medvault_has_launched', 'true');
      setIsFirstLaunch(false);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('Error skipping setup:', error);
    }
  };

  const resetAuth = async (): Promise<void> => {
    try {
      await secureStorage.deleteItemAsync('medvault_pin');
      await AsyncStorage.removeItem('medvault_biometric_enabled');
      setIsPinSet(false);
      setIsBiometricEnabled(false);
    } catch (error) {
      console.error('Error resetting auth:', error);
    }
  };

  if (isLoading) {
    return null;
  }

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isFirstLaunch,
        isPinSet,
        isBiometricEnabled,
        isBiometricAvailable,
        setPin,
        verifyPin,
        authenticateWithBiometric,
        enableBiometric,
        logout,
        authenticate,
        skipSetup,
        resetAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
