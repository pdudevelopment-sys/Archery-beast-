import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, ChevronRight, Star, Copy, Trash2, Target, Crosshair } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import colors from '@/constants/colors';
import { useEquipment } from '@/providers/EquipmentProvider';
import { EquipmentProfile, getEquipmentStats } from '@/types/archery';

export default function EquipmentScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profiles, isLoading, deleteProfile, duplicateProfile, setDefaultProfile } = useEquipment();

  const handleAddProfile = () => {
    router.push('/edit-equipment');
  };

  const handleEditProfile = (id: string) => {
    router.push(`/edit-equipment?id=${id}`);
  };

  const handleDeleteProfile = (profile: EquipmentProfile) => {
    Alert.alert(
      'Delete Profile',
      `Are you sure you want to delete "${profile.profile_name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteProfile(profile.id),
        },
      ]
    );
  };

  const handleDuplicateProfile = async (profile: EquipmentProfile) => {
    await duplicateProfile(profile.id);
  };

  const handleSetDefault = async (profile: EquipmentProfile) => {
    await setDefaultProfile(profile.id);
  };

  const renderProfileCard = (profile: EquipmentProfile) => {
    const stats = getEquipmentStats(profile);
    const bowInfo = [profile.bow_brand, profile.bow_model].filter(Boolean).join(' ');
    const arrowInfo = [profile.arrow_brand, profile.arrow_model].filter(Boolean).join(' ');

    return (
      <TouchableOpacity
        key={profile.id}
        style={styles.profileCard}
        onPress={() => handleEditProfile(profile.id)}
        activeOpacity={0.7}
      >
        <View style={styles.profileHeader}>
          <View style={styles.profileTitleRow}>
            <Text style={styles.profileName}>{profile.profile_name}</Text>
            {profile.is_default && (
              <View style={styles.defaultBadge}>
                <Star color={colors.accent} size={12} fill={colors.accent} />
                <Text style={styles.defaultText}>Default</Text>
              </View>
            )}
          </View>
          <ChevronRight color={colors.textMuted} size={20} />
        </View>

        <View style={styles.profileDetails}>
          {profile.bow_type && (
            <View style={styles.detailRow}>
              <Target color={colors.textSecondary} size={14} />
              <Text style={styles.detailLabel}>Bow:</Text>
              <Text style={styles.detailValue}>
                {profile.bow_type}{bowInfo ? ` - ${bowInfo}` : ''}
              </Text>
            </View>
          )}
          {profile.draw_weight_lbs && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Draw Weight:</Text>
              <Text style={styles.detailValue}>{profile.draw_weight_lbs} lbs</Text>
            </View>
          )}
          {arrowInfo && (
            <View style={styles.detailRow}>
              <Crosshair color={colors.textSecondary} size={14} />
              <Text style={styles.detailLabel}>Arrows:</Text>
              <Text style={styles.detailValue}>{arrowInfo}</Text>
            </View>
          )}
        </View>

        {stats.estimated_arrow_speed_fps && (
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.estimated_arrow_speed_fps}</Text>
              <Text style={styles.statLabel}>FPS</Text>
            </View>
            {stats.kinetic_energy_ft_lbs && (
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.kinetic_energy_ft_lbs}</Text>
                <Text style={styles.statLabel}>ft-lbs KE</Text>
              </View>
            )}
            {stats.momentum_slug_fps && (
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.momentum_slug_fps}</Text>
                <Text style={styles.statLabel}>Momentum</Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.actionsRow}>
          {!profile.is_default && (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleSetDefault(profile)}
            >
              <Star color={colors.textSecondary} size={16} />
              <Text style={styles.actionText}>Set Default</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleDuplicateProfile(profile)}
          >
            <Copy color={colors.textSecondary} size={16} />
            <Text style={styles.actionText}>Duplicate</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteActionButton]}
            onPress={() => handleDeleteProfile(profile)}
          >
            <Trash2 color={colors.error} size={16} />
            <Text style={[styles.actionText, styles.deleteActionText]}>Delete</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.loadingText}>Loading equipment profiles...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {profiles.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Target color={colors.textMuted} size={48} />
            </View>
            <Text style={styles.emptyTitle}>No Equipment Profiles</Text>
            <Text style={styles.emptyDescription}>
              Create your first equipment profile to track your bow and arrow setup for each session.
            </Text>
          </View>
        ) : (
          <View style={styles.profileList}>
            {profiles.map(renderProfileCard)}
          </View>
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        <TouchableOpacity
          style={styles.addButton}
          onPress={handleAddProfile}
          activeOpacity={0.8}
        >
          <Plus color={colors.text} size={22} />
          <Text style={styles.addButtonText}>Add Equipment Profile</Text>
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
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 16,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 12,
  },
  emptyDescription: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center' as const,
    lineHeight: 22,
  },
  profileList: {
    gap: 16,
  },
  profileCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  profileTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: colors.text,
  },
  defaultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accent + '20',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  defaultText: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: colors.accent,
  },
  profileDetails: {
    gap: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  detailValue: {
    fontSize: 13,
    color: colors.text,
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: colors.accent,
  },
  statLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingTop: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.cardLight,
  },
  actionText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  deleteActionButton: {
    backgroundColor: colors.error + '15',
  },
  deleteActionText: {
    color: colors.error,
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
  addButton: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
  },
});
