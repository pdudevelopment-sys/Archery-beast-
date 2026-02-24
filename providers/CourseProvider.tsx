import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useCallback } from 'react';
import { Course, Target } from '@/types/archery';
import { DUMMY_COURSES } from '@/constants/dummyData';

const COURSES_KEY = 'archery_courses';

export const [CourseProvider, useCourses] = createContextHook(() => {
  const queryClient = useQueryClient();

  const coursesQuery = useQuery({
    queryKey: ['courses'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(COURSES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Course[];
        if (parsed.length > 0) {
          return parsed;
        }
      }
      // Seed with dummy data on first load
      console.log('[CourseProvider] No courses found, seeding with dummy data...');
      await AsyncStorage.setItem(COURSES_KEY, JSON.stringify(DUMMY_COURSES));
      return DUMMY_COURSES;
    },
  });

  const { mutateAsync: saveCoursesAsync } = useMutation({
    mutationFn: async (courses: Course[]) => {
      await AsyncStorage.setItem(COURSES_KEY, JSON.stringify(courses));
      return courses;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
    },
  });

  const courses = useMemo(() => coursesQuery.data ?? [], [coursesQuery.data]);

  const createCourse = useCallback(async (
    name: string,
    description: string,
    targets: Target[],
    location?: string
  ) => {
    const newCourse: Course = {
      id: Date.now().toString(),
      name,
      description,
      targets,
      createdAt: Date.now(),
      location,
    };
    
    const updatedCourses = [...courses, newCourse];
    await saveCoursesAsync(updatedCourses);
    return newCourse;
  }, [courses, saveCoursesAsync]);

  const updateCourse = useCallback(async (courseId: string, updates: Partial<Course>) => {
    const updatedCourses = courses.map(c => 
      c.id === courseId ? { ...c, ...updates } : c
    );
    await saveCoursesAsync(updatedCourses);
  }, [courses, saveCoursesAsync]);

  const deleteCourse = useCallback(async (courseId: string) => {
    const updatedCourses = courses.filter(c => c.id !== courseId);
    await saveCoursesAsync(updatedCourses);
  }, [courses, saveCoursesAsync]);

  const getCourseById = useCallback((courseId: string) => {
    return courses.find(c => c.id === courseId);
  }, [courses]);

  return {
    courses,
    isLoading: coursesQuery.isLoading,
    createCourse,
    updateCourse,
    deleteCourse,
    getCourseById,
  };
});
