import React from 'react';
import { Bell, Check, Edit2, SkipForward, Trash2, RotateCcw } from 'lucide-react';
import { Meal, MealStatus } from '../types/mealmate';
import { formatTime12h } from '../lib/dateUtils';

interface MealCardProps {
  meal: Meal;
  categoryColor?: string;
  onStatusChange: (mealId: string, status: MealStatus) => Promise<void>;
  onEdit: (meal: Meal) => void;
  onDelete: (mealId: string) => Promise<void>;
  compact?: boolean;
}

export const MealCard: React.FC<MealCardProps> = ({
  meal,
  categoryColor = '#15693F',
  onStatusChange,
  onEdit,
  onDelete,
  compact = false,
}) => {
  const statusLabel =
    meal.status === 'completed'
      ? 'Completed'
      : meal.status === 'skipped'
        ? 'Skipped'
        : 'Upcoming';

  const statusColorClass =
    meal.status === 'completed'
      ? 'text-[#15803D]'
      : meal.status === 'skipped'
        ? 'text-[#B91C1C]'
        : 'text-[#B45309]';

  return (
    <article className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-4 sm:p-5 transition-colors hover:border-[#9EB5A5] shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#46594E] mb-1">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0F1F17]">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: categoryColor }}
                aria-hidden="true"
              />
              <span>{meal.categoryName}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{formatTime12h(meal.time)}</span>
            <span aria-hidden="true">·</span>
            <span className={`font-medium ${statusColorClass}`}>{statusLabel}</span>
            {meal.reminderEnabled && meal.status === 'planned' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono-num text-[#46594E]">
                  <Bell className="w-3 h-3" aria-hidden="true" />
                  <span>{formatTime12h(meal.reminderTime)}</span>
                </span>
              </>
            )}
          </div>

          <h3
            className={`font-semibold text-[#0F1F17] ${
              compact ? 'text-sm' : 'text-base'
            } ${meal.status === 'skipped' ? 'line-through text-[#46594E]' : ''}`}
          >
            {meal.name}
          </h3>

          {meal.description && !compact && (
            <p className="text-sm text-[#46594E] mt-1 leading-relaxed">{meal.description}</p>
          )}

          {meal.diaryNote && (
            <p className="text-xs text-[#46594E] mt-1.5 italic">
              Note: {meal.diaryNote}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {meal.status === 'planned' ? (
            <>
              <button
                type="button"
                onClick={() => void onStatusChange(meal.id, 'completed')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#15693F] hover:bg-[#105231] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mark Eaten</span>
              </button>
              <button
                type="button"
                onClick={() => void onStatusChange(meal.id, 'skipped')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#46594E] hover:text-[#B91C1C] bg-[#EBF2EC] hover:bg-[#FEF2F2] border border-[#C4D3C8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Skip</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void onStatusChange(meal.id, 'planned')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#46594E] hover:text-[#0F1F17] bg-[#EBF2EC] hover:bg-[#DCE7DE] border border-[#C4D3C8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Undo</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onEdit(meal)}
            aria-label={`Edit ${meal.name}`}
            className="p-2 text-[#46594E] hover:text-[#0F1F17] hover:bg-[#EBF2EC] rounded-lg transition-colors cursor-pointer"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => void onDelete(meal.id)}
            aria-label={`Delete ${meal.name}`}
            className="p-2 text-[#46594E] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
};
