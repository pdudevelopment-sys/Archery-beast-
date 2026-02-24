import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams, Stack } from 'expo-router';
import { Check, AlertCircle } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import colors from '@/constants/colors';
import { useEquipment } from '@/providers/EquipmentProvider';
import { EquipmentProfile, BOW_TYPES, BowType, getEquipmentStats } from '@/types/archery';

export default function EditEquipmentScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { addProfile, updateProfile, getProfileById } = useEquipment();

  const existingProfile = id ? getProfileById(id) : null;
  const isEditing = !!existingProfile;

  const [profileName, setProfileName] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [bowBrand, setBowBrand] = useState('');
  const [bowModel, setBowModel] = useState('');
  const [bowType, setBowType] = useState<BowType | undefined>(undefined);
  const [drawWeight, setDrawWeight] = useState('');
  const [drawLength, setDrawLength] = useState('');
  const [actualSpeed, setActualSpeed] = useState('');
  const [arrowBrand, setArrowBrand] = useState('');
  const [arrowModel, setArrowModel] = useState('');
  const [arrowSpine, setArrowSpine] = useState('');
  const [arrowWeight, setArrowWeight] = useState('');
  const [arrowLength, setArrowLength] = useState('');

  useEffect(() => {
    if (existingProfile) {
      setProfileName(existingProfile.profile_name);
      setIsDefault(existingProfile.is_default);
      setBowBrand(existingProfile.bow_brand ?? '');
      setBowModel(existingProfile.bow_model ?? '');
      setBowType(existingProfile.bow_type);
      setDrawWeight(existingProfile.draw_weight_lbs?.toString() ?? '');
      setDrawLength(existingProfile.draw_length_in?.toString() ?? '');
      setActualSpeed(existingProfile.actual_speed_fps?.toString() ?? '');
      setArrowBrand(existingProfile.arrow_brand ?? '');
      setArrowModel(existingProfile.arrow_model ?? '');
      setArrowSpine(existingProfile.arrow_spine ?? '');
      setArrowWeight(existingProfile.arrow_weight_grains?.toString() ?? '');
      setArrowLength(existingProfile.arrow_length_in?.toString() ?? '');
    }
  }, [existingProfile]);

  const previewProfile = useMemo((): EquipmentProfile => ({
    id: id ?? 'preview',
    profile_name: profileName || 'New Profile',
    is_default: isDefault,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    bow_brand: bowBrand || undefined,
    bow_model: bowModel || undefined,
    bow_type: bowType,
    draw_weight_lbs: drawWeight ? parseFloat(drawWeight) : undefined,
    draw_length_in: drawLength ? parseFloat(drawLength) : undefined,
    actual_speed_fps: actualSpeed ? parseFloat(actualSpeed) : undefined,
    arrow_brand: arrowBrand || undefined,
    arrow_model: arrowModel || undefined,
    arrow_spine: arrowSpine || undefined,
    arrow_weight_grains: arrowWeight ? parseFloat(arrowWeight) : undefined,
    arrow_length_in: arrowLength ? parseFloat(arrowLength) : undefined,
  }), [profileName, isDefault, bowBrand, bowModel, bowType, drawWeight, drawLength, actualSpeed, arrowBrand, arrowModel, arrowSpine, arrowWeight, arrowLength, id]);

  const stats = useMemo(() => getEquipmentStats(previewProfile), [previewProfile]);

  const missingCriticalData = !previewProfile.draw_weight_lbs || !previewProfile.arrow_weight_grains;

  const handleSave = async () => {
    if (!profileName.trim()) {
      Alert.alert('Required Field', 'Please enter a profile name.');
      return;
    }

    const profileData: Omit<EquipmentProfile, 'id' | 'createdAt' | 'updatedAt'> = {
      profile_name: profileName.trim(),
      is_default: isDefault,
      bow_brand: bowBrand.trim() || undefined,
      bow_model: bowModel.trim() || undefined,
      bow_type: bowType,
      draw_weight_lbs: drawWeight ? parseFloat(drawWeight) : undefined,
      draw_length_in: drawLength ? parseFloat(drawLength) : undefined,
      actual_speed_fps: actualSpeed ? parseFloat(actualSpeed) : undefined,
      arrow_brand: arrowBrand.trim() || undefined,
      arrow_model: arrowModel.trim() || undefined,
      arrow_spine: arrowSpine.trim() || undefined,
      arrow_weight_grains: arrowWeight ? parseFloat(arrowWeight) : undefined,
      arrow_length_in: arrowLength ? parseFloat(arrowLength) : undefined,
    };

    if (isEditing && id) {
      await updateProfile(id, profileData);
    } else {
      await addProfile(profileData);
    }

    router.back();
  };

  const renderNumberInput = (
    label: string,
    value: string,
    onChangeText: (text: string) => void,
    placeholder: string,
    unit?: string
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={styles.inputWithUnit}>
        <TextInput
          style={[styles.input, unit && styles.inputWithUnitField]}
          value={value}
          onChangeText={(text) => {
            const cleaned = text.replace(/[^0-9.]/g, '');
            onChangeText(cleaned);
          }}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
        />
        {unit && <Text style={styles.unitText}>{unit}</Text>}
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <Stack.Screen
        options={{
          title: isEditing ? 'Edit Equipment' : 'New Equipment',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
        }}
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>General</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Profile Name *</Text>
            <TextInput
              style={styles.input}
              value={profileName}
              onChangeText={setProfileName}
              placeholder="e.g., Competition Setup"
              placeholderTextColor={colors.textMuted}
            />
          </View>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Set as Default</Text>
            <Switch
              value={isDefault}
              onValueChange={setIsDefault}
              trackColor={{ false: '#6B7280', true: colors.accent }}
              thumbColor={colors.text}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Bow Details</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Bow Type</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
              {BOW_TYPES.map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[
                    styles.typeOption,
                    bowType === type && styles.typeOptionSelected,
                  ]}
                  onPress={() => setBowType(type)}
                >
                  <Text
                    style={[
                      styles.typeOptionText,
                      bowType === type && styles.typeOptionTextSelected,
                    ]}
                  >
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Brand</Text>
            <TextInput
              style={styles.input}
              value={bowBrand}
              onChangeText={setBowBrand}
              placeholder="e.g., Hoyt, Mathews"
              placeholderTextColor={colors.textMuted}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Model</Text>
            <TextInput
              style={styles.input}
              value={bowModel}
              onChangeText={setBowModel}
              placeholder="e.g., RX-7, V3X"
              placeholderTextColor={colors.textMuted}
            />
          </View>
          {renderNumberInput('Draw Weight', drawWeight, setDrawWeight, 'e.g., 70', 'lbs')}
          {renderNumberInput('Draw Length', drawLength, setDrawLength, 'e.g., 29', 'in')}
          {renderNumberInput('Actual Speed', actualSpeed, setActualSpeed, 'e.g., 280', 'fps')}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Arrow Details</Text>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Brand</Text>
            <TextInput
              style={styles.input}
              value={arrowBrand}
              onChangeText={setArrowBrand}
              placeholder="e.g., Easton, Gold Tip"
              placeholderTextColor={colors.textMuted}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Model</Text>
            <TextInput
              style={styles.input}
              value={arrowModel}
              onChangeText={setArrowModel}
              placeholder="e.g., Axis, Hunter XT"
              placeholderTextColor={colors.textMuted}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Spine</Text>
            <TextInput
              style={styles.input}
              value={arrowSpine}
              onChangeText={setArrowSpine}
              placeholder="e.g., 340, 400"
              placeholderTextColor={colors.textMuted}
            />
          </View>
          {renderNumberInput('Total Arrow Weight', arrowWeight, setArrowWeight, 'e.g., 450', 'grains')}
          {renderNumberInput('Arrow Length', arrowLength, setArrowLength, 'e.g., 28', 'in')}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Calculated Stats</Text>
          {missingCriticalData && (
            <View style={styles.warningBox}>
              <AlertCircle color={colors.warning} size={18} />
              <Text style={styles.warningText}>
                Add draw weight and arrow weight to see calculated stats
              </Text>
            </View>
          )}
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statBoxValue}>
                {stats.estimated_arrow_speed_fps ?? '—'}
              </Text>
              <Text style={styles.statBoxLabel}>Est. Speed (fps)</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statBoxValue}>
                {stats.kinetic_energy_ft_lbs ?? '—'}
              </Text>
              <Text style={styles.statBoxLabel}>Kinetic Energy (ft-lbs)</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statBoxValue}>
                {stats.momentum_slug_fps ?? '—'}
              </Text>
              <Text style={styles.statBoxLabel}>Momentum</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          activeOpacity={0.8}
        >
          <Check color={colors.text} size={20} />
          <Text style={styles.saveButtonText}>
            {isEditing ? 'Save Changes' : 'Create Profile'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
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
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.accent,
    marginBottom: 16,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputWithUnit: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputWithUnitField: {
    flex: 1,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
    borderRightWidth: 0,
  },
  unitText: {
    backgroundColor: colors.cardLight,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 14,
    color: colors.textSecondary,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 0,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  switchLabel: {
    fontSize: 16,
    color: colors.text,
  },
  typeScroll: {
    marginHorizontal: -4,
  },
  typeOption: {
    backgroundColor: colors.card,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typeOptionSelected: {
    backgroundColor: colors.accent + '20',
    borderColor: colors.accent,
  },
  typeOptionText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  typeOptionTextSelected: {
    color: colors.accent,
    fontWeight: '600' as const,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.warning + '15',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  warningText: {
    fontSize: 13,
    color: colors.warning,
    flex: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statBoxValue: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: colors.accent,
    marginBottom: 4,
  },
  statBoxLabel: {
    fontSize: 10,
    color: colors.textSecondary,
    textAlign: 'center' as const,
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
  saveButton: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
  },
});
