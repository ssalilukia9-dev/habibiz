/* eslint-disable no-restricted-globals */

// Cache Name for offline audio and prayer assets
const CACHE_NAME = 'sanctuary-athan-v3';
const ADHAN_ASSETS = [
  '/',
  '/index.html',
  'https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3'
];

let scheduledTimers = [];

// Open IndexedDB for offline alarm persistence in background
function openAlarmDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('sanctuary_sw_alarms_db', 1);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('scheduled_alarms')) {
        db.createObjectStore('scheduled_alarms', { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveAlarmsToDB(alarms) {
  try {
    const db = await openAlarmDB();
    const tx = db.transaction('scheduled_alarms', 'readwrite');
    const store = tx.objectStore('scheduled_alarms');
    alarms.forEach(alarm => store.put(alarm));
    return new Promise((res) => {
      tx.oncomplete = () => res(true);
      tx.onerror = () => res(false);
    });
  } catch (e) {
    console.warn("Error saving alarms to SW DB:", e);
  }
}

async function checkAndTriggerDueAlarms() {
  try {
    const db = await openAlarmDB();
    const tx = db.transaction('scheduled_alarms', 'readwrite');
    const store = tx.objectStore('scheduled_alarms');
    const request = store.getAll();
    request.onsuccess = () => {
      const alarms = request.result || [];
      const now = Date.now();
      alarms.forEach((item) => {
        const itemTime = new Date(item.time).getTime();
        // Trigger if due within the last 5 minutes and not yet marked
        if (itemTime <= now && now - itemTime < 5 * 60 * 1000 && !item.triggered) {
          item.triggered = true;
          store.put(item);
          if (item.type === 'athan') {
            showAdhanNotification(item.prayer, item.displayTime, item.adhanVoice || 'Makkah Al-Mukarramah');
          } else {
            self.registration.showNotification(item.title || '🔔 Islamic Reminder', {
              body: item.body || 'Habibi Islamic Sanctuary Reminder',
              icon: 'https://api.dicebear.com/7.x/shapes/svg?seed=Sanctuary&backgroundColor=A855F7',
              badge: 'https://api.dicebear.com/7.x/shapes/svg?seed=Sanctuary&backgroundColor=A855F7',
              vibrate: [500, 150, 500, 150, 450, 150],
              requireInteraction: true,
              renotify: true,
              data: { actionUrl: item.actionUrl || '/' }
            });
          }
        }
      });
    };
  } catch (e) {
    console.warn("Check due alarms failed:", e);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ADHAN_ASSETS).catch((err) => {
        console.warn('Pre-caching some assets failed non-fatally:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      caches.keys().then((keys) => {
        return Promise.all(
          keys.map((key) => {
            if (key !== CACHE_NAME) {
              return caches.delete(key);
            }
          })
        );
      }),
      self.clients.claim(),
      checkAndTriggerDueAlarms()
    ])
  );
});

// Periodic prayer schedule checker in Service Worker
function checkAndTriggerPendingPrayers(prayerSchedule, adhanTitle) {
  if (!prayerSchedule || !Array.isArray(prayerSchedule)) return;

  const now = Date.now();
  for (const item of prayerSchedule) {
    const triggerTime = new Date(item.time).getTime();
    // If within 45 seconds of trigger time
    if (Math.abs(now - triggerTime) < 45000 && !item.triggered) {
      item.triggered = true;
      showAdhanNotification(item.prayer, item.displayTime, adhanTitle || 'Sacred Recitation');
    }
  }
}

