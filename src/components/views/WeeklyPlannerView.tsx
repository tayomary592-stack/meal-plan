import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Check, SkipForward, RotateCcw } from 'lucide-react';
import { Meal, MealCategory, MealStatus } from '../../types/mealmate';
import {
  compareMealsChronological,
  formatTime12h,
  getMondayOfWeek,
  getWeekDays,
} from '../../lib/dateUtils';

interface WeeklyPlannerViewProps {
  meals: Meal[];
  categories: MealCategory[];
  onAddMeal: (dateKey: string) => void;
  onEditMeal: (meal: Meal) => void;
  onStatusChange: (mealId: string, status: MealStatus) => Promise<void>;
}

export const WeeklyPlannerView: React.FC<WeeklyPlannerViewProps> = ({
  meals,
  categories,
  onAddMeal,
  onEditMeal,
  onStatusChange,
}) => {
  const [weekMonday, setWeekMonday] = useState<Date>(() => getMondayOfWeek(new Date()));

  const weekDays = useMemo(() => getWeekDays(weekMonday), [weekMonday]);
  const categoryColorMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.color])),
    [categories]
  );

  const shiftWeek = (offsetDays: number) => {
    setWeekMonday((prev) => {
      const next = new Date(prev);
      next.setDate(prev.getDate() + offsetDays);
      return next;
    });
  };

  const resetToThisWeek = () => {
    setWeekMonday(getMondayOfWeek(new Date()));
  };

  const weekRangeLabel = `${weekDays[0].shortDate} – ${weekDays[6].shortDate}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F1F17]">
            Weekly Meal Planner
          </h2>
          <p className="text-sm text-[#46594E] mt-1">
            Monday through Sunday · <span className="font-mono-num">{weekRangeLabel}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => shiftWeek(-7)}
            aria-label="Previous week"
            className="p-2 bg-[#F7F9F5] hover:bg-[#DCE7DE] border border-[#C4D3C8] rounded-lg text-[#0F1F17] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetToThisWeek}
            className="px-3.5 py-2 text-xs font-semibold bg-[#F7F9F5] hover:bg-[#DCE7DE] border border-[#C4D3C8] rounded-lg text-[#0F1F17] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            This Week
          </button>
          <button
            type="button"
            onClick={() => shiftWeek(7)}
            aria-label="Next week"
            className="p-2 bg-[#F7F9F5] hover:bg-[#DCE7DE] border border-[#C4D3C8] rounded-lg text-[#0F1F17] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-4">
        {weekDays.map((day) => {
          const dayMeals = meals
            .filter((m) => m.date === day.dateKey)
            .sort(compareMealsChronological);

          return (
            <section
              key={day.dateKey}
              className={`border rounded-xl p-4 flex flex-col min-h-[260px] shadow-xs ${
                day.isToday
                  ? 'bg-[#EEF6F0] border-[#15693F] ring-1 ring-[#15693F]/25'
                  : 'bg-[#F7F9F5] border-[#C4D3C8]'
              }`}
            >
              <header className="pb-3 mb-3 border-b border-[#C4D3C8] flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#15693F]">
                    {day.weekdayShort}{day.isToday ? ' · Today' : ''}
                  </p>
                  <p className="text-sm font-semibold text-[#0F1F17] font-mono-num">
                    {day.shortDate}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onAddMeal(day.dateKey)}
                  aria-label={`Add meal to ${day.weekdayLong}`}
                  className="p-1.5 text-[#15693F] hover:bg-[#DCE7DE] rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </header>

              <div className="flex-1 space-y-2.5">
                {dayMeals.length === 0 ? (
                  <p className="text-xs text-[#46594E] py-4 text-center">
                    No meals planned
                  </p>
                ) : (
                  dayMeals.map((meal) => {
                    const catColor = categoryColorMap.get(meal.categoryId) || '#15693F';
                    return (
                      <div
                        key={meal.id}
                        className="p-2.5 bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-1 text-[11px] text-[#46594E]">
                          <span className="inline-flex items-center gap-1 truncate font-medium text-[#0F1F17]">
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: catColor }}
                              aria-hidden="true"
                            />
                            <span className="truncate">{meal.categoryName}</span>
                          </span>
                          <span className="font-mono-num shrink-0">{formatTime12h(meal.time)}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onEditMeal(meal)}
                          className={`block w-full text-left text-xs font-semibold hover:text-[#15693F] transition-colors cursor-pointer ${
                            meal.status === 'skipped'
                              ? 'line-through text-[#46594E]'
                              : 'text-[#0F1F17]'
                          }`}
                        >
                          {meal.name}
                        </button>

                        <div className="flex items-center justify-between pt-1">
                          <span
                            className={`text-[11px] font-medium ${
                              meal.status === 'completed'
                                ? 'text-[#15803D]'
                                : meal.status === 'skipped'
                                  ? 'text-[#B91C1C]'
                                  : 'text-[#B45309]'
                            }`}
                          >
                            {meal.status === 'completed'
                              ? 'Eaten'
                              : meal.status === 'skipped'
                                ? 'Skipped'
                                : 'Planned'}
                          </span>
                          <div className="flex items-center gap-1">
                            {meal.status === 'planned' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void onStatusChange(meal.id, 'completed')}
                                  aria-label={`Mark ${meal.name} eaten`}
                                  className="p-1 text-[#15693F] hover:bg-[#F7F9F5] rounded cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void onStatusChange(meal.id, 'skipped')}
                                  aria-label={`Skip ${meal.name}`}
                                  className="p-1 text-[#46594E] hover:text-[#B91C1C] hover:bg-[#F7F9F5] rounded cursor-pointer"
                                >
                                  <SkipForward className="w-3.5 h-3.5" />
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void onStatusChange(meal.id, 'planned')}
                                aria-label={`Reset ${meal.name} to planned`}
                                className="p-1 text-[#46594E] hover:text-[#0F1F17] hover:bg-[#F7F9F5] rounded cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <button
                type="button"
                onClick={() => onAddMeal(day.dateKey)}
                className="mt-3 w-full py-1.5 text-xs font-medium text-[#46594E] hover:text-[#0F1F17] hover:bg-[#EBF2EC] border border-dashed border-[#B2C5B7] rounded-lg transition-colors cursor-pointer"
              >
                + Add meal
              </button>
            </section>
          );
        })}
      </div>
    </div>
  );
};
