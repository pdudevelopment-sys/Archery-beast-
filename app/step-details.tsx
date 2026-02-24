import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Target, Activity, TrendingUp } from 'lucide-react-native';
import colors from '@/constants/colors';
import { useSessions } from '@/providers/SessionProvider';
import { useSettings } from '@/providers/SettingsProvider';

export default function StepDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { sessions, clearStepData } = useSessions();
  const { settings, updateSettings } = useSettings();
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [goalInput, setGoalInput] = useState((settings.stepGoal || 10000).toString());

  const completedSessions = sessions.filter((s) => s.isCompleted);
  const sessionsWithSteps = completedSessions.filter((s) => s.stepCount && s.stepCount > 0);
  const totalSteps = sessionsWithSteps.reduce((sum, s) => sum + (s.stepCount || 0), 0);
  const averageSteps = sessionsWithSteps.length > 0 ? Math.round(totalSteps / sessionsWithSteps.length) : 0;
  const goalPercentage = settings.stepGoal ? Math.min((totalSteps / settings.stepGoal) * 100, 100) : 0;

  const handleSaveGoal = () => {
    const newGoal = parseInt(goalInput);
    if (isNaN(newGoal) || newGoal < 100) {
      Alert.alert('Invalid Goal', 'Please enter a valid step goal (minimum 100)');
      return;
    }
    updateSettings({ stepGoal: newGoal });
    setShowGoalModal(false);
  };

  const handleResetSteps = () => {
    Alert.alert(
      'Reset Step Data',
      'Are you sure you want to reset all step tracking data? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            await clearStepData();
            Alert.alert('Steps Reset', 'All step data has been cleared.');
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace('/(tabs)')}>
          <X color={colors.text} size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Step Tracking</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={styles.content}>
        {/* Total Stats */}
        <View style={styles.card}>
          <View style={styles.statRow}>
            <View style={styles.statColumn}>
              <Activity color={colors.secondary} size={24} />
              <Text style={styles.statValue}>{totalSteps.toLocaleString()}</Text>
              <Text style={styles.statLabel}>Total Steps</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statColumn}>
              <TrendingUp color={colors.accent} size={24} />
              <Text style={styles.statValue}>{sessionsWithSteps.length}</Text>
              <Text style={styles.statLabel}>Sessions</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.statColumn}>
              <Target color={colors.success} size={24} />
              <Text style={styles.statValue}>{averageSteps.toLocaleString()}</Text>
              <Text style={styles.statLabel}>Avg per Session</Text>
            </View>
          </View>
        </View>

        {/* Goal Progress */}
        <View style={styles.card}>
          <View style={styles.goalHeader}>
            <Text style={styles.cardTitle}>Step Goal</Text>
            <TouchableOpacity onPress={() => setShowGoalModal(true)}>
              <Text style={styles.editButton}>Edit</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.goalInfo}>
            <Text style={styles.goalText}>
              {totalSteps.toLocaleString()} / {settings.stepGoal?.toLocaleString()} steps
            </Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${goalPercentage}%`,
                    backgroundColor:
                      goalPercentage === 100
                        ? colors.success
                        : goalPercentage >= 50
                        ? colors.accent
                        : colors.warning,
                  },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {goalPercentage.toFixed(0)}% of goal
              {goalPercentage === 100 && ' 🎯'}
            </Text>
          </View>
        </View>

        {/* Steps by Session */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Steps by Session</Text>
          {sessionsWithSteps.length > 0 ? (
            <View style={styles.sessionsList}>
              {sessionsWithSteps.map((session, index) => (
                <View key={session.id} style={[styles.sessionItem, index !== sessionsWithSteps.length - 1 && styles.sessionItemBorder]}>
                  <View style={styles.sessionInfo}>
                    <Text style={styles.sessionName}>{session.courseName}</Text>
                    <Text style={styles.sessionDate}>
                      {new Date(session.startTime).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>
                  <Text style={styles.sessionSteps}>{(session.stepCount || 0).toLocaleString()}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.emptyText}>No step data yet. Start a walking session to track steps!</Text>
          )}
        </View>

        {/* Reset Option */}
        <View style={styles.card}>
          <TouchableOpacity
            style={styles.resetButton}
            onPress={handleResetSteps}
            activeOpacity={0.7}
          >
            <Text style={styles.resetButtonText}>🗑️ Clear All Step Data</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Goal Modal */}
      <Modal
        visible={showGoalModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowGoalModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Set Step Goal</Text>
            <Text style={styles.modalSubtitle}>Daily target steps</Text>
            <TextInput
              style={styles.goalInput}
              placeholder="10000"
              placeholderTextColor={colors.textMuted}
              value={goalInput}
              onChangeText={setGoalInput}
              keyboardType="number-pad"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowGoalModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSaveGoal}
              >
                <Text style={styles.saveButtonText}>Save Goal</Text>
              </TouchableOpacity>
            </View>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  statColumn: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  divider: {
    width: 1,
    height: 60,
    backgroundColor: colors.border,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  editButton: {
    color: colors.accent,
    fontWeight: '600',
    fontSize: 14,
  },
  goalInfo: {
    gap: 8,
  },
  goalText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  progressBar: {
    height: 8,
    backgroundColor: colors.background,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginTop: 4,
  },
  sessionsList: {
    gap: 0,
  },
  sessionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  sessionItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sessionInfo: {
    flex: 1,
  },
  sessionName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  sessionDate: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  sessionSteps: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.secondary,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 20,
  },
  resetButton: {
    backgroundColor: colors.error + '20',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.error,
  },
  resetButtonText: {
    color: colors.error,
    fontWeight: '600',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 24,
    width: '80%',
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  goalInput: {
    backgroundColor: colors.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    padding: 12,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 20,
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
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cancelButtonText: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 14,
  },
  saveButton: {
    backgroundColor: colors.accent,
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
});
