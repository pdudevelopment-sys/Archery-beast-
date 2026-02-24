import { Course, Target, Session, Shooter, Shot, EquipmentProfile, RoundScore } from '@/types/archery';

const now = Date.now();
const day = 24 * 60 * 60 * 1000;

export const DUMMY_EQUIPMENT_PROFILES: EquipmentProfile[] = [
  {
    id: 'equip-1',
    profile_name: 'Main Hunting Setup',
    is_default: true,
    createdAt: now - 30 * day,
    updatedAt: now - 2 * day,
    bow_brand: 'Mathews',
    bow_model: 'V3X 33',
    bow_type: 'Compound',
    draw_weight_lbs: 70,
    draw_length_in: 29,
    actual_speed_fps: 295,
    arrow_brand: 'Gold Tip',
    arrow_model: 'Hunter XT',
    arrow_spine: '340',
    arrow_weight_grains: 425,
    arrow_length_in: 28.5,
  },
  {
    id: 'equip-2',
    profile_name: 'Target Practice',
    is_default: false,
    createdAt: now - 20 * day,
    updatedAt: now - 5 * day,
    bow_brand: 'Hoyt',
    bow_model: 'RX7 Ultra',
    bow_type: 'Compound',
    draw_weight_lbs: 60,
    draw_length_in: 29,
    actual_speed_fps: 310,
    arrow_brand: 'Easton',
    arrow_model: 'X10',
    arrow_spine: '400',
    arrow_weight_grains: 380,
    arrow_length_in: 28,
  },
];

const createTargets = (distances: number[], brand?: string): Target[] => {
  return distances.map((distance, index) => ({
    id: `target-${Date.now()}-${index}`,
    number: index + 1,
    distance,
    notes: '',
    targetBrand: brand || 'Rinehart',
    targetAnimalType: ['Deer', 'Elk', 'Bear', 'Turkey', 'Coyote'][index % 5],
  }));
};

export const DUMMY_COURSES: Course[] = [
  {
    id: 'course-1',
    name: 'Backyard 10-Target',
    description: 'Quick practice course in the backyard with varied distances',
    targets: createTargets([20, 25, 30, 35, 40, 45, 30, 25, 50, 35], 'Rinehart'),
    createdAt: now - 14 * day,
    location: 'Home',
  },
  {
    id: 'course-2',
    name: 'Woods Walk',
    description: '15-target woodland course with challenging angles',
    targets: createTargets([25, 32, 18, 45, 28, 55, 22, 38, 15, 42, 33, 27, 50, 35, 40], 'Delta McKenzie'),
    createdAt: now - 7 * day,
    location: 'State Forest',
  },
  {
    id: 'course-3',
    name: 'Long Range Challenge',
    description: 'Extended distance targets for advanced practice',
    targets: createTargets([40, 50, 55, 60, 65, 70, 75, 80], 'Dead Nuts Targets'),
    createdAt: now - 3 * day,
    location: 'Open Field',
  },
  {
    id: 'course-4',
    name: 'Mountain Ridge 12',
    description: 'Steep terrain with elevation changes and tight shooting lanes',
    targets: createTargets([22, 35, 28, 48, 33, 19, 52, 41, 26, 38, 45, 30], 'Rinehart'),
    createdAt: now - 21 * day,
    location: 'Blue Ridge Trail',
  },
  {
    id: 'course-5',
    name: 'Quick 5 Warmup',
    description: 'Short warmup course for before competitions',
    targets: createTargets([15, 20, 25, 30, 35], 'Block'),
    createdAt: now - 5 * day,
    location: 'Practice Range',
  },
];

const shooterColors = ['#E53935', '#1E88E5', '#43A047', '#FB8C00', '#8E24AA'];

const createShooters = (names: string[], includeOwner = true): Shooter[] => {
  return names.map((name, index) => ({
    id: `shooter-${index + 1}`,
    name,
    color: shooterColors[index % shooterColors.length],
    isOwner: includeOwner && index === 0,
  }));
};

