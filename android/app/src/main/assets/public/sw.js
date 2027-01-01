// Cache Name for offline audio and prayer assets
const CACHE_NAME = 'sanctuary-athan-v10';
const APP_ICON = '/pwa-192x192.png';
const APP_BADGE = '/pwa-192x192.png';
const ADHAN_ASSETS = [
  '/',
  '/index.html',
  '/habibi-logo.png',
  '/habibi-emblem.png',
  '/pwa-192x192.png',
  '/apple-touch-icon.png',
  '/favicon.ico'
];

let scheduledTimers = [];
let swPaceTimer = null;
const SW_NOTIFICATION_PACE_MS = 10 * 60 * 1000;
const SW_PACE_META_ID = '__sanctuary_pace_meta__';
const SW_CHAT_UNREAD_ID = '__sanctuary_chat_unread__';
const SW_CHAT_GROUP_TAG = 'habibi-chat-group';
let activeChatState = { roomId: '', peerUid: '', visible: false, updatedAt: 0 };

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

async function replaceAlarmsByType(alarmType, alarms) {
  try {
    const db = await openAlarmDB();
    const tx = db.transaction('scheduled_alarms', 'readwrite');
    const store = tx.objectStore('scheduled_alarms');
    const getAllReq = store.getAll();
    getAllReq.onsuccess = () => {
      const existing = getAllReq.result || [];
      existing.forEach((entry) => {
        if (entry.id === SW_PACE_META_ID) return;
        if (entry.type === alarmType && !entry.triggered) {
          store.delete(entry.id);
        }
      });
      alarms.forEach((alarm) => store.put(alarm));
    };
    return new Promise((res) => {
      tx.oncomplete = () => res(true);
      tx.onerror = () => res(false);
    });
  } catch (e) {
    console.warn('Error replacing alarms in SW DB:', e);
    return false;
  }
}

function getActionsForType(type) {
  if (type === 'athan' || type === 'next_prayer') {
    return [
      { action: 'stop_adhan', title: 'Stop / Dismiss' },
      { action: 'disable_adhan', title: 'Turn Off Adhan' }
    ];
  }
  if (type === 'adhkar') {
    return [
      { action: 'listen_adhkar', title: '🔊 Listen Adhkar' },
      { action: 'open_duas', title: '🤲 Open Duas' }
    ];
  }
  if (type === 'ramadan') {
    return [
      { action: 'open_ramadan', title: '🌙 Open Ramadan Companion' },
      { action: 'listen_adhkar', title: '🔊 Listen Duas' }
    ];
  }
  if (type === 'tahajjud') {
    return [
      { action: 'open_tahajjud', title: '🤲 Read Tahajjud Duas' },
      { action: 'open_quran', title: '📖 Quran Recitation' }
    ];
  }
  if (type === 'whitedays') {
    return [
      { action: 'open_fasting', title: '🌙 Set Fasting Intention' },
      { action: 'open_calendar', title: '📅 Islamic Calendar' }
    ];
  }
  if (type === 'khatam' || type === 'khatam_video' || type === 'video') {
    return [
      { action: 'watch_khatam', title: '▶️ Watch Video' },
      { action: 'open_khatam', title: '📚 Khatam Hub' }
    ];
  }
  if (type === 'premium') {
    return [
      { action: 'open_premium', title: '👑 Renew / Upgrade' }
    ];
  }
  if (type === 'chat_request' || type === 'friend_request') {
    return [
      { action: 'open_chat_requests', title: '🤝 View Requests' },
      { action: 'open_chat', title: '💬 Open Chat' }
    ];
  }
  if (type === 'chat' || type === 'chat_message' || type === 'chat_request_accepted') {
    return [
      { action: 'open_chat', title: '💬 Open Chat' }
    ];
  }
  if (type === 'market' || type === 'market_listing' || type === 'market_inquiry') {
    return [
      { action: 'open_market', title: '🛍️ Open Halal Suq' },
      { action: 'open_chat', title: '💬 Open Chat' }
    ];
  }
  if (
    type === 'noortalk' ||
    type === 'feed' ||
    type === 'feed_new_post' ||
    type === 'feed_new_story' ||
    type === 'feed_follow' ||
    type === 'feed_follow_back' ||
    type === 'feed_comment' ||
    type === 'feed_reply' ||
    type === 'post_like' ||
    type === 'story_like' ||
    type === 'story_comment' ||
    type === 'community'
  ) {
    return [
      { action: 'open_noortalk', title: '✨ Open NoorTalk' },
      { action: 'open_followers', title: '👥 Followers' }
    ];
  }
  return [];
}

