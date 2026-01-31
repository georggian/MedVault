export const colors = {
  // Primary
  primary: '#2E7D9B',
  primaryLight: '#4A9BBD',
  primaryDark: '#1A5F7A',
  
  // Background
  background: '#0F1419',
  surface: '#1A2129',
  surfaceLight: '#242D38',
  
  // Text
  text: '#FFFFFF',
  textSecondary: '#8899A6',
  textMuted: '#5C6D7E',
  
  // Accent
  accent: '#00D084',
  accentSecondary: '#FFB800',
  
  // Status
  success: '#00D084',
  warning: '#FFB800',
  error: '#FF4757',
  info: '#4A9BBD',
  
  // Category colors
  blood_tests: '#FF6B6B',
  imaging: '#4ECDC4',
  cardiology: '#FF8E72',
  prescriptions: '#95E1D3',
  other: '#B8B8D1',
  
  // Misc
  border: '#2F3B47',
  overlay: 'rgba(0, 0, 0, 0.7)',
  white: '#FFFFFF',
  black: '#000000',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const typography = {
  h1: {
    fontSize: 32,
    fontWeight: '700' as const,
    lineHeight: 40,
  },
  h2: {
    fontSize: 24,
    fontWeight: '600' as const,
    lineHeight: 32,
  },
  h3: {
    fontSize: 20,
    fontWeight: '600' as const,
    lineHeight: 28,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 24,
  },
  bodySmall: {
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
  },
  caption: {
    fontSize: 12,
    fontWeight: '400' as const,
    lineHeight: 16,
  },
};

export const shadows = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
};

export const getCategoryColor = (category: string): string => {
  const categoryColors: Record<string, string> = {
    blood_tests: colors.blood_tests,
    imaging: colors.imaging,
    cardiology: colors.cardiology,
    prescriptions: colors.prescriptions,
    other: colors.other,
  };
  return categoryColors[category] || colors.other;
};
