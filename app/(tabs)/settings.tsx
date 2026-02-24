import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, Alert, Pressable, Share, Modal, TextInput, Image, TouchableOpacity } from 'react-native';
import { useSettings } from '@/providers/SettingsProvider';
import colors from '@/constants/colors';
import { User, Bell, Palette, Volume2, Database, Settings as SettingsIcon, ChevronDown, ChevronRight, Play, X, Edit2 } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';
import * as ImagePicker from 'expo-image-picker';
import { playTestTone } from '@/utils/timerFeedback';

type SectionKey = 'profile' | 'session' | 'scoring' | 'timer' | 'data' | 'notifications';
type EditModalType = 'name' | 'email' | 'targetCount' | 'color' | null;

// Safe dynamic import + fallback
let CommunitySlider: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  CommunitySlider = require('@react-native-community/slider').default;
} catch {}

function FallbackSlider({
  value = 0,
  minimumValue = 0,
  maximumValue = 1,
  step = 0.05,
  onSlidingComplete,
  style,
}: {
  value?: number;
  minimumValue?: number;
  maximumValue?: number;
  step?: number;
  onSlidingComplete?: (v: number) => void;
  style?: any;
}) {
  const [v, setV] = useState(value);
  const clamp = (n: number) => Math.min(maximumValue, Math.max(minimumValue, n));
  const roundToStep = (n: number) => {
    if (step <= 0) return n;
    return Math.round(n / step) * step;
  };
  const adjust = (delta: number) => {
    const nv = clamp(roundToStep(v + delta));
    setV(nv);
    onSlidingComplete?.(nv);
  };
  return (
    <View style={[styles.fallbackSlider, style]}>
      <Pressable onPress={() => adjust(-step)} style={styles.fallbackBtn}><Text style={styles.fallbackBtnText}>−</Text></Pressable>
      <Text style={styles.fallbackValue}>{Math.round((v - minimumValue) / (maximumValue - minimumValue) * 100)}%</Text>
      <Pressable onPress={() => adjust(step)} style={styles.fallbackBtn}><Text style={styles.fallbackBtnText}>+</Text></Pressable>
    </View>
  );
}
const SliderComp = CommunitySlider ?? FallbackSlider;

