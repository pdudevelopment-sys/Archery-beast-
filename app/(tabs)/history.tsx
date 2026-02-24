import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { Target, Calendar, Users, Trash2, Flame, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Clock, Crosshair } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import colors from '@/constants/colors';
import { useSessions } from '@/providers/SessionProvider';
import { useSettings } from '@/providers/SettingsProvider';
import { getScoreColor, Shooter, getVegasScoreValue } from '@/types/archery';

type ViewMode = 'list' | 'calendar';

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { sessions, deleteSession, getSessionStats } = useSessions();
  const { settings } = useSettings();

  const getShooterPhoto = (shooter: Shooter): string | undefined => {
    if (shooter.isOwner) {
      return settings.profileImageUri;
    }
    return shooter.photoUri;
  };
  const [expandedSession, setExpandedSession] = useState<string | null>(null);
  const [expandedTarget, setExpandedTarget] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('calendar');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());

  const completedSessions = sessions.filter(s => s.isCompleted).reverse();

  const handleDeleteSession = (sessionId: string) => {
    Alert.alert(
      'Delete Session',
      'Are you sure you want to delete this session?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteSession(sessionId),
        },
      ]
    );
  };

  const formatDuration = (start: number, end?: number) => {
    if (!end) return '--';
    const duration = Math.round((end - start) / 60000);
    if (duration < 60) return `${duration}m`;
    return `${Math.floor(duration / 60)}h ${duration % 60}m`;
  };

  const sessionsOnSelectedDate = useMemo(() => {
    return completedSessions.filter(session => {
      const sessionDate = new Date(session.startTime);
      return (
        sessionDate.getDate() === selectedDate.getDate() &&
        sessionDate.getMonth() === selectedDate.getMonth() &&
        sessionDate.getFullYear() === selectedDate.getFullYear()
      );
    });
  }, [completedSessions, selectedDate]);

  const datesWithSessions = useMemo(() => {
    const dates = new Set<string>();
    completedSessions.forEach(session => {
      const d = new Date(session.startTime);
      dates.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
    });
    return dates;
  }, [completedSessions]);

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay();
    return { daysInMonth, startingDay };
  };

  const renderCalendar = () => {
    const { daysInMonth, startingDay } = getDaysInMonth(currentMonth);
    const days = [];
    const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 0; i < startingDay; i++) {
      days.push(<View key={`empty-${i}`} style={styles.calendarDay} />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${currentMonth.getFullYear()}-${currentMonth.getMonth()}-${day}`;
      const hasSession = datesWithSessions.has(dateKey);
      const isSelected =
        selectedDate.getDate() === day &&
        selectedDate.getMonth() === currentMonth.getMonth() &&
        selectedDate.getFullYear() === currentMonth.getFullYear();
      const isToday =
        new Date().getDate() === day &&
        new Date().getMonth() === currentMonth.getMonth() &&
        new Date().getFullYear() === currentMonth.getFullYear();

      days.push(
        <TouchableOpacity
          key={day}
          style={[
            styles.calendarDay,
            isSelected && styles.calendarDaySelected,
            isToday && !isSelected && styles.calendarDayToday,
          ]}
          onPress={() => setSelectedDate(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day))}
        >
          <Text
            style={[
              styles.calendarDayText,
              isSelected && styles.calendarDayTextSelected,
              isToday && !isSelected && styles.calendarDayTextToday,
            ]}
          >
            {day}
          </Text>
          {hasSession && (
            <View style={[styles.sessionDot, isSelected && styles.sessionDotSelected]} />
          )}
        </TouchableOpacity>
      );
    }

    return (
      <View style={styles.calendarContainer}>
        <View style={styles.calendarHeader}>
          <TouchableOpacity
            style={styles.calendarNavButton}
            onPress={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
          >
            <ChevronLeft color={colors.text} size={24} />
          </TouchableOpacity>
          <Text style={styles.calendarMonthText}>
            {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </Text>
          <TouchableOpacity
            style={styles.calendarNavButton}
            onPress={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
          >
            <ChevronRight color={colors.text} size={24} />
          </TouchableOpacity>
        </View>
        <View style={styles.calendarWeekDays}>
          {weekDays.map(day => (
            <Text key={day} style={styles.calendarWeekDayText}>{day}</Text>
          ))}
        </View>
        <View style={styles.calendarGrid}>{days}</View>
      </View>
    );
  };

  const renderStaticLineDetailedResults = (session: typeof completedSessions[0]) => {
    if (!session.roundScores || session.roundScores.length === 0) {
      return (
        <View style={styles.detailedResults}>
          <Text style={styles.detailedResultsTitle}>No round data available</Text>
        </View>
      );
    }

    const totalRounds = session.staticLineConfig?.totalRounds ?? 0;
    const isVegas = session.staticLineConfig?.isVegas ?? false;

    const getRoundAverages = (roundNum: number) => {
      const roundScores = session.roundScores?.filter(rs => rs.roundNumber === roundNum) ?? [];
      const allScores = roundScores.flatMap(rs => rs.scores);
      if (allScores.length === 0) return 0;
      const total = allScores.reduce<number>((sum, s) => sum + getVegasScoreValue(s), 0);
      return total / allScores.length;
    };

    return (
      <View style={styles.detailedResults}>
        <Text style={styles.detailedResultsTitle}>Round-by-Round Breakdown</Text>
        {Array.from({ length: totalRounds }).map((_, idx) => {
          const roundNum = idx + 1;
          const roundAvg = getRoundAverages(roundNum);
          
          return (
            <View key={roundNum} style={styles.targetResultCard}>
              <View style={styles.targetResultHeader}>
                <Crosshair color={colors.accent} size={16} />
                <Text style={styles.targetResultNumber}>Round {roundNum}</Text>
                <View style={styles.roundAvgBadge}>
                  <Text style={styles.roundAvgText}>Avg: {roundAvg.toFixed(1)}</Text>
                </View>
              </View>
              {session.shooters.map(shooter => {
                const shooterRound = session.roundScores?.find(
                  rs => rs.roundNumber === roundNum && rs.shooterId === shooter.id
                );
                const scores = shooterRound?.scores ?? [];
                const total = shooterRound?.total ?? 0;
                
                return (
                  <View key={shooter.id} style={styles.shooterScoreRow}>
                    <View style={styles.shooterScoreInfo}>
                      {getShooterPhoto(shooter) ? (
                        <Image source={{ uri: getShooterPhoto(shooter) }} style={styles.shooterScoreDotAvatar} />
                      ) : (
                        <View style={[styles.shooterDot, { backgroundColor: shooter.color }]} />
                      )}
                      <Text style={styles.shooterScoreName}>{shooter.name}</Text>
                    </View>
                    <View style={styles.scoresContainer}>
                      {scores.map((score, scoreIdx) => {
                        const numScore = getVegasScoreValue(score);
                        return (
                          <View
                            key={scoreIdx}
                            style={[styles.scoreBadge, { backgroundColor: getScoreColor(numScore) + '30' }]}
                          >
                            <Text style={[styles.scoreBadgeText, { color: getScoreColor(numScore) }]}>
                              {score === 'X' ? 'X' : score}
                            </Text>
                          </View>
                        );
                      })}
                      {scores.length > 0 && (
                        <Text style={styles.shooterTotalScore}>= {total}</Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          );
        })}
      </View>
    );
  };

  const renderDetailedResults = (session: typeof completedSessions[0]) => {
    if (session.sessionMode === 'static_line') {
      return renderStaticLineDetailedResults(session);
    }

    const targetScores: { [targetNum: number]: { [shooterName: string]: { score: number; holdTime: number; beastMode?: string }[] } } = {};
    
    session.shots.forEach(shot => {
      const shooter = session.shooters.find(s => s.id === shot.shooterId);
      const target = session.targets[shot.targetIndex];
      if (shooter && target) {
        if (!targetScores[target.number]) {
          targetScores[target.number] = {};
        }
        if (!targetScores[target.number][shooter.name]) {
          targetScores[target.number][shooter.name] = [];
        }
        targetScores[target.number][shooter.name].push({
          score: shot.score,
          holdTime: shot.holdTime,
          beastMode: shot.beastModeExercise,
        });
      }
    });

    const targetNumbers = Object.keys(targetScores).map(Number).sort((a, b) => a - b);
    const isExpandedTarget = (targetNum: number) => expandedTarget === `${session.id}-${targetNum}`;

    return (
      <View style={styles.detailedResults}>
        <Text style={styles.detailedResultsTitle}>Detailed Scores</Text>
        {targetNumbers.map(targetNum => (
          <TouchableOpacity 
            key={targetNum} 
            style={styles.targetResultCard}
            onPress={() => setExpandedTarget(isExpandedTarget(targetNum) ? null : `${session.id}-${targetNum}`)}
          >
            <View style={styles.targetResultHeader}>
              <Target color={colors.accent} size={16} />
              <Text style={styles.targetResultNumber}>Target {targetNum}</Text>
              <ChevronDown 
                color={colors.textSecondary} 
                size={16}
                style={[styles.expandIcon, isExpandedTarget(targetNum) && styles.expandIconOpen]}
              />
            </View>
            {isExpandedTarget(targetNum) && (
              <View style={styles.targetDetailsExpanded}>
                {session.shooters.map(shooter => {
                  const shotsData = targetScores[targetNum]?.[shooter.name] || [];
                  const total = shotsData.reduce((sum, s) => sum + s.score, 0);
                  return (
                    <View key={shooter.id} style={styles.shooterDetailedRow}>
                      <View style={styles.shooterScoreInfo}>
                        {getShooterPhoto(shooter) ? (
                          <Image source={{ uri: getShooterPhoto(shooter) }} style={styles.shooterScoreDotAvatar} />
                        ) : (
                          <View style={[styles.shooterDot, { backgroundColor: shooter.color }]} />
                        )}
                        <Text style={styles.shooterScoreName}>{shooter.name}</Text>
                      </View>
                      <View style={styles.shotDetailsContainer}>
                        {shotsData.map((shotData, idx) => (
                          <View key={idx} style={styles.shotDetailItem}>
                            <View style={[styles.scoreBadge, { backgroundColor: getScoreColor(shotData.score) + '30' }]}>
                              <Text style={[styles.scoreBadgeText, { color: getScoreColor(shotData.score) }]}>
                                {shotData.score}
                              </Text>
                            </View>
                            {shotData.holdTime > 0 && (
                              <Text style={styles.holdTimeText}>{shotData.holdTime.toFixed(1)}s</Text>
                            )}
                            {shotData.beastMode && (
                              <Text style={styles.beastModeText}>{shotData.beastMode}</Text>
                            )}
                          </View>
                        ))}
                        {shotsData.length > 0 && (
                          <Text style={styles.shooterTotalScore}>= {total}</Text>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderSessionCard = (session: typeof completedSessions[0]) => {
    const stats = getSessionStats(session);
    const sessionDate = new Date(session.startTime);
    const totalScore = stats.reduce((sum, s) => sum + s.totalScore, 0);
    const isExpanded = expandedSession === session.id;
    const sessionTime = sessionDate.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
    
    const isStaticLine = session.sessionMode === 'static_line';
    const isVegas = session.staticLineConfig?.isVegas ?? false;
    const totalRounds = session.staticLineConfig?.totalRounds ?? 0;
    const totalShots = isStaticLine 
      ? (session.roundScores?.reduce((sum, rs) => sum + rs.scores.length, 0) ?? 0)
      : session.shots.length;
    const avgPerShot = totalShots > 0 ? (totalScore / totalShots).toFixed(1) : '0';

    return (
      <View key={session.id} style={styles.sessionCard}>
        <View style={styles.sessionHeader}>
          <View style={[styles.sessionIconContainer, isStaticLine && styles.staticLineIcon]}>
            {isStaticLine ? (
              <Crosshair color={isVegas ? colors.warning : colors.secondary} size={20} />
            ) : (
              <Target color={colors.secondary} size={20} />
            )}
          </View>
          <View style={styles.sessionInfo}>
            <Text style={styles.sessionName}>{session.courseName}</Text>
            <View style={styles.sessionMeta}>
              <Calendar color={colors.textSecondary} size={12} />
              <Text style={styles.sessionMetaText}>
                {sessionDate.toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })} at {sessionTime}
              </Text>
              <Text style={styles.sessionMetaDot}>•</Text>
              <Text style={styles.sessionMetaText}>
                {formatDuration(session.startTime, session.endTime)}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDeleteSession(session.id)}
          >
            <Trash2 color={colors.error} size={18} />
          </TouchableOpacity>
        </View>

        <View style={styles.sessionBadges}>
          <View style={styles.badge}>
            <Users color={colors.textSecondary} size={12} />
            <Text style={styles.badgeText}>
              {session.shooters.length} archer{session.shooters.length > 1 ? 's' : ''}
            </Text>
          </View>
          {isStaticLine && (
            <View style={[styles.badge, styles.staticLineBadge]}>
              <Crosshair color={colors.accent} size={12} />
              <Text style={[styles.badgeText, styles.staticLineBadgeText]}>Static Line</Text>
            </View>
          )}
          {isVegas && (
            <View style={[styles.badge, styles.vegasBadge]}>
              <Target color={colors.warning} size={12} />
              <Text style={[styles.badgeText, styles.vegasBadgeText]}>Vegas Shoot</Text>
            </View>
          )}
          {session.beastModeEnabled && (
            <View style={[styles.badge, styles.beastBadge]}>
              <Flame color={colors.error} size={12} />
              <Text style={[styles.badgeText, styles.beastBadgeText]}>Beast Mode</Text>
            </View>
          )}
          {session.randomHoldEnabled && (
            <View style={[styles.badge, styles.randomHoldBadge]}>
              <Clock color={colors.secondary} size={12} />
              <Text style={[styles.badgeText, styles.randomHoldBadgeText]}>Random Hold</Text>
            </View>
          )}
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              {isStaticLine ? totalRounds : session.targets.length}
            </Text>
            <Text style={styles.statLabel}>{isStaticLine ? 'Rounds' : 'Targets'}</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{totalShots}</Text>
            <Text style={styles.statLabel}>Shots</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{totalScore}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{avgPerShot}</Text>
            <Text style={styles.statLabel}>Avg</Text>
          </View>
        </View>

        {session.shooters.length > 1 && (
          <View style={styles.shooterResults}>
            {stats.sort((a, b) => b.totalScore - a.totalScore).map((stat, index) => (
              <View key={stat.shooter.id} style={styles.shooterRow}>
                <View style={styles.shooterRank}>
                  <Text style={styles.shooterRankText}>{index + 1}</Text>
                </View>
                {getShooterPhoto(stat.shooter) ? (
                  <Image source={{ uri: getShooterPhoto(stat.shooter) }} style={styles.shooterAvatar} />
                ) : (
                  <View style={[styles.shooterColorDot, { backgroundColor: stat.shooter.color }]} />
                )}
                <Text style={styles.shooterName}>{stat.shooter.name}</Text>
                <Text style={styles.shooterScore}>{stat.totalScore} pts</Text>
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity
          style={styles.expandButton}
          onPress={() => setExpandedSession(isExpanded ? null : session.id)}
        >
          <Text style={styles.expandButtonText}>
            {isExpanded ? 'Hide Details' : isStaticLine ? 'Show Round Details' : 'Show All Scores'}
          </Text>
          {isExpanded ? (
            <ChevronUp color={colors.accent} size={16} />
          ) : (
            <ChevronDown color={colors.accent} size={16} />
          )}
        </TouchableOpacity>

        {isExpanded && renderDetailedResults(session)}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.viewModeToggle}>
        <TouchableOpacity
          style={[styles.viewModeButton, viewMode === 'calendar' && styles.viewModeButtonActive]}
          onPress={() => setViewMode('calendar')}
        >
          <Calendar color={viewMode === 'calendar' ? colors.text : colors.textSecondary} size={18} />
          <Text style={[styles.viewModeText, viewMode === 'calendar' && styles.viewModeTextActive]}>
            Calendar
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.viewModeButton, viewMode === 'list' && styles.viewModeButtonActive]}
          onPress={() => setViewMode('list')}
        >
          <Target color={viewMode === 'list' ? colors.text : colors.textSecondary} size={18} />
          <Text style={[styles.viewModeText, viewMode === 'list' && styles.viewModeTextActive]}>
            All Sessions
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {viewMode === 'calendar' && (
          <>
            {renderCalendar()}
            <Text style={styles.selectedDateLabel}>
              {selectedDate.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </Text>
            {sessionsOnSelectedDate.length > 0 ? (
              sessionsOnSelectedDate.map(renderSessionCard)
            ) : (
              <View style={styles.noSessionsOnDate}>
                <Text style={styles.noSessionsText}>No sessions on this date</Text>
              </View>
            )}
          </>
        )}

        {viewMode === 'list' && (
          completedSessions.length > 0 ? (
            completedSessions.map(renderSessionCard)
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Target color={colors.textMuted} size={48} />
              </View>
              <Text style={styles.emptyTitle}>No sessions yet</Text>
              <Text style={styles.emptySubtitle}>
                Complete your first session to see your history here
              </Text>
            </View>
          )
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
  viewModeToggle: {
    flexDirection: 'row' as const,
    padding: 16,
    gap: 12,
  },
  viewModeButton: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  viewModeButtonActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  viewModeText: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: colors.textSecondary,
  },
  viewModeTextActive: {
    color: colors.text,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingTop: 0,
  },
  calendarContainer: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: colors.borderLight,
  },
  calendarHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 16,
  },
  calendarNavButton: {
    padding: 8,
  },
  calendarMonthText: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: colors.text,
  },
  calendarWeekDays: {
    flexDirection: 'row' as const,
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  calendarWeekDayText: {
    flex: 1,
    textAlign: 'center' as const,
    fontSize: 12,
    fontWeight: '700' as const,
    color: colors.textSecondary,
  },
  calendarGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
  },
  calendarDay: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 8,
    margin: 1,
    backgroundColor: colors.cardLight,
  },
  calendarDaySelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  calendarDayToday: {
    borderWidth: 2,
    borderColor: colors.accent,
  },
  calendarDayText: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '500' as const,
  },
  calendarDayTextSelected: {
    fontWeight: '700' as const,
    color: colors.text,
  },
  calendarDayTextToday: {
    color: colors.accent,
    fontWeight: '700' as const,
  },
  sessionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
    marginTop: 4,
  },
  sessionDotSelected: {
    backgroundColor: colors.text,
  },
  selectedDateLabel: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 16,
  },
  noSessionsOnDate: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 24,
    alignItems: 'center' as const,
  },
  noSessionsText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  sessionCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sessionHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginBottom: 12,
  },
  sessionIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.secondary + '20',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginRight: 12,
  },
  sessionInfo: {
    flex: 1,
  },
  sessionName: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 4,
  },
  sessionMeta: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
  },
  sessionMetaText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  sessionMetaDot: {
    color: colors.textSecondary,
    marginHorizontal: 2,
  },
  deleteButton: {
    padding: 8,
  },
  sessionBadges: {
    flexDirection: 'row' as const,
    gap: 8,
    marginBottom: 16,
    flexWrap: 'wrap' as const,
  },
  badge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    backgroundColor: colors.cardLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  beastBadge: {
    backgroundColor: colors.error + '20',
  },
  beastBadgeText: {
    color: colors.error,
  },
  randomHoldBadge: {
    backgroundColor: colors.secondary + '20',
  },
  randomHoldBadgeText: {
    color: colors.secondary,
  },
  staticLineBadge: {
    backgroundColor: colors.accent + '20',
  },
  staticLineBadgeText: {
    color: colors.accent,
  },
  vegasBadge: {
    backgroundColor: colors.warning + '20',
  },
  vegasBadgeText: {
    color: colors.warning,
  },
  staticLineIcon: {
    backgroundColor: colors.accent + '20',
  },
  roundAvgBadge: {
    marginLeft: 'auto' as const,
    backgroundColor: colors.accent + '20',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  roundAvgText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.accent,
  },
  statsRow: {
    flexDirection: 'row' as const,
    backgroundColor: colors.cardLight,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  statItem: {
    flex: 1,
    alignItems: 'center' as const,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: colors.accent,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  shooterResults: {
    gap: 8,
    marginBottom: 12,
  },
  shooterRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  shooterRank: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.cardLight,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginRight: 10,
  },
  shooterRankText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  shooterColorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  shooterAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 8,
  },
  shooterName: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  shooterScore: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.text,
  },
  expandButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  expandButtonText: {
    fontSize: 13,
    fontWeight: '500' as const,
    color: colors.accent,
  },
  detailedResults: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detailedResultsTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 16,
  },
  targetResultCard: {
    backgroundColor: colors.cardLight,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  targetResultHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    marginBottom: 12,
  },
  expandIcon: {
    marginLeft: 'auto' as const,
  },
  expandIconOpen: {
    transform: [{ rotate: '180deg' }],
  },
  targetDetailsExpanded: {
    backgroundColor: colors.card,
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  shooterDetailedRow: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    justifyContent: 'space-between' as const,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  shotDetailsContainer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    flexWrap: 'wrap' as const,
    flex: 1,
    marginLeft: 12,
  },
  shotDetailItem: {
    alignItems: 'center' as const,
    gap: 2,
  },
  holdTimeText: {
    fontSize: 11,
    color: colors.secondary,
    fontWeight: '600' as const,
  },
  beastModeText: {
    fontSize: 11,
    color: colors.warning,
    fontWeight: '600' as const,
  },
  targetResultNumber: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.text,
  },
  shooterScoreRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  shooterScoreInfo: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  shooterDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  shooterScoreDotAvatar: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  shooterScoreName: {
    fontSize: 13,
    color: colors.text,
  },
  scoresContainer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    flexWrap: 'wrap' as const,
    justifyContent: 'flex-end' as const,
  },
  scoreBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    minWidth: 28,
    alignItems: 'center' as const,
  },
  scoreBadgeText: {
    fontSize: 13,
    fontWeight: '700' as const,
  },
  shooterTotalScore: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.accent,
    marginLeft: 4,
  },
  emptyState: {
    alignItems: 'center' as const,
    paddingVertical: 64,
  },
  emptyIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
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
    textAlign: 'center' as const,
    paddingHorizontal: 32,
  },
});
