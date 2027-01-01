import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Gamepad2,
  Star,
  Award,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Trophy,
} from 'lucide-react';
import gamesArt from '../../assets/images/kids_games_art_1798704735633.jpg';
import {
  KidsDifficulty,
  KIDS_DIFFICULTY_META,
  KidsGameItem,
} from '../../services/habibiKidsService.ts';

interface KidsGamesSectionProps {
  games: KidsGameItem[];
  loading: boolean;
  completedGameIds: string[];
  highScores: Record<string, number>;
  onCompleteGame: (game: KidsGameItem, scorePct: number, starsEarned: number) => void;
  hasAccess: boolean;
  onRequireAccess: () => void;
}

const DIFFICULTIES: Array<'all' | KidsDifficulty> = [
  'all',
  'beginner',
  'easy',
  'intermediate',
  'advanced',
];

export default function KidsGamesSection({
  games,
  loading,
  completedGameIds,
  highScores,
  onCompleteGame,
  hasAccess,
  onRequireAccess,
}: KidsGamesSectionProps) {
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | KidsDifficulty>('all');
  const [activeGame, setActiveGame] = useState<KidsGameItem | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const filtered = useMemo(() => {
    return games.filter(
      (g) => selectedDifficulty === 'all' || g.difficulty === selectedDifficulty
    );
  }, [games, selectedDifficulty]);

  const startGame = (game: KidsGameItem) => {
    if (!hasAccess) {
      onRequireAccess();
      return;
    }
    if (!game.questions || game.questions.length === 0) return;
    setActiveGame(game);
    setQIndex(0);
    setSelectedOpt(null);
    setScore(0);
    setFinished(false);
  };

  const handleAnswer = (optIdx: number) => {
    if (!activeGame || selectedOpt !== null) return;
    const currentQ = activeGame.questions[qIndex];
    setSelectedOpt(optIdx);
    if (optIdx === currentQ.correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (!activeGame) return;
    if (qIndex + 1 < activeGame.questions.length) {
      setQIndex((prev) => prev + 1);
      setSelectedOpt(null);
    } else {
      const total = activeGame.questions.length;
      const pct = Math.round((score / Math.max(1, total)) * 100);
      const earned = Math.max(
        2,
        Math.round((activeGame.starsReward || 10) * Math.max(0.4, pct / 100))
      );
      setFinished(true);
      onCompleteGame(activeGame, pct, earned);
    }
  };

  // === ACTIVE GAME RUNNER ===
  if (activeGame) {
    const questions = activeGame.questions || [];
    const currentQ = questions[qIndex];
    const pct = Math.round((score / Math.max(1, questions.length)) * 100);
    const meta = KIDS_DIFFICULTY_META[activeGame.difficulty];

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => setActiveGame(null)}
            className="min-h-[44px] px-3.5 rounded-2xl border border-[#E5DCC6] dark:border-[#1E3B34] bg-[#FFFCF5] dark:bg-[#102420] text-xs font-bold text-[#143028] dark:text-emerald-50 hover:border-[#0F7656] flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <ArrowLeft size={15} /> Back to Games
          </button>
          <div className="flex items-center gap-2.5 text-xs">
            <span className={`px-2.5 py-1 rounded-xl border font-bold ${meta.badgeClass}`}>
              {meta.label}
            </span>
            <span className="font-mono text-[#546B64] dark:text-slate-300 tabular-nums">
              {finished ? 'Done' : `${qIndex + 1}/${questions.length}`}
            </span>
            <span className="font-bold text-[#9A650D] dark:text-amber-300 flex items-center gap-1 tabular-nums">
              <Star size={14} className="fill-[#D9A441] text-[#D9A441]" /> {score}/{questions.length}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2.5 rounded-full bg-[#E8E0CB] dark:bg-[#1A342E] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0F7656] via-[#0F766E] to-[#D9A441] transition-all duration-300"
            style={{
              width: `${finished ? 100 : ((qIndex + (selectedOpt !== null ? 1 : 0)) / Math.max(1, questions.length)) * 100}%`,
            }}
          />
        </div>

        {finished ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.22 }}
            className="rounded-[28px] bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] p-6 sm:p-9 text-center space-y-5 shadow-sm"
          >
            <div className="w-20 h-20 mx-auto rounded-full bg-[#FDF3D7] dark:bg-amber-500/20 border-2 border-[#D9A441] flex items-center justify-center">
              <Trophy size={38} className="text-[#B47B18] dark:text-amber-300" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-2xl sm:text-3xl font-extrabold font-display text-[#143028] dark:text-emerald-50">
                {pct >= 80
                  ? 'MashaAllah! Amazing Job!'
                  : pct >= 50
                  ? 'Well Done, Keep Growing!'
                  : 'Great Try! Play Again!'}
              </h3>
              <p className="text-sm text-[#546B64] dark:text-slate-300">
                You scored <strong className="text-[#143028] dark:text-white">{score}</strong> out of{' '}
                <strong className="text-[#143028] dark:text-white">{questions.length}</strong> ({pct}%) in{' '}
                <span className="text-[#0F7656] dark:text-emerald-300 font-bold">{activeGame.title}</span>.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
              <span className="px-4 py-2 rounded-2xl bg-[#FDF4DE] dark:bg-amber-500/15 border border-[#EAD4A1] dark:border-amber-400/30 text-[#7F520B] dark:text-amber-200 font-bold flex items-center gap-1.5 tabular-nums">
                <Star size={16} className="fill-[#D9A441] text-[#D9A441]" />
                +{Math.max(2, Math.round((activeGame.starsReward || 10) * Math.max(0.4, pct / 100)))} Stars Earned
              </span>
              {activeGame.badgeLabel && (
                <span className="px-4 py-2 rounded-2xl bg-emerald-600/12 dark:bg-emerald-500/15 border border-emerald-600/25 dark:border-emerald-400/30 text-emerald-800 dark:text-emerald-200 font-bold flex items-center gap-1.5">
                  <Award size={16} /> Badge: {activeGame.badgeLabel}
                </span>
              )}
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => startGame(activeGame)}
                className="min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#0F7656] hover:bg-[#0C6046] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <RotateCcw size={16} /> Play Again
              </button>
              <button
                type="button"
                onClick={() => setActiveGame(null)}
                className="min-h-[48px] px-6 py-2.5 rounded-2xl border border-[#DDD4BC] dark:border-[#1E3B34] bg-[#F6F1E4] dark:bg-[#142B25] text-[#143028] dark:text-emerald-50 font-bold text-sm hover:border-[#0F7656] cursor-pointer transition-colors"
              >
                Choose Another Game
              </button>
            </div>
          </motion.div>
        ) : (
          <div className="rounded-[28px] bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] p-5 sm:p-8 space-y-5 shadow-sm">
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F7656] dark:text-emerald-300">
                {activeGame.type === 'matching'
                  ? 'Match the Meaning'
                  : activeGame.type === 'puzzle'
                  ? 'Islamic Puzzle'
                  : activeGame.title}
              </p>
              <h3 className="text-lg sm:text-2xl font-extrabold font-display text-[#143028] dark:text-emerald-50 leading-snug">
                {currentQ.prompt}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQ.options.map((opt, idx) => {
                const isPicked = selectedOpt === idx;
                const isCorrect = idx === currentQ.correctIndex;
                let stateClass =
                  'bg-[#F7F2E6] dark:bg-[#142B25] border-[#E5DCC6] dark:border-[#214038] text-[#143028] dark:text-emerald-50 hover:border-[#0F7656] dark:hover:border-emerald-400';
                if (selectedOpt !== null) {
                  if (isCorrect) {
                    stateClass =
                      'bg-emerald-600/15 border-emerald-600 text-emerald-900 dark:bg-emerald-500/20 dark:border-emerald-400 dark:text-emerald-100';
                  } else if (isPicked) {
                    stateClass =
                      'bg-rose-600/15 border-rose-600 text-rose-900 dark:bg-rose-500/20 dark:border-rose-400 dark:text-rose-100';
                  } else {
                    stateClass =
                      'bg-[#F7F2E6]/60 dark:bg-[#142B25]/50 border-[#E5DCC6] dark:border-[#1E3B34] text-[#546B64] dark:text-slate-400 opacity-70';
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={selectedOpt !== null}
                    onClick={() => handleAnswer(idx)}
                    className={`min-h-[56px] p-4 rounded-2xl border-2 text-left text-sm sm:text-base font-bold transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${stateClass}`}
                  >
                    <span className="leading-snug">{opt}</span>
                    {selectedOpt !== null && isCorrect && (
                      <CheckCircle2 size={20} className="text-emerald-700 dark:text-emerald-300 shrink-0" />
                    )}
                    {selectedOpt !== null && isPicked && !isCorrect && (
                      <XCircle size={20} className="text-rose-700 dark:text-rose-300 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            <AnimatePresence>
              {selectedOpt !== null && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16 }}
                  className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${
                    selectedOpt === currentQ.correctIndex
                      ? 'bg-emerald-600/12 border-emerald-600/30 text-emerald-900 dark:bg-emerald-500/15 dark:border-emerald-400/30 dark:text-emerald-100'
                      : 'bg-amber-500/15 border-amber-600/30 text-amber-950 dark:bg-amber-500/15 dark:border-amber-400/30 dark:text-amber-100'
                  }`}
                >
                  <div className="space-y-0.5 text-sm">
                    <p className="font-bold">
                      {selectedOpt === currentQ.correctIndex
                        ? 'SubhanAllah! That is correct!'
                        : `Good try! The answer is: ${currentQ.options[currentQ.correctIndex]}`}
                    </p>
                    {currentQ.explanation && (
                      <p className="text-xs opacity-90 leading-relaxed">{currentQ.explanation}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#0F7656] hover:bg-[#0C6046] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                  >
                    <span>{qIndex + 1 < questions.length ? 'Next Question' : 'See My Score'}</span>
                    <ArrowRight size={15} />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </motion.div>
    );
  }

  // === GAMES GRID ===
  return (
    <div className="space-y-4">
      {/* Compact Hero Banner (always deep emerald scrim for crisp readability) */}
      <div
        data-keep-dark="true"
        className="relative rounded-3xl overflow-hidden border border-[#144437]/25 dark:border-emerald-900/60 min-h-[132px] sm:min-h-[152px] flex items-end bg-[#0A2F26]"
      >
        <img
          src={gamesArt}
          alt="Islamic Games illustration"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#082A21]/95 via-[#082A21]/68 to-[#082A21]/20" />
        <div className="relative p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2 w-full">
          <div className="space-y-0.5">
            <h2 className="text-xl sm:text-2xl font-extrabold font-display text-white">
              Islamic Games &amp; Quizzes
            </h2>
            <p className="text-xs sm:text-sm text-emerald-50/90 max-w-xl">
              Play quizzes, matching games, and puzzles to earn stars and badges!
            </p>
          </div>
          <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5 shrink-0 tabular-nums">
            <Sparkles size={14} /> {completedGameIds.length}/{games.length} Completed
          </span>
        </div>
      </div>

      {/* Horizontal Swipeable Difficulty Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {DIFFICULTIES.map((lvl) => {
          const active = selectedDifficulty === lvl;
          const label = lvl === 'all' ? 'All Levels' : `${KIDS_DIFFICULTY_META[lvl].label}`;
          return (
            <button
              key={lvl}
              type="button"
              onClick={() => setSelectedDifficulty(lvl)}
              className={`shrink-0 whitespace-nowrap min-h-[42px] px-4 rounded-2xl text-xs font-bold border transition-colors cursor-pointer ${
                active
                  ? lvl === 'all'
                    ? 'bg-[#0F7656] text-white border-[#0F7656] dark:bg-emerald-500 dark:text-[#07261E] dark:border-emerald-400'
                    : KIDS_DIFFICULTY_META[lvl].activeClass
                  : 'bg-[#FFFCF5] dark:bg-[#102420] text-[#3B554D] dark:text-slate-200 border-[#E5DCC6] dark:border-[#1E3B34] hover:border-[#0F7656]/50'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-48 rounded-3xl bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] p-10 text-center space-y-2">
          <Gamepad2 size={32} className="mx-auto text-[#0F7656] dark:text-emerald-300 opacity-75" />
          <p className="text-sm font-bold text-[#143028] dark:text-emerald-50">
            No games published for this level yet.
          </p>
          <p className="text-xs text-[#546B64] dark:text-slate-300">
            Try choosing another level above to keep playing!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {filtered.map((game) => {
            const meta = KIDS_DIFFICULTY_META[game.difficulty];
            const done = completedGameIds.includes(game.id);
            const best = highScores[game.id];
            return (
              <div
                key={game.id}
                className="rounded-3xl bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] p-5 flex flex-col justify-between gap-4 hover:border-[#0F7656]/50 transition-colors shadow-[0_4px_20px_-14px_rgba(16,48,38,0.22)]"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-bold px-2.5 py-0.5 rounded-xl border ${meta.badgeClass}`}>
                      {meta.label}
                    </span>
                    <span className="text-[#5B7069] dark:text-slate-300 capitalize font-semibold">
                      {game.type}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base sm:text-lg font-extrabold font-display text-[#143028] dark:text-emerald-50 leading-snug">
                      {game.title}
                    </h3>
                    <p className="text-xs text-[#546B64] dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {game.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-[#ECE4CE] dark:border-[#1E3B34]">
                  <div className="flex items-center justify-between text-xs text-[#546B64] dark:text-slate-300">
                    <span className="flex items-center gap-1 text-[#9A650D] dark:text-amber-300 font-bold tabular-nums">
                      <Star size={13} className="fill-[#D9A441] text-[#D9A441]" /> {game.starsReward} stars
                    </span>
                    <span className="tabular-nums font-medium">
                      {game.questions?.length || 0} Qs{typeof best === 'number' ? ` · Best ${best}%` : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => startGame(game)}
                    className={`w-full min-h-[46px] py-2.5 rounded-2xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      done
                        ? 'bg-emerald-700 hover:bg-emerald-600 text-white'
                        : 'bg-[#0F7656] hover:bg-[#0C6046] text-white dark:bg-emerald-500 dark:text-[#07261E] dark:hover:bg-emerald-400'
                    }`}
                  >
                    {done ? <Award size={16} /> : <Gamepad2 size={16} />}
                    <span>{done ? 'Play Again' : 'Play Game'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
