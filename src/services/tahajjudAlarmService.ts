// Tahajjud Alarm & Nocturnal Qiyam Audio Service
import { calculateTahajjudTimings, TahajjudTiming } from './islamicScheduleService.ts';
import { notificationService } from './notificationService.ts';
import { getAudioStreamUrl } from '../lib/api.ts';
import { NativeAudioBridge } from './nativeAudioService.ts';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

import { GLOBAL_ADHAN_LIST } from '../constants.ts';

export type TahajjudSoundType = 
  | 'calm_madinah_adhan'
  | 'calm_fajr_adhan'
  | 'calm_levant_adhan'
  | 'calm_aqsa_adhan'
  | 'golden_adhan'
  | 'noor_chime' 
  | 'madinah_melody' 
  | 'makkah_dawn' 
  | 'gentle_breeze' 
  | 'tranquil_ney' 
  | 'desert_dawn' 
  | 'custom';

export const TAHAJJUD_ADHAN_ID_MAP: Record<string, string> = {
  calm_madinah_adhan: 'madinah',
  calm_fajr_adhan: 'fajr_toubar',
  calm_levant_adhan: 'lebanon',
  calm_aqsa_adhan: 'aqsa',
  golden_adhan: 'arkani',
};

export const TAHAJJUD_SOUND_OPTIONS: Array<{ id: TahajjudSoundType; label: string; isAdhan?: boolean }> = [
  { id: 'calm_madinah_adhan', label: 'Calm Madinah Adhan', isAdhan: true },
  { id: 'calm_fajr_adhan', label: 'Soft Fajr Ibtihal', isAdhan: true },
  { id: 'calm_levant_adhan', label: 'Gentle Levant Adhan', isAdhan: true },
  { id: 'calm_aqsa_adhan', label: 'Serene Al-Aqsa Adhan', isAdhan: true },
  { id: 'golden_adhan', label: 'Melodic Makkah Adhan', isAdhan: true },
  { id: 'tranquil_ney', label: 'Soft Sufi Ney' },
  { id: 'gentle_breeze', label: 'Serene Breeze' },
  { id: 'custom', label: 'Custom Audio' },
];

export function getTahajjudAdhanUrl(soundOverride?: TahajjudSoundType): string {
  try {
    const raw = localStorage.getItem('tahajjud-reminder-settings');
    const saved = raw ? JSON.parse(raw) : {};
    const activeSound: string = soundOverride || saved?.sound || 'calm_madinah_adhan';
    if (activeSound === 'custom' && saved?.customSoundUrl && /^https?:\/\//i.test(saved.customSoundUrl)) {
      return saved.customSoundUrl;
    }
    const mappedId = TAHAJJUD_ADHAN_ID_MAP[activeSound] || 'madinah';
    const found = GLOBAL_ADHAN_LIST.find((a) => a.id === mappedId);
    if (found?.audioUrl) return found.audioUrl;
  } catch {}
  return GLOBAL_ADHAN_LIST.find((a) => a.id === 'madinah')?.audioUrl || GLOBAL_ADHAN_LIST[0]?.audioUrl || '';
}

export interface TahajjudAlarmSettings {
  enabled: boolean;
  offset: 'last_third' | '60_min_before_fajr' | '45_min_before_fajr' | '30_min_before_fajr' | 'custom_time';
  customTime?: string; // 24-hour HH:mm format, e.g. "03:15"
  sound: TahajjudSoundType;
  volume: number; // 0 to 1
  autoDismissMinutes: number;
  customSoundUrl?: string;
  customSoundName?: string;
}

const STORAGE_KEY = 'tahajjud-reminder-settings';

const DEFAULT_SETTINGS: TahajjudAlarmSettings = {
  enabled: true,
  offset: 'last_third',
  customTime: '03:15',
  sound: 'calm_madinah_adhan',
  volume: 0.55,
  autoDismissMinutes: 5,
  customSoundUrl: '',
  customSoundName: ''
};

class TahajjudAlarmManager {
  private audioCtx: AudioContext | null = null;
  private customAudioEl: HTMLAudioElement | null = null;
  private fadeTimer: any = null;
  private isRinging: boolean = false;
  private ringInterval: any = null;
  private autoDismissTimer: any = null;
  private listeners: Set<(ringing: boolean, info?: any) => void> = new Set();
  private checkInterval: any = null;
  private lastTriggeredDateStr: string = '';
  private snoozeTimer: any = null;
  private snoozeUntil: Date | null = null;
  private snoozeMinutes: number = 0;

