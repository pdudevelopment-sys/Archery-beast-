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
import { User, Target, Volume2, VolumeX, Vibrate, Timer, Camera, Pencil } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import colors from '@/constants/colors';
import { useSettings } from '@/providers/SettingsProvider';
import { useSessions } from '@/providers/SessionProvider';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, updateTimerFeedbackSettings } = useSettings();
  const { sessions } = useSessions();
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(settings.userName);

  const completedSessions = sessions.filter(s => s.isCompleted);
  const totalShots = completedSessions.reduce((sum, s) => sum + s.shots.length, 0);

  const handlePickProfileImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (!result.canceled && result.assets[0]) {
        console.log('[Profile] Updating profile image:', result.assets[0].uri);
        updateSettings({ profileImageUri: result.assets[0].uri });
      }
    } catch (error) {
      console.error('[Profile] Failed to pick image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleSaveName = () => {
    if (nameInput.trim()) {
      updateSettings({ userName: nameInput.trim() });
      setIsEditingName(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileHeader}>
          <TouchableOpacity style={styles.avatarContainer} onPress={handlePickProfileImage}>
            {settings.profileImageUri ? (
              <Image source={{ uri: settings.profileImageUri }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatar}>
                <User color={colors.accent} size={40} />
              </View>
            )}
            <View style={styles.avatarEditBadge}>
              <Camera color={colors.text} size={14} />
            </View>
          </TouchableOpacity>
          <Text style={styles.photoHint}>Tap to change photo</Text>
          {isEditingName ? (
            <View style={styles.nameEditContainer}>
              <TextInput
                style={styles.nameInput}
                value={nameInput}
                onChangeText={setNameInput}
                placeholder="Your name"
                placeholderTextColor={colors.textMuted}
                autoFocus
                onBlur={handleSaveName}
                onSubmitEditing={handleSaveName}
              />
            </View>
          ) : (
            <TouchableOpacity onPress={() => setIsEditingName(true)}>
              <Text style={styles.userName}>{settings.userName}</Text>
              <Text style={styles.editHint}>Tap to edit</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.statsCard}>
          <Text style={styles.sectionTitle}>Lifetime Stats</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <View style={[styles.statIcon, { backgroundColor: colors.secondary + '20' }]}>
                <Target color={colors.secondary} size={20} />
              </View>
              <Text style={styles.statValue}>{completedSessions.length}</Text>
              <Text style={styles.statLabel}>Sessions</Text>
            </View>
            <View style={styles.statItem}>
              <View style={[styles.statIcon, { backgroundColor: colors.accent + '20' }]}>
                <Target color={colors.accent} size={20} />
              </View>
              <Text style={styles.statValue}>{totalShots}</Text>
              <Text style={styles.statLabel}>Total Shots</Text>
            </View>
          </View>
        </View>

        <View style={styles.settingsSection}>
          <View style={styles.settingsHeader}>
            <Timer color={colors.textSecondary} size={18} />
            <Text style={styles.sectionTitle}>Timer Feedback</Text>
          </View>
          <Text style={styles.settingsDescription}>
            Control audio and vibration cues during timing
          </Text>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              {settings.timerFeedbackSettings.audioEnabled ? (
                <Volume2 color={colors.accent} size={18} />
              ) : (
                <VolumeX color={colors.textSecondary} size={18} />
              )}
              <View>
                <Text style={styles.settingLabel}>Audible Tones</Text>
                <Text style={styles.settingHint}>Play sounds at timer events</Text>
              </View>
            </View>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                settings.timerFeedbackSettings.audioEnabled && styles.toggleButtonActive,
              ]}
              onPress={() => updateTimerFeedbackSettings({ audioEnabled: !settings.timerFeedbackSettings.audioEnabled })}
            >
              <View
                style={[
                  styles.toggleKnob,
                  settings.timerFeedbackSettings.audioEnabled && styles.toggleKnobActive,
                ]}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Vibrate color={settings.timerFeedbackSettings.vibrationEnabled ? colors.accent : colors.textSecondary} size={18} />
              <View>
                <Text style={styles.settingLabel}>Vibration</Text>
                <Text style={styles.settingHint}>Vibrate at timer events</Text>
              </View>
            </View>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                settings.timerFeedbackSettings.vibrationEnabled && styles.toggleButtonActive,
              ]}
              onPress={() => updateTimerFeedbackSettings({ vibrationEnabled: !settings.timerFeedbackSettings.vibrationEnabled })}
            >
              <View
                style={[
                  styles.toggleKnob,
                  settings.timerFeedbackSettings.vibrationEnabled && styles.toggleKnobActive,
                ]}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Timer color={colors.textSecondary} size={18} />
              <View>
                <Text style={styles.settingLabel}>5-Second Delay</Text>
                <Text style={styles.settingHint}>Prepare time before hold starts</Text>
              </View>
            </View>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                settings.timerFeedbackSettings.delayBeforeHold > 0 && styles.toggleButtonActive,
              ]}
              onPress={() => updateTimerFeedbackSettings({ delayBeforeHold: settings.timerFeedbackSettings.delayBeforeHold > 0 ? 0 : 5 })}
            >
              <View
                style={[
                  styles.toggleKnob,
                  settings.timerFeedbackSettings.delayBeforeHold > 0 && styles.toggleKnobActive,
                ]}
              />
            </TouchableOpacity>
          </View>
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
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatarContainer: {
    marginBottom: 8,
    position: 'relative' as const,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.accent + '20',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.accent,
  },
  avatarImage: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 3,
    borderColor: colors.accent,
  },
  avatarEditBadge: {
    position: 'absolute' as const,
    bottom: 0,
    right: 0,
    backgroundColor: colors.accent,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 3,
    borderColor: colors.background,
  },
  photoHint: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 12,
  },
  userName: {
    fontSize: 24,
    fontWeight: '700' as const,
    color: colors.text,
    textAlign: 'center',
  },
  editHint: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  nameEditContainer: {
    width: '100%',
    paddingHorizontal: 40,
  },
  nameInput: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    fontSize: 18,
    color: colors.text,
    textAlign: 'center',
    borderWidth: 1,
    borderColor: colors.accent,
  },
  statsCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 16,
    marginLeft: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statItem: {
    width: '47%',
    backgroundColor: colors.cardLight,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
  },
  statIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  settingsSection: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  settingsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  settingsDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 20,
    lineHeight: 18,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: '500' as const,
    color: colors.text,
    marginBottom: 2,
  },
  settingHint: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  settingControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  controlButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.cardLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlButtonText: {
    fontSize: 20,
    color: colors.text,
    fontWeight: '500' as const,
  },
  settingValue: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.accent,
    minWidth: 50,
    textAlign: 'center',
  },
  toggleButton: {
    width: 52,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.cardLight,
    justifyContent: 'center',
    padding: 2,
  },
  toggleButtonActive: {
    backgroundColor: colors.accent,
  },
  toggleKnob: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.text,
  },
  toggleKnobActive: {
    alignSelf: 'flex-end',
  },
});
