import React, { useState } from 'react';
import { CalendarDays, BellRing, Droplets, CheckCircle2, ArrowRight } from 'lucide-react';

interface WelcomeAuthProps {
  onSignIn: () => Promise<void>;
  authError: string | null;
}

export const WelcomeAuth: React.FC<WelcomeAuthProps> = ({ onSignIn, authError }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    try {
      await onSignIn();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E3ECE5] text-[#0F1F17] flex flex-col">
      <header className="w-full bg-[#123524] border-b border-[#1E4B35]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <span className="font-display text-2xl font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
            MealMate
          </span>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#CBE0D3]">
            <a href="#features" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#privacy" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Private Schedules
            </a>
            <a href="#free" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Free Access
            </a>
          </nav>
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-semibold text-[#123524] bg-[#F7F9F5] hover:bg-[#E6EFE8] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-semibold text-[#15693F] mb-3">
              Personal meal planning · 100% free forever
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#0F1F17] leading-[1.12] [text-wrap:balance] mb-5">
              Plan your meals, keep your rhythm, stay hydrated.
            </h1>
            <p className="text-base text-[#46594E] leading-relaxed max-w-xl mb-8">
              MealMate gives every member a private workspace to organize weekly menus, create custom meal categories, log eaten or skipped meals, track daily water intake, and get timely reminders.
            </p>

            {authError && (
              <div
                role="alert"
                className="mb-6 p-4 bg-[#FDF2F2] border border-[#FECACA] rounded-lg text-sm text-[#991B1B]"
              >
                {authError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-[#15693F] hover:bg-[#105231] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15693F]"
              >
                <span>{isSubmitting ? 'Connecting to Google...' : 'Continue with Google'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="text-xs text-[#46594E]">
                No subscriptions or paywalls · Private per account
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] lg:min-h-[420px] rounded-xl overflow-hidden border border-[#C4D3C8] bg-[#D6E3D9] shadow-sm">
              {!imageFailed ? (
                <img
                  src="/src/assets/images/mealmate_welcome_hero_1797318534904.jpg"
                  alt="Prepared fresh green bowls, vegetables, and infused water arranged for weekly meal planning"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#D9E6DC] to-[#C6DACB]">
                  <CalendarDays className="w-10 h-10 text-[#15693F] mb-3" aria-hidden="true" />
                  <p className="font-display text-xl text-[#0F1F17]">Wholesome daily planning</p>
                  <p className="text-sm text-[#46594E] mt-1">
                    Weekly schedules, reminders, food diary, and water logs.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <section id="features" className="mt-16 pt-12 border-t border-[#C4D3C8]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-6 shadow-xs">
              <CalendarDays className="w-5 h-5 text-[#15693F] mb-3" aria-hidden="true" />
              <h2 className="font-semibold text-base text-[#0F1F17] mb-1.5">Weekly Planner</h2>
              <p className="text-sm text-[#46594E] leading-relaxed">
                Map out Monday through Sunday with Breakfast, Lunch, Dinner, Snacks, and custom categories.
              </p>
            </div>
            <div className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-6 shadow-xs">
              <BellRing className="w-5 h-5 text-[#15693F] mb-3" aria-hidden="true" />
              <h2 className="font-semibold text-base text-[#0F1F17] mb-1.5">Timely Reminders</h2>
              <p className="text-sm text-[#46594E] leading-relaxed">
                Set custom reminder times per meal with browser notifications, chimes, and in-app banners.
              </p>
            </div>
            <div className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-6 shadow-xs">
              <CheckCircle2 className="w-5 h-5 text-[#15693F] mb-3" aria-hidden="true" />
              <h2 className="font-semibold text-base text-[#0F1F17] mb-1.5">Food Diary</h2>
              <p className="text-sm text-[#46594E] leading-relaxed">
                Record meals eaten, track skipped meals, and keep personal notes for every day.
              </p>
            </div>
            <div className="bg-[#F7F9F5] border border-[#C4D3C8] rounded-xl p-6 shadow-xs">
              <Droplets className="w-5 h-5 text-[#0E7490] mb-3" aria-hidden="true" />
              <h2 className="font-semibold text-base text-[#0F1F17] mb-1.5">Water Tracker</h2>
              <p className="text-sm text-[#46594E] leading-relaxed">
                Log glasses or milliliters toward your daily goal and review your 7-day hydration streak.
              </p>
            </div>
          </div>
        </section>

        <section
          id="privacy"
          className="mt-12 bg-[#123524] text-white rounded-2xl p-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-center"
        >
          <div id="free">
            <h2 className="font-display text-xl font-semibold text-white mb-2">
              Private by account, free for everyone
            </h2>
            <p className="text-sm text-[#CBE0D3] leading-relaxed">
              Your meal plans, diary entries, custom categories, and hydration logs are stored privately under your signed-in account. Every feature is included at no cost with no upgrade prompts.
            </p>
          </div>
          <div className="flex items-center md:justify-end">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSubmitting}
              className="px-5 py-2.5 text-sm font-semibold text-[#123524] bg-[#F7F9F5] hover:bg-[#E6EFE8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get started with Google
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
