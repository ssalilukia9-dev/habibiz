import React, { useState, useEffect, useRef } from 'react';
import {
  Save,
  RefreshCw,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  Sliders,
  Sparkles,
  Image as ImageIcon,
  RotateCcw,
} from 'lucide-react';
import SplashScreen from '../SplashScreen.tsx';
import {
  SplashConfigService,
  SplashScreenConfig,
  SplashSponsorConfig,
  SponsorLogoStyle,
  DEFAULT_SPLASH_CONFIG,
  compressLogoFile,
} from '../../services/splashConfigService.ts';

interface SplashScreenAdminSectionProps {
  adminEmail?: string;
  onNotice?: (message: string) => void;
}

const BRAND_TOGGLES: Array<{ key: keyof SplashScreenConfig; label: string; hint: string }> = [
  { key: 'showBismillah', label: 'Show Bismillah', hint: 'Display Arabic Bismillah above the logo' },
  { key: 'showSubtitle', label: 'Show Subtitle', hint: 'Display tagline beneath the app title' },
  { key: 'showSponsorsRow', label: 'Show Sponsors Row', hint: 'Display sponsor logos footer strip' },
  { key: 'showOrbitalRings', label: 'Show Orbital Rings', hint: 'Subtle circular gold rings behind logo' },
  { key: 'showProgressBar', label: 'Show Progress Bar', hint: 'Bottom hairline loading progress bar' },
  { key: 'showSkipButton', label: 'Show Skip Button', hint: 'Allow users to dismiss splash early' },
  { key: 'showSoundToggle', label: 'Show Sound Chime', hint: '528Hz harmonic chime toggle button' },
];