function showAdhanNotification(prayerName, prayerTime, adhanVoice) {
  const prayerIcons = {
    Fajr: '🌅',
    Sunrise: '🌄',
    Dhuhr: '☀️',
    Asr: '🌤️',
    Maghrib: '🌇',
    Isha: '🌌',
    Jummah: '🕌'
  };

  const iconEmoji = prayerIcons[prayerName] || '🕌';
  const title = `${iconEmoji} Time for ${prayerName} Prayer (${prayerTime})`;
  const body = `The sacred call to prayer has begun (${adhanVoice}). Answer the call: "Hayya 'ala as-Salah, Hayya 'ala al-Falah."`;

  const options = {
    body,
    icon: 'https://api.dicebear.com/7.x/shapes/svg?seed=Sanctuary&backgroundColor=A855F7',
    badge: 'https://api.dicebear.com/7.x/shapes/svg?seed=Sanctuary&backgroundColor=A855F7',
    tag: `athan-${prayerName}-${Date.now()}`,
    vibrate: [500, 150, 500, 150, 450, 150, 200, 100, 170, 50, 450, 150, 200, 100, 170, 50],
    requireInteraction: true,
    renotify: true,
    silent: false,
    data: {
      actionUrl: `/?athan=${encodeURIComponent(prayerName)}&time=${encodeURIComponent(prayerTime)}#adhan`,
      prayerName,
      prayerTime,
      type: 'athan'
    },
    actions: [
      {
        action: 'listen_athan',
        title: '🔊 Listen Adhan & Du\'a'
      },
      {
        action: 'open_qibla',
        title: '🧭 Qibla Compass'
      },
      {
        action: 'mark_prayed',
        title: '🤲 Claim +50 Hasanat'
      }
    ]
  };

  return self.registration.showNotification(title, options);
}

