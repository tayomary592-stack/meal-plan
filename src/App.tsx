import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  Bell,
  BookOpen,
  CalendarDays,
  Droplets,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  User as UserIcon,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import {
  addMinutesToNow,
  getTodayDateKey,
} from './lib/dateUtils';
import {
  BrowserNotificationPermission,
  getNotificationPermission,
  playGentleChime,
  registerNotificationServiceWorker,
  showMealBrowserNotification,
} from './lib/notifications';
import {
  createCategory,
  createMeal,
  CreateMealInput,
  deleteCategory,
  deleteMeal,
  ensureUserInitialized,
  logWaterIntake,
  markMealReminderTriggered,
  resetWaterIntake,
  snoozeMealReminder,
  subscribeCategories,
  subscribeMeals,
  subscribeUserProfile,
  subscribeWaterLogs,
  undoWaterIntake,
  updateMealDetails,
  UpdateMealInput,
  updateMealStatus,
  updateUserProfile,
  UpdateProfileInput,
} from './services/mealmateService';
import {
  DueReminderAlert,
  Meal,
  MealCategory,
  MealStatus,
  NavView,
  UserProfile,
  WaterLog,
} from './types/mealmate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WelcomeAuth } from './components/WelcomeAuth';
import { MealFormModal } from './components/MealFormModal';
import { CategoryManagerModal } from './components/CategoryManagerModal';
import { ReminderBanner } from './components/ReminderBanner';
import { DashboardView } from './components/views/DashboardView';
import { WeeklyPlannerView } from './components/views/WeeklyPlannerView';
import { FoodDiaryView } from './components/views/FoodDiaryView';
import { WaterTrackerView } from './components/views/WaterTrackerView';
import { RemindersView } from './components/views/RemindersView';
import { ProfileView } from './components/views/ProfileView';

const NAV_ITEMS: Array<{ id: NavView; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'planner', label: 'Weekly Planner', icon: CalendarDays },
  { id: 'diary', label: 'Food Diary', icon: BookOpen },
  { id: 'water', label: 'Water Tracker', icon: Droplets },
  { id: 'reminders', label: 'Reminders', icon: Bell },
  { id: 'profile', label: 'Profile', icon: UserIcon },
];

function MealMateApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [initializingUser, setInitializingUser] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [categories, setCategories] = useState<MealCategory[]>([]);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [waterLogs, setWaterLogs] = useState<Record<string, WaterLog>>({});
  const [dataLoading, setDataLoading] = useState(true);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [mealModalOpen, setMealModalOpen] = useState(false);
  const [editingMeal, setEditingMeal] = useState<Meal | null>(null);
  const [modalInitialDate, setModalInitialDate] = useState<string | undefined>(undefined);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);

  const [permissionState, setPermissionState] = useState<BrowserNotificationPermission>(() =>
    getNotificationPermission()
  );
  const [dueAlerts, setDueAlerts] = useState<DueReminderAlert[]>([]);
  const triggeredKeysRef = useRef<Set<string>>(new Set());

  if (fatalError) {
    throw fatalError;
  }

  // Register Service Worker for background/tab-hidden notifications
  useEffect(() => {
    void registerNotificationServiceWorker();
    setPermissionState(getNotificationPermission());
  }, []);

  // Auth listener & user workspace initialization
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (nextUser) {
        setInitializingUser(true);
        try {
          await ensureUserInitialized(nextUser);
        } catch (err) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        } finally {
          setInitializingUser(false);
          setAuthReady(true);
        }
      } else {
        setProfile(null);
        setCategories([]);
        setMeals([]);
        setWaterLogs({});
        setDueAlerts([]);
        setDataLoading(false);
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  // Private Firestore real-time subscriptions gated on authReady & user
  useEffect(() => {
    if (!authReady || !user || initializingUser) return;
    setDataLoading(true);

    let profileLoaded = false;
    let categoriesLoaded = false;
    let mealsLoaded = false;
    const markLoaded = () => {
      if (profileLoaded && categoriesLoaded && mealsLoaded) {
        setDataLoading(false);
      }
    };

    const unsubProfile = subscribeUserProfile(
      user.uid,
      (nextProfile) => {
        setProfile(nextProfile);
        profileLoaded = true;
        markLoaded();
      },
      (err) => setFatalError(err)
    );

    const unsubCategories = subscribeCategories(
      user.uid,
      (nextCats) => {
        setCategories(nextCats);
        categoriesLoaded = true;
        markLoaded();
      },
      (err) => setFatalError(err)
    );

    const unsubMeals = subscribeMeals(
      user.uid,
      (nextMeals) => {
        setMeals(nextMeals);
        mealsLoaded = true;
        markLoaded();
      },
      (err) => setFatalError(err)
    );

    const unsubWater = subscribeWaterLogs(
      user.uid,
      (nextLogs) => {
        setWaterLogs(nextLogs);
      },
      (err) => setFatalError(err)
    );

    return () => {
      unsubProfile();
      unsubCategories();
      unsubMeals();
      unsubWater();
    };
  }, [authReady, user, initializingUser]);

  // Listen for Service Worker notification action clicks
  useEffect(() => {
    if (!user || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const handler = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.type !== 'MEALMATE_NOTIFICATION_ACTION') return;
      if (data.action === 'complete' && data.mealId) {
        void updateMealStatus(user.uid, String(data.mealId), 'completed').catch(() => {});
        setDueAlerts((prev) => prev.filter((a) => a.meal.id !== data.mealId));
      }
    };
    navigator.serviceWorker.addEventListener('message', handler);
    return () => navigator.serviceWorker.removeEventListener('message', handler);
  }, [user]);

  // Meal reminder scheduler (foreground interval + visibility catch-up)
  const checkDueReminders = useCallback(() => {
    if (!user || !profile || !profile.remindersEnabled) return;

    const now = new Date();
    const todayKey = getTodayDateKey();
    const twoHoursMs = 2 * 60 * 60 * 1000;

    for (const meal of meals) {
      if (meal.status !== 'planned' || !meal.reminderEnabled) continue;
      if (meal.date !== todayKey) continue;

      const [h, m] = meal.reminderTime.split(':').map(Number);
      if (Number.isNaN(h) || Number.isNaN(m)) continue;

      const [y, mo, d] = meal.date.split('-').map(Number);
      const dueDate = new Date(y, (mo || 1) - 1, d || 1, h, m, 0, 0);
      const elapsed = now.getTime() - dueDate.getTime();
      if (elapsed < 0 || elapsed > twoHoursMs) continue;

      const triggerKey = `${meal.date}_${meal.reminderTime}`;
      if (meal.reminderTriggeredDate === triggerKey || triggeredKeysRef.current.has(`${meal.id}_${triggerKey}`)) {
        continue;
      }

      triggeredKeysRef.current.add(`${meal.id}_${triggerKey}`);
      void markMealReminderTriggered(user.uid, meal.id, triggerKey).catch(() => {});

      setDueAlerts((prev) => {
        if (prev.some((item) => item.meal.id === meal.id)) return prev;
        return [...prev, { meal, triggeredAt: now.toISOString() }];
      });

      if (profile.soundEnabled) {
        playGentleChime();
      }
      if (profile.browserNotificationsEnabled) {
        void showMealBrowserNotification({
          title: `MealMate: ${meal.name}`,
          body: `${meal.categoryName} scheduled for ${meal.time}`,
          mealId: meal.id,
        });
      }
    }
  }, [user, profile, meals]);

  useEffect(() => {
    if (!user || !profile) return;
    checkDueReminders();
    const intervalId = window.setInterval(checkDueReminders, 15000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkDueReminders();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [user, profile, checkDueReminders]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Sign-in popup was closed before completing. Please try again.');
      } else {
        setAuthError(msg);
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const openAddMealModal = (dateKey?: string) => {
    setEditingMeal(null);
    setModalInitialDate(dateKey || getTodayDateKey());
    setMealModalOpen(true);
  };

  const openEditMealModal = (meal: Meal) => {
    setEditingMeal(meal);
    setModalInitialDate(meal.date);
    setMealModalOpen(true);
  };

  const handleCreateMeal = async (input: CreateMealInput) => {
    if (!user) return;
    setActionError(null);
    await createMeal(user.uid, input);
  };

  const handleUpdateMeal = async (mealId: string, input: UpdateMealInput) => {
    if (!user) return;
    setActionError(null);
    await updateMealDetails(user.uid, mealId, input);
  };

  const handleDeleteMeal = async (mealId: string) => {
    if (!user) return;
    setActionError(null);
    try {
      await deleteMeal(user.uid, mealId);
      setDueAlerts((prev) => prev.filter((a) => a.meal.id !== mealId));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to delete meal.');
    }
  };

  const handleStatusChange = async (mealId: string, status: MealStatus) => {
    if (!user) return;
    setActionError(null);
    try {
      await updateMealStatus(user.uid, mealId, status);
      if (status !== 'planned') {
        setDueAlerts((prev) => prev.filter((a) => a.meal.id !== mealId));
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update meal status.');
    }
  };

  const handleSnoozeReminder = async (mealId: string) => {
    if (!user) return;
    const next = addMinutesToNow(10);
    try {
      await snoozeMealReminder(user.uid, mealId, next.time24);
      setDueAlerts((prev) => prev.filter((a) => a.meal.id !== mealId));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to snooze reminder.');
    }
  };

  const handleCreateCategory = async (name: string, color: string, sortOrder: number) => {
    if (!user) return '';
    return createCategory(user.uid, name, color, sortOrder);
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (!user) return;
    await deleteCategory(user.uid, categoryId);
  };

  const todayKey = getTodayDateKey();
  const todayWaterLog = waterLogs[todayKey];
  const waterGoalMl = profile?.dailyWaterGoalMl || 2000;

  const handleLogWater = async (addMl: number) => {
    if (!user) return;
    setActionError(null);
    await logWaterIntake(user.uid, todayKey, addMl, waterGoalMl, todayWaterLog);
  };

  const handleUndoWater = async () => {
    if (!user || !todayWaterLog) return;
    setActionError(null);
    await undoWaterIntake(user.uid, todayKey, waterGoalMl, todayWaterLog);
  };

  const handleResetWater = async () => {
    if (!user || !todayWaterLog) return;
    setActionError(null);
    await resetWaterIntake(user.uid, todayKey, waterGoalMl, todayWaterLog);
  };

  const handleUpdateProfile = async (updates: Partial<UpdateProfileInput>) => {
    if (!user) return;
    setActionError(null);
    await updateUserProfile(user.uid, updates);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#E3ECE5] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-display text-2xl font-semibold text-[#0F1F17]">MealMate</p>
          <p className="text-sm text-[#46594E]">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <WelcomeAuth onSignIn={handleSignIn} authError={authError} />;
  }

  const activeNavItem = NAV_ITEMS.find((n) => n.id === activeView) || NAV_ITEMS[0];

  const selectView = (view: NavView) => {
    setActiveView(view);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#E3ECE5] text-[#0F1F17] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#123524] text-white sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-[#1E4B35]">
          <span className="font-display text-2xl font-semibold tracking-tight text-white whitespace-nowrap">
            MealMate
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectView(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#1F563B] text-white border border-[#2F7552]'
                    : 'text-[#CBE0D3] hover:bg-[#194630] hover:text-white border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#1E4B35] space-y-3">
          <div className="px-2">
            <p className="text-sm font-semibold text-white truncate">
              {profile?.displayName || user.displayName || 'MealMate Member'}
            </p>
            <p className="text-xs text-[#9BC0AA] truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#CBE0D3] hover:text-white hover:bg-[#194630] rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F1F17]/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#123524] text-white h-full flex flex-col z-10">
            <div className="px-5 py-4 border-b border-[#1E4B35] flex items-center justify-between">
              <span className="font-display text-xl font-semibold text-white">MealMate</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 text-[#CBE0D3] hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1" aria-label="Mobile navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectView(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#1F563B] text-white border border-[#2F7552]'
                        : 'text-[#CBE0D3] hover:bg-[#194630] hover:text-white border border-transparent'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#1E4B35]">
              <p className="text-sm font-semibold text-white truncate mb-2">
                {profile?.displayName || user.displayName}
              </p>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#CBE0D3] hover:text-white bg-[#194630] rounded-lg border border-[#2A5E44] cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#EDF3EE]/95 backdrop-blur-sm border-b border-[#C4D3C8] px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#0F1F17] hover:bg-[#DFE9E1] rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#46594E] truncate">
                MealMate / <span className="text-[#0F1F17] font-semibold">{activeNavItem.label}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openAddMealModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#15693F] hover:bg-[#105231] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Meal</span>
          </button>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {actionError && (
            <div
              role="alert"
              className="mb-6 p-4 bg-[#FDF2F2] border border-[#FECACA] text-sm text-[#991B1B] rounded-xl flex items-center justify-between gap-3"
            >
              <span>{actionError}</span>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="text-xs font-medium underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeView === 'dashboard' && (
            <DashboardView
              profile={profile}
              meals={meals}
              categories={categories}
              waterLog={todayWaterLog}
              loading={dataLoading}
              onAddMeal={openAddMealModal}
              onEditMeal={openEditMealModal}
              onDeleteMeal={handleDeleteMeal}
              onStatusChange={handleStatusChange}
              onLogWater={handleLogWater}
              onUndoWater={handleUndoWater}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'planner' && (
            <WeeklyPlannerView
              meals={meals}
              categories={categories}
              onAddMeal={openAddMealModal}
              onEditMeal={openEditMealModal}
              onStatusChange={handleStatusChange}
            />
          )}

          {activeView === 'diary' && (
            <FoodDiaryView
              meals={meals}
              categories={categories}
              onAddMeal={openAddMealModal}
              onEditMeal={openEditMealModal}
              onDeleteMeal={handleDeleteMeal}
              onStatusChange={handleStatusChange}
            />
          )}

          {activeView === 'water' && (
            <WaterTrackerView
              profile={profile}
              waterLogs={waterLogs}
              onLogWater={handleLogWater}
              onUndoWater={handleUndoWater}
              onResetWater={handleResetWater}
            />
          )}

          {activeView === 'reminders' && (
            <RemindersView
              profile={profile}
              meals={meals}
              permissionState={permissionState}
              onPermissionChange={setPermissionState}
              onUpdateProfile={handleUpdateProfile}
              onUpdateMeal={handleUpdateMeal}
            />
          )}

          {activeView === 'profile' && (
            <ProfileView
              profile={profile}
              categories={categories}
              onUpdateProfile={handleUpdateProfile}
              onOpenCategoryManager={() => setCategoryModalOpen(true)}
            />
          )}
        </main>
      </div>

      <MealFormModal
        isOpen={mealModalOpen}
        onClose={() => setMealModalOpen(false)}
        categories={categories}
        profile={profile}
        initialMeal={editingMeal}
        initialDate={modalInitialDate}
        onCreateMeal={handleCreateMeal}
        onUpdateMeal={handleUpdateMeal}
        onOpenCategoryManager={() => setCategoryModalOpen(true)}
      />

      <CategoryManagerModal
        isOpen={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        categories={categories}
        onCreateCategory={handleCreateCategory}
        onDeleteCategory={handleDeleteCategory}
      />

      <ReminderBanner
        alerts={dueAlerts}
        onMarkEaten={(mealId) => handleStatusChange(mealId, 'completed')}
        onSnooze={handleSnoozeReminder}
        onDismiss={(mealId) =>
          setDueAlerts((prev) => prev.filter((a) => a.meal.id !== mealId))
        }
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MealMateApp />
    </ErrorBoundary>
  );
}
