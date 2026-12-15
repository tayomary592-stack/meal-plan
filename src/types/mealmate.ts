export type MealStatus = 'planned' | 'completed' | 'skipped';

export type NavView =
  | 'dashboard'
  | 'planner'
  | 'diary'
  | 'water'
  | 'reminders'
  | 'profile';

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  photoURL?: string;
  dietaryPreferences?: string;
  dailyWaterGoalMl: number;
  waterGlassSizeMl: number;
  remindersEnabled: boolean;
  browserNotificationsEnabled: boolean;
  soundEnabled: boolean;
  defaultReminderLeadMinutes: number;
  breakfastDefaultTime?: string;
  lunchDefaultTime?: string;
  dinnerDefaultTime?: string;
  snackDefaultTime?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MealCategory {
  id: string;
  userId: string;
  name: string;
  color: string;
  isDefault: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Meal {
  id: string;
  userId: string;
  name: string;
  description?: string;
  categoryId: string;
  categoryName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  status: MealStatus;
  reminderEnabled: boolean;
  reminderTime: string; // HH:mm
  reminderTriggeredDate?: string;
  diaryNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WaterLog {
  date: string; // YYYY-MM-DD
  userId: string;
  intakeMl: number;
  goalMl: number;
  recentAmounts?: number[];
  updatedAt?: unknown;
}

export interface DueReminderAlert {
  meal: Meal;
  triggeredAt: string;
}

export const VALIDATION_LIMITS = {
  DISPLAY_NAME_MAX: 80,
  DIETARY_PREFS_MAX: 300,
  CATEGORY_NAME_MAX: 40,
  MEAL_NAME_MAX: 120,
  MEAL_DESC_MAX: 500,
  DIARY_NOTE_MAX: 400,
  WATER_GOAL_MIN: 500,
  WATER_GOAL_MAX: 10000,
  WATER_GLASS_MIN: 50,
  WATER_GLASS_MAX: 1000,
  LEAD_MINUTES_MAX: 180,
  MAX_RECENT_WATER_ENTRIES: 30,
  DATE_REGEX: /^\d{4}-\d{2}-\d{2}$/,
  TIME_REGEX: /^([01]\d|2[0-3]):[0-5]\d$/,
  HEX_COLOR_REGEX: /^#[0-9a-fA-F]{6}$/,
} as const;

export const CATEGORY_COLOR_SWATCHES = [
  '#15693F',
  '#0F766E',
  '#1E3A5F',
  '#B45309',
  '#4338CA',
  '#4D7C0F',
  '#9F1239',
  '#475569',
] as const;