// Listen for messages from web application
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;

  if (data.type === 'SCHEDULE_PRAYER_NOTIFICATIONS') {
    // Clear previous memory timers
    scheduledTimers.forEach(t => clearTimeout(t));
    scheduledTimers = [];

    const schedule = data.schedule || [];
    const adhanVoice = data.adhanVoice || 'Makkah Al-Mukarramah';

    const dbItems = schedule.map(item => ({
      id: item.id || `prayer-${item.prayer}-${new Date(item.time).getTime()}`,
      prayer: item.prayer,
      time: item.time,
      displayTime: item.displayTime,
      adhanVoice,
      type: 'athan',
      triggered: false
    }));
    saveAlarmsToDB(dbItems);

    schedule.forEach((item) => {
      const delayMs = new Date(item.time).getTime() - Date.now();
      if (delayMs > 0 && delayMs < 24 * 60 * 60 * 1000) { // Within 24 hours
        const timerId = setTimeout(() => {
          showAdhanNotification(item.prayer, item.displayTime, adhanVoice);
        }, delayMs);
        scheduledTimers.push(timerId);
      }
    });

    console.log(`Service Worker scheduled ${scheduledTimers.length} closed-app Athan alarms and saved to IndexedDB.`);
  }

  if (data.type === 'TEST_PRAYER_ALARM') {
    const delayMs = data.delayMs || 4000;
    const prayerName = data.prayerName || 'Asr';
    const prayerTime = data.prayerTime || '16:30';
    const adhanVoice = data.adhanVoice || 'Makkah Al-Mukarramah';

    setTimeout(() => {
      showAdhanNotification(prayerName, prayerTime, adhanVoice);
    }, delayMs);
  }

  if (data.type === 'SCHEDULE_TAHAJJUD_NOTIFICATIONS') {
    const schedule = data.schedule || [];
    const dbItems = schedule.map(item => ({
      id: `tahajjud-${new Date(item.time).getTime()}`,
      title: item.title || '🌌 Tahajjud & Qiyam Al-Layl',
      body: item.body || 'The Lord descends to the lowest heaven in the last third of the night. Stand in Qiyam.',
      time: item.time,
      type: 'tahajjud',
      actionUrl: item.actionUrl || '/resources?tab=adhkar#tahajjud',
      triggered: false
    }));
    saveAlarmsToDB(dbItems);

    schedule.forEach((item) => {
      const delayMs = new Date(item.time).getTime() - Date.now();
      if (delayMs > 0 && delayMs < 7 * 24 * 60 * 60 * 1000) { // Within 7 days
        const timerId = setTimeout(() => {
          self.registration.showNotification(item.title || '🌌 Tahajjud & Qiyam Al-Layl', {
            body: item.body || 'The Lord descends to the lowest heaven in the last third of the night. Stand in Qiyam.',
            icon: 'https://api.dicebear.com/7.x/shapes/svg?seed=Sanctuary&backgroundColor=8B5CF6',
            badge: 'https://api.dicebear.com/7.x/shapes/svg?seed=Sanctuary&backgroundColor=8B5CF6',
            vibrate: [500, 150, 500, 150, 450, 150],
            requireInteraction: true,
            renotify: true,
            tag: `tahajjud-${item.time || Date.now()}`,
            data: { actionUrl: item.actionUrl || '/resources?tab=adhkar#tahajjud' },
            actions: [
              { action: 'open_tahajjud', title: '🤲 Read Tahajjud Duas' },
              { action: 'open_quran', title: '📖 Quran Recitation' }
            ]
          });
        }, delayMs);
        scheduledTimers.push(timerId);
      }
    });
    console.log(`Service Worker scheduled ${schedule.length} Tahajjud nocturnal alarms.`);
  }

  if (data.type === 'SCHEDULE_WHITEDAYS_NOTIFICATIONS') {
    const schedule = data.schedule || [];
    const dbItems = schedule.map(item => ({
      id: `whitedays-${new Date(item.time).getTime()}`,
      title: item.title || '🌙 White Days Sunnah Fast',
      body: item.body || 'Reminder for Ayyam al-Beed Sunnah Fasting (13th, 14th, 15th of the lunar month).',
      time: item.time,
      type: 'whitedays',
      actionUrl: item.actionUrl || '/resources?tab=calendar',
      triggered: false
    }));
    saveAlarmsToDB(dbItems);

    schedule.forEach((item) => {
      const delayMs = new Date(item.time).getTime() - Date.now();
      if (delayMs > 0 && delayMs < 14 * 24 * 60 * 60 * 1000) { // Up to 14 days in advance
        const timerId = setTimeout(() => {
          self.registration.showNotification(item.title || '🌙 White Days Sunnah Fast', {
            body: item.body || 'Reminder for Ayyam al-Beed Sunnah Fasting (13th, 14th, 15th of the lunar month).',
            icon: 'https://api.dicebear.com/7.x/shapes/svg?seed=Sanctuary&backgroundColor=F59E0B',
            badge: 'https://api.dicebear.com/7.x/shapes/svg?seed=Sanctuary&backgroundColor=F59E0B',
            vibrate: [400, 100, 400, 100, 400, 100],
            requireInteraction: true,
            renotify: true,
            tag: `whitedays-${item.time || Date.now()}`,
            data: { actionUrl: item.actionUrl || '/resources?tab=calendar' },
            actions: [
              { action: 'open_fasting', title: '🌙 Set Fasting Intention' },
              { action: 'open_calendar', title: '📅 Islamic Calendar' }
            ]
          });
        }, delayMs);
        scheduledTimers.push(timerId);
      }
    });
    console.log(`Service Worker scheduled ${schedule.length} White Days advance & fasting alarms.`);
  }

  if (data.type === 'SCHEDULE_ADHKAR_NOTIFICATIONS') {
    const schedule = data.schedule || [];
    const dbItems = schedule.map(item => ({
      id: `adhkar-${new Date(item.time).getTime()}`,
      title: item.title || '📿 Daily Adhkar & Remembrance',
      body: item.body || 'Begin your remembrance of Allah.',
      time: item.time,
      type: 'adhkar',
      actionUrl: item.actionUrl || '/resources?tab=adhkar',
      triggered: false
    }));
    saveAlarmsToDB(dbItems);

    schedule.forEach((item) => {
      const delayMs = new Date(item.time).getTime() - Date.now();
      if (delayMs > 0 && delayMs < 7 * 24 * 60 * 60 * 1000) {
        const timerId = setTimeout(() => {
          self.registration.showNotification(item.title || '📿 Daily Adhkar & Remembrance', {
            body: item.body || 'Begin your remembrance of Allah.',
            icon: 'https://api.dicebear.com/7.x/shapes/svg?seed=Sanctuary&backgroundColor=10B981',
            badge: 'https://api.dicebear.com/7.x/shapes/svg?seed=Sanctuary&backgroundColor=10B981',
            vibrate: [300, 100, 300, 100],
            requireInteraction: false,
            renotify: true,
            tag: `adhkar-${item.time || Date.now()}`,
            data: { actionUrl: item.actionUrl || '/resources?tab=adhkar' }
          });
        }, delayMs);
        scheduledTimers.push(timerId);
      }
    });
  }

  if (data.type === 'TEST_CUSTOM_ALARM') {
    const delayMs = data.delayMs || 3000;
    const title = data.title || '🔔 Islamic Reminder Alarm';
    const body = data.body || 'Habibi Islamic Sanctuary reminder.';
    const tag = data.tag || `custom-${Date.now()}`;

    setTimeout(() => {
      self.registration.showNotification(title, {
        body,
        icon: 'https://api.dicebear.com/7.x/shapes/svg?seed=Sanctuary&backgroundColor=A855F7',
        badge: 'https://api.dicebear.com/7.x/shapes/svg?seed=Sanctuary&backgroundColor=A855F7',
        vibrate: [500, 150, 500, 150, 400, 100],
        requireInteraction: true,
        tag
      });
    }, delayMs);
  }
});

