import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { Target, X, Search } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import colors from '@/constants/colors';
import { useCourses } from '@/providers/CourseProvider';

export default function SelectCourseModal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { courses } = useCourses();
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);

  const handleSelectCourse = (courseId: string) => {
    setSelectedCourseId(courseId);
    router.replace({
      pathname: '/new-session',
      params: { courseId }
    });
  };

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          title: 'Select a Course',
          headerRight: () => (
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.closeButton}
            >
              <X size={24} color={colors.text} />
            </TouchableOpacity>
          ),
        }}
      />
      
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {courses.length === 0 ? (
          <View style={styles.emptyState}>
            <Target size={48} color={colors.error} />
            <Text style={styles.emptyStateTitle}>No Saved Courses Yet</Text>
            <Text style={styles.emptyStateText}>
              Create your first course from the Courses tab or build as you shoot
            </Text>
          </View>
        ) : (
          <View>
            <Text style={styles.coursesCount}>
              {courses.length} {courses.length === 1 ? 'Course' : 'Courses'}
            </Text>
            {courses.map((course) => (
              <TouchableOpacity
                key={course.id}
                style={styles.courseCard}
                onPress={() => handleSelectCourse(course.id)}
              >
                <View style={styles.courseCardContent}>
                  <Target size={28} color={colors.error} />
                  <View style={styles.courseInfo}>
                    <Text style={styles.courseName}>{course.name}</Text>
                    <Text style={styles.courseDetails}>
                      {course.targets.length} {course.targets.length === 1 ? 'target' : 'targets'}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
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
  closeButton: {
    padding: 8,
    marginRight: 8,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center' as const,
    maxWidth: 300,
    lineHeight: 20,
  },
  coursesCount: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.textSecondary,
    marginBottom: 16,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  courseCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  courseCardContent: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 16,
  },
  courseInfo: {
    flex: 1,
  },
  courseName: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 4,
  },
  courseDetails: {
    fontSize: 13,
    color: colors.textSecondary,
  },
});