function buildNotificationOptions(item, overrideBody, overrideTitle) {
  const type = item.type || 'system';
  const isPrayerType = type === 'athan' || type === 'prayer' || type === 'next_prayer';
  const prayerName = item.prayerName || item.prayer || (isPrayerType ? 'Prayer' : '');
  const prayerTime = item.prayerTime || item.displayTime || '';
  const imageUrl = item.thumbnailUrl || item.image || '';
  const options = {
    body: overrideBody || item.body || 'Reminder from Habibi Islamic Sanctuary',
    icon: APP_ICON,
    badge: APP_BADGE,
    tag: item.tag || `${type}-${item.videoId || item.id || Date.now()}`,
    vibrate: [500, 150, 500, 150, 450, 150],
    requireInteraction: false,
    renotify: true,
    silent: false,
    data: {
      actionUrl: item.actionUrl || '/#/prayers',
      prayerName,
      prayerTime,
      videoId: item.videoId || '',
      type
    },
    actions: getActionsForType(type)
  };
  if (imageUrl) {
    options.image = imageUrl;
  }
  return {
    title: overrideTitle || item.title || '🕌 Habibi Sanctuary',
    options
  };
}

function showAdhanNotification(prayerName, prayerTime, adhanVoice, tagOverride) {
  if (typeof self.Notification !== 'undefined' && self.Notification.permission !== 'granted') {
    return Promise.resolve();
  }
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
  const body = `The sacred call to prayer has begun (${adhanVoice}). Swipe away or tap Stop to dismiss.`;

  const options = {
    body,
    icon: APP_ICON,
    badge: APP_BADGE,
    tag: tagOverride || `athan-${prayerName}-${prayerTime}`,
    vibrate: [500, 150, 500, 150, 450, 150, 200, 100, 170, 50, 450, 150, 200, 100, 170, 50],
    requireInteraction: false,
    renotify: true,
    silent: false,
    data: {
      actionUrl: `/?athan=${encodeURIComponent(prayerName)}&time=${encodeURIComponent(prayerTime)}#/adhan`,
      prayerName,
      prayerTime,
      type: 'athan'
    },
    actions: getActionsForType('athan')
  };

  return self.registration.showNotification(title, options);
}

async function notifyClientsAdhanStop() {
  try {
    const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (let i = 0; i < windowClients.length; i++) {
      windowClients[i].postMessage({ type: 'ATHAN_STOP' });
    }
  } catch {}
}

async function notifyClientsAdhanDisable() {
  try {
    const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (let i = 0; i < windowClients.length; i++) {
      windowClients[i].postMessage({ type: 'ADHAN_DISABLE' });
    }
  } catch {}
}

function extractRoomIdFromUrl(actionUrl) {
  try {
    const s = String(actionUrl || '');
    const idx = s.indexOf('room=');
    if (idx < 0) return '';
    let sub = s.slice(idx + 5);
    const amp = sub.indexOf('&');
    if (amp >= 0) sub = sub.slice(0, amp);
    const hash = sub.indexOf('#');
    if (hash >= 0) sub = sub.slice(0, hash);
    return decodeURIComponent(sub).trim();
  } catch {
    return '';
  }
}

