import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useMemo, useCallback, useEffect } from 'react';
import { Session, Shooter, Shot, Target, DifficultyLevel, StaticLineConfig, RoundScore, getVegasScoreValue } from '@/types/archery';
import { DUMMY_SESSIONS } from '@/constants/dummyData';

function generateUniqueId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

// Migration: Add stepCount to existing sessions that don't have it
function migrateSessionsWithSteps(sessions: Session[]): Session[] {
  const stepCounts = [2847, 4521, 1893, 3156, 0];
  return sessions.map((session, index) => {
    if (!session.stepCount && session.isCompleted && session.sessionMode !== 'static_line') {
      return { ...session, stepCount: stepCounts[index % stepCounts.length] };
    }
    return session;
  });
}

const SESSIONS_KEY = 'archery_sessions';

export const [SessionProvider, useSessions] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [activeSession, setActiveSession] = useState<Session | null>(null);
  const [seeded, setSeeded] = useState(false);

  // Initialize seed data on mount - this runs BEFORE queries
  useEffect(() => {
    const seedIfNeeded = async () => {
      try {
        console.log('[SessionProvider] Checking if data needs seeding...');
        const stored = await AsyncStorage.getItem(SESSIONS_KEY);
        
        if (!stored) {
          console.log('[SessionProvider] No sessions found, seeding with dummy data...');
          await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(DUMMY_SESSIONS));
          console.log('[SessionProvider] ✅ Sessions seeded:', DUMMY_SESSIONS.length);
        } else {
          const parsed = JSON.parse(stored);
          console.log('[SessionProvider] Sessions already exist:', parsed.length);
        }
      } catch (err) {
        console.error('[SessionProvider] Seed check failed:', err);
      } finally {
        setSeeded(true);
      }
    };
    
    seedIfNeeded();
  }, []);

  const sessionsQuery = useQuery({
    queryKey: ['sessions'],
    enabled: seeded, // Wait for seeding to complete
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(SESSIONS_KEY);
      if (stored) {
        let parsed = JSON.parse(stored) as Session[];
        // Apply migration to add step counts
        const migrated = migrateSessionsWithSteps(parsed);
        // Save migrated data back
        if (JSON.stringify(parsed) !== JSON.stringify(migrated)) {
          await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(migrated));
          console.log('[SessionProvider] ✅ Sessions migrated with step counts');
        }
        if (migrated.length > 0) {
          console.log('[SessionProvider] Loaded sessions from storage:', migrated.length);
          return migrated;
        }
      }
      // Fallback if somehow still empty
      console.log('[SessionProvider] Fallback seeding...');
      await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(DUMMY_SESSIONS));
      return DUMMY_SESSIONS;
    },
  });

  const { mutateAsync: saveSessionsAsync } = useMutation({
    mutationFn: async (sessions: Session[]) => {
      await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
      return sessions;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    },
  });

  const sessions = useMemo(() => sessionsQuery.data ?? [], [sessionsQuery.data]);

  const createStaticLineSession = useCallback((
    sessionName: string,
    shooters: Shooter[],
    config: StaticLineConfig,
    equipmentProfileId?: string
  ): Session => {
    const newSession: Session = {
      id: Date.now().toString(),
      courseName: sessionName,
      shooters,
      shots: [],
      startTime: Date.now(),
      notes: '',
      beastModeEnabled: false,
      isCompleted: false,
      targets: [],
      equipment_profile_id: equipmentProfileId,
      buildAsYouShoot: false,
      sessionMode: 'static_line',
      staticLineConfig: config,
      roundScores: [],
    };
    setActiveSession(newSession);
    
    const saveInitialSession = async () => {
      await AsyncStorage.setItem('archery_active_session', JSON.stringify(newSession));
      console.log('[SessionProvider] Static line session saved locally');
    };
    saveInitialSession();
    
    return newSession;
  }, []);

  const addRoundScore = useCallback((roundNumber: number, shooterId: string, scores: (number | 'X')[]) => {
    if (!activeSession) {
      console.log('[SessionProvider] addRoundScore failed: no active session');
      return null;
    }
    
    const total = scores.reduce<number>((sum, s) => sum + getVegasScoreValue(s), 0);
    const roundScore: RoundScore = {
      roundNumber,
      shooterId,
      scores,
      total,
    };
    
    console.log('[SessionProvider] Adding round score:', roundScore);
    
    setActiveSession(prev => {
      if (!prev) return null;
      const updatedSession = {
        ...prev,
        roundScores: [...(prev.roundScores || []), roundScore],
      };
      
      // Save immediately and synchronously track the promise
      const savePromise = AsyncStorage.setItem('archery_active_session', JSON.stringify(updatedSession));
      savePromise
        .then(() => console.log('[SessionProvider] Round score saved locally for round', roundNumber, 'shooter', shooterId))
        .catch(err => console.error('[SessionProvider] Failed to save round score:', err));
      
      return updatedSession;
    });
    
    return roundScore;
  }, [activeSession]);

  const createSession = useCallback((
    courseName: string,
    shooters: Shooter[],
    targets: Target[],
    beastModeEnabled: boolean,
    courseId?: string,
    location?: string,
    equipmentProfileId?: string,
    buildAsYouShoot: boolean = false,
    randomHoldEnabled: boolean = false,
    holdTimeDifficulty: DifficultyLevel = 'intermediate',
    beastModeDifficulty: DifficultyLevel = 'intermediate'
  ): Session => {
    const newSession: Session = {
      id: Date.now().toString(),
      courseId,
      courseName,
      shooters,
      shots: [],
      startTime: Date.now(),
      location,
      notes: '',
      beastModeEnabled,
      isCompleted: false,
      targets,
      equipment_profile_id: equipmentProfileId,
      buildAsYouShoot,
      randomHoldEnabled,
      holdTimeDifficulty,
      beastModeDifficulty,
    };
    setActiveSession(newSession);
    
    // Immediately save to local storage for offline support
    const saveInitialSession = async () => {
      await AsyncStorage.setItem('archery_active_session', JSON.stringify(newSession));
      console.log('[SessionProvider] Active session saved locally for offline support');
    };
    saveInitialSession();
    
    return newSession;
  }, []);

  const addShot = useCallback((shot: Omit<Shot, 'id' | 'timestamp'>): Shot | null => {
    if (!activeSession) {
      console.log('[SessionProvider] addShot failed: no active session');
      return null;
    }
    
    const newShot: Shot = {
      ...shot,
      id: generateUniqueId(),
      timestamp: Date.now(),
    };
    
    console.log('[SessionProvider] Adding shot:', {
      id: newShot.id,
      targetIndex: newShot.targetIndex,
      shooterId: newShot.shooterId,
      score: newShot.score,
    });
    
    setActiveSession(prev => {
      if (!prev) return null;
      const updatedSession = {
        ...prev,
        shots: [...prev.shots, newShot],
      };
      console.log('[SessionProvider] Session updated, total shots:', updatedSession.shots.length);
      
      // Immediately save to local storage for offline support
      AsyncStorage.setItem('archery_active_session', JSON.stringify(updatedSession))
        .then(() => console.log('[SessionProvider] Shot saved locally for target', shot.targetIndex + 1))
        .catch(err => console.error('[SessionProvider] Failed to save shot locally:', err));
      
      return updatedSession;
    });
    
    return newShot;
  }, [activeSession]);

  const updateShot = useCallback((shotId: string, updates: Partial<Shot>) => {
    if (!activeSession) return;
    
    setActiveSession(prev => {
      if (!prev) return null;
      return {
        ...prev,
        shots: prev.shots.map(s => s.id === shotId ? { ...s, ...updates } : s),
      };
    });
  }, [activeSession]);

  const addTarget = useCallback((target: Omit<Target, 'id' | 'number'>) => {
    if (!activeSession) {
      console.log('[SessionProvider] addTarget failed: no active session');
      return null;
    }
    
    const newTarget: Target = {
      ...target,
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      number: activeSession.targets.length + 1,
    };
    
    console.log('[SessionProvider] Adding target #', newTarget.number, 'with id:', newTarget.id);
    
    setActiveSession(prev => {
      if (!prev) return null;
      const updatedSession = {
        ...prev,
        targets: [...prev.targets, newTarget],
      };
      
      // Immediately save to local storage for offline support
      AsyncStorage.setItem('archery_active_session', JSON.stringify(updatedSession))
        .then(() => console.log('[SessionProvider] Target saved locally'))
        .catch(err => console.error('[SessionProvider] Failed to save target locally:', err));
      
      return updatedSession;
    });
    
    return newTarget;
  }, [activeSession]);

  const completeSession = useCallback(async (saveCourseCallback?: (name: string, description: string, targets: Target[], location?: string) => Promise<unknown>, stepCount?: number) => {
    if (!activeSession) return;
    
    // Get fresh session data from storage in case state is stale
    let sessionToComplete = activeSession;
    try {
      const storedSession = await AsyncStorage.getItem('archery_active_session');
      if (storedSession) {
        const parsedSession = JSON.parse(storedSession) as Session;
        // Merge with current state, preferring stored data for scores
        sessionToComplete = {
          ...activeSession,
          shots: parsedSession.shots?.length > activeSession.shots.length ? parsedSession.shots : activeSession.shots,
          roundScores: (parsedSession.roundScores?.length || 0) > (activeSession.roundScores?.length || 0) ? parsedSession.roundScores : activeSession.roundScores,
          targets: parsedSession.targets?.length > activeSession.targets.length ? parsedSession.targets : activeSession.targets,
        };
        console.log('[SessionProvider] Merged session data - shots:', sessionToComplete.shots.length, 'roundScores:', sessionToComplete.roundScores?.length || 0);
      }
    } catch (err) {
      console.warn('[SessionProvider] Could not read stored session, using current state:', err);
    }
    
    const completedSession: Session = {
      ...sessionToComplete,
      endTime: Date.now(),
      isCompleted: true,
      stepCount: stepCount !== undefined ? stepCount : sessionToComplete.stepCount,
    };
    
    console.log('[SessionProvider] Completing session:', completedSession.id, 'mode:', completedSession.sessionMode, 'roundScores:', completedSession.roundScores?.length || 0, 'shots:', completedSession.shots.length);
    
    const updatedSessions = [...sessions, completedSession];
    await saveSessionsAsync(updatedSessions);
    console.log('[SessionProvider] Session saved to history');
    
    // Clear the active session from local storage
    await AsyncStorage.removeItem('archery_active_session');
    console.log('[SessionProvider] Cleared active session from local storage');
    
    if (sessionToComplete.buildAsYouShoot && sessionToComplete.targets.length > 0 && saveCourseCallback) {
      const description = `${sessionToComplete.targets.length}-target course created on ${new Date().toLocaleDateString()}`;
      await saveCourseCallback(sessionToComplete.courseName, description, sessionToComplete.targets);
      console.log('[SessionProvider] Saved Build As You Shoot course:', sessionToComplete.courseName);
    }
    
    setActiveSession(null);
    return completedSession;
  }, [activeSession, sessions, saveSessionsAsync]);

  const abandonSession = useCallback(async () => {
    await AsyncStorage.removeItem('archery_active_session');
    console.log('[SessionProvider] Abandoned session, cleared local storage');
    setActiveSession(null);
  }, []);

  const deleteSession = useCallback(async (sessionId: string) => {
    const updatedSessions = sessions.filter(s => s.id !== sessionId);
    await saveSessionsAsync(updatedSessions);
  }, [sessions, saveSessionsAsync]);

  const getSessionStats = useCallback((session: Session) => {
    if (session.sessionMode === 'static_line' && session.roundScores && session.roundScores.length > 0) {
      const shooterStats = session.shooters.map(shooter => {
        const shooterRounds = session.roundScores?.filter(rs => rs.shooterId === shooter.id) ?? [];
        const totalScore = shooterRounds.reduce((sum, rs) => sum + rs.total, 0);
        const totalShots = shooterRounds.reduce((sum, rs) => sum + rs.scores.length, 0);
        const avgScore = totalShots > 0 ? totalScore / totalShots : 0;
        const roundTotals = shooterRounds.map(rs => rs.total);
        const maxRoundScore = roundTotals.length > 0 ? Math.max(...roundTotals) : 0;
        
        return {
          shooter,
          totalScore,
          avgScore,
          maxScore: maxRoundScore,
          shotCount: totalShots,
          roundCount: shooterRounds.length,
        };
      });
      
      return shooterStats;
    }
    
    const shooterStats = session.shooters.map(shooter => {
      const shooterShots = session.shots.filter(s => s.shooterId === shooter.id);
      const totalScore = shooterShots.reduce((sum, s) => sum + s.score, 0);
      const avgScore = shooterShots.length > 0 ? totalScore / shooterShots.length : 0;
      const maxScore = shooterShots.length > 0 ? Math.max(...shooterShots.map(s => s.score)) : 0;
      
      return {
        shooter,
        totalScore,
        avgScore,
        maxScore,
        shotCount: shooterShots.length,
      };
    });
    
    return shooterStats;
  }, [])

  const updateShotPhoto = useCallback(async (sessionId: string, shotId: string, photoUri: string) => {
    const updatedSessions = sessions.map(session => {
      if (session.id !== sessionId) return session;
      return {
        ...session,
        shots: session.shots.map(shot => 
          shot.id === shotId ? { ...shot, photoUri } : shot
        ),
      };
    });
    await saveSessionsAsync(updatedSessions);
  }, [sessions, saveSessionsAsync]);

  const clearStepData = useCallback(async () => {
    const updatedSessions = sessions.map(session => ({
      ...session,
      stepCount: undefined,
    }));
    await saveSessionsAsync(updatedSessions);
    console.log('[SessionProvider] Step data cleared from all sessions');
  }, [sessions, saveSessionsAsync]);

  return {
    sessions,
    activeSession,
    isLoading: sessionsQuery.isLoading,
    createSession,
    createStaticLineSession,
    addShot,
    updateShot,
    addTarget,
    addRoundScore,
    completeSession,
    abandonSession,
    deleteSession,
    getSessionStats,
    setActiveSession,
    updateShotPhoto,
    clearStepData,
  };
});
