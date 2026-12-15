import React, { useEffect, useState } from 'react';
import { MealCategory, UserProfile, VALIDATION_LIMITS } from '../../types/mealmate';
import { UpdateProfileInput } from '../../services/mealmateService';

interface ProfileViewProps {
  profile: UserProfile | null;
  categories: MealCategory[];
  onUpdateProfile: (updates: Partial<UpdateProfileInput>) => Promise<void>;
  onOpenCategoryManager: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  categories,
  onUpdateProfile,
  onOpenCategoryManager,
}) => {
  const [displayName, setDisplayName] = useState('');
  const [dietaryPreferences, setDietaryPreferences] = useState('');
  const [dailyWaterGoalMl, setDailyWaterGoalMl] = useState(2000);
  const [waterGlassSizeMl, setWaterGlassSizeMl] = useState(250);
  const [defaultReminderLeadMinutes, setDefaultReminderLeadMinutes] = useState(15);
  const [breakfastDefaultTime, setBreakfastDefaultTime] = useState('08:00');
  const [lunchDefaultTime, setLunchDefaultTime] = useState('12:30');
  const [dinnerDefaultTime, setDinnerDefaultTime] = useState('19:00');
  const [snackDefaultTime, setSnackDefaultTime] = useState('15:30');
  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [browserNotificationsEnabled, setBrowserNotificationsEnabled] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName || '');
    setDietaryPreferences(profile.dietaryPreferences || '');
    setDailyWaterGoalMl(profile.dailyWaterGoalMl || 2000);
    setWaterGlassSizeMl(profile.waterGlassSizeMl || 250);
    setDefaultReminderLeadMinutes(profile.defaultReminderLeadMinutes ?? 15);
    setBreakfastDefaultTime(profile.breakfastDefaultTime || '08:00');
    setLunchDefaultTime(profile.lunchDefaultTime || '12:30');
    setDinnerDefaultTime(profile.dinnerDefaultTime || '19:00');
    setSnackDefaultTime(profile.snackDefaultTime || '15:30');
    setRemindersEnabled(profile.remindersEnabled ?? true);
    setBrowserNotificationsEnabled(profile.browserNotificationsEnabled ?? false);
    setSoundEnabled(profile.soundEnabled ?? true);
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice(null);
    setErrorMsg(null);

    if (!displayName.trim()) {
      setErrorMsg('Display name is required.');
      return;
    }
    if (
      dailyWaterGoalMl < VALIDATION_LIMITS.WATER_GOAL_MIN ||
      dailyWaterGoalMl > VALIDATION_LIMITS.WATER_GOAL_MAX
    ) {
      setErrorMsg(
        `Daily water goal must be between ${VALIDATION_LIMITS.WATER_GOAL_MIN} and ${VALIDATION_LIMITS.WATER_GOAL_MAX} ml.`
      );
      return;
    }

    setSaving(true);
    try {
      await onUpdateProfile({
        displayName: displayName.trim(),
        dietaryPreferences: dietaryPreferences.trim(),
        dailyWaterGoalMl: Number(dailyWaterGoalMl),
        waterGlassSizeMl: Number(waterGlassSizeMl),
        defaultReminderLeadMinutes: Number(defaultReminderLeadMinutes),
        breakfastDefaultTime,
        lunchDefaultTime,
        dinnerDefaultTime,
        snackDefaultTime,
        remindersEnabled,
        browserNotificationsEnabled,
        soundEnabled,
      });
      setSavedNotice('Profile and preferences saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F1F17]">
          User Profile & Preferences
        </h2>
        <p className="text-sm text-[#46594E] mt-1">
          Update your personal details, meal schedule defaults, water targets, and reminder preferences.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {errorMsg && (
          <div role="alert" className="p-4 text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-xl">
            {errorMsg}
          </div>
        )}
        {savedNotice && (
          <div role="status" className="p-4 text-sm text-[#14532D] bg-[#E1EFE6] border border-[#9EC5AC] rounded-xl">
            {savedNotice}
          </div>
        )}

        {/* Personal Details */}
        <section className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-6 space-y-4 shadow-xs">
          <h3 className="text-base font-semibold text-[#0F1F17]">Account Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-name" className="block text-sm font-medium text-[#0F1F17] mb-1.5">
                Display name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                maxLength={VALIDATION_LIMITS.DISPLAY_NAME_MAX}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17] focus:outline-none focus:border-[#15693F]"
              />
            </div>
            <div>
              <label htmlFor="profile-email" className="block text-sm font-medium text-[#0F1F17] mb-1.5">
                Signed-in email
              </label>
              <input
                id="profile-email"
                type="email"
                disabled
                value={profile?.email || ''}
                className="w-full px-3.5 py-2.5 text-sm bg-[#DCE7DE] border border-[#C4D3C8] rounded-lg text-[#46594E]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="dietary-prefs" className="block text-sm font-medium text-[#0F1F17] mb-1.5">
              Dietary preferences & notes
            </label>
            <textarea
              id="dietary-prefs"
              rows={2}
              maxLength={VALIDATION_LIMITS.DIETARY_PREFS_MAX}
              value={dietaryPreferences}
              onChange={(e) => setDietaryPreferences(e.target.value)}
              placeholder="e.g., Vegetarian, dairy-free, high-protein lunches..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17] focus:outline-none focus:border-[#15693F] resize-none"
            />
          </div>
        </section>

        {/* Meal & Hydration Defaults */}
        <section className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-base font-semibold text-[#0F1F17]">Meal & Water Preferences</h3>
            <button
              type="button"
              onClick={onOpenCategoryManager}
              className="text-xs font-medium text-[#15693F] hover:text-[#105231] cursor-pointer whitespace-nowrap shrink-0"
            >
              Manage custom categories ({categories.length})
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label htmlFor="def-breakfast" className="block text-xs font-medium text-[#46594E] mb-1.5">
                Breakfast time
              </label>
              <input
                id="def-breakfast"
                type="time"
                value={breakfastDefaultTime}
                onChange={(e) => setBreakfastDefaultTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17]"
              />
            </div>
            <div>
              <label htmlFor="def-lunch" className="block text-xs font-medium text-[#46594E] mb-1.5">
                Lunch time
              </label>
              <input
                id="def-lunch"
                type="time"
                value={lunchDefaultTime}
                onChange={(e) => setLunchDefaultTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17]"
              />
            </div>
            <div>
              <label htmlFor="def-dinner" className="block text-xs font-medium text-[#46594E] mb-1.5">
                Dinner time
              </label>
              <input
                id="def-dinner"
                type="time"
                value={dinnerDefaultTime}
                onChange={(e) => setDinnerDefaultTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17]"
              />
            </div>
            <div>
              <label htmlFor="def-snack" className="block text-xs font-medium text-[#46594E] mb-1.5">
                Snack time
              </label>
              <input
                id="def-snack"
                type="time"
                value={snackDefaultTime}
                onChange={(e) => setSnackDefaultTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono-num bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div>
              <label htmlFor="water-goal" className="block text-sm font-medium text-[#0F1F17] mb-1.5">
                Daily water goal (ml)
              </label>
              <input
                id="water-goal"
                type="number"
                min={VALIDATION_LIMITS.WATER_GOAL_MIN}
                max={VALIDATION_LIMITS.WATER_GOAL_MAX}
                step={50}
                value={dailyWaterGoalMl}
                onChange={(e) => setDailyWaterGoalMl(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm font-mono-num bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17]"
              />
            </div>
            <div>
              <label htmlFor="glass-size" className="block text-sm font-medium text-[#0F1F17] mb-1.5">
                Glass size (ml)
              </label>
              <input
                id="glass-size"
                type="number"
                min={VALIDATION_LIMITS.WATER_GLASS_MIN}
                max={VALIDATION_LIMITS.WATER_GLASS_MAX}
                step={25}
                value={waterGlassSizeMl}
                onChange={(e) => setWaterGlassSizeMl(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm font-mono-num bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17]"
              />
            </div>
            <div>
              <label htmlFor="lead-mins" className="block text-sm font-medium text-[#0F1F17] mb-1.5">
                Default reminder lead (min)
              </label>
              <input
                id="lead-mins"
                type="number"
                min={0}
                max={VALIDATION_LIMITS.LEAD_MINUTES_MAX}
                value={defaultReminderLeadMinutes}
                onChange={(e) => setDefaultReminderLeadMinutes(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm font-mono-num bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17]"
              />
            </div>
          </div>
        </section>

        {/* Notification Preferences */}
        <section className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-6 space-y-3 shadow-xs">
          <h3 className="text-base font-semibold text-[#0F1F17]">Notification Preferences</h3>
          <label className="flex items-center justify-between py-2 cursor-pointer">
            <span className="text-sm text-[#0F1F17]">Enable meal reminders</span>
            <input
              type="checkbox"
              checked={remindersEnabled}
              onChange={(e) => setRemindersEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#15693F]"
            />
          </label>
          <label className="flex items-center justify-between py-2 border-t border-[#C4D3C8] cursor-pointer">
            <span className="text-sm text-[#0F1F17]">Send browser & background alerts</span>
            <input
              type="checkbox"
              checked={browserNotificationsEnabled}
              onChange={(e) => setBrowserNotificationsEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#15693F]"
            />
          </label>
          <label className="flex items-center justify-between py-2 border-t border-[#C4D3C8] cursor-pointer">
            <span className="text-sm text-[#0F1F17]">Play gentle audio chime on reminder</span>
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={(e) => setSoundEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#15693F]"
            />
          </label>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#15693F] hover:bg-[#105231] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>
    </div>
  );
};
