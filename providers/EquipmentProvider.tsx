import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useMemo, useCallback, useEffect } from 'react';
import { EquipmentProfile } from '@/types/archery';
import { DUMMY_EQUIPMENT_PROFILES } from '@/constants/dummyData';

const EQUIPMENT_KEY = 'archery_equipment_profiles';
const LAST_USED_KEY = 'archery_last_equipment_id';

export const [EquipmentProvider, useEquipment] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [lastUsedId, setLastUsedId] = useState<string | null>(null);

  const profilesQuery = useQuery({
    queryKey: ['equipment_profiles'],
    queryFn: async () => {
      console.log('[EquipmentProvider] Loading equipment profiles from storage');
      const stored = await AsyncStorage.getItem(EQUIPMENT_KEY);
      if (stored) {
        const profiles = JSON.parse(stored) as EquipmentProfile[];
        if (profiles.length > 0) {
          console.log('[EquipmentProvider] Loaded profiles:', profiles.length);
          return profiles;
        }
      }
      // Seed with dummy data on first load
      console.log('[EquipmentProvider] Seeding with dummy profiles');
      await AsyncStorage.setItem(EQUIPMENT_KEY, JSON.stringify(DUMMY_EQUIPMENT_PROFILES));
      return DUMMY_EQUIPMENT_PROFILES;
    },
  });

  const lastUsedQuery = useQuery({
    queryKey: ['last_equipment_id'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(LAST_USED_KEY);
      return stored;
    },
  });

  useEffect(() => {
    if (lastUsedQuery.data) {
      setLastUsedId(lastUsedQuery.data);
    }
  }, [lastUsedQuery.data]);

  const { mutateAsync: saveProfilesAsync } = useMutation({
    mutationFn: async (profiles: EquipmentProfile[]) => {
      console.log('[EquipmentProvider] Saving profiles:', profiles.length);
      await AsyncStorage.setItem(EQUIPMENT_KEY, JSON.stringify(profiles));
      return profiles;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['equipment_profiles'] });
    },
  });

  const { mutateAsync: saveLastUsedAsync } = useMutation({
    mutationFn: async (id: string) => {
      await AsyncStorage.setItem(LAST_USED_KEY, id);
      setLastUsedId(id);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['last_equipment_id'] });
    },
  });

  const profiles = useMemo(() => profilesQuery.data ?? [], [profilesQuery.data]);

  const defaultProfile = useMemo(() => {
    return profiles.find(p => p.is_default) ?? null;
  }, [profiles]);

  const lastUsedProfile = useMemo(() => {
    if (!lastUsedId) return defaultProfile;
    return profiles.find(p => p.id === lastUsedId) ?? defaultProfile;
  }, [profiles, lastUsedId, defaultProfile]);

  const addProfile = useCallback(async (profile: Omit<EquipmentProfile, 'id' | 'createdAt' | 'updatedAt'>) => {
    console.log('[EquipmentProvider] Adding new profile:', profile.profile_name);
    const newProfile: EquipmentProfile = {
      ...profile,
      id: Date.now().toString(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    let updatedProfiles = [...profiles];
    
    if (newProfile.is_default) {
      updatedProfiles = updatedProfiles.map(p => ({ ...p, is_default: false }));
    }
    
    if (updatedProfiles.length === 0) {
      newProfile.is_default = true;
    }

    updatedProfiles.push(newProfile);
    await saveProfilesAsync(updatedProfiles);
    return newProfile;
  }, [profiles, saveProfilesAsync]);

  const updateProfile = useCallback(async (id: string, updates: Partial<Omit<EquipmentProfile, 'id' | 'createdAt'>>) => {
    console.log('[EquipmentProvider] Updating profile:', id);
    let updatedProfiles = profiles.map(p => {
      if (p.id === id) {
        return { ...p, ...updates, updatedAt: Date.now() };
      }
      return p;
    });

    if (updates.is_default) {
      updatedProfiles = updatedProfiles.map(p => ({
        ...p,
        is_default: p.id === id,
      }));
    }

    await saveProfilesAsync(updatedProfiles);
  }, [profiles, saveProfilesAsync]);

  const deleteProfile = useCallback(async (id: string) => {
    console.log('[EquipmentProvider] Deleting profile:', id);
    const profileToDelete = profiles.find(p => p.id === id);
    let updatedProfiles = profiles.filter(p => p.id !== id);
    
    if (profileToDelete?.is_default && updatedProfiles.length > 0) {
      updatedProfiles[0].is_default = true;
    }

    await saveProfilesAsync(updatedProfiles);
  }, [profiles, saveProfilesAsync]);

  const duplicateProfile = useCallback(async (id: string) => {
    console.log('[EquipmentProvider] Duplicating profile:', id);
    const original = profiles.find(p => p.id === id);
    if (!original) return null;

    const newProfile: EquipmentProfile = {
      ...original,
      id: Date.now().toString(),
      profile_name: `${original.profile_name} (Copy)`,
      is_default: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const updatedProfiles = [...profiles, newProfile];
    await saveProfilesAsync(updatedProfiles);
    return newProfile;
  }, [profiles, saveProfilesAsync]);

  const setDefaultProfile = useCallback(async (id: string) => {
    console.log('[EquipmentProvider] Setting default profile:', id);
    const updatedProfiles = profiles.map(p => ({
      ...p,
      is_default: p.id === id,
      updatedAt: p.id === id ? Date.now() : p.updatedAt,
    }));
    await saveProfilesAsync(updatedProfiles);
  }, [profiles, saveProfilesAsync]);

  const setLastUsed = useCallback(async (id: string) => {
    await saveLastUsedAsync(id);
  }, [saveLastUsedAsync]);

  const getProfileById = useCallback((id: string) => {
    return profiles.find(p => p.id === id) ?? null;
  }, [profiles]);

  return {
    profiles,
    defaultProfile,
    lastUsedProfile,
    isLoading: profilesQuery.isLoading,
    addProfile,
    updateProfile,
    deleteProfile,
    duplicateProfile,
    setDefaultProfile,
    setLastUsed,
    getProfileById,
  };
});
