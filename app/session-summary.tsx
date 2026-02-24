import React, { useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Share,
  Platform,
  Image,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { Trophy, Target, Clock, Home, User, Flame, Share2, Camera, Activity } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import colors from '@/constants/colors';
import { useSessions } from '@/providers/SessionProvider';
import { useSettings } from '@/providers/SettingsProvider';
import { getScoreColor, Shooter } from '@/types/archery';

export default function SessionSummaryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { sessions, getSessionStats, updateShotPhoto } = useSessions();
  const { settings } = useSettings();

  const getShooterPhoto = (shooter: Shooter): string | undefined => {
    if (shooter.isOwner) {
      return settings.profileImageUri;
    }
    return shooter.photoUri;
  };
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  const lastSession = sessions.filter(s => s.isCompleted).sort((a, b) => b.endTime! - a.endTime!)[0];

  const handleShare = useCallback(async () => {
    if (!lastSession) return;
    const sessionStats = getSessionStats(lastSession);
    const shooterResults = sessionStats
      .sort((a, b) => b.totalScore - a.totalScore)
      .map((s, i) => `${i + 1}. ${s.shooter.name}: ${s.totalScore} pts (${s.shotCount} shots, avg ${s.avgScore.toFixed(1)})`)
      .join('\n');
    
    const sessionDuration = lastSession.endTime && lastSession.startTime
      ? Math.round((lastSession.endTime - lastSession.startTime) / 60000)
      : 0;
    const sessionTotal = sessionStats.reduce((sum, s) => sum + s.totalScore, 0);
    
    const message = `🏹 Archery Session Complete!\n\n📍 ${lastSession.courseName}\n🎯 ${lastSession.targets.length} Targets\n⏱️ ${sessionDuration} minutes\n\n${lastSession.shooters.length > 1 ? '🏆 Results:\n' : '📊 Score:\n'}${shooterResults}\n\nTotal: ${sessionTotal} points`;
    
    try {
      await Share.share({
        message,
        title: 'Session Results',
      });
    } catch (error) {
      console.log('Error sharing:', error);
    }
  }, [lastSession, getSessionStats]);

  const handleAddPhoto = useCallback(async (shotId: string) => {
    if (!lastSession) return;
    if (Platform.OS === 'web') {
      console.log('Photo capture not supported on web');
      return;
    }
    
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      
      if (!result.canceled && result.assets[0]) {
        updateShotPhoto(lastSession.id, shotId, result.assets[0].uri);
      }
    } catch (error) {
      console.error('[SessionSummary] Failed to add shot photo:', error);
      Alert.alert('Error', 'Failed to add photo. Please try again.');
    }
  }, [lastSession, updateShotPhoto]);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  if (!lastSession) {
    router.replace('/');
    return null;
  }

  const stats = getSessionStats(lastSession);
  const totalScore = stats.reduce((sum, s) => sum + s.totalScore, 0);
  const winner = stats.sort((a, b) => b.totalScore - a.totalScore)[0];
  const duration = lastSession.endTime && lastSession.startTime
    ? Math.round((lastSession.endTime - lastSession.startTime) / 60000)
    : 0;
  const isStaticLine = lastSession.sessionMode === 'static_line';
  const totalRounds = lastSession.staticLineConfig?.totalRounds || 0;
  const totalShots = isStaticLine 
    ? stats.reduce((sum, s) => sum + s.shotCount, 0)
    : lastSession.shots.length;

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.celebrationCard,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <View style={styles.trophyContainer}>
            <Trophy color={colors.accent} size={48} />
          </View>
          <Text style={styles.celebrationTitle}>Session Complete!</Text>
          <Text style={styles.courseName}>{lastSession.courseName}</Text>
        </Animated.View>

        <View style={styles.summaryCard}>
          <Text style={styles.sectionTitle}>Session Summary</Text>
          <View style={styles.summaryStats}>
            <View style={styles.summaryStat}>
              <View style={[styles.summaryIcon, { backgroundColor: colors.secondary + '20' }]}>
                <Target color={colors.secondary} size={20} />
              </View>
              <Text style={styles.summaryValue}>{isStaticLine ? totalRounds : lastSession.targets.length}</Text>
              <Text style={styles.summaryLabel}>{isStaticLine ? 'Rounds' : 'Targets'}</Text>
            </View>
            <View style={styles.summaryStat}>
              <View style={[styles.summaryIcon, { backgroundColor: colors.accent + '20' }]}>
                <Target color={colors.accent} size={20} />
              </View>
              <Text style={styles.summaryValue}>{totalShots}</Text>
              <Text style={styles.summaryLabel}>Shots</Text>
            </View>
            <View style={styles.summaryStat}>
              <View style={[styles.summaryIcon, { backgroundColor: colors.success + '20' }]}>
                <Clock color={colors.success} size={20} />
              </View>
              <Text style={styles.summaryValue}>{duration}m</Text>
              <Text style={styles.summaryLabel}>Duration</Text>
            </View>
            {lastSession.stepCount !== undefined && lastSession.stepCount > 0 && (
              <View style={styles.summaryStat}>
                <View style={[styles.summaryIcon, { backgroundColor: colors.secondary + '20' }]}>
                  <Activity color={colors.secondary} size={20} />
                </View>
                <Text style={styles.summaryValue}>{lastSession.stepCount.toLocaleString()}</Text>
                <Text style={styles.summaryLabel}>Steps</Text>
              </View>
            )}
          </View>
        </View>

        {lastSession.shooters.length > 1 && (
          <View style={styles.winnerCard}>
            <View style={styles.winnerBadge}>
              <Trophy color={colors.accent} size={24} />
            </View>
            <Text style={styles.winnerLabel}>Winner</Text>
            <View style={styles.winnerInfo}>
              {getShooterPhoto(winner.shooter) ? (
                <Image source={{ uri: getShooterPhoto(winner.shooter) }} style={styles.winnerAvatar} />
              ) : (
                <View style={[styles.winnerDot, { backgroundColor: winner.shooter.color }]} />
              )}
              <Text style={styles.winnerName}>{winner.shooter.name}</Text>
            </View>
            <Text style={styles.winnerScore}>{winner.totalScore} points</Text>
          </View>
        )}

        <View style={styles.resultsCard}>
          <Text style={styles.sectionTitle}>
            {lastSession.shooters.length > 1 ? 'Leaderboard' : 'Your Results'}
          </Text>
          {stats.sort((a, b) => b.totalScore - a.totalScore).map((stat, index) => (
            <View key={stat.shooter.id} style={styles.resultRow}>
              <View style={styles.resultRank}>
                <Text style={styles.resultRankText}>{index + 1}</Text>
              </View>
              {getShooterPhoto(stat.shooter) ? (
                <Image source={{ uri: getShooterPhoto(stat.shooter) }} style={styles.resultAvatar} />
              ) : (
                <View style={[styles.resultDot, { backgroundColor: stat.shooter.color }]} />
              )}
              <View style={styles.resultInfo}>
                <Text style={styles.resultName}>{stat.shooter.name}</Text>
                <Text style={styles.resultMeta}>
                  {stat.shotCount} shots • Avg: {stat.avgScore.toFixed(1)}
                </Text>
              </View>
              <View style={styles.resultScoreContainer}>
                <Text style={styles.resultScore}>{stat.totalScore}</Text>
                <Text style={styles.resultScoreLabel}>pts</Text>
              </View>
            </View>
          ))}
        </View>

        {isStaticLine && lastSession.roundScores && lastSession.roundScores.length > 0 ? (
          <View style={styles.allResultsCard}>
            <Text style={styles.sectionTitle}>Round Breakdown</Text>
            {Array.from({ length: totalRounds }).map((_, roundIndex) => {
              const roundNumber = roundIndex + 1;
              return (
                <View key={roundNumber} style={styles.targetResultBlock}>
                  <View style={styles.targetResultHeader}>
                    <View style={styles.targetResultIcon}>
                      <Target color={colors.secondary} size={16} />
                    </View>
                    <View style={styles.targetResultInfo}>
                      <Text style={styles.targetResultNumber}>Round {roundNumber}</Text>
                      <Text style={styles.targetResultMeta}>
                        {lastSession.staticLineConfig?.distance}y • {lastSession.staticLineConfig?.shotsPerRound} shots
                      </Text>
                    </View>
                  </View>
                  <View style={styles.shooterScoresList}>
                    {lastSession.shooters.map((shooter) => {
                      const roundScore = lastSession.roundScores?.find(
                        rs => rs.shooterId === shooter.id && rs.roundNumber === roundNumber
                      );
                      const maxPossible = (lastSession.staticLineConfig?.shotsPerRound || 3) * 10;
                      return (
                        <View key={shooter.id} style={styles.shooterScoreRow}>
                          {getShooterPhoto(shooter) ? (
                            <Image source={{ uri: getShooterPhoto(shooter) }} style={styles.shooterScoreAvatar} />
                          ) : (
                            <View style={[styles.shooterScoreDot, { backgroundColor: shooter.color }]} />
                          )}
                          <Text style={styles.shooterScoreName}>{shooter.name}</Text>
                          <View style={styles.shooterScoreBarContainer}>
                            <View 
                              style={[
                                styles.shooterScoreBar, 
                                { 
                                  width: `${((roundScore?.total || 0) / maxPossible) * 100}%`,
                                  backgroundColor: colors.accent,
                                }
                              ]} 
                            />
                          </View>
                          <Text style={[styles.shooterScoreValue, { color: colors.accent }]}>
                            {roundScore?.total ?? '-'}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </View>
        ) : lastSession.targets.length > 0 ? (
          <View style={styles.allResultsCard}>
            <Text style={styles.sectionTitle}>All Scores by Target</Text>
            {lastSession.targets.map((target, targetIndex) => (
              <View key={target.id} style={styles.targetResultBlock}>
                <View style={styles.targetResultHeader}>
                  <View style={styles.targetResultIcon}>
                    <Target color={colors.secondary} size={16} />
                  </View>
                  <View style={styles.targetResultInfo}>
                    <Text style={styles.targetResultNumber}>Target {target.number}</Text>
                    <Text style={styles.targetResultMeta}>
                      {target.distance}y{target.targetBrand ? ` • ${target.targetBrand}` : ''}{target.targetAnimalType ? ` • ${target.targetAnimalType}` : ''}
                    </Text>
                  </View>
                </View>
                <View style={styles.shooterScoresList}>
                  {lastSession.shooters.map((shooter) => {
                    const shot = lastSession.shots.find(
                      s => s.shooterId === shooter.id && s.targetIndex === targetIndex
                    );
                    return (
                      <View key={shooter.id} style={styles.shooterScoreRow}>
                        {getShooterPhoto(shooter) ? (
                          <Image source={{ uri: getShooterPhoto(shooter) }} style={styles.shooterScoreAvatar} />
                        ) : (
                          <View style={[styles.shooterScoreDot, { backgroundColor: shooter.color }]} />
                        )}
                        <Text style={styles.shooterScoreName}>{shooter.name}</Text>
                        <View style={styles.shooterScoreBarContainer}>
                          <View 
                            style={[
                              styles.shooterScoreBar, 
                              { 
                                width: `${((shot?.score || 0) / 12) * 100}%`,
                                backgroundColor: getScoreColor(shot?.score || 0),
                              }
                            ]} 
                          />
                        </View>
                        <Text style={[styles.shooterScoreValue, { color: getScoreColor(shot?.score || 0) }]}>
                          {shot?.score ?? '-'}
                        </Text>
                        {Platform.OS !== 'web' && (
                          <TouchableOpacity 
                            style={styles.photoButton}
                            onPress={() => shot && handleAddPhoto(shot.id)}
                          >
                            <Camera color={shot?.photoUri ? colors.success : colors.textMuted} size={14} />
                          </TouchableOpacity>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {lastSession.beastModeEnabled && (
          <View style={styles.beastModeCard}>
            <View style={styles.beastModeHeader}>
              <Flame color={colors.error} size={20} />
              <Text style={styles.beastModeTitle}>Beast Mode Details</Text>
            </View>
            {lastSession.shots.slice(0, lastSession.targets.length).map((shot, index) => (
              <View key={shot.id} style={styles.beastModeRow}>
                <Text style={styles.beastModeTarget}>Target {index + 1}</Text>
                <View style={styles.beastModeDetails}>
                  {shot.stance && (
                    <View style={styles.beastModeDetail}>
                      <User color={colors.textSecondary} size={12} />
                      <Text style={styles.beastModeDetailText}>{shot.stance}</Text>
                    </View>
                  )}
                  {shot.beastModeExercise && (
                    <View style={styles.beastModeDetail}>
                      <Flame color={colors.error} size={12} />
                      <Text style={styles.beastModeDetailText}>
                        {shot.beastModeReps} {shot.beastModeExercise}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>Total Session Score</Text>
          <Text style={styles.totalValue}>{totalScore}</Text>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        <View style={styles.footerButtons}>
          <TouchableOpacity
            style={styles.shareButton}
            onPress={handleShare}
          >
            <Share2 color={colors.accent} size={20} />
            <Text style={styles.shareButtonText}>Share</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.homeButton}
            onPress={() => router.replace('/')}
          >
            <Home color={colors.text} size={20} />
            <Text style={styles.homeButtonText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      </View>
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
    paddingBottom: 160,
  },
  celebrationCard: {
    alignItems: 'center',
    marginBottom: 24,
  },
  trophyContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.accent + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 3,
    borderColor: colors.accent,
  },
  celebrationTitle: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 8,
  },
  courseName: {
    fontSize: 16,
    color: colors.textSecondary,
  },
  summaryCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 16,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryStat: {
    alignItems: 'center',
  },
  summaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  winnerCard: {
    backgroundColor: colors.accent + '15',
    borderRadius: 20,
    padding: 24,
    marginBottom: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.accent + '40',
  },
  winnerBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent + '30',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  winnerLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  winnerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  winnerDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  winnerAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  winnerName: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: colors.text,
  },
  winnerScore: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: colors.accent,
  },
  resultsCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  resultRank: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.cardLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  resultRankText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  resultDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 12,
  },
  resultAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    marginRight: 12,
  },
  resultInfo: {
    flex: 1,
  },
  resultName: {
    fontSize: 16,
    fontWeight: '500' as const,
    color: colors.text,
    marginBottom: 2,
  },
  resultMeta: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  resultScoreContainer: {
    alignItems: 'flex-end',
  },
  resultScore: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: colors.accent,
  },
  resultScoreLabel: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  totalCard: {
    backgroundColor: colors.secondary + '20',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  totalValue: {
    fontSize: 48,
    fontWeight: '700' as const,
    color: colors.secondary,
  },
  scoreGraphCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  shooterGraphSection: {
    marginBottom: 16,
  },
  shooterGraphHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    marginBottom: 12,
  },
  shooterGraphDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  shooterGraphName: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.text,
  },
  targetScoreList: {
    gap: 8,
  },
  targetScoreRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  targetScoreInfo: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    minWidth: 100,
  },
  targetScoreNumber: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.textSecondary,
    minWidth: 24,
  },
  targetScoreDistance: {
    fontSize: 12,
    color: colors.textMuted,
  },
  targetScoreAnimal: {
    fontSize: 11,
    color: colors.textMuted,
    backgroundColor: colors.cardLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  targetScoreBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: colors.cardLight,
    borderRadius: 4,
    overflow: 'hidden' as const,
  },
  targetScoreBar: {
    height: '100%',
    borderRadius: 4,
  },
  targetScoreValue: {
    fontSize: 14,
    fontWeight: '700' as const,
    minWidth: 24,
    textAlign: 'right' as const,
  },
  allResultsCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  targetResultBlock: {
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  targetResultHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginBottom: 12,
  },
  targetResultIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.secondary + '20',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginRight: 10,
  },
  targetResultInfo: {
    flex: 1,
  },
  targetResultNumber: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.text,
  },
  targetResultMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  shooterScoresList: {
    gap: 8,
    paddingLeft: 42,
  },
  shooterScoreRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  shooterScoreDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  shooterScoreAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  shooterScoreName: {
    fontSize: 13,
    color: colors.text,
    minWidth: 70,
  },
  shooterScoreBarContainer: {
    flex: 1,
    height: 6,
    backgroundColor: colors.cardLight,
    borderRadius: 3,
    overflow: 'hidden' as const,
  },
  shooterScoreBar: {
    height: '100%',
    borderRadius: 3,
  },
  shooterScoreValue: {
    fontSize: 14,
    fontWeight: '700' as const,
    minWidth: 24,
    textAlign: 'right' as const,
  },
  photoButton: {
    padding: 6,
    marginLeft: 4,
  },
  beastModeCard: {
    backgroundColor: colors.error + '15',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.error + '30',
  },
  beastModeHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    marginBottom: 12,
  },
  beastModeTitle: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.error,
  },
  beastModeRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.error + '20',
  },
  beastModeTarget: {
    fontSize: 13,
    fontWeight: '500' as const,
    color: colors.text,
    minWidth: 70,
  },
  beastModeDetails: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    flexWrap: 'wrap' as const,
    flex: 1,
    justifyContent: 'flex-end' as const,
  },
  beastModeDetail: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    backgroundColor: colors.card,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  beastModeDetailText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.background,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerButtons: {
    flexDirection: 'row' as const,
    gap: 12,
  },
  shareButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: colors.accent + '20',
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.accent + '40',
    minWidth: 100,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.accent,
  },
  homeButton: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  homeButtonText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: colors.text,
  },
});
