import React, { useEffect, useState } from 'react';
import { X, Plus } from 'lucide-react';
import {
  Meal,
  MealCategory,
  MealStatus,
  UserProfile,
  VALIDATION_LIMITS,
} from '../types/mealmate';
import { getTodayDateKey, subtractMinutesFromTime } from '../lib/dateUtils';
import { CreateMealInput, UpdateMealInput } from '../services/mealmateService';

interface MealFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: MealCategory[];
  profile: UserProfile | null;
  initialMeal?: Meal | null;
  initialDate?: string;
  onCreateMeal: (input: CreateMealInput) => Promise<void>;
  onUpdateMeal: (mealId: string, input: UpdateMealInput) => Promise<void>;
  onOpenCategoryManager: () => void;
}

export const MealFormModal: React.FC<MealFormModalProps> = ({
  isOpen,
  onClose,
  categories,
  profile,
  initialMeal,
  initialDate,
  onCreateMeal,
  onUpdateMeal,
  onOpenCategoryManager,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(getTodayDateKey());
  const [time, setTime] = useState('12:30');
  const [status, setStatus] = useState<MealStatus>('planned');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState('12:15');
  const [diaryNote, setDiaryNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (initialMeal) {
      setName(initialMeal.name);
      setDescription(initialMeal.description || '');
      setCategoryId(initialMeal.categoryId);
      setDate(initialMeal.date);
      setTime(initialMeal.time);
      setStatus(initialMeal.status);
      setReminderEnabled(initialMeal.reminderEnabled);
      setReminderTime(initialMeal.reminderTime);
      setDiaryNote(initialMeal.diaryNote || '');
    } else {
      const defaultCat = categories[0];
      const defaultCatId = defaultCat?.id || 'breakfast';
      const defaultTime =
        defaultCatId === 'breakfast'
          ? profile?.breakfastDefaultTime || '08:00'
          : defaultCatId === 'lunch'
            ? profile?.lunchDefaultTime || '12:30'
            : defaultCatId === 'dinner'
              ? profile?.dinnerDefaultTime || '19:00'
              : profile?.snackDefaultTime || '15:30';
      const lead = profile?.defaultReminderLeadMinutes ?? 15;
      setName('');
      setDescription('');
      setCategoryId(defaultCatId);
      setDate(initialDate || getTodayDateKey());
      setTime(defaultTime);
      setStatus('planned');
      setReminderEnabled(profile?.remindersEnabled ?? true);
      setReminderTime(subtractMinutesFromTime(defaultTime, lead));
      setDiaryNote('');
    }
  }, [isOpen, initialMeal, initialDate, categories, profile]);

  if (!isOpen) return null;

  const handleCategoryChange = (nextCatId: string) => {
    setCategoryId(nextCatId);
    if (!initialMeal) {
      const suggestedTime =
        nextCatId === 'breakfast'
          ? profile?.breakfastDefaultTime || '08:00'
          : nextCatId === 'lunch'
            ? profile?.lunchDefaultTime || '12:30'
            : nextCatId === 'dinner'
              ? profile?.dinnerDefaultTime || '19:00'
              : nextCatId === 'snack'
                ? profile?.snackDefaultTime || '15:30'
                : time;
      setTime(suggestedTime);
      setReminderTime(
        subtractMinutesFromTime(suggestedTime, profile?.defaultReminderLeadMinutes ?? 15)
      );
    }
  };

  const handleTimeChange = (nextTime: string) => {
    setTime(nextTime);
    if (!initialMeal && VALIDATION_LIMITS.TIME_REGEX.test(nextTime)) {
      setReminderTime(
        subtractMinutesFromTime(nextTime, profile?.defaultReminderLeadMinutes ?? 15)
      );
    }
  };

  const applyPresetOffset = (minutesBefore: number) => {
    if (VALIDATION_LIMITS.TIME_REGEX.test(time)) {
      setReminderTime(subtractMinutesFromTime(time, minutesBefore));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg('Please enter a meal name.');
      return;
    }
    if (trimmedName.length > VALIDATION_LIMITS.MEAL_NAME_MAX) {
      setErrorMsg(`Meal name must be ${VALIDATION_LIMITS.MEAL_NAME_MAX} characters or less.`);
      return;
    }
    if (!VALIDATION_LIMITS.DATE_REGEX.test(date)) {
      setErrorMsg('Please select a valid date.');
      return;
    }
    if (!VALIDATION_LIMITS.TIME_REGEX.test(time)) {
      setErrorMsg('Please select a valid meal time.');
      return;
    }
    if (!VALIDATION_LIMITS.TIME_REGEX.test(reminderTime)) {
      setErrorMsg('Please select a valid reminder time.');
      return;
    }

    const selectedCat = categories.find((c) => c.id === categoryId) || categories[0];
    if (!selectedCat) {
      setErrorMsg('Please select or create a meal category first.');
      return;
    }

    setSaving(true);
    try {
      if (initialMeal) {
        const timeOrDateChanged =
          initialMeal.date !== date ||
          initialMeal.time !== time ||
          initialMeal.reminderTime !== reminderTime;
        await onUpdateMeal(initialMeal.id, {
          name: trimmedName,
          description: description.trim(),
          categoryId: selectedCat.id,
          categoryName: selectedCat.name,
          date,
          time,
          status,
          reminderEnabled,
          reminderTime,
          diaryNote: diaryNote.trim(),
          resetReminderTrigger: timeOrDateChanged,
        });
      } else {
        await onCreateMeal({
          name: trimmedName,
          description: description.trim(),
          categoryId: selectedCat.id,
          categoryName: selectedCat.name,
          date,
          time,
          status,
          reminderEnabled,
          reminderTime,
          diaryNote: diaryNote.trim(),
        });
      }
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save meal. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F1F17]/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="meal-modal-title"
    >
      <div className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl w-full max-w-lg p-6 my-auto shadow-lg">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#C4D3C8]">
          <h2 id="meal-modal-title" className="font-display text-xl font-semibold text-[#0F1F17]">
            {initialMeal ? 'Edit Meal' : 'Plan a Meal'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-[#46594E] hover:text-[#0F1F17] hover:bg-[#EBF2EC] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg"
            >
              {errorMsg}
            </div>
          )}

          <div>
            <label htmlFor="meal-name" className="block text-sm font-medium text-[#0F1F17] mb-1.5">
              Meal name
            </label>
            <input
              id="meal-name"
              type="text"
              required
              maxLength={VALIDATION_LIMITS.MEAL_NAME_MAX}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Avocado toast with poached eggs"
              className="w-full px-3.5 py-2.5 text-sm bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17] focus:outline-none focus:border-[#15693F]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="meal-category" className="block text-sm font-medium text-[#0F1F17]">
                Category
              </label>
              <button
                type="button"
                onClick={onOpenCategoryManager}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#15693F] hover:text-[#105231] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Manage categories</span>
              </button>
            </div>
            <select
              id="meal-category"
              value={categoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17] focus:outline-none focus:border-[#15693F]"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
              {initialMeal && !categories.some((c) => c.id === initialMeal.categoryId) && (
                <option value={initialMeal.categoryId}>{initialMeal.categoryName}</option>
              )}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="meal-date" className="block text-sm font-medium text-[#0F1F17] mb-1.5">
                Date
              </label>
              <input
                id="meal-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17] focus:outline-none focus:border-[#15693F]"
              />
            </div>
            <div>
              <label htmlFor="meal-time" className="block text-sm font-medium text-[#0F1F17] mb-1.5">
                Meal time
              </label>
              <input
                id="meal-time"
                type="time"
                required
                value={time}
                onChange={(e) => handleTimeChange(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17] focus:outline-none focus:border-[#15693F]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="meal-desc" className="block text-sm font-medium text-[#0F1F17] mb-1.5">
              Description & ingredients (optional)
            </label>
            <textarea
              id="meal-desc"
              rows={2}
              maxLength={VALIDATION_LIMITS.MEAL_DESC_MAX}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Notes, ingredients, or prep steps..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17] focus:outline-none focus:border-[#15693F] resize-none"
            />
          </div>

          <div className="p-4 bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[#0F1F17]">Meal reminder</p>
                <p className="text-xs text-[#46594E]">
                  Notify when this meal is coming up
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={reminderEnabled}
                onClick={() => setReminderEnabled((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  reminderEnabled ? 'bg-[#15693F]' : 'bg-[#B9C9BE]'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform ${
                    reminderEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {reminderEnabled && (
              <div className="pt-2 border-t border-[#C4D3C8] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="reminder-time" className="text-xs font-medium text-[#0F1F17]">
                    Reminder time
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyPresetOffset(0)}
                      className="px-2 py-1 text-xs font-medium text-[#0F1F17] bg-[#F7F9F5] hover:bg-[#DCE7DE] border border-[#C4D3C8] rounded-md cursor-pointer whitespace-nowrap shrink-0"
                    >
                      At time
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPresetOffset(15)}
                      className="px-2 py-1 text-xs font-medium text-[#0F1F17] bg-[#F7F9F5] hover:bg-[#DCE7DE] border border-[#C4D3C8] rounded-md cursor-pointer whitespace-nowrap shrink-0"
                    >
                      15m before
                    </button>
                    <button
                      type="button"
                      onClick={() => applyPresetOffset(30)}
                      className="px-2 py-1 text-xs font-medium text-[#0F1F17] bg-[#F7F9F5] hover:bg-[#DCE7DE] border border-[#C4D3C8] rounded-md cursor-pointer whitespace-nowrap shrink-0"
                    >
                      30m before
                    </button>
                  </div>
                </div>
                <input
                  id="reminder-time"
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num bg-[#F7F9F5] border border-[#C4D3C8] rounded-lg text-[#0F1F17] focus:outline-none focus:border-[#15693F]"
                />
              </div>
            )}
          </div>

          {initialMeal && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="meal-status" className="block text-sm font-medium text-[#0F1F17] mb-1.5">
                  Status
                </label>
                <select
                  id="meal-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as MealStatus)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17] focus:outline-none focus:border-[#15693F]"
                >
                  <option value="planned">Planned</option>
                  <option value="completed">Completed (Eaten)</option>
                  <option value="skipped">Skipped</option>
                </select>
              </div>
              <div>
                <label htmlFor="diary-note" className="block text-sm font-medium text-[#0F1F17] mb-1.5">
                  Diary note (optional)
                </label>
                <input
                  id="diary-note"
                  type="text"
                  maxLength={VALIDATION_LIMITS.DIARY_NOTE_MAX}
                  value={diaryNote}
                  onChange={(e) => setDiaryNote(e.target.value)}
                  placeholder="How did it go?"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17] focus:outline-none focus:border-[#15693F]"
                />
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-[#C4D3C8] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#46594E] hover:text-[#0F1F17] hover:bg-[#EBF2EC] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-semibold text-white bg-[#15693F] hover:bg-[#105231] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {saving ? 'Saving...' : initialMeal ? 'Save Changes' : 'Add Meal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
