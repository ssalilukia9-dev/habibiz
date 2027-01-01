import React, { useState, useEffect } from 'react';
import {
  Video,
  Plus,
  Trash2,
  Save,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Play,
  Layers,
} from 'lucide-react';
import {
  PILLAR_MEDIA_GUIDES,
  PILLAR_ORDER,
  PILLAR_VIDEO_CATEGORIES,
  PillarMediaGuide,
  PillarVideoCategory,
  VideoItem,
  VideoTimestamp,
} from '../../data/fivePillarsMediaData.ts';
import {
  FivePillarsMediaService,
  extractYouTubeId,
  parseTimeToSeconds,
} from '../../services/fivePillarsMediaService.ts';

interface FivePillarsVideosAdminSectionProps {
  adminEmail?: string;
  onNotice?: (message: string) => void;
}

export default function FivePillarsVideosAdminSection({
  adminEmail,
  onNotice,
}: FivePillarsVideosAdminSectionProps) {
  const [guides, setGuides] = useState<Record<string, PillarMediaGuide>>(() =>
    FivePillarsMediaService.getGuides()
  );
  const [selectedPillarId, setSelectedPillarId] = useState<string>('salah');
  const [draftVideos, setDraftVideos] = useState<VideoItem[]>([]);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    const unsub = FivePillarsMediaService.subscribe((next) => {
      setGuides(next);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const guide = guides[selectedPillarId] || PILLAR_MEDIA_GUIDES.salah;
    setDraftVideos(guide.videos.map((v) => ({ ...v, keyTimestamps: [...(v.keyTimestamps || [])] })));
    setHasUnsavedChanges(false);
    setFeedback(null);
    setExpandedCards({});
    setExpandedChapters({});
  }, [selectedPillarId, guides]);

  const activeGuide = guides[selectedPillarId] || PILLAR_MEDIA_GUIDES.salah;

  const updateVideoField = <K extends keyof VideoItem>(index: number, field: K, value: VideoItem[K]) => {
    setDraftVideos((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const updated: VideoItem = { ...item, [field]: value };
        if (field === 'videoUrl') {
          const parsedId = extractYouTubeId(String(value));
          if (parsedId) {
            updated.embedId = parsedId;
            if (!updated.thumbnailUrl || updated.thumbnailUrl.includes('ytimg.com')) {
              updated.thumbnailUrl = `https://i.ytimg.com/vi/${parsedId}/hqdefault.jpg`;
            }
          }
        }
        if (field === 'embedId') {
          const parsedId = extractYouTubeId(String(value)) || String(value).trim();
          updated.embedId = parsedId;
          if (parsedId && (!updated.videoUrl || updated.videoUrl.includes('youtube'))) {
            updated.videoUrl = `https://www.youtube.com/watch?v=${parsedId}`;
          }
        }
        return updated;
      })
    );
    setHasUnsavedChanges(true);
    setFeedback(null);
  };

  const handleAddVideo = () => {
    const newId = `${selectedPillarId}_custom_${Date.now()}`;
    const newVideo: VideoItem = {
      id: newId,
      title: `New ${activeGuide.pillarName} Video`,
      subtitle: 'Step-by-step authentic visual guide',
      speaker: 'Verified Islamic Teacher',
      duration: '10:00',
      videoUrl: '',
      embedId: '',
      thumbnailUrl: '',
      category: 'Step-by-Step',
      description: '',
      keyTimestamps: [],
    };
    setDraftVideos((prev) => [...prev, newVideo]);
    setExpandedCards((prev) => ({ ...prev, [newId]: true }));
    setHasUnsavedChanges(true);
    setFeedback(null);
  };

  const handleRemoveVideo = (index: number) => {
    if (draftVideos.length <= 1) {
      setFeedback({ ok: false, msg: 'Keep at least 1 video per pillar, or use Reset Default.' });
      return;
    }
    setDraftVideos((prev) => prev.filter((_, idx) => idx !== index));
    setHasUnsavedChanges(true);
    setFeedback(null);
  };

  const handleMoveVideo = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draftVideos.length) return;
    setDraftVideos((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
    setHasUnsavedChanges(true);
    setFeedback(null);
  };

  const handleAddTimestamp = (videoIndex: number) => {
    setDraftVideos((prev) =>
      prev.map((v, idx) =>
        idx === videoIndex
          ? {
              ...v,
              keyTimestamps: [...(v.keyTimestamps || []), { time: '00:00', seconds: 0, title: '', note: '' }],
            }
          : v
      )
    );
    setHasUnsavedChanges(true);
  };

  const handleUpdateTimestamp = (
    videoIndex: number,
    tsIndex: number,
    field: keyof VideoTimestamp,
    value: string
  ) => {
    setDraftVideos((prev) =>
      prev.map((v, idx) => {
        if (idx !== videoIndex) return v;
        const nextTs = [...(v.keyTimestamps || [])];
        const curr = { ...nextTs[tsIndex] };
        if (field === 'time') {
          curr.time = value;
          curr.seconds = parseTimeToSeconds(value);
        } else if (field === 'title') {
          curr.title = value;
        } else if (field === 'note') {
          curr.note = value;
        }
        nextTs[tsIndex] = curr;
        return { ...v, keyTimestamps: nextTs };
      })
    );
    setHasUnsavedChanges(true);
  };

  const handleRemoveTimestamp = (videoIndex: number, tsIndex: number) => {
    setDraftVideos((prev) =>
      prev.map((v, idx) =>
        idx === videoIndex
          ? { ...v, keyTimestamps: (v.keyTimestamps || []).filter((_, ti) => ti !== tsIndex) }
          : v
      )
    );
    setHasUnsavedChanges(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    const res = await FivePillarsMediaService.savePillarVideos(selectedPillarId, draftVideos, adminEmail);
    setSaving(false);
    if (res.ok) {
      setHasUnsavedChanges(false);
      setFeedback({ ok: true, msg: `Saved ${draftVideos.length} video(s) for ${activeGuide.pillarName}. Live for all users!` });
      onNotice?.(`Five Pillars (${activeGuide.pillarName}) videos updated.`);
    } else {
      setFeedback({ ok: false, msg: res.error || 'Failed to save video changes.' });
    }
  };

  const handleResetPillar = async () => {
    setResetting(true);
    setFeedback(null);
    const res = await FivePillarsMediaService.resetPillarToDefault(selectedPillarId, adminEmail);
    setResetting(false);
    if (res.ok) {
      setHasUnsavedChanges(false);
      setFeedback({ ok: true, msg: `${activeGuide.pillarName} restored to default curated videos.` });
      onNotice?.(`Restored default videos for ${activeGuide.pillarName}.`);
    } else {
      setFeedback({ ok: false, msg: res.error || 'Failed to restore defaults.' });
    }
  };

  const totalVideosCount = PILLAR_ORDER.reduce((sum, key) => sum + (guides[key]?.videos.length || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-5 border-b border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest">
            <span className="text-amber-400 flex items-center gap-1.5">
              <Video size={13} /> Five Pillars Master Guide Studio
            </span>
            <span className="text-white/25">·</span>
            <span className="text-emerald-400 tabular-nums">{totalVideosCount} Total Videos Live</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Edit Five Pillars Guide Videos
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Paste any YouTube link or video ID to update the master guide tutorials shown inside the Five Pillars section. Changes sync live to all users via Cloud Firestore.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetPillar}
            disabled={resetting || saving}
            className="px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50"
          >
            <RefreshCw size={14} className={resetting ? 'animate-spin' : ''} />
            <span>Reset Pillar</span>
          </button>

          <button
            type="button"
            onClick={handleAddVideo}
            className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/15 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <Plus size={14} />
            <span>Add Video</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || resetting}
            className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50 ${
              hasUnsavedChanges
                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 shadow-lg shadow-amber-400/20'
                : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
            }`}
          >
            <Save size={14} />
            <span>{saving ? 'Saving...' : hasUnsavedChanges ? 'Save Changes*' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {/* Inline Feedback */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold flex items-center gap-2.5 ${
            feedback.ok
              ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-400/30 text-rose-300'
          }`}
        >
          {feedback.ok ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span>{feedback.msg}</span>
        </div>
      )}

      {/* Pillar Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {PILLAR_ORDER.map((key, idx) => {
          const g = guides[key] || PILLAR_MEDIA_GUIDES[key];
          const isActive = selectedPillarId === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedPillarId(key)}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                isActive
                  ? 'bg-amber-400/15 border-amber-400/50 text-white shadow-md'
                  : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.07]'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className={isActive ? 'text-amber-300 font-bold' : 'text-slate-500'}>#{idx + 1}</span>
                <span className="text-slate-400 tabular-nums">{g.videos.length} vid{g.videos.length === 1 ? '' : 's'}</span>
              </div>
              <p className="text-xs font-black mt-1 truncate">{g.pillarName}</p>
              <p className="text-[11px] font-arabic text-amber-300/80 truncate">{g.pillarArabic}</p>
            </button>
          );
        })}
      </div>

      {/* Video Cards Editor List (collapsed by default) */}
      <div className="space-y-3">
        {draftVideos.map((vid, index) => {
          const isOpen = !!expandedCards[vid.id];
          const isChaptersOpen = !!expandedChapters[vid.id];
          const previewEmbedId = extractYouTubeId(vid.embedId || vid.videoUrl);
          const thumbSrc =
            vid.thumbnailUrl ||
            (previewEmbedId ? `https://i.ytimg.com/vi/${previewEmbedId}/hqdefault.jpg` : '');

          return (
            <div
              key={vid.id}
              className="rounded-2xl bg-gradient-to-br from-brand-sidebar/80 via-[#081b28]/75 to-brand-depth/90 border border-white/10 overflow-hidden shadow-lg"
            >
              {/* Collapsible Header */}
              <div
                onClick={() => setExpandedCards((prev) => ({ ...prev, [vid.id]: !prev[vid.id] }))}
                className="p-3.5 sm:p-4 flex items-center justify-between gap-3 cursor-pointer hover:bg-white/[0.03] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-16 h-10 sm:w-20 sm:h-12 rounded-lg bg-slate-900 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center">
                    {thumbSrc ? (
                      <img src={thumbSrc} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <Play size={16} className="text-amber-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[10px] font-bold">
                      <span className="text-amber-300 uppercase">{vid.category}</span>
                      <span className="text-slate-600">·</span>
                      <span className="font-mono text-slate-400">{vid.duration || '—'}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-400">{vid.keyTimestamps?.length || 0} chapters</span>
                    </div>
                    <h4 className="text-xs sm:text-sm font-black text-white truncate">{vid.title || 'Untitled Video'}</h4>
                    <p className="text-[11px] text-slate-400 truncate">{vid.videoUrl || `ID: ${vid.embedId || 'Not set'}`}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => handleMoveVideo(index, -1)}
                    disabled={index === 0}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 disabled:opacity-30 cursor-pointer"
                    title="Move Up"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveVideo(index, 1)}
                    disabled={index === draftVideos.length - 1}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 disabled:opacity-30 cursor-pointer"
                    title="Move Down"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveVideo(index)}
                    className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white cursor-pointer transition-colors"
                    title="Delete Video"
                  >
                    <Trash2 size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedCards((prev) => ({ ...prev, [vid.id]: !prev[vid.id] }))}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
                    aria-label={isOpen ? 'Collapse editor' : 'Expand editor'}
                  >
                    <ChevronDown size={16} className={`transition-transform duration-200 ${isOpen ? 'rotate-180 text-amber-300' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Editor Body */}
              {isOpen && (
                <div className="p-4 pt-2 border-t border-white/10 space-y-4 bg-black/20">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <label className="space-y-1 block">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Video Title</span>
                      <input
                        type="text"
                        value={vid.title}
                        onChange={(e) => updateVideoField(index, 'title', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 focus:border-amber-400 text-xs text-white outline-none"
                      />
                    </label>

                    <label className="space-y-1 block">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Subtitle</span>
                      <input
                        type="text"
                        value={vid.subtitle}
                        onChange={(e) => updateVideoField(index, 'subtitle', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 focus:border-amber-400 text-xs text-white outline-none"
                      />
                    </label>

                    <label className="space-y-1 block md:col-span-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                          YouTube URL or Video ID
                        </span>
                        {previewEmbedId && (
                          <a
                            href={`https://www.youtube.com/watch?v=${previewEmbedId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] font-bold text-amber-300 hover:underline flex items-center gap-1"
                          >
                            <span>Preview ID: {previewEmbedId}</span>
                            <ExternalLink size={10} />
                          </a>
                        )}
                      </div>
                      <input
                        type="text"
                        value={vid.videoUrl}
                        onChange={(e) => updateVideoField(index, 'videoUrl', e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=... or youtu.be/..."
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 focus:border-amber-400 text-xs text-white font-mono outline-none"
                      />
                    </label>

                    <label className="space-y-1 block">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Presenter / Channel</span>
                      <input
                        type="text"
                        value={vid.speaker}
                        onChange={(e) => updateVideoField(index, 'speaker', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 focus:border-amber-400 text-xs text-white outline-none"
                      />
                    </label>

                    <div className="grid grid-cols-2 gap-3">
                      <label className="space-y-1 block">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Duration</span>
                        <input
                          type="text"
                          value={vid.duration}
                          onChange={(e) => updateVideoField(index, 'duration', e.target.value)}
                          placeholder="12:30"
                          className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 focus:border-amber-400 text-xs text-white font-mono outline-none"
                        />
                      </label>

                      <label className="space-y-1 block">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Category</span>
                        <select
                          value={vid.category}
                          onChange={(e) => updateVideoField(index, 'category', e.target.value as PillarVideoCategory)}
                          className="w-full px-2.5 py-2 rounded-xl bg-black/60 border border-white/10 focus:border-amber-400 text-xs text-white outline-none"
                        >
                          {PILLAR_VIDEO_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <label className="space-y-1 block md:col-span-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        Custom Thumbnail URL (optional — auto-fills from YouTube)
                      </span>
                      <input
                        type="text"
                        value={vid.thumbnailUrl}
                        onChange={(e) => updateVideoField(index, 'thumbnailUrl', e.target.value)}
                        placeholder="https://..."
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 focus:border-amber-400 text-xs text-white outline-none"
                      />
                    </label>

                    <label className="space-y-1 block md:col-span-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Description</span>
                      <textarea
                        rows={2}
                        value={vid.description}
                        onChange={(e) => updateVideoField(index, 'description', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 focus:border-amber-400 text-xs text-white outline-none resize-y"
                      />
                    </label>
                  </div>

                  {/* Collapsible Chapters Dropdown (Closed by default) */}
                  <div className="rounded-xl border border-white/10 bg-white/[0.02] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setExpandedChapters((prev) => ({ ...prev, [vid.id]: !prev[vid.id] }))}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-slate-200 hover:bg-white/[0.04] cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Clock size={13} className="text-amber-400" />
                        <span>Chapter Timestamps ({vid.keyTimestamps?.length || 0})</span>
                      </span>
                      <ChevronDown size={15} className={`transition-transform ${isChaptersOpen ? 'rotate-180 text-amber-300' : ''}`} />
                    </button>

                    {isChaptersOpen && (
                      <div className="p-3 pt-2 border-t border-white/10 space-y-2">
                        {(vid.keyTimestamps || []).map((ts, tsIdx) => (
                          <div key={tsIdx} className="grid grid-cols-12 gap-2 items-center">
                            <input
                              type="text"
                              value={ts.time}
                              onChange={(e) => handleUpdateTimestamp(index, tsIdx, 'time', e.target.value)}
                              placeholder="02:30"
                              className="col-span-3 sm:col-span-2 px-2 py-1.5 rounded-lg bg-black/50 border border-white/10 text-[11px] font-mono text-amber-300 outline-none"
                            />
                            <input
                              type="text"
                              value={ts.title}
                              onChange={(e) => handleUpdateTimestamp(index, tsIdx, 'title', e.target.value)}
                              placeholder="Chapter title"
                              className="col-span-8 sm:col-span-4 px-2 py-1.5 rounded-lg bg-black/50 border border-white/10 text-[11px] text-white outline-none"
                            />
                            <input
                              type="text"
                              value={ts.note}
                              onChange={(e) => handleUpdateTimestamp(index, tsIdx, 'note', e.target.value)}
                              placeholder="Short note"
                              className="col-span-10 sm:col-span-5 px-2 py-1.5 rounded-lg bg-black/50 border border-white/10 text-[11px] text-slate-300 outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveTimestamp(index, tsIdx)}
                              className="col-span-2 sm:col-span-1 p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/20 flex items-center justify-center cursor-pointer"
                              title="Remove Chapter"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => handleAddTimestamp(index)}
                          className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus size={12} />
                          <span>Add Chapter Timestamp</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Quick summary footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-2 border-t border-white/10">
        <span className="flex items-center gap-1.5">
          <Layers size={12} className="text-amber-400" />
          <span>Editing {activeGuide.pillarName} ({draftVideos.length} videos)</span>
        </span>
        {FivePillarsMediaService.lastUpdatedBy && (
          <span>
            Last updated by <strong className="text-slate-200">{FivePillarsMediaService.lastUpdatedBy}</strong>
          </span>
        )}
      </div>
    </div>
  );
}
