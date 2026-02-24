import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { ChevronRight, CheckCircle, User, Trophy, ArrowLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import colors from '@/constants/colors';
import { useSessions } from '@/providers/SessionProvider';
import { VEGAS_SCORES, STANDARD_SCORES, getVegasScoreValue } from '@/types/archery';

export default function ActiveStaticLineScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeSession, addRoundScore, completeSession, abandonSession } = useSessions();

  const [currentRound, setCurrentRound] = useState(1);
  const [currentShooterIndex, setCurrentShooterIndex] = useState(0);
  const [currentShotIndex, setCurrentShotIndex] = useState(0);
  const [roundScoresLocal, setRoundScoresLocal] = useState<(number | 'X')[]>([]);
  const [showRoundSummary, setShowRoundSummary] = useState(false);

  const config = activeSession?.staticLineConfig;
  const shooters = activeSession?.shooters ?? [];
  const isVegas = config?.isVegas ?? false;
  const totalRounds = config?.totalRounds ?? 5;
  const shotsPerRound = config?.shotsPerRound ?? 3;
  const distance = config?.distance ?? 20;

  const scoreOptions = isVegas ? VEGAS_SCORES : STANDARD_SCORES;

  const currentShooter = shooters[currentShooterIndex];

  const getShooterRoundScores = useCallback((shooterId: string, roundNum: number) => {
    return activeSession?.roundScores?.filter(
      rs => rs.shooterId === shooterId && rs.roundNumber === roundNum
    ) ?? [];
  }, [activeSession?.roundScores]);

  const getShooterTotalScore = useCallback((shooterId: string) => {
    return activeSession?.roundScores
      ?.filter(rs => rs.shooterId === shooterId)
      .reduce((sum, rs) => sum + rs.total, 0) ?? 0;
  }, [activeSession?.roundScores]);

  const handleScoreSelect = (score: number | 'X') => {
    const newScores = [...roundScoresLocal, score];
    setRoundScoresLocal(newScores);

    if (newScores.length >= shotsPerRound) {
      addRoundScore(currentRound, currentShooter.id, newScores);
      setRoundScoresLocal([]);
      setCurrentShotIndex(0);

      if (currentShooterIndex < shooters.length - 1) {
        setCurrentShooterIndex(currentShooterIndex + 1);
      } else {
        setShowRoundSummary(true);
      }
    } else {
      setCurrentShotIndex(newScores.length);
    }
  };

  const handleNextRound = () => {
    if (currentRound >= totalRounds) {
      handleEndSession();
    } else {
      setCurrentRound(currentRound + 1);
      setCurrentShooterIndex(0);
      setCurrentShotIndex(0);
      setRoundScoresLocal([]);
      setShowRoundSummary(false);
    }
  };

  const handleEndSession = async () => {
    Alert.alert(
      'End Session',
      'Are you sure you want to end this session?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Session',
          style: 'destructive',
          onPress: async () => {
            await completeSession();
            router.replace('/session-summary');
          },
        },
      ]
    );
  };

  const handleAbandon = () => {
    Alert.alert(
      'Abandon Session',
      `Are you sure you want to abandon this session? You have ${activeSession?.roundScores?.length || 0} round(s) recorded that will be lost.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Abandon',
          style: 'destructive',
          onPress: async () => {
            await abandonSession();
            router.replace('/');
          },
        },
      ]
    );
  };

  if (!activeSession || !config) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No active session</Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.replace('/')}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (showRoundSummary) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <Text style={styles.headerTitle}>Round {currentRound} Complete</Text>
          <Text style={styles.headerSubtitle}>{activeSession.courseName}</Text>
        </View>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.summaryContent}>
          <View style={styles.roundSummaryCard}>
            <View style={styles.roundSummaryHeader}>
              <Trophy color={colors.warning} size={28} />
              <Text style={styles.roundSummaryTitle}>Round {currentRound} Results</Text>
            </View>

            {shooters.map((shooter, index) => {
              const roundScore = getShooterRoundScores(shooter.id, currentRound)[0];
              const totalScore = getShooterTotalScore(shooter.id);
              
              return (
                <View key={shooter.id} style={styles.shooterSummaryRow}>
                  <View style={styles.shooterSummaryInfo}>
                    {shooter.photoUri ? (
                      <Image source={{ uri: shooter.photoUri }} style={styles.shooterAvatar} />
                    ) : (
                      <View style={[styles.shooterAvatarPlaceholder, { backgroundColor: shooter.color + '30' }]}>
                        <User color={shooter.color} size={16} />
                      </View>
                    )}
                    <View>
                      <Text style={styles.shooterSummaryName}>{shooter.name}</Text>
                      <Text style={styles.shooterSummaryScores}>
                        {roundScore?.scores.map(s => s === 'X' ? 'X' : s).join(' - ')}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.shooterScoreColumn}>
                    <Text style={styles.roundScoreValue}>{roundScore?.total ?? 0}</Text>
                    <Text style={styles.totalScoreLabel}>Total: {totalScore}</Text>
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.progressInfo}>
            <Text style={styles.progressText}>
              Round {currentRound} of {totalRounds}
            </Text>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { width: `${(currentRound / totalRounds) * 100}%` }
                ]} 
              />
            </View>
          </View>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
          {currentRound < totalRounds ? (
            <TouchableOpacity
              style={styles.nextRoundButton}
              onPress={handleNextRound}
            >
              <Text style={styles.nextRoundButtonText}>Start Round {currentRound + 1}</Text>
              <ChevronRight color={colors.text} size={20} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.nextRoundButton, styles.finishButton]}
              onPress={handleEndSession}
            >
              <CheckCircle color={colors.text} size={20} />
              <Text style={styles.nextRoundButtonText}>Finish Session</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={handleAbandon} style={styles.abandonButton}>
            <ArrowLeft color={colors.textSecondary} size={20} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>{activeSession.courseName}</Text>
            <Text style={styles.headerSubtitle}>{distance} yards</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.roundBadge}>Round {currentRound}/{totalRounds}</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <View style={styles.shooterCard}>
          <View style={styles.shooterHeader}>
            {currentShooter?.photoUri ? (
              <Image source={{ uri: currentShooter.photoUri }} style={styles.currentShooterPhoto} />
            ) : (
              <View style={[styles.currentShooterPlaceholder, { backgroundColor: currentShooter?.color + '30' }]}>
                <User color={currentShooter?.color} size={32} />
              </View>
            )}
            <View style={styles.shooterDetails}>
              <Text style={styles.shooterName}>{currentShooter?.name}</Text>
              <Text style={styles.shooterProgress}>
                Shot {currentShotIndex + 1} of {shotsPerRound}
              </Text>
            </View>
            <View style={styles.shooterRunningTotal}>
              <Text style={styles.runningTotalLabel}>Running</Text>
              <Text style={styles.runningTotalValue}>
                {roundScoresLocal.reduce<number>((sum, s) => sum + getVegasScoreValue(s), 0)}
              </Text>
            </View>
          </View>

          <View style={styles.shotIndicators}>
            {Array.from({ length: shotsPerRound }).map((_, idx) => (
              <View 
                key={idx} 
                style={[
                  styles.shotIndicator,
                  idx < roundScoresLocal.length && styles.shotIndicatorComplete,
                  idx === currentShotIndex && styles.shotIndicatorCurrent,
                ]}
              >
                {idx < roundScoresLocal.length ? (
                  <Text style={styles.shotIndicatorText}>
                    {roundScoresLocal[idx] === 'X' ? 'X' : roundScoresLocal[idx]}
                  </Text>
                ) : (
                  <Text style={styles.shotIndicatorEmpty}>{idx + 1}</Text>
                )}
              </View>
            ))}
          </View>
        </View>

        <View style={styles.scoreSection}>
          <Text style={styles.scoreSectionTitle}>
            {isVegas ? 'Vegas Scoring' : 'Select Score'}
          </Text>
          <View style={styles.scoreGrid}>
            {scoreOptions.map((score, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.scoreButton,
                  score === 'X' && styles.scoreButtonX,
                  score === 10 && styles.scoreButton10,
                ]}
                onPress={() => handleScoreSelect(score)}
              >
                <Text style={[
                  styles.scoreButtonText,
                  (score === 'X' || score === 10) && styles.scoreButtonTextHighlight,
                ]}>
                  {score === 'X' ? 'X' : score}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.leaderboard}>
          <Text style={styles.leaderboardTitle}>Standings</Text>
          {[...shooters]
            .sort((a, b) => getShooterTotalScore(b.id) - getShooterTotalScore(a.id))
            .map((shooter, index) => (
              <View 
                key={shooter.id} 
                style={[
                  styles.leaderboardRow,
                  shooter.id === currentShooter?.id && styles.leaderboardRowCurrent,
                ]}
              >
                <Text style={styles.leaderboardRank}>{index + 1}</Text>
                <View style={[styles.leaderboardColor, { backgroundColor: shooter.color }]} />
                <Text style={styles.leaderboardName} numberOfLines={1}>{shooter.name}</Text>
                <Text style={styles.leaderboardScore}>{getShooterTotalScore(shooter.id)}</Text>
              </View>
            ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.card,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTop: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  abandonButton: {
    padding: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center' as const,
  },
  headerRight: {
    alignItems: 'flex-end' as const,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: colors.text,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  roundBadge: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.accent,
    backgroundColor: colors.accent + '20',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  summaryContent: {
    padding: 20,
  },
  shooterCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  shooterHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginBottom: 16,
  },
  currentShooterPhoto: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  currentShooterPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  shooterDetails: {
    flex: 1,
    marginLeft: 14,
  },
  shooterName: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: colors.text,
  },
  shooterProgress: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  shooterRunningTotal: {
    alignItems: 'center' as const,
    backgroundColor: colors.accent + '15',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  runningTotalLabel: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  runningTotalValue: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: colors.accent,
  },
  shotIndicators: {
    flexDirection: 'row' as const,
    justifyContent: 'center' as const,
    gap: 10,
  },
  shotIndicator: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.cardLight,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 2,
    borderColor: colors.border,
  },
  shotIndicatorComplete: {
    backgroundColor: colors.success + '20',
    borderColor: colors.success,
  },
  shotIndicatorCurrent: {
    borderColor: colors.accent,
    borderWidth: 3,
  },
  shotIndicatorText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.success,
  },
  shotIndicatorEmpty: {
    fontSize: 14,
    color: colors.textMuted,
  },
  scoreSection: {
    marginBottom: 20,
  },
  scoreSectionTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 12,
  },
  scoreGrid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    gap: 10,
    justifyContent: 'center' as const,
  },
  scoreButton: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: colors.card,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 2,
    borderColor: colors.border,
  },
  scoreButtonX: {
    backgroundColor: colors.warning + '20',
    borderColor: colors.warning,
  },
  scoreButton10: {
    backgroundColor: colors.success + '20',
    borderColor: colors.success,
  },
  scoreButtonText: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: colors.text,
  },
  scoreButtonTextHighlight: {
    color: colors.text,
  },
  leaderboard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  leaderboardTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  leaderboardRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  leaderboardRowCurrent: {
    backgroundColor: colors.accent + '10',
    marginHorizontal: -16,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  leaderboardRank: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.textSecondary,
    width: 24,
  },
  leaderboardColor: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 10,
  },
  leaderboardName: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  leaderboardScore: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.accent,
  },
  roundSummaryCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  roundSummaryHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  roundSummaryTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: colors.text,
  },
  shooterSummaryRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  shooterSummaryInfo: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    flex: 1,
  },
  shooterAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  shooterAvatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginRight: 12,
  },
  shooterSummaryName: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
  },
  shooterSummaryScores: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  shooterScoreColumn: {
    alignItems: 'flex-end' as const,
  },
  roundScoreValue: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: colors.accent,
  },
  totalScoreLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  progressInfo: {
    marginBottom: 20,
  },
  progressText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center' as const,
    marginBottom: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: colors.cardLight,
    borderRadius: 4,
    overflow: 'hidden' as const,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 4,
  },
  footer: {
    backgroundColor: colors.background,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  nextRoundButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: colors.accent,
    borderRadius: 14,
    padding: 18,
  },
  finishButton: {
    backgroundColor: colors.success,
  },
  nextRoundButtonText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: colors.text,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    color: colors.textSecondary,
    marginBottom: 20,
  },
  backButton: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
  },
});
