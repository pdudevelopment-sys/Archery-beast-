import AsyncStorage from '@react-native-async-storage/async-storage';
import { DUMMY_SESSIONS } from '@/constants/dummyData';
import { DUMMY_COURSES } from '@/constants/dummyData';
import { DUMMY_EQUIPMENT_PROFILES } from '@/constants/dummyData';

const SESSIONS_KEY = 'archery_sessions';
const COURSES_KEY = 'archery_courses';
const EQUIPMENT_KEY = 'archery_equipment_profiles';

export async function forceSeedAllData() {
  try {
    console.log('[seedData] Force seeding all dummy data...');
    
    // Clear existing data
    await AsyncStorage.multiRemove([SESSIONS_KEY, COURSES_KEY, EQUIPMENT_KEY]);
    
    // Seed with dummy data
    await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(DUMMY_SESSIONS));
    await AsyncStorage.setItem(COURSES_KEY, JSON.stringify(DUMMY_COURSES));
    await AsyncStorage.setItem(EQUIPMENT_KEY, JSON.stringify(DUMMY_EQUIPMENT_PROFILES));
    
    console.log('[seedData] ✅ All data seeded successfully');
    console.log('[seedData] Sessions:', DUMMY_SESSIONS.length);
    console.log('[seedData] Courses:', DUMMY_COURSES.length);
    console.log('[seedData] Equipment:', DUMMY_EQUIPMENT_PROFILES.length);
    
    return true;
  } catch (error) {
    console.error('[seedData] Failed to seed data:', error);
    return false;
  }
}

export async function checkAndSeedIfEmpty() {
  try {
    const sessionCount = await AsyncStorage.getItem(SESSIONS_KEY);
    
    if (!sessionCount || JSON.parse(sessionCount).length === 0) {
      console.log('[seedData] Data is empty, auto-seeding...');
      return await forceSeedAllData();
    }
    
    console.log('[seedData] Data already exists, skipping seed');
    return true;
  } catch (error) {
    console.error('[seedData] Error checking data:', error);
    return false;
  }
}
