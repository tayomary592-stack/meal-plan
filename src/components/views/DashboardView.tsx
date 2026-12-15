import React, { useState } from 'react';
import { Droplets, Plus, Utensils, ArrowRight, RotateCcw } from 'lucide-react';
import {
  Meal,
  MealCategory,
  MealStatus,
  NavView,
  UserProfile,
  WaterLog,
} from '../../types/mealmate';
import {
  compareMealsChronological,
  formatFriendlyDate,
  getGreeting,
  getTodayDateKey,
} from '../../lib/dateUtils';
import { MealCard } from '../MealCard';

interface DashboardViewProps {
  profile: UserProfile | null;
  meals: Meal[];
  categories: MealCategory[];
  waterLog?: WaterLog;
  loading: boolean;
  onAddMeal: (dateKey?: string) => void;
  onEditMeal: (meal: Meal) => void;
  onDeleteMeal: (mealId: string) => Promise<void>;
  onStatusChange: (mealId: string, status: MealStatus) => Promise<void>;
  onLogWater: (addMl: number) => Promise<void>;
  onUndoWater: () => Promise<void>;
  onNavigate: (view: NavView) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  meals,
  categories,
  waterLog,
  loading,
  onAddMeal,
  onEditMeal,
  onDeleteMeal,
  onStatusChange,
  onLogWater,
  onUndoWater,
  onNavigate,
}) => {
  const [emptyImgFailed, setEmptyImgFailed] = useState(false);

  const todayKey = getTodayDateKey();
  const todayMeals = meals
    .filter((m) => m.date === todayKey)
    .sort(compareMealsChronological);

  const upcomingMeals = todayMeals.filter((m) => m.status === 'planned');
  const completedMeals = todayMeals.filter((m) => m.status === 'completed');
  const skippedMeals = todayMeals.filter((m) => m.status === 'skipped');

  const totalToday = todayMeals.length;
  const completedCount = completedMeals.length;
  const progressPercent = totalToday > 0 ? Math.round((completedCount / totalToday) * 100) : 0;

  const waterGoal = profile?.dailyWaterGoalMl || 2000;
  const waterGlass = profile?.waterGlassSizeMl || 250;
  const waterIntake = waterLog?.intakeMl || 0;
  const waterPercent = Math.min(100, Math.round((waterIntake / waterGoal) * 100));

  const categoryColorMap = new Map(categories.map((c) => [c.id, c.color]));
  const firstName = profile?.displayName?.split(' ')[0] || 'there';

  return (
    <div className="space-y-8">
      {/* Welcome & Date Hero Banner */}
      <section className="bg-gradient-to-br from-[#123524] to-[#1A4D34] text-white rounded-2xl p-6 sm:p-7 border border-[#1E4B35] shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#A8D5BA] mb-1">
            {formatFriendlyDate(todayKey)}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight [text-wrap:balance]">
            {getGreeting()}, {firstName}
          </h2>
          <p className="text-sm text-[#D4E7DC] mt-1.5">
            {upcomingMeals.length > 0
              ? `You have ${upcomingMeals.length} upcoming ${upcomingMeals.length === 1 ? 'meal' : 'meals'} scheduled for today.`
              : totalToday > 0
                ? 'All scheduled meals for today have been logged.'
                : 'Your plate is open today. Plan a meal to start tracking.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onAddMeal(todayKey)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#123524] bg-[#F7F9F5] hover:bg-[#E6EFE8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Plan Meal</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-[#1F563B] hover:bg-[#266747] border border-[#2F7552] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Weekly View</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Daily Progress & Quick Hydration Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-6 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between gap-4 mb-3">
              <h3 className="text-base font-semibold text-[#0F1F17]">Daily Meal Progress</h3>
              <span className="font-mono-num text-sm font-semibold text-[#15693F]">
                {progressPercent}%
              </span>
            </div>
            <div
              className="w-full h-3 bg-[#DCE7DE] rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Daily meal completion progress"
            >
              <div
                className="h-full bg-[#15693F] rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mt-6 pt-5 border-t border-[#C4D3C8]">
            <div>
              <p className="text-xs text-[#46594E]">Completed</p>
              <p className="font-mono-num text-2xl font-semibold text-[#15803D] mt-0.5">
                {completedCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#46594E]">Upcoming</p>
              <p className="font-mono-num text-2xl font-semibold text-[#0F1F17] mt-0.5">
                {upcomingMeals.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#46594E]">Skipped</p>
              <p className="font-mono-num text-2xl font-semibold text-[#B91C1C] mt-0.5">
                {skippedMeals.length}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-6 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-[#0E7490]" aria-hidden="true" />
                <h3 className="text-base font-semibold text-[#0F1F17]">Today&apos;s Water</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('water')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#15693F] hover:text-[#105231] cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Open tracker</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-baseline justify-between gap-2 mb-2">
              <p className="font-mono-num text-2xl font-semibold text-[#0F1F17]">
                {waterIntake} <span className="text-sm font-normal text-[#46594E]">/ {waterGoal} ml</span>
              </p>
              <span className="font-mono-num text-xs font-medium text-[#46594E]">
                {waterPercent}%
              </span>
            </div>

            <div className="w-full h-2.5 bg-[#DCE7DE] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0E7490] rounded-full transition-all duration-300"
                style={{ width: `${waterPercent}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-5 pt-4 border-t border-[#C4D3C8]">
            <button
              type="button"
              onClick={() => void onLogWater(waterGlass)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#15693F] hover:bg-[#105231] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-mono-num">{waterGlass} ml</span>
            </button>
            <button
              type="button"
              onClick={() => void onLogWater(500)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F1F17] bg-[#EBF2EC] hover:bg-[#DCE7DE] border border-[#C4D3C8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-mono-num">500 ml</span>
            </button>
            {(waterLog?.recentAmounts?.length || 0) > 0 && (
              <button
                type="button"
                onClick={() => void onUndoWater()}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#46594E] hover:text-[#0F1F17] hover:bg-[#EBF2EC] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ml-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Undo</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Upcoming Meals */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-display text-xl font-semibold text-[#0F1F17]">
            Upcoming Meals
          </h3>
          <button
            type="button"
            onClick={() => onAddMeal(todayKey)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15693F] hover:text-[#105231] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Schedule meal</span>
          </button>
        </div>

        {loading ? (
          <div className="space-y-3">
            <div className="h-24 bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl animate-pulse" />
            <div className="h-24 bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl animate-pulse" />
          </div>
        ) : upcomingMeals.length === 0 ? (
          <div className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6 shadow-xs">
            <div className="w-full sm:w-44 h-32 rounded-lg overflow-hidden border border-[#C4D3C8] bg-[#EBF2EC] shrink-0">
              {!emptyImgFailed ? (
                <img
                  src="/src/assets/images/mealmate_empty_plate_1797318534632.jpg"
                  alt="Ceramic plate with fresh sage sprig"
                  referrerPolicy="no-referrer"
                  onError={() => setEmptyImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Utensils className="w-8 h-8 text-[#15693F]" aria-hidden="true" />
                </div>
              )}
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h4 className="font-semibold text-base text-[#0F1F17]">
                {totalToday === 0 ? 'No meals scheduled for today' : 'No upcoming meals remaining'}
              </h4>
              <p className="text-sm text-[#46594E] mt-1 max-w-md">
                {totalToday === 0
                  ? 'Add your breakfast, lunch, dinner, or a custom snack to build your daily schedule and enable reminders.'
                  : 'You have finished all planned meals for today. Add another meal or review your week.'}
              </p>
              <div className="mt-4 flex flex-wrap justify-center sm:justify-start gap-3">
                <button
                  type="button"
                  onClick={() => onAddMeal(todayKey)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#15693F] hover:bg-[#105231] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Meal</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('planner')}
                  className="px-4 py-2 text-sm font-medium text-[#0F1F17] bg-[#EBF2EC] hover:bg-[#DCE7DE] border border-[#C4D3C8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Weekly Planner
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {upcomingMeals.map((meal) => (
              <MealCard
                key={meal.id}
                meal={meal}
                categoryColor={categoryColorMap.get(meal.categoryId)}
                onStatusChange={onStatusChange}
                onEdit={onEditMeal}
                onDelete={onDeleteMeal}
              />
            ))}
          </div>
        )}
      </section>

      {/* Completed & Skipped Meals Today */}
      {(completedMeals.length > 0 || skippedMeals.length > 0) && (
        <section className="space-y-4 pt-4 border-t border-[#C4D3C8]">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-display text-xl font-semibold text-[#0F1F17]">
              Completed Today
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('diary')}
              className="text-sm font-medium text-[#46594E] hover:text-[#0F1F17] cursor-pointer whitespace-nowrap shrink-0"
            >
              View Food Diary
            </button>
          </div>
          <div className="space-y-3">
            {[...completedMeals, ...skippedMeals].map((meal) => (
              <MealCard
                key={meal.id}
                meal={meal}
                categoryColor={categoryColorMap.get(meal.categoryId)}
                onStatusChange={onStatusChange}
                onEdit={onEditMeal}
                onDelete={onDeleteMeal}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