const generateShots = (
  shooters: Shooter[],
  targets: Target[],
  sessionStartTime: number
): Shot[] => {
  const shots: Shot[] = [];
  let shotTime = sessionStartTime + 5 * 60 * 1000;

  targets.forEach((target, targetIndex) => {
    shooters.forEach((shooter, shooterIndex) => {
      const baseScore = Math.random() > 0.7 ? 10 : Math.random() > 0.4 ? 8 : Math.random() > 0.2 ? 5 : 0;
      const holdTime = 5 + Math.floor(Math.random() * 10);
      
      shots.push({
        id: `shot-${sessionStartTime}-${targetIndex}-${shooterIndex}`,
        targetIndex,
        shooterId: shooter.id,
        score: baseScore,
        distance: target.distance,
        holdTime,
        notes: '',
        timestamp: shotTime,
        stance: ['two_feet', 'one_foot', 'both_knees'][Math.floor(Math.random() * 3)],
      });
      
      shotTime += 30 * 1000 + Math.random() * 60 * 1000;
    });
  });

  return shots;
};

export const DUMMY_SESSIONS: Session[] = [
  (() => {
    const startTime = now - 12 * day;
    const shooters = createShooters(['Me', 'Jake']);
    const targets = DUMMY_COURSES[0].targets;
    return {
      id: 'session-1',
      courseId: 'course-1',
      courseName: 'Backyard 10-Target',
      shooters,
      shots: generateShots(shooters, targets, startTime),
      startTime,
      endTime: startTime + 90 * 60 * 1000,
      location: 'Home',
      notes: 'Good weather, light wind',
      beastModeEnabled: false,
      isCompleted: true,
      targets,
      equipment_profile_id: 'equip-1',
      buildAsYouShoot: false,
      stepCount: 2847,
    };
  })(),
  (() => {
    const startTime = now - 8 * day;
    const shooters = createShooters(['Me', 'Sarah', 'Mike']);
    const targets = DUMMY_COURSES[1].targets;
    return {
      id: 'session-2',
      courseId: 'course-2',
      courseName: 'Woods Walk',
      shooters,
      shots: generateShots(shooters, targets, startTime),
      startTime,
      endTime: startTime + 150 * 60 * 1000,
      location: 'State Forest',
      notes: 'Challenging shadows in the afternoon',
      beastModeEnabled: true,
      isCompleted: true,
      targets,
      equipment_profile_id: 'equip-1',
      buildAsYouShoot: false,
      stepCount: 4521,
    };
  })(),
  (() => {
    const startTime = now - 5 * day;
    const shooters = createShooters(['Me']);
    const targets = DUMMY_COURSES[2].targets;
    return {
      id: 'session-3',
      courseId: 'course-3',
      courseName: 'Long Range Challenge',
      shooters,
      shots: generateShots(shooters, targets, startTime),
      startTime,
      endTime: startTime + 60 * 60 * 1000,
      location: 'Open Field',
      notes: 'Working on long distance consistency',
      beastModeEnabled: false,
      isCompleted: true,
      targets,
      equipment_profile_id: 'equip-2',
      buildAsYouShoot: false,
      stepCount: 1893,
    };
  })(),
  (() => {
    const startTime = now - 2 * day;
    const shooters = createShooters(['Me', 'Jake']);
    const targets = DUMMY_COURSES[0].targets;
    return {
      id: 'session-4',
      courseId: 'course-1',
      courseName: 'Backyard 10-Target',
      shooters,
      shots: generateShots(shooters, targets, startTime),
      startTime,
      endTime: startTime + 75 * 60 * 1000,
      location: 'Home',
      notes: 'Evening session, great conditions',
      beastModeEnabled: false,
      isCompleted: true,
      targets,
      equipment_profile_id: 'equip-1',
      buildAsYouShoot: false,
      stepCount: 3156,
    };
  })(),
  (() => {
    const startTime = now - 1 * day;
    const shooters = createShooters(['Me']);
    const roundScores: RoundScore[] = [];
    
    for (let round = 1; round <= 5; round++) {
      const scores: (number | 'X')[] = [10, 9, 8];
      const total = scores.reduce<number>((sum, s) => sum + (s === 'X' ? 10 : s), 0);
      roundScores.push({
        roundNumber: round,
        shooterId: shooters[0].id,
        scores,
        total,
      });
    }
    
    return {
      id: 'session-5',
      courseName: 'Static Line Practice',
      shooters,
      shots: [],
      startTime,
      endTime: startTime + 30 * 60 * 1000,
      notes: 'Quick session',
      beastModeEnabled: false,
      isCompleted: true,
      targets: [],
      buildAsYouShoot: false,
      sessionMode: 'static_line' as const,
      staticLineConfig: {
        distance: 20,
        totalRounds: 5,
        shotsPerRound: 3,
        isVegas: false,
      },
      roundScores,
    };
  })(),
];