// Push notification event for cloud-triggered Athans
self.addEventListener('push', (event) => {
  let data = { title: '🕌 Sacred Call to Prayer', body: 'Time for prayer. Come to prayer, come to success.' };
  try {
    if (event.data) {
      data = event.data.json();
    }
  } catch (e) {
    if (event.data) {
      data.body = event.data.text();
    }
  }

  const prayerName = data.prayerName || 'Prayer';
  const prayerTime = data.prayerTime || '';
  const actionUrl = data.actionUrl || (prayerName ? `/?athan=${encodeURIComponent(prayerName)}#adhan` : '/');

  const options = {
    body: data.body,
    icon: 'https://api.dicebear.com/7.x/shapes/svg?seed=Sanctuary&backgroundColor=A855F7',
    badge: 'https://api.dicebear.com/7.x/shapes/svg?seed=Sanctuary&backgroundColor=A855F7',
    vibrate: [500, 150, 500, 150, 450, 150, 200, 100, 170, 50, 450, 150, 200, 100, 170, 50],
    tag: `athan-${prayerName}`,
    requireInteraction: true,
    renotify: true,
    data: {
      actionUrl,
      prayerName,
      prayerTime
    },
    actions: [
      { action: 'listen_athan', title: '🔊 Listen Adhan & Du\'a' },
      { action: 'open_qibla', title: '🧭 Qibla Compass' },
      { action: 'mark_prayed', title: '🤲 Claim +50 Hasanat' }
    ]
  };

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(data.title, options),
      checkAndTriggerDueAlarms()
    ])
  );
});

// Periodic background sync event
self.addEventListener('periodicsync', (event) => {
  event.waitUntil(checkAndTriggerDueAlarms());
});

// Rich notification click and action engagement handling
self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  const action = event.action;
  const data = notification.data || {};

  notification.close();

  let targetPath = data.actionUrl || '/';
  const prayerName = data.prayerName || 'Prayer';

  if (action === 'listen_athan') {
    targetPath = `/?athan=${encodeURIComponent(prayerName)}&autoplay=true#adhan`;
  } else if (action === 'open_qibla') {
    targetPath = '/#qibla';
  } else if (action === 'mark_prayed') {
    targetPath = `/?claimed_prayer=${encodeURIComponent(prayerName)}&hasanat=50#prayer_times`;
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // If a client window is already open, focus it and post navigation/athan trigger
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if ('focus' in client) {
          client.postMessage({
            type: 'ATHAN_NOTIFICATION_CLICKED',
            action,
            prayerName,
            targetPath
          });
          return client.focus().then(() => {
            if ('navigate' in client) {
              return client.navigate(targetPath);
            }
          });
        }
      }
      // If closed, open a new window with the deep link
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetPath);
      }
    })
  );
});

