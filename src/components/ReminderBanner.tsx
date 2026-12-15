import React from 'react';
import { BellRing, Check, Clock, X } from 'lucide-react';
import { DueReminderAlert } from '../types/mealmate';
import { formatTime12h } from '../lib/dateUtils';

interface ReminderBannerProps {
  alerts: DueReminderAlert[];
  onMarkEaten: (mealId: string) => Promise<void>;
  onSnooze: (mealId: string) => Promise<void>;
  onDismiss: (mealId: string) => void;
}

export const ReminderBanner: React.FC<ReminderBannerProps> = ({
  alerts,
  onMarkEaten,
  onSnooze,
  onDismiss,
}) => {
  if (alerts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-40 w-[calc(100%-2rem)] max-w-sm space-y-2.5"
    >
      {alerts.slice(0, 2).map(({ meal }) => (
        <div
          key={meal.id}
          className="bg-[#F7F9F5] border border-[#15693F]/40 rounded-xl p-4 shadow-lg"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <BellRing className="w-5 h-5 text-[#15693F] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#15693F]">
                  Meal reminder · {formatTime12h(meal.time)}
                </p>
                <p className="text-sm font-semibold text-[#0F1F17] truncate mt-0.5">
                  {meal.name}
                </p>
                <p className="text-xs text-[#46594E] mt-0.5">{meal.categoryName}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(meal.id)}
              aria-label="Dismiss reminder"
              className="p-1 text-[#46594E] hover:text-[#0F1F17] rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => void onMarkEaten(meal.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#15693F] hover:bg-[#105231] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mark Eaten</span>
            </button>
            <button
              type="button"
              onClick={() => void onSnooze(meal.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F1F17] bg-[#EBF2EC] hover:bg-[#DCE7DE] border border-[#C4D3C8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Snooze 10m</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
