self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'SHOW_MEAL_REMINDER') return;

  const { title, body, tag, mealId } = data;
  event.waitUntil(
    self.registration.showNotification(title || 'MealMate Reminder', {
      body: body || 'It is time for your scheduled meal.',
      tag: tag || `mealmate-${mealId || Date.now()}`,
      renotify: true,
      requireInteraction: false,
      data: { mealId: mealId || '' },
      actions: mealId
        ? [
            { action: 'complete', title: 'Mark Eaten' },
            { action: 'open', title: 'Open MealMate' },
          ]
        : [{ action: 'open', title: 'Open MealMate' }],
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  const action = event.action || 'open';
  const mealId = notification.data?.mealId || '';
  notification.close();

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({
            type: 'MEALMATE_NOTIFICATION_ACTION',
            action,
            mealId,
          });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
      return undefined;
    })
  );
});