export default function SettingsScreen() {
  const { settings, updateSettings, clearCachedMedia, exportBackup, resetDummyData } = useSettings();
  const [expandedSection, setExpandedSection] = useState<SectionKey | null>(null);
  const [editModal, setEditModal] = useState<EditModalType>(null);
  const [editValue, setEditValue] = useState('');
  const [selectedColor, setSelectedColor] = useState(settings.defaultShooterColor);
  const [sound, setSound] = useState<Audio.Sound | null>(null);

  const handlePickProfileImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (!result.canceled && result.assets[0]) {
        updateSettings({ profileImageUri: result.assets[0].uri });
      }
    } catch (error) {
      console.error('Failed to pick image:', error);
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const toggleSection = (section: SectionKey) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const openEditModal = (type: EditModalType, currentValue: string) => {
    setEditModal(type);
    setEditValue(currentValue);
    if (type === 'color') {
      setSelectedColor(currentValue);
    }
  };

  const saveEdit = () => {
    if (editModal === 'name' && editValue.trim()) {
      updateSettings({ userName: editValue.trim() });
    } else if (editModal === 'email') {
      updateSettings({ contactEmail: editValue.trim() || undefined });
    } else if (editModal === 'targetCount' && editValue.trim()) {
      const count = parseInt(editValue, 10);
      if (!isNaN(count) && count > 0 && count <= 100) {
        updateSettings({ defaultCourseTargetCount: count });
      } else {
        Alert.alert('Invalid', 'Enter a number between 1 and 100');
        return;
      }
    } else if (editModal === 'color') {
      updateSettings({ defaultShooterColor: selectedColor });
    }
    setEditModal(null);
    setEditValue('');
  };

  const testTone = async () => {
    try {
      // Play audio if enabled
      if (settings.timerFeedbackSettings.audioEnabled) {
        await playTestTone(settings.timerToneType, settings.timerVolume);
      }
      // Play haptics if enabled
      if (settings.vibrationIntensity !== 'off') {
        Haptics.impactAsync(
          settings.vibrationIntensity === 'short' ? Haptics.ImpactFeedbackStyle.Light :
          Haptics.ImpactFeedbackStyle.Medium
        );
      }
    } catch (error) {
      console.error('Failed to play test tone:', error);
    }
  };

  React.useEffect(() => {
    return sound ? () => { sound.unloadAsync(); } : undefined;
  }, [sound]);

  const handleExport = async () => {
    const backup = await exportBackup();
    if (backup) {
      await Share.share({ message: backup, title: 'Archery Beast Backup' });
    } else {
      Alert.alert('Error', 'Failed to create backup');
    }
  };

  const handleImport = async () => {
    Alert.alert('Import Backup', 'Feature coming soon. For now, use Export to save your data.');
  };

  const handleResetData = () => {
    Alert.alert(
      'Load Demo Data',
      'Load sample sessions, courses, and equipment to test the app.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Load', 
          style: 'default', 
          onPress: async () => {
            await resetDummyData();
            Alert.alert('Success', 'Demo data loaded! Check the Home, Courses, and Equipment tabs.');
          },
        },
      ]
    );
  };

  const handleResetStats = () => {
    Alert.alert(
      'Clear Session History',
      'Choose which sessions to delete:',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Last 7 Days', 
          onPress: () => confirmDeleteSessions(7),
        },
        { 
          text: 'Last 30 Days', 
          onPress: () => confirmDeleteSessions(30),
        },
        { 
          text: 'Last 90 Days', 
          onPress: () => confirmDeleteSessions(90),
        },
        { 
          text: 'All Sessions', 
          style: 'destructive',
          onPress: () => confirmDeleteSessions(0),
        },
      ]
    );
  };

  const confirmDeleteSessions = async (days: number) => {
    try {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      const stored = await AsyncStorage.getItem('archery_sessions');
      
      if (!stored) {
        Alert.alert('No Data', 'No sessions found to delete.');
        return;
      }

      const sessions = JSON.parse(stored);
      let sessionsToDelete = sessions;
      let message = 'Delete all sessions permanently?';

      if (days > 0) {
        const cutoffTime = Date.now() - (days * 24 * 60 * 60 * 1000);
        sessionsToDelete = sessions.filter((s: any) => 
          (s.endTime || s.startTime) >= cutoffTime
        );
        message = `Delete ${sessionsToDelete.length} session(s) from the last ${days} days?`;
      } else {
        message = `Delete all ${sessions.length} sessions permanently?`;
      }

      if (sessionsToDelete.length === 0) {
        Alert.alert('No Sessions', `No sessions found in the last ${days} days.`);
        return;
      }

      Alert.alert(
        'Confirm Deletion',
        message + ' This cannot be undone.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              const remainingSessions = days > 0 
                ? sessions.filter((s: any) => {
                    const cutoffTime = Date.now() - (days * 24 * 60 * 60 * 1000);
                    return (s.endTime || s.startTime) < cutoffTime;
                  })
                : [];

              await AsyncStorage.setItem('archery_sessions', JSON.stringify(remainingSessions));
              await AsyncStorage.removeItem('archery_active_session');
              
              Alert.alert(
                'Sessions Deleted', 
                `${sessionsToDelete.length} session(s) have been removed.`
              );
              
              // Force reload
              setTimeout(() => {
                if (typeof window !== 'undefined') {
                  window.location.reload();
                }
              }, 1000);
            },
          },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to delete sessions. Please try again.');
    }
  };

  const bunInstructions =
    'Install deps: bun install\nStart mobile: bun run start\nStart web: bun run start-web';

  const expoGoInstructions =
    '1) Run: bun run start\n2) Choose tunnel or LAN\n3) Scan the QR with Expo Go (iOS/Android)\n4) Press i for iOS simulator if available';

  const handleShowRunInstructions = () => {
    console.log('[Run with Bun]\n' + bunInstructions);
    Alert.alert('Run with Bun', bunInstructions);
  };

  const handleShowExpoGo = () => {
    console.log('[View in Expo Go]\n' + expoGoInstructions);
    Alert.alert('View in Expo Go', expoGoInstructions);
  };

  return (
    <>
      <ScrollView style={styles.container}>
        {/* Profile header */}
        <View style={styles.profileCard}>
          <TouchableOpacity onPress={handlePickProfileImage} style={styles.avatarContainer}>
            {settings.profileImageUri ? (
              <Image source={{ uri: settings.profileImageUri }} style={styles.avatarImage} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <User color={colors.accent} size={28} />
                <Text style={styles.avatarText}>Add Photo</Text>
              </View>
            )}
          </TouchableOpacity>
          <View style={styles.profileTextBlock}>
            <View style={styles.profileNameRow}>
              <Text style={styles.profileName}>{settings.userName}</Text>
              <Pressable onPress={() => openEditModal('name', settings.userName)} style={styles.editIconInline}>
                <Edit2 size={16} color={colors.accent} />
              </Pressable>
            </View>
            <Text style={styles.profileSubtext}>{settings.contactEmail || 'Add contact email'}</Text>
            <Pressable onPress={() => openEditModal('email', settings.contactEmail || '')}>
              <Text style={styles.profileLink}>Edit contact details →</Text>
            </Pressable>
          </View>
        </View>

        {/* Profile Section */}
        <CollapsibleSection
          title="Profile"
          icon={User}
          expanded={expandedSection === 'profile'}
          onToggle={() => toggleSection('profile')}
        >
          <SettingRow label="Profile Photo">
            <Pressable style={styles.photoButton} onPress={handlePickProfileImage}>
              <Text style={styles.photoButtonText}>{settings.profileImageUri ? 'Change Photo' : 'Add Photo'}</Text>
            </Pressable>
          </SettingRow>
          <SettingRow label="Name">
            <View style={styles.editableRow}>
              <Text style={styles.value}>{settings.userName}</Text>
              <Pressable onPress={() => openEditModal('name', settings.userName)} style={styles.editIcon}>
                <Edit2 size={16} color={colors.accent} />
              </Pressable>
            </View>
          </SettingRow>
          <SettingRow label="Default Shooter Color">
            <Pressable onPress={() => openEditModal('color', settings.defaultShooterColor)}>
              <View style={[styles.colorCircle, { backgroundColor: settings.defaultShooterColor }]} />
            </Pressable>
          </SettingRow>
          <SettingRow label="Contact Email">
            <View style={styles.editableRow}>
              <Text style={styles.value}>{settings.contactEmail || 'Not set'}</Text>
              <Pressable onPress={() => openEditModal('email', settings.contactEmail || '')} style={styles.editIcon}>
                <Edit2 size={16} color={colors.accent} />
              </Pressable>
            </View>
          </SettingRow>
          <Pressable style={styles.link} onPress={() => Alert.alert('Guest Archers', 'Feature coming soon')}>
            <Text style={styles.linkText}>Manage Guest Archers →</Text>
          </Pressable>
        </CollapsibleSection>

        {/* Session Defaults */}
        <CollapsibleSection
          title="Session Defaults"
          icon={SettingsIcon}
          expanded={expandedSection === 'session'}
          onToggle={() => toggleSection('session')}
        >
          <SettingRow label="Preferred Mode">
            <PillGroup
              options={[
                { value: 'walking', label: 'Walking' },
                { value: 'static_line', label: 'Static' },
              ]}
              selected={settings.preferredMode}
              onSelect={(v: 'walking' | 'static_line') => updateSettings({ preferredMode: v })}
            />
          </SettingRow>
          <SettingRow label="Distance Unit">
            <PillGroup
              options={[
                { value: 'yards', label: 'Yards' },
                { value: 'meters', label: 'Meters' },
              ]}
              selected={settings.defaultDistanceUnit}
              onSelect={(v: 'yards' | 'meters') => updateSettings({ defaultDistanceUnit: v })}
            />
          </SettingRow>
          <SettingRow label="Default Course Targets">
            <View style={styles.editableRow}>
              <Text style={styles.value}>{settings.defaultCourseTargetCount}</Text>
              <Pressable onPress={() => openEditModal('targetCount', settings.defaultCourseTargetCount.toString())} style={styles.editIcon}>
                <Edit2 size={16} color={colors.accent} />
              </Pressable>
            </View>
          </SettingRow>
          <SettingRow label="Auto-save Summaries">
            <Switch
              value={settings.autoSaveSummaries}
              onValueChange={(v: boolean) => updateSettings({ autoSaveSummaries: v })}
              trackColor={{ false: '#6B7280', true: colors.accent }}
              thumbColor={settings.autoSaveSummaries ? '#60A5FA' : '#FFFFFF'}
            />
          </SettingRow>
          <SettingRow label="Track Steps (Walking Mode)">
            <Switch
              value={settings.stepTrackingEnabled}
              onValueChange={(v: boolean) => updateSettings({ stepTrackingEnabled: v })}
              trackColor={{ false: '#6B7280', true: colors.accent }}
              thumbColor={settings.stepTrackingEnabled ? '#60A5FA' : '#FFFFFF'}
            />
          </SettingRow>
        </CollapsibleSection>

        {/* Scoring & Display */}
        <CollapsibleSection
          title="Scoring & Display"
          icon={Palette}
          expanded={expandedSection === 'scoring'}
          onToggle={() => toggleSection('scoring')}
        >
          <SettingRow label="Show Hold Time">
            <Switch
              value={settings.showHoldTimeInHistory}
              onValueChange={(v: boolean) => updateSettings({ showHoldTimeInHistory: v })}
              trackColor={{ false: '#6B7280', true: colors.accent }}
              thumbColor={settings.showHoldTimeInHistory ? '#60A5FA' : '#FFFFFF'}
            />
          </SettingRow>
          <SettingRow label="High Contrast Theme">
            <Switch
              value={settings.highContrastTheme}
              onValueChange={(v: boolean) => updateSettings({ highContrastTheme: v })}
              trackColor={{ false: '#6B7280', true: colors.accent }}
              thumbColor={settings.highContrastTheme ? '#60A5FA' : '#FFFFFF'}
            />
          </SettingRow>
          <SettingRow label="Score Color Legend">
            <Switch
              value={settings.showScoreColorLegend}
              onValueChange={(v: boolean) => updateSettings({ showScoreColorLegend: v })}
              trackColor={{ false: '#6B7280', true: colors.accent }}
              thumbColor={settings.showScoreColorLegend ? '#60A5FA' : '#FFFFFF'}
            />
          </SettingRow>
          <SettingRow label="Show Beast Mode in History">
            <Switch
              value={settings.showBeastModeInHistory}
              onValueChange={(v: boolean) => updateSettings({ showBeastModeInHistory: v })}
              trackColor={{ false: '#6B7280', true: colors.accent }}
              thumbColor={settings.showBeastModeInHistory ? '#60A5FA' : '#FFFFFF'}
            />
          </SettingRow>
        </CollapsibleSection>

        {/* Timer Feedback */}
        <CollapsibleSection
          title="Timer Feedback"
          icon={Volume2}
          expanded={expandedSection === 'timer'}
          onToggle={() => toggleSection('timer')}
        >
          <SettingRow label="Tone Type">
            <PillGroup
              options={[
                { value: 'beep', label: 'Beep' },
                { value: 'chime', label: 'Chime' },
                { value: 'whistle', label: 'Whistle' },
              ]}
              selected={settings.timerToneType}
              onSelect={(v: 'beep' | 'chime' | 'whistle') => updateSettings({ timerToneType: v })}
            />
          </SettingRow>
          <SettingRow label="Volume">
            <SliderComp
              style={styles.slider}
              value={settings.timerVolume}
              onSlidingComplete={(v: number) => updateSettings({ timerVolume: v })}
              minimumValue={0}
              maximumValue={1}
              minimumTrackTintColor={colors.accent}
            />
          </SettingRow>
          <SettingRow label="Vibration">
            <PillGroup
              options={[
                { value: 'off', label: 'Off' },
                { value: 'short', label: 'Short' },
                { value: 'pulse', label: 'Pulse' },
              ]}
              selected={settings.vibrationIntensity}
              onSelect={(v: 'off' | 'short' | 'pulse') => updateSettings({ vibrationIntensity: v })}
            />
          </SettingRow>
          <Pressable style={styles.testButton} onPress={testTone}>
            <Play size={16} color={colors.accent} />
            <Text style={styles.testButtonText}>Test Tone</Text>
          </Pressable>
        </CollapsibleSection>

        {/* Data & Storage */}
        <CollapsibleSection
          title="Data & Storage"
          icon={Database}
          expanded={expandedSection === 'data'}
          onToggle={() => toggleSection('data')}
        >
          <Pressable style={styles.actionButton} onPress={clearCachedMedia}>
            <Text style={styles.actionButtonText}>Clear Cached Media</Text>
          </Pressable>
          <Pressable style={styles.actionButton} onPress={handleExport}>
            <Text style={styles.actionButtonText}>Export Backup</Text>
          </Pressable>
          <Pressable style={styles.actionButton} onPress={handleImport}>
            <Text style={styles.actionButtonText}>Import Backup</Text>
          </Pressable>
          <Pressable style={styles.actionButton} onPress={handleShowRunInstructions}>
            <Text style={styles.actionButtonText}>How to Run (Bun)</Text>
          </Pressable>
          <Pressable style={styles.actionButton} onPress={handleShowExpoGo}>
            <Text style={styles.actionButtonText}>View in Expo Go</Text>
          </Pressable>
          <Pressable style={[styles.actionButton, styles.dangerButton]} onPress={handleResetData}>
            <Text style={[styles.actionButtonText, styles.dangerText]}>📊 Load Demo Data</Text>
          </Pressable>
          <Pressable style={[styles.actionButton, styles.dangerButton]} onPress={handleResetStats}>
            <Text style={[styles.actionButtonText, styles.dangerText]}>🗑️ Clear Session History</Text>
          </Pressable>
        </CollapsibleSection>

        {/* Notifications & Haptics */}
        <CollapsibleSection
          title="Notifications & Haptics"
          icon={Bell}
          expanded={expandedSection === 'notifications'}
          onToggle={() => toggleSection('notifications')}
        >
          <SettingRow label="Session Reminders">
            <Switch
              value={settings.sessionReminders}
              onValueChange={(v: boolean) => updateSettings({ sessionReminders: v })}
              trackColor={{ false: '#6B7280', true: colors.accent }}
              thumbColor={settings.sessionReminders ? '#60A5FA' : '#FFFFFF'}
            />
          </SettingRow>
          <SettingRow label="Haptics on Actions">
            <PillGroup
              options={[
                { value: 'off', label: 'Off' },
                { value: 'light', label: 'Light' },
                { value: 'medium', label: 'Medium' },
                { value: 'strong', label: 'Strong' },
              ]}
              selected={settings.hapticsOnActions}
              onSelect={(v: 'off' | 'light' | 'medium' | 'strong') => updateSettings({ hapticsOnActions: v })}
            />
          </SettingRow>
        </CollapsibleSection>
      </ScrollView>

      {/* Edit Modals */}
      <Modal visible={editModal === 'name'} transparent animationType="fade" onRequestClose={() => setEditModal(null)}>
        <EditModal
          title="Edit Name"
          value={editValue}
          onChangeText={setEditValue}
          onSave={saveEdit}
          onCancel={() => setEditModal(null)}
          placeholder="Your name"
        />
      </Modal>

      <Modal visible={editModal === 'email'} transparent animationType="fade" onRequestClose={() => setEditModal(null)}>
        <EditModal
          title="Edit Email"
          value={editValue}
          onChangeText={setEditValue}
          onSave={saveEdit}
          onCancel={() => setEditModal(null)}
          placeholder="your@email.com"
          keyboardType="email-address"
        />
      </Modal>

      <Modal visible={editModal === 'targetCount'} transparent animationType="fade" onRequestClose={() => setEditModal(null)}>
        <EditModal
          title="Edit Default Course Targets"
          value={editValue}
          onChangeText={setEditValue}
          onSave={saveEdit}
          onCancel={() => setEditModal(null)}
          placeholder="10"
          keyboardType="number-pad"
        />
      </Modal>

      <Modal visible={editModal === 'color'} transparent animationType="fade" onRequestClose={() => setEditModal(null)}>
        <ColorPickerModal
          selectedColor={selectedColor}
          onSelectColor={setSelectedColor}
          onSave={saveEdit}
          onCancel={() => setEditModal(null)}
        />
      </Modal>
    </>
  );
}

