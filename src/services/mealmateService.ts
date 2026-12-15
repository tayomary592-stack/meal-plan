import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  Meal,
  MealCategory,
  MealStatus,
  UserProfile,
  VALIDATION_LIMITS,
  WaterLog,
} from '../types/mealmate';

const DEFAULT_CATEGORIES: Array<{
  id: string;
  name: string;
  color: string;
  sortOrder: number;
}> = [
  { id: 'breakfast', name: 'Breakfast', color: '#15693F', sortOrder: 1 },
  { id: 'lunch', name: 'Lunch', color: '#0F766E', sortOrder: 2 },
  { id: 'dinner', name: 'Dinner', color: '#1E3A5F', sortOrder: 3 },
  { id: 'snack', name: 'Snack', color: '#B45309', sortOrder: 4 },
];

function clampStr(val: string | undefined | null, maxLen: number): string {
  if (!val) return '';
  return val.trim().slice(0, maxLen);
}

function clampNum(val: number, min: number, max: number): number {
  if (Number.isNaN(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val)));
}

export async function ensureUserInitialized(user: User): Promise<void> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) return;

    const batch = writeBatch(db);
    const displayName =
      clampStr(user.displayName, VALIDATION_LIMITS.DISPLAY_NAME_MAX) ||
      clampStr(user.email?.split('@')[0], VALIDATION_LIMITS.DISPLAY_NAME_MAX) ||
      'MealMate Member';

    batch.set(userRef, {
      uid: user.uid,
      displayName,
      email: clampStr(user.email, 160),
      photoURL: clampStr(user.photoURL, 500),
      dietaryPreferences: '',
      dailyWaterGoalMl: 2000,
      waterGlassSizeMl: 250,
      remindersEnabled: true,
      browserNotificationsEnabled: false,
      soundEnabled: true,
      defaultReminderLeadMinutes: 15,
      breakfastDefaultTime: '08:00',
      lunchDefaultTime: '12:30',
      dinnerDefaultTime: '19:00',
      snackDefaultTime: '15:30',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const cat of DEFAULT_CATEGORIES) {
      const catRef = doc(db, 'users', user.uid, 'categories', cat.id);
      batch.set(catRef, {
        id: cat.id,
        userId: user.uid,
        name: cat.name,
        color: cat.color,
        isDefault: true,
        sortOrder: cat.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      onData(snapshot.data() as UserProfile);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeCategories(
  uid: string,
  onData: (categories: MealCategory[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/categories`;
  const q = query(
    collection(db, 'users', uid, 'categories'),
    where('userId', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => d.data() as MealCategory)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeMeals(
  uid: string,
  onData: (meals: Meal[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/meals`;
  const q = query(
    collection(db, 'users', uid, 'meals'),
    where('userId', '==', uid),
    limit(250)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as Meal);
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeWaterLogs(
  uid: string,
  onData: (logs: Record<string, WaterLog>) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/waterLogs`;
  const q = query(
    collection(db, 'users', uid, 'waterLogs'),
    where('userId', '==', uid),
    limit(45)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, WaterLog> = {};
      for (const docSnap of snapshot.docs) {
        const data = docSnap.data() as WaterLog;
        map[data.date] = data;
      }
      onData(map);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export interface CreateMealInput {
  name: string;
  description?: string;
  categoryId: string;
  categoryName: string;
  date: string;
  time: string;
  status?: MealStatus;
  reminderEnabled: boolean;
  reminderTime: string;
  diaryNote?: string;
}

export async function createMeal(uid: string, input: CreateMealInput): Promise<string> {
  const mealRef = doc(collection(db, 'users', uid, 'meals'));
  const path = `users/${uid}/meals/${mealRef.id}`;

  const cleanName = clampStr(input.name, VALIDATION_LIMITS.MEAL_NAME_MAX);
  if (!cleanName) throw new Error('Meal name is required.');
  if (!VALIDATION_LIMITS.DATE_REGEX.test(input.date)) throw new Error('Invalid date format.');
  if (!VALIDATION_LIMITS.TIME_REGEX.test(input.time)) throw new Error('Invalid time format.');
  if (!VALIDATION_LIMITS.TIME_REGEX.test(input.reminderTime)) {
    throw new Error('Invalid reminder time format.');
  }

  try {
    await setDoc(mealRef, {
      id: mealRef.id,
      userId: uid,
      name: cleanName,
      description: clampStr(input.description, VALIDATION_LIMITS.MEAL_DESC_MAX),
      categoryId: input.categoryId,
      categoryName: clampStr(input.categoryName, VALIDATION_LIMITS.CATEGORY_NAME_MAX) || 'Meal',
      date: input.date,
      time: input.time,
      status: input.status || 'planned',
      reminderEnabled: Boolean(input.reminderEnabled),
      reminderTime: input.reminderTime,
      diaryNote: clampStr(input.diaryNote, VALIDATION_LIMITS.DIARY_NOTE_MAX),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return mealRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface UpdateMealInput {
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  date: string;
  time: string;
  status: MealStatus;
  reminderEnabled: boolean;
  reminderTime: string;
  diaryNote: string;
  resetReminderTrigger?: boolean;
}

export async function updateMealDetails(
  uid: string,
  mealId: string,
  input: UpdateMealInput
): Promise<void> {
  const path = `users/${uid}/meals/${mealId}`;
  const cleanName = clampStr(input.name, VALIDATION_LIMITS.MEAL_NAME_MAX);
  if (!cleanName) throw new Error('Meal name is required.');
  if (!VALIDATION_LIMITS.DATE_REGEX.test(input.date)) throw new Error('Invalid date format.');
  if (!VALIDATION_LIMITS.TIME_REGEX.test(input.time)) throw new Error('Invalid time format.');
  if (!VALIDATION_LIMITS.TIME_REGEX.test(input.reminderTime)) {
    throw new Error('Invalid reminder time format.');
  }

  const payload: Record<string, unknown> = {
    name: cleanName,
    description: clampStr(input.description, VALIDATION_LIMITS.MEAL_DESC_MAX),
    categoryId: input.categoryId,
    categoryName: clampStr(input.categoryName, VALIDATION_LIMITS.CATEGORY_NAME_MAX) || 'Meal',
    date: input.date,
    time: input.time,
    status: input.status,
    reminderEnabled: Boolean(input.reminderEnabled),
    reminderTime: input.reminderTime,
    diaryNote: clampStr(input.diaryNote, VALIDATION_LIMITS.DIARY_NOTE_MAX),
    updatedAt: serverTimestamp(),
  };

  if (input.resetReminderTrigger) {
    payload.reminderTriggeredDate = '';
  }

  try {
    await updateDoc(doc(db, 'users', uid, 'meals', mealId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateMealStatus(
  uid: string,
  mealId: string,
  status: MealStatus,
  diaryNote?: string
): Promise<void> {
  const path = `users/${uid}/meals/${mealId}`;
  const payload: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };
  if (diaryNote !== undefined) {
    payload.diaryNote = clampStr(diaryNote, VALIDATION_LIMITS.DIARY_NOTE_MAX);
  }
  try {
    await updateDoc(doc(db, 'users', uid, 'meals', mealId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markMealReminderTriggered(
  uid: string,
  mealId: string,
  triggeredKey: string
): Promise<void> {
  const path = `users/${uid}/meals/${mealId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'meals', mealId), {
      reminderTriggeredDate: clampStr(triggeredKey, 32),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function snoozeMealReminder(
  uid: string,
  mealId: string,
  newReminderTime: string
): Promise<void> {
  const path = `users/${uid}/meals/${mealId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'meals', mealId), {
      reminderTime: newReminderTime,
      reminderTriggeredDate: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMeal(uid: string, mealId: string): Promise<void> {
  const path = `users/${uid}/meals/${mealId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'meals', mealId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createCategory(
  uid: string,
  name: string,
  color: string,
  sortOrder: number
): Promise<string> {
  const catRef = doc(collection(db, 'users', uid, 'categories'));
  const path = `users/${uid}/categories/${catRef.id}`;
  const cleanName = clampStr(name, VALIDATION_LIMITS.CATEGORY_NAME_MAX);
  if (!cleanName) throw new Error('Category name is required.');
  const safeColor = VALIDATION_LIMITS.HEX_COLOR_REGEX.test(color) ? color : '#15693F';

  try {
    await setDoc(catRef, {
      id: catRef.id,
      userId: uid,
      name: cleanName,
      color: safeColor,
      isDefault: false,
      sortOrder: clampNum(sortOrder, 0, 1000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return catRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCategory(
  uid: string,
  categoryId: string,
  name: string,
  color: string,
  sortOrder: number
): Promise<void> {
  const path = `users/${uid}/categories/${categoryId}`;
  const cleanName = clampStr(name, VALIDATION_LIMITS.CATEGORY_NAME_MAX);
  if (!cleanName) throw new Error('Category name is required.');
  const safeColor = VALIDATION_LIMITS.HEX_COLOR_REGEX.test(color) ? color : '#15693F';

  try {
    await updateDoc(doc(db, 'users', uid, 'categories', categoryId), {
      name: cleanName,
      color: safeColor,
      sortOrder: clampNum(sortOrder, 0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCategory(uid: string, categoryId: string): Promise<void> {
  const path = `users/${uid}/categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function logWaterIntake(
  uid: string,
  dateKey: string,
  addMl: number,
  goalMl: number,
  existingLog?: WaterLog
): Promise<void> {
  const path = `users/${uid}/waterLogs/${dateKey}`;
  const ref = doc(db, 'users', uid, 'waterLogs', dateKey);
  const safeAdd = clampNum(addMl, 1, 5000);
  const safeGoal = clampNum(goalMl, VALIDATION_LIMITS.WATER_GOAL_MIN, VALIDATION_LIMITS.WATER_GOAL_MAX);
  const nextIntake = clampNum((existingLog?.intakeMl || 0) + safeAdd, 0, 20000);
  const prevEntries = existingLog?.recentAmounts || [];
  const nextEntries = [...prevEntries.slice(-(VALIDATION_LIMITS.MAX_RECENT_WATER_ENTRIES - 1)), safeAdd];

  try {
    if (existingLog) {
      await updateDoc(ref, {
        intakeMl: nextIntake,
        goalMl: safeGoal,
        recentAmounts: nextEntries,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        date: dateKey,
        userId: uid,
        intakeMl: nextIntake,
        goalMl: safeGoal,
        recentAmounts: nextEntries,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function undoWaterIntake(
  uid: string,
  dateKey: string,
  goalMl: number,
  existingLog: WaterLog
): Promise<void> {
  const path = `users/${uid}/waterLogs/${dateKey}`;
  const ref = doc(db, 'users', uid, 'waterLogs', dateKey);
  const entries = existingLog.recentAmounts || [];
  const lastAmount = entries.length > 0 ? entries[entries.length - 1] : 0;
  if (lastAmount <= 0) return;

  const nextIntake = Math.max(0, existingLog.intakeMl - lastAmount);
  const nextEntries = entries.slice(0, -1);

  try {
    await updateDoc(ref, {
      intakeMl: nextIntake,
      goalMl: clampNum(goalMl, VALIDATION_LIMITS.WATER_GOAL_MIN, VALIDATION_LIMITS.WATER_GOAL_MAX),
      recentAmounts: nextEntries,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resetWaterIntake(
  uid: string,
  dateKey: string,
  goalMl: number,
  existingLog?: WaterLog
): Promise<void> {
  if (!existingLog) return;
  const path = `users/${uid}/waterLogs/${dateKey}`;
  const ref = doc(db, 'users', uid, 'waterLogs', dateKey);
  try {
    await updateDoc(ref, {
      intakeMl: 0,
      goalMl: clampNum(goalMl, VALIDATION_LIMITS.WATER_GOAL_MIN, VALIDATION_LIMITS.WATER_GOAL_MAX),
      recentAmounts: [],
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface UpdateProfileInput {
  displayName: string;
  dietaryPreferences: string;
  dailyWaterGoalMl: number;
  waterGlassSizeMl: number;
  remindersEnabled: boolean;
  browserNotificationsEnabled: boolean;
  soundEnabled: boolean;
  defaultReminderLeadMinutes: number;
  breakfastDefaultTime: string;
  lunchDefaultTime: string;
  dinnerDefaultTime: string;
  snackDefaultTime: string;
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<UpdateProfileInput>
): Promise<void> {
  const path = `users/${uid}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.displayName !== undefined) {
    const name = clampStr(updates.displayName, VALIDATION_LIMITS.DISPLAY_NAME_MAX);
    if (!name) throw new Error('Display name cannot be empty.');
    payload.displayName = name;
  }
  if (updates.dietaryPreferences !== undefined) {
    payload.dietaryPreferences = clampStr(
      updates.dietaryPreferences,
      VALIDATION_LIMITS.DIETARY_PREFS_MAX
    );
  }
  if (updates.dailyWaterGoalMl !== undefined) {
    payload.dailyWaterGoalMl = clampNum(
      updates.dailyWaterGoalMl,
      VALIDATION_LIMITS.WATER_GOAL_MIN,
      VALIDATION_LIMITS.WATER_GOAL_MAX
    );
  }
  if (updates.waterGlassSizeMl !== undefined) {
    payload.waterGlassSizeMl = clampNum(
      updates.waterGlassSizeMl,
      VALIDATION_LIMITS.WATER_GLASS_MIN,
      VALIDATION_LIMITS.WATER_GLASS_MAX
    );
  }
  if (updates.remindersEnabled !== undefined) {
    payload.remindersEnabled = Boolean(updates.remindersEnabled);
  }
  if (updates.browserNotificationsEnabled !== undefined) {
    payload.browserNotificationsEnabled = Boolean(updates.browserNotificationsEnabled);
  }
  if (updates.soundEnabled !== undefined) {
    payload.soundEnabled = Boolean(updates.soundEnabled);
  }
  if (updates.defaultReminderLeadMinutes !== undefined) {
    payload.defaultReminderLeadMinutes = clampNum(
      updates.defaultReminderLeadMinutes,
      0,
      VALIDATION_LIMITS.LEAD_MINUTES_MAX
    );
  }
  if (updates.breakfastDefaultTime && VALIDATION_LIMITS.TIME_REGEX.test(updates.breakfastDefaultTime)) {
    payload.breakfastDefaultTime = updates.breakfastDefaultTime;
  }
  if (updates.lunchDefaultTime && VALIDATION_LIMITS.TIME_REGEX.test(updates.lunchDefaultTime)) {
    payload.lunchDefaultTime = updates.lunchDefaultTime;
  }
  if (updates.dinnerDefaultTime && VALIDATION_LIMITS.TIME_REGEX.test(updates.dinnerDefaultTime)) {
    payload.dinnerDefaultTime = updates.dinnerDefaultTime;
  }
  if (updates.snackDefaultTime && VALIDATION_LIMITS.TIME_REGEX.test(updates.snackDefaultTime)) {
    payload.snackDefaultTime = updates.snackDefaultTime;
  }

  try {
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
