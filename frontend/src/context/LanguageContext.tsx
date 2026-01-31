import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Language = 'en' | 'el';

interface Translations {
  [key: string]: {
    en: string;
    el: string;
  };
}

const translations: Translations = {
  // Common
  appName: { en: 'MedVault', el: 'MedVault' },
  save: { en: 'Save', el: 'Αποθήκευση' },
  cancel: { en: 'Cancel', el: 'Ακύρωση' },
  delete: { en: 'Delete', el: 'Διαγραφή' },
  edit: { en: 'Edit', el: 'Επεξεργασία' },
  search: { en: 'Search', el: 'Αναζήτηση' },
  filter: { en: 'Filter', el: 'Φίλτρο' },
  all: { en: 'All', el: 'Όλα' },
  loading: { en: 'Loading...', el: 'Φόρτωση...' },
  error: { en: 'Error', el: 'Σφάλμα' },
  success: { en: 'Success', el: 'Επιτυχία' },
  confirm: { en: 'Confirm', el: 'Επιβεβαίωση' },
  back: { en: 'Back', el: 'Πίσω' },
  done: { en: 'Done', el: 'Ολοκλήρωση' },
  
  // Navigation
  timeline: { en: 'Timeline', el: 'Χρονολόγιο' },
  addExam: { en: 'Add Exam', el: 'Νέα Εξέταση' },
  profile: { en: 'Profile', el: 'Προφίλ' },
  
  // Auth
  enterPin: { en: 'Enter PIN', el: 'Εισάγετε PIN' },
  setPin: { en: 'Set PIN', el: 'Ορισμός PIN' },
  confirmPin: { en: 'Confirm PIN', el: 'Επιβεβαίωση PIN' },
  pinMismatch: { en: 'PINs do not match', el: 'Τα PIN δεν ταιριάζουν' },
  wrongPin: { en: 'Wrong PIN', el: 'Λάθος PIN' },
  useBiometric: { en: 'Use Biometric', el: 'Χρήση Βιομετρικών' },
  biometricPrompt: { en: 'Authenticate to access MedVault', el: 'Πιστοποιήστε για πρόσβαση στο MedVault' },
  skip: { en: 'Skip', el: 'Παράλειψη' },
  
  // Profile
  personalInfo: { en: 'Personal Information', el: 'Προσωπικά Στοιχεία' },
  name: { en: 'Name', el: 'Όνομα' },
  dateOfBirth: { en: 'Date of Birth', el: 'Ημερομηνία Γέννησης' },
  gender: { en: 'Gender', el: 'Φύλο' },
  male: { en: 'Male', el: 'Άνδρας' },
  female: { en: 'Female', el: 'Γυναίκα' },
  other: { en: 'Other', el: 'Άλλο' },
  language: { en: 'Language', el: 'Γλώσσα' },
  english: { en: 'English', el: 'Αγγλικά' },
  greek: { en: 'Greek', el: 'Ελληνικά' },
  security: { en: 'Security', el: 'Ασφάλεια' },
  changePin: { en: 'Change PIN', el: 'Αλλαγή PIN' },
  enableBiometric: { en: 'Enable Biometric', el: 'Ενεργοποίηση Βιομετρικών' },
  
  // Exam
  examTitle: { en: 'Exam Title', el: 'Τίτλος Εξέτασης' },
  category: { en: 'Category', el: 'Κατηγορία' },
  examDate: { en: 'Exam Date', el: 'Ημερομηνία Εξέτασης' },
  doctor: { en: 'Doctor', el: 'Ιατρός' },
  diagnosticCenter: { en: 'Diagnostic Center', el: 'Διαγνωστικό Κέντρο' },
  notes: { en: 'Notes', el: 'Σημειώσεις' },
  attachments: { en: 'Attachments', el: 'Συνημμένα' },
  addAttachment: { en: 'Add Attachment', el: 'Προσθήκη Συνημμένου' },
  takePhoto: { en: 'Take Photo', el: 'Λήψη Φωτογραφίας' },
  chooseFromGallery: { en: 'Choose from Gallery', el: 'Επιλογή από Συλλογή' },
  scanDocument: { en: 'Scan Document', el: 'Σάρωση Εγγράφου' },
  
  // Categories
  blood_tests: { en: 'Blood Tests', el: 'Εξετάσεις Αίματος' },
  imaging: { en: 'Imaging', el: 'Απεικόνιση' },
  cardiology: { en: 'Cardiology', el: 'Καρδιολογία' },
  prescriptions: { en: 'Prescriptions', el: 'Συνταγές' },
  otherCategory: { en: 'Other', el: 'Άλλο' },
  
  // Timeline
  noExams: { en: 'No exams yet', el: 'Δεν υπάρχουν εξετάσεις' },
  addFirstExam: { en: 'Add your first medical exam', el: 'Προσθέστε την πρώτη σας εξέταση' },
  searchExams: { en: 'Search exams...', el: 'Αναζήτηση εξετάσεων...' },
  filterByCategory: { en: 'Filter by category', el: 'Φίλτρο ανά κατηγορία' },
  filterByYear: { en: 'Filter by year', el: 'Φίλτρο ανά έτος' },
  
  // Exam Detail
  viewAttachment: { en: 'View', el: 'Προβολή' },
  share: { en: 'Share', el: 'Κοινοποίηση' },
  deleteExam: { en: 'Delete Exam', el: 'Διαγραφή Εξέτασης' },
  deleteConfirm: { en: 'Are you sure you want to delete this exam?', el: 'Είστε σίγουροι ότι θέλετε να διαγράψετε αυτή την εξέταση;' },
  
  // Welcome
  welcome: { en: 'Welcome to MedVault', el: 'Καλώς ήρθατε στο MedVault' },
  welcomeSubtitle: { en: 'Your personal medical organizer', el: 'Ο προσωπικός σας οργανωτής υγείας' },
  getStarted: { en: 'Get Started', el: 'Ξεκινήστε' },
  setupSecurity: { en: 'Setup Security', el: 'Ρύθμιση Ασφάλειας' },
  securityDescription: { en: 'Protect your medical data with a PIN or biometric authentication', el: 'Προστατέψτε τα ιατρικά σας δεδομένα με PIN ή βιομετρικά' },
  
  // Disclaimer
  disclaimer: { en: 'Disclaimer', el: 'Αποποίηση Ευθύνης' },
  disclaimerText: { en: 'This app is a personal document organizer. It does not provide medical advice, diagnosis, or treatment.', el: 'Αυτή η εφαρμογή είναι ένας προσωπικός οργανωτής εγγράφων. Δεν παρέχει ιατρικές συμβουλές, διάγνωση ή θεραπεία.' },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    loadLanguage();
  }, []);

  const loadLanguage = async () => {
    try {
      const saved = await AsyncStorage.getItem('medvault_language');
      if (saved === 'en' || saved === 'el') {
        setLanguageState(saved);
      }
    } catch (error) {
      console.error('Error loading language:', error);
    }
  };

  const setLanguage = async (lang: Language) => {
    try {
      await AsyncStorage.setItem('medvault_language', lang);
      setLanguageState(lang);
    } catch (error) {
      console.error('Error saving language:', error);
    }
  };

  const t = (key: string): string => {
    if (translations[key]) {
      return translations[key][language];
    }
    return key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
