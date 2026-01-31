import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  Modal,
  Share,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { format, parseISO } from 'date-fns';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { useLanguage } from '../../src/context/LanguageContext';
import { api, ExamRecord, Attachment } from '../../src/services/api';
import { colors, spacing, borderRadius, typography, getCategoryColor } from '../../src/constants/theme';

export default function ExamDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useLanguage();
  
  const [exam, setExam] = useState<ExamRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    loadExam();
  }, [id]);

  const loadExam = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await api.getExam(id);
      setExam(data);
    } catch (error) {
      console.error('Error loading exam:', error);
      Alert.alert(t('error'), 'Failed to load exam');
    } finally {
      setLoading(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      blood_tests: 'water',
      imaging: 'scan',
      cardiology: 'heart',
      prescriptions: 'document-text',
      other: 'folder',
    };
    return icons[category] || 'folder';
  };

  const formatDate = (dateString: string) => {
    try {
      return format(parseISO(dateString), 'MMMM d, yyyy');
    } catch {
      return dateString;
    }
  };

  const handleDelete = () => {
    Alert.alert(
      t('deleteExam'),
      t('deleteConfirm'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteExam(id!);
              router.back();
            } catch (error) {
              console.error('Error deleting exam:', error);
              Alert.alert(t('error'), 'Failed to delete exam');
            }
          },
        },
      ]
    );
  };

  const handleShare = async () => {
    if (!exam) return;
    
    try {
      setSharing(true);
      
      // Create a text summary
      let shareText = `${exam.title}\n`;
      shareText += `${t('category')}: ${t(exam.category)}\n`;
      shareText += `${t('examDate')}: ${formatDate(exam.exam_date)}\n`;
      if (exam.doctor) shareText += `${t('doctor')}: ${exam.doctor}\n`;
      if (exam.diagnostic_center) shareText += `${t('diagnosticCenter')}: ${exam.diagnostic_center}\n`;
      if (exam.notes) shareText += `${t('notes')}: ${exam.notes}\n`;
      
      // If there are image attachments, share the first one
      if (exam.attachments && exam.attachments.length > 0) {
        const imageAttachment = exam.attachments.find(a => a.file_type === 'image');
        if (imageAttachment && await Sharing.isAvailableAsync()) {
          const fileUri = FileSystem.cacheDirectory + imageAttachment.filename;
          await FileSystem.writeAsStringAsync(fileUri, imageAttachment.data, {
            encoding: FileSystem.EncodingType.Base64,
          });
          await Sharing.shareAsync(fileUri, {
            mimeType: 'image/jpeg',
            dialogTitle: exam.title,
          });
        } else {
          // Fallback to text share
          await Share.share({
            message: shareText,
            title: exam.title,
          });
        }
      } else {
        await Share.share({
          message: shareText,
          title: exam.title,
        });
      }
    } catch (error) {
      console.error('Error sharing:', error);
    } finally {
      setSharing(false);
    }
  };

  const shareAttachment = async (attachment: Attachment) => {
    try {
      if (await Sharing.isAvailableAsync()) {
        const extension = attachment.file_type === 'pdf' ? '.pdf' : '.jpg';
        const filename = attachment.filename.includes('.') 
          ? attachment.filename 
          : attachment.filename + extension;
        const fileUri = FileSystem.cacheDirectory + filename;
        
        await FileSystem.writeAsStringAsync(fileUri, attachment.data, {
          encoding: FileSystem.EncodingType.Base64,
        });
        
        await Sharing.shareAsync(fileUri, {
          mimeType: attachment.file_type === 'pdf' ? 'application/pdf' : 'image/jpeg',
          dialogTitle: attachment.filename,
        });
      }
    } catch (error) {
      console.error('Error sharing attachment:', error);
      Alert.alert(t('error'), 'Failed to share attachment');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!exam) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Exam not found</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>{t('back')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={handleShare}
            disabled={sharing}
          >
            {sharing ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons name="share-outline" size={24} color={colors.primary} />
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerButton} onPress={handleDelete}>
            <Ionicons name="trash-outline" size={24} color={colors.error} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Category Badge */}
        <View style={styles.categoryHeader}>
          <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(exam.category) }]}>
            <Ionicons name={getCategoryIcon(exam.category) as any} size={32} color={colors.white} />
          </View>
          <Text style={styles.categoryText}>{t(exam.category)}</Text>
        </View>

        {/* Title */}
        <Text style={styles.title}>{exam.title}</Text>

        {/* Date */}
        <View style={styles.infoRow}>
          <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
          <Text style={styles.infoText}>{formatDate(exam.exam_date)}</Text>
        </View>

        {/* Doctor */}
        {exam.doctor && (
          <View style={styles.infoRow}>
            <Ionicons name="person-outline" size={20} color={colors.textSecondary} />
            <Text style={styles.infoText}>{exam.doctor}</Text>
          </View>
        )}

        {/* Diagnostic Center */}
        {exam.diagnostic_center && (
          <View style={styles.infoRow}>
            <Ionicons name="business-outline" size={20} color={colors.textSecondary} />
            <Text style={styles.infoText}>{exam.diagnostic_center}</Text>
          </View>
        )}

        {/* Notes */}
        {exam.notes && (
          <View style={styles.notesSection}>
            <Text style={styles.sectionTitle}>{t('notes')}</Text>
            <View style={styles.notesBox}>
              <Text style={styles.notesText}>{exam.notes}</Text>
            </View>
          </View>
        )}

        {/* Attachments */}
        {exam.attachments && exam.attachments.length > 0 && (
          <View style={styles.attachmentsSection}>
            <Text style={styles.sectionTitle}>
              {t('attachments')} ({exam.attachments.length})
            </Text>
            <View style={styles.attachmentGrid}>
              {exam.attachments.map((attachment) => (
                <TouchableOpacity
                  key={attachment.id}
                  style={styles.attachmentCard}
                  onPress={() => {
                    if (attachment.file_type === 'image') {
                      setPreviewImage(attachment.data);
                    } else {
                      shareAttachment(attachment);
                    }
                  }}
                >
                  {attachment.file_type === 'image' ? (
                    <Image
                      source={{ uri: `data:image/jpeg;base64,${attachment.data}` }}
                      style={styles.attachmentImage}
                    />
                  ) : (
                    <View style={styles.pdfPlaceholder}>
                      <Ionicons name="document" size={40} color={colors.primary} />
                      <Text style={styles.pdfText}>PDF</Text>
                    </View>
                  )}
                  <View style={styles.attachmentInfo}>
                    <Text style={styles.attachmentName} numberOfLines={1}>
                      {attachment.filename}
                    </Text>
                    <TouchableOpacity
                      style={styles.shareAttachmentButton}
                      onPress={() => shareAttachment(attachment)}
                    >
                      <Ionicons name="share-outline" size={16} color={colors.primary} />
                      <Text style={styles.shareAttachmentText}>{t('share')}</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Metadata */}
        <View style={styles.metadataSection}>
          {exam.created_at && (
            <Text style={styles.metadataText}>
              Created: {format(new Date(exam.created_at), 'MMM d, yyyy HH:mm')}
            </Text>
          )}
          {exam.updated_at && (
            <Text style={styles.metadataText}>
              Updated: {format(new Date(exam.updated_at), 'MMM d, yyyy HH:mm')}
            </Text>
          )}
        </View>
      </ScrollView>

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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  errorText: {
    ...typography.h3,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  backButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
  },
  backButtonText: {
    ...typography.body,
    color: colors.white,
    fontWeight: '600',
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
  headerActions: {
    flexDirection: 'row',
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  categoryHeader: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  categoryBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  categoryText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  title: {
    ...typography.h1,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  infoText: {
    ...typography.body,
    color: colors.text,
    flex: 1,
  },
  notesSection: {
    marginTop: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.md,
  },
  notesBox: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  notesText: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  attachmentsSection: {
    marginTop: spacing.lg,
  },
  attachmentGrid: {
    gap: spacing.md,
  },
  attachmentCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
  },
  attachmentImage: {
    width: '100%',
    height: 200,
  },
  pdfPlaceholder: {
    width: '100%',
    height: 150,
    backgroundColor: colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pdfText: {
    ...typography.bodySmall,
    color: colors.primary,
    marginTop: spacing.xs,
  },
  attachmentInfo: {
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  attachmentName: {
    ...typography.bodySmall,
    color: colors.text,
    flex: 1,
  },
  shareAttachmentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  shareAttachmentText: {
    ...typography.caption,
    color: colors.primary,
  },
  metadataSection: {
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  metadataText: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: spacing.xs,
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
