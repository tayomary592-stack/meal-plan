import React, { useMemo, useState } from 'react';
import { Bell, BellOff, Volume2 } from 'lucide-react';
import { Meal, UserProfile } from '../../types/mealmate';
import { compareMealsChronological, formatShortDate, formatTime12h } from '../../lib/dateUtils';
import {
  BrowserNotificationPermission,
  playGentleChime,
  requestNotificationPermission,
  showMealBrowserNotification,
} from '../../lib/notifications';
import { UpdateMealInput, UpdateProfileInput } from '../../services/mealmateService';

interface RemindersViewProps {
  profile: UserProfile | null;
  meals: Meal[];
  permissionState: BrowserNotificationPermission;
  onPermissionChange: (next: BrowserNotificationPermission) => void;
  onUpdateProfile: (updates: Partial<UpdateProfileInput>) => Promise<void>;
  onUpdateMeal: (mealId: string, input: UpdateMealInput) => Promise<void>;
}

export const RemindersView: React.FC<RemindersViewProps> = ({
  profile,
  meals,
  permissionState,
  onPermissionChange,
  onUpdateProfile,
  onUpdateMeal,
}) => {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busyMealId, setBusyMealId] = useState<string | null>(null);

  const upcomingMeals = useMemo(
    () => meals.filter((m) => m.status === 'planned').sort(compareMealsChronological),
    [meals]
  );

  const handleEnableBrowserAlerts = async () => {
    setStatusMessage(null);
    const perm = await requestNotificationPermission();
    onPermissionChange(perm);
    if (perm === 'granted') {
      await onUpdateProfile({ browserNotificationsEnabled: true });
      setStatusMessage('Browser alerts enabled. Background tab reminders are ready.');
    } else if (perm === 'denied') {
      setStatusMessage(
        'Browser notifications are blocked in your browser settings. In-app reminder banners remain active.'
      );
    } else if (perm === 'unsupported') {
      setStatusMessage('This browser does not support system notifications. In-app banners remain active.');
    }
  };

  const handleSendTest = async () => {
    setStatusMessage(null);
    if (profile?.soundEnabled) {
      playGentleChime();
    }
    const sent = await showMealBrowserNotification({
      title: 'MealMate Test Reminder',
      body: 'Your meal reminders and chime are working properly.',
    });
    setStatusMessage(
      sent
        ? 'Test notification sent.'
        : 'Played in-app check. Enable browser notification permission above to test system alerts.'
    );
  };

  const handleToggleMealReminder = async (meal: Meal) => {
    setBusyMealId(meal.id);
    try {
      await onUpdateMeal(meal.id, {
        name: meal.name,
        description: meal.description || '',
        categoryId: meal.categoryId,
        categoryName: meal.categoryName,
        date: meal.date,
        time: meal.time,
        status: meal.status,
        reminderEnabled: !meal.reminderEnabled,
        reminderTime: meal.reminderTime,
        diaryNote: meal.diaryNote || '',
      });
    } finally {
      setBusyMealId(null);
    }
  };

  const handleMealReminderTimeChange = async (meal: Meal, newTime: string) => {
    if (!newTime) return;
    setBusyMealId(meal.id);
    try {
      await onUpdateMeal(meal.id, {
        name: meal.name,
        description: meal.description || '',
        categoryId: meal.categoryId,
        categoryName: meal.categoryName,
        date: meal.date,
        time: meal.time,
        status: meal.status,
        reminderEnabled: true,
        reminderTime: newTime,
        diaryNote: meal.diaryNote || '',
        resetReminderTrigger: true,
      });
    } finally {
      setBusyMealId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F1F17]">
          Meal Reminders
        </h2>
        <p className="text-sm text-[#46594E] mt-1">
          Configure global notification delivery and customize reminder times for each planned meal.
        </p>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="p-4 bg-[#F7F9F5] border border-[#15693F]/40 rounded-xl text-sm text-[#0F1F17]"
        >
          {statusMessage}
        </div>
      )}

      {/* Global Notification Controls */}
      <section className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-6 space-y-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#C4D3C8]">
          <div>
            <h3 className="text-base font-semibold text-[#0F1F17]">
              Browser & Background Notifications
            </h3>
            <p className="text-sm text-[#46594E] mt-1">
              Permission status:{' '}
              <span className="font-medium text-[#0F1F17]">
                {permissionState === 'granted'
                  ? 'Granted (active even when tab is backgrounded)'
                  : permissionState === 'denied'
                    ? 'Blocked in browser settings'
                    : permissionState === 'unsupported'
                      ? 'Not supported in this browser'
                      : 'Not yet requested'}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {permissionState !== 'granted' && permissionState !== 'unsupported' && (
              <button
                type="button"
                onClick={() => void handleEnableBrowserAlerts()}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#15693F] hover:bg-[#105231] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Enable Browser Alerts
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSendTest()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#0F1F17] bg-[#EBF2EC] hover:bg-[#DCE7DE] border border-[#C4D3C8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" aria-hidden="true" />
              <span>Test Reminder</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#0F1F17]">All Meal Reminders</p>
              <p className="text-xs text-[#46594E]">Master reminder switch</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={profile?.remindersEnabled ?? true}
              onClick={() =>
                void onUpdateProfile({ remindersEnabled: !(profile?.remindersEnabled ?? true) })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                (profile?.remindersEnabled ?? true) ? 'bg-[#15693F]' : 'bg-[#B9C9BE]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform ${
                  (profile?.remindersEnabled ?? true) ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="p-4 bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#0F1F17]">Browser Alerts</p>
              <p className="text-xs text-[#46594E]">Show OS/browser popups</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={profile?.browserNotificationsEnabled ?? false}
              onClick={() =>
                void onUpdateProfile({
                  browserNotificationsEnabled: !(profile?.browserNotificationsEnabled ?? false),
                })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                profile?.browserNotificationsEnabled ? 'bg-[#15693F]' : 'bg-[#B9C9BE]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform ${
                  profile?.browserNotificationsEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="p-4 bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#0F1F17]">Gentle Audio Chime</p>
              <p className="text-xs text-[#46594E]">Play chime when due</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={profile?.soundEnabled ?? true}
              onClick={() =>
                void onUpdateProfile({ soundEnabled: !(profile?.soundEnabled ?? true) })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                (profile?.soundEnabled ?? true) ? 'bg-[#15693F]' : 'bg-[#B9C9BE]'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform ${
                  (profile?.soundEnabled ?? true) ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Per-Meal Reminder Schedule */}
      <section className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-[#0F1F17]">
            Upcoming Meal Schedules ({upcomingMeals.length})
          </h3>
        </div>

        {upcomingMeals.length === 0 ? (
          <p className="text-sm text-[#46594E] py-6 text-center">
            No upcoming planned meals right now. Schedule a meal to customize its reminder time.
          </p>
        ) : (
          <div className="divide-y divide-[#C4D3C8]">
            {upcomingMeals.map((meal) => (
              <div
                key={meal.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F1F17] truncate">{meal.name}</p>
                  <p className="text-xs text-[#46594E] mt-0.5">
                    {meal.categoryName} · {formatShortDate(meal.date)} ·{' '}
                    <span className="font-mono-num">Meal at {formatTime12h(meal.time)}</span>
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <label className="sr-only" htmlFor={`rem-time-${meal.id}`}>
                    Reminder time for {meal.name}
                  </label>
                  <input
                    id={`rem-time-${meal.id}`}
                    type="time"
                    value={meal.reminderTime}
                    disabled={busyMealId === meal.id}
                    onChange={(e) => void handleMealReminderTimeChange(meal, e.target.value)}
                    className="px-2.5 py-1.5 text-xs font-mono-num bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17] focus:outline-none focus:border-[#15693F]"
                  />
                  <button
                    type="button"
                    disabled={busyMealId === meal.id}
                    onClick={() => void handleToggleMealReminder(meal)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      meal.reminderEnabled
                        ? 'bg-[#E1EFE6] border-[#15693F]/35 text-[#15693F]'
                        : 'bg-[#EBF2EC] border-[#C4D3C8] text-[#46594E]'
                    }`}
                  >
                    {meal.reminderEnabled ? (
                      <>
                        <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>On</span>
                      </>
                    ) : (
                      <>
                        <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Off</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