function EditModal({
  title,
  value,
  onChangeText,
  onSave,
  onCancel,
  placeholder = '',
  keyboardType = 'default',
}: {
  title: string;
  value: string;
  onChangeText: (text: string) => void;
  onSave: () => void;
  onCancel: () => void;
  placeholder?: string;
  keyboardType?: 'default' | 'email-address' | 'number-pad';
}) {
  return (
    <View style={styles.modalOverlay}>
      <View style={styles.modalContent}>
        <Text style={styles.modalTitle}>{title}</Text>
        <TextInput
          style={styles.modalInput}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
        />
        <View style={styles.modalButtons}>
          <Pressable style={[styles.modalButton, styles.cancelButton]} onPress={onCancel}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </Pressable>
          <Pressable style={[styles.modalButton, styles.saveButton]} onPress={onSave}>
            <Text style={styles.saveButtonText}>Save</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function ColorPickerModal({
  selectedColor,
  onSelectColor,
  onSave,
  onCancel,
}: {
  selectedColor: string;
  onSelectColor: (color: string) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <View style={styles.modalOverlay}>
      <View style={styles.modalContent}>
        <Text style={styles.modalTitle}>Select Archer Color</Text>
        <View style={styles.colorGrid}>
          {colors.shooterColors.map((color: string) => (
            <Pressable
              key={color}
              style={[
                styles.colorOption,
                { backgroundColor: color },
                selectedColor === color && styles.colorOptionSelected,
              ]}
              onPress={() => onSelectColor(color)}
            >
              {selectedColor === color && <Text style={styles.colorCheckmark}>✓</Text>}
            </Pressable>
          ))}
        </View>
        <View style={styles.modalButtons}>
          <Pressable style={[styles.modalButton, styles.cancelButton]} onPress={onCancel}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </Pressable>
          <Pressable style={[styles.modalButton, styles.saveButton]} onPress={onSave}>
            <Text style={styles.saveButtonText}>Save</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function CollapsibleSection({ title, icon: Icon, expanded, onToggle, children }: any) {
  return (
    <View style={styles.section}>
      <Pressable style={styles.sectionHeader} onPress={onToggle}>
        <View style={styles.sectionHeaderLeft}>
          <Icon size={20} color={colors.accent} />
          <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        {expanded ? <ChevronDown size={20} color={colors.textMuted} /> : <ChevronRight size={20} color={colors.textMuted} />}
      </Pressable>
      {expanded && <View style={styles.sectionContent}>{children}</View>}
    </View>
  );
}

function SettingRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.settingRow}>
      <Text style={styles.settingLabel}>{label}</Text>
      {children}
    </View>
  );
}

function PillGroup({ options, selected, onSelect }: any) {
  return (
    <View style={styles.pillGroup}>
      {options.map((opt: any) => (
        <Pressable
          key={opt.value}
          style={[styles.pill, selected === opt.value && styles.pillSelected]}
          onPress={() => onSelect(opt.value)}
        >
          <Text style={[styles.pillText, selected === opt.value && styles.pillTextSelected]}>
            {opt.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  profileCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    margin: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.cardLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.card,
  },
  avatarText: {
    fontSize: 12,
    color: colors.text,
    fontWeight: '600',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  profileTextBlock: {
    flex: 1,
    gap: 4,
  },
  profileNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  profileSubtext: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  profileLink: {
    fontSize: 13,
    color: colors.accent,
    marginTop: 4,
  },
  editIconInline: {
    padding: 6,
  },
  quickToggles: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  quickToggle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  quickToggleLabel: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
  },
  section: {
    marginTop: 12,
    backgroundColor: colors.card,
    borderRadius: 12,
    marginHorizontal: 16,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  sectionContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  settingLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  value: {
    fontSize: 14,
    color: colors.text,
  },
  editableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editIcon: {
    padding: 6,
  },
  colorCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.border,
  },
  pillGroup: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.border,
  },
  pillSelected: {
    backgroundColor: colors.accent,
  },
  pillText: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
  },
  pillTextSelected: {
    color: colors.text,
  },
  slider: {
    width: 120,
    height: 40,
  },
  photoButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.cardLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  photoButtonText: {
    color: colors.accent,
    fontWeight: '600',
  },
  fallbackSlider: {
    width: 140,
    height: 40,
    backgroundColor: colors.backgroundLight,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  fallbackBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  fallbackBtnText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  fallbackValue: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: colors.backgroundLight,
    borderRadius: 8,
    justifyContent: 'center',
  },
  testButtonText: {
    fontSize: 14,
    color: colors.accent,
    fontWeight: '600',
  },
  actionButton: {
    padding: 12,
    backgroundColor: colors.backgroundLight,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
  },
  dangerButton: {
    backgroundColor: colors.error + '20',
  },
  dangerText: {
    color: colors.error,
  },
  link: {
    paddingVertical: 8,
  },
  linkText: {
    fontSize: 14,
    color: colors.accent,
    fontWeight: '600',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 20,
    width: '80%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 16,
  },
  modalInput: {
    backgroundColor: colors.backgroundLight,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    color: colors.text,
    marginBottom: 16,
    fontSize: 14,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: colors.border,
  },
  saveButton: {
    backgroundColor: colors.accent,
  },
  cancelButtonText: {
    color: colors.textSecondary,
    fontWeight: '600',
  },
  saveButtonText: {
    color: colors.background,
    fontWeight: '600',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  colorOption: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorOptionSelected: {
    borderColor: colors.accent,
    borderWidth: 3,
  },
  colorCheckmark: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
