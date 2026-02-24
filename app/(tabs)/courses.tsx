import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Target, Plus, MapPin, Trash2, Play, ChevronDown, ChevronUp, TrendingUp, Edit } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import colors from '@/constants/colors';
import { useCourses } from '@/providers/CourseProvider';
import { useSessions } from '@/providers/SessionProvider';
import { DifficultyLevel } from '@/types/archery';

export default function CoursesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { courses, deleteCourse } = useCourses();
  const { sessions } = useSessions();
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null);
  const [showDifficultyModal, setShowDifficultyModal] = useState<string | null>(null);
  const [holdTimeDifficulty, setHoldTimeDifficulty] = useState<DifficultyLevel>('intermediate');
  const [beastModeDifficulty, setBeastModeDifficulty] = useState<DifficultyLevel>('intermediate');

  const handleDeleteCourse = (courseId: string, courseName: string) => {
    Alert.alert(
      'Delete Course',
      `Are you sure you want to delete "${courseName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteCourse(courseId),
        },
      ]
    );
  };

  const handleEditCourse = (courseId: string) => {
    router.push({
      pathname: '/create-course',
      params: { courseId },
    });
  };

  const getSessionsForCourse = (courseId: string) => {
    return sessions.filter(s => s.courseId === courseId && s.isCompleted);
  };

  const getCourseStats = useMemo(() => {
    return (courseId: string) => {
      const courseSessions = getSessionsForCourse(courseId);
      if (courseSessions.length === 0) return null;

      const allShots = courseSessions.flatMap(s => s.shots);
      const avgScore = allShots.length > 0 
        ? allShots.reduce((sum, s) => sum + s.score, 0) / allShots.length 
        : 0;

      const targetAverages: { [key: number]: { total: number; count: number } } = {};
      courseSessions.forEach(session => {
        session.shots.forEach(shot => {
          const target = session.targets[shot.targetIndex];
          if (target) {
            if (!targetAverages[target.number]) {
              targetAverages[target.number] = { total: 0, count: 0 };
            }
            targetAverages[target.number].total += shot.score;
            targetAverages[target.number].count += 1;
          }
        });
      });

      return {
        sessionCount: courseSessions.length,
        totalShots: allShots.length,
        avgScore,
        targetAverages,
      };
    };
  }, [sessions]);

  const handleShootCourse = (courseId: string) => {
    setShowDifficultyModal(courseId);
  };

  const handleStartWithDifficulty = (courseId: string) => {
    setShowDifficultyModal(null);
    router.push({
      pathname: '/new-session',
      params: { 
        courseId,
        holdTimeDifficulty,
        beastModeDifficulty,
      },
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          style={styles.createButton}
          onPress={() => router.push('/create-course')}
          activeOpacity={0.8}
        >
          <View style={styles.createIconContainer}>
            <Plus color={colors.accent} size={24} />
          </View>
          <View style={styles.createTextContainer}>
            <Text style={styles.createTitle}>Create New Course</Text>
            <Text style={styles.createSubtitle}>Design your own custom course</Text>
          </View>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Your Courses</Text>

        {courses.map((course) => {
          const stats = getCourseStats(course.id);
          const isExpanded = expandedCourse === course.id;
          
          return (
            <View key={course.id} style={styles.courseCard}>
              <View style={styles.courseHeader}>
                <View style={styles.courseIconContainer}>
                  <Target color={colors.secondary} size={22} />
                </View>
                <View style={styles.courseInfo}>
                  <Text style={styles.courseName}>{course.name}</Text>
                  {course.location && (
                    <View style={styles.locationRow}>
                      <MapPin color={colors.textSecondary} size={12} />
                      <Text style={styles.locationText}>{course.location}</Text>
                    </View>
                  )}
                </View>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => handleEditCourse(course.id)}
                >
                  <Edit color={colors.accent} size={18} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDeleteCourse(course.id, course.name)}
                >
                  <Trash2 color={colors.error} size={18} />
                </TouchableOpacity>
              </View>
              
              <Text style={styles.courseDescription}>{course.description}</Text>
              
              <View style={styles.courseStats}>
                <View style={styles.courseStat}>
                  <Text style={styles.courseStatValue}>{course.targets.length}</Text>
                  <Text style={styles.courseStatLabel}>Targets</Text>
                </View>
                <View style={styles.courseStatDivider} />
                <View style={styles.courseStat}>
                  <Text style={styles.courseStatValue}>
                    {Math.min(...course.targets.map(t => t.distance))}-
                    {Math.max(...course.targets.map(t => t.distance))}
                  </Text>
                  <Text style={styles.courseStatLabel}>Yards</Text>
                </View>
                <View style={styles.courseStatDivider} />
                <View style={styles.courseStat}>
                  <Text style={styles.courseStatValue}>
                    {Math.round(course.targets.reduce((sum, t) => sum + t.distance, 0) / course.targets.length)}
                  </Text>
                  <Text style={styles.courseStatLabel}>Avg Distance</Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.shootCourseButton}
                onPress={() => handleShootCourse(course.id)}
              >
                <Play color={colors.text} size={18} fill={colors.text} />
                <Text style={styles.shootCourseButtonText}>Shoot This Course</Text>
              </TouchableOpacity>

              {stats && (
                <>
                  <TouchableOpacity
                    style={styles.statsToggle}
                    onPress={() => setExpandedCourse(isExpanded ? null : course.id)}
                  >
                    <View style={styles.statsToggleLeft}>
                      <TrendingUp color={colors.accent} size={16} />
                      <Text style={styles.statsToggleText}>
                        {stats.sessionCount} Session{stats.sessionCount !== 1 ? 's' : ''} • Avg: {stats.avgScore.toFixed(1)}
                      </Text>
                    </View>
                    {isExpanded ? (
                      <ChevronUp color={colors.accent} size={18} />
                    ) : (
                      <ChevronDown color={colors.accent} size={18} />
                    )}
                  </TouchableOpacity>

                  {isExpanded && (
                    <View style={styles.expandedStats}>
                      <Text style={styles.expandedStatsTitle}>Per-Target Averages (All Sessions)</Text>
                      <View style={styles.targetAveragesGrid}>
                        {Object.entries(stats.targetAverages)
                          .sort(([a], [b]) => Number(a) - Number(b))
                          .map(([targetNum, data]) => (
                            <View key={targetNum} style={styles.targetAvgItem}>
                              <Text style={styles.targetAvgNumber}>T{targetNum}</Text>
                              <Text style={styles.targetAvgValue}>
                                {(data.total / data.count).toFixed(1)}
                              </Text>
                            </View>
                          ))}
                      </View>
                    </View>
                  )}
                </>
              )}
            </View>
          );
        })}

        {showDifficultyModal && (
          <View style={styles.difficultyModal}>
            <View style={styles.difficultyModalContent}>
              <Text style={styles.difficultyModalTitle}>Select Difficulty</Text>
              
              <View style={styles.difficultySection}>
                <Text style={styles.difficultySectionTitle}>Random Hold Time</Text>
                <View style={styles.difficultyOptions}>
                  <TouchableOpacity
                    style={[
                      styles.difficultyOption,
                      holdTimeDifficulty === 'intermediate' && styles.difficultyOptionActive,
                    ]}
                    onPress={() => setHoldTimeDifficulty('intermediate')}
                  >
                    <Text style={[
                      styles.difficultyOptionText,
                      holdTimeDifficulty === 'intermediate' && styles.difficultyOptionTextActive,
                    ]}>Intermediate</Text>
                    <Text style={styles.difficultyOptionHint}>5-45s (5s steps)</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.difficultyOption,
                      holdTimeDifficulty === 'advanced' && styles.difficultyOptionActive,
                    ]}
                    onPress={() => setHoldTimeDifficulty('advanced')}
                  >
                    <Text style={[
                      styles.difficultyOptionText,
                      holdTimeDifficulty === 'advanced' && styles.difficultyOptionTextActive,
                    ]}>Advanced</Text>
                    <Text style={styles.difficultyOptionHint}>5-120s</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.difficultySection}>
                <Text style={styles.difficultySectionTitle}>Beast Mode Reps</Text>
                <View style={styles.difficultyOptions}>
                  <TouchableOpacity
                    style={[
                      styles.difficultyOption,
                      beastModeDifficulty === 'intermediate' && styles.difficultyOptionActive,
                    ]}
                    onPress={() => setBeastModeDifficulty('intermediate')}
                  >
                    <Text style={[
                      styles.difficultyOptionText,
                      beastModeDifficulty === 'intermediate' && styles.difficultyOptionTextActive,
                    ]}>Intermediate</Text>
                    <Text style={styles.difficultyOptionHint}>1-15 reps</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.difficultyOption,
                      beastModeDifficulty === 'advanced' && styles.difficultyOptionActive,
                    ]}
                    onPress={() => setBeastModeDifficulty('advanced')}
                  >
                    <Text style={[
                      styles.difficultyOptionText,
                      beastModeDifficulty === 'advanced' && styles.difficultyOptionTextActive,
                    ]}>Advanced</Text>
                    <Text style={styles.difficultyOptionHint}>1-25 reps</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.difficultyModalButtons}>
                <TouchableOpacity
                  style={styles.difficultyModalCancel}
                  onPress={() => setShowDifficultyModal(null)}
                >
                  <Text style={styles.difficultyModalCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.difficultyModalStart}
                  onPress={() => handleStartWithDifficulty(showDifficultyModal)}
                >
                  <Play color={colors.text} size={18} fill={colors.text} />
                  <Text style={styles.difficultyModalStartText}>Start</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {courses.length === 0 && (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Target color={colors.textMuted} size={48} />
            </View>
            <Text style={styles.emptyTitle}>No courses yet</Text>
            <Text style={styles.emptySubtitle}>
              Create your first course to get started
            </Text>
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
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  createButton: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 2,
    borderColor: colors.accent + '40',
    borderStyle: 'dashed',
  },
  createIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  createTextContainer: {
    flex: 1,
  },
  createTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 4,
  },
  createSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 16,
  },
  courseCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  courseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  courseIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.secondary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  courseInfo: {
    flex: 1,
  },
  courseName: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 4,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  deleteButton: {
    padding: 8,
  },
  editButton: {
    padding: 8,
    marginRight: 8,
  },
  courseDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
    lineHeight: 20,
  },
  courseStats: {
    flexDirection: 'row',
    backgroundColor: colors.cardLight,
    borderRadius: 12,
    padding: 16,
  },
  courseStat: {
    flex: 1,
    alignItems: 'center',
  },
  courseStatValue: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: colors.accent,
    marginBottom: 4,
  },
  courseStatLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  courseStatDivider: {
    width: 1,
    backgroundColor: colors.border,
    marginHorizontal: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  shootCourseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
  },
  shootCourseButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.text,
  },
  statsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 16,
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statsToggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statsToggleText: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: colors.accent,
  },
  expandedStats: {
    marginTop: 16,
    backgroundColor: colors.cardLight,
    borderRadius: 12,
    padding: 14,
  },
  expandedStatsTitle: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  targetAveragesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  targetAvgItem: {
    backgroundColor: colors.card,
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
    minWidth: 50,
  },
  targetAvgNumber: {
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  targetAvgValue: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.accent,
  },
  difficultyModal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  difficultyModalContent: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 360,
  },
  difficultyModalTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: colors.text,
    textAlign: 'center',
    marginBottom: 24,
  },
  difficultySection: {
    marginBottom: 20,
  },
  difficultySectionTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.textSecondary,
    marginBottom: 10,
  },
  difficultyOptions: {
    flexDirection: 'row',
    gap: 10,
  },
  difficultyOption: {
    flex: 1,
    backgroundColor: colors.cardLight,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.border,
  },
  difficultyOptionActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accent + '15',
  },
  difficultyOptionText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  difficultyOptionTextActive: {
    color: colors.accent,
  },
  difficultyOptionHint: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
  },
  difficultyModalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  difficultyModalCancel: {
    flex: 1,
    backgroundColor: colors.cardLight,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  difficultyModalCancelText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  difficultyModalStart: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  difficultyModalStartText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.text,
  },
});
