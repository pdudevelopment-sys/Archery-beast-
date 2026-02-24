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
import { Plus, Minus, Target, Trash2 } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import colors from '@/constants/colors';
import { useCourses } from '@/providers/CourseProvider';
import { Target as TargetType } from '@/types/archery';

export default function CreateCourseScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ courseId?: string }>();
  const { createCourse, updateCourse, getCourseById } = useCourses();
  const courseId = params.courseId;
  const existingCourse = courseId ? getCourseById(courseId) : null;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [targets, setTargets] = useState<TargetType[]>([
    { id: '1', number: 1, distance: 20, notes: '' },
  ]);

  // Load existing course data if editing
  useEffect(() => {
    if (existingCourse) {
      setName(existingCourse.name);
      setDescription(existingCourse.description);
      setLocation(existingCourse.location || '');
      setTargets(existingCourse.targets);
    }
  }, [existingCourse]);

  const addTarget = () => {
    if (targets.length >= 30) return;
    const newTarget: TargetType = {
      id: Date.now().toString(),
      number: targets.length + 1,
      distance: 20,
      notes: '',
    };
    setTargets([...targets, newTarget]);
  };

  const removeTarget = (id: string) => {
    if (targets.length <= 1) return;
    const updated = targets.filter(t => t.id !== id);
    setTargets(updated.map((t, i) => ({ ...t, number: i + 1 })));
  };

  const updateTargetDistance = (id: string, delta: number) => {
    setTargets(targets.map(t => {
      if (t.id !== id) return t;
      const newDistance = Math.max(5, Math.min(100, t.distance + delta));
      return { ...t, distance: newDistance };
    }));
  };

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a course name');
      return;
    }

    if (courseId && existingCourse) {
      // Update existing course
      await updateCourse(courseId, {
        name: name.trim(),
        description: description.trim() || `Custom ${targets.length}-target course`,
        targets,
        location: location.trim() || undefined,
      });
    } else {
      // Create new course
      await createCourse(
        name.trim(),
        description.trim() || `Custom ${targets.length}-target course`,
        targets,
        location.trim() || undefined
      );
    }

    router.back();
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          title: courseId ? 'Edit Course' : 'Create Course',
        }}
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Course Details</Text>
          <TextInput
            style={styles.input}
            placeholder="Course name *"
            placeholderTextColor={colors.textMuted}
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Description (optional)"
            placeholderTextColor={colors.textMuted}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />
          <TextInput
            style={styles.input}
            placeholder="Location (optional)"
            placeholderTextColor={colors.textMuted}
            value={location}
            onChangeText={setLocation}
          />
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Targets ({targets.length})</Text>
            <TouchableOpacity
              style={styles.addTargetButton}
              onPress={addTarget}
              disabled={targets.length >= 30}
            >
              <Plus color={colors.accent} size={18} />
              <Text style={styles.addTargetText}>Add</Text>
            </TouchableOpacity>
          </View>

          {targets.map((target, index) => (
            <TouchableOpacity
              key={target.id}
              style={styles.targetRow}
              onPress={() => router.push({
                pathname: '/target-editor',
                params: {
                  targetData: JSON.stringify(target),
                  targetIndex: index.toString(),
                }
              })}
            >
              <View style={styles.targetNumber}>
                <Target color={colors.secondary} size={16} />
                <Text style={styles.targetNumberText}>{target.number}</Text>
              </View>
              
              <View style={styles.distanceControl}>
                <View style={styles.distanceDisplay}>
                  <Text style={styles.distanceValue}>{target.distance}</Text>
                  <Text style={styles.distanceUnit}>yds</Text>
                </View>
                {target.targetBrand && (
                  <Text style={styles.targetBrandText}>{target.targetBrand}</Text>
                )}
              </View>

              {targets.length > 1 && (
                <TouchableOpacity
                  style={styles.deleteTargetButton}
                  onPress={() => removeTarget(target.id)}
                >
                  <Trash2 color={colors.error} size={16} />
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          ))}

          <View style={styles.quickAdd}>
            <Text style={styles.quickAddLabel}>Quick add:</Text>
            <View style={styles.quickAddButtons}>
              {[5, 10, 15, 20].map((count) => (
                <TouchableOpacity
                  key={count}
                  style={styles.quickAddButton}
                  onPress={() => {
                    const newTargets = Array.from({ length: count }, (_, i) => ({
                      id: Date.now().toString() + i,
                      number: i + 1,
                      distance: 15 + Math.floor(Math.random() * 40),
                      notes: '',
                    }));
                    setTargets(newTargets);
                  }}
                >
                  <Text style={styles.quickAddButtonText}>{count}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 20 }]}>
        <TouchableOpacity
          style={[styles.createButton, !name.trim() && styles.createButtonDisabled]}
          onPress={handleCreate}
          disabled={!name.trim()}
        >
          <Text style={styles.createButtonText}>
            {courseId ? 'Save Course' : 'Create Course'}
          </Text>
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
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 12,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  addTargetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accent + '20',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addTargetText: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: colors.accent,
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  targetNumber: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minWidth: 60,
  },
  targetNumberText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
  },
  distanceControl: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  distanceButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.cardLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  distanceDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
    minWidth: 70,
    justifyContent: 'center',
  },
  distanceValue: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: colors.accent,
  },
  distanceUnit: {
    fontSize: 12,
    color: colors.textSecondary,
    marginLeft: 4,
  },
  targetBrandText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontStyle: 'italic' as const,
  },
  deleteTargetButton: {
    padding: 8,
  },
  quickAdd: {
    backgroundColor: colors.cardLight,
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
  },
  quickAddLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  quickAddButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  quickAddButton: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickAddButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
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
  createButton: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
  },
  createButtonDisabled: {
    backgroundColor: colors.border,
  },
  createButtonText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: colors.text,
  },
});
