import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
  Image,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { format } from 'date-fns';
import { useLanguage } from '../../src/context/LanguageContext';
import { api, Attachment } from '../../src/services/api';
import { colors, spacing, borderRadius, typography, getCategoryColor } from '../../src/constants/theme';

const CATEGORIES = [
  { id: 'blood_tests', icon: 'water' },
  { id: 'imaging', icon: 'scan' },
  { id: 'cardiology', icon: 'heart' },
  { id: 'prescriptions', icon: 'document-text' },
  { id: 'other', icon: 'folder' },
];

interface AttachmentItem {
  id: string;
  filename: string;
  file_type: string;
  data: string;
  uri?: string;
}

export default function AddExamScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('other');
  const [examDate, setExamDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [doctor, setDoctor] = useState('');
  const [diagnosticCenter, setDiagnosticCenter] = useState('');
  const [notes, setNotes] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showAttachmentModal, setShowAttachmentModal] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert(t('error'), 'Please enter a title');
      return;
    }

    try {
      setLoading(true);
      
      const examData = {
        title: title.trim(),
        category,
        exam_date: examDate,
        doctor: doctor.trim() || undefined,
        diagnostic_center: diagnosticCenter.trim() || undefined,
        notes: notes.trim() || undefined,
        attachments: attachments.map(att => ({
          filename: att.filename,
          file_type: att.file_type,
          data: att.data,
        })),
      };

      await api.createExam(examData);
      
      Alert.alert(t('success'), 'Exam saved successfully', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error) {
      console.error('Error saving exam:', error);
      Alert.alert(t('error'), 'Failed to save exam');
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async (useCamera: boolean) => {
    try {
      const permissionResult = useCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        Alert.alert(t('error'), 'Permission required');
        return;
      }

      const result = useCamera
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.8,
            base64: true,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.8,
            base64: true,
          });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const filename = asset.uri.split('/').pop() || `image_${Date.now()}.jpg`;
        
        const newAttachment: AttachmentItem = {
          id: `temp_${Date.now()}`,
          filename,
          file_type: 'image',
          data: asset.base64 || '',
          uri: asset.uri,
        };
        
        setAttachments([...attachments, newAttachment]);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert(t('error'), 'Failed to pick image');
    }
    setShowAttachmentModal(false);
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const base64 = await FileSystem.readAsStringAsync(asset.uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        
        const fileType = asset.mimeType?.includes('pdf') ? 'pdf' : 'image';
        
        const newAttachment: AttachmentItem = {
          id: `temp_${Date.now()}`,
          filename: asset.name,
          file_type: fileType,
          data: base64,
          uri: asset.uri,
        };
        
        setAttachments([...attachments, newAttachment]);
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert(t('error'), 'Failed to pick document');
    }
    setShowAttachmentModal(false);
  };

  const removeAttachment = (id: string) => {
    setAttachments(attachments.filter(att => att.id !== id));
  };

  const openScanner = () => {
    setShowAttachmentModal(false);
    router.push('/camera');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={() => router.back()}>
          <Ionicons name="close" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('addExam')}</Text>
        <TouchableOpacity
          style={[styles.saveButton, loading && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.saveButtonText}>{t('save')}</Text>
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAwareScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>{t('examTitle')} *</Text>
          <TextInput
            style={styles.input}
            placeholder={t('examTitle')}
            placeholderTextColor={colors.textMuted}
            value={title}
            onChangeText={setTitle}
          />
        </View>

        {/* Category */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>{t('category')}</Text>
          <View style={styles.categoryGrid}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryItem,
                  category === cat.id && styles.categoryItemActive,
                  { borderColor: getCategoryColor(cat.id) }
                ]}
                onPress={() => setCategory(cat.id)}
              >
                <Ionicons
                  name={cat.icon as any}
                  size={24}
                  color={category === cat.id ? colors.white : getCategoryColor(cat.id)}
                />
                <Text
                  style={[
                    styles.categoryText,
                    category === cat.id && styles.categoryTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {t(cat.id)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Date */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>{t('examDate')}</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textMuted}
            value={examDate}
            onChangeText={setExamDate}
          />
        </View>

        {/* Doctor */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>{t('doctor')}</Text>
          <TextInput
            style={styles.input}
            placeholder={t('doctor')}
            placeholderTextColor={colors.textMuted}
            value={doctor}
            onChangeText={setDoctor}
          />
        </View>

        {/* Diagnostic Center */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>{t('diagnosticCenter')}</Text>
          <TextInput
            style={styles.input}
            placeholder={t('diagnosticCenter')}
            placeholderTextColor={colors.textMuted}
            value={diagnosticCenter}
            onChangeText={setDiagnosticCenter}
          />
        </View>

        {/* Notes */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>{t('notes')}</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder={t('notes')}
            placeholderTextColor={colors.textMuted}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        {/* Attachments */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>{t('attachments')}</Text>
          
          {attachments.length > 0 && (
            <View style={styles.attachmentList}>
              {attachments.map((att) => (
                <View key={att.id} style={styles.attachmentItem}>
                  {att.file_type === 'image' && att.uri ? (
                    <TouchableOpacity onPress={() => setPreviewImage(att.data)}>
                      <Image
                        source={{ uri: att.uri }}
                        style={styles.attachmentThumb}
                      />
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.attachmentIcon}>
                      <Ionicons name="document" size={24} color={colors.primary} />
                    </View>
                  )}
                  <Text style={styles.attachmentName} numberOfLines={1}>
                    {att.filename}
                  </Text>
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => removeAttachment(att.id)}
                  >
                    <Ionicons name="close-circle" size={24} color={colors.error} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          <TouchableOpacity
            style={styles.addAttachmentButton}
            onPress={() => setShowAttachmentModal(true)}
          >
            <Ionicons name="add" size={24} color={colors.primary} />
            <Text style={styles.addAttachmentText}>{t('addAttachment')}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAwareScrollView>

      {/* Attachment Modal */}
      <Modal
        visible={showAttachmentModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAttachmentModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('addAttachment')}</Text>
              <TouchableOpacity onPress={() => setShowAttachmentModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <TouchableOpacity style={styles.modalOption} onPress={() => pickImage(true)}>
              <View style={[styles.modalOptionIcon, { backgroundColor: colors.primary }]}>
                <Ionicons name="camera" size={24} color={colors.white} />
              </View>
              <Text style={styles.modalOptionText}>{t('takePhoto')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.modalOption} onPress={openScanner}>
              <View style={[styles.modalOptionIcon, { backgroundColor: colors.accent }]}>
                <Ionicons name="scan" size={24} color={colors.white} />
              </View>
              <Text style={styles.modalOptionText}>{t('scanDocument')}</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.modalOption} onPress={() => pickImage(false)}>
              <View style={[styles.modalOptionIcon, { backgroundColor: colors.imaging }]}>
                <Ionicons name="images" size={24} color={colors.white} />
              </View>
              <Text style={styles.modalOptionText}>{t('chooseFromGallery')}</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.modalOption} onPress={pickDocument}>
              <View style={[styles.modalOptionIcon, { backgroundColor: colors.prescriptions }]}>
                <Ionicons name="document" size={24} color={colors.white} />
              </View>
              <Text style={styles.modalOptionText}>PDF</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Image Preview Modal */}
      <Modal
        visible={!!previewImage}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewImage(null)}
      >
        <View style={styles.previewOverlay}>
          <TouchableOpacity
            style={styles.previewClose}
            onPress={() => setPreviewImage(null)}
          >
            <Ionicons name="close" size={32} color={colors.white} />
          </TouchableOpacity>
          {previewImage && (
            <Image
              source={{ uri: `data:image/jpeg;base64,${previewImage}` }}
              style={styles.previewImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text,
  },
  saveButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    ...typography.body,
    color: colors.white,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: spacing.lg,
  },
  inputGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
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
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryItem: {
    width: '30%',
    aspectRatio: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    padding: spacing.sm,
  },
  categoryItemActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  categoryTextActive: {
    color: colors.white,
  },
  attachmentList: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  attachmentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  attachmentThumb: {
    width: 50,
    height: 50,
    borderRadius: borderRadius.sm,
  },
  attachmentIcon: {
    width: 50,
    height: 50,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  attachmentName: {
    flex: 1,
    ...typography.bodySmall,
    color: colors.text,
  },
  removeButton: {
    padding: spacing.xs,
  },
  addAttachmentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    gap: spacing.sm,
  },
  addAttachmentText: {
    ...typography.body,
    color: colors.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.text,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  modalOptionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalOptionText: {
    ...typography.body,
    color: colors.text,
  },
  previewOverlay: {
    flex: 1,
    backgroundColor: colors.black,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewClose: {
    position: 'absolute',
    top: 60,
    right: 20,
    zIndex: 1,
  },
  previewImage: {
    width: '100%',
    height: '80%',
  },
});