async function loadChatUnreadList() {
  try {
    const db = await openAlarmDB();
    const tx = db.transaction('scheduled_alarms', 'readonly');
    const store = tx.objectStore('scheduled_alarms');
    return await new Promise((resolve) => {
      const req = store.get(SW_CHAT_UNREAD_ID);
      req.onsuccess = () => resolve(Array.isArray(req.result?.items) ? req.result.items : []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

async function saveChatUnreadList(items) {
  try {
    const db = await openAlarmDB();
    const tx = db.transaction('scheduled_alarms', 'readwrite');
    tx.objectStore('scheduled_alarms').put({ id: SW_CHAT_UNREAD_ID, type: '__chat__', items: items.slice(-30) });
    await new Promise((res) => {
      tx.oncomplete = () => res(true);
      tx.onerror = () => res(false);
    });
  } catch {}
}

async function buildGroupedChatPush(data) {
  const roomId = extractRoomIdFromUrl(data.actionUrl);
  const senderLabel = String(data.title || 'Habibi Chat').replace(/[💬🤝]/g, '').trim() || 'Habibi Chat';
  const msgText = String(data.body || 'New message').trim().slice(0, 160);
  const roomKey = roomId || senderLabel.toLowerCase();
  const list = await loadChatUnreadList();
  list.push({ roomKey, roomId, sender: senderLabel, text: msgText, actionUrl: data.actionUrl || '/#/chat', ts: Date.now() });
  const trimmed = list.slice(-30);
  await saveChatUnreadList(trimmed);

  const distinctChats = new Set(trimmed.map((m) => m.roomKey));
  const chatCount = distinctChats.size;
  const totalCount = trimmed.length;
  const last = trimmed[totalCount - 1];
  const recentLines = trimmed.slice(-5).map((m) => (chatCount === 1 ? m.text : `${m.sender}: ${m.text}`));

  if (chatCount === 1) {
    return {
      title: totalCount === 1 ? last.sender : `${last.sender} (${totalCount} messages)`,
      body: recentLines.join('\n'),
      actionUrl: last.actionUrl || '/#/chat',
    };
  }
  return {
    title: `${totalCount} new messages from ${chatCount} chats`,
    body: recentLines.join('\n'),
    actionUrl: '/#/chat',
  };
}

async function notifyClientsAdhanAutoPlay(payload) {
  try {
    const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (let i = 0; i < windowClients.length; i++) {
      windowClients[i].postMessage({
        type: 'ATHAN_AUTO_PLAY',
        prayerName: payload.prayerName || 'Prayer',
        prayerTime: payload.prayerTime || '',
        adhanUrl: payload.adhanUrl || '',
        adhanId: payload.adhanId || ''
      });
    }
  } catch {}
}

// Schedule OS-level notification trigger if browser supports Notification Triggers API (TimestampTrigger)
async function scheduleNativeWebTrigger(item) {
  try {
    if (
      typeof self !== 'undefined' &&
      'Notification' in self &&
      'showTrigger' in Notification.prototype &&
      typeof self.TimestampTrigger === 'function'
    ) {
      const ts = new Date(item.time).getTime();
      if (!Number.isFinite(ts) || ts <= Date.now()) return false;

      let built;
      if (item.type === 'athan') {
        built = buildNotificationOptions(
          item,
          `The sacred call to prayer has begun (${item.adhanVoice || 'Makkah Al-Mukarramah'}).`,
          `🕌 Time for ${item.prayer} Prayer (${item.displayTime || ''})`
        );
      } else {
        built = buildNotificationOptions(item);
      }

      built.options.showTrigger = new self.TimestampTrigger(ts);
      await self.registration.showNotification(built.title, built.options);
      return true;
    }
  } catch (e) {
    console.warn('TimestampTrigger scheduling unavailable:', e);
  }
  return false;
}

async function recordSwNotificationShown(ts) {
  try {
    const db = await openAlarmDB();
    const tx = db.transaction('scheduled_alarms', 'readwrite');
    const store = tx.objectStore('scheduled_alarms');
    store.put({ id: SW_PACE_META_ID, type: '__meta__', lastShownAt: ts || Date.now() });
    await new Promise((res) => {
      tx.oncomplete = () => res(true);
      tx.onerror = () => res(false);
    });
  } catch {}
}

function scheduleNextSwPaceCheck(delayMs) {
  try {
    if (swPaceTimer) {
      clearTimeout(swPaceTimer);
      swPaceTimer = null;
    }
    const safeDelay = Math.max(1500, Math.min(delayMs, 12 * 60 * 60 * 1000));
    swPaceTimer = setTimeout(() => {
      swPaceTimer = null;
      void checkAndTriggerDueAlarms();
    }, safeDelay);
  } catch {}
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
      let lastShownAt = 0;
      const dueAlarms = [];

      alarms.forEach((item) => {
        if (!item) return;
        if (item.id === SW_PACE_META_ID) {
          lastShownAt = Number(item.lastShownAt) || 0;
          return;
        }
        const itemTime = new Date(item.time).getTime();
        if (!Number.isFinite(itemTime)) return;

        // Prune very old alarms (> 24 hours past)
        if (now - itemTime > 24 * 60 * 60 * 1000) {
          store.delete(item.id);
          return;
        }

        // Only fire alarms that are genuinely due right now (within 2 min) — never dump stale alerts on app reopen
        if (itemTime <= now && now - itemTime < 2 * 60 * 1000 && !item.triggered) {
          dueAlarms.push({ item, itemTime });
        } else if (itemTime <= now - 2 * 60 * 1000 && !item.triggered) {
          item.triggered = true;
          store.put(item);
        }
      });

      if (dueAlarms.length === 0) return;

      // Exact prayer Adhan first, then earliest scheduled time
      dueAlarms.sort((a, b) => {
        const ra = a.item.type === 'athan' ? 0 : 1;
        const rb = b.item.type === 'athan' ? 0 : 1;
        if (ra !== rb) return ra - rb;
        return a.itemTime - b.itemTime;
      });

      const nextEntry = dueAlarms[0];
      const nextItem = nextEntry.item;
      const isExactPrayer = nextItem.type === 'athan';
      const elapsed = now - lastShownAt;

      if (!isExactPrayer && lastShownAt > 0 && elapsed < SW_NOTIFICATION_PACE_MS) {
        // Wait until the 10-minute spacing window elapses before firing the next queued alert
        scheduleNextSwPaceCheck(SW_NOTIFICATION_PACE_MS - elapsed + 250);
        return;
      }

      // Fire ONLY ONE alarm right now, then wait 10 minutes for any remaining due alarms
      nextItem.triggered = true;
      store.put(nextItem);
      store.put({ id: SW_PACE_META_ID, type: '__meta__', lastShownAt: now });

      if (nextItem.type === 'athan') {
        showAdhanNotification(
          nextItem.prayer,
          nextItem.displayTime,
          nextItem.adhanVoice || 'Makkah Al-Mukarramah',
          nextItem.id
        );
        void notifyClientsAdhanAutoPlay({
          prayerName: nextItem.prayer,
          prayerTime: nextItem.displayTime,
          adhanUrl: nextItem.adhanUrl,
          adhanId: nextItem.adhanId
        });
      } else {
        const built = buildNotificationOptions(nextItem);
        self.registration.showNotification(built.title, built.options);
      }

      if (dueAlarms.length > 1) {
        scheduleNextSwPaceCheck(SW_NOTIFICATION_PACE_MS + 250);
      }
    };
  } catch (e) {
    console.warn('Check due alarms failed:', e);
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

function scheduleInMemoryFallbackTimers(dbItems) {
  dbItems.forEach((item) => {
    const delayMs = new Date(item.time).getTime() - Date.now();
    // Schedule OS TimestampTrigger when supported, and short-horizon setTimeout when within 12h
    scheduleNativeWebTrigger(item);
    if (delayMs > 0 && delayMs < 12 * 60 * 60 * 1000) {
      const timerId = setTimeout(() => {
        checkAndTriggerDueAlarms();
      }, delayMs + 250);
      scheduledTimers.push(timerId);
    }
  });
}

// Listen for messages from web application
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;

  if (data.type === 'CHECK_DUE_ALARMS') {
    event.waitUntil ? event.waitUntil(checkAndTriggerDueAlarms()) : checkAndTriggerDueAlarms();
    return;
  }

  if (data.type === 'SET_ACTIVE_CHAT') {
    activeChatState = {
      roomId: String(data.roomId || ''),
      peerUid: String(data.peerUid || ''),
      visible: Boolean(data.visible),
      updatedAt: Date.now(),
    };
    return;
  }

  if (data.type === 'CLEAR_CHAT_NOTIFS') {
    const targetRoom = String(data.roomId || '').trim();
    const work = loadChatUnreadList().then(async (list) => {
      const remaining = targetRoom ? list.filter((m) => m.roomId !== targetRoom && m.roomKey !== targetRoom) : [];
      await saveChatUnreadList(remaining);
      const openList = await self.registration.getNotifications({ tag: SW_CHAT_GROUP_TAG }).catch(() => []);
      if (remaining.length === 0) {
        openList.forEach((n) => { try { n.close(); } catch {} });
      }
    });
    if (event.waitUntil) event.waitUntil(work);
    return;
  }

  if (data.type === 'CANCEL_PRAYER_NOTIFICATIONS') {
    scheduledTimers.forEach((t) => clearTimeout(t));
    scheduledTimers = [];
    const work = Promise.all([
      replaceAlarmsByType('athan', []),
      replaceAlarmsByType('next_prayer', []),
      self.registration.getNotifications({ tag: undefined }).then((list) => {
        list.forEach((n) => {
          const t = n?.data?.type;
          if (t === 'athan' || t === 'prayer' || t === 'next_prayer') {
            try { n.close(); } catch {}
          }
        });
      }).catch(() => {})
    ]);
    if (event.waitUntil) event.waitUntil(work);
    return;
  }

  if (data.type === 'SCHEDULE_PRAYER_NOTIFICATIONS') {
    scheduledTimers.forEach((t) => clearTimeout(t));
    scheduledTimers = [];

    const schedule = data.schedule || [];
    const adhanVoice = data.adhanVoice || 'Makkah Al-Mukarramah';
    const defaultAdhanUrl = data.adhanUrl || '';
    const defaultAdhanId = data.adhanId || '';

    const dbItems = schedule.map((item) => ({
      id: item.id || `prayer-${item.prayer}-${new Date(item.time).getTime()}`,
      prayer: item.prayer,
      prayerName: item.prayer,
      prayerTime: item.displayTime,
      time: item.time,
      displayTime: item.displayTime,
      adhanVoice,
      adhanUrl: item.adhanUrl || defaultAdhanUrl,
      adhanId: item.adhanId || defaultAdhanId,
      type: 'athan',
      actionUrl: `/?athan=${encodeURIComponent(item.prayer)}&time=${encodeURIComponent(item.displayTime)}&autoplay=true#/adhan`,
      triggered: false
    }));

    replaceAlarmsByType('athan', dbItems).then(() => {
      scheduleInMemoryFallbackTimers(dbItems);
    });
    return;
  }

  if (data.type === 'SCHEDULE_NEXT_PRAYER_NOTIFICATIONS') {
    const schedule = data.schedule || [];
    const dbItems = schedule.map((item) => ({
      id: item.id || `next-prayer-${item.prayerName}-${new Date(item.time).getTime()}`,
      prayer: item.prayerName,
      prayerName: item.prayerName,
      prayerTime: item.prayerTime,
      time: item.time,
      title: item.title || `⏳ Next Prayer: ${item.prayerName} in 15 min (${item.prayerTime})`,
      body: item.body || `Prepare Wudu: ${item.prayerName} enters at ${item.prayerTime}.`,
      type: 'next_prayer',
      actionUrl: item.actionUrl || '/#/prayers',
      triggered: false
    }));

    replaceAlarmsByType('next_prayer', dbItems).then(() => {
      scheduleInMemoryFallbackTimers(dbItems);
    });
    return;
  }

  if (data.type === 'SCHEDULE_TAHAJJUD_NOTIFICATIONS') {
    const schedule = data.schedule || [];
    const dbItems = schedule.map((item) => ({
      id: `tahajjud-${new Date(item.time).getTime()}`,
      title: item.title || '🌌 Tahajjud & Qiyam Al-Layl',
      body: item.body || 'The Lord descends to the lowest heaven in the last third of the night. Stand in Qiyam.',
      time: item.time,
      type: 'tahajjud',
      actionUrl: item.actionUrl || '/#/resources',
      triggered: false
    }));
    replaceAlarmsByType('tahajjud', dbItems).then(() => {
      scheduleInMemoryFallbackTimers(dbItems);
    });
    return;
  }

  if (data.type === 'SCHEDULE_WHITEDAYS_NOTIFICATIONS') {
    const schedule = data.schedule || [];
    const dbItems = schedule.map((item) => ({
      id: `whitedays-${new Date(item.time).getTime()}`,
      title: item.title || '🌙 White Days Sunnah Fast',
      body: item.body || 'Reminder for Ayyam al-Beed Sunnah Fasting (13th, 14th, 15th of the lunar month).',
      time: item.time,
      type: 'whitedays',
      actionUrl: item.actionUrl || '/#/resources',
      triggered: false
    }));
    replaceAlarmsByType('whitedays', dbItems).then(() => {
      scheduleInMemoryFallbackTimers(dbItems);
    });
    return;
  }

  if (data.type === 'SCHEDULE_ISLAMIC_DAYS_NOTIFICATIONS') {
    const schedule = data.schedule || [];
    const dbItems = schedule.map((item) => ({
      id: item.id || `islamicdays-${new Date(item.time).getTime()}`,
      title: item.title || '☪️ Special Islamic Day Reminder',
      body: item.body || 'Reminder for a blessed occasion in the Islamic calendar.',
      time: item.time,
      type: 'islamicdays',
      actionUrl: item.actionUrl || '/#/resources?resId=calendar',
      triggered: false
    }));
    replaceAlarmsByType('islamicdays', dbItems).then(() => {
      scheduleInMemoryFallbackTimers(dbItems);
    });
    return;
  }

  if (data.type === 'SCHEDULE_ADHKAR_NOTIFICATIONS') {
    const schedule = data.schedule || [];
    const dbItems = schedule.map((item) => ({
      id: `adhkar-${new Date(item.time).getTime()}`,
      title: item.title || '📿 Daily Adhkar & Remembrance',
      body: item.body || 'Begin your remembrance of Allah.',
      time: item.time,
      type: 'adhkar',
      actionUrl: item.actionUrl || '/#/resources',
      triggered: false
    }));
    replaceAlarmsByType('adhkar', dbItems).then(() => {
      scheduleInMemoryFallbackTimers(dbItems);
    });
    return;
  }

  if (data.type === 'SCHEDULE_RAMADAN_NOTIFICATIONS') {
    const schedule = data.schedule || [];
    const dbItems = schedule.map((item) => ({
      id: item.id || `ramadan-${new Date(item.time).getTime()}`,
      title: item.title || '🌙 Ramadan Sanctuary Reminder',
      body: item.body || 'Stay mindful of Suhoor, Iftar, and night prayers.',
      time: item.time,
      type: 'ramadan',
      actionUrl: item.actionUrl || '/#/ramadan',
      triggered: false
    }));
    replaceAlarmsByType('ramadan', dbItems).then(() => {
      scheduleInMemoryFallbackTimers(dbItems);
    });
    return;
  }

  if (data.type === 'SCHEDULE_KHATAM_NOTIFICATIONS') {
    const schedule = data.schedule || [];
    const dbItems = schedule.map((item) => ({
      id: item.id || `khatam-daily-${new Date(item.time).getTime()}`,
      title: item.title || '📖 Daily Khatam Journey',
      body: item.body || 'Continue your Quran recitation and watch today’s Khatam Journey reflection.',
      time: item.time,
      type: 'khatam',
      actionUrl: item.actionUrl || '/#/khatam',
      triggered: false
    }));
    replaceAlarmsByType('khatam', dbItems).then(() => {
      scheduleInMemoryFallbackTimers(dbItems);
    });
    return;
  }

  if (data.type === 'SCHEDULE_PREMIUM_NOTIFICATIONS') {
    const schedule = data.schedule || [];
    const dbItems = schedule.map((item) => ({
      id: item.id || `premium-${new Date(item.time).getTime()}`,
      title: item.title || '👑 Sanctuary Pass Reminder',
      body: item.body || 'Activate or renew your Sanctuary Pass to unlock full Habibi Sanctuary features.',
      time: item.time,
      type: 'premium',
      actionUrl: item.actionUrl || '/#/premium',
      triggered: false
    }));
    replaceAlarmsByType('premium', dbItems).then(() => {
      scheduleInMemoryFallbackTimers(dbItems);
    });
    return;
  }

  if (data.type === 'SCHEDULE_NOORTALK_NOTIFICATIONS') {
    const schedule = data.schedule || [];
    const dbItems = schedule.map((item) => ({
      id: item.id || `noortalk-daily-${new Date(item.time).getTime()}`,
      title: item.title || '✨ NoorTalk Daily Updates',
      body: item.body || 'Check new reflections from the people you follow and connect with your followers.',
      time: item.time,
      type: 'feed',
      actionUrl: item.actionUrl || '/#/feed',
      triggered: false
    }));
    replaceAlarmsByType('feed', dbItems).then(() => {
      scheduleInMemoryFallbackTimers(dbItems);
    });
    return;
  }

  if (data.type === 'TEST_PRAYER_ALARM') {
    const delayMs = data.delayMs || 3000;
    const prayerName = data.prayerName || 'Asr';
    const prayerTime = data.prayerTime || '16:30';
    const adhanVoice = data.adhanVoice || 'Makkah Al-Mukarramah';

    setTimeout(() => {
      showAdhanNotification(prayerName, prayerTime, adhanVoice, `athan-test-${Date.now()}`);
      void notifyClientsAdhanAutoPlay({
        prayerName,
        prayerTime,
        adhanUrl: data.adhanUrl,
        adhanId: data.adhanId
      });
    }, delayMs);
    return;
  }

  if (data.type === 'TEST_CUSTOM_ALARM') {
    const delayMs = data.delayMs || 3000;
    const title = data.title || '🔔 Islamic Reminder Alarm';
    const body = data.body || 'Habibi Islamic Sanctuary reminder.';
    const tag = data.tag || `custom-${Date.now()}`;

    setTimeout(() => {
      self.registration.showNotification(title, {
        body,
        icon: APP_ICON,
        badge: APP_BADGE,
        vibrate: [500, 150, 500, 150, 400, 100],
        requireInteraction: true,
        renotify: true,
        tag,
        data: { actionUrl: data.actionUrl || '/#/notifications' }
      });
    }, delayMs);
    return;
  }

  if (data.type === 'SCHEDULE_GENERIC_ALARMS') {
    const alarms = Array.isArray(data.alarms) ? data.alarms : [];
    const byType = new Map();
    alarms.forEach((a) => {
      if (!a || !Number.isFinite(a.triggerAtMs)) return;
      const key = String(a.key || `alarm-${a.triggerAtMs}`);
      const type = String(a.swType || (key.includes('-') ? key.split('-')[0] : 'generic'));
      const item = {
        id: key,
        title: a.title || 'Habibi Sanctuary',
        body: a.body || 'Assalamu Alaikum — tap to open.',
        time: new Date(a.triggerAtMs).toISOString(),
        prayer: a.prayerName || '',
        prayerName: a.prayerName || '',
        prayerTime: a.prayerTime || '',
        displayTime: a.prayerTime || '',
        type: a.isExactPrayerAdhan ? 'athan' : type,
        actionUrl: a.actionUrl || '/#/notifications',
        triggered: false
      };
      if (!byType.has(item.type)) byType.set(item.type, []);
      byType.get(item.type).push(item);
    });
    const work = [];
    byType.forEach((items, t) => {
      work.push(
        replaceAlarmsByType(t, items).then(() => {
          scheduleInMemoryFallbackTimers(items);
        })
      );
    });
    if (event.waitUntil) event.waitUntil(Promise.all(work));
  }
});

// Push notification event for true locked-screen / closed-app cloud-triggered delivery
self.addEventListener('push', (event) => {
  let data = {
    title: '🕌 Habibi Sanctuary',
    body: 'New update from Habibi Islamic Sanctuary.',
    type: 'system',
    prayerName: '',
    prayerTime: '',
    videoId: '',
    thumbnailUrl: '',
    image: '',
    tag: '',
    actionUrl: '/#/notifications'
  };
  try {
    if (event.data) {
      data = { ...data, ...event.data.json() };
    }
  } catch (e) {
    if (event.data) {
      data.body = event.data.text();
    }
  }

  const notifType = data.type || 'system';
  const isPrayerType = notifType === 'athan' || notifType === 'prayer' || notifType === 'next_prayer';
  const isKhatamType = notifType === 'khatam' || notifType === 'khatam_video' || notifType === 'video';
  const prayerName = data.prayerName || (isPrayerType ? 'Prayer' : '');
  const prayerTime = data.prayerTime || '';
  const videoId = data.videoId || '';
  const postId = data.postId || '';
  const imageUrl = data.thumbnailUrl || data.image || '';

  const isPremiumType = notifType === 'premium';
  const isMarketType = notifType === 'market' || notifType === 'market_listing' || notifType === 'market_inquiry';
  const isFollowType = notifType === 'feed_follow' || notifType === 'feed_follow_back';
  const isChatRequestType = notifType === 'chat_request' || notifType === 'friend_request';
  const isChatType = notifType === 'chat' || notifType === 'chat_message' || notifType === 'chat_request_accepted';
  const isNoorTalkType =
    isFollowType ||
    notifType === 'noortalk' ||
    notifType === 'feed' ||
    notifType === 'feed_new_post' ||
    notifType === 'feed_new_story' ||
    notifType === 'feed_comment' ||
    notifType === 'feed_reply' ||
    notifType === 'post_like' ||
    notifType === 'story_like' ||
    notifType === 'story_comment';
  const fallbackActionUrl = isKhatamType
    ? (videoId ? `/#/khatam?video=${encodeURIComponent(videoId)}` : '/#/khatam')
    : isPremiumType
    ? '/#/premium'
    : isMarketType
    ? (notifType === 'market_inquiry' ? '/#/chat' : '/#/market')
    : isChatRequestType
    ? '/#/chat?tab=requests'
    : isChatType
    ? '/#/chat'
    : isFollowType
    ? '/#/feed?tab=followers'
    : isNoorTalkType
    ? (data.postId ? `/#/feed?post=${encodeURIComponent(data.postId)}` : '/#/feed')
    : (prayerName ? `/?athan=${encodeURIComponent(prayerName)}#/adhan` : '/#/notifications');
  const actionUrl = data.actionUrl || fallbackActionUrl;

  const incomingRoomId = extractRoomIdFromUrl(actionUrl);
  const incomingSenderId = String(data.excludeUserId || data.senderId || '');

  event.waitUntil(
    (async () => {
      // Suppress chat push notifications if the user is actively viewing that exact chat right now
      if (isChatType) {
        try {
          const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
          const hasFocusedVisible = clients.some((c) => c.visibilityState === 'visible' && c.focused);
          if (hasFocusedVisible && activeChatState.visible && Date.now() - activeChatState.updatedAt < 5 * 60 * 1000) {
            const matchesRoom = activeChatState.roomId && incomingRoomId && activeChatState.roomId === incomingRoomId;
            const matchesPeer = activeChatState.peerUid && (
              (incomingSenderId && activeChatState.peerUid === incomingSenderId) ||
              (incomingRoomId && incomingRoomId.startsWith('direct_') && incomingRoomId.includes(activeChatState.peerUid))
            );
            if (matchesRoom || matchesPeer) {
              return;
            }
          }
        } catch {}

        const grouped = await buildGroupedChatPush({ ...data, actionUrl });
        await self.registration.showNotification(grouped.title, {
          body: grouped.body,
          icon: APP_ICON,
          badge: APP_BADGE,
          vibrate: [200, 100, 200],
          tag: SW_CHAT_GROUP_TAG,
          requireInteraction: false,
          renotify: true,
          silent: false,
          data: {
            actionUrl: grouped.actionUrl,
            type: 'chat_group',
          },
          actions: getActionsForType('chat'),
        });
        await recordSwNotificationShown(Date.now());
        return;
      }

      const options = {
        body: data.body,
        icon: APP_ICON,
        badge: APP_BADGE,
        vibrate: [500, 150, 500, 150, 450, 150, 200, 100, 170, 50, 450, 150, 200, 100, 170, 50],
        tag: data.tag || `${notifType}-${videoId || postId || prayerName || Date.now()}`,
        requireInteraction: false,
        renotify: true,
        silent: false,
        data: {
          actionUrl,
          prayerName,
          prayerTime,
          videoId,
          postId,
          type: notifType
        },
        actions: getActionsForType(notifType === 'prayer' ? 'athan' : notifType)
      };

      if (imageUrl) {
        options.image = imageUrl;
      }

      await Promise.all([
        self.registration.showNotification(data.title, options),
        recordSwNotificationShown(Date.now()),
        (notifType === 'athan' || notifType === 'prayer')
          ? notifyClientsAdhanAutoPlay({
              prayerName: prayerName || 'Prayer',
              prayerTime,
              adhanUrl: data.adhanUrl,
              adhanId: data.adhanId
            })
          : Promise.resolve()
      ]);
    })()
  );
});

// Periodic & one-off background sync events
self.addEventListener('periodicsync', (event) => {
  event.waitUntil(checkAndTriggerDueAlarms());
});

self.addEventListener('sync', (event) => {
  event.waitUntil(checkAndTriggerDueAlarms());
});

// Rich notification click and action engagement handling for HashRouter
self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  const action = event.action;
  const data = notification.data || {};

  notification.close();

  if (action === 'stop_adhan' || action === 'disable_adhan') {
    event.waitUntil(
      Promise.all([
        action === 'disable_adhan' ? notifyClientsAdhanDisable() : notifyClientsAdhanStop(),
        self.registration.getNotifications({ tag: undefined }).then((list) => {
          list.forEach((n) => {
            const t = n?.data?.type;
            if (t === 'athan' || t === 'prayer' || t === 'next_prayer') {
              try { n.close(); } catch {}
            }
          });
        }).catch(() => {})
      ])
    );
    return;
  }

  if (data.type === 'chat_group') {
    void saveChatUnreadList([]);
  }

  const rawActionUrl = data.actionUrl || '/#/notifications';
  let targetPath = rawActionUrl;
  if (rawActionUrl.startsWith('/') && !rawActionUrl.startsWith('/#/') && !rawActionUrl.startsWith('/?')) {
    targetPath = `/#${rawActionUrl}`;
  } else if (rawActionUrl.startsWith('#/')) {
    targetPath = `/${rawActionUrl}`;
  }

  const prayerName = data.prayerName || 'Prayer';

  if (action === 'listen_athan') {
    targetPath = `/?athan=${encodeURIComponent(prayerName)}&autoplay=true#/adhan`;
  } else if (action === 'listen_adhkar') {
    if (rawActionUrl.includes('resId=adhkar')) {
      targetPath = rawActionUrl.includes('autoplay=')
        ? targetPath
        : `${targetPath}${targetPath.includes('?') ? '&' : '?'}autoplay=true`;
    } else {
      targetPath = '/#/resources?resId=adhkar&category=morning&autoplay=true';
    }
  } else if (action === 'open_duas') {
    targetPath = '/#/resources?resId=adhkar';
  } else if (action === 'open_ramadan') {
    targetPath = '/#/ramadan';
  } else if (action === 'open_qibla') {
    targetPath = '/#/qibla';
  } else if (action === 'mark_prayed') {
    targetPath = `/?claimed_prayer=${encodeURIComponent(prayerName)}&hasanat=5#/prayers`;
  } else if (action === 'open_tahajjud') {
    targetPath = '/#/resources?resId=adhkar&category=sleep';
  } else if (action === 'open_calendar' || action === 'open_fasting') {
    targetPath = '/#/resources?resId=calendar';
  } else if (action === 'open_quran') {
    targetPath = '/#/resources?resId=quran';
  } else if (action === 'watch_khatam') {
    targetPath = data.videoId ? `/#/khatam?video=${encodeURIComponent(data.videoId)}` : (rawActionUrl || '/#/khatam');
  } else if (action === 'open_khatam') {
    targetPath = '/#/khatam';
  } else if (action === 'open_premium') {
    targetPath = '/#/premium';
  } else if (action === 'open_noortalk') {
    targetPath = data.postId ? `/#/feed?post=${encodeURIComponent(data.postId)}` : (rawActionUrl && rawActionUrl.includes('/feed') ? targetPath : '/#/feed');
  } else if (action === 'open_followers') {
    targetPath = '/#/feed?tab=followers';
  } else if (action === 'open_chat_requests') {
    targetPath = '/#/chat?tab=requests';
  } else if (action === 'open_chat') {
    targetPath = '/#/chat';
  } else if (action === 'open_market') {
    targetPath = '/#/market';
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if ('focus' in client) {
          client.postMessage({
            type: 'ATHAN_NOTIFICATION_CLICKED',
            action,
            prayerName,
            targetPath,
            data: {
              ...data,
              title: notification.title,
              body: notification.body,
              actionUrl: targetPath
            }
          });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetPath);
      }
    })
  );
});

// Swiping/dismissing an Adhan notification stops any active in-app audio without opening the app
self.addEventListener('notificationclose', (event) => {
  const data = event.notification?.data || {};
  if (data.type === 'athan' || data.type === 'prayer' || data.type === 'next_prayer') {
    event.waitUntil(notifyClientsAdhanStop());
  } else if (data.type === 'chat_group' || event.notification?.tag === SW_CHAT_GROUP_TAG) {
    event.waitUntil(saveChatUnreadList([]));
  }
});
