export interface Shooter {
  id: string;
  name: string;
  color: string;
  photoUri?: string;
  isOwner?: boolean;
}

export interface Shot {
  id: string;
  targetIndex: number;
  shooterId: string;
  score: number;
  distance: number;
  holdTime: number;
  notes: string;
  timestamp: number;
  stance?: string;
  beastModeExercise?: string;
  beastModeReps?: number;
  photoUri?: string;
  scorePhotoUri?: string;
}

export interface Target {
  id: string;
  number: number;
  distance: number;
  notes: string;
  targetBrand?: string;
  targetAnimalType?: string;
  photoUri?: string;
}

export interface Course {
  id: string;
  name: string;
  description: string;
  targets: Target[];
  createdAt: number;
  location?: string;
  gpsCoords?: {
    latitude: number;
    longitude: number;
  };
}

export type SessionMode = 'walking' | 'static_line';

export interface StaticLineConfig {
  distance: number;
  totalRounds: number;
  shotsPerRound: number;
  isVegas: boolean;
}

export interface RoundScore {
  roundNumber: number;
  shooterId: string;
  scores: (number | 'X')[];
  total: number;
}

export const VEGAS_SCORES: (number | 'X')[] = [6, 7, 8, 9, 10, 'X'];
export const STANDARD_SCORES: number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function getVegasScoreValue(score: number | 'X'): number {
  return score === 'X' ? 10 : score;
}

export interface Session {
  id: string;
  courseId?: string;
  courseName: string;
  shooters: Shooter[];
  shots: Shot[];
  startTime: number;
  endTime?: number;
  location?: string;
  gpsCoords?: {
    latitude: number;
    longitude: number;
  };
  notes: string;
  beastModeEnabled: boolean;
  isCompleted: boolean;
  targets: Target[];
  equipment_profile_id?: string;
  buildAsYouShoot: boolean;
  randomHoldEnabled?: boolean;
  holdTimeDifficulty?: DifficultyLevel;
  beastModeDifficulty?: DifficultyLevel;
  pendingSync?: boolean;
  sessionMode?: SessionMode;
  staticLineConfig?: StaticLineConfig;
  roundScores?: RoundScore[];
  stepCount?: number;
}

export type ExerciseType = 'push-ups' | 'lunges' | 'squats' | 'burpees';

export interface BeastModeChallenge {
  exercise: ExerciseType;
  reps: number;
}

export const BEAST_MODE_EXERCISES: ExerciseType[] = ['push-ups', 'lunges', 'squats', 'burpees'];

export type DifficultyLevel = 'intermediate' | 'advanced';

export const HOLD_TIME_INTERMEDIATE = [5, 10, 15, 20, 25, 30, 35, 40, 45];
export const HOLD_TIME_ADVANCED = [5, 10, 15, 20, 25, 30, 35, 40, 45, 60, 75, 90, 105, 120];

export const RANDOM_HOLD_TIMES = HOLD_TIME_ADVANCED;

export function getRandomHoldTime(difficulty: DifficultyLevel = 'advanced'): number {
  const times = difficulty === 'intermediate' ? HOLD_TIME_INTERMEDIATE : HOLD_TIME_ADVANCED;
  return times[Math.floor(Math.random() * times.length)];
}

export function generateBeastModeChallenge(difficulty: DifficultyLevel = 'advanced'): BeastModeChallenge {
  const exercise = BEAST_MODE_EXERCISES[Math.floor(Math.random() * BEAST_MODE_EXERCISES.length)];
  const maxReps = difficulty === 'intermediate' ? 15 : 25;
  const reps = Math.floor(Math.random() * maxReps) + 1;
  return { exercise, reps };
}

export interface StanceChallenge {
  id: string;
  name: string;
  description: string;
}

export const STANCE_CHALLENGES: StanceChallenge[] = [
  {
    id: 'two_feet',
    name: 'Two Feet',
    description: 'Standard standing position on both feet',
  },
  {
    id: 'one_foot',
    name: 'One Foot',
    description: 'Balance on one foot while shooting',
  },
  {
    id: 'both_knees',
    name: 'Both Knees',
    description: 'Kneel on both knees',
  },
  {
    id: 'single_knee',
    name: 'Single Kneeling',
    description: 'Kneel on one knee',
  },
  {
    id: 'sitting',
    name: 'Sitting',
    description: 'Sit on your butt while shooting',
  },
  {
    id: 'kneel_to_stand',
    name: 'Kneel to Stand',
    description: 'Start kneeling, stand up and shoot',
  },
  {
    id: 'stand_to_kneel',
    name: 'Stand to Kneel',
    description: 'Start standing, kneel down and shoot',
  },
];

