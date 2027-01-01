import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Gamepad2,
  BookOpen,
  Languages,
  Hand,
  Music,
  Video,
  MessageSquare,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Save,
  X,
  RefreshCw,
  Search,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Star,
} from 'lucide-react';
import ConfirmDialog from '../ConfirmDialog.tsx';
import {
  HabibiKidsService,
  KIDS_COLLECTIONS,
  KIDS_DIFFICULTY_META,
  KidsDifficulty,
  KidsGameItem,
  KidsGameQuestion,
  KidsGameType,
  KidsArabicLessonItem,
  KidsQuranItem,
  KidsQuranVerse,
  KidsSalahGroup,
  KidsSalahStepItem,
  KidsNasheedCategory,
  KidsNasheedItem,
  KidsVideoItem,
  KidsVideoComment,
  getVideoThumbnail,
  isBuiltInDefaultGameId,
  isBuiltInDefaultArabicId,
  isBuiltInDefaultQuranId,
  isBuiltInDefaultSalahId,
} from '../../services/habibiKidsService.ts';
import { loadStarterHabibiKidsLibrary } from '../../data/habibiKidsStarterContent.ts';
import { loadAll40HabibiKidsGames } from '../../data/habibiKidsGamesPack.ts';

type AdminKidsSubTab =
  | 'games'
  | 'arabic'
  | 'quran'
  | 'salah'
  | 'nasheeds'
  | 'videos'
  | 'moderation';

interface HabibiKidsAdminPanelProps {
  currentUser?: any;
  onNotice?: (msg: string) => void;
}

const INPUT_CLASS =
  'w-full rounded-xl bg-brand-depth border border-brand-border px-3.5 py-2.5 text-sm text-app-text placeholder-slate-500 focus:outline-none focus:border-brand-primary transition-colors';
const LABEL_CLASS = 'block text-xs font-semibold text-app-text-muted mb-1';

