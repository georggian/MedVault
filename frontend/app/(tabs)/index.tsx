import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  ScrollView,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { format, parseISO } from 'date-fns';
import { useLanguage } from '../../src/context/LanguageContext';
import { api, ExamRecord } from '../../src/services/api';
import { colors, spacing, borderRadius, typography, getCategoryColor } from '../../src/constants/theme';

const CATEGORIES = ['blood_tests', 'imaging', 'cardiology', 'prescriptions', 'other'];

export default function TimelineScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  
  const [exams, setExams] = useState<ExamRecord[]>([]);
  const [filteredExams, setFilteredExams] = useState<ExamRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [years, setYears] = useState<string[]>(['2025', '2024']);
  const [selectedYear, setSelectedYear] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  // Initialize with mock data for immediate display
  const initialMockData: ExamRecord[] = [
    {
      id: '1',
      title: 'Blood Test Results',
      category: 'blood_tests',
      exam_date: '2025-07-15',
      doctor: 'Dr. Smith',
      attachments: [],
    },
    {
      id: '2',
      title: 'Chest X-Ray',
      category: 'imaging',
      exam_date: '2025-06-20',
      diagnostic_center: 'City Hospital',
      attachments: [],
    },
  ];
  const [exams, setExams] = useState<ExamRecord[]>(initialMockData);
  const [filteredExams, setFilteredExams] = useState<ExamRecord[]>(initialMockData);

  useEffect(() => {
    loadExams();
  }, []);

  const loadExams = async () => {
    try {
      setLoading(true);
      console.log('Loading exams from API...');
      
      // Add timeout for fetch
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      
      try {
        const examData = await api.getExams();
        clearTimeout(timeoutId);
        console.log('Exams loaded:', examData?.length);
        setExams(examData || []);
        setFilteredExams(examData || []);
        
        // Load years separately to avoid blocking
        api.getExamYears().then(yearData => {
          setYears(yearData || []);
        }).catch(e => console.error('Error loading years:', e));
      } catch (fetchError) {
        clearTimeout(timeoutId);
        console.error('Fetch error:', fetchError);
        setExams([]);
        setFilteredExams([]);
      }
    } catch (error) {
      console.error('Error loading exams:', error);
      setExams([]);
      setFilteredExams([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadExams();
    setRefreshing(false);
  };

  useEffect(() => {
    filterExams();
  }, [searchQuery, selectedCategory, selectedYear, exams]);

  const filterExams = () => {
    let filtered = [...exams];
    
    if (selectedCategory) {
      filtered = filtered.filter(e => e.category === selectedCategory);
    }
    
    if (selectedYear) {
      filtered = filtered.filter(e => e.exam_date?.startsWith(selectedYear));
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(e => 
        e.title?.toLowerCase().includes(query) ||
        e.doctor?.toLowerCase().includes(query) ||
        e.diagnostic_center?.toLowerCase().includes(query) ||
        e.notes?.toLowerCase().includes(query)
      );
    }
    
    setFilteredExams(filtered);
  };

  const clearFilters = () => {
    setSelectedCategory(null);
    setSelectedYear(null);
    setSearchQuery('');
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
      return format(parseISO(dateString), 'MMM d, yyyy');
    } catch {
      return dateString;
    }
  };

  const renderExamCard = ({ item }: { item: ExamRecord }) => (
    <TouchableOpacity
      style={styles.examCard}
      onPress={() => router.push(`/exam/${item.id}`)}
      activeOpacity={0.7}
    >
      <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(item.category) }]}>
        <Ionicons name={getCategoryIcon(item.category) as any} size={20} color={colors.white} />
      </View>
      <View style={styles.examContent}>
        <Text style={styles.examTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.examDate}>{formatDate(item.exam_date)}</Text>
        {item.doctor && (
          <Text style={styles.examDoctor} numberOfLines={1}>
            <Ionicons name="person" size={12} color={colors.textMuted} /> {item.doctor}
          </Text>
        )}
        {item.attachments && item.attachments.length > 0 && (
          <View style={styles.attachmentBadge}>
            <Ionicons name="attach" size={14} color={colors.textSecondary} />
            <Text style={styles.attachmentCount}>{item.attachments.length}</Text>
          </View>
        )}
      </View>
      <Ionicons name="chevron-forward" size={24} color={colors.textMuted} />
    </TouchableOpacity>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconCircle}>
        <Ionicons name="folder-open-outline" size={48} color={colors.textMuted} />
      </View>
      <Text style={styles.emptyTitle}>{t('noExams')}</Text>
      <Text style={styles.emptySubtitle}>{t('addFirstExam')}</Text>
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => router.push('/(tabs)/add')}
      >
        <Ionicons name="add" size={20} color={colors.white} />
        <Text style={styles.addButtonText}>{t('addExam')}</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('timeline')}</Text>
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setShowFilters(!showFilters)}
        >
          <Ionicons
            name={showFilters ? 'options' : 'options-outline'}
            size={24}
            color={selectedCategory || selectedYear ? colors.primary : colors.text}
          />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder={t('searchExams')}
          placeholderTextColor={colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Filters */}
      {showFilters && (
        <View style={styles.filtersContainer}>
          <Text style={styles.filterLabel}>{t('filterByCategory')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
            <TouchableOpacity
              style={[styles.categoryChip, !selectedCategory && styles.categoryChipActive]}
              onPress={() => setSelectedCategory(null)}
            >
              <Text style={[styles.categoryChipText, !selectedCategory && styles.categoryChipTextActive]}>
                {t('all')}
              </Text>
            </TouchableOpacity>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.categoryChip,
                  selectedCategory === cat && styles.categoryChipActive,
                  { borderColor: getCategoryColor(cat) }
                ]}
                onPress={() => setSelectedCategory(selectedCategory === cat ? null : cat)}
              >
                <Ionicons
                  name={getCategoryIcon(cat) as any}
                  size={14}
                  color={selectedCategory === cat ? colors.white : getCategoryColor(cat)}
                />
                <Text
                  style={[
                    styles.categoryChipText,
                    selectedCategory === cat && styles.categoryChipTextActive,
                  ]}
                >
                  {t(cat)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {years.length > 0 && (
            <>
              <Text style={styles.filterLabel}>{t('filterByYear')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.yearScroll}>
                <TouchableOpacity
                  style={[styles.yearChip, !selectedYear && styles.yearChipActive]}
                  onPress={() => setSelectedYear(null)}
                >
                  <Text style={[styles.yearChipText, !selectedYear && styles.yearChipTextActive]}>
                    {t('all')}
                  </Text>
                </TouchableOpacity>
                {years.map((year) => (
                  <TouchableOpacity
                    key={year}
                    style={[styles.yearChip, selectedYear === year && styles.yearChipActive]}
                    onPress={() => setSelectedYear(selectedYear === year ? null : year)}
                  >
                    <Text style={[styles.yearChipText, selectedYear === year && styles.yearChipTextActive]}>
                      {year}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          )}

          {(selectedCategory || selectedYear) && (
            <TouchableOpacity style={styles.clearFiltersButton} onPress={clearFilters}>
              <Ionicons name="close" size={16} color={colors.error} />
              <Text style={styles.clearFiltersText}>Clear filters</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Exam List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredExams}
          renderItem={renderExamCard}
          keyExtractor={(item) => item.id || ''}
          ListEmptyComponent={renderEmpty}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
            />
          }
          contentContainerStyle={styles.listContent}
          style={styles.listContainer}
        />
      )}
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
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.text,
  },
  filterButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    height: 48,
    color: colors.text,
    ...typography.body,
  },
  filtersContainer: {
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  categoryScroll: {
    paddingHorizontal: spacing.lg,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    marginRight: spacing.sm,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryChipText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  categoryChipTextActive: {
    color: colors.white,
  },
  yearScroll: {
    paddingHorizontal: spacing.lg,
  },
  yearChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  yearChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  yearChipText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  yearChipTextActive: {
    color: colors.white,
  },
  clearFiltersButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  clearFiltersText: {
    ...typography.bodySmall,
    color: colors.error,
  },
  listContainer: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
  },
  examCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  categoryBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  examContent: {
    flex: 1,
  },
  examTitle: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
    marginBottom: 2,
  },
  examDate: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  examDoctor: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  attachmentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 4,
  },
  attachmentCount: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xxl * 2,
  },
  emptyIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  emptySubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    gap: spacing.sm,
  },
  addButtonText: {
    ...typography.body,
    color: colors.white,
    fontWeight: '600',
  },
});
