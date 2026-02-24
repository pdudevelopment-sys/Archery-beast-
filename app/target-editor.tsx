import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { useRouter, Stack, useLocalSearchParams } from 'expo-router';
import { Plus, Minus, Trash2, ArrowLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import colors from '@/constants/colors';
import { Target as TargetType } from '@/types/archery';

interface TargetEditorProps {
  initialTarget?: TargetType;
  targetIndex?: number;
  onSave?: (target: TargetType) => void;
}

export default function TargetEditorScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ 
    targetData?: string;
    targetIndex?: string;
  }>();

  const [target, setTarget] = useState<TargetType>({
    id: Date.now().toString(),
    number: 1,
    distance: 20,
    notes: '',
    targetBrand: '',
  });

  useEffect(() => {
    if (params.targetData) {
      try {
        const parsed = JSON.parse(params.targetData);
        setTarget(parsed);
      } catch (e) {
        console.error('Failed to parse target data');
      }
    }
  }, [params.targetData]);

  const updateDistance = (delta: number) => {
    const newDistance = Math.max(5, Math.min(100, target.distance + delta));
    setTarget({ ...target, distance: newDistance });
  };

  const handleSave = () => {
    if (target.distance < 5 || target.distance > 100) {
      Alert.alert('Invalid Distance', 'Distance must be between 5 and 100 yards');
      return;
    }

    // Return the target data to the previous screen
    router.back();
    // In a real implementation, you'd pass this back to the parent
  };

  const handleDelete = () => {
    if (params.targetIndex) {
      Alert.alert(
        'Delete Target',
        'Are you sure you want to delete this target?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => router.back(),
          },
        ]
      );
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          title: `${params.targetIndex ? 'Edit' : 'Create'} Target`,
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => router.back()}
              style={{ paddingLeft: 16 }}
            >
              <ArrowLeft size={24} color={colors.text} />
            </TouchableOpacity>
          ),
        }}
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Target Number */}
        <View style={styles.section}>
          <Text style={styles.label}>Target Number</Text>
          <View style={styles.numberDisplay}>
            <Text style={styles.numberText}>{target.number}</Text>
          </View>
        </View>

        {/* Distance Control */}
        <View style={styles.section}>
          <Text style={styles.label}>Distance</Text>
          <View style={styles.distanceSection}>
            <View style={styles.distanceControlLarge}>
              <TouchableOpacity
                style={styles.distanceButtonLarge}
                onPress={() => updateDistance(-10)}
              >
                <Minus color={colors.text} size={28} />
              </TouchableOpacity>
              <View style={styles.distanceDisplayLarge}>
                <Text style={styles.distanceValueLarge}>{target.distance}</Text>
                <Text style={styles.distanceUnitLarge}>yards</Text>
              </View>
              <TouchableOpacity
                style={styles.distanceButtonLarge}
                onPress={() => updateDistance(10)}
              >
                <Plus color={colors.text} size={28} />
              </TouchableOpacity>
            </View>

            {/* Fine adjustments */}
            <View style={styles.fineAdjustRow}>
              <TouchableOpacity
                style={[styles.fineAdjustButton, styles.minusButton]}
                onPress={() => updateDistance(-1)}
              >
                <Text style={styles.fineAdjustText}>-1</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.fineAdjustButton, styles.minusButton]}
                onPress={() => updateDistance(-5)}
              >
                <Text style={styles.fineAdjustText}>-5</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.fineAdjustButton, styles.plusButton]}
                onPress={() => updateDistance(5)}
              >
                <Text style={styles.fineAdjustText}>+5</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.fineAdjustButton, styles.plusButton]}
                onPress={() => updateDistance(1)}
              >
                <Text style={styles.fineAdjustText}>+1</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Target Brand */}
        <View style={styles.section}>
          <Text style={styles.label}>Target Brand (optional)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., McKenzie, Morrell"
            placeholderTextColor={colors.textMuted}
            value={target.targetBrand || ''}
            onChangeText={(value) => setTarget({ ...target, targetBrand: value })}
          />
        </View>

        {/* Notes */}
        <View style={styles.section}>
          <Text style={styles.label}>Notes (optional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Any additional notes about this target..."
            placeholderTextColor={colors.textMuted}
            value={target.notes}
            onChangeText={(value) => setTarget({ ...target, notes: value })}
            multiline
            numberOfLines={4}
          />
        </View>
      </ScrollView>

      {/* Footer buttons */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
        >
          <Text style={styles.saveButtonText}>Save Target</Text>
        </TouchableOpacity>
        {params.targetIndex && (
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={handleDelete}
          >
            <Trash2 color={colors.error} size={20} />
            <Text style={styles.deleteButtonText}>Delete</Text>
          </TouchableOpacity>
        )}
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
  label: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 12,
  },
  numberDisplay: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.borderLight,
  },
  numberText: {
    fontSize: 48,
    fontWeight: '700' as const,
    color: colors.accent,
  },
  distanceSection: {
    gap: 20,
  },
  distanceControlLarge: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: colors.borderLight,
  },
  distanceButtonLarge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.cardLight,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  distanceDisplayLarge: {
    alignItems: 'center' as const,
  },
  distanceValueLarge: {
    fontSize: 44,
    fontWeight: '700' as const,
    color: colors.accent,
  },
  distanceUnitLarge: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  fineAdjustRow: {
    flexDirection: 'row' as const,
    gap: 10,
    justifyContent: 'space-between' as const,
  },
  fineAdjustButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    borderWidth: 2,
  },
  minusButton: {
    backgroundColor: colors.error + '15',
    borderColor: colors.error + '40',
  },
  plusButton: {
    backgroundColor: colors.accent + '15',
    borderColor: colors.accent + '40',
  },
  fineAdjustText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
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
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top' as const,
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
    gap: 12,
  },
  saveButton: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center' as const,
  },
  saveButtonText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: colors.text,
  },
  deleteButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: colors.error + '15',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.error + '30',
    gap: 8,
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.error,
  },
});
