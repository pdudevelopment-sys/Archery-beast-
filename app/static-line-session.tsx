import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Platform,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, Stack } from 'expo-router';
import { Plus, X, Users, Crosshair, ChevronRight, Camera, User, Shuffle, Target, Zap } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import colors from '@/constants/colors';
import { useSessions } from '@/providers/SessionProvider';
import { useEquipment } from '@/providers/EquipmentProvider';
import { useSettings } from '@/providers/SettingsProvider';
import { Shooter, StaticLineConfig } from '@/types/archery';

export default function StaticLineSessionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { createStaticLineSession } = useSessions();
  const { profiles, lastUsedProfile, setLastUsed } = useEquipment();
  const { settings } = useSettings();

  const [sessionName, setSessionName] = useState('');
  const [distance, setDistance] = useState('20');
  const [totalRounds, setTotalRounds] = useState('5');
  const [shotsPerRound, setShotsPerRound] = useState('3');
  const [isVegas, setIsVegas] = useState(false);
  const [shooters, setShooters] = useState<Shooter[]>([]);
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(
    lastUsedProfile?.id ?? null
  );

  React.useEffect(() => {
    const userName = settings.userName && settings.userName !== 'Archer' ? settings.userName : 'Archer 1';
    setShooters([{ 
      id: '1', 
      name: userName, 
      color: colors.shooterColors[0],
      photoUri: settings.profileImageUri,
      isOwner: true,
    }]);
  }, [settings.userName, settings.profileImageUri]);

  const applyVegasPreset = () => {
    setIsVegas(true);
    setTotalRounds('10');
    setShotsPerRound('3');
    setSessionName('Vegas Shoot');
  };

  const clearVegasPreset = () => {
    setIsVegas(false);
  };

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
    if (Platform.OS === 'web') return;
    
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
      console.error('[StaticLineSession] Failed to pick shooter photo:', error);
      Alert.alert('Error', 'Failed to pick photo. Please try again.');
    }
  };

  const selectedEquipment = selectedEquipmentId 
    ? profiles.find(p => p.id === selectedEquipmentId) 
    : null;

  const handleStartSession = async () => {
    const distanceNum = parseInt(distance, 10);
    const roundsNum = parseInt(totalRounds, 10);
    const shotsNum = parseInt(shotsPerRound, 10);

    if (!sessionName.trim()) {
      Alert.alert('Session Name Required', 'Please enter a name for your session.');
      return;
    }

    if (isNaN(distanceNum) || distanceNum <= 0 || distanceNum > 200) {
      Alert.alert('Invalid Distance', 'Please enter a valid distance between 1-200 yards.');
      return;
    }

    if (isNaN(roundsNum) || roundsNum <= 0 || roundsNum > 30) {
      Alert.alert('Invalid Rounds', 'Please enter a valid number of rounds (1-30).');
      return;
    }

    if (isNaN(shotsNum) || shotsNum <= 0 || shotsNum > 12) {
      Alert.alert('Invalid Shots', 'Please enter a valid number of shots per round (1-12).');
      return;
    }

    if (selectedEquipmentId) {
      await setLastUsed(selectedEquipmentId);
    }

    const config: StaticLineConfig = {
      distance: distanceNum,
      totalRounds: roundsNum,
      shotsPerRound: shotsNum,
      isVegas,
    };

    createStaticLineSession(
      sessionName.trim(),
      shooters,
      config,
      selectedEquipmentId ?? undefined
    );

    router.replace('/active-static-line');
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: 'Static Line Session',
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
          <Text style={styles.sectionTitle}>Session Setup</Text>
          
          <TouchableOpacity
            style={[styles.vegasPresetButton, isVegas && styles.vegasPresetButtonActive]}
            onPress={isVegas ? clearVegasPreset : applyVegasPreset}
          >
            <View style={styles.vegasPresetIcon}>
              <Zap color={isVegas ? colors.warning : colors.textSecondary} size={24} />
            </View>
            <View style={styles.vegasPresetInfo}>
              <Text style={[styles.vegasPresetTitle, isVegas && styles.vegasPresetTitleActive]}>
                Vegas Shoot Preset
              </Text>
              <Text style={styles.vegasPresetDesc}>
                10 rounds, 3 shots per round • Scoring: 6-10, X
              </Text>
            </View>
            {isVegas && (
              <View style={styles.vegasActiveBadge}>
                <Text style={styles.vegasActiveBadgeText}>Active</Text>
              </View>
            )}
          </TouchableOpacity>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Session Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Morning Practice, Vegas Warmup"
              placeholderTextColor={colors.textMuted}
              value={sessionName}
              onChangeText={setSessionName}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Distance (yards)</Text>
            <TextInput
              style={styles.input}
              placeholder="20"
              placeholderTextColor={colors.textMuted}
              value={distance}
              onChangeText={setDistance}
              keyboardType="numeric"
            />
          </View>

          <View style={styles.rowInputs}>
            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text style={styles.inputLabel}>Number of Rounds</Text>
              <TextInput
                style={styles.input}
                placeholder="5"
                placeholderTextColor={colors.textMuted}
                value={totalRounds}
                onChangeText={(text) => {
                  setTotalRounds(text);
                  if (isVegas && text !== '10') setIsVegas(false);
                }}
                keyboardType="numeric"
              />
            </View>
            <View style={[styles.inputGroup, styles.halfWidth]}>
              <Text style={styles.inputLabel}>Shots per Round</Text>
              <TextInput
                style={styles.input}
                placeholder="3"
                placeholderTextColor={colors.textMuted}
                value={shotsPerRound}
                onChangeText={(text) => {
                  setShotsPerRound(text);
                  if (isVegas && text !== '3') setIsVegas(false);
                }}
                keyboardType="numeric"
              />
            </View>
          </View>

          {isVegas && (
            <View style={styles.vegasScoreInfo}>
              <Target color={colors.warning} size={18} />
              <Text style={styles.vegasScoreInfoText}>
                Vegas scoring: 6, 7, 8, 9, 10, X (X = 10 points)
              </Text>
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
                <Text style={styles.randomizeOrderText}>Randomize</Text>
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
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        <TouchableOpacity
          style={styles.startButton}
          onPress={handleStartSession}
          activeOpacity={0.8}
        >
          <Text style={styles.startButtonText}>Start Static Line Session</Text>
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
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 12,
  },
  vegasPresetButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: colors.border,
  },
  vegasPresetButtonActive: {
    borderColor: colors.warning,
    backgroundColor: colors.warning + '15',
  },
  vegasPresetIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.warning + '20',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginRight: 14,
  },
  vegasPresetInfo: {
    flex: 1,
  },
  vegasPresetTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 2,
  },
  vegasPresetTitleActive: {
    color: colors.warning,
  },
  vegasPresetDesc: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  vegasActiveBadge: {
    backgroundColor: colors.warning,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  vegasActiveBadgeText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.background,
  },
  vegasScoreInfo: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    backgroundColor: colors.warning + '15',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.warning + '30',
  },
  vegasScoreInfoText: {
    flex: 1,
    fontSize: 14,
    color: colors.warning,
    lineHeight: 20,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowInputs: {
    flexDirection: 'row' as const,
    gap: 12,
  },
  halfWidth: {
    flex: 1,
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
  shooterActions: {
    flexDirection: 'row' as const,
    gap: 12,
  },
  addShooterButton: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: colors.accent + '40',
    borderStyle: 'dashed' as const,
  },
  addShooterText: {
    fontSize: 15,
    fontWeight: '500' as const,
    color: colors.accent,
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
  equipmentSelector: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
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
  footer: {
    position: 'absolute' as const,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.background,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  startButton: {
    backgroundColor: colors.secondary,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center' as const,
  },
  startButtonText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: colors.text,
  },
});
