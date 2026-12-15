export type BrowserNotificationPermission = NotificationPermission | 'unsupported';

let swRegistration: ServiceWorkerRegistration | null = null;

export function getNotificationPermission(): BrowserNotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function registerNotificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const registration = await navigator.serviceWorker.register('/sw.js');
    swRegistration = registration;
    return registration;
  } catch (err) {
    console.warn('Service worker registration skipped:', err);
    return null;
  }
}

export async function requestNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
  }
}

export async function showMealBrowserNotification(options: {
  title: string;
  body: string;
  mealId?: string;
}): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  try {
    const reg = swRegistration || (await navigator.serviceWorker?.getRegistration());
    if (reg && reg.active) {
      reg.active.postMessage({
        type: 'SHOW_MEAL_REMINDER',
        title: options.title,
        body: options.body,
        tag: `mealmate-${options.mealId || Date.now()}`,
        mealId: options.mealId || '',
      });
      return true;
    }
    if (reg && typeof reg.showNotification === 'function') {
      await reg.showNotification(options.title, {
        body: options.body,
        tag: `mealmate-${options.mealId || Date.now()}`,
      });
      return true;
    }
    new Notification(options.title, {
      body: options.body,
      tag: `mealmate-${options.mealId || Date.now()}`,
    });
    return true;
  } catch {
    try {
      new Notification(options.title, { body: options.body });
      return true;
    } catch {
      return false;
    }
  }
}

export function playGentleChime(): void {
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.08, now + startOffset + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    playTone(523.25, 0, 0.35); // C5
    playTone(659.25, 0.16, 0.45); // E5
  } catch {
    // Audio playback may be blocked prior to user gesture
  }
}
