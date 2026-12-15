import React, { useMemo, useState } from 'react';
import { Search, Plus } from 'lucide-react';
import { Meal, MealCategory, MealStatus } from '../../types/mealmate';
import {
  compareMealsChronological,
  formatFriendlyDate,
  getTodayDateKey,
} from '../../lib/dateUtils';
import { MealCard } from '../MealCard';

interface FoodDiaryViewProps {
  meals: Meal[];
  categories: MealCategory[];
  onAddMeal: (dateKey?: string) => void;
  onEditMeal: (meal: Meal) => void;
  onDeleteMeal: (mealId: string) => Promise<void>;
  onStatusChange: (mealId: string, status: MealStatus) => Promise<void>;
}

type StatusFilter = 'all' | 'completed' | 'skipped' | 'planned';

export const FoodDiaryView: React.FC<FoodDiaryViewProps> = ({
  meals,
  categories,
  onAddMeal,
  onEditMeal,
  onDeleteMeal,
  onStatusChange,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>('');

  const categoryColorMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.color])),
    [categories]
  );

  const stats = useMemo(() => {
    const completed = meals.filter((m) => m.status === 'completed').length;
    const skipped = meals.filter((m) => m.status === 'skipped').length;
    const logged = completed + skipped;
    const rate = logged > 0 ? Math.round((completed / logged) * 100) : 0;
    return { completed, skipped, total: meals.length, rate };
  }, [meals]);

  const filteredMeals = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return meals
      .filter((m) => {
        if (statusFilter !== 'all' && m.status !== statusFilter) return false;
        if (categoryFilter !== 'all' && m.categoryId !== categoryFilter) return false;
        if (selectedDate && m.date !== selectedDate) return false;
        if (q) {
          const haystack = `${m.name} ${m.description || ''} ${m.diaryNote || ''} ${m.categoryName}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => compareMealsChronological(b, a));
  }, [meals, statusFilter, categoryFilter, selectedDate, searchTerm]);

  const groupedByDate = useMemo(() => {
    const groups: Array<{ dateKey: string; items: Meal[] }> = [];
    for (const meal of filteredMeals) {
      const existing = groups.find((g) => g.dateKey === meal.date);
      if (existing) {
        existing.items.push(meal);
      } else {
        groups.push({ dateKey: meal.date, items: [meal] });
      }
    }
    return groups;
  }, [filteredMeals]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F1F17]">
            Food Diary
          </h2>
          <p className="text-sm text-[#46594E] mt-1">
            Review meals eaten, skipped entries, and personal notes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onAddMeal(selectedDate || getTodayDateKey())}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#15693F] hover:bg-[#105231] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Log Meal</span>
        </button>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-4 shadow-xs">
          <p className="text-xs text-[#46594E]">Meals Eaten</p>
          <p className="font-mono-num text-2xl font-semibold text-[#15803D] mt-1">
            {stats.completed}
          </p>
        </div>
        <div className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-4 shadow-xs">
          <p className="text-xs text-[#46594E]">Meals Skipped</p>
          <p className="font-mono-num text-2xl font-semibold text-[#B91C1C] mt-1">
            {stats.skipped}
          </p>
        </div>
        <div className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-4 shadow-xs">
          <p className="text-xs text-[#46594E]">Total Entries</p>
          <p className="font-mono-num text-2xl font-semibold text-[#0F1F17] mt-1">
            {stats.total}
          </p>
        </div>
        <div className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-4 shadow-xs">
          <p className="text-xs text-[#46594E]">Follow-Through</p>
          <p className="font-mono-num text-2xl font-semibold text-[#15693F] mt-1">
            {stats.rate}%
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-4 space-y-3 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search
              className="w-4 h-4 text-[#46594E] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search meals or diary notes..."
              aria-label="Search meals or diary notes"
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17] focus:outline-none focus:border-[#15693F]"
            />
          </div>
          <div className="md:col-span-4">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="w-full px-3 py-2 text-sm bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17] focus:outline-none focus:border-[#15693F]"
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3 flex items-center gap-2">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Filter by date"
              className="w-full px-3 py-2 text-sm font-mono-num bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17] focus:outline-none focus:border-[#15693F]"
            />
            {selectedDate && (
              <button
                type="button"
                onClick={() => setSelectedDate('')}
                className="px-2.5 py-2 text-xs font-medium text-[#46594E] hover:text-[#0F1F17] cursor-pointer whitespace-nowrap shrink-0"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg w-fit">
          {(['all', 'completed', 'skipped', 'planned'] as StatusFilter[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab
                  ? 'bg-[#15693F] text-white shadow-xs'
                  : 'text-[#46594E] hover:text-[#0F1F17]'
              }`}
            >
              {tab === 'all'
                ? 'All Entries'
                : tab === 'completed'
                  ? 'Eaten'
                  : tab === 'skipped'
                    ? 'Skipped'
                    : 'Planned'}
            </button>
          ))}
        </div>
      </div>

      {/* Entries Grouped by Date */}
      {groupedByDate.length === 0 ? (
        <div className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-10 text-center shadow-xs">
          <h3 className="font-semibold text-base text-[#0F1F17]">No matching diary entries</h3>
          <p className="text-sm text-[#46594E] mt-1">
            Adjust your filters or log a meal to record what you ate or skipped.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByDate.map((group) => (
            <section key={group.dateKey} className="space-y-3">
              <h3 className="text-sm font-semibold text-[#46594E] pb-2 border-b border-[#C4D3C8]">
                {formatFriendlyDate(group.dateKey)}
              </h3>
              <div className="space-y-3">
                {group.items.map((meal) => (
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
          ))}
        </div>
      )}
    </div>
  );
};
