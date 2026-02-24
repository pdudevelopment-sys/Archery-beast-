import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Animated,
  TextInput,
  Image,
  Platform,
  Modal,
  FlatList,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Target, Clock, X, Check, Shuffle, User, Flame, Plus, CheckCircle, Play, Square, Camera, ChevronDown, Activity } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import colors from '@/constants/colors';
import { useSessions } from '@/providers/SessionProvider';
import { useSettings } from '@/providers/SettingsProvider';
import { useCourses } from '@/providers/CourseProvider';
import { Shooter, calculateHoldTime, STANCE_CHALLENGES, StanceChallenge, generateBeastModeChallenge, BeastModeChallenge, getRandomHoldTime, DifficultyLevel } from '@/types/archery';
import { TARGET_ANIMALS } from '@/constants/targetAnimals';
import { initializeSounds, playStartHoldTone, playReleaseTone, cleanupSounds } from '@/utils/timerFeedback';
import { usePedometer } from '@/utils/usePedometer';

const SCORE_OPTIONS = [0, 5, 8, 10, 11, 12, 14];

type SessionPhase = 'shooting' | 'scoring';

export default function ActiveSessionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { activeSession, addShot, updateShot, addTarget, completeSession, abandonSession } = useSessions();
  const { settings } = useSettings();
  const { createCourse } = useCourses();

  const getShooterPhoto = (shooter: Shooter): string | undefined => {
    if (shooter.isOwner) {
      return settings.profileImageUri;
    }
    return shooter.photoUri;
  };

  const [currentTargetIndex, setCurrentTargetIndex] = useState(0);
  const [sessionPhase, setSessionPhase] = useState<SessionPhase>('shooting');
  const [shootersWhoShot, setShootersWhoShot] = useState<Set<string>>(new Set());
  const [selectedShooterForScoring, setSelectedShooterForScoring] = useState<string | null>(null);
  const [selectedScore, setSelectedScore] = useState<number | null>(null);
  
  const [distance, setDistance] = useState(20);
  const [distanceInput, setDistanceInput] = useState('20');
  const [currentStance, setCurrentStance] = useState<StanceChallenge | null>(null);
  
  const [targetBeastModeChallenge, setTargetBeastModeChallenge] = useState<BeastModeChallenge | null>(null);
  const [showAddTarget, setShowAddTarget] = useState(false);
  const [needsFirstTarget, setNeedsFirstTarget] = useState(false);
  const [newTargetBrand, setNewTargetBrand] = useState('');
  const [newTargetAnimal, setNewTargetAnimal] = useState('');
  const [isProcessingScore, setIsProcessingScore] = useState(false);
  const [lastRecordedScore, setLastRecordedScore] = useState<number | null>(null);
  const [scorePhotoUri, setScorePhotoUri] = useState<string | null>(null);
  const scoreConfirmAnim = useRef(new Animated.Value(0)).current;
  
  const [timerState, setTimerState] = useState<'idle' | 'delay' | 'holding' | 'complete'>('idle');
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [currentRandomHoldTime, setCurrentRandomHoldTime] = useState<number | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerProgressAnim = useRef(new Animated.Value(0)).current;

  const TARGET_BRAND_SUGGESTIONS = ['Rinehart', 'Morrell', 'Delta McKenzie', 'GlenDel', 'Block', 'Vegas Round Score Sheets', 'Dead Nuts Targets'];
  const [showAnimalPicker, setShowAnimalPicker] = useState(false);

  const hasInitializedModes = useRef(false);
  
  // Pedometer for step tracking (walking mode only)
  const pedometer = usePedometer();

  useEffect(() => {
    if (!activeSession) {
      router.replace('/');
      return;
    }
    if (activeSession.buildAsYouShoot && activeSession.targets.length === 0) {
      setNeedsFirstTarget(true);
    }
    
    if (!hasInitializedModes.current) {
      hasInitializedModes.current = true;
      
      const beastDifficulty: DifficultyLevel = activeSession.beastModeDifficulty || 'intermediate';
      const holdDifficulty: DifficultyLevel = activeSession.holdTimeDifficulty || 'intermediate';
      
      if (activeSession.beastModeEnabled) {
        console.log('[ActiveSession] Initializing Beast Mode challenge on session start with difficulty:', beastDifficulty);
        setTargetBeastModeChallenge(generateBeastModeChallenge(beastDifficulty));
      }
      
      if (activeSession.randomHoldEnabled) {
        console.log('[ActiveSession] Initializing Random Hold Time on session start with difficulty:', holdDifficulty);
        setCurrentRandomHoldTime(getRandomHoldTime(holdDifficulty));
      }
      
      // Start step tracking for walking mode if enabled in settings
      if (settings.stepTrackingEnabled && pedometer.isAvailable && activeSession.sessionMode !== 'static_line') {
        console.log('[ActiveSession] Starting pedometer for walking session');
        pedometer.startTracking();
      }
      
      initializeSounds();
    }
    
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
      cleanupSounds();
    };
  }, [activeSession, router]);

  useEffect(() => {
    if (activeSession?.targets[currentTargetIndex]) {
      const targetDistance = activeSession.targets[currentTargetIndex].distance;
      setDistance(targetDistance);
      setDistanceInput(targetDistance.toString());
      
      const beastDifficulty: DifficultyLevel = activeSession.beastModeDifficulty || 'intermediate';
      const holdDifficulty: DifficultyLevel = activeSession.holdTimeDifficulty || 'intermediate';
      
      if (activeSession.beastModeEnabled) {
        setTargetBeastModeChallenge(generateBeastModeChallenge(beastDifficulty));
      } else {
        setTargetBeastModeChallenge(null);
      }
      
      if (activeSession.randomHoldEnabled) {
        setCurrentRandomHoldTime(getRandomHoldTime(holdDifficulty));
      }
      
      setSessionPhase('shooting');
      setShootersWhoShot(new Set());
      setSelectedShooterForScoring(null);
      setSelectedScore(null);
    }
  }, [currentTargetIndex, activeSession?.targets.length, activeSession?.beastModeEnabled, activeSession?.randomHoldEnabled, activeSession?.beastModeDifficulty, activeSession?.holdTimeDifficulty]);

  if (!activeSession) return null;

  const currentTarget = activeSession.targets[currentTargetIndex];
  const baseHoldTime = activeSession.randomHoldEnabled && currentRandomHoldTime 
    ? currentRandomHoldTime 
    : calculateHoldTime(distance, settings.holdTimeSettings);

  const shotsForCurrentTarget = activeSession.shots.filter(
    s => s.targetIndex === currentTargetIndex
  );

  const shootersAlreadyScored = new Set(shotsForCurrentTarget.map(s => s.shooterId));
  const allShootersScored = activeSession.shooters.every(s => shootersAlreadyScored.has(s.id));
  const allShootersShot = activeSession.shooters.every(s => shootersWhoShot.has(s.id));

  const handleDistanceChange = (text: string) => {
    setDistanceInput(text);
    const parsed = parseInt(text, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setDistance(parsed);
    }
  };

  const randomizeBeastMode = () => {
    const beastDifficulty: DifficultyLevel = activeSession?.beastModeDifficulty || 'intermediate';
    setTargetBeastModeChallenge(generateBeastModeChallenge(beastDifficulty));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  };

  const formatHoldTime = (seconds: number): string => {
    if (seconds >= 60) {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
    }
    return `${seconds}s`;
  };

  const getExerciseEmoji = (exercise: string): string => {
    switch (exercise) {
      case 'push-ups': return '💪';
      case 'lunges': return '🦵';
      case 'squats': return '🏋️';
      case 'burpees': return '🔥';
      default: return '💪';
    }
  };

  const randomizeStance = () => {
    const randomIndex = Math.floor(Math.random() * STANCE_CHALLENGES.length);
    setCurrentStance(STANCE_CHALLENGES[randomIndex]);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const startTimer = () => {
    if (timerState !== 'idle') return;
    
    const { delayBeforeHold, audioEnabled, vibrationEnabled } = settings.timerFeedbackSettings;
    const holdTime = Math.round(baseHoldTime);
    
    console.log('[ActiveSession] Starting timer - delay:', delayBeforeHold, 'hold:', holdTime);
    
    if (delayBeforeHold > 0) {
      setTimerState('delay');
      setTimerSeconds(delayBeforeHold);
      timerProgressAnim.setValue(0);
      
      Animated.timing(timerProgressAnim, {
        toValue: 1,
        duration: delayBeforeHold * 1000,
        useNativeDriver: false,
      }).start();
      
      timerIntervalRef.current = setInterval(() => {
        setTimerSeconds(prev => {
          if (prev <= 1) {
            clearInterval(timerIntervalRef.current!);
            playStartHoldTone(audioEnabled, vibrationEnabled);
            startHoldPhase(holdTime, audioEnabled, vibrationEnabled);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      playStartHoldTone(audioEnabled, vibrationEnabled);
      startHoldPhase(holdTime, audioEnabled, vibrationEnabled);
    }
  };

  const startHoldPhase = (holdTime: number, audioEnabled: boolean, vibrationEnabled: boolean) => {
    setTimerState('holding');
    setTimerSeconds(holdTime);
    timerProgressAnim.setValue(0);
    
    Animated.timing(timerProgressAnim, {
      toValue: 1,
      duration: holdTime * 1000,
      useNativeDriver: false,
    }).start();
    
    timerIntervalRef.current = setInterval(() => {
      setTimerSeconds(prev => {
        if (prev <= 1) {
          clearInterval(timerIntervalRef.current!);
          playReleaseTone(audioEnabled, vibrationEnabled);
          setTimerState('complete');
          
          setTimeout(() => {
            setTimerState('idle');
            timerProgressAnim.setValue(0);
            setTimerSeconds(0);
          }, 1500);
          
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const stopTimer = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
    timerProgressAnim.setValue(0);
    setTimerState('idle');
    setTimerSeconds(0);
  };

  const resetTimerForNextShot = () => {
    stopTimer();
  };

  const handleMarkShooterShot = (shooterId: string) => {
    setShootersWhoShot(prev => {
      const newSet = new Set(prev);
      newSet.add(shooterId);
      return newSet;
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    console.log('[ActiveSession] Marked shooter as shot:', shooterId);
  };

  const handleProceedToScoring = () => {
    setSessionPhase('scoring');
    setSelectedShooterForScoring(null);
    setSelectedScore(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    console.log('[ActiveSession] Proceeding to scoring phase');
  };

  const handleSelectShooterForScoring = (shooterId: string) => {
    setSelectedShooterForScoring(shooterId);
    
    // If shooter already has a score, pre-populate it for editing
    const existingShot = shotsForCurrentTarget.find(s => s.shooterId === shooterId);
    if (existingShot) {
      setSelectedScore(existingShot.score);
      setScorePhotoUri(existingShot.scorePhotoUri || null);
      console.log('[ActiveSession] Selected already-scored shooter for editing:', shooterId, 'score:', existingShot.score);
    } else {
      setSelectedScore(null);
      setScorePhotoUri(null);
      console.log('[ActiveSession] Selected shooter for scoring:', shooterId);
    }
    
    Haptics.selectionAsync();
  };

  const handleScoreSelect = (score: number) => {
    if (isProcessingScore || !selectedShooterForScoring) {
      console.log('[ActiveSession] Score tap ignored - no shooter selected or processing');
      return;
    }
    
    setSelectedScore(score);
    Haptics.selectionAsync();
    console.log('[ActiveSession] Score selected:', score);
  };

  const handleTakeScorePhoto = async () => {
    if (Platform.OS === 'web') {
      return;
    }
    
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Camera access is needed to take photos.');
      return;
    }
    
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });
    
    if (!result.canceled && result.assets[0]) {
      setScorePhotoUri(result.assets[0].uri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      console.log('[ActiveSession] Score photo taken');
    }
  };

  const handleRemoveScorePhoto = () => {
    setScorePhotoUri(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleConfirmScore = () => {
    if (selectedScore === null || !activeSession || !selectedShooterForScoring) {
      console.log('[ActiveSession] Confirm failed: no score or shooter selected');
      return;
    }
    
    if (isProcessingScore) {
      console.log('[ActiveSession] Confirm ignored - already processing');
      return;
    }
    
    const shooter = activeSession.shooters.find(s => s.id === selectedShooterForScoring);
    if (!shooter) {
      console.log('[ActiveSession] Confirm failed: shooter not found');
      return;
    }
    
    setIsProcessingScore(true);
    
    // Check if this shooter already has a score for this target (updating vs new)
    const existingShot = shotsForCurrentTarget.find(s => s.shooterId === selectedShooterForScoring);
    
    if (existingShot) {
      console.log('[ActiveSession] Updating existing score:', existingShot.score, '->', selectedScore, 'for shooter:', shooter.name);
      updateShot(existingShot.id, {
        score: selectedScore,
        scorePhotoUri: scorePhotoUri || undefined,
      });
      setLastRecordedScore(selectedScore);
      
      scoreConfirmAnim.setValue(1);
      Animated.timing(scoreConfirmAnim, {
        toValue: 0,
        duration: 1500,
        useNativeDriver: true,
      }).start();
      
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      console.log('[ActiveSession] Processing new score:', selectedScore, 'for shooter:', shooter.name, 'target:', currentTargetIndex + 1);

      const result = addShot({
        targetIndex: currentTargetIndex,
        shooterId: shooter.id,
        score: selectedScore,
        distance,
        holdTime: baseHoldTime,
        notes: '',
        stance: currentStance?.name || 'Two Feet',
        beastModeExercise: targetBeastModeChallenge?.exercise,
        beastModeReps: targetBeastModeChallenge?.reps,
        scorePhotoUri: scorePhotoUri || undefined,
      });

      if (result) {
        console.log('[ActiveSession] Shot recorded successfully:', result.id);
        setLastRecordedScore(selectedScore);
        
        scoreConfirmAnim.setValue(1);
        Animated.timing(scoreConfirmAnim, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: true,
        }).start();
        
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        console.log('[ActiveSession] Shot recording FAILED');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    }
    
    setSelectedScore(null);
    setSelectedShooterForScoring(null);
    setIsProcessingScore(false);
    setScorePhotoUri(null);
    resetTimerForNextShot();

    const newScoredCount = shootersAlreadyScored.size + (existingShot ? 0 : 1);
    if (newScoredCount >= activeSession.shooters.length) {
      setTimeout(() => {
        handleMoveToNextTarget();
      }, 500);
    }
  };

  const handleMoveToNextTarget = () => {
    if (!activeSession) return;
    
    if (currentTargetIndex < activeSession.targets.length - 1) {
      setCurrentTargetIndex(prev => prev + 1);
    } else if (activeSession.buildAsYouShoot) {
      const nextTargetIndex = activeSession.targets.length;
      setCurrentTargetIndex(nextTargetIndex);
      setShowAddTarget(true);
    } else {
      completeSessionAndNavigate();
    }
  };

  const completeSessionAndNavigate = async () => {
    const finalStepCount = pedometer.isTracking ? pedometer.stopTracking() : 0;
    await completeSession(createCourse, finalStepCount);
    router.replace('/session-summary');
  };

  const handleCompleteSession = async () => {
    const finalStepCount = pedometer.isTracking ? pedometer.stopTracking() : 0;
    await completeSession(createCourse, finalStepCount);
    router.replace('/session-summary');
  };

  const handleAbandon = () => {
    Alert.alert(
      'Abandon Session',
      `Are you sure you want to abandon this session? You have ${activeSession?.shots.length || 0} shot(s) recorded that will be lost.`,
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

  const renderShootingPhase = () => (
    <>
      <View style={styles.phaseHeader}>
        <Text style={styles.phaseTitle}>🎯 Shooting Phase</Text>
        <Text style={styles.phaseSubtitle}>Mark each shooter after they complete their shot</Text>
      </View>

      <View style={styles.shooterSection}>
        <Text style={styles.shooterLabel}>Shooters</Text>
        <View style={styles.shooterList}>
          {activeSession.shooters.map((shooter) => {
            const hasShot = shootersWhoShot.has(shooter.id);
            return (
              <TouchableOpacity
                key={shooter.id}
                style={[
                  styles.shooterCard,
                  hasShot && styles.shooterCardComplete,
                  { borderColor: shooter.color },
                ]}
                onPress={() => !hasShot && handleMarkShooterShot(shooter.id)}
                disabled={hasShot}
              >
                {getShooterPhoto(shooter) ? (
                  <Image source={{ uri: getShooterPhoto(shooter) }} style={styles.shooterAvatar} />
                ) : (
                  <View style={[styles.shooterDot, { backgroundColor: shooter.color }]} />
                )}
                <Text style={[styles.shooterCardName, hasShot && styles.shooterCardNameComplete]}>
                  {shooter.name}
                </Text>
                {hasShot ? (
                  <View style={styles.shotBadge}>
                    <Check color={colors.success} size={16} />
                    <Text style={styles.shotBadgeText}>Shot</Text>
                  </View>
                ) : (
                  <Text style={styles.tapToMark}>Tap when done</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {allShootersShot && (
        <TouchableOpacity style={styles.proceedButton} onPress={handleProceedToScoring}>
          <Text style={styles.proceedButtonText}>All Shots Complete - Enter Scores</Text>
        </TouchableOpacity>
      )}
    </>
  );

  const renderScoringPhase = () => (
    <>
      <View style={styles.phaseHeader}>
        <Text style={styles.phaseTitle}>📝 Scoring Phase</Text>
        <Text style={styles.phaseSubtitle}>Select a shooter, then enter their score</Text>
      </View>

      <View style={styles.shooterSection}>
        <Text style={styles.shooterLabel}>Select Shooter to Score</Text>
        <View style={styles.shooterRow}>
          {activeSession.shooters.map((shooter) => {
            const isScored = shootersAlreadyScored.has(shooter.id);
            const isSelected = selectedShooterForScoring === shooter.id;
            return (
              <TouchableOpacity
                key={shooter.id}
                style={[
                  styles.shooterChip,
                  isSelected && styles.shooterChipActive,
                  isScored && !isSelected && styles.shooterChipScored,
                  { borderColor: shooter.color },
                ]}
                onPress={() => handleSelectShooterForScoring(shooter.id)}
              >
                {getShooterPhoto(shooter) ? (
                  <Image source={{ uri: getShooterPhoto(shooter) }} style={styles.shooterChipAvatar} />
                ) : (
                  <View style={[styles.shooterDot, { backgroundColor: shooter.color }]} />
                )}
                <Text
                  style={[
                    styles.shooterName,
                    isSelected && styles.shooterNameActive,
                    isScored && styles.shooterNameScored,
                  ]}
                >
                  {shooter.name}
                </Text>
                {isScored && (
                  <View style={styles.shooterScored}>
                    <Check color={colors.success} size={14} />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {selectedShooterForScoring && (
        <View style={styles.scoreSection}>
          <View style={styles.scoreLabelRow}>
            <Text style={styles.scoreLabel}>
              {shootersAlreadyScored.has(selectedShooterForScoring) ? 'Update score for' : 'Score for'} {activeSession.shooters.find(s => s.id === selectedShooterForScoring)?.name}
            </Text>
          </View>
          
          {lastRecordedScore !== null && (
            <Animated.View style={[
              styles.scoreConfirmation,
              { opacity: scoreConfirmAnim }
            ]}>
              <Check color={colors.success} size={16} />
              <Text style={styles.scoreConfirmationText}>
                Score {lastRecordedScore} saved!
              </Text>
            </Animated.View>
          )}
          
          <View style={styles.scoreGrid}>
            {SCORE_OPTIONS.map((score) => (
              <TouchableOpacity
                key={score}
                style={[
                  styles.scoreButton,
                  selectedScore === score && styles.scoreButtonSelected,
                ]}
                onPress={() => handleScoreSelect(score)}
              >
                <Text
                  style={[
                    styles.scoreButtonText,
                    selectedScore === score && styles.scoreButtonTextSelected,
                  ]}
                >
                  {score}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          
          {Platform.OS !== 'web' && (
            <View style={styles.scorePhotoSection}>
              {scorePhotoUri ? (
                <View style={styles.scorePhotoPreview}>
                  <Image source={{ uri: scorePhotoUri }} style={styles.scorePhotoImage} />
                  <TouchableOpacity style={styles.removePhotoButton} onPress={handleRemoveScorePhoto}>
                    <X color={colors.text} size={16} />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity style={styles.takePhotoButton} onPress={handleTakeScorePhoto}>
                  <Camera color={colors.accent} size={20} />
                  <Text style={styles.takePhotoText}>Add Score Photo</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      )}

      {!selectedShooterForScoring && !allShootersScored && (
        <View style={styles.selectShooterPrompt}>
          <User color={colors.textMuted} size={32} />
          <Text style={styles.selectShooterText}>Select a shooter above to enter their score</Text>
        </View>
      )}
    </>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.abandonButton} onPress={handleAbandon}>
          <X color={colors.error} size={22} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.courseName}>{activeSession.courseName}</Text>
          <Text style={styles.targetProgress}>
            {activeSession.buildAsYouShoot 
              ? `Target ${activeSession.targets.length > 0 ? currentTargetIndex + 1 : 1}`
              : `Target ${currentTargetIndex + 1} of ${activeSession.targets.length}`}
          </Text>
          {pedometer.isAvailable && pedometer.isTracking && (
            <View style={styles.stepCounter}>
              <Activity color={colors.secondary} size={14} />
              <Text style={styles.stepCountText}>{pedometer.stepCount.toLocaleString()} steps</Text>
            </View>
          )}
        </View>
        <View style={{ width: 44 }} />
      </View>

      {!activeSession.buildAsYouShoot && (
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${((currentTargetIndex + 1) / activeSession.targets.length) * 100}%`,
              },
            ]}
          />
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.targetCard}>
          <View style={styles.targetHeader}>
            <View style={styles.targetIconContainer}>
              <Target color={colors.error} size={28} />
            </View>
            <View style={styles.targetInfo}>
              <Text style={styles.targetNumber}>Target {currentTarget?.number || currentTargetIndex + 1}</Text>
              <View style={styles.distanceInputRow}>
                <TextInput
                  style={styles.distanceInput}
                  value={distanceInput}
                  onChangeText={handleDistanceChange}
                  keyboardType="number-pad"
                  maxLength={3}
                  selectTextOnFocus
                />
                <Text style={styles.distanceUnit}>yards</Text>
              </View>
            </View>
          </View>

          <View style={styles.holdTimeSection}>
            <View style={styles.holdTimeRow}>
              <View style={styles.holdTimeContainer}>
                <Clock color={colors.secondary} size={18} />
                <Text style={styles.holdTimeLabel}>
                  {activeSession.randomHoldEnabled ? 'Random Hold:' : 'Hold Time:'}
                </Text>
                <Text style={styles.holdTimeValue}>
                  {formatHoldTime(Math.round(baseHoldTime))}
                </Text>
                {activeSession.randomHoldEnabled && (
                  <TouchableOpacity 
                    style={styles.rerollHoldButton}
                    onPress={() => {
                      const holdDifficulty: DifficultyLevel = activeSession?.holdTimeDifficulty || 'intermediate';
                      setCurrentRandomHoldTime(getRandomHoldTime(holdDifficulty));
                    }}
                  >
                    <Shuffle color={colors.secondary} size={14} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
            <View style={styles.timerButtonRow}>
              {timerState === 'idle' ? (
                <TouchableOpacity style={styles.timerButton} onPress={startTimer}>
                  <Play color={colors.text} size={18} fill={colors.text} />
                  <Text style={styles.timerButtonText}>Start Timer</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity style={styles.timerButtonStop} onPress={stopTimer}>
                  <Square color={colors.text} size={16} fill={colors.text} />
                  <Text style={styles.timerButtonText}>Stop Timer</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {timerState !== 'idle' && (
            <View style={styles.timerDisplay}>
              <View style={styles.timerProgressBar}>
                <Animated.View
                  style={[
                    styles.timerProgressFill,
                    {
                      width: timerProgressAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0%', '100%'],
                      }),
                      backgroundColor: timerState === 'delay' ? colors.warning : 
                                       timerState === 'holding' ? colors.secondary : colors.success,
                    },
                  ]}
                />
              </View>
              <View style={styles.timerInfo}>
                <Text style={[
                  styles.timerStateLabel,
                  { color: timerState === 'delay' ? colors.warning : 
                           timerState === 'holding' ? colors.secondary : colors.success }
                ]}>
                  {timerState === 'delay' ? 'PREPARE' : 
                   timerState === 'holding' ? 'HOLD' : 'RELEASE!'}
                </Text>
                <Text style={styles.timerCountdown}>
                  {timerState === 'complete' ? '✓' : `${timerSeconds}s`}
                </Text>
              </View>
            </View>
          )}

          <View style={styles.stanceRow}>
            <View style={styles.stanceInfo}>
              <User color={colors.textSecondary} size={18} />
              <Text style={styles.stanceLabel}>Stance:</Text>
              <Text style={styles.stanceValue}>{currentStance?.name || 'Two Feet'}</Text>
            </View>
            <TouchableOpacity style={styles.randomizeButton} onPress={randomizeStance}>
              <Shuffle color={colors.accent} size={16} />
              <Text style={styles.randomizeText}>Random</Text>
            </TouchableOpacity>
          </View>
          {currentStance && currentStance.id !== 'two_feet' && (
            <Text style={styles.stanceDescription}>{currentStance.description}</Text>
          )}
        </View>

        {activeSession.beastModeEnabled && targetBeastModeChallenge && (
          <View style={styles.beastModeCard}>
            <View style={styles.beastModeHeader}>
              <View style={styles.beastModeIconContainer}>
                <Flame color={colors.error} size={28} />
              </View>
              <View style={styles.beastModeInfo}>
                <Text style={styles.beastModeTitle}>BEAST MODE</Text>
                <Text style={styles.beastModeSubtitle}>All shooters complete this before shooting!</Text>
              </View>
            </View>
            <View style={styles.beastModeExercise}>
              <Text style={styles.beastModeEmoji}>{getExerciseEmoji(targetBeastModeChallenge.exercise)}</Text>
              <Text style={styles.beastModeReps}>{targetBeastModeChallenge.reps}</Text>
              <Text style={styles.beastModeExerciseName}>
                {targetBeastModeChallenge.exercise.toUpperCase()}
              </Text>
            </View>
            <TouchableOpacity style={styles.beastModeReroll} onPress={randomizeBeastMode}>
              <Shuffle color={colors.error} size={16} />
              <Text style={styles.beastModeRerollText}>New Exercise</Text>
            </TouchableOpacity>
          </View>
        )}

        {sessionPhase === 'shooting' ? renderShootingPhase() : renderScoringPhase()}
      </ScrollView>

      {sessionPhase === 'scoring' && selectedShooterForScoring && selectedScore !== null ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
          <TouchableOpacity
            style={[
              styles.confirmButton,
              isProcessingScore && styles.confirmButtonDisabled,
            ]}
            onPress={handleConfirmScore}
            disabled={isProcessingScore}
            testID="confirm-score-button"
          >
            <Text style={styles.confirmButtonText}>
              {shootersAlreadyScored.has(selectedShooterForScoring) ? 'Update Score' : 'Confirm Score'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <Modal
        visible={showAddTarget || needsFirstTarget}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          if (!needsFirstTarget) {
            setShowAddTarget(false);
          }
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.addTargetModalContent, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.addTargetHeader}>
              <Text style={styles.addTargetTitle}>
                {needsFirstTarget ? `Create Target 1` : `Add Target ${activeSession.targets.length + 1}`}
              </Text>
              {!needsFirstTarget && (
                <TouchableOpacity 
                  style={styles.finishSessionButton}
                  onPress={handleCompleteSession}
                >
                  <CheckCircle color={colors.success} size={20} />
                  <Text style={styles.finishSessionText}>Finish Session</Text>
                </TouchableOpacity>
              )}
            </View>

            <ScrollView 
              style={styles.addTargetFormScroll} 
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
            >
              {activeSession.beastModeEnabled && targetBeastModeChallenge && (
                <View style={styles.beastModeCardCompact}>
                  <View style={styles.beastModeHeaderCompact}>
                    <Flame color={colors.error} size={22} />
                    <Text style={styles.beastModeTitleCompact}>BEAST MODE</Text>
                  </View>
                  <View style={styles.beastModeExerciseCompact}>
                    <Text style={styles.beastModeEmojiCompact}>{getExerciseEmoji(targetBeastModeChallenge.exercise)}</Text>
                    <Text style={styles.beastModeRepsCompact}>{targetBeastModeChallenge.reps}</Text>
                    <Text style={styles.beastModeExerciseNameCompact}>
                      {targetBeastModeChallenge.exercise.toUpperCase()}
                    </Text>
                  </View>
                  <TouchableOpacity style={styles.beastModeRerollCompact} onPress={randomizeBeastMode}>
                    <Shuffle color={colors.error} size={14} />
                    <Text style={styles.beastModeRerollTextCompact}>New Exercise</Text>
                  </TouchableOpacity>
                </View>
              )}
              
              <View style={styles.addTargetForm}>
                <View style={styles.addTargetRow}>
                  <Text style={styles.addTargetLabel}>Distance (yards)</Text>
                  <TextInput
                    style={styles.addTargetInput}
                    value={distanceInput}
                    onChangeText={handleDistanceChange}
                    keyboardType="number-pad"
                    placeholder="20"
                    placeholderTextColor={colors.textMuted}
                  />
                </View>
                
                <View style={styles.addTargetRow}>
                  <Text style={styles.addTargetLabel}>Target Brand</Text>
                  <TextInput
                    style={styles.addTargetInput}
                    value={newTargetBrand}
                    onChangeText={setNewTargetBrand}
                    placeholder="Enter brand name"
                    placeholderTextColor={colors.textMuted}
                  />
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                    {TARGET_BRAND_SUGGESTIONS.map((brand) => (
                      <TouchableOpacity
                        key={brand}
                        style={[styles.chip, newTargetBrand === brand && styles.chipSelected]}
                        onPress={() => setNewTargetBrand(brand)}
                      >
                        <Text style={[styles.chipText, newTargetBrand === brand && styles.chipTextSelected]}>
                          {brand}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
                
                <View style={styles.addTargetRow}>
                  <Text style={styles.addTargetLabel}>Animal Type</Text>
                  <TouchableOpacity
                    style={styles.animalDropdown}
                    onPress={() => setShowAnimalPicker(true)}
                  >
                    <Text style={[styles.animalDropdownText, !newTargetAnimal && styles.animalDropdownPlaceholder]}>
                      {newTargetAnimal || 'Select animal type'}
                    </Text>
                    <ChevronDown color={colors.textSecondary} size={20} />
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>
            
            <TouchableOpacity
              style={styles.addTargetButton}
              onPress={() => {
                const newTargetNumber = activeSession.targets.length + 1;
                console.log('[ActiveSession] Adding target #', newTargetNumber);
                
                const result = addTarget({
                  distance: distance,
                  notes: '',
                  targetBrand: newTargetBrand || undefined,
                  targetAnimalType: newTargetAnimal || undefined,
                });
                
                if (result) {
                  console.log('[ActiveSession] Target added successfully, id:', result.id);
                  const newIndex = activeSession.targets.length;
                  console.log('[ActiveSession] Setting currentTargetIndex to', newIndex);
                  setCurrentTargetIndex(newIndex);
                  setShowAddTarget(false);
                  setNeedsFirstTarget(false);
                  setNewTargetBrand('');
                  setNewTargetAnimal('');
                  setDistanceInput('20');
                  setDistance(20);
                  
                  const beastDifficulty: DifficultyLevel = activeSession.beastModeDifficulty || 'intermediate';
                  if (activeSession.beastModeEnabled) {
                    setTargetBeastModeChallenge(generateBeastModeChallenge(beastDifficulty));
                  }
                  setSessionPhase('shooting');
                  setShootersWhoShot(new Set());
                } else {
                  console.error('[ActiveSession] Failed to add target');
                  Alert.alert('Error', 'Failed to add target. Please try again.');
                }
              }}
            >
              <Plus color={colors.text} size={20} />
              <Text style={styles.addTargetButtonText}>
                {needsFirstTarget ? 'Create Target & Start Scoring' : 'Add Target & Continue'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showAnimalPicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAnimalPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Animal Type</Text>
              <TouchableOpacity onPress={() => setShowAnimalPicker(false)}>
                <X color={colors.text} size={24} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={TARGET_ANIMALS}
              keyExtractor={(item) => item}
              showsVerticalScrollIndicator={false}
              style={styles.animalList}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.animalOption,
                    newTargetAnimal === item && styles.animalOptionSelected,
                  ]}
                  onPress={() => {
                    setNewTargetAnimal(item);
                    setShowAnimalPicker(false);
                    Haptics.selectionAsync();
                  }}
                >
                  <Text
                    style={[
                      styles.animalOptionText,
                      newTargetAnimal === item && styles.animalOptionTextSelected,
                    ]}
                  >
                    {item}
                  </Text>
                  {newTargetAnimal === item && (
                    <Check color={colors.accent} size={20} />
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  abandonButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.error + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    alignItems: 'center',
  },
  courseName: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: colors.text,
  },
  targetProgress: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  stepCounter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: colors.secondary + '15',
    borderRadius: 12,
  },
  stepCountText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.secondary,
  },
  progressBar: {
    height: 4,
    backgroundColor: colors.border,
    marginHorizontal: 20,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 2,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 180,
  },
  targetCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  targetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  targetIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.error + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  targetNumber: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  targetInfo: {
    flex: 1,
  },
  distanceInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  distanceInput: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: colors.text,
    backgroundColor: colors.cardLight,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    minWidth: 80,
    textAlign: 'center',
  },
  distanceUnit: {
    fontSize: 16,
    color: colors.textSecondary,
    marginLeft: 8,
  },
  holdTimeSection: {
    marginBottom: 12,
  },
  holdTimeRow: {
    marginBottom: 10,
  },
  holdTimeContainer: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: colors.cardLight,
    borderRadius: 12,
    padding: 14,
    gap: 8,
  },
  timerButtonRow: {
    flexDirection: 'row' as const,
  },
  randomizeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.accent + '20',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
  },
  randomizeText: {
    fontSize: 13,
    fontWeight: '500' as const,
    color: colors.accent,
  },
  stanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stanceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardLight,
    borderRadius: 12,
    padding: 14,
    gap: 8,
    flex: 1,
    marginRight: 10,
  },
  stanceLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  stanceValue: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
  },
  stanceDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 8,
    fontStyle: 'italic' as const,
  },
  holdTimeLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  holdTimeValue: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.secondary,
  },
  rerollHoldButton: {
    padding: 6,
    marginLeft: 4,
  },
  timerButton: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: colors.secondary,
    borderRadius: 12,
    paddingVertical: 14,
    gap: 8,
  },
  timerButtonStop: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: colors.error,
    borderRadius: 12,
    paddingVertical: 14,
    gap: 8,
  },
  timerButtonText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.text,
  },
  timerDisplay: {
    marginTop: 12,
    backgroundColor: colors.cardLight,
    borderRadius: 12,
    padding: 14,
  },
  timerProgressBar: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: 'hidden' as const,
    marginBottom: 10,
  },
  timerProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  timerInfo: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
  },
  timerStateLabel: {
    fontSize: 14,
    fontWeight: '700' as const,
    letterSpacing: 1,
  },
  timerCountdown: {
    fontSize: 24,
    fontWeight: '800' as const,
    color: colors.text,
  },
  phaseHeader: {
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  phaseTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 4,
  },
  phaseSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  beastModeCard: {
    backgroundColor: colors.error + '15',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: colors.error + '40',
    alignItems: 'center',
  },
  beastModeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    width: '100%',
  },
  beastModeIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.error + '30',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  beastModeInfo: {
    flex: 1,
  },
  beastModeTitle: {
    fontSize: 18,
    fontWeight: '800' as const,
    color: colors.error,
    letterSpacing: 1,
  },
  beastModeSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  beastModeExercise: {
    alignItems: 'center',
    marginBottom: 16,
  },
  beastModeEmoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  beastModeReps: {
    fontSize: 56,
    fontWeight: '900' as const,
    color: colors.error,
    lineHeight: 60,
  },
  beastModeExerciseName: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: colors.text,
    letterSpacing: 2,
    marginTop: 4,
  },
  beastModeReroll: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  beastModeRerollText: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: colors.error,
  },
  beastModeCardCompact: {
    backgroundColor: colors.error + '15',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderWidth: 2,
    borderColor: colors.error + '40',
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  beastModeHeaderCompact: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  beastModeTitleCompact: {
    fontSize: 14,
    fontWeight: '800' as const,
    color: colors.error,
    letterSpacing: 1,
  },
  beastModeExerciseCompact: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
  },
  beastModeEmojiCompact: {
    fontSize: 20,
  },
  beastModeRepsCompact: {
    fontSize: 24,
    fontWeight: '900' as const,
    color: colors.error,
  },
  beastModeExerciseNameCompact: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: colors.text,
    letterSpacing: 1,
  },
  beastModeRerollCompact: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: colors.card,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
  },
  beastModeRerollTextCompact: {
    fontSize: 12,
    fontWeight: '500' as const,
    color: colors.error,
  },
  shooterSection: {
    marginBottom: 20,
  },
  shooterLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  shooterList: {
    gap: 10,
  },
  shooterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 2,
  },
  shooterCardComplete: {
    backgroundColor: colors.success + '10',
  },
  shooterCardName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
    marginLeft: 12,
  },
  shooterCardNameComplete: {
    color: colors.success,
  },
  shotBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.success + '20',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
  },
  shotBadgeText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.success,
  },
  tapToMark: {
    fontSize: 13,
    color: colors.textMuted,
  },
  proceedButton: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    marginTop: 8,
  },
  proceedButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
  },
  shooterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  shooterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 2,
    gap: 8,
  },
  shooterChipActive: {
    backgroundColor: colors.accent + '20',
  },
  shooterChipScored: {
    backgroundColor: colors.success + '10',
    opacity: 0.7,
  },
  shooterDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  shooterAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 4,
  },
  shooterChipAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  shooterName: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  shooterNameActive: {
    color: colors.text,
    fontWeight: '500' as const,
  },
  shooterNameScored: {
    color: colors.success,
  },
  shooterScored: {
    marginLeft: 4,
  },
  selectShooterPrompt: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  selectShooterText: {
    fontSize: 15,
    color: colors.textMuted,
    textAlign: 'center',
  },
  scoreSection: {
    marginBottom: 20,
  },
  scoreLabelRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 8,
  },
  scoreLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  scoreConfirmation: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: colors.success + '20',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 12,
    gap: 6,
  },
  scoreConfirmationText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.success,
  },
  scoreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  scoreButton: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.border,
  },
  scoreButtonSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  scoreButtonText: {
    fontSize: 22,
    fontWeight: '600' as const,
    color: colors.text,
  },
  scoreButtonTextSelected: {
    color: colors.text,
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
  confirmButton: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: colors.border,
  },
  confirmButtonText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: colors.text,
  },
  addTargetModalContent: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '65%',
  },
  addTargetHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 16,
  },
  addTargetTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: colors.text,
  },
  finishSessionButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    backgroundColor: colors.success + '20',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  finishSessionText: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: colors.success,
  },
  addTargetFormScroll: {
    maxHeight: 300,
  },
  addTargetForm: {
    gap: 14,
    marginBottom: 16,
  },
  addTargetRow: {
    gap: 8,
  },
  addTargetLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  addTargetInput: {
    backgroundColor: colors.cardLight,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipScroll: {
    marginHorizontal: -4,
  },
  chip: {
    backgroundColor: colors.cardLight,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: {
    backgroundColor: colors.accent + '20',
    borderColor: colors.accent,
  },
  chipText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  chipTextSelected: {
    color: colors.accent,
    fontWeight: '600' as const,
  },
  addTargetButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: colors.accent,
    borderRadius: 14,
    padding: 16,
  },
  addTargetButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
  },
  scorePhotoSection: {
    marginTop: 16,
  },
  takePhotoButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 2,
    borderColor: colors.accent + '40',
    borderStyle: 'dashed' as const,
  },
  takePhotoText: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: colors.accent,
  },
  scorePhotoPreview: {
    position: 'relative' as const,
    borderRadius: 12,
    overflow: 'hidden' as const,
  },
  scorePhotoImage: {
    width: '100%',
    height: 150,
    borderRadius: 12,
  },
  removePhotoButton: {
    position: 'absolute' as const,
    top: 8,
    right: 8,
    backgroundColor: colors.error,
    borderRadius: 16,
    width: 32,
    height: 32,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  animalDropdown: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: colors.cardLight,
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  animalDropdownText: {
    fontSize: 16,
    color: colors.text,
  },
  animalDropdownPlaceholder: {
    color: colors.textMuted,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end' as const,
  },
  modalContent: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: colors.text,
  },
  animalList: {
    padding: 12,
  },
  animalOption: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 4,
  },
  animalOptionSelected: {
    backgroundColor: colors.accent + '20',
  },
  animalOptionText: {
    fontSize: 16,
    color: colors.text,
  },
  animalOptionTextSelected: {
    color: colors.accent,
    fontWeight: '600' as const,
  },
});
