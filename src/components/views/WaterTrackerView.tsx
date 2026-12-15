import React, { useState } from 'react';
import { Droplets, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { UserProfile, WaterLog } from '../../types/mealmate';
import {
  formatShortDate,
  formatWeekdayShort,
  getLastNDays,
  getTodayDateKey,
} from '../../lib/dateUtils';

interface WaterTrackerViewProps {
  profile: UserProfile | null;
  waterLogs: Record<string, WaterLog>;
  onLogWater: (addMl: number) => Promise<void>;
  onUndoWater: () => Promise<void>;
  onResetWater: () => Promise<void>;
}

export const WaterTrackerView: React.FC<WaterTrackerViewProps> = ({
  profile,
  waterLogs,
  onLogWater,
  onUndoWater,
  onResetWater,
}) => {
  const [customMl, setCustomMl] = useState('300');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const todayKey = getTodayDateKey();
  const todayLog = waterLogs[todayKey];
  const goalMl = profile?.dailyWaterGoalMl || 2000;
  const glassSizeMl = profile?.waterGlassSizeMl || 250;
  const intakeMl = todayLog?.intakeMl || 0;
  const percent = Math.min(100, Math.round((intakeMl / goalMl) * 100));
  const remainingMl = Math.max(0, goalMl - intakeMl);

  const totalGlasses = Math.max(4, Math.min(16, Math.ceil(goalMl / glassSizeMl)));
  const filledGlasses = Math.min(totalGlasses, Math.floor(intakeMl / glassSizeMl));

  const last7Days = getLastNDays(7);

  const handleQuickAdd = async (ml: number) => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onLogWater(ml);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to log water intake.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const parsed = Number(customMl);
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 5000) {
      setErrorMsg('Enter an amount between 1 and 5000 ml.');
      return;
    }
    await handleQuickAdd(parsed);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F1F17]">
          Water Tracker
        </h2>
        <p className="text-sm text-[#46594E] mt-1">
          Track your daily hydration toward your <span className="font-mono-num">{goalMl} ml</span> target.
        </p>
      </div>

      {errorMsg && (
        <div role="alert" className="p-3 text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Today Hydration Card */}
        <section className="lg:col-span-7 bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-6 space-y-6 shadow-xs">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#46594E]">Today&apos;s Intake</p>
              <p className="font-mono-num text-4xl font-semibold text-[#0F1F17] mt-1">
                {intakeMl} <span className="text-base font-normal text-[#46594E]">/ {goalMl} ml</span>
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono-num text-2xl font-semibold text-[#15693F]">{percent}%</p>
              <p className="text-xs text-[#46594E]">
                {remainingMl > 0 ? `${remainingMl} ml left today` : 'Daily goal reached'}
              </p>
            </div>
          </div>

          <div
            className="w-full h-4 bg-[#DCE7DE] rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Daily water intake progress"
          >
            <div
              className="h-full bg-[#0E7490] rounded-full transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>

          {/* Interactive Cup Grid */}
          <div>
            <p className="text-xs font-medium text-[#46594E] mb-3">
              Glasses ({filledGlasses} of {totalGlasses} · {glassSizeMl} ml each) — tap any glass to add {glassSizeMl} ml
            </p>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
              {Array.from({ length: totalGlasses }).map((_, idx) => {
                const isFilled = idx < filledGlasses;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleQuickAdd(glassSizeMl)}
                    aria-label={`Add ${glassSizeMl} ml water (glass ${idx + 1})`}
                    className={`h-14 rounded-lg border flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                      isFilled
                        ? 'bg-[#DDF1FA] border-[#0284C7] text-[#075985]'
                        : 'bg-[#EBF2EC] border-[#C4D3C8] text-[#46594E] hover:border-[#0E7490]'
                    }`}
                  >
                    <Droplets className="w-4 h-4" aria-hidden="true" />
                    <span className="font-mono-num text-[10px]">{glassSizeMl}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick-Add & Custom Amount Controls */}
          <div className="pt-4 border-t border-[#C4D3C8] space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleQuickAdd(glassSizeMl)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#15693F] hover:bg-[#105231] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span className="font-mono-num">{glassSizeMl} ml</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleQuickAdd(500)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#0F1F17] bg-[#EBF2EC] hover:bg-[#DCE7DE] border border-[#C4D3C8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span className="font-mono-num">500 ml</span>
              </button>
              {(todayLog?.recentAmounts?.length || 0) > 0 && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void onUndoWater()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#46594E] hover:text-[#0F1F17] hover:bg-[#EBF2EC] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Undo last</span>
                </button>
              )}
              {intakeMl > 0 && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void onResetWater()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#46594E] hover:text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ml-auto"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Reset today</span>
                </button>
              )}
            </div>

            <form onSubmit={handleCustomSubmit} className="flex items-center gap-2 max-w-xs">
              <input
                type="number"
                min={1}
                max={5000}
                value={customMl}
                onChange={(e) => setCustomMl(e.target.value)}
                aria-label="Custom water amount in milliliters"
                className="w-full px-3 py-2 text-sm font-mono-num bg-[#EBF2EC] border border-[#C4D3C8] rounded-lg text-[#0F1F17] focus:outline-none focus:border-[#15693F]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-medium text-[#0F1F17] bg-[#EBF2EC] hover:bg-[#DCE7DE] border border-[#C4D3C8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Add ml
              </button>
            </form>
          </div>
        </section>

        {/* 7-Day Hydration History */}
        <section className="lg:col-span-5 bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-6 flex flex-col justify-between shadow-xs">
          <div>
            <h3 className="text-base font-semibold text-[#0F1F17]">Last 7 Days</h3>
            <p className="text-xs text-[#46594E] mt-0.5">
              Daily water logged compared to your goal
            </p>
          </div>

          <div className="space-y-3.5 my-6">
            {last7Days.map((dayKey) => {
              const log = waterLogs[dayKey];
              const dayIntake = log?.intakeMl || 0;
              const dayGoal = log?.goalMl || goalMl;
              const pct = Math.min(100, Math.round((dayIntake / dayGoal) * 100));
              const isToday = dayKey === todayKey;

              return (
                <div key={dayKey} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-medium ${isToday ? 'text-[#15693F]' : 'text-[#0F1F17]'}`}>
                      {formatWeekdayShort(dayKey)} · {formatShortDate(dayKey)}
                    </span>
                    <span className="font-mono-num text-[#46594E]">
                      {dayIntake} / {dayGoal} ml
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#DCE7DE] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        pct >= 100 ? 'bg-[#15693F]' : 'bg-[#0E7490]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-[#46594E] pt-3 border-t border-[#C4D3C8]">
            You can adjust your daily water target and glass size anytime in your Profile.
          </p>
        </section>
      </div>
    </div>
  );
};
