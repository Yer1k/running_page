// The type groups shared by the dashboard's heatmap, activity log and summary
// page. Walks and the minor sports all count as Workout.
export const TYPE_GROUPS = ['Run', 'Ride', 'Hike', 'Workout'] as const;

export type TypeGroup = (typeof TYPE_GROUPS)[number];

export function toTypeGroup(type: string): TypeGroup {
  if (type === 'Run' || type === 'Ride' || type === 'Hike') return type;
  return 'Workout';
}

export const TYPE_ICONS: Record<string, string> = {
  Run: '🏃',
  Walk: '🚶',
  Workout: '🏋️',
  Ride: '🚴',
  Hike: '🥾',
  Soccer: '⚽',
  Swim: '🏊',
  AlpineSki: '⛷️',
  StandUpPaddleboarding: '🏄',
};

export const TYPE_LABELS: Record<string, { zh: string; en: string }> = {
  Run: { zh: '跑步', en: 'Run' },
  Walk: { zh: '步行', en: 'Walk' },
  Workout: { zh: '训练', en: 'Workout' },
  Ride: { zh: '骑行', en: 'Ride' },
  Hike: { zh: '徒步', en: 'Hike' },
  Soccer: { zh: '足球', en: 'Soccer' },
  Swim: { zh: '游泳', en: 'Swim' },
  AlpineSki: { zh: '滑雪', en: 'Ski' },
  StandUpPaddleboarding: { zh: '桨板', en: 'Paddleboard' },
  WeightTraining: { zh: '力量训练', en: 'Weight Training' },
  StairStepper: { zh: '楼梯机', en: 'Stair Stepper' },
  WaterSport: { zh: '水上运动', en: 'Water Sport' },
};
