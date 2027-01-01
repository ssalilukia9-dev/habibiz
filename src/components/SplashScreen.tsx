import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { Volume2, VolumeX, ArrowRight } from 'lucide-react';
import habibiFocusSplashBg from '../assets/images/habibi_focus_splash_1786912886877.jpg';
import FirdawsLogo from './FirdawsLogo';
import {
  SplashConfigService,
  SplashScreenConfig,
  SplashSponsorConfig,
  DEFAULT_SPLASH_CONFIG,
  sanitizeImageUrl,
} from '../services/splashConfigService.ts';

interface SplashScreenProps {
  onEnter?: () => void;
  configOverride?: SplashScreenConfig;
  previewMode?: boolean;
}

function getInitials(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function SponsorTile({ sponsor }: { sponsor: SplashSponsorConfig }) {
  const safeLogoUrl = sanitizeImageUrl(sponsor.logoUrl);
  const showImageOnly = sponsor.logoStyle === 'image' && Boolean(safeLogoUrl) && sponsor.hideTextWhenLogo;

  const tileStyle: React.CSSProperties = {
    backgroundColor: sponsor.bgColor || 'rgba(6, 28, 34, 0.9)',
    borderColor: sponsor.borderColor || 'rgba(245, 208, 97, 0.35)',
  };

  if (showImageOnly) {
    return (
      <div
        style={tileStyle}
        className="flex flex-col items-center justify-center rounded-xl sm:rounded-2xl border p-2 sm:p-2.5 shadow-lg overflow-hidden min-h-[62px] sm:min-h-[70px]"
      >
        <img
          src={safeLogoUrl}
          alt={sponsor.name || 'Sponsor'}
          decoding="async"
          fetchPriority="high"
          className={`w-full h-11 sm:h-12 object-center ${
            sponsor.imageFit === 'contain' ? 'object-contain' : 'object-cover'
          }`}
        />
      </div>
    );
  }

  return (
    <div
      style={tileStyle}
      className="flex items-center justify-center gap-1.5 sm:gap-2.5 rounded-xl sm:rounded-2xl border px-2 sm:px-3 py-2 shadow-lg min-h-[62px] sm:min-h-[70px] overflow-hidden"
    >
      {sponsor.logoStyle === 'image' && safeLogoUrl ? (
        <div className="w-7 h-7 sm:w-9 sm:h-9 shrink-0 flex items-center justify-center rounded-lg overflow-hidden">
          <img
            src={safeLogoUrl}
            alt={sponsor.name}
            decoding="async"
            fetchPriority="high"
            className={`w-full h-full object-center ${
              sponsor.imageFit === 'cover' ? 'object-cover' : 'object-contain'
            }`}
          />
        </div>
      ) : sponsor.logoStyle === 'firdaws_emblem' ? (
        <div className="w-7 h-7 sm:w-9 sm:h-9 shrink-0 flex items-center justify-center">
          <FirdawsLogo variant="icon" size="sm" className="w-full h-full" />
        </div>
      ) : sponsor.logoStyle === 'isis_emblem' ? (
        <div className="w-7 h-7 sm:w-9 sm:h-9 shrink-0 rounded-full bg-gradient-to-br from-[#F5D061] via-[#C58F54] to-[#7C511E] flex items-center justify-center shadow-inner border border-[#FFF3C4]/40">
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4 sm:w-5 sm:h-5 text-[#171107]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="7" />
            <path d="M12 8.5V12l2.5 1.5" />
            <path d="M9.5 2.5h5M9.5 21.5h5" />
          </svg>
        </div>
      ) : (
        <div
          style={{ color: sponsor.textColor || '#FFFFFF' }}
          className="w-7 h-7 sm:w-9 sm:h-9 shrink-0 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-[10px] sm:text-xs font-black tracking-wider"
        >
          {getInitials(sponsor.name)}
        </div>
      )}

      <div className="text-left leading-tight min-w-0">
        <p
          style={{ color: sponsor.textColor || '#FFFFFF' }}
          className="text-[10px] sm:text-xs font-black tracking-wider uppercase truncate"
        >
          {sponsor.name}
        </p>
        {sponsor.subtitle && (
          <p
            style={{ color: sponsor.subtitleColor || '#F5D061' }}
            className="text-[7.5px] sm:text-[8.5px] font-bold tracking-wider uppercase truncate"
          >
            {sponsor.subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

export default function SplashScreen({
  onEnter,
  configOverride,
  previewMode = false,
}: SplashScreenProps) {
  const [liveConfig, setLiveConfig] = useState<SplashScreenConfig>(() =>
    SplashConfigService.getConfig()
  );
  const [soundEnabled, setSoundEnabled] = useState(false);

  useEffect(() => {
    if (configOverride) return;
    return SplashConfigService.subscribe((next) => setLiveConfig(next));
  }, [configOverride]);

  const config = configOverride || liveConfig;
  const enabledSponsors = (config.sponsors || []).filter((s) => s.enabled);
  const brandLogoSrc = sanitizeImageUrl(config.brandLogoUrl) || DEFAULT_SPLASH_CONFIG.brandLogoUrl;
  const bgImageSrc = sanitizeImageUrl(config.backgroundImageUrl) || habibiFocusSplashBg;
  const durationMs = Math.max(800, Math.min(6000, config.durationMs || DEFAULT_SPLASH_CONFIG.durationMs));

  const playHarmonicChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const frequencies = [528, 660, 792, 1056, 1320];

      frequencies.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.08);

        gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + idx * 0.08 + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.08 + 2.0);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.08);
        osc.stop(ctx.currentTime + idx * 0.08 + 2.2);
      });
    } catch {}
  };

  const completeSplash = useCallback(() => {
    if (previewMode) return;
    if (onEnter) onEnter();
  }, [onEnter, previewMode]);

  useEffect(() => {
    if (previewMode) return;
    const timer = setTimeout(completeSplash, durationMs);
    return () => clearTimeout(timer);
  }, [completeSplash, durationMs, previewMode]);

  const handleSoundToggle = () => {
    if (!soundEnabled) {
      playHarmonicChime();
    }
    setSoundEnabled((prev) => !prev);
  };

  const sponsorGridClass =
    enabledSponsors.length <= 1
      ? 'grid-cols-1 max-w-[190px] mx-auto'
      : enabledSponsors.length === 2
      ? 'grid-cols-2 max-w-sm mx-auto'
      : enabledSponsors.length === 3
      ? 'grid-cols-3'
      : 'grid-cols-2 sm:grid-cols-3';

  return (
    <motion.div
      data-keep-dark="true"
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={`${
        previewMode
          ? 'relative w-full h-full min-h-[520px] rounded-2xl px-4 py-4'
          : 'fixed inset-0 z-[9999] px-5 sm:px-8 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]'
      } bg-[#041815] flex flex-col items-center justify-between overflow-hidden select-none`}
    >
      {/* Atmospheric Sanctuary Backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-35 pointer-events-none"
        style={{ backgroundImage: `url(${bgImageSrc})` }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 68% 48% at 50% 42%, rgba(245, 208, 97, 0.16), transparent 64%), radial-gradient(ellipse 75% 55% at 50% 88%, rgba(16, 185, 129, 0.12), transparent 65%), linear-gradient(180deg, rgba(3, 18, 16, 0.90) 0%, rgba(5, 26, 23, 0.78) 46%, rgba(2, 12, 16, 0.96) 100%)',
        }}
      />

      {/* Delicate Orbital Rings Behind Center Emblem */}
      {config.showOrbitalRings && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center pointer-events-none -translate-y-8"
        >
          <div className={`${previewMode ? 'w-60 h-60' : 'w-[320px] h-[320px] sm:w-[460px] sm:h-[460px]'} rounded-full border border-[#F5D061]/12 border-dashed`} />
          <div className={`absolute ${previewMode ? 'w-44 h-44' : 'w-[230px] h-[230px] sm:w-[330px] sm:h-[330px]'} rounded-full border border-[#F5D061]/15`} />
        </div>
      )}

      {/* Top Row: Minimal Sound & Skip Controls */}
      <div className="relative z-20 w-full flex items-center justify-end gap-2.5 min-h-[36px]">
        {config.showSoundToggle && (
          <button
            type="button"
            onClick={handleSoundToggle}
            className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 border border-[#F5D061]/25 text-[#F5D061] flex items-center justify-center transition-colors cursor-pointer"
            title={soundEnabled ? 'Mute Sound' : 'Play Harmonic Chime (528Hz)'}
            aria-label={soundEnabled ? 'Mute Sound' : 'Play Harmonic Chime'}
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
        )}

        {config.showSkipButton && (
          <button
            type="button"
            onClick={completeSplash}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F5D061]/15 hover:bg-[#F5D061]/25 border border-[#F5D061]/35 text-[#FDE68A] text-[10px] font-black uppercase tracking-widest transition-colors cursor-pointer"
          >
            <span>Skip</span>
            <ArrowRight size={12} />
          </button>
        )}
      </div>

      {/* Center Hero: Habibi Sanctuary Logo */}
      <motion.div
        initial={{ opacity: 0.9, scale: 0.96, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="relative z-20 flex flex-col items-center text-center my-auto max-w-md space-y-4 sm:space-y-5"
      >
        {config.showBismillah && config.bismillahText && (
          <p className="text-[#F5D061]/90 font-serif text-base sm:text-lg tracking-wide">
            {config.bismillahText}
          </p>
        )}

        <div className={`relative ${previewMode ? 'w-24 h-24' : 'w-32 h-32 sm:w-40 sm:h-40'} flex items-center justify-center`}>
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-[#F5D061]/20 blur-2xl"
          />
          <img
            src={brandLogoSrc}
            alt={config.brandTitle || 'Habibi Sanctuary'}
            decoding="async"
            fetchPriority="high"
            className="relative w-full h-full object-contain drop-shadow-[0_0_32px_rgba(245,208,97,0.38)]"
          />
        </div>

        <div className="space-y-1.5">
          {config.brandTitle && (
            <h1 className={`${previewMode ? 'text-4xl' : 'text-5xl sm:text-6xl'} font-serif font-black text-transparent bg-clip-text bg-gradient-to-b from-[#FFF3C4] via-[#F5D061] to-[#C58F54] tracking-tight leading-none`}>
              {config.brandTitle}
            </h1>
          )}
          {config.showSubtitle && config.brandSubtitle && (
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.28em] text-emerald-200/80">
              {config.brandSubtitle}
            </p>
          )}
        </div>
      </motion.div>

      {/* Bottom Sponsors Strip */}
      <motion.footer
        initial={{ opacity: 0.85, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.05, ease: 'easeOut' }}
        className="relative z-20 w-full max-w-xl mx-auto space-y-3"
      >
        {config.showSponsorsRow && enabledSponsors.length > 0 && (
          <>
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-gradient-to-r from-transparent to-[#F5D061]/30" />
              <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.3em] text-[#FDE68A]/80">
                {config.sponsorsLabel || 'Sponsored By'}
              </span>
              <div className="flex-1 h-px bg-gradient-to-l from-transparent to-[#F5D061]/30" />
            </div>

            <div className={`grid gap-2 sm:gap-3.5 items-stretch ${sponsorGridClass}`}>
              {enabledSponsors.map((sponsor) => (
                <SponsorTile key={sponsor.id} sponsor={sponsor} />
              ))}
            </div>
          </>
        )}

        {config.showProgressBar && (
          <div className="w-36 sm:w-44 h-0.5 mx-auto rounded-full bg-white/10 overflow-hidden mt-2">
            <motion.div
              initial={{ width: '0%' }}
              animate={{ width: '100%' }}
              transition={{ duration: durationMs / 1000, ease: 'linear' }}
              className="h-full bg-gradient-to-r from-[#C58F54] via-[#F5D061] to-[#10B981]"
            />
          </div>
        )}
      </motion.footer>
    </motion.div>
  );
}
