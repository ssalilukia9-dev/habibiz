// YouTube Audio Service for Habibi Kids — Learn Arabic Alphabet & Vowels
// Uses exact video: https://www.youtube.com/watch?v=_ZUxN0DWhkA&list=RD_ZUxN0DWhkA&start_radio=1
// Mirrors YoutubeNamesService with continuous playback, real-time letter sync, seeking, and speed control.

export const YOUTUBE_KIDS_ARABIC_VIDEO_ID = '_ZUxN0DWhkA';
export const YOUTUBE_KIDS_ARABIC_URL =
  'https://www.youtube.com/watch?v=_ZUxN0DWhkA&list=RD_ZUxN0DWhkA&start_radio=1';

export interface YoutubeKidsArabicState {
  isReady: boolean;
  isPlaying: boolean;
  isPaused: boolean;
  currentTime: number;
  duration: number;
  activeLetterIndex: number; // 0-based index into lessons list
  speed: number;
  volume: number;
}

type Listener = (state: YoutubeKidsArabicState) => void;

class YoutubeKidsArabicServiceClass {
  private player: any = null;
  private isApiLoaded = false;
  private isCreating = false;
  private containerId = 'youtube-kids-arabic-player-container';
  private timer: ReturnType<typeof setInterval> | null = null;
  private listeners: Set<Listener> = new Set();
  private totalLetters = 28;
  private pendingPlayAfterReady = false;
  private pendingSeekAfterReady: number | null = null;

  private state: YoutubeKidsArabicState = {
    isReady: false,
    isPlaying: false,
    isPaused: false,
    currentTime: 0,
    duration: 176,
    activeLetterIndex: 0,
    speed: 1.0,
    volume: 100,
  };

  public setTotalLetters(count: number) {
    if (count > 0) {
      this.totalLetters = count;
    }
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    if (typeof window !== 'undefined' && !this.player) {
      this.loadYouTubeApi();
    }
    listener({ ...this.state });
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    const snapshot = { ...this.state };
    this.listeners.forEach((cb) => cb(snapshot));
  }

  public getState(): YoutubeKidsArabicState {
    return { ...this.state };
  }