  constructor() {
    try {
      this.lastTriggeredDateStr = localStorage.getItem('sanctuary_tahajjud_last_triggered') || '';
    } catch {}
    this.startBackgroundMonitor();
  }

  public getSettings(): TahajjudAlarmSettings {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      }
    } catch (e) {}
    return DEFAULT_SETTINGS;
  }

  public saveSettings(settings: Partial<TahajjudAlarmSettings>) {
    const current = this.getSettings();
    const updated = { ...current, ...settings };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tahajjud_settings_updated', { detail: updated }));
    }
    const stored = this.getStoredPrayerTimes();
    const timings: Record<string, string> = {};
    if (stored.Maghrib) timings.Maghrib = stored.Maghrib;
    if (stored.Fajr) timings.Fajr = stored.Fajr;
    void notificationService.scheduleTahajjudNotifications(timings);
    return updated;
  }

  public subscribe(cb: (ringing: boolean, info?: any) => void): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private notifyListeners(ringing: boolean, info?: any) {
    this.listeners.forEach(cb => cb(ringing, info));
  }

  private clearFadeTimer() {
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private isAdhanTone(tone: TahajjudSoundType): boolean {
    return tone in TAHAJJUD_ADHAN_ID_MAP;
  }

  private playAudioUrlWithSoftFade(rawUrl: string, targetVolume: number, fallbackTone: TahajjudSoundType = 'tranquil_ney', onEnded?: () => void) {
    const resolvedUrl = getAudioStreamUrl(rawUrl);
    this.clearFadeTimer();
    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl.currentTime = 0;
    }
    NativeAudioBridge.stopUrlNative();

    const fallbackNativeOrSynth = () => {
      if (NativeAudioBridge.isAndroidNative() && resolvedUrl.startsWith('http')) {
        const started = NativeAudioBridge.playUrlNative(resolvedUrl, {
          volume: targetVolume,
          onEnd: onEnded,
          onError: () => this.playSynthesizedTone(fallbackTone, targetVolume * 0.7),
        });
        if (started) return;
      }
      this.playSynthesizedTone(fallbackTone, targetVolume * 0.7);
    };

    const audio = new Audio(resolvedUrl);
    audio.setAttribute('playsinline', 'true');
    const startVol = Math.min(0.08, targetVolume);
    audio.volume = startVol;
    if (onEnded) audio.onended = onEnded;
    audio.onerror = fallbackNativeOrSynth;
    this.customAudioEl = audio;

    audio.play().then(() => {
      // Gentle 4-second fade-in so the sleeper wakes serenely
      const steps = 16;
      let step = 0;
      this.fadeTimer = setInterval(() => {
        step += 1;
        if (!this.customAudioEl || this.customAudioEl !== audio || step >= steps) {
          this.clearFadeTimer();
          if (this.customAudioEl === audio) audio.volume = targetVolume;
          return;
        }
        audio.volume = Math.min(targetVolume, startVol + ((targetVolume - startVol) * step) / steps);
      }, 250);
    }).catch(() => {
      fallbackNativeOrSynth();
    });
  }

  /**
   * Generates or plays a calm Adhan or gentle nocturnal wake audio
   */
  public playAlarmChime(tone: TahajjudSoundType = 'calm_madinah_adhan', volume: number = 0.55, customAudioUrl?: string, onEnded?: () => void) {
    try {
      const settings = this.getSettings();
      const activeCustomUrl = customAudioUrl || settings.customSoundUrl;
      const clampedVolume = Math.max(0.1, Math.min(1, volume));

      if (tone === 'custom' && activeCustomUrl) {
        this.playAudioUrlWithSoftFade(activeCustomUrl, clampedVolume, 'tranquil_ney', onEnded);
        return;
      }

      if (this.isAdhanTone(tone)) {
        const adhanUrl = getTahajjudAdhanUrl(tone);
        if (adhanUrl) {
          this.playAudioUrlWithSoftFade(adhanUrl, clampedVolume, 'tranquil_ney', onEnded);
          return;
        }
      }

      this.playSynthesizedTone(tone, clampedVolume);
    } catch (e) {
      console.warn("Tahajjud alarm chime playback error:", e);
    }
  }

  private playSynthesizedTone(tone: TahajjudSoundType, volume: number) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      this.audioCtx = new AudioContextClass();
    }

    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }

    const now = this.audioCtx.currentTime;

    // Harmonic tonal sequences for soft nocturnal fallback profiles
    let notes: { freq: number; type?: OscillatorType; duration?: number; delay?: number }[] = [];

    switch (tone) {
      case 'madinah_melody':
        notes = [
          { freq: 293.66, delay: 0.0 },
          { freq: 311.13, delay: 0.45 },
          { freq: 369.99, delay: 0.9 },
          { freq: 392.00, delay: 1.35 },
          { freq: 440.00, delay: 1.85 },
          { freq: 587.33, delay: 2.35 }
        ];
        break;

      case 'makkah_dawn':
        notes = [
          { freq: 146.83, delay: 0.0, duration: 3.4 },
          { freq: 220.00, delay: 0.35 },
          { freq: 293.66, delay: 0.75 },
          { freq: 349.23, delay: 1.2 },
          { freq: 440.00, delay: 1.7 },
          { freq: 523.25, delay: 2.25 }
        ];
        break;

      case 'gentle_breeze':
        notes = [
          { freq: 523.25, delay: 0.0 },
          { freq: 587.33, delay: 0.4 },
          { freq: 659.25, delay: 0.8 },
          { freq: 783.99, delay: 1.2 },
          { freq: 1046.50, delay: 1.65 }
        ];
        break;

      case 'golden_adhan':
      case 'calm_madinah_adhan':
      case 'calm_fajr_adhan':
      case 'calm_levant_adhan':
      case 'calm_aqsa_adhan':
        notes = [
          { freq: 220.00, delay: 0.0, duration: 3.2 },
          { freq: 293.66, delay: 0.65, duration: 2.8 },
          { freq: 329.63, delay: 1.3, duration: 2.8 },
          { freq: 440.00, delay: 2.0, duration: 3.2 },
        ];
        break;

      case 'tranquil_ney':
        notes = [
          { freq: 349.23, delay: 0.0, type: 'triangle', duration: 2.8 },
          { freq: 440.00, delay: 0.55, type: 'triangle', duration: 2.8 },
          { freq: 523.25, delay: 1.15, type: 'sine', duration: 3.0 },
          { freq: 698.46, delay: 1.75, type: 'sine', duration: 3.2 }
        ];
        break;

      case 'desert_dawn':
        notes = [
          { freq: 659.25, delay: 0.0 },
          { freq: 783.99, delay: 0.35 },
          { freq: 880.00, delay: 0.7 },
          { freq: 1046.50, delay: 1.1 }
        ];
        break;

      case 'noor_chime':
      default:
        notes = [
          { freq: 329.63, delay: 0.0 },
          { freq: 415.30, delay: 0.45 },
          { freq: 493.88, delay: 0.9 },
          { freq: 659.25, delay: 1.35 },
          { freq: 739.99, delay: 1.8 }
        ];
        break;
    }

    notes.forEach((item) => {
      if (!this.audioCtx) return;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = item.type || 'sine';
      const startTime = now + (item.delay || 0);
      const noteDuration = item.duration || 2.8;

      osc.frequency.setValueAtTime(item.freq, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.26 * volume, startTime + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + noteDuration);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start(startTime);
      osc.stop(startTime + noteDuration + 0.1);
    });
  }

  /**
   * Stop any current preview or playing chime/Adhan
   */
  public stopPreview() {
    this.clearFadeTimer();
    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl.currentTime = 0;
    }
    NativeAudioBridge.stopUrlNative();
    if (this.audioCtx && this.audioCtx.state === 'running') {
      try {
        this.audioCtx.suspend();
      } catch {}
    }
  }

  /**
   * Start playing the calm Tahajjud wake Adhan (or gentle chime fallback)
   */
  public triggerAlarm(info?: any) {
    if (this.isRinging) return;
    this.isRinging = true;

    const settings = this.getSettings();
    const gentleVibrate = () => {
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate([180, 180, 180]);
        }
      } catch {}
    };

    const usesStreamAudio = this.isAdhanTone(settings.sound) || (settings.sound === 'custom' && Boolean(settings.customSoundUrl));

    if (this.ringInterval) {
      clearInterval(this.ringInterval);
      this.ringInterval = null;
    }

    if (usesStreamAudio) {
      // Play the full calm Adhan smoothly from start to finish with gentle fade-in (no jarring 3.5s restart!)
      this.playAlarmChime(settings.sound, settings.volume, undefined, () => {
        if (this.isRinging) {
          this.stopAlarm();
        }
      });
      gentleVibrate();
    } else {
      this.playAlarmChime(settings.sound, settings.volume);
      gentleVibrate();
      this.ringInterval = setInterval(() => {
        if (!this.isRinging) {
          clearInterval(this.ringInterval);
          this.ringInterval = null;
          return;
        }
        this.playAlarmChime(settings.sound, settings.volume);
      }, 5000);
    }

    // Auto-dismiss after set minutes
    if (this.autoDismissTimer) clearTimeout(this.autoDismissTimer);
    this.autoDismissTimer = setTimeout(() => {
      this.stopAlarm();
    }, (settings.autoDismissMinutes || 5) * 60 * 1000);

    this.notifyListeners(true, info);
  }

  /**
   * Stop / Dismiss the ringing alarm (including Android native foreground alarm service)
   */
  public stopAlarm() {
    this.isRinging = false;
    this.clearFadeTimer();
    if (this.ringInterval) {
      clearInterval(this.ringInterval);
      this.ringInterval = null;
    }
    if (this.autoDismissTimer) {
      clearTimeout(this.autoDismissTimer);
      this.autoDismissTimer = null;
    }
    if (this.customAudioEl) {
      try {
        this.customAudioEl.pause();
        this.customAudioEl.currentTime = 0;
      } catch {}
    }
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(0);
      }
    } catch {}
    NativeAudioBridge.stopUrlNative();
    if (this.audioCtx && this.audioCtx.state === 'running') {
      try {
        this.audioCtx.suspend();
      } catch {}
    }
    this.notifyListeners(false);
  }

  /**
   * Defer wake-up alarm by 5 or 10 minutes (works even if phone locks or closes)
   */
  public snooze(minutes: 5 | 10 = 10) {
    this.stopAlarm();
    if (this.snoozeTimer) {
      clearTimeout(this.snoozeTimer);
    }

    this.snoozeMinutes = minutes;
    const targetMs = Date.now() + minutes * 60 * 1000;
    this.snoozeUntil = new Date(targetMs);

    // Schedule OS-level / Service Worker background snooze so lock screen still rings
    void notificationService.scheduleTahajjudSnooze(minutes);

    this.snoozeTimer = setTimeout(() => {
      this.snoozeUntil = null;
      this.snoozeMinutes = 0;
      this.snoozeTimer = null;
      this.triggerAlarm({
        timeStr: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        label: `Snoozed ${minutes}m Expired`,
        message: 'Tahajjud wake alert reminder'
      });
    }, minutes * 60 * 1000);

    // Broadcast snooze event
    window.dispatchEvent(new CustomEvent('tahajjud_snoozed', {
      detail: { minutes, snoozeUntil: this.snoozeUntil }
    }));
  }

  /**
   * Cancel any active snooze (including native Android scheduled snooze alarm)
   */
  public cancelSnooze() {
    if (this.snoozeTimer) {
      clearTimeout(this.snoozeTimer);
      this.snoozeTimer = null;
    }
    this.snoozeUntil = null;
    this.snoozeMinutes = 0;
    if (Capacitor.isNativePlatform()) {
      NativeAudioBridge.cancelNativeAlarmsByPrefix('tahajjud-snooze-');
      void LocalNotifications.cancel({ notifications: [{ id: 4049 }] }).catch(() => {});
    }
    window.dispatchEvent(new CustomEvent('tahajjud_snooze_cancelled'));
  }

  /**
   * Get active snooze status
   */
  public getSnoozeInfo(): { isSnoozed: boolean; snoozeUntil: Date | null; minutes: number } {
    return {
      isSnoozed: !!(this.snoozeUntil && this.snoozeUntil.getTime() > Date.now()),
      snoozeUntil: this.snoozeUntil,
      minutes: this.snoozeMinutes
    };
  }

  private getStoredPrayerTimes(): { Maghrib?: string; Fajr?: string } {
    try {
      const raw = localStorage.getItem('sanctuary_last_prayer_times');
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          Maghrib: parsed?.Maghrib,
          Fajr: parsed?.Fajr
        };
      }
    } catch {}
    return {};
  }

  /**
   * Calculate precise alarm trigger date for next Tahajjud
   */
  public getNextAlarmTarget(maghribTimeStr?: string, fajrTimeStr?: string): { targetDate: Date; displayTime: string; label: string } {
    const settings = this.getSettings();
    const stored = this.getStoredPrayerTimes();
    const maghrib = maghribTimeStr || stored.Maghrib || '18:40';
    const fajr = fajrTimeStr || stored.Fajr || '05:15';
    const now = new Date();

    if (settings.offset === 'custom_time' && settings.customTime) {
      const m = String(settings.customTime).match(/^(\d{1,2}):(\d{2})$/);
      if (m) {
        const cH = Math.max(0, Math.min(23, Number(m[1])));
        const cM = Math.max(0, Math.min(59, Number(m[2])));
        const targetDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), cH, cM, 0, 0);
        if (targetDate.getTime() < now.getTime() - 120 * 1000) {
          targetDate.setDate(targetDate.getDate() + 1);
        }
        const displayTime = targetDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
        return { targetDate, displayTime, label: `Custom Time (${displayTime})` };
      }
    }

    const computeForNight = (ref: Date) => {
      const tahajjudInfo = calculateTahajjudTimings(maghrib, fajr, ref);
      const [rawFH, rawFM] = fajr.split(':').map(Number);
      const fH = Number.isFinite(rawFH) ? rawFH : 5;
      const fM = Number.isFinite(rawFM) ? rawFM : 15;
      const fajrDate = new Date(tahajjudInfo.startTime);
      fajrDate.setHours(fH, fM, 0, 0);
      if (fajrDate.getTime() <= tahajjudInfo.startTime.getTime()) {
        fajrDate.setDate(fajrDate.getDate() + 1);
      }

      let targetDate = new Date(tahajjudInfo.startTime);
      let label = 'Last 1/3 of Night';
      if (settings.offset === '60_min_before_fajr') {
        targetDate = new Date(fajrDate.getTime() - 60 * 60 * 1000);
        label = '60 mins before Fajr';
      } else if (settings.offset === '45_min_before_fajr') {
        targetDate = new Date(fajrDate.getTime() - 45 * 60 * 1000);
        label = '45 mins before Fajr';
      } else if (settings.offset === '30_min_before_fajr') {
        targetDate = new Date(fajrDate.getTime() - 30 * 60 * 1000);
        label = '30 mins before Fajr';
      }
      return { targetDate, label };
    };

    let { targetDate, label } = computeForNight(now);
    // Only advance to next night if target is already more than 2 minutes in the past
    if (targetDate.getTime() < now.getTime() - 120 * 1000) {
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      ({ targetDate, label } = computeForNight(tomorrow));
    }

    const displayTime = targetDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

    return { targetDate, displayTime, label };
  }

  /**
   * Background time monitor checking every 20 seconds
   */
  private startBackgroundMonitor() {
    if (typeof window === 'undefined') return;

    if (this.checkInterval) clearInterval(this.checkInterval);
    this.checkInterval = setInterval(() => {
      const settings = this.getSettings();
      if (!settings.enabled || this.isRinging) return;

      const now = new Date();
      // Check if current time is at or within 120 seconds after alarm target (resists tab throttling)
      const { targetDate, displayTime, label } = this.getNextAlarmTarget();
      const targetDayKey = `${targetDate.getFullYear()}-${targetDate.getMonth() + 1}-${targetDate.getDate()}_${targetDate.getHours()}:${targetDate.getMinutes()}`;

      // Prevent triggering multiple times for the same scheduled alarm
      if (this.lastTriggeredDateStr === targetDayKey) return;

      const deltaMs = now.getTime() - targetDate.getTime();
      if (deltaMs >= -15 * 1000 && deltaMs <= 120 * 1000) {
        this.lastTriggeredDateStr = targetDayKey;
        try {
          localStorage.setItem('sanctuary_tahajjud_last_triggered', targetDayKey);
        } catch {}
        this.triggerAlarm({
          timeStr: displayTime,
          label,
          message: "The Lord descends to the lowest heaven in the last third of the night. Stand in Qiyam Al-Layl."
        });

        // Trigger web/in-app notification (on Android native, AlarmManager handles the OS alarm alert)
        if (!Capacitor.isNativePlatform() || !NativeAudioBridge.isAndroidNative()) {
          notificationService.notify(
            `🌌 Tahajjud Alarm • ${displayTime}`,
            "The blessed hours of Qiyam Al-Layl are here. Answer the call to private devotion.",
            'tahajjud',
            `/?tahajjud=ringing&time=${encodeURIComponent(displayTime)}#/resources?resId=adhkar&category=sleep`
          );
        }
      }
    }, 20000);
  }
}

export const TahajjudAlarmService = new TahajjudAlarmManager();