export interface HoldTimeSettings {
  baseTime: number;
  perYardIncrement: number;
  maxTime: number;
}

export interface TimerFeedbackSettings {
  audioEnabled: boolean;
  vibrationEnabled: boolean;
  delayBeforeHold: number; // 5 second delay before hold starts
  toneType: 'beep' | 'bell' | 'chime' | 'click'; // Type of audio tone
  vibrationIntensity: 'light' | 'medium' | 'heavy'; // Vibration strength
  vibrationPattern: 'pulse' | 'sustained' | 'double'; // Pattern type
}

export const DEFAULT_HOLD_SETTINGS: HoldTimeSettings = {
  baseTime: 3,
  perYardIncrement: 0.1,
  maxTime: 15,
};

export const DEFAULT_TIMER_FEEDBACK_SETTINGS: TimerFeedbackSettings = {
  audioEnabled: true,
  vibrationEnabled: true,
  delayBeforeHold: 5,
  toneType: 'beep',
  vibrationIntensity: 'medium',
  vibrationPattern: 'pulse',
};

export function calculateHoldTime(distance: number, settings: HoldTimeSettings = DEFAULT_HOLD_SETTINGS): number {
  const calculated = settings.baseTime + (distance * settings.perYardIncrement);
  return Math.min(calculated, settings.maxTime);
}

export function getScoreColor(score: number): string {
  if (score >= 10) return '#FFD700';
  if (score >= 8) return '#4CAF50';
  if (score >= 5) return '#2196F3';
  if (score >= 1) return '#FF9800';
  return '#E53935';
}

export type BowType = 'Compound' | 'Recurve' | 'Longbow' | 'Traditional';

export const BOW_TYPES: BowType[] = ['Compound', 'Recurve', 'Longbow', 'Traditional'];

export interface EquipmentProfile {
  id: string;
  profile_name: string;
  is_default: boolean;
  createdAt: number;
  updatedAt: number;
  bow_brand?: string;
  bow_model?: string;
  bow_type?: BowType;
  draw_weight_lbs?: number;
  draw_length_in?: number;
  actual_speed_fps?: number;
  arrow_brand?: string;
  arrow_model?: string;
  arrow_spine?: string;
  arrow_weight_grains?: number;
  arrow_length_in?: number;
}

export function calculateEstimatedArrowSpeed(profile: EquipmentProfile): number | null {
  if (profile.actual_speed_fps) {
    return profile.actual_speed_fps;
  }
  
  if (profile.draw_weight_lbs && profile.arrow_weight_grains) {
    const efficiency = profile.bow_type === 'Compound' ? 0.85 : 
                       profile.bow_type === 'Recurve' ? 0.78 : 0.70;
    const speed = Math.sqrt((profile.draw_weight_lbs * 32.174 * efficiency * 2) / 
                           (profile.arrow_weight_grains / 7000)) * 0.85;
    return Math.round(speed);
  }
  
  return null;
}

export function calculateKineticEnergy(arrowWeightGrains: number, speedFps: number): number {
  return (arrowWeightGrains * Math.pow(speedFps, 2)) / 450240;
}

export function calculateMomentum(arrowWeightGrains: number, speedFps: number): number {
  return (arrowWeightGrains / 7000) * speedFps;
}

export function getEquipmentStats(profile: EquipmentProfile): {
  estimated_arrow_speed_fps: number | null;
  kinetic_energy_ft_lbs: number | null;
  momentum_slug_fps: number | null;
} {
  const speed = calculateEstimatedArrowSpeed(profile);
  
  if (!speed || !profile.arrow_weight_grains) {
    return {
      estimated_arrow_speed_fps: speed,
      kinetic_energy_ft_lbs: null,
      momentum_slug_fps: null,
    };
  }
  
  return {
    estimated_arrow_speed_fps: speed,
    kinetic_energy_ft_lbs: Math.round(calculateKineticEnergy(profile.arrow_weight_grains, speed) * 100) / 100,
    momentum_slug_fps: Math.round(calculateMomentum(profile.arrow_weight_grains, speed) * 1000) / 1000,
  };
}

export function getHoldTimeModifierForEquipment(profile: EquipmentProfile): number {
  let modifier = 0;
  
  if (profile.arrow_weight_grains) {
    if (profile.arrow_weight_grains > 450) modifier += 0.5;
    if (profile.arrow_weight_grains > 550) modifier += 0.5;
  }
  
  if (profile.draw_weight_lbs) {
    if (profile.draw_weight_lbs > 50) modifier += 0.3;
    if (profile.draw_weight_lbs > 70) modifier += 0.3;
  }
  
  return modifier;
}