  private loadYouTubeApi() {
    if (typeof window === 'undefined') return;
    if (this.isApiLoaded || ((window as any).YT && (window as any).YT.Player)) {
      this.isApiLoaded = true;
      this.createPlayer();
      return;
    }

    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);
    }

    const prevOnReady = (window as any).onYouTubeIframeAPIReady;
    (window as any).onYouTubeIframeAPIReady = () => {
      if (typeof prevOnReady === 'function') prevOnReady();
      this.isApiLoaded = true;
      this.createPlayer();
    };
  }

  private ensureContainer(): HTMLElement {
    let container = document.getElementById(this.containerId);
    if (!container) {
      container = document.createElement('div');
      container.id = this.containerId;
      container.style.position = 'fixed';
      container.style.bottom = '-9999px';
      container.style.left = '-9999px';
      container.style.width = '240px';
      container.style.height = '160px';
      container.style.opacity = '0.01';
      container.style.pointerEvents = 'none';
      container.style.zIndex = '-999';
      document.body.appendChild(container);
    }
    return container;
  }

  public createPlayer() {
    if (typeof window === 'undefined') return;
    if (this.player || this.isCreating || !(window as any).YT || !(window as any).YT.Player) {
      return;
    }
    this.isCreating = true;

    const container = this.ensureContainer();
    const iframeId = 'yt-kids-arabic-player-iframe';
    let frameHolder = document.getElementById(iframeId);
    if (!frameHolder) {
      frameHolder = document.createElement('div');
      frameHolder.id = iframeId;
      container.appendChild(frameHolder);
    }

    try {
      this.player = new (window as any).YT.Player(iframeId, {
        height: '160',
        width: '240',
        videoId: YOUTUBE_KIDS_ARABIC_VIDEO_ID,
        playerVars: {
          playsinline: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (event: any) => {
            this.isCreating = false;
            this.state.isReady = true;
            try {
              const dur = event.target.getDuration();
              if (dur && dur > 0) this.state.duration = dur;
              event.target.setPlaybackRate?.(this.state.speed);
            } catch {}
            if (this.pendingSeekAfterReady !== null) {
              const target = this.pendingSeekAfterReady;
              this.pendingSeekAfterReady = null;
              this.seekToTime(target);
            }
            if (this.pendingPlayAfterReady) {
              this.pendingPlayAfterReady = false;
              try {
                event.target.playVideo?.();
              } catch {}
            }
            this.notify();
          },
          onStateChange: (event: any) => {
            const YT = (window as any).YT;
            if (!YT) return;

            if (event.data === YT.PlayerState.PLAYING) {
              this.state.isPlaying = true;
              this.state.isPaused = false;
              this.startProgressTracking();
            } else if (event.data === YT.PlayerState.PAUSED) {
              this.state.isPlaying = false;
              this.state.isPaused = true;
              this.stopProgressTracking();
            } else if (event.data === YT.PlayerState.ENDED) {
              this.state.isPlaying = false;
              this.state.isPaused = false;
              this.state.activeLetterIndex = Math.max(0, this.totalLetters - 1);
              this.stopProgressTracking();
            }
            this.notify();
          },
          onError: (err: any) => {
            this.isCreating = false;
            this.state.isPlaying = false;
            this.stopProgressTracking();
            console.warn('YouTube Kids Arabic player error:', err);
            this.notify();
          },
        },
      });
    } catch (err) {
      this.isCreating = false;
      console.warn('Failed to initialize YT Player for Kids Arabic:', err);
    }
  }

  private startProgressTracking() {
    this.stopProgressTracking();
    this.timer = setInterval(() => {
      if (!this.player || typeof this.player.getCurrentTime !== 'function') return;
      try {
        const curTime = this.player.getCurrentTime() || 0;
        const dur = this.player.getDuration() || this.state.duration || 180;
        this.state.currentTime = curTime;
        this.state.duration = dur;
        this.state.activeLetterIndex = this.calculateLetterIndexFromTime(curTime, dur);
        this.notify();
      } catch {}
    }, 180);
  }

  private stopProgressTracking() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public calculateLetterIndexFromTime(timeSec: number, totalDuration: number): number {
    // Video _ZUxN0DWhkA is 2:56 (176s); shifting intro offset to 10.0s aligns the highlight
    // directly with each sung letter instead of running one letter ahead.
    const introOffset = 10.0;
    const outroOffset = 4.0;
    const usable = Math.max(28, totalDuration - introOffset - outroOffset);
    if (timeSec < introOffset) return 0;
    if (timeSec >= totalDuration - outroOffset) return Math.max(0, this.totalLetters - 1);
    const progress = Math.max(0, Math.min(1, (timeSec - introOffset) / usable));
    return Math.max(0, Math.min(this.totalLetters - 1, Math.floor(progress * this.totalLetters)));
  }

  public calculateTimeFromLetterIndex(index: number, totalDuration = 176): number {
    const introOffset = 10.0;
    const outroOffset = 4.0;
    const usable = Math.max(28, totalDuration - introOffset - outroOffset);
    const clamped = Math.max(0, Math.min(this.totalLetters - 1, index));
    return introOffset + (clamped / Math.max(1, this.totalLetters)) * usable;
  }

  public play(letterIndex?: number) {
    if (!this.player) {
      this.pendingPlayAfterReady = true;
      if (letterIndex !== undefined) {
        this.pendingSeekAfterReady = this.calculateTimeFromLetterIndex(letterIndex, this.state.duration);
        this.state.activeLetterIndex = Math.max(0, Math.min(this.totalLetters - 1, letterIndex));
      }
      this.loadYouTubeApi();
      this.notify();
      return;
    }

    if (letterIndex !== undefined) {
      this.seekToLetter(letterIndex);
    }

    if (typeof this.player.playVideo === 'function') {
      try {
        this.player.playVideo();
      } catch (e) {
        console.warn('Could not start Kids Arabic YT video:', e);
      }
    }
  }

  public pause() {
    this.pendingPlayAfterReady = false;
    if (this.player && typeof this.player.pauseVideo === 'function') {
      try {
        this.player.pauseVideo();
      } catch {}
    }
    this.state.isPlaying = false;
    this.state.isPaused = true;
    this.stopProgressTracking();
    this.notify();
  }

  public togglePlay() {
    if (this.state.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }

  public stop() {
    this.pendingPlayAfterReady = false;
    this.pendingSeekAfterReady = null;
    if (this.player && typeof this.player.stopVideo === 'function') {
      try {
        this.player.stopVideo();
      } catch {}
    }
    this.state.isPlaying = false;
    this.state.isPaused = false;
    this.state.currentTime = 0;
    this.state.activeLetterIndex = 0;
    this.stopProgressTracking();
    this.notify();
  }

  public seekToLetter(index: number) {
    const clamped = Math.max(0, Math.min(this.totalLetters - 1, index));
    const targetSec = this.calculateTimeFromLetterIndex(clamped, this.state.duration || 176);
    this.state.activeLetterIndex = clamped;
    this.seekToTime(targetSec);
  }

  public seekToTime(seconds: number) {
    const clamped = Math.max(0, Math.min(this.state.duration || 176, seconds));
    if (this.player && typeof this.player.seekTo === 'function') {
      try {
        this.player.seekTo(clamped, true);
      } catch {}
    } else {
      this.pendingSeekAfterReady = clamped;
    }
    this.state.currentTime = clamped;
    this.notify();
  }

  public nextLetter() {
    this.seekToLetter(Math.min(this.totalLetters - 1, this.state.activeLetterIndex + 1));
  }

  public prevLetter() {
    this.seekToLetter(Math.max(0, this.state.activeLetterIndex - 1));
  }

  public setSpeed(speed: number) {
    this.state.speed = speed;
    if (this.player && typeof this.player.setPlaybackRate === 'function') {
      try {
        this.player.setPlaybackRate(speed);
      } catch {}
    }
    this.notify();
  }
}

export const YoutubeKidsArabicService = new YoutubeKidsArabicServiceClass();