export default function HabibiKidsAdminPanel({
  currentUser,
  onNotice,
}: HabibiKidsAdminPanelProps) {
  const adminUid = currentUser?.uid || currentUser?.id;

  const [subTab, setSubTab] = useState<AdminKidsSubTab>('games');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [gameLevelFilter, setGameLevelFilter] = useState<'all' | KidsDifficulty>('all');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Loaded data
  const [games, setGames] = useState<KidsGameItem[]>([]);
  const [arabic, setArabic] = useState<KidsArabicLessonItem[]>([]);
  const [quran, setQuran] = useState<KidsQuranItem[]>([]);
  const [salah, setSalah] = useState<KidsSalahStepItem[]>([]);
  const [nasheeds, setNasheeds] = useState<KidsNasheedItem[]>([]);
  const [videos, setVideos] = useState<KidsVideoItem[]>([]);

  // Moderation state
  const [modVideoId, setModVideoId] = useState<string>('');
  const [modComments, setModComments] = useState<KidsVideoComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);

  // Editor state
  const [editingType, setEditingType] = useState<AdminKidsSubTab | null>(null);
  const [draftGame, setDraftGame] = useState<Partial<KidsGameItem> | null>(null);
  const [draftArabic, setDraftArabic] = useState<Partial<KidsArabicLessonItem> | null>(null);
  const [draftQuran, setDraftQuran] = useState<Partial<KidsQuranItem> | null>(null);
  const [draftSalah, setDraftSalah] = useState<Partial<KidsSalahStepItem> | null>(null);
  const [draftNasheed, setDraftNasheed] = useState<Partial<KidsNasheedItem> | null>(null);
  const [draftVideo, setDraftVideo] = useState<Partial<KidsVideoItem> | null>(null);

  // Confirm dialogs
  const [confirmDelete, setConfirmDelete] = useState<{
    colName: string;
    id: string;
    label: string;
    isComment?: boolean;
    videoId?: string;
  } | null>(null);
  const [confirmSeedOpen, setConfirmSeedOpen] = useState(false);
  const [confirmGamesPackOpen, setConfirmGamesPackOpen] = useState(false);

  const notify = useCallback(
    (msg: string, ok = true) => {
      setFeedback({ ok, msg });
      if (ok && onNotice) onNotice(msg);
    },
    [onNotice]
  );

  const loadAll = useCallback(async (force = false) => {
    setLoading(true);
    try {
      const [g, a, q, s, n, v] = await Promise.all([
        HabibiKidsService.getGames(true, force),
        HabibiKidsService.getArabicLessons(true, force),
        HabibiKidsService.getQuranItems(true, force),
        HabibiKidsService.getSalahSteps(true, force),
        HabibiKidsService.getNasheeds(true, force),
        HabibiKidsService.getVideos(true, force),
      ]);
      setGames(g);
      setArabic(a);
      setQuran(q);
      setSalah(s);
      setNasheeds(n);
      setVideos(v);
      if (v.length > 0 && !modVideoId) {
        setModVideoId(v[0].id);
      }
    } catch (err: any) {
      notify(err?.message || 'Could not load Habibi Kids content.', false);
    } finally {
      setLoading(false);
    }
  }, [modVideoId, notify]);

  useEffect(() => {
    void loadAll(false);
  }, []);

  useEffect(() => {
    if (subTab !== 'moderation' || !modVideoId) return;
    setLoadingComments(true);
    void HabibiKidsService.getAllCommentsForVideo(modVideoId)
      .then((list) => setModComments(list))
      .finally(() => setLoadingComments(false));
  }, [subTab, modVideoId]);

  const closeEditor = () => {
    setEditingType(null);
    setDraftGame(null);
    setDraftArabic(null);
    setDraftQuran(null);
    setDraftSalah(null);
    setDraftNasheed(null);
    setDraftVideo(null);
  };

  const openNew = (type: AdminKidsSubTab) => {
    setFeedback(null);
    setEditingType(type);
    if (type === 'games') {
      setDraftGame({
        title: '',
        description: '',
        type: 'quiz',
        difficulty: 'beginner',
        ageRange: 'Ages 4–5',
        category: 'Islamic Knowledge',
        starsReward: 10,
        badgeLabel: 'Little Star',
        thumbnailUrl: '',
        isPublished: true,
        order: games.length + 1,
        questions: [
          {
            id: `q_${Date.now()}`,
            prompt: '',
            options: ['', '', ''],
            correctIndex: 0,
            explanation: '',
          },
        ],
      });
    } else if (type === 'arabic') {
      setDraftArabic({
        letter: '',
        name: '',
        transliteration: '',
        soundGuide: '',
        vowelForms: [
          { label: 'Fatha', mark: '', sound: '' },
          { label: 'Kasra', mark: '', sound: '' },
          { label: 'Damma', mark: '', sound: '' },
        ],
        exampleWord: '',
        exampleTransliteration: '',
        exampleMeaning: '',
        audioUrl: '',
        illustrationUrl: '',
        category: 'Alphabet',
        difficulty: 'beginner',
        starsReward: 5,
        order: arabic.length + 1,
        isPublished: true,
      });
    } else if (type === 'quran') {
      setDraftQuran({
        surahNumber: 1,
        title: '',
        arabicTitle: '',
        ayahRange: '',
        difficulty: 'beginner',
        reciter: 'Mishary Rashid Alafasy',
        audioUrl: '',
        memorisationTip: '',
        starsReward: 15,
        thumbnailUrl: '',
        order: quran.length + 1,
        isPublished: true,
        verses: [{ number: 1, arabic: '', transliteration: '', translation: '' }],
      });
    } else if (type === 'salah') {
      setDraftSalah({
        group: 'wudu',
        prayerType: 'Wudu',
        stepNumber: salah.length + 1,
        title: '',
        arabicText: '',
        transliteration: '',
        meaning: '',
        instruction: '',
        illustrationUrl: '',
        audioUrl: '',
        starsReward: 5,
        isPublished: true,
      });
    } else if (type === 'nasheeds') {
      setDraftNasheed({
        title: '',
        artist: '',
        category: 'nasheed',
        playlist: 'Kids Favorites',
        duration: '3:00',
        ageRange: '4–12',
        audioUrl: '',
        coverUrl: '',
        description: '',
        lyrics: '',
        order: nasheeds.length + 1,
        isPublished: true,
      });
    } else if (type === 'videos') {
      setDraftVideo({
        title: '',
        speaker: '',
        category: 'Islamic Lessons',
        videoUrl: '',
        thumbnailUrl: '',
        duration: '5:00',
        ageRange: '4–12',
        description: '',
        featured: false,
        order: videos.length + 1,
        isPublished: true,
      });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingType || saving) return;
    setSaving(true);
    try {
      if (editingType === 'games' && draftGame) {
        if (!draftGame.title?.trim()) throw new Error('Game title is required.');
        await HabibiKidsService.saveGame(
          {
            ...draftGame,
            title: draftGame.title.trim(),
            type: (draftGame.type || 'quiz') as KidsGameType,
            difficulty: (draftGame.difficulty || 'beginner') as KidsDifficulty,
            isPublished: draftGame.isPublished !== false,
            questions: (draftGame.questions || []).filter((q) => q.prompt.trim()),
          },
          adminUid
        );
        notify('Game saved successfully.');
      } else if (editingType === 'arabic' && draftArabic) {
        if (!draftArabic.letter?.trim() || !draftArabic.name?.trim()) {
          throw new Error('Arabic letter and name are required.');
        }
        await HabibiKidsService.saveArabicLesson({
          ...draftArabic,
          letter: draftArabic.letter.trim(),
          name: draftArabic.name.trim(),
          isPublished: draftArabic.isPublished !== false,
        });
        notify('Arabic lesson saved.');
      } else if (editingType === 'quran' && draftQuran) {
        if (!draftQuran.title?.trim()) throw new Error('Surah or lesson title is required.');
        await HabibiKidsService.saveQuranItem({
          ...draftQuran,
          title: draftQuran.title.trim(),
          isPublished: draftQuran.isPublished !== false,
          verses: (draftQuran.verses || []).filter((v) => v.arabic.trim() || v.translation.trim()),
        });
        notify('Quran learning item saved.');
      } else if (editingType === 'salah' && draftSalah) {
        if (!draftSalah.title?.trim()) throw new Error('Step title is required.');
        await HabibiKidsService.saveSalahStep({
          ...draftSalah,
          group: (draftSalah.group || 'wudu') as KidsSalahGroup,
          stepNumber: Number(draftSalah.stepNumber || 1),
          title: draftSalah.title.trim(),
          isPublished: draftSalah.isPublished !== false,
        });
        notify('Wudu/Salah step saved.');
      } else if (editingType === 'nasheeds' && draftNasheed) {
        if (!draftNasheed.title?.trim() || !draftNasheed.audioUrl?.trim()) {
          throw new Error('Audio title and HTTPS audio URL are required.');
        }
        await HabibiKidsService.saveNasheed({
          ...draftNasheed,
          title: draftNasheed.title.trim(),
          category: (draftNasheed.category || 'nasheed') as KidsNasheedCategory,
          audioUrl: draftNasheed.audioUrl.trim(),
          isPublished: draftNasheed.isPublished !== false,
        });
        notify('Audio track saved to Nasheeds.');
      } else if (editingType === 'videos' && draftVideo) {
        if (!draftVideo.title?.trim() || !draftVideo.videoUrl?.trim()) {
          throw new Error('Video title and URL are required.');
        }
        await HabibiKidsService.saveVideo({
          ...draftVideo,
          title: draftVideo.title.trim(),
          videoUrl: draftVideo.videoUrl.trim(),
          isPublished: draftVideo.isPublished !== false,
        });
        notify('Kids video saved.');
      }
      closeEditor();
      await loadAll(true);
    } catch (err: any) {
      notify(err?.message || 'Failed to save item.', false);
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (colName: string, id: string, currentVal: boolean) => {
    try {
      await HabibiKidsService.togglePublished(colName, id, !currentVal);
      notify(!currentVal ? 'Published and now visible to all users.' : 'Unpublished (hidden from users).');
      await loadAll(true);
    } catch (err: any) {
      notify(err?.message || 'Could not update publish status.', false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setSaving(true);
    try {
      if (confirmDelete.isComment && confirmDelete.videoId) {
        await HabibiKidsService.deleteVideoComment(confirmDelete.videoId, confirmDelete.id);
        setModComments((prev) => prev.filter((c) => c.id !== confirmDelete.id));
        notify('Comment removed.');
      } else {
        await HabibiKidsService.deleteItem(confirmDelete.colName, confirmDelete.id);
        notify(`Deleted "${confirmDelete.label}".`);
        await loadAll(true);
      }
    } catch (err: any) {
      notify(err?.message || 'Could not delete item.', false);
    } finally {
      setSaving(false);
      setConfirmDelete(null);
    }
  };

  const handleSeedStarter = async () => {
    setSaving(true);
    try {
      const count = await loadStarterHabibiKidsLibrary(adminUid);
      notify(`Loaded ${count} starter items into Habibi Kids! You can edit or delete any item anytime.`);
      await loadAll(true);
    } catch (err: any) {
      notify(err?.message || 'Could not load starter library.', false);
    } finally {
      setSaving(false);
      setConfirmSeedOpen(false);
    }
  };

  const handleSeed40Games = async () => {
    setSaving(true);
    try {
      const count = await loadAll40HabibiKidsGames(adminUid);
      notify(`Loaded all ${count} games (10 Beginner, 10 Easy, 10 Intermediate, 10 Advanced)! You can edit, hide, or delete any game anytime.`);
      await loadAll(true);
    } catch (err: any) {
      notify(err?.message || 'Could not load 40-game pack.', false);
    } finally {
      setSaving(false);
      setConfirmGamesPackOpen(false);
    }
  };

  const qLower = search.trim().toLowerCase();

  const gameLevelCounts = useMemo(() => {
    const counts: Record<KidsDifficulty, number> = {
      beginner: 0,
      easy: 0,
      intermediate: 0,
      advanced: 0,
    };
    games.forEach((g) => {
      if (g.difficulty in counts) counts[g.difficulty] += 1;
    });
    return counts;
  }, [games]);

  const filteredGames = useMemo(
    () =>
      games.filter((g) => {
        if (gameLevelFilter !== 'all' && g.difficulty !== gameLevelFilter) return false;
        if (
          qLower &&
          !g.title.toLowerCase().includes(qLower) &&
          !g.difficulty.toLowerCase().includes(qLower) &&
          !g.category.toLowerCase().includes(qLower)
        ) {
          return false;
        }
        return true;
      }),
    [games, qLower, gameLevelFilter]
  );

  const filteredArabic = useMemo(
    () =>
      arabic.filter(
        (a) =>
          !qLower ||
          a.name.toLowerCase().includes(qLower) ||
          a.letter.includes(search.trim()) ||
          a.transliteration.toLowerCase().includes(qLower)
      ),
    [arabic, qLower, search]
  );

  const filteredQuran = useMemo(
    () =>
      quran.filter(
        (q) =>
          !qLower ||
          q.title.toLowerCase().includes(qLower) ||
          q.arabicTitle.includes(search.trim())
      ),
    [quran, qLower, search]
  );

  const filteredSalah = useMemo(
    () =>
      salah.filter(
        (s) =>
          !qLower ||
          s.title.toLowerCase().includes(qLower) ||
          s.group.toLowerCase().includes(qLower)
      ),
    [salah, qLower]
  );

  const filteredNasheeds = useMemo(
    () =>
      nasheeds.filter(
        (n) =>
          !qLower ||
          n.title.toLowerCase().includes(qLower) ||
          n.playlist.toLowerCase().includes(qLower) ||
          n.category.toLowerCase().includes(qLower)
      ),
    [nasheeds, qLower]
  );

  const filteredVideos = useMemo(
    () =>
      videos.filter(
        (v) =>
          !qLower ||
          v.title.toLowerCase().includes(qLower) ||
          v.category.toLowerCase().includes(qLower) ||
          v.speaker.toLowerCase().includes(qLower)
      ),
    [videos, qLower]
  );

  const tabs: Array<{ id: AdminKidsSubTab; label: string; icon: any; count?: number }> = [
    { id: 'games', label: 'Games & Quizzes', icon: Gamepad2, count: games.length },
    { id: 'arabic', label: 'Learn Arabic', icon: Languages, count: arabic.length },
    { id: 'quran', label: 'Quran for Kids', icon: BookOpen, count: quran.length },
    { id: 'salah', label: 'Wudu & Salah', icon: Hand, count: salah.length },
    { id: 'nasheeds', label: 'Nasheeds (Audio)', icon: Music, count: nasheeds.length },
    { id: 'videos', label: 'Kids Videos', icon: Video, count: videos.length },
    { id: 'moderation', label: 'Comments', icon: MessageSquare },
  ];

  const totalItems = games.length + arabic.length + quran.length + salah.length + nasheeds.length + videos.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl bg-brand-sidebar border border-brand-border p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-brand-primary" />
            <h2 className="text-xl font-bold font-display text-app-text">
              Habibi Kids Content Manager
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-app-text-muted max-w-2xl">
            Add, edit, categorise, publish, unpublish, and delete everything inside Kids AND Learn. Changes sync automatically for all users with no app update needed.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadAll(true)}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl border border-brand-border text-xs font-semibold text-app-text hover:bg-white/5 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>

          {totalItems === 0 && (
            <button
              type="button"
              onClick={() => setConfirmSeedOpen(true)}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Star size={14} />
              Load Starter Library
            </button>
          )}

          {subTab !== 'moderation' && (
            <button
              type="button"
              onClick={() => openNew(subTab)}
              className="px-4 py-2 rounded-xl bg-brand-primary hover:opacity-90 text-on-primary text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={15} />
              Add {tabs.find((t) => t.id === subTab)?.label.replace(/ \(.*\)/, '')}
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-xs sm:text-sm font-medium flex items-center gap-2.5 border ${
            feedback.ok
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {feedback.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span className="flex-1">{feedback.msg}</span>
          <button type="button" onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100 cursor-pointer">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSubTab(t.id);
                closeEditor();
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-all cursor-pointer ${
                active
                  ? 'bg-brand-primary text-on-primary border-brand-primary'
                  : 'bg-brand-sidebar text-app-text-muted border-brand-border hover:text-app-text'
              }`}
            >
              <Icon size={14} />
              <span>{t.label}</span>
              {typeof t.count === 'number' && (
                <span
                  className={`text-[11px] font-mono tabular-nums ${
                    active ? 'opacity-85' : 'text-app-text-dim'
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Search bar & Game level filters */}
      {subTab !== 'moderation' && !editingType && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative max-w-md flex-1">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-app-text-dim" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by title, category, or difficulty..."
                className={`${INPUT_CLASS} pl-10`}
              />
            </div>
            {subTab === 'games' && (
              <button
                type="button"
                onClick={() => setConfirmGamesPackOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Star size={14} />
                Sync 40 Defaults to DB
              </button>
            )}
          </div>

          {subTab === 'games' && (
            <div className="flex flex-wrap gap-2">
              {(['all', 'beginner', 'easy', 'intermediate', 'advanced'] as const).map((lvl) => {
                const active = gameLevelFilter === lvl;
                const count = lvl === 'all' ? games.length : gameLevelCounts[lvl];
                const label = lvl === 'all' ? `All Levels (${count})` : `${KIDS_DIFFICULTY_META[lvl].label} (${count})`;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setGameLevelFilter(lvl)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-brand-primary text-on-primary border-brand-primary'
                        : 'bg-brand-sidebar text-app-text-muted border-brand-border hover:text-app-text'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* === EDITOR FORM === */}
      {editingType && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-brand-sidebar border border-brand-border p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-brand-border pb-3">
            <h3 className="text-base font-bold text-app-text">
              {((draftGame?.id || draftArabic?.id || draftQuran?.id || draftSalah?.id || draftNasheed?.id || draftVideo?.id)
                ? 'Edit '
                : 'Create ') + (tabs.find((t) => t.id === editingType)?.label || 'Item')}
            </h3>
            <button
              type="button"
              onClick={closeEditor}
              className="p-1.5 rounded-lg text-app-text-muted hover:bg-white/5 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* GAME EDITOR */}
          {editingType === 'games' && draftGame && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className={LABEL_CLASS}>Game Title *</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftGame.title || ''}
                    onChange={(e) => setDraftGame({ ...draftGame, title: e.target.value })}
                    placeholder="e.g. Little Believer First Quiz"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Game Type</label>
                  <select
                    className={INPUT_CLASS}
                    value={draftGame.type || 'quiz'}
                    onChange={(e) => setDraftGame({ ...draftGame, type: e.target.value as KidsGameType })}
                  >
                    <option value="quiz">Quiz</option>
                    <option value="matching">Matching</option>
                    <option value="puzzle">Puzzle</option>
                    <option value="memory">Memory</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Difficulty Level</label>
                  <select
                    className={INPUT_CLASS}
                    value={draftGame.difficulty || 'beginner'}
                    onChange={(e) => {
                      const d = e.target.value as KidsDifficulty;
                      setDraftGame({
                        ...draftGame,
                        difficulty: d,
                        ageRange: KIDS_DIFFICULTY_META[d].ageHint,
                      });
                    }}
                  >
                    <option value="beginner">Beginner (Ages 4–5)</option>
                    <option value="easy">Easy (Ages 6–7)</option>
                    <option value="intermediate">Intermediate (Ages 8–10)</option>
                    <option value="advanced">Advanced (Ages 11–12)</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Category</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftGame.category || ''}
                    onChange={(e) => setDraftGame({ ...draftGame, category: e.target.value })}
                    placeholder="e.g. Five Pillars, Seerah"
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Stars Reward</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    className={INPUT_CLASS}
                    value={draftGame.starsReward ?? 10}
                    onChange={(e) => setDraftGame({ ...draftGame, starsReward: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Badge Earned Label</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftGame.badgeLabel || ''}
                    onChange={(e) => setDraftGame({ ...draftGame, badgeLabel: e.target.value })}
                    placeholder="e.g. Seerah Scholar"
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Thumbnail URL (optional)</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftGame.thumbnailUrl || ''}
                    onChange={(e) => setDraftGame({ ...draftGame, thumbnailUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Sort Order</label>
                  <input
                    type="number"
                    className={INPUT_CLASS}
                    value={draftGame.order ?? 1}
                    onChange={(e) => setDraftGame({ ...draftGame, order: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS}>Description</label>
                <textarea
                  rows={2}
                  className={INPUT_CLASS}
                  value={draftGame.description || ''}
                  onChange={(e) => setDraftGame({ ...draftGame, description: e.target.value })}
                />
              </div>

              {/* Dynamic Questions Builder */}
              <div className="space-y-3 pt-2 border-t border-brand-border">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-app-text">
                    Questions ({(draftGame.questions || []).length})
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftGame({
                        ...draftGame,
                        questions: [
                          ...(draftGame.questions || []),
                          {
                            id: `q_${Date.now()}`,
                            prompt: '',
                            options: ['', '', ''],
                            correctIndex: 0,
                            explanation: '',
                          },
                        ],
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={13} /> Add Question
                  </button>
                </div>

                {(draftGame.questions || []).map((q: KidsGameQuestion, qi: number) => (
                  <div
                    key={q.id || qi}
                    className="rounded-xl bg-brand-depth/70 border border-brand-border p-4 space-y-3"
                  >
                    <div className="flex items-start gap-2">
                      <span className="text-xs font-mono text-brand-primary pt-2">#{qi + 1}</span>
                      <input
                        className={INPUT_CLASS}
                        placeholder="Question prompt..."
                        value={q.prompt}
                        onChange={(e) => {
                          const next = [...(draftGame.questions || [])];
                          next[qi] = { ...q, prompt: e.target.value };
                          setDraftGame({ ...draftGame, questions: next });
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = (draftGame.questions || []).filter((_, idx) => idx !== qi);
                          setDraftGame({ ...draftGame, questions: next });
                        }}
                        className="p-2 text-rose-400 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                        title="Remove question"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(q.options || ['', '', '']).map((opt, oi) => (
                        <div key={oi} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`correct_${qi}`}
                            checked={q.correctIndex === oi}
                            onChange={() => {
                              const next = [...(draftGame.questions || [])];
                              next[qi] = { ...q, correctIndex: oi };
                              setDraftGame({ ...draftGame, questions: next });
                            }}
                            title="Mark as correct answer"
                            className="accent-emerald-500 cursor-pointer"
                          />
                          <input
                            className={INPUT_CLASS}
                            placeholder={`Option ${oi + 1}`}
                            value={opt}
                            onChange={(e) => {
                              const nextOpts = [...(q.options || [])];
                              nextOpts[oi] = e.target.value;
                              const next = [...(draftGame.questions || [])];
                              next[qi] = { ...q, options: nextOpts };
                              setDraftGame({ ...draftGame, questions: next });
                            }}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...(draftGame.questions || [])];
                          next[qi] = { ...q, options: [...(q.options || []), ''] };
                          setDraftGame({ ...draftGame, questions: next });
                        }}
                        className="text-xs text-brand-primary hover:underline cursor-pointer"
                      >
                        + Add Option
                      </button>
                      <input
                        className={`${INPUT_CLASS} sm:max-w-md`}
                        placeholder="Short feedback explanation shown after answering..."
                        value={q.explanation || ''}
                        onChange={(e) => {
                          const next = [...(draftGame.questions || [])];
                          next[qi] = { ...q, explanation: e.target.value };
                          setDraftGame({ ...draftGame, questions: next });
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-app-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftGame.isPublished !== false}
                  onChange={(e) => setDraftGame({ ...draftGame, isPublished: e.target.checked })}
                  className="accent-emerald-500"
                />
                Published (visible immediately to all Habibi Kids users)
              </label>
            </div>
          )}

          {/* ARABIC LESSON EDITOR */}
          {editingType === 'arabic' && draftArabic && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Arabic Letter *</label>
                  <input
                    className={`${INPUT_CLASS} font-arabic text-2xl text-center`}
                    dir="rtl"
                    value={draftArabic.letter || ''}
                    onChange={(e) => setDraftArabic({ ...draftArabic, letter: e.target.value })}
                    placeholder="ب"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Letter Name *</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftArabic.name || ''}
                    onChange={(e) => setDraftArabic({ ...draftArabic, name: e.target.value })}
                    placeholder="Baa"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Transliteration</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftArabic.transliteration || ''}
                    onChange={(e) => setDraftArabic({ ...draftArabic, transliteration: e.target.value })}
                    placeholder="b"
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Difficulty</label>
                  <select
                    className={INPUT_CLASS}
                    value={draftArabic.difficulty || 'beginner'}
                    onChange={(e) => setDraftArabic({ ...draftArabic, difficulty: e.target.value as KidsDifficulty })}
                  >
                    <option value="beginner">Beginner</option>
                    <option value="easy">Easy</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS}>Pronunciation / Sound Guide</label>
                <textarea
                  rows={2}
                  className={INPUT_CLASS}
                  value={draftArabic.soundGuide || ''}
                  onChange={(e) => setDraftArabic({ ...draftArabic, soundGuide: e.target.value })}
                  placeholder="How should kids pronounce this letter?"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Example Word (Arabic)</label>
                  <input
                    dir="rtl"
                    className={`${INPUT_CLASS} font-arabic text-lg`}
                    value={draftArabic.exampleWord || ''}
                    onChange={(e) => setDraftArabic({ ...draftArabic, exampleWord: e.target.value })}
                    placeholder="بَيْت"
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Example Transliteration</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftArabic.exampleTransliteration || ''}
                    onChange={(e) => setDraftArabic({ ...draftArabic, exampleTransliteration: e.target.value })}
                    placeholder="Bayt"
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Example Meaning</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftArabic.exampleMeaning || ''}
                    onChange={(e) => setDraftArabic({ ...draftArabic, exampleMeaning: e.target.value })}
                    placeholder="House"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Pronunciation Audio URL (optional HTTPS MP3)</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftArabic.audioUrl || ''}
                    onChange={(e) => setDraftArabic({ ...draftArabic, audioUrl: e.target.value })}
                    placeholder="https://... (uses built-in voice if empty)"
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Illustration URL (optional)</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftArabic.illustrationUrl || ''}
                    onChange={(e) => setDraftArabic({ ...draftArabic, illustrationUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Sort Order</label>
                  <input
                    type="number"
                    className={INPUT_CLASS}
                    value={draftArabic.order ?? 1}
                    onChange={(e) => setDraftArabic({ ...draftArabic, order: Number(e.target.value) })}
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-app-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftArabic.isPublished !== false}
                  onChange={(e) => setDraftArabic({ ...draftArabic, isPublished: e.target.checked })}
                  className="accent-emerald-500"
                />
                Published
              </label>
            </div>
          )}

          {/* QURAN FOR KIDS EDITOR */}
          {editingType === 'quran' && draftQuran && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Surah #</label>
                  <input
                    type="number"
                    min={1}
                    max={114}
                    className={INPUT_CLASS}
                    value={draftQuran.surahNumber ?? 1}
                    onChange={(e) => setDraftQuran({ ...draftQuran, surahNumber: Number(e.target.value) })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={LABEL_CLASS}>Title *</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftQuran.title || ''}
                    onChange={(e) => setDraftQuran({ ...draftQuran, title: e.target.value })}
                    placeholder="Surah Al-Ikhlas"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Arabic Title</label>
                  <input
                    dir="rtl"
                    className={`${INPUT_CLASS} font-arabic text-lg`}
                    value={draftQuran.arabicTitle || ''}
                    onChange={(e) => setDraftQuran({ ...draftQuran, arabicTitle: e.target.value })}
                    placeholder="سُورَةُ الإِخْلَاص"
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Ayah Range</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftQuran.ayahRange || ''}
                    onChange={(e) => setDraftQuran({ ...draftQuran, ayahRange: e.target.value })}
                    placeholder="4 Verses"
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Reciter</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftQuran.reciter || ''}
                    onChange={(e) => setDraftQuran({ ...draftQuran, reciter: e.target.value })}
                    placeholder="Mishary Rashid Alafasy"
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Difficulty</label>
                  <select
                    className={INPUT_CLASS}
                    value={draftQuran.difficulty || 'beginner'}
                    onChange={(e) => setDraftQuran({ ...draftQuran, difficulty: e.target.value as KidsDifficulty })}
                  >
                    <option value="beginner">Beginner</option>
                    <option value="easy">Easy</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Stars Reward</label>
                  <input
                    type="number"
                    className={INPUT_CLASS}
                    value={draftQuran.starsReward ?? 15}
                    onChange={(e) => setDraftQuran({ ...draftQuran, starsReward: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Recitation Audio URL (HTTPS MP3)</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftQuran.audioUrl || ''}
                    onChange={(e) => setDraftQuran({ ...draftQuran, audioUrl: e.target.value })}
                    placeholder="https://server8.mp3quran.net/afs/112.mp3"
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Memorisation Tip for Kids</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftQuran.memorisationTip || ''}
                    onChange={(e) => setDraftQuran({ ...draftQuran, memorisationTip: e.target.value })}
                    placeholder="Repeat each verse 5 times slowly..."
                  />
                </div>
              </div>

              {/* Verses builder */}
              <div className="space-y-3 pt-2 border-t border-brand-border">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-app-text">
                    Verses ({(draftQuran.verses || []).length})
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftQuran({
                        ...draftQuran,
                        verses: [
                          ...(draftQuran.verses || []),
                          {
                            number: (draftQuran.verses || []).length + 1,
                            arabic: '',
                            transliteration: '',
                            translation: '',
                          },
                        ],
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={13} /> Add Verse
                  </button>
                </div>
                {(draftQuran.verses || []).map((v: KidsQuranVerse, vi: number) => (
                  <div key={vi} className="rounded-xl bg-brand-depth/70 border border-brand-border p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-brand-primary">Ayah {vi + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftQuran({
                            ...draftQuran,
                            verses: (draftQuran.verses || []).filter((_, idx) => idx !== vi),
                          })
                        }
                        className="ml-auto text-rose-400 hover:bg-rose-500/10 p-1 rounded cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <input
                      dir="rtl"
                      className={`${INPUT_CLASS} font-arabic text-lg`}
                      placeholder="Arabic ayah text..."
                      value={v.arabic}
                      onChange={(e) => {
                        const next = [...(draftQuran.verses || [])];
                        next[vi] = { ...v, number: vi + 1, arabic: e.target.value };
                        setDraftQuran({ ...draftQuran, verses: next });
                      }}
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        className={INPUT_CLASS}
                        placeholder="Transliteration..."
                        value={v.transliteration}
                        onChange={(e) => {
                          const next = [...(draftQuran.verses || [])];
                          next[vi] = { ...v, transliteration: e.target.value };
                          setDraftQuran({ ...draftQuran, verses: next });
                        }}
                      />
                      <input
                        className={INPUT_CLASS}
                        placeholder="English meaning..."
                        value={v.translation}
                        onChange={(e) => {
                          const next = [...(draftQuran.verses || [])];
                          next[vi] = { ...v, translation: e.target.value };
                          setDraftQuran({ ...draftQuran, verses: next });
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-app-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftQuran.isPublished !== false}
                  onChange={(e) => setDraftQuran({ ...draftQuran, isPublished: e.target.checked })}
                  className="accent-emerald-500"
                />
                Published
              </label>
            </div>
          )}

          {/* SALAH STEP EDITOR */}
          {editingType === 'salah' && draftSalah && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Tutorial Group</label>
                  <select
                    className={INPUT_CLASS}
                    value={draftSalah.group || 'wudu'}
                    onChange={(e) => setDraftSalah({ ...draftSalah, group: e.target.value as KidsSalahGroup })}
                  >
                    <option value="wudu">Wudu Steps</option>
                    <option value="salah">Salah Steps</option>
                    <option value="postures">Postures & Adab</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Step Number *</label>
                  <input
                    type="number"
                    min={1}
                    className={INPUT_CLASS}
                    value={draftSalah.stepNumber ?? 1}
                    onChange={(e) => setDraftSalah({ ...draftSalah, stepNumber: Number(e.target.value) })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={LABEL_CLASS}>Step Title *</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftSalah.title || ''}
                    onChange={(e) => setDraftSalah({ ...draftSalah, title: e.target.value })}
                    placeholder="e.g. Ruku (Bowing)"
                    required
                  />
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS}>Kid-Friendly Instruction</label>
                <textarea
                  rows={2}
                  className={INPUT_CLASS}
                  value={draftSalah.instruction || ''}
                  onChange={(e) => setDraftSalah({ ...draftSalah, instruction: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Arabic Phrase</label>
                  <input
                    dir="rtl"
                    className={`${INPUT_CLASS} font-arabic text-lg`}
                    value={draftSalah.arabicText || ''}
                    onChange={(e) => setDraftSalah({ ...draftSalah, arabicText: e.target.value })}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Transliteration</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftSalah.transliteration || ''}
                    onChange={(e) => setDraftSalah({ ...draftSalah, transliteration: e.target.value })}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Meaning</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftSalah.meaning || ''}
                    onChange={(e) => setDraftSalah({ ...draftSalah, meaning: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Illustration Image URL (HTTPS)</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftSalah.illustrationUrl || ''}
                    onChange={(e) => setDraftSalah({ ...draftSalah, illustrationUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Audio Pronunciation URL (optional)</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftSalah.audioUrl || ''}
                    onChange={(e) => setDraftSalah({ ...draftSalah, audioUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-app-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftSalah.isPublished !== false}
                  onChange={(e) => setDraftSalah({ ...draftSalah, isPublished: e.target.checked })}
                  className="accent-emerald-500"
                />
                Published
              </label>
            </div>
          )}

          {/* NASHEEDS (AUDIO-ONLY) EDITOR */}
          {editingType === 'nasheeds' && draftNasheed && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className={LABEL_CLASS}>Audio Title *</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftNasheed.title || ''}
                    onChange={(e) => setDraftNasheed({ ...draftNasheed, title: e.target.value })}
                    placeholder="e.g. Good Morning Bismillah Nasheed"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Category</label>
                  <select
                    className={INPUT_CLASS}
                    value={draftNasheed.category || 'nasheed'}
                    onChange={(e) =>
                      setDraftNasheed({ ...draftNasheed, category: e.target.value as KidsNasheedCategory })
                    }
                  >
                    <option value="nasheed">Islamic Song / Nasheed</option>
                    <option value="quran_recitation">Quran Recitation</option>
                    <option value="bedtime_story">Bedtime Story</option>
                    <option value="islamic_audio">Other Islamic Audio</option>
                  </select>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Artist / Reciter / Narrator</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftNasheed.artist || ''}
                    onChange={(e) => setDraftNasheed({ ...draftNasheed, artist: e.target.value })}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Playlist Name</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftNasheed.playlist || ''}
                    onChange={(e) => setDraftNasheed({ ...draftNasheed, playlist: e.target.value })}
                    placeholder="e.g. Peaceful Bedtime"
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Duration</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftNasheed.duration || ''}
                    onChange={(e) => setDraftNasheed({ ...draftNasheed, duration: e.target.value })}
                    placeholder="3:15"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={LABEL_CLASS}>Audio File URL (HTTPS MP3/M4A/OGG) *</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftNasheed.audioUrl || ''}
                    onChange={(e) => setDraftNasheed({ ...draftNasheed, audioUrl: e.target.value })}
                    placeholder="https://example.com/audio.mp3"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Cover Artwork URL (optional)</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftNasheed.coverUrl || ''}
                    onChange={(e) => setDraftNasheed({ ...draftNasheed, coverUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS}>Description</label>
                <textarea
                  rows={2}
                  className={INPUT_CLASS}
                  value={draftNasheed.description || ''}
                  onChange={(e) => setDraftNasheed({ ...draftNasheed, description: e.target.value })}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Lyrics / Story Summary (optional)</label>
                <textarea
                  rows={3}
                  className={INPUT_CLASS}
                  value={draftNasheed.lyrics || ''}
                  onChange={(e) => setDraftNasheed({ ...draftNasheed, lyrics: e.target.value })}
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-app-text cursor-pointer">
                <input
                  type="checkbox"
                  checked={draftNasheed.isPublished !== false}
                  onChange={(e) => setDraftNasheed({ ...draftNasheed, isPublished: e.target.checked })}
                  className="accent-emerald-500"
                />
                Published
              </label>
            </div>
          )}

          {/* KIDS VIDEO EDITOR */}
          {editingType === 'videos' && draftVideo && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className={LABEL_CLASS}>Video Title *</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftVideo.title || ''}
                    onChange={(e) => setDraftVideo({ ...draftVideo, title: e.target.value })}
                    placeholder="e.g. Story of Prophet Yunus for Kids"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Category</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftVideo.category || ''}
                    onChange={(e) => setDraftVideo({ ...draftVideo, category: e.target.value })}
                    placeholder="e.g. Animated Lessons, Wudu & Salah"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={LABEL_CLASS}>Video URL (YouTube or Direct HTTPS MP4) *</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftVideo.videoUrl || ''}
                    onChange={(e) => setDraftVideo({ ...draftVideo, videoUrl: e.target.value })}
                    placeholder="https://www.youtube.com/watch?v=... or https://.../lesson.mp4"
                    required
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Duration</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftVideo.duration || ''}
                    onChange={(e) => setDraftVideo({ ...draftVideo, duration: e.target.value })}
                    placeholder="5:30"
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Speaker / Channel</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftVideo.speaker || ''}
                    onChange={(e) => setDraftVideo({ ...draftVideo, speaker: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={LABEL_CLASS}>Custom Thumbnail URL (auto-fills from YouTube)</label>
                  <input
                    className={INPUT_CLASS}
                    value={draftVideo.thumbnailUrl || ''}
                    onChange={(e) => setDraftVideo({ ...draftVideo, thumbnailUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
              </div>
              {getVideoThumbnail(draftVideo.videoUrl, draftVideo.thumbnailUrl) && (
                <img
                  src={getVideoThumbnail(draftVideo.videoUrl, draftVideo.thumbnailUrl)}
                  alt="Video thumbnail preview"
                  className="w-48 aspect-video rounded-xl object-cover border border-brand-border"
                />
              )}
              <div>
                <label className={LABEL_CLASS}>Description</label>
                <textarea
                  rows={3}
                  className={INPUT_CLASS}
                  value={draftVideo.description || ''}
                  onChange={(e) => setDraftVideo({ ...draftVideo, description: e.target.value })}
                />
              </div>
              <div className="flex flex-wrap items-center gap-6">
                <label className="flex items-center gap-2 text-xs font-semibold text-app-text cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftVideo.isPublished !== false}
                    onChange={(e) => setDraftVideo({ ...draftVideo, isPublished: e.target.checked })}
                    className="accent-emerald-500"
                  />
                  Published
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-app-text cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(draftVideo.featured)}
                    onChange={(e) => setDraftVideo({ ...draftVideo, featured: e.target.checked })}
                    className="accent-amber-500"
                  />
                  Featured Video
                </label>
              </div>
            </div>
          )}

          {/* Save / Cancel */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-brand-border">
            <button
              type="button"
              onClick={closeEditor}
              disabled={saving}
              className="px-4 py-2 rounded-xl border border-brand-border text-xs font-semibold text-app-text-muted hover:text-app-text cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-brand-primary hover:opacity-90 text-on-primary text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save size={14} />
              {saving ? 'Saving...' : 'Save & Sync'}
            </button>
          </div>
        </form>
      )}

      {/* === LIST TABLES === */}
      {!editingType && subTab === 'games' && (
        <AdminListBlock
          loading={loading}
          emptyText="No games added yet. Click Add Games & Quizzes or Load Starter Library."
          rows={filteredGames.map((g) => ({
            id: g.id,
            title: g.title,
            subtitle: `${g.type.toUpperCase()} · ${KIDS_DIFFICULTY_META[g.difficulty]?.label || g.difficulty} · ${g.questions?.length || 0} Qs · ${g.starsReward} ★${isBuiltInDefaultGameId(g.id) ? ' · Built-in Default' : ''}`,
            category: g.category,
            isPublished: g.isPublished,
            onEdit: () => {
              setEditingType('games');
              setDraftGame({ ...g, questions: [...(g.questions || [])] });
            },
            onTogglePublish: () => handleTogglePublish(KIDS_COLLECTIONS.games, g.id, g.isPublished),
            onDelete: () => setConfirmDelete({ colName: KIDS_COLLECTIONS.games, id: g.id, label: g.title }),
          }))}
        />
      )}

      {!editingType && subTab === 'arabic' && (
        <AdminListBlock
          loading={loading}
          emptyText="No Arabic lessons yet. Add your first letter or load the starter library."
          rows={filteredArabic.map((a) => ({
            id: a.id,
            badge: a.letter,
            title: `${a.name} (${a.transliteration || '-'})`,
            subtitle: `${a.exampleWord ? `${a.exampleWord} — ${a.exampleMeaning || ''}` : a.soundGuide || 'Arabic Alphabet'}${isBuiltInDefaultArabicId(a.id) ? ' · Built-in Default' : ''}`,
            category: a.difficulty,
            isPublished: a.isPublished,
            onEdit: () => {
              setEditingType('arabic');
              setDraftArabic({ ...a });
            },
            onTogglePublish: () => handleTogglePublish(KIDS_COLLECTIONS.arabic, a.id, a.isPublished),
            onDelete: () => setConfirmDelete({ colName: KIDS_COLLECTIONS.arabic, id: a.id, label: a.name }),
          }))}
        />
      )}

      {!editingType && subTab === 'quran' && (
        <AdminListBlock
          loading={loading}
          emptyText="No Quran for Kids lessons yet. Add a short surah or load the starter library."
          rows={filteredQuran.map((q) => ({
            id: q.id,
            badge: String(q.surahNumber),
            title: `${q.title} ${q.arabicTitle ? `· ${q.arabicTitle}` : ''}`,
            subtitle: `${q.verses?.length || 0} verses · ${q.reciter || 'Recitation'} · ${q.starsReward} ★${isBuiltInDefaultQuranId(q.id) ? ' · Built-in Default' : ''}`,
            category: q.difficulty,
            isPublished: q.isPublished,
            onEdit: () => {
              setEditingType('quran');
              setDraftQuran({ ...q, verses: [...(q.verses || [])] });
            },
            onTogglePublish: () => handleTogglePublish(KIDS_COLLECTIONS.quran, q.id, q.isPublished),
            onDelete: () => setConfirmDelete({ colName: KIDS_COLLECTIONS.quran, id: q.id, label: q.title }),
          }))}
        />
      )}

      {!editingType && subTab === 'salah' && (
        <AdminListBlock
          loading={loading}
          emptyText="No Wudu or Salah steps yet. Add steps or load the starter library."
          rows={filteredSalah.map((s) => ({
            id: s.id,
            badge: `${s.stepNumber}`,
            title: s.title,
            subtitle: `${s.group.toUpperCase()} · ${s.transliteration || s.instruction.slice(0, 60)}${isBuiltInDefaultSalahId(s.id) ? ' · Built-in Default' : ''}`,
            category: s.group,
            isPublished: s.isPublished,
            onEdit: () => {
              setEditingType('salah');
              setDraftSalah({ ...s });
            },
            onTogglePublish: () => handleTogglePublish(KIDS_COLLECTIONS.salah, s.id, s.isPublished),
            onDelete: () => setConfirmDelete({ colName: KIDS_COLLECTIONS.salah, id: s.id, label: s.title }),
          }))}
        />
      )}

      {!editingType && subTab === 'nasheeds' && (
        <AdminListBlock
          loading={loading}
          emptyText="No audio tracks yet. Add a nasheed, recitation, or bedtime story URL."
          rows={filteredNasheeds.map((n) => ({
            id: n.id,
            title: n.title,
            subtitle: `${n.artist} · Playlist: ${n.playlist} · ${n.duration} · ${n.likesCount || 0} likes`,
            category: n.category.replace('_', ' '),
            isPublished: n.isPublished,
            onEdit: () => {
              setEditingType('nasheeds');
              setDraftNasheed({ ...n });
            },
            onTogglePublish: () => handleTogglePublish(KIDS_COLLECTIONS.nasheeds, n.id, n.isPublished),
            onDelete: () => setConfirmDelete({ colName: KIDS_COLLECTIONS.nasheeds, id: n.id, label: n.title }),
          }))}
        />
      )}

      {!editingType && subTab === 'videos' && (
        <AdminListBlock
          loading={loading}
          emptyText="No Kids videos yet. Add a YouTube or HTTPS MP4 educational video."
          rows={filteredVideos.map((v) => ({
            id: v.id,
            title: `${v.featured ? '★ ' : ''}${v.title}`,
            subtitle: `${v.speaker} · ${v.duration} · ${v.likesCount || 0} likes · ${v.commentsCount || 0} comments`,
            category: v.category,
            isPublished: v.isPublished,
            onEdit: () => {
              setEditingType('videos');
              setDraftVideo({ ...v });
            },
            onTogglePublish: () => handleTogglePublish(KIDS_COLLECTIONS.videos, v.id, v.isPublished),
            onDelete: () => setConfirmDelete({ colName: KIDS_COLLECTIONS.videos, id: v.id, label: v.title }),
          }))}
        />
      )}

      {/* === COMMENT MODERATION === */}
      {subTab === 'moderation' && (
        <div className="rounded-2xl bg-brand-sidebar border border-brand-border p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-app-text">Kids Video Comment Moderation</h3>
              <p className="text-xs text-app-text-muted">Review synchronized user comments and remove anything inappropriate.</p>
            </div>
            <select
              className={`${INPUT_CLASS} sm:max-w-xs`}
              value={modVideoId}
              onChange={(e) => setModVideoId(e.target.value)}
            >
              {videos.length === 0 && <option value="">No videos yet</option>}
              {videos.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.title} ({v.commentsCount || 0})
                </option>
              ))}
            </select>
          </div>

          {loadingComments ? (
            <p className="text-xs text-app-text-muted py-6 text-center">Loading comments...</p>
          ) : modComments.length === 0 ? (
            <p className="text-xs text-app-text-muted py-6 text-center">
              No comments on this video yet.
            </p>
          ) : (
            <div className="divide-y divide-brand-border">
              {modComments.map((c) => (
                <div key={c.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-app-text">{c.userName}</span>
                      <span className="text-app-text-dim">
                        {c.createdAt ? new Date(c.createdAt).toLocaleString() : ''}
                      </span>
                    </div>
                    <p className="text-sm text-app-text-muted break-words">{c.text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDelete({
                        colName: KIDS_COLLECTIONS.videos,
                        videoId: c.videoId,
                        id: c.id,
                        label: `comment by ${c.userName}`,
                        isComment: true,
                      })
                    }
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-400 border border-rose-500/30 hover:bg-rose-500/10 flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Trash2 size={13} /> Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmDelete)}
        title="Confirm Removal"
        message={`Permanently delete "${confirmDelete?.label || ''}"? This updates immediately for all users.`}
        confirmLabel="Delete"
        variant="danger"
        isLoading={saving}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDelete(null)}
      />

      {/* Load Starter Library Confirm */}
      <ConfirmDialog
        isOpen={confirmSeedOpen}
        title="Load Habibi Kids Starter Library?"
        message="This will add 40 Islamic games (10 per difficulty level: Beginner, Easy, Intermediate, Advanced), Arabic letters, short surahs, Wudu & Salah steps, audio tracks, and a starter video into Firestore. You can edit, unpublish, or delete any item afterward."
        confirmLabel="Load Starter Library"
        variant="primary"
        isLoading={saving}
        onConfirm={handleSeedStarter}
        onCancel={() => setConfirmSeedOpen(false)}
      />

      {/* Sync 40 Built-in Games Pack Confirm */}
      <ConfirmDialog
        isOpen={confirmGamesPackOpen}
        title="Sync 40 Built-in Games to Firestore?"
        message="All 40 games (10 Beginner, 10 Easy, 10 Intermediate, 10 Advanced) are already live in the app by default with no push required. Use this optional sync only if you want all 40 stored in Firestore for bulk editing."
        confirmLabel="Sync to Firestore"
        variant="primary"
        isLoading={saving}
        onConfirm={handleSeed40Games}
        onCancel={() => setConfirmGamesPackOpen(false)}
      />
    </div>
  );
}

interface AdminRow {
  id: string;
  badge?: string;
  title: string;
  subtitle: string;
  category: string;
  isPublished: boolean;
  onEdit: () => void;
  onTogglePublish: () => void;
  onDelete: () => void;
}

function AdminListBlock({
  loading,
  emptyText,
  rows,
}: {
  loading: boolean;
  emptyText: string;
  rows: AdminRow[];
}) {
  if (loading) {
    return (
      <div className="rounded-2xl bg-brand-sidebar border border-brand-border p-10 text-center text-sm text-app-text-muted">
        Loading Habibi Kids library...
      </div>
    );
  }
  if (rows.length === 0) {
    return (
      <div className="rounded-2xl bg-brand-sidebar border border-brand-border p-10 text-center text-sm text-app-text-muted">
        {emptyText}
      </div>
    );
  }
  return (
    <div className="rounded-2xl bg-brand-sidebar border border-brand-border divide-y divide-brand-border overflow-hidden">
      {rows.map((row) => (
        <div
          key={row.id}
          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
        >
          <div className="flex items-start gap-3 min-w-0">
            {row.badge && (
              <div className="w-10 h-10 rounded-xl bg-brand-primary/15 border border-brand-primary/30 text-brand-primary flex items-center justify-center font-arabic text-lg font-bold shrink-0">
                {row.badge}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-bold text-app-text truncate">{row.title}</h4>
                <span className="text-[11px] font-medium text-app-text-dim capitalize">
                  {row.category}
                </span>
                <span
                  className={`text-[11px] font-semibold ${
                    row.isPublished ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  ● {row.isPublished ? 'Published' : 'Draft'}
                </span>
              </div>
              <p className="text-xs text-app-text-muted mt-0.5 truncate">{row.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={row.onTogglePublish}
              className="px-2.5 py-1.5 rounded-lg border border-brand-border text-xs font-semibold text-app-text-muted hover:text-app-text hover:bg-white/5 flex items-center gap-1 cursor-pointer"
              title={row.isPublished ? 'Unpublish' : 'Publish'}
            >
              {row.isPublished ? <EyeOff size={13} /> : <Eye size={13} />}
              <span>{row.isPublished ? 'Hide' : 'Publish'}</span>
            </button>
            <button
              type="button"
              onClick={row.onEdit}
              className="p-2 rounded-lg border border-brand-border text-app-text-muted hover:text-brand-primary hover:bg-white/5 cursor-pointer"
              title="Edit"
            >
              <Edit3 size={14} />
            </button>
            <button
              type="button"
              onClick={row.onDelete}
              className="p-2 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              title="Delete"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
