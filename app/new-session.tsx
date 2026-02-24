import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Image,
  Platform,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, Stack, useLocalSearchParams } from 'expo-router';
import { Plus, Target, Users, X, Crosshair, ChevronRight, Flame, Map, Shuffle, Clock, Camera, User, AlignHorizontalJustifyCenter } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import colors from '@/constants/colors';
import { useSessions } from '@/providers/SessionProvider';
import { useCourses } from '@/providers/CourseProvider';
import { useEquipment } from '@/providers/EquipmentProvider';
import { useSettings } from '@/providers/SettingsProvider';
import { Shooter, Target as TargetType, DifficultyLevel } from '@/types/archery';

export default function NewSessionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ 
    courseId?: string; 
    holdTimeDifficulty?: DifficultyLevel;
    beastModeDifficulty?: DifficultyLevel;
  }>();
  const { createSession } = useSessions();
  const { courses } = useCourses();
  const { profiles, lastUsedProfile, setLastUsed } = useEquipment();
  const { settings } = useSettings();

  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(params.courseId || null);
  const [customCourseName, setCustomCourseName] = useState('');
  const [shooters, setShooters] = useState<Shooter[]>([]);
  const [buildAsYouShoot, setBuildAsYouShoot] = useState(!params.courseId);
  const [holdTimeDifficulty, setHoldTimeDifficulty] = useState<DifficultyLevel>(params.holdTimeDifficulty || 'intermediate');
  const [beastModeDifficulty, setBeastModeDifficulty] = useState<DifficultyLevel>(params.beastModeDifficulty || 'intermediate');

  React.useEffect(() => {
    const userName = settings.userName && settings.userName !== 'Archer' ? settings.userName : 'Archer 1';
    setShooters([{ 
      id: '1', 
      name: userName, 
      color: colors.shooterColors[0],
      photoUri: settings.profileImageUri,
      isOwner: true,
    }]);
    if (!params.courseId) {
      setBuildAsYouShoot(true);
    }
  }, [settings.userName, settings.profileImageUri, params.courseId]);
  const [beastModeEnabled, setBeastModeEnabled] = useState(!!params.courseId);
  const [randomHoldEnabled, setRandomHoldEnabled] = useState(!!params.courseId);
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(
    lastUsedProfile?.id ?? null
  );

  const selectedCourse = selectedCourseId ? courses.find(c => c.id === selectedCourseId) : null;

  const addShooter = () => {
    if (shooters.length >= 20) return;
    const newId = (shooters.length + 1).toString();
    setShooters([
      ...shooters,
      {
        id: newId,
        name: `Archer ${shooters.length + 1}`,
        color: colors.shooterColors[shooters.length % colors.shooterColors.length],
      },
    ]);
  };

  const randomizeShooterOrder = () => {
    const shuffled = [...shooters].sort(() => Math.random() - 0.5);
    setShooters(shuffled.map((s, i) => ({
      ...s,
      color: colors.shooterColors[i % colors.shooterColors.length],
    })));
  };

  const removeShooter = (id: string) => {
    if (shooters.length <= 1) return;
    setShooters(shooters.filter(s => s.id !== id));
  };

  const updateShooterName = (id: string, name: string) => {
    setShooters(shooters.map(s => s.id === id ? { ...s, name } : s));
  };

  const pickShooterPhoto = async (shooterId: string) => {
    if (Platform.OS === 'web') {
      return;
    }
    
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
      });
      
      if (!result.canceled && result.assets[0]) {
        setShooters(shooters.map(s => 
          s.id === shooterId ? { ...s, photoUri: result.assets[0].uri } : s
        ));
      }
    } catch (error) {
      console.error('[NewSession] Failed to pick shooter photo:', error);
      Alert.alert('Error', 'Failed to pick photo. Please try again.');
    }
  };

  const selectedEquipment = selectedEquipmentId 
    ? profiles.find(p => p.id === selectedEquipmentId) 
    : null;

  const handleStartSession = async () => {
    let targets: TargetType[];
    let courseName: string;

    if (selectedCourse) {
      targets = selectedCourse.targets;
      courseName = selectedCourse.name;
    } else {
      if (!customCourseName.trim()) {
        Alert.alert('Course Name Required', 'Please enter a name for your course. This will be saved for future use.');
        return;
      }
      targets = [];
      courseName = customCourseName.trim();
    }

    if (selectedEquipmentId) {
      await setLastUsed(selectedEquipmentId);
    }

    createSession(
      courseName,
      shooters,
      targets,
      beastModeEnabled,
      selectedCourse?.id,
      undefined,
      selectedEquipmentId ?? undefined,
      !selectedCourse,
      randomHoldEnabled,
      holdTimeDifficulty,
      beastModeDifficulty
    );

    router.replace('/active-session');
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
        }}
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Course</Text>
          
          {/* Quick Start Options */}
          <View style={styles.courseGroup}>
            <Text style={styles.courseGroupLabel}>Quick Start</Text>
            <TouchableOpacity
              style={[
                styles.courseOptionLarge,
                buildAsYouShoot && styles.courseOptionSelected,
              ]}
              onPress={() => {
                setBuildAsYouShoot(true);
                setSelectedCourseId(null);
              }}
            >
              <View style={styles.courseOptionHeader}>
                <Map color={buildAsYouShoot ? colors.accent : colors.textSecondary} size={24} />
                <Text
                  style={[
                    styles.courseOptionText,
                    buildAsYouShoot && styles.courseOptionTextSelected,
                  ]}
                >
                  Walking Course
                </Text>
              </View>
              <Text style={styles.courseTargetCount}>Add targets as you shoot</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.courseOptionLarge}
              onPress={() => router.push('/static-line-session')}
            >
              <View style={styles.courseOptionHeader}>
                <AlignHorizontalJustifyCenter color={colors.secondary} size={24} />
                <Text style={styles.courseOptionText}>
                  Static Line
                </Text>
              </View>
              <Text style={styles.courseTargetCount}>Fixed distance with rounds</Text>
            </TouchableOpacity>
          </View>

          {/* Saved Courses Section */}
          {courses.length > 0 && (
            <View style={styles.courseGroup}>
              <View style={styles.courseGroupHeaderRow}>
                <Text style={styles.courseGroupLabel}>Saved Courses</Text>
                <TouchableOpacity
                  onPress={() => router.push({
                    pathname: '/select-course-modal',
                    params: { returnTo: 'new-session' }
                  })}
                  style={styles.viewAllButton}
                >
                  <Text style={styles.viewAllButtonText}>View All</Text>
                  <ChevronRight size={16} color={colors.accent} />
                </TouchableOpacity>
              </View>
              
              {/* Show first 2 courses with scrollable option */}
              {courses.slice(0, 2).map((course) => (
                <TouchableOpacity
                  key={course.id}
                  style={[
                    styles.courseOptionLarge,
                    selectedCourseId === course.id && styles.courseOptionSelected,
                  ]}
                  onPress={() => {
                    setSelectedCourseId(course.id);
                    setBuildAsYouShoot(false);
                  }}
                >
                  <View style={styles.courseOptionHeader}>
                    <Target
                      color={selectedCourseId === course.id ? colors.accent : colors.textSecondary}
                      size={24}
                    />
                    <Text
                      style={[
                        styles.courseOptionText,
                        selectedCourseId === course.id && styles.courseOptionTextSelected,
                      ]}
                    >
                      {course.name}
                    </Text>
                  </View>
                  <Text style={styles.courseTargetCount}>{course.targets.length} targets</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {buildAsYouShoot && (
            <View style={styles.customCourseOptions}>
              <View style={styles.courseNameInputContainer}>
                <Text style={styles.courseNameLabel}>Course Name *</Text>
                <TextInput
                  style={styles.courseNameInput}
                  placeholder="e.g., Backyard Course, Club 3D"
                  placeholderTextColor={colors.textMuted}
                  value={customCourseName}
                  onChangeText={setCustomCourseName}
                />
                <Text style={styles.courseNameHint}>This course will be saved for future use</Text>
              </View>
              <View style={styles.buildAsYouShootInfo}>
                <Map color={colors.accent} size={18} />
                <Text style={styles.buildAsYouShootText}>
                  Add targets dynamically as you walk the course
                </Text>
              </View>
            </View>
          )}

          
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Users color={colors.textSecondary} size={18} />
            <Text style={styles.sectionTitle}>Shooters</Text>
          </View>
          {shooters.map((shooter) => (
            <View key={shooter.id} style={styles.shooterRow}>
              <TouchableOpacity 
                style={styles.shooterPhotoButton}
                onPress={() => pickShooterPhoto(shooter.id)}
              >
                {shooter.photoUri ? (
                  <Image source={{ uri: shooter.photoUri }} style={styles.shooterPhoto} />
                ) : (
                  <View style={[styles.shooterPhotoPlaceholder, { backgroundColor: shooter.color + '30' }]}>
                    <User color={shooter.color} size={18} />
                  </View>
                )}
                <View style={styles.shooterPhotoBadge}>
                  <Camera color={colors.text} size={10} />
                </View>
              </TouchableOpacity>
              <TextInput
                style={styles.shooterInput}
                value={shooter.name}
                onChangeText={(text) => updateShooterName(shooter.id, text)}
                placeholder="Archer name"
                placeholderTextColor={colors.textMuted}
              />
              {shooters.length > 1 && (
                <TouchableOpacity
                  style={styles.removeShooterButton}
                  onPress={() => removeShooter(shooter.id)}
                >
                  <X color={colors.error} size={18} />
                </TouchableOpacity>
              )}
            </View>
          ))}
          <View style={styles.shooterActions}>
            {shooters.length < 20 && (
              <TouchableOpacity style={styles.addShooterButton} onPress={addShooter}>
                <Plus color={colors.accent} size={18} />
                <Text style={styles.addShooterText}>Add Archer</Text>
              </TouchableOpacity>
            )}
            {shooters.length > 1 && (
              <TouchableOpacity style={styles.randomizeOrderButton} onPress={randomizeShooterOrder}>
                <Shuffle color={colors.secondary} size={18} />
                <Text style={styles.randomizeOrderText}>Randomize Order</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Crosshair color={colors.textSecondary} size={18} />
            <Text style={styles.sectionTitle}>Equipment Profile</Text>
          </View>
          <TouchableOpacity
            style={[
              styles.equipmentSelector,
              selectedEquipment && styles.equipmentSelectorActive,
            ]}
            onPress={() => {
              if (profiles.length === 0) {
                router.push('/edit-equipment');
              }
            }}
          >
            {profiles.length === 0 ? (
              <View style={styles.equipmentEmpty}>
                <Text style={styles.equipmentEmptyText}>No equipment profiles</Text>
                <Text style={styles.equipmentEmptyHint}>Tap to create one</Text>
              </View>
            ) : (
              <>
                <View style={styles.equipmentInfo}>
                  <Text style={styles.equipmentLabel}>
                    {selectedEquipment ? selectedEquipment.profile_name : 'None selected'}
                  </Text>
                  {selectedEquipment?.bow_type && (
                    <Text style={styles.equipmentDetail}>
                      {selectedEquipment.bow_type}
                      {selectedEquipment.bow_brand ? ` - ${selectedEquipment.bow_brand}` : ''}
                    </Text>
                  )}
                </View>
                <ChevronRight color={colors.textMuted} size={20} />
              </>
            )}
          </TouchableOpacity>
          {profiles.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.equipmentScroll}
            >
              <TouchableOpacity
                style={[
                  styles.equipmentOption,
                  !selectedEquipmentId && styles.equipmentOptionSelected,
                ]}
                onPress={() => setSelectedEquipmentId(null)}
              >
                <Text
                  style={[
                    styles.equipmentOptionText,
                    !selectedEquipmentId && styles.equipmentOptionTextSelected,
                  ]}
                >
                  None
                </Text>
              </TouchableOpacity>
              {profiles.map((profile) => (
                <TouchableOpacity
                  key={profile.id}
                  style={[
                    styles.equipmentOption,
                    selectedEquipmentId === profile.id && styles.equipmentOptionSelected,
                  ]}
                  onPress={() => setSelectedEquipmentId(profile.id)}
                >
                  <Text
                    style={[
                      styles.equipmentOptionText,
                      selectedEquipmentId === profile.id && styles.equipmentOptionTextSelected,
                    ]}
                  >
                    {profile.profile_name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        <View style={styles.section}>
          <View style={[styles.gameModeRow, styles.randomHoldRow]}>
            <View style={styles.gameModeInfo}>
              <View style={styles.randomHoldIconContainer}>
                <Clock color={colors.secondary} size={24} />
              </View>
              <View>
                <Text style={styles.gameModeTitle}>Random Hold Time</Text>
                <Text style={styles.gameModeDescription}>
                  5s to 2min random hold times
                </Text>
              </View>
            </View>
            <Switch
              value={randomHoldEnabled}
              onValueChange={setRandomHoldEnabled}
              trackColor={{ false: '#6B7280', true: colors.accent }}
              thumbColor={randomHoldEnabled ? '#60A5FA' : '#FFFFFF'}
            />
          </View>

          {randomHoldEnabled && (
            <View style={styles.difficultyRow}>
              <Text style={styles.difficultyLabel}>Hold Time Difficulty</Text>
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
                  <Text style={styles.difficultyHint}>5-45s</Text>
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
                  <Text style={styles.difficultyHint}>5-120s</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={[styles.gameModeRow, styles.beastModeRow]}>
            <View style={styles.gameModeInfo}>
              <View style={styles.beastModeIconContainer}>
                <Flame color={colors.error} size={24} />
              </View>
              <View>
                <Text style={styles.gameModeTitle}>Beast Mode</Text>
                <Text style={styles.gameModeDescription}>
                  Random exercises before each shot
                </Text>
              </View>
            </View>
            <Switch
              value={beastModeEnabled}
              onValueChange={setBeastModeEnabled}
              trackColor={{ false: '#6B7280', true: colors.accent }}
              thumbColor={beastModeEnabled ? '#60A5FA' : '#FFFFFF'}
            />
          </View>

          {beastModeEnabled && (
            <View style={styles.difficultyRow}>
              <Text style={styles.difficultyLabel}>Beast Mode Difficulty</Text>
              <View style={styles.difficultyOptions}>
                <TouchableOpacity
                  style={[
                    styles.difficultyOption,
                    beastModeDifficulty === 'intermediate' && styles.difficultyOptionActiveRed,
                  ]}
                  onPress={() => setBeastModeDifficulty('intermediate')}
                >
                  <Text style={[
                    styles.difficultyOptionText,
                    beastModeDifficulty === 'intermediate' && styles.difficultyOptionTextActiveRed,
                  ]}>Intermediate</Text>
                  <Text style={styles.difficultyHint}>1-15 reps</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.difficultyOption,
                    beastModeDifficulty === 'advanced' && styles.difficultyOptionActiveRed,
                  ]}
                  onPress={() => setBeastModeDifficulty('advanced')}
                >
                  <Text style={[
                    styles.difficultyOptionText,
                    beastModeDifficulty === 'advanced' && styles.difficultyOptionTextActiveRed,
                  ]}>Advanced</Text>
                  <Text style={styles.difficultyHint}>1-25 reps</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        <TouchableOpacity
          style={styles.startButton}
          onPress={handleStartSession}
          activeOpacity={0.8}
        >
          <Text style={styles.startButtonText}>Start Session</Text>
        </TouchableOpacity>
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
  },
  section: {
    marginBottom: 28,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 12,
  },
  courseScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  courseGroup: {
    marginBottom: 24,
  },
  courseGroupLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.textSecondary,
    marginBottom: 10,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  courseGroupHeaderRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginBottom: 10,
  },
  viewAllButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
  },
  viewAllButtonText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.accent,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  courseOptionLarge: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: colors.border,
  },
  courseOptionHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
  },
  courseOption: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginRight: 12,
    minWidth: 140,
    borderWidth: 2,
    borderColor: colors.border,
  },
  courseOptionSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accent + '15',
  },
  courseOptionText: {
    fontSize: 15,
    fontWeight: '500' as const,
    color: colors.text,
    flex: 1,
  },
  courseOptionTextSelected: {
    color: colors.accent,
  },
  courseTargetCount: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 8,
    marginLeft: 36,
  },
  customCourseOptions: {
    marginTop: 16,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  targetCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  targetCountLabel: {
    fontSize: 15,
    color: colors.text,
  },
  targetCountControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  countButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.cardLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  targetCountValue: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: colors.accent,
    minWidth: 40,
    textAlign: 'center' as const,
  },
  buildAsYouShootInfo: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    backgroundColor: colors.accent + '15',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.accent + '30',
  },
  buildAsYouShootText: {
    flex: 1,
    fontSize: 14,
    color: colors.accent,
    lineHeight: 20,
  },
  courseNameInputContainer: {
    marginBottom: 16,
  },
  courseNameLabel: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 8,
  },
  courseNameInput: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: colors.text,
    borderWidth: 2,
    borderColor: colors.accent + '40',
  },
  courseNameHint: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 6,
    fontStyle: 'italic' as const,
  },
  shooterRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  shooterPhotoButton: {
    position: 'relative' as const,
    marginRight: 12,
  },
  shooterPhoto: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  shooterPhotoPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  shooterPhotoBadge: {
    position: 'absolute' as const,
    bottom: -2,
    right: -2,
    backgroundColor: colors.accent,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 2,
    borderColor: colors.card,
  },
  shooterInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    padding: 4,
  },
  removeShooterButton: {
    padding: 8,
  },
  addShooterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: colors.accent + '40',
    borderStyle: 'dashed',
  },
  addShooterText: {
    fontSize: 15,
    fontWeight: '500' as const,
    color: colors.accent,
  },
  equipmentSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  equipmentSelectorActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accent + '10',
  },
  equipmentEmpty: {
    flex: 1,
  },
  equipmentEmptyText: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  equipmentEmptyHint: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  equipmentInfo: {
    flex: 1,
  },
  equipmentLabel: {
    fontSize: 15,
    fontWeight: '500' as const,
    color: colors.text,
  },
  equipmentDetail: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  equipmentScroll: {
    marginHorizontal: -4,
  },
  equipmentOption: {
    backgroundColor: colors.card,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  equipmentOptionSelected: {
    backgroundColor: colors.accent + '20',
    borderColor: colors.accent,
  },
  equipmentOptionText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  equipmentOptionTextSelected: {
    color: colors.accent,
    fontWeight: '600' as const,
  },
  gameModeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  gameModeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  
  gameModeTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 2,
  },
  gameModeDescription: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  beastModeRow: {
    marginTop: 12,
    borderColor: colors.error + '40',
  },
  beastModeIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.error + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  randomHoldRow: {
    borderColor: colors.secondary + '40',
  },
  randomHoldIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.secondary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shooterActions: {
    flexDirection: 'row' as const,
    gap: 12,
  },
  randomizeOrderButton: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: colors.secondary + '40',
    borderStyle: 'dashed' as const,
  },
  randomizeOrderText: {
    fontSize: 15,
    fontWeight: '500' as const,
    color: colors.secondary,
  },
  difficultyRow: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  difficultyLabel: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  difficultyOptions: {
    flexDirection: 'row' as const,
    gap: 10,
  },
  difficultyOption: {
    flex: 1,
    backgroundColor: colors.cardLight,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center' as const,
    borderWidth: 2,
    borderColor: colors.border,
  },
  difficultyOptionActive: {
    borderColor: colors.secondary,
    backgroundColor: colors.secondary + '15',
  },
  difficultyOptionActiveRed: {
    borderColor: colors.error,
    backgroundColor: colors.error + '15',
  },
  difficultyOptionText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.textSecondary,
  },
  difficultyOptionTextActive: {
    color: colors.secondary,
  },
  difficultyOptionTextActiveRed: {
    color: colors.error,
  },
  difficultyHint: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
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
  startButton: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
  },
  startButtonText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: colors.text,
  },
});