export default function SplashScreenAdminSection({
  adminEmail,
  onNotice,
}: SplashScreenAdminSectionProps) {
  const [draft, setDraft] = useState<SplashScreenConfig>(() => SplashConfigService.getConfig());
  const [brandingOpen, setBrandingOpen] = useState(false);
  const [expandedSponsorId, setExpandedSponsorId] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    let active = true;
    SplashConfigService.refreshFromServer().then((serverCfg) => {
      if (!active) return;
      setDraft(serverCfg);
      setHasUnsavedChanges(false);
    });
    const unsub = SplashConfigService.subscribe((next) => {
      if (!active) return;
      setDraft(next);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const patchDraft = (partial: Partial<SplashScreenConfig>) => {
    setDraft((prev) => ({ ...prev, ...partial }));
    setHasUnsavedChanges(true);
    setFeedback(null);
  };

  const patchSponsor = (index: number, partial: Partial<SplashSponsorConfig>) => {
    setDraft((prev) => ({
      ...prev,
      sponsors: prev.sponsors.map((sp, idx) => (idx === index ? { ...sp, ...partial } : sp)),
    }));
    setHasUnsavedChanges(true);
    setFeedback(null);
  };

  const moveSponsor = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= draft.sponsors.length) return;
    setDraft((prev) => {
      const next = [...prev.sponsors];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, sponsors: next };
    });
    setHasUnsavedChanges(true);
    setFeedback(null);
  };

  const addSponsor = () => {
    if (draft.sponsors.length >= 6) {
      setFeedback({ ok: false, msg: 'Maximum of 6 sponsors can be configured for the splash screen.' });
      return;
    }
    const id = `sponsor_${Date.now()}`;
    const newSponsor: SplashSponsorConfig = {
      id,
      name: 'New Sponsor',
      subtitle: 'Partner',
      logoUrl: '',
      logoStyle: 'monogram',
      bgColor: '#0A2520',
      borderColor: 'rgba(245, 208, 97, 0.35)',
      textColor: '#FFFFFF',
      subtitleColor: '#F5D061',
      imageFit: 'contain',
      hideTextWhenLogo: false,
      enabled: true,
    };
    setDraft((prev) => ({ ...prev, sponsors: [...prev.sponsors, newSponsor] }));
    setExpandedSponsorId(id);
    setHasUnsavedChanges(true);
    setFeedback(null);
  };

  const removeSponsor = (index: number) => {
    const removed = draft.sponsors[index];
    setDraft((prev) => ({
      ...prev,
      sponsors: prev.sponsors.filter((_, idx) => idx !== index),
    }));
    if (expandedSponsorId === removed?.id) setExpandedSponsorId(null);
    setHasUnsavedChanges(true);
    setFeedback(null);
  };

  const handleUploadImage = async (
    targetKey: string,
    file: File | undefined,
    onSuccess: (dataUrl: string) => void,
    maxDim = 420
  ) => {
    if (!file) return;
    setUploadingTarget(targetKey);
    setFeedback(null);
    try {
      const compressed = await compressLogoFile(file, maxDim, 140_000);
      onSuccess(compressed);
    } catch (err: any) {
      setFeedback({ ok: false, msg: err?.message || 'Failed to process image.' });
    } finally {
      setUploadingTarget(null);
      const input = fileInputRefs.current[targetKey];
      if (input) input.value = '';
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    const res = await SplashConfigService.saveConfig(draft, adminEmail);
    setSaving(false);
    if (res.ok) {
      setHasUnsavedChanges(false);
      const msg = 'Splash screen settings saved and synced live.';
      setFeedback({ ok: true, msg });
      onNotice?.(msg);
    } else {
      setFeedback({ ok: false, msg: res.error || 'Could not save splash settings.' });
    }
  };

  const handleResetDefaults = async () => {
    setResetting(true);
    setFeedback(null);
    const res = await SplashConfigService.resetToDefaults();
    setResetting(false);
    if (res.ok) {
      setDraft(SplashConfigService.getConfig());
      setHasUnsavedChanges(false);
      setExpandedSponsorId(null);
      const msg = 'Splash screen reset to default Habibi + Aloha + Firdaws + ISIS Wrist branding.';
      setFeedback({ ok: true, msg });
      onNotice?.(msg);
    } else {
      setFeedback({ ok: false, msg: res.error || 'Could not reset splash screen settings.' });
    }
  };

  const enabledCount = draft.sponsors.filter((s) => s.enabled).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-white/10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest flex-wrap">
            <span className="text-amber-300 flex items-center gap-1.5">
              <Sparkles size={12} /> Launch Screen Studio
            </span>
            <span className="text-white/25">·</span>
            <span className="text-slate-400 font-mono normal-case">/admin_config/splash_settings</span>
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight">Splash Screen &amp; Sponsors</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Customize the single Habibi launch screen, upload sponsor logos, reorder or toggle visibility, and preview changes before saving.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setPreviewKey((k) => k + 1)}
            className="px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw size={13} />
            <span>Replay Preview</span>
          </button>

          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={resetting || saving}
            className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-bold text-rose-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
          >
            <RefreshCw size={13} className={resetting ? 'animate-spin' : ''} />
            <span>{resetting ? 'Resetting...' : 'Reset Defaults'}</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || resetting}
            className="px-4 py-2.5 rounded-xl bg-brand-primary hover:brightness-110 text-brand-depth text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-lg transition-all"
          >
            <Save size={14} />
            <span>{saving ? 'Saving...' : 'Save Live'}</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-3 rounded-2xl border text-xs font-bold flex items-center gap-2.5 ${
            feedback.ok
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
          }`}
        >
          {feedback.ok ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}
          <span>{feedback.msg}</span>
        </div>
      )}

      {hasUnsavedChanges && !feedback && (
        <div className="px-4 py-2.5 rounded-xl border border-amber-400/30 bg-amber-400/10 text-amber-200 text-xs font-bold flex items-center gap-2">
          <AlertTriangle size={14} />
          <span>You have unsaved changes. Tap &quot;Save Live&quot; to publish them.</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Controls & Editors */}
        <div className="xl:col-span-7 space-y-4">
          {/* Collapsible Branding & Visibility Toggles */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
            <button
              type="button"
              onClick={() => setBrandingOpen((o) => !o)}
              aria-expanded={brandingOpen}
              className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-brand-primary/15 border border-brand-primary/30 text-brand-primary flex items-center justify-center shrink-0">
                  <Sliders size={16} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white truncate">
                    Branding, Copy &amp; Visibility Toggles
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate">
                    Center logo, title, Bismillah, backdrop &amp; {(draft.durationMs / 1000).toFixed(1)}s duration
                  </p>
                </div>
              </div>
              <ChevronDown
                size={18}
                className={`text-slate-300 shrink-0 transition-transform ${brandingOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {brandingOpen && (
              <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-white/10 space-y-5">
                {/* Brand Logo & Background Upload */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                      Center Brand Logo
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={draft.brandLogoUrl}
                        onChange={(e) => patchDraft({ brandLogoUrl: e.target.value })}
                        placeholder="/habibi-logo.png or https://..."
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-white/10 bg-black/30 text-xs text-white outline-none focus:border-brand-primary"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRefs.current['brand-logo']?.click()}
                        disabled={uploadingTarget === 'brand-logo'}
                        className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
                        title="Upload Logo"
                      >
                        <Upload size={13} />
                        <span>{uploadingTarget === 'brand-logo' ? '...' : 'Upload'}</span>
                      </button>
                      <input
                        ref={(el) => { fileInputRefs.current['brand-logo'] = el; }}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleUploadImage('brand-logo', e.target.files?.[0], (url) =>
                            patchDraft({ brandLogoUrl: url })
                          )
                        }
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => patchDraft({ brandLogoUrl: DEFAULT_SPLASH_CONFIG.brandLogoUrl })}
                      className="text-[10px] font-bold text-amber-300 hover:underline cursor-pointer"
                    >
                      Use default Habibi logo
                    </button>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                      Custom Backdrop Image (Optional)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={draft.backgroundImageUrl}
                        onChange={(e) => patchDraft({ backgroundImageUrl: e.target.value })}
                        placeholder="Leave blank for default sanctuary backdrop"
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-white/10 bg-black/30 text-xs text-white outline-none focus:border-brand-primary"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRefs.current['brand-bg']?.click()}
                        disabled={uploadingTarget === 'brand-bg'}
                        className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        <Upload size={13} />
                        <span>{uploadingTarget === 'brand-bg' ? '...' : 'Upload'}</span>
                      </button>
                      <input
                        ref={(el) => { fileInputRefs.current['brand-bg'] = el; }}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleUploadImage('brand-bg', e.target.files?.[0], (url) =>
                            patchDraft({ backgroundImageUrl: url }),
                            720
                          )
                        }
                      />
                    </div>
                    {draft.backgroundImageUrl && (
                      <button
                        type="button"
                        onClick={() => patchDraft({ backgroundImageUrl: '' })}
                        className="text-[10px] font-bold text-rose-300 hover:underline cursor-pointer"
                      >
                        Clear custom backdrop
                      </button>
                    )}
                  </div>
                </div>

                {/* Copy Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                      App Title
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={draft.brandTitle}
                      onChange={(e) => patchDraft({ brandTitle: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-white/10 bg-black/30 text-xs text-white outline-none focus:border-brand-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                      Tagline Subtitle
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={draft.brandSubtitle}
                      onChange={(e) => patchDraft({ brandSubtitle: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-white/10 bg-black/30 text-xs text-white outline-none focus:border-brand-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                      Bismillah Text
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={draft.bismillahText}
                      onChange={(e) => patchDraft({ bismillahText: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-white/10 bg-black/30 text-xs text-white outline-none focus:border-brand-primary text-right"
                      dir="rtl"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                      Sponsors Heading Label
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={draft.sponsorsLabel}
                      onChange={(e) => patchDraft({ sponsorsLabel: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-white/10 bg-black/30 text-xs text-white outline-none focus:border-brand-primary"
                    />
                  </div>
                </div>

                {/* Duration Slider */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Splash Duration
                    </label>
                    <span className="font-mono font-bold text-amber-300">
                      {(draft.durationMs / 1000).toFixed(1)}s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={800}
                    max={6000}
                    step={200}
                    value={draft.durationMs}
                    onChange={(e) => patchDraft({ durationMs: Number(e.target.value) })}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                {/* Toggle Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {BRAND_TOGGLES.map((t) => {
                    const checked = Boolean(draft[t.key]);
                    return (
                      <button
                        key={String(t.key)}
                        type="button"
                        onClick={() => patchDraft({ [t.key]: !checked } as Partial<SplashScreenConfig>)}
                        aria-pressed={checked}
                        className={`px-3 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition-all ${
                          checked
                            ? 'bg-emerald-500/10 border-emerald-400/35 text-white'
                            : 'bg-black/20 border-white/10 text-slate-400'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{t.label}</p>
                          <p className="text-[10px] text-slate-400 truncate">{t.hint}</p>
                        </div>
                        <span
                          className={`w-8 h-4.5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                            checked ? 'bg-emerald-400 justify-end' : 'bg-white/15 justify-start'
                          }`}
                        >
                          <span className="w-3.5 h-3.5 rounded-full bg-white shadow" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Sponsors List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                  Sponsors ({enabledCount} active / {draft.sponsors.length} total)
                </h3>
                <p className="text-[11px] text-slate-400">
                  Tap any sponsor row to edit its logo, colors, fit mode, or label.
                </p>
              </div>
              <button
                type="button"
                onClick={addSponsor}
                disabled={draft.sponsors.length >= 6}
                className="px-3 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 shrink-0"
              >
                <Plus size={14} />
                <span>Add Sponsor</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {draft.sponsors.map((sp, idx) => {
                const isOpen = expandedSponsorId === sp.id;
                const uploadKey = `sponsor-${sp.id}`;
                return (
                  <div
                    key={sp.id}
                    className={`rounded-2xl border overflow-hidden transition-colors ${
                      sp.enabled
                        ? 'border-white/10 bg-white/[0.03]'
                        : 'border-white/5 bg-black/20 opacity-75'
                    }`}
                  >
                    <div className="px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedSponsorId(isOpen ? null : sp.id)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div
                          style={{ backgroundColor: sp.bgColor, borderColor: sp.borderColor }}
                          className="w-9 h-9 rounded-lg border flex items-center justify-center overflow-hidden shrink-0"
                        >
                          {sp.logoStyle === 'image' && sp.logoUrl ? (
                            <img src={sp.logoUrl} alt="" className="w-full h-full object-contain" />
                          ) : (
                            <ImageIcon size={14} style={{ color: sp.textColor }} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-black text-white truncate">
                            {sp.name || 'Unnamed Sponsor'}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">
                            {sp.subtitle || sp.logoStyle.replace('_', ' ')} · {sp.enabled ? 'Visible' : 'Hidden'}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => patchSponsor(idx, { enabled: !sp.enabled })}
                          className={`p-1.5 rounded-lg border cursor-pointer ${
                            sp.enabled
                              ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-300'
                              : 'border-white/10 bg-white/5 text-slate-400'
                          }`}
                          title={sp.enabled ? 'Hide sponsor' : 'Show sponsor'}
                        >
                          {sp.enabled ? <Eye size={13} /> : <EyeOff size={13} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSponsor(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSponsor(idx, 1)}
                          disabled={idx === draft.sponsors.length - 1}
                          className="p-1.5 rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSponsor(idx)}
                          className="p-1.5 rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                          title="Delete sponsor"
                        >
                          <Trash2 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setExpandedSponsorId(isOpen ? null : sp.id)}
                          className="p-1.5 text-slate-300 cursor-pointer"
                        >
                          <ChevronDown size={15} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="px-4 pb-4 pt-3 border-t border-white/10 space-y-3.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                              Sponsor Name
                            </label>
                            <input
                              type="text"
                              maxLength={48}
                              value={sp.name}
                              onChange={(e) => patchSponsor(idx, { name: e.target.value })}
                              className="w-full px-3 py-2 rounded-xl border border-white/10 bg-black/30 text-xs text-white outline-none focus:border-brand-primary"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                              Subtitle
                            </label>
                            <input
                              type="text"
                              maxLength={48}
                              value={sp.subtitle}
                              onChange={(e) => patchSponsor(idx, { subtitle: e.target.value })}
                              className="w-full px-3 py-2 rounded-xl border border-white/10 bg-black/30 text-xs text-white outline-none focus:border-brand-primary"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                              Logo Style
                            </label>
                            <select
                              value={sp.logoStyle}
                              onChange={(e) =>
                                patchSponsor(idx, { logoStyle: e.target.value as SponsorLogoStyle })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-white/10 bg-slate-900 text-xs text-white outline-none focus:border-brand-primary"
                            >
                              <option value="image">Custom Logo Image</option>
                              <option value="firdaws_emblem">Built-in Firdaws Emblem</option>
                              <option value="isis_emblem">Built-in ISIS Wrist Emblem</option>
                              <option value="monogram">Initials Monogram</option>
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                              Image Fit
                            </label>
                            <select
                              value={sp.imageFit}
                              onChange={(e) =>
                                patchSponsor(idx, { imageFit: e.target.value as 'cover' | 'contain' })
                              }
                              className="w-full px-3 py-2 rounded-xl border border-white/10 bg-slate-900 text-xs text-white outline-none focus:border-brand-primary"
                            >
                              <option value="contain">Contain (fit whole logo)</option>
                              <option value="cover">Cover (fill wide card)</option>
                            </select>
                          </div>
                        </div>

                        {sp.logoStyle === 'image' && (
                          <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                              Logo Image URL or Upload
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={sp.logoUrl}
                                onChange={(e) => patchSponsor(idx, { logoUrl: e.target.value })}
                                placeholder="https://... or /assets/..."
                                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-white/10 bg-black/30 text-xs text-white outline-none focus:border-brand-primary"
                              />
                              <button
                                type="button"
                                onClick={() => fileInputRefs.current[uploadKey]?.click()}
                                disabled={uploadingTarget === uploadKey}
                                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-50"
                              >
                                <Upload size={13} />
                                <span>{uploadingTarget === uploadKey ? '...' : 'Upload'}</span>
                              </button>
                              <input
                                ref={(el) => { fileInputRefs.current[uploadKey] = el; }}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                  handleUploadImage(uploadKey, e.target.files?.[0], (url) =>
                                    patchSponsor(idx, { logoUrl: url, logoStyle: 'image' })
                                  )
                                }
                              />
                            </div>
                            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-0.5">
                              <input
                                type="checkbox"
                                checked={sp.hideTextWhenLogo}
                                onChange={(e) => patchSponsor(idx, { hideTextWhenLogo: e.target.checked })}
                                className="accent-amber-400"
                              />
                              <span>Logo image already includes sponsor text (hide label)</span>
                            </label>
                          </div>
                        )}

                        {/* Colors */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          {(
                            [
                              ['bgColor', 'Card BG'],
                              ['borderColor', 'Border'],
                              ['textColor', 'Name'],
                              ['subtitleColor', 'Subtitle'],
                            ] as const
                          ).map(([field, label]) => (
                            <div key={field} className="space-y-1">
                              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                {label}
                              </label>
                              <input
                                type="text"
                                value={sp[field]}
                                onChange={(e) => patchSponsor(idx, { [field]: e.target.value })}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-white/10 bg-black/30 text-[11px] font-mono text-white outline-none focus:border-brand-primary"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Live Mobile Splash Preview */}
        <div className="xl:col-span-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs px-1">
            <span className="font-black uppercase tracking-wider text-slate-300">Live Preview</span>
            <span className="text-[10px] font-mono text-slate-400">
              {(draft.durationMs / 1000).toFixed(1)}s · {enabledCount} sponsor{enabledCount === 1 ? '' : 's'}
            </span>
          </div>
          <div className="rounded-[28px] border-[6px] border-slate-800 bg-black shadow-2xl overflow-hidden max-w-[380px] mx-auto aspect-[9/16] relative">
            <SplashScreen key={previewKey} configOverride={draft} previewMode />
          </div>
        </div>
      </div>
    </div>
  );
}
