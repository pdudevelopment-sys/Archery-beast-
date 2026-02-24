import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Target, Settings, Play, User, ChevronRight, TrendingUp, Calendar, Clock, Activity } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import colors from '@/constants/colors';
import { useNavigation } from '@react-navigation/native';
import { useSettings } from '@/providers/SettingsProvider';
import { useSessions } from '@/providers/SessionProvider';

type TrendFilter = 'last5' | 'last10' | 'last15' | 'last20' | 'last7days' | 'last30days' | 'last90days';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { settings } = useSettings();
  const { sessions, isLoading } = useSessions();
  const [trendFilter, setTrendFilter] = useState<TrendFilter>('last10');

  const completedSessions = sessions.filter((s) => s.isCompleted);
  const shotTotals = completedSessions.reduce(
    (acc, s) => {
      if (s.sessionMode === 'static_line' && s.roundScores) {
        const roundShots = s.roundScores.reduce((sum, r) => sum + r.scores.length, 0);
        const roundScore = s.roundScores.reduce((sum, r) => sum + r.total, 0);
        return { shots: acc.shots + roundShots, score: acc.score + roundScore };
      }
      const sessionScore = s.shots.reduce((sum, shot) => sum + shot.score, 0);
      return { shots: acc.shots + s.shots.length, score: acc.score + sessionScore };
    },
    { shots: 0, score: 0 }
  );
  const avgScore = shotTotals.shots > 0 ? shotTotals.score / shotTotals.shots : 0;
  
  // Calculate total steps from all completed sessions
  const totalSteps = completedSessions.reduce((sum, s) => sum + (s.stepCount || 0), 0);

  // Filter sessions based on selected trend filter
  const getFilteredSessions = () => {
    const sorted = completedSessions.sort((a, b) => (b.endTime || b.startTime) - (a.endTime || a.startTime));
    
    if (trendFilter.includes('days')) {
      const days = parseInt(trendFilter.replace('last', '').replace('days', ''));
      const cutoffTime = Date.now() - (days * 24 * 60 * 60 * 1000);
      return sorted.filter(s => (s.endTime || s.startTime) >= cutoffTime).reverse();
    } else {
      const count = parseInt(trendFilter.replace('last', ''));
      return sorted.slice(0, count).reverse();
    }
  };

  const recentSessions = getFilteredSessions();

  const sessionScores = recentSessions.map(s => {
    if (s.sessionMode === 'static_line' && s.roundScores) {
      const totalScore = s.roundScores.reduce((sum, r) => sum + r.total, 0);
      const totalShots = s.roundScores.reduce((sum, r) => sum + r.scores.length, 0);
      return totalShots > 0 ? totalScore / totalShots : 0;
    }
    const sessionScore = s.shots.reduce((sum, shot) => sum + shot.score, 0);
    return s.shots.length > 0 ? sessionScore / s.shots.length : 0;
  });

  const maxScore = Math.max(...sessionScores, 10);
  const minScore = Math.min(...sessionScores, 0);

  React.useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={styles.headerIcons}>
          <Pressable onPress={() => router.push('/(tabs)/profile')} style={styles.headerAvatarButton}>
            {settings.profileImageUri ? (
              <Image source={{ uri: settings.profileImageUri }} style={styles.headerAvatarImage} />
            ) : (
              <User color={colors.accent} size={20} />
            )}
          </Pressable>
          <Pressable onPress={() => router.push('/(tabs)/settings')} style={styles.headerGearButton}>
            <Settings size={22} color={colors.accent} />
          </Pressable>
        </View>
      ),
    });
  }, [navigation, router, settings.profileImageUri]);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerBlock}>
          <Text style={styles.greeting}>It&apos;s Game Time!</Text>
          <Text style={styles.subtitle}>Track your progress, challenge yourself</Text>
        </View>

        {/* Start New Session CTA */}
        <Pressable 
          style={styles.ctaButton} 
          onPress={() => router.push('/new-session')}
          android_ripple={{ color: 'rgba(255, 255, 255, 0.2)' }}
        >
          <View style={styles.ctaContent}>
            <View style={styles.ctaIconWrap}>
              <Play size={20} color="#070B14" fill="#070B14" />
            </View>
            <View style={styles.ctaTextBlock}>
              <Text style={styles.ctaTitle}>Start New Session</Text>
              <Text style={styles.ctaSubtitle}>Begin tracking your shots</Text>
            </View>
            <View style={styles.ctaArrow}>
              <Text style={styles.ctaArrowText}>→</Text>
            </View>
          </View>
        </Pressable>

        <View style={styles.statsCard}>
          <Text style={styles.sectionTitle}>Stats</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <View style={styles.statIconCircle}>
                <Target size={18} color={colors.textSecondary} />
              </View>
              <Text style={styles.statValue}>{isLoading ? '…' : completedSessions.length}</Text>
              <Text style={styles.statLabel}>Sessions</Text>
            </View>
            <View style={styles.statItem}>
              <View style={styles.statIconCircle}>
                <Target size={18} color={colors.textSecondary} />
              </View>
              <Text style={styles.statValue}>{isLoading ? '…' : shotTotals.shots}</Text>
              <Text style={styles.statLabel}>Total Shots</Text>
            </View>
            <View style={styles.statItem}>
              <View style={styles.statIconCircle}>
                <Target size={18} color={colors.textSecondary} />
              </View>
              <Text style={styles.statValue}>{isLoading ? '…' : avgScore.toFixed(1)}</Text>
              <Text style={styles.statLabel}>Avg Score</Text>
            </View>
            {totalSteps > 0 && (
              <Pressable 
                style={styles.statItem}
                onPress={() => router.push('/step-details')}
              >
                <View style={styles.statIconCircle}>
                  <Activity size={18} color={colors.secondary} />
                </View>
                <Text style={styles.statValue}>{isLoading ? '…' : totalSteps.toLocaleString()}</Text>
                <Text style={styles.statLabel}>Total Steps</Text>
              </Pressable>
            )}
          </View>
        </View>

        {!isLoading && recentSessions.length > 0 && (
          <View style={styles.progressCard}>
            <View style={styles.progressHeader}>
              <TrendingUp size={20} color={colors.accent} />
              <Text style={styles.sectionTitle}>Progress Trend</Text>
            </View>
            
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              style={styles.filterScrollView}
              contentContainerStyle={styles.filterContainer}
            >
              {[
                { key: 'last5', label: 'Last 5' },
                { key: 'last10', label: 'Last 10' },
                { key: 'last15', label: 'Last 15' },
                { key: 'last20', label: 'Last 20' },
                { key: 'last7days', label: '7 Days' },
                { key: 'last30days', label: '30 Days' },
                { key: 'last90days', label: '90 Days' },
              ].map((filter) => (
                <Pressable
                  key={filter.key}
                  onPress={() => setTrendFilter(filter.key as TrendFilter)}
                  style={[
                    styles.filterChip,
                    trendFilter === filter.key && styles.filterChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      trendFilter === filter.key && styles.filterChipTextActive,
                    ]}
                  >
                    {filter.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.chartContainer}>
              {sessionScores.map((score, index) => {
                const heightPercent = maxScore > 0 ? ((score - minScore) / (maxScore - minScore)) * 100 : 0;
                const barHeight = Math.max(heightPercent, 5);
                const session = recentSessions[index];
                
                // Gradient based on improvement from previous session
                let barColor = colors.textMuted; // Default neutral
                
                if (index === 0) {
                  // First bar - use neutral/baseline color
                  barColor = '#64B5F6'; // Light blue - baseline
                } else {
                  const prevScore = sessionScores[index - 1];
                  const scoreDiff = score - prevScore;
                  
                  if (scoreDiff > 1.5) {
                    barColor = '#4CAF50'; // Strong green - significant improvement
                  } else if (scoreDiff > 0.5) {
                    barColor = '#81C784'; // Medium green - good improvement
                  } else if (scoreDiff > 0) {
                    barColor = '#AED581'; // Light green - slight improvement
                  } else if (scoreDiff === 0) {
                    barColor = '#64B5F6'; // Light blue - no change
                  } else if (scoreDiff > -0.5) {
                    barColor = '#FFB74D'; // Light orange - slight decline
                  } else if (scoreDiff > -1.5) {
                    barColor = '#FF8A65'; // Medium orange - moderate decline
                  } else {
                    barColor = '#E57373'; // Red - significant decline
                  }
                }
                
                const barHeightValue = Math.max(barHeight * 1.2, 10);
                
                return (
                  <Pressable 
                    key={index} 
                    style={styles.barWrapper}
                    onPress={() => router.push('/(tabs)/history')}
                  >
                    <View style={styles.barContainer}>
                      <View style={[styles.bar, { height: barHeightValue, backgroundColor: barColor }]} />
                    </View>
                    <Text style={styles.barLabel}>{score.toFixed(1)}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.chartFooter}>
              <Calendar size={14} color={colors.textMuted} />
              <Text style={styles.chartFooterText}>Last {recentSessions.length} sessions</Text>
            </View>
          </View>
        )}

        {!isLoading && recentSessions.length === 0 && completedSessions.length === 0 && (
          <View style={styles.emptyStateCard}>
            <TrendingUp size={28} color={colors.textSecondary} />
            <Text style={styles.emptyStateTitle}>No Sessions Yet</Text>
            <Text style={styles.emptyStateText}>Start a session to see your progress trend here</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
  },
  headerBlock: {
    marginBottom: 20,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: colors.text,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  ctaButton: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    overflow: 'hidden',
  },
  ctaContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ctaIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaTextBlock: {
    flex: 1,
  },
  ctaArrow: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaArrowText: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: '#FFFFFF',
    lineHeight: 32,
  },
  chevronWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  ctaTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.text,
  },
  ctaSubtitle: {
    fontSize: 13,
    color: colors.text,
    opacity: 0.85,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 12,
  },
  statsCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  statItem: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.cardLight,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'flex-start',
    gap: 4,
  },
  statIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  progressCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 120,
    gap: 8,
    marginBottom: 12,
  },
  barWrapper: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  barContainer: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
    backgroundColor: colors.cardLight,
    borderRadius: 4,
  },
  bar: {
    borderRadius: 4,
    width: '100%',
  },
  barLabel: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 4,
  },
  chartFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    justifyContent: 'center',
  },
  chartFooterText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  filterScrollView: {
    marginBottom: 12,
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.cardLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  emptyStateCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 32,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: 12,
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
  },
  emptyStateText: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginRight: 8,
  },
  headerAvatarButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  headerAvatarImage: {
    width: '100%',
    height: '100%',
  },
  headerGearButton: {
    padding: 6,
  },
});
