import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Trash2,
  Clock,
  BookOpen,
  Sparkles,
  Users,
  Search,
  Check,
  CheckCheck,
  ChevronRight,
  Crown,
  Compass,
  ShoppingBag,
  Play,
  X,
  CircleDot,
  Volume2,
  SlidersHorizontal,
  Flame,
  Gift,
  HeartHandshake,
  RotateCcw
} from 'lucide-react';
import { notificationService, AppNotification } from '../services/notificationService';
import { navigateToNotificationTarget } from '../services/notificationNavigation';
import { NativeAudioBridge } from '../services/nativeAudioService';
import {
  androidNotificationCenter,
  type NotificationCenterCategory,
  type NotificationCenterPreferences,
} from '../services/androidNotificationCenter';

type NotificationFilter = 'all' | 'unread' | 'system' | 'community' | 'prayers' | 'market_khatam';

function formatRelativeTime(input: Date | string): string {
  const date = new Date(input);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export default function NotificationsView() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [filter, setFilter] = useState<NotificationFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [ncPrefs, setNcPrefs] = useState<NotificationCenterPreferences>(() =>
    androidNotificationCenter.getPreferences()
  );
  const [nativeReadiness, setNativeReadiness] = useState<{
    isNative: boolean;
    notificationGranted: boolean;
    exactAlarmsGranted: boolean;
    fullScreenIntentGranted: boolean;
    batteryOptimizationIgnored: boolean;
    fcmConfigured: boolean;
    fcmTokenPresent: boolean;
    savedAlarmsCount: number;
    hasSilentChannel: boolean;
    bridgeVersion: number;
    lastAlarmError: string;
    swRegistered: boolean;
    pushLastStatus: string;
  }>({
    isNative: false,
    notificationGranted: false,
    exactAlarmsGranted: true,
    fullScreenIntentGranted: true,
    batteryOptimizationIgnored: true,
    fcmConfigured: false,
    fcmTokenPresent: false,
    savedAlarmsCount: 0,
    hasSilentChannel: false,
    bridgeVersion: 0,
    lastAlarmError: '',
    swRegistered: false,
    pushLastStatus: '',
  });
  const [closedAppTestFeedback, setClosedAppTestFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [cleaningLegacy, setCleaningLegacy] = useState(false);
  const [dailyToggles, setDailyToggles] = useState<{
    khatam: boolean;
    premium: boolean;
    noortalk: boolean;
    jumuah: boolean;
    quran: boolean;
    hadith: boolean;
    sunnahfast: boolean;
    rewards: boolean;
    inactivity: boolean;
  }>(() => notificationService.getCategoryReminderSettings());
  const [worshipToggles, setWorshipToggles] = useState<{
    prayers: boolean;
    tahajjud: boolean;
    adhkar: boolean;
    whitedays: boolean;
  }>(() => {
    const readEnabled = (key: string, field = 'enabled') => {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return true;
        return JSON.parse(raw)?.[field] !== false;
      } catch {
        return true;
      }
    };
    return {
      prayers: readEnabled('prayer-reminders', 'Global'),
      tahajjud: readEnabled('tahajjud-reminder-settings', 'enabled'),
      adhkar: readEnabled('adhkar-reminder-settings', 'enabled'),
      whitedays: readEnabled('whitedays-reminder-settings', 'enabled'),
    };
  });
  const [prayerFlags, setPrayerFlags] = useState<Record<string, boolean>>(() => {
    const defaults: Record<string, boolean> = {
      Global: true,
      Fajr: true,
      Dhuhr: true,
      Asr: true,
      Maghrib: true,
      Isha: true,
      Adhan: true,
    };
    try {
      const raw = localStorage.getItem('prayer-reminders');
      if (raw) return { ...defaults, ...JSON.parse(raw) };
    } catch {}
    return defaults;
  });
  const [savedTimings, setSavedTimings] = useState<Record<string, string>>(() =>
    notificationService.getSavedPrayerTimings()
  );

  const handleToggleSinglePrayer = async (key: 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha' | 'Adhan') => {
    const nextFlags = { ...prayerFlags, [key]: !prayerFlags[key] };
    setPrayerFlags(nextFlags);
    try {
      localStorage.setItem('prayer-reminders', JSON.stringify(nextFlags));
    } catch {}
    if (nextFlags[key]) {
      await notificationService.requestPermission();
    }
    notificationService.persistPrayerConfigNatively(savedTimings);
    await notificationService.schedulePrayerNotifications(savedTimings);
    await refreshNativeReadiness();
  };

  const handleToggleDailyCategory = async (
    category: 'khatam' | 'premium' | 'noortalk' | 'jumuah' | 'quran' | 'hadith' | 'sunnahfast' | 'rewards' | 'inactivity'
  ) => {
    const nextValue = !dailyToggles[category];
    setDailyToggles((prev) => ({ ...prev, [category]: nextValue }));
    await notificationService.setCategoryReminderEnabled(category, nextValue);
    await refreshNativeReadiness();
  };

  const handleToggleWorshipCategory = async (category: 'prayers' | 'tahajjud' | 'adhkar' | 'whitedays') => {
    const nextValue = !worshipToggles[category];
    setWorshipToggles((prev) => ({ ...prev, [category]: nextValue }));
    try {
      if (category === 'prayers') {
        const cur = JSON.parse(localStorage.getItem('prayer-reminders') || '{"Global":true,"Fajr":true,"Dhuhr":true,"Asr":true,"Maghrib":true,"Isha":true,"Adhan":true}');
        localStorage.setItem('prayer-reminders', JSON.stringify({ ...cur, Global: nextValue, Adhan: nextValue || cur.Adhan }));
      } else if (category === 'tahajjud') {
        const cur = JSON.parse(localStorage.getItem('tahajjud-reminder-settings') || '{"enabled":true,"offset":"last_third"}');
        localStorage.setItem('tahajjud-reminder-settings', JSON.stringify({ ...cur, enabled: nextValue }));
      } else if (category === 'adhkar') {
        const cur = JSON.parse(localStorage.getItem('adhkar-reminder-settings') || '{"enabled":true,"morning":true,"evening":true,"bedtime":true,"sound":true}');
        localStorage.setItem('adhkar-reminder-settings', JSON.stringify({ ...cur, enabled: nextValue }));
      } else if (category === 'whitedays') {
        const cur = JSON.parse(localStorage.getItem('whitedays-reminder-settings') || '{"enabled":true}');
        localStorage.setItem('whitedays-reminder-settings', JSON.stringify({ ...cur, enabled: nextValue }));
      }
    } catch {}
    if (nextValue) {
      await notificationService.requestPermission();
    }
    await notificationService.setCategoryReminderEnabled(category, nextValue);
    await refreshNativeReadiness();
  };

  const refreshNativeReadiness = async () => {
    const status = await notificationService.getNativeBackgroundReadiness();
    const isNative = status.platform === 'android' || status.platform === 'ios';
    const hasSilentChannel = Object.values(status.channels || {}).some((c) => c?.blocked || c?.importance === 0);
    setNativeReadiness({
      isNative,
      notificationGranted: status.notificationsEnabled,
      exactAlarmsGranted: status.exactAlarmsGranted,
      fullScreenIntentGranted: status.fullScreenIntentGranted,
      batteryOptimizationIgnored: status.batteryUnrestricted,
      fcmConfigured: status.fcmConfigured,
      fcmTokenPresent: status.fcmTokenPresent,
      savedAlarmsCount: status.savedAlarmsCount,
      hasSilentChannel,
      bridgeVersion: Number(status.bridgeVersion || 0),
      lastAlarmError: status.lastAlarmError || status.pushLastError || '',
      swRegistered: Boolean(status.swRegistered),
      pushLastStatus: status.pushLastStatus || '',
    });
    if (isNative) {
      setPermissionStatus(status.notificationsEnabled ? 'granted' : 'denied');
    } else if (typeof Notification !== 'undefined') {
      setPermissionStatus(Notification.permission);
    }
  };

  const refreshNotifications = () => {
    const list = notificationService.getNotifications();
    const sorted = [...list].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    setNotifications(sorted);
  };

  const handleRequestPermission = async () => {
    const granted = await notificationService.requestPermission();
    setPermissionStatus(granted ? 'granted' : 'denied');
    await refreshNativeReadiness();
  };

  useEffect(() => {
    refreshNotifications();
    setSavedTimings(notificationService.getSavedPrayerTimings());
    void refreshNativeReadiness();
    const handleUpdate = () => refreshNotifications();
    const handleFocus = () => void refreshNativeReadiness();
    window.addEventListener('notification_received', handleUpdate);
    window.addEventListener('notifications_updated', handleUpdate);
    window.addEventListener('notification_updated', handleUpdate);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('notification_received', handleUpdate);
      window.removeEventListener('notifications_updated', handleUpdate);
      window.removeEventListener('notification_updated', handleUpdate);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  const isPremiumNotification = (n: AppNotification) =>
    n.type === 'premium' ||
    n.actionUrl === '/premium' ||
    n.actionUrl === '/#/premium' ||
    (n.type === 'system' &&
      /premium|subscription|trial|soon getting done|half|pass/i.test(`${n.title} ${n.body}`));

  const getCategoryGroup = (n: AppNotification): 'system' | 'community' | 'prayers' | 'market_khatam' => {
    if (n.type === 'community' || n.type === 'feed') return 'community';
    if (
      n.type === 'prayer' ||
      n.type === 'prayers' ||
      n.type === 'tahajjud' ||
      n.type === 'whitedays' ||
      n.type === 'adhkar' ||
      n.type === 'islamicdays' ||
      n.type === 'ramadan'
    ) {
      return 'prayers';
    }
    if (n.type === 'market' || n.type === 'khatam' || n.type === 'video') return 'market_khatam';
    return 'system';
  };

  const getCategoryLabel = (n: AppNotification) => {
    if (isPremiumNotification(n)) return 'System · Premium';
    switch (n.type) {
      case 'community':
        return 'Community';
      case 'feed':
        return 'Community · NoorTalk';
      case 'market':
        return 'Community · Market';
      case 'khatam':
      case 'video':
        return 'System · Khatam';
      case 'adhkar':
        return 'System · Adhkar';
      case 'whitedays':
      case 'islamicdays':
        return 'System · Fasting & Days';
      case 'prayer':
      case 'prayers':
      case 'tahajjud':
      case 'ramadan':
        return 'System · Ibadah';
      case 'hadith':
        return 'System · Hadith';
      case 'streak':
        return 'Engagement · Streak';
      case 'reward':
        return 'Engagement · Reward';
      case 'engagement':
        return 'Engagement · Daily';
      default:
        return 'System';
    }
  };

  const getTypeIcon = (n: AppNotification) => {
    if (isPremiumNotification(n)) return <Crown size={18} />;
    switch (n.type) {
      case 'feed':
        return <Compass size={18} />;
      case 'market':
        return <ShoppingBag size={18} />;
      case 'khatam':
      case 'video':
        return <Play size={18} />;
      case 'adhkar':
        return <Sparkles size={18} />;
      case 'prayer':
      case 'prayers':
      case 'tahajjud':
      case 'whitedays':
      case 'islamicdays':
      case 'ramadan':
        return <Clock size={18} />;
      case 'hadith':
        return <BookOpen size={18} />;
      case 'streak':
        return <Flame size={18} />;
      case 'reward':
        return <Gift size={18} />;
      case 'engagement':
        return <HeartHandshake size={18} />;
      case 'community':
        return <Users size={18} />;
      case 'system':
        return <Sparkles size={18} />;
      default:
        return <Bell size={18} />;
    }
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const systemCount = useMemo(
    () => notifications.filter((n) => getCategoryGroup(n) === 'system' || getCategoryGroup(n) === 'prayers').length,
    [notifications]
  );

  const communityCount = useMemo(
    () => notifications.filter((n) => getCategoryGroup(n) === 'community').length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notifications.filter((n) => {
      const matchesSearch =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        getCategoryLabel(n).toLowerCase().includes(q);

      const group = getCategoryGroup(n);
      const matchesFilter =
        filter === 'all' ||
        (filter === 'unread' && !n.read) ||
        (filter === 'system' && (group === 'system' || group === 'prayers' || n.type === 'khatam' || n.type === 'video')) ||
        (filter === 'community' && (group === 'community' || n.type === 'market')) ||
        (filter === 'prayers' && group === 'prayers') ||
        (filter === 'market_khatam' && group === 'market_khatam');

      return matchesSearch && matchesFilter;
    });
  }, [notifications, searchQuery, filter]);

  const handleNotificationClick = (n: AppNotification) => {
    if (!n.read) {
      notificationService.markAsRead(n.id);
    }
    navigateToNotificationTarget(navigate, n);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-24 px-2 sm:px-4">
      {/* Compact Header & Bulk Actions */}
      <header className="rounded-3xl bg-gradient-to-br from-brand-sidebar/90 via-[#081b28]/85 to-brand-depth/95 border border-white/10 p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Notifications
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 font-medium tabular-nums">
            <span>{unreadCount} unread</span>
            <span aria-hidden="true" className="mx-2 text-slate-600">·</span>
            <span>{notifications.length} total alerts</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              const res = await notificationService.triggerTestLockScreenDetailed();
              await refreshNativeReadiness();
              if (res.ok) {
                setClosedAppTestFeedback({
                  text: `Alert sent via ${res.method === 'android_native' ? 'Android Native' : res.method === 'service_worker' ? 'Service Worker' : 'Browser'}! Check your notification tray.`,
                });
                setTimeout(() => setClosedAppTestFeedback(null), 7000);
              } else {
                setClosedAppTestFeedback({
                  text: res.reason || 'System notification was blocked. Check app/browser notification settings.',
                  isError: true,
                });
                setTimeout(() => setClosedAppTestFeedback(null), 10000);
              }
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white/5 border border-brand-primary/35 text-brand-primary hover:bg-brand-primary/15 font-semibold text-xs sm:text-sm transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Volume2 size={15} />
            <span>Test Loud Alert</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              const ok = await notificationService.triggerTestClosedAppLoudNotification(5);
              await refreshNativeReadiness();
              if (ok) {
                setClosedAppTestFeedback({
                  text: nativeReadiness.isNative
                    ? 'Scheduled! Lock your phone or close the app now — a loud Android alarm will ring in 5 seconds.'
                    : 'Scheduled! A browser/service-worker alert will fire in 5 seconds.',
                });
                setTimeout(() => setClosedAppTestFeedback(null), 8000);
              } else {
                setClosedAppTestFeedback({
                  text: nativeReadiness.lastAlarmError || 'Notifications are blocked on this device. Tap "Allow Alerts" or open Settings to enable them.',
                  isError: true,
                });
                setTimeout(() => setClosedAppTestFeedback(null), 9000);
              }
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/25 font-semibold text-xs sm:text-sm transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Bell size={15} />
            <span>Test Closed-App (5s)</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              const ok = await notificationService.triggerTestEngagementNotification(0);
              await refreshNativeReadiness();
              setClosedAppTestFeedback(
                ok
                  ? { text: 'Sent a sample Jumu’ah & Surah Al-Kahf engagement alert with quick action button.' }
                  : { text: 'Saved in your in-app inbox. Allow device alerts above to display it on your lock screen.', isError: true }
              );
              setTimeout(() => setClosedAppTestFeedback(null), 7000);
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-200 hover:bg-amber-500/25 font-semibold text-xs sm:text-sm transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Flame size={15} />
            <span>Test Engagement</span>
          </button>
          <button
            type="button"
            disabled={cleaningLegacy}
            onClick={async () => {
              setCleaningLegacy(true);
              try {
                const res = await notificationService.resetAndCleanLegacyNotifications();
                await refreshNativeReadiness();
                setClosedAppTestFeedback({ text: res.message, isError: !res.success });
                setTimeout(() => setClosedAppTestFeedback(null), 9000);
              } finally {
                setCleaningLegacy(false);
              }
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/5 border border-white/15 text-slate-200 hover:bg-white/10 disabled:opacity-60 font-semibold text-xs sm:text-sm transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw size={14} className={cleaningLegacy ? 'animate-spin' : ''} />
            <span>{cleaningLegacy ? 'Cleaning...' : 'Clean Old Alerts'}</span>
          </button>
          {nativeReadiness.isNative && (
            <button
              type="button"
              onClick={() => NativeAudioBridge.openAppNotificationSettings()}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/5 border border-white/15 text-slate-200 hover:bg-white/10 font-semibold text-xs sm:text-sm transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal size={14} />
              <span>Sound Settings</span>
            </button>
          )}
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => notificationService.markAllAsRead()}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-brand-primary text-brand-depth font-semibold text-xs sm:text-sm hover:brightness-110 active:scale-[0.98] transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <CheckCheck size={16} />
              <span>Mark All Read</span>
            </button>
          )}
          {notifications.length > 0 && (
            <button
              type="button"
              onClick={() => notificationService.clearAll()}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:text-rose-400 hover:border-rose-500/30 font-medium text-xs sm:text-sm transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 size={15} />
              <span>Clear History</span>
            </button>
          )}
        </div>
      </header>

      {closedAppTestFeedback && (
        <div
          className={`px-4 py-3 rounded-2xl text-xs sm:text-sm font-medium flex items-center justify-between gap-3 border ${
            closedAppTestFeedback.isError
              ? 'bg-rose-500/15 border-rose-400/35 text-rose-100'
              : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-100'
          }`}
        >
          <span>{closedAppTestFeedback.text}</span>
          <button
            type="button"
            onClick={() => setClosedAppTestFeedback(null)}
            className="text-current opacity-80 hover:opacity-100 p-1"
            aria-label="Dismiss message"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Permission Request Strip (Web & Native Android APK) */}
      {(nativeReadiness.isNative ? !nativeReadiness.notificationGranted : typeof Notification !== 'undefined' && permissionStatus !== 'granted') && (
        <div className="bg-amber-500/10 border border-amber-500/25 px-4 py-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-amber-200 font-medium">
            Enable notifications so prayer calls, upcoming alerts, and community updates appear even when locked or closed.
          </p>
          <button
            type="button"
            onClick={handleRequestPermission}
            className="min-h-[44px] px-4 py-2 bg-amber-400 text-slate-950 font-semibold text-xs rounded-xl hover:brightness-105 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            Allow Alerts
          </button>
        </div>
      )}

      {/* Unified Android Notification Center (Chat, Adhan, Tahajjud, NoorTalk, Market) */}
      <section className="rounded-3xl bg-brand-sidebar/70 border border-brand-border p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-app-text flex items-center gap-2">
              <Bell size={16} className="text-brand-primary" />
              <span>Android Notification Center</span>
            </h3>
            <p className="text-[11px] sm:text-xs text-app-text-muted mt-0.5">
              Unified channel routing inside the app, outside the app, and when closed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => NativeAudioBridge.openAppNotificationSettings()}
            className="text-xs font-semibold text-brand-primary hover:underline self-start sm:self-auto cursor-pointer whitespace-nowrap"
          >
            Android Settings
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {([
            { id: 'chat', label: 'Chat', desc: 'Grouped messages' },
            { id: 'adhan', label: 'Adhan', desc: 'Offline alarm' },
            { id: 'tahajjud', label: 'Tahajjud', desc: 'Last-third alarm' },
            { id: 'noortalk', label: 'NoorTalk', desc: 'Feed & replies' },
            { id: 'market', label: 'Market', desc: 'Orders & Seller Hub' },
          ] as Array<{ id: NotificationCenterCategory; label: string; desc: string }>).map((ch) => {
            const on = ncPrefs[ch.id] !== false;
            return (
              <div
                key={ch.id}
                className={`rounded-2xl border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                  on
                    ? 'bg-brand-primary/8 border-brand-primary/30'
                    : 'bg-brand-depth/50 border-brand-border opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-app-text truncate">{ch.label}</p>
                    <p className="text-[10px] text-app-text-dim truncate">{ch.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-label={`Toggle ${ch.label} notifications`}
                    onClick={() => {
                      const next = !on;
                      androidNotificationCenter.setCategoryEnabled(ch.id, next);
                      setNcPrefs(androidNotificationCenter.getPreferences());
                    }}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors cursor-pointer shrink-0 ${
                      on
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                        : 'bg-white/5 text-app-text-dim border-brand-border'
                    }`}
                  >
                    {on ? 'On' : 'Off'}
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const ok = androidNotificationCenter.triggerTest(ch.id, 0);
                      notificationService.syncFromAndroidNotificationCenter();
                      setClosedAppTestFeedback(
                        ok
                          ? { text: `${ch.label} test sent to Notification Center.` }
                          : { text: `Could not post ${ch.label} test. Check Android notification permission.`, isError: true }
                      );
                      setTimeout(() => setClosedAppTestFeedback(null), 5000);
                    }}
                    className="flex-1 py-1.5 rounded-lg bg-brand-depth hover:bg-brand-hover border border-brand-border text-[10px] font-semibold text-app-text transition-colors cursor-pointer"
                  >
                    Test
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const ok = androidNotificationCenter.triggerTest(ch.id, 8);
                      setClosedAppTestFeedback(
                        ok
                          ? { text: `${ch.label} closed-app test armed (8s). Lock or close the app now.` }
                          : { text: `Could not arm ${ch.label} closed-app test.`, isError: true }
                      );
                      setTimeout(() => setClosedAppTestFeedback(null), 8000);
                    }}
                    className="px-2 py-1.5 rounded-lg bg-brand-primary/15 hover:bg-brand-primary/25 border border-brand-primary/30 text-[10px] font-semibold text-brand-primary transition-colors cursor-pointer whitespace-nowrap"
                    title={`Test ${ch.label} after 8 seconds with app closed`}
                  >
                    8s
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Prayer Adhan Focus Card (Top Priority — 100% Offline) */}
      <section className="rounded-3xl bg-gradient-to-br from-emerald-950/60 via-[#09212c]/90 to-brand-depth/95 border border-emerald-400/25 p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Volume2 size={18} className="text-emerald-300" />
              <h3 className="text-base sm:text-lg font-bold text-white">Prayer Adhan Alarms</h3>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                100% Offline
              </span>
            </div>
            <p className="text-xs text-slate-300">
              All 5 daily Adhans &amp; 15-minute reminders are armed 14 days ahead using your bundled Adhan sound — works with no internet, locked screen, or after phone reboot.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                const ok = await notificationService.triggerTestClosedAppAthan(5, 'Fajr');
                await refreshNativeReadiness();
                setClosedAppTestFeedback(
                  ok
                    ? { text: 'Prayer Adhan alarm armed! Lock your phone now — full Fajr Adhan will sound in 5 seconds (tap Stop Adhan to silence).' }
                    : { text: nativeReadiness.lastAlarmError || 'Could not schedule Adhan test. Check Exact Alarms & Notifications permissions.', isError: true }
                );
                setTimeout(() => setClosedAppTestFeedback(null), 9000);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-400 text-slate-950 hover:brightness-105 active:scale-[0.98] font-bold text-xs sm:text-sm transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Volume2 size={15} />
              <span>Test Adhan Alarm (5s)</span>
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(prayerFlags.Adhan)}
              onClick={() => void handleToggleSinglePrayer('Adhan')}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                prayerFlags.Adhan
                  ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-100'
                  : 'bg-white/5 border-white/15 text-slate-400 hover:text-white'
              }`}
            >
              Adhan Sound: {prayerFlags.Adhan ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {(['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const).map((prayer) => {
            const enabled = prayerFlags[prayer] !== false && worshipToggles.prayers;
            const rawTime = savedTimings[prayer] || savedTimings[prayer.toLowerCase()] || '';
            const formatted = (() => {
              const m = String(rawTime).match(/(\d{1,2}):(\d{2})/);
              if (!m) return 'Auto';
              const h = Number(m[1]);
              const min = m[2];
              const suffix = h >= 12 ? 'PM' : 'AM';
              const h12 = h % 12 === 0 ? 12 : h % 12;
              return `${h12}:${min} ${suffix}`;
            })();
            return (
              <button
                key={prayer}
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() => void handleToggleSinglePrayer(prayer)}
                className={`rounded-2xl p-3 border text-left transition-all cursor-pointer ${
                  enabled
                    ? 'bg-emerald-500/15 border-emerald-400/35 text-white hover:bg-emerald-500/20'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold">{prayer}</span>
                  <span
                    className={`w-2 h-2 rounded-full ${enabled ? 'bg-emerald-400' : 'bg-slate-600'}`}
                    aria-hidden="true"
                  />
                </div>
                <div className="text-sm font-mono font-semibold tabular-nums mt-1">
                  {formatted}
                </div>
                <div className={`text-[10px] font-medium mt-0.5 ${enabled ? 'text-emerald-300' : 'text-slate-500'}`}>
                  {enabled ? 'Adhan Armed' : 'Muted'}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Native Android APK/AAB Notification Health & Permission Fix Strip */}
      {nativeReadiness.isNative && (
        !nativeReadiness.exactAlarmsGranted ||
        !nativeReadiness.fullScreenIntentGranted ||
        !nativeReadiness.batteryOptimizationIgnored ||
        nativeReadiness.hasSilentChannel
      ) && (
        <div className="bg-emerald-500/10 border border-emerald-500/25 px-4 py-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-emerald-100 font-medium">
            {nativeReadiness.hasSilentChannel
              ? 'One or more notification channels are muted in Android Settings. Open Sound Settings to restore pop-up alerts.'
              : 'Enable exact alarms, full-screen Adhan wake, and unrestricted battery so Prayer Adhan, Tahajjud, and daily reminders fire reliably even when closed.'}
          </p>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {nativeReadiness.hasSilentChannel && (
              <button
                type="button"
                onClick={() => NativeAudioBridge.openAppNotificationSettings()}
                className="min-h-[44px] px-4 py-2 bg-amber-400 text-slate-950 font-semibold text-xs rounded-xl hover:brightness-105 transition-all cursor-pointer whitespace-nowrap"
              >
                Fix Channel Sound
              </button>
            )}
            {!nativeReadiness.exactAlarmsGranted && (
              <button
                type="button"
                onClick={() => {
                  notificationService.openExactAlarmSettings();
                  setTimeout(() => void refreshNativeReadiness(), 1000);
                }}
                className="min-h-[44px] px-4 py-2 bg-emerald-400 text-slate-950 font-semibold text-xs rounded-xl hover:brightness-105 transition-all cursor-pointer whitespace-nowrap"
              >
                Allow Exact Alarms
              </button>
            )}
            {!nativeReadiness.fullScreenIntentGranted && (
              <button
                type="button"
                onClick={() => {
                  notificationService.openFullScreenIntentSettings();
                  setTimeout(() => void refreshNativeReadiness(), 1000);
                }}
                className="min-h-[44px] px-4 py-2 bg-teal-400 text-slate-950 font-semibold text-xs rounded-xl hover:brightness-105 transition-all cursor-pointer whitespace-nowrap"
              >
                Allow Lock-Screen Adhan
              </button>
            )}
            {!nativeReadiness.batteryOptimizationIgnored && (
              <button
                type="button"
                onClick={() => {
                  notificationService.requestBatteryOptimizationExemption();
                  setTimeout(() => void refreshNativeReadiness(), 1000);
                }}
                className="min-h-[44px] px-4 py-2 bg-white/10 border border-emerald-400/35 text-emerald-200 font-semibold text-xs rounded-xl hover:bg-white/15 transition-all cursor-pointer whitespace-nowrap"
              >
                Unrestricted Battery
              </button>
            )}
          </div>
        </div>
      )}

      {nativeReadiness.isNative ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-[11px] text-slate-300">
            <span className="tabular-nums">
              Android alarms armed: <strong className="text-white">{nativeReadiness.savedAlarmsCount}</strong>
              {nativeReadiness.bridgeVersion >= 2 ? ' · Engine v2' : ' · Rebuild APK for Engine v2'}
            </span>
            <span className="tabular-nums text-slate-400">
              Alerts: {nativeReadiness.notificationGranted ? 'On' : 'Off'} · Exact: {nativeReadiness.exactAlarmsGranted ? 'On' : 'Off'} · Lock-Screen: {nativeReadiness.fullScreenIntentGranted ? 'On' : 'Off'} · Battery: {nativeReadiness.batteryOptimizationIgnored ? 'Unrestricted' : 'Optimized'}
            </span>
          </div>
          {nativeReadiness.lastAlarmError && (
            <div className="px-4 py-2.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-[11px] text-rose-100 leading-relaxed">
              Last alert issue: {nativeReadiness.lastAlarmError}
            </div>
          )}
          {nativeReadiness.bridgeVersion < 2 && (
            <div className="px-4 py-2.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-[11px] text-amber-100 leading-relaxed">
              This installed APK is running an older native bridge. Rebuild and reinstall the APK/AAB in Android Studio after syncing to activate the fixed notification engine.
            </div>
          )}
          {!nativeReadiness.fcmConfigured && (
            <div className="px-4 py-2.5 rounded-2xl bg-sky-500/10 border border-sky-500/25 text-[11px] text-sky-100 leading-relaxed">
              On-device Prayer Adhan, Tahajjud, Ramadan, Adhkar, White Days, Khatam, NoorTalk, and multi-day “We miss you” alarms run offline via Android AlarmManager (no Firebase needed). Remote killed-app chat pushes are not bundled yet because Firebase Messaging (<code className="text-white">google-services.json</code> + <code className="text-white">firebase-messaging</code> SDK) has not been added to <code className="text-white">android/app/</code>.
            </div>
          )}
        </div>
      ) : (
        <div className="px-4 py-2.5 rounded-2xl bg-white/[0.03] border border-white/10 text-[11px] text-slate-300 flex flex-wrap items-center justify-between gap-2">
          <span>
            Mode: <strong className="text-white">Web / Browser</strong> · Permission:{' '}
            <strong className={permissionStatus === 'granted' ? 'text-emerald-300' : permissionStatus === 'denied' ? 'text-rose-300' : 'text-amber-300'}>
              {permissionStatus}
            </strong>{' '}
            · Service Worker: <strong className="text-white">{nativeReadiness.swRegistered ? 'Active' : 'Loading'}</strong>
          </span>
          {nativeReadiness.lastAlarmError && (
            <span className="text-rose-300">{nativeReadiness.lastAlarmError}</span>
          )}
        </div>
      )}

      {/* Daily Priority & Lock-Screen Alert Controls */}
      <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-3">
        <div className="min-w-0">
          <h3 className="text-xs sm:text-sm font-bold text-white">Offline Daily Alerts &amp; Engagement</h3>
          <p className="text-[11px] text-slate-400">
            Prayer &amp; Athan, Tahajjud, Adhkar, Hadith, Dhikr, Gratitude, Sunnah Mon/Thu Fasting, White Days, Friday Jumu’ah, Daily Ayah &amp; Streak, Gifts, and Return Nudges run 100% offline with zero internet required and auto-renew automatically.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'prayers', label: 'Prayer & Athan', icon: Bell, kind: 'worship' },
              { id: 'tahajjud', label: 'Tahajjud', icon: Clock, kind: 'worship' },
              { id: 'adhkar', label: 'Morning & Evening', icon: Sparkles, kind: 'worship' },
              { id: 'hadith', label: 'Hadith & Dhikr (Offline)', icon: BookOpen, kind: 'daily' },
              { id: 'sunnahfast', label: 'Sunnah Fast (Mon/Thu)', icon: Clock, kind: 'daily' },
              { id: 'whitedays', label: 'White Days', icon: Sparkles, kind: 'worship' },
              { id: 'jumuah', label: "Friday Jumu'ah", icon: BookOpen, kind: 'daily' },
              { id: 'quran', label: 'Daily Ayah & Streak', icon: Flame, kind: 'daily' },
              { id: 'rewards', label: 'Daily Gift & Recap', icon: Gift, kind: 'daily' },
              { id: 'khatam', label: 'Khatam', icon: Play, kind: 'daily' },
              { id: 'noortalk', label: 'NoorTalk', icon: Users, kind: 'daily' },
              { id: 'inactivity', label: 'Return Nudges', icon: HeartHandshake, kind: 'daily' },
              { id: 'premium', label: 'Premium', icon: Crown, kind: 'daily' },
            ] as const
          ).map(({ id, label, icon: Icon, kind }) => {
            const active =
              kind === 'worship'
                ? worshipToggles[id as keyof typeof worshipToggles]
                : dailyToggles[id as keyof typeof dailyToggles];
            return (
              <button
                key={id}
                type="button"
                role="switch"
                aria-checked={active}
                onClick={() =>
                  kind === 'worship'
                    ? void handleToggleWorshipCategory(id as keyof typeof worshipToggles)
                    : void handleToggleDailyCategory(id as keyof typeof dailyToggles)
                }
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-brand-primary/15 border-brand-primary/45 text-brand-primary'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <Icon size={13} />
                <span>{label}</span>
                <span className={`text-[10px] font-bold uppercase ${active ? 'text-emerald-300' : 'text-slate-500'}`}>
                  {active ? 'On' : 'Off'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Category Tabs */}
      <div className="space-y-3">
        <div className="relative">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            size={16}
          />
          <input
            type="text"
            placeholder="Search system or community notifications..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full min-h-[44px] bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-10 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-brand-primary/60 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-1">
          {(
            [
              { id: 'all', label: `All (${notifications.length})` },
              { id: 'unread', label: `Unread (${unreadCount})` },
              { id: 'system', label: `System (${systemCount})` },
              { id: 'community', label: `Community (${communityCount})` },
              { id: 'prayers', label: 'Prayers' },
              { id: 'market_khatam', label: 'Market & Khatam' }
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-brand-primary text-brand-depth shadow-sm'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Clean Notification List */}
      <section
        aria-label="Notifications history"
        className="bg-gradient-to-br from-brand-sidebar/90 via-[#081b28]/85 to-brand-depth/95 border border-white/10 rounded-3xl overflow-hidden shadow-2xl"
      >
        {filteredNotifications.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-3">
            <div className="w-14 h-14 bg-white/5 rounded-2xl flex items-center justify-center mx-auto text-slate-400">
              <Bell size={26} />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-white">No notifications to show</h3>
              <p className="text-xs sm:text-sm text-slate-400 max-w-sm mx-auto">
                {filter === 'unread'
                  ? 'You have read all past system and community notifications.'
                  : 'New prayer alerts, subscription notices, and community replies will appear here.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="max-h-[64vh] overflow-y-auto overscroll-contain divide-y divide-white/10">
            {filteredNotifications.map((n) => {
              const isUnread = !n.read;
              return (
                <div
                  key={n.id}
                  onClick={() => handleNotificationClick(n)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleNotificationClick(n);
                    }
                  }}
                  className={`w-full text-left px-4 sm:px-5 py-4 flex items-start gap-3.5 transition-colors cursor-pointer group ${
                    isUnread
                      ? 'bg-brand-primary/[0.08] hover:bg-brand-primary/[0.12]'
                      : 'bg-transparent opacity-80 hover:opacity-100 hover:bg-white/[0.03]'
                  }`}
                >
                  {/* Unread Dot + Icon Container */}
                  <div className="relative shrink-0 mt-0.5">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                        isUnread
                          ? 'bg-brand-primary/20 border-brand-primary/40 text-brand-primary'
                          : 'bg-white/5 border-white/10 text-slate-400'
                      }`}
                    >
                      {getTypeIcon(n)}
                    </div>
                    {isUnread && (
                      <span
                        aria-label="Unread notification"
                        className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-brand-primary ring-2 ring-brand-sidebar"
                      />
                    )}
                  </div>

                  {/* Content + Metadata */}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4
                        className={`text-sm sm:text-base leading-snug ${
                          isUnread ? 'font-bold text-white' : 'font-medium text-slate-300'
                        }`}
                      >
                        {n.title}
                      </h4>
                      <span className="text-[11px] font-mono tabular-nums text-slate-400 whitespace-nowrap shrink-0 pt-0.5">
                        {formatRelativeTime(n.timestamp)}
                      </span>
                    </div>

                    <p
                      className={`text-xs sm:text-sm leading-relaxed ${
                        isUnread ? 'text-slate-200' : 'text-slate-400'
                      }`}
                    >
                      {n.body}
                    </p>

                    {/* Clean Unboxed Metadata Row with Explicit Read/Unread Status */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-xs">
                      <span className="text-slate-400 font-medium">{getCategoryLabel(n)}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      {isUnread ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-brand-primary">
                          <CircleDot size={12} />
                          Unread
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-400/90">
                          <CheckCheck size={13} />
                          Read
                        </span>
                      )}
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-slate-400 group-hover:text-brand-primary transition-colors inline-flex items-center gap-0.5">
                        Open <ChevronRight size={12} />
                      </span>
                    </div>
                  </div>

                  {/* Individual Read Toggle & Delete Actions */}
                  <div className="flex items-center gap-1 shrink-0 self-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        notificationService.toggleRead(n.id);
                      }}
                      title={isUnread ? 'Mark as read' : 'Mark as unread'}
                      aria-label={isUnread ? 'Mark as read' : 'Mark as unread'}
                      className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-400 hover:text-brand-primary hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      {isUnread ? <Check size={17} /> : <CircleDot size={16} />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        notificationService.deleteNotification(n.id);
                      }}
                      title="Delete notification"
                      aria-label="Delete notification"
                      className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
