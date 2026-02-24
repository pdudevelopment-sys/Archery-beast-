import React, { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import createContextHook from '@nkzw/create-context-hook';
import colors from '@/constants/colors';

const SETTINGS_KEY = 'archery_settings';

export interface Settings {
  // Profile
  userName: string;
  profileImageUri?: string;
  userAvatar?: string;
  defaultShooterColor: string;
  contactEmail?: string;

  // Session defaults
  preferredMode: 'walking' | 'static_line';
  defaultDistanceUnit: 'yards' | 'meters';
  defaultCourseTargetCount: number;
  autoSaveSummaries: boolean;
  stepTrackingEnabled: boolean;

  // Scoring & display
  showScoreColorLegend: boolean;
  showHoldTimeInHistory: boolean;
  showBeastModeInHistory: boolean;
  highContrastTheme: boolean;

  // Timer feedback
  timerToneType: 'beep' | 'chime' | 'whistle';
  timerVolume: number; // 0-1
  vibrationIntensity: 'off' | 'short' | 'pulse';
  timerFeedbackSettings: {
    audioEnabled: boolean;
    vibrationEnabled: boolean;
    delayBeforeHold: number;
  };

  // Notifications & haptics
  sessionReminders: boolean;
  hapticsOnActions: 'off' | 'light' | 'medium' | 'strong';
  
  // Step tracking
  stepGoal?: number;
}

const DEFAULT_SETTINGS: Settings = {
  userName: 'Archer',
  defaultShooterColor: colors.shooterColors[0],
  preferredMode: 'walking',
  defaultDistanceUnit: 'yards',
  defaultCourseTargetCount: 10,
  autoSaveSummaries: true,
  stepTrackingEnabled: true,
  showScoreColorLegend: true,
  showHoldTimeInHistory: true,
  showBeastModeInHistory: true,
  highContrastTheme: false,
  timerToneType: 'beep',
  timerVolume: 0.7,
  vibrationIntensity: 'short',
   timerFeedbackSettings: {
    audioEnabled: true,
    vibrationEnabled: true,
    delayBeforeHold: 5,
  },
  sessionReminders: false,
  hapticsOnActions: 'medium',
  stepGoal: 10000,
};

const [SettingsProvider, useSettings] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load settings from AsyncStorage on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const stored = await AsyncStorage.getItem(SETTINGS_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as Partial<Settings>;
          // Backfill any newly added fields to keep older saves compatible
          setSettings({
            ...DEFAULT_SETTINGS,
            ...parsed,
            timerFeedbackSettings: {
              ...DEFAULT_SETTINGS.timerFeedbackSettings,
              ...(parsed.timerFeedbackSettings ?? {}),
            },
          });
        } else {
          // First time: save defaults
          await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
        }
      } catch (error) {
        console.error('Failed to load settings:', error);
      } finally {
        setIsLoaded(true);
      }
    };
    loadSettings();
  }, []);

  const updateSettings = useCallback(
    async (partial: Partial<Settings>) => {
      const updated = { ...settings, ...partial };
      setSettings(updated);
      try {
        await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
        queryClient.invalidateQueries({ queryKey: ['settings'] });
      } catch (error) {
        console.error('Failed to save settings:', error);
      }
    },
    [settings, queryClient]
  );

  const clearCachedMedia = useCallback(async () => {
    try {
      // Clear media cache keys from AsyncStorage
      const keys = await AsyncStorage.getAllKeys();
      const mediaKeys = keys.filter((k) => k.startsWith('media_cache_'));
      if (mediaKeys.length > 0) {
        await AsyncStorage.multiRemove(mediaKeys);
      }
      queryClient.invalidateQueries({ queryKey: ['media'] });
    } catch (error) {
      console.error('Failed to clear cached media:', error);
    }
  }, [queryClient]);

  const updateTimerFeedbackSettings = useCallback(
    async (partial: Partial<Settings['timerFeedbackSettings']>) => {
      const updated = {
        ...settings,
        timerFeedbackSettings: {
          ...settings.timerFeedbackSettings,
          ...partial,
        },
      };
      setSettings(updated);
      try {
        await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
        queryClient.invalidateQueries({ queryKey: ['settings'] });
      } catch (error) {
        console.error('Failed to save timer feedback settings:', error);
      }
    },
    [settings, queryClient]
  );

  const exportBackup = useCallback(async () => {
    try {
      const sessions = await AsyncStorage.getItem('archery_sessions');
      const courses = await AsyncStorage.getItem('archery_courses');
      const equipment = await AsyncStorage.getItem('archery_equipment');
      const backup = JSON.stringify(
        { sessions, courses, equipment, settings },
        null,
        2
      );
      return backup;
    } catch (error) {
      console.error('Failed to export backup:', error);
      return '';
    }
  }, [settings]);

  const importBackup = useCallback(
    async (backupData: string) => {
      try {
        const data = JSON.parse(backupData);
        if (data.sessions) await AsyncStorage.setItem('archery_sessions', data.sessions);
        if (data.courses) await AsyncStorage.setItem('archery_courses', data.courses);
        if (data.equipment) await AsyncStorage.setItem('archery_equipment', data.equipment);
        if (data.settings) {
          const parsedSettings = typeof data.settings === 'string' ? JSON.parse(data.settings) : data.settings;
          setSettings(parsedSettings);
          await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(parsedSettings));
        }
        queryClient.invalidateQueries();
      } catch (error) {
        console.error('Failed to import backup:', error);
      }
    },
    [queryClient]
  );

  const resetDummyData = useCallback(async () => {
    try {
      const { DUMMY_SESSIONS } = await import('@/constants/dummyData');
      const { DUMMY_COURSES } = await import('@/constants/dummyData');
      const { DUMMY_EQUIPMENT_PROFILES } = await import('@/constants/dummyData');
      
      // Clear and reseed with dummy data
      const dummySessionsKey = 'archery_sessions';
      const dummyCoursesKey = 'archery_courses';
      const dummyEquipmentKey = 'archery_equipment_profiles';

      console.log('[SettingsProvider] Seeding dummy data...');
      await AsyncStorage.multiRemove([dummySessionsKey, dummyCoursesKey, dummyEquipmentKey]);
      await AsyncStorage.setItem(dummySessionsKey, JSON.stringify(DUMMY_SESSIONS));
      await AsyncStorage.setItem(dummyCoursesKey, JSON.stringify(DUMMY_COURSES));
      await AsyncStorage.setItem(dummyEquipmentKey, JSON.stringify(DUMMY_EQUIPMENT_PROFILES));
      
      console.log('[SettingsProvider] Dummy data seeded successfully');
      queryClient.invalidateQueries();
    } catch (error) {
      console.error('Failed to reset dummy data:', error);
    }
  }, [queryClient]);

  return {
    settings,
    isLoaded,
    updateSettings,
    updateTimerFeedbackSettings,
    clearCachedMedia,
    exportBackup,
    importBackup,
    resetDummyData,
  };
});

export { SettingsProvider, useSettings };
