import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  Flame,
  TrendingUp,
  BookOpenCheck,
  Target,
  X,
  PlusCircle,
  RotateCcw,
  ChevronRight,
  Calendar,
} from 'lucide-react';
import {
  type AliyahProgressStore,
  type DailyProgressPoint,
  computeAliyahProgressStats,
} from '../services/aliyahMemoriseProgressService.ts';

interface AliyahProgressChartPanelProps {
  isOpen: boolean;
  onClose: () => void;
  store: AliyahProgressStore;
  isLightTheme: boolean;
  currentPageNumber: number;
  currentPageSurahName: string;
  currentPageAccuracy: number;
  currentPageMistakes: number;
  onLogCurrentPage: () => void;
  onClearHistory: () => void;
  onJumpToPage: (pageNumber: number) => void;
}

export default function AliyahProgressChartPanel({
  isOpen,
  onClose,
  store,
  isLightTheme,
  currentPageNumber,
  currentPageSurahName,
  currentPageAccuracy,
  currentPageMistakes,
  onLogCurrentPage,
  onClearHistory,
  onJumpToPage,
}: AliyahProgressChartPanelProps) {
  const [rangeDays, setRangeDays] = useState<7 | 14>(14);
  const [activeTab, setActiveTab] = useState<'weakest' | 'recent'>('weakest');
  const [hoveredPoint, setHoveredPoint] = useState<DailyProgressPoint | null>(null);
  const svgWrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [chartWidth, setChartWidth] = useState<number>(640);

  const stats = useMemo(
    () => computeAliyahProgressStats(store, rangeDays),
    [store, rangeDays]
  );

  // Measure container width cleanly for responsive D3 SVG
  useEffect(() => {
    if (!isOpen) return;
    const el = svgWrapRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = Math.max(280, Math.floor(el.clientWidth || 640));
      setChartWidth(next);
    };
    updateWidth();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateWidth);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [isOpen]);

  // Render combined D3 Retention Rate line + Revision Streak/Sessions bar chart
  useEffect(() => {
    if (!isOpen || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = chartWidth;
    const height = 230;
    const margin = { top: 20, right: 38, bottom: 34, left: 40 };
    const innerW = Math.max(120, width - margin.left - margin.right);
    const innerH = height - margin.top - margin.bottom;

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const data = stats.dailySeries;
    const x = d3
      .scaleBand()
      .domain(data.map((d) => d.date))
      .range([0, innerW])
      .padding(0.28);

    const yRet = d3.scaleLinear().domain([0, 100]).range([innerH, 0]);
    const maxSessions = Math.max(3, d3.max(data, (d) => d.sessionsCount) || 3);
    const ySess = d3.scaleLinear().domain([0, maxSessions]).range([innerH, 0]);

    const gridColor = isLightTheme ? 'rgba(31,23,12,0.10)' : 'rgba(255,255,255,0.08)';
    const axisText = isLightTheme ? '#6E5D48' : '#94A3B8';
    const barColor = isLightTheme ? 'rgba(217,119,6,0.38)' : 'rgba(251,191,36,0.32)';
    const barActiveColor = isLightTheme ? '#D97706' : '#FBBF24';
    const lineColor = isLightTheme ? '#047857' : '#34D399';
    const areaTop = isLightTheme ? 'rgba(4,120,87,0.22)' : 'rgba(52,211,153,0.24)';
    const areaBottom = isLightTheme ? 'rgba(4,120,87,0.0)' : 'rgba(52,211,153,0.0)';

    // Area gradient
    const defs = svg.append('defs');
    const gradId = `aliyah-ret-grad-${isLightTheme ? 'l' : 'd'}`;
    const grad = defs
      .append('linearGradient')
      .attr('id', gradId)
      .attr('x1', '0%')
      .attr('x2', '0%')
      .attr('y1', '0%')
      .attr('y2', '100%');
    grad.append('stop').attr('offset', '0%').attr('stop-color', areaTop);
    grad.append('stop').attr('offset', '100%').attr('stop-color', areaBottom);

    // Horizontal gridlines (0, 25, 50, 75, 100)
    [0, 25, 50, 75, 100].forEach((tick) => {
      g.append('line')
        .attr('x1', 0)
        .attr('x2', innerW)
        .attr('y1', yRet(tick))
        .attr('y2', yRet(tick))
        .attr('stroke', gridColor)
        .attr('stroke-width', 1);

      g.append('text')
        .attr('x', -8)
        .attr('y', yRet(tick) + 4)
        .attr('text-anchor', 'end')
        .attr('font-size', '10px')
        .attr('fill', axisText)
        .text(`${tick}%`);
    });

    // Right axis ticks for revision session count
    const sessTicks = Array.from({ length: maxSessions + 1 }, (_, i) => i).filter(
      (v) => maxSessions <= 4 || v % Math.ceil(maxSessions / 3) === 0 || v === maxSessions
    );
    sessTicks.forEach((tick) => {
      g.append('text')
        .attr('x', innerW + 8)
        .attr('y', ySess(tick) + 4)
        .attr('text-anchor', 'start')
        .attr('font-size', '10px')
        .attr('fill', isLightTheme ? '#B45309' : '#FCD34D')
        .text(`${tick}`);
    });

    // 85% Mastery target line
    g.append('line')
      .attr('x1', 0)
      .attr('x2', innerW)
      .attr('y1', yRet(85))
      .attr('y2', yRet(85))
      .attr('stroke', lineColor)
      .attr('stroke-opacity', 0.45)
      .attr('stroke-dasharray', '4,4')
      .attr('stroke-width', 1.25);

    g.append('text')
      .attr('x', innerW - 2)
      .attr('y', yRet(85) - 5)
      .attr('text-anchor', 'end')
      .attr('font-size', '9px')
      .attr('font-weight', '700')
      .attr('fill', lineColor)
      .text('85% mastery target');

    // Bars: Revision sessions (streak activity)
    g.selectAll('.streak-bar')
      .data(data)
      .enter()
      .append('rect')
      .attr('class', 'streak-bar')
      .attr('x', (d) => x(d.date) || 0)
      .attr('width', x.bandwidth())
      .attr('y', (d) => (d.sessionsCount > 0 ? ySess(d.sessionsCount) : innerH - 3))
      .attr('height', (d) => (d.sessionsCount > 0 ? Math.max(4, innerH - ySess(d.sessionsCount)) : 3))
      .attr('rx', 4)
      .attr('fill', (d) =>
        d.sessionsCount === 0
          ? isLightTheme
            ? 'rgba(31,23,12,0.06)'
            : 'rgba(255,255,255,0.05)'
          : hoveredPoint?.date === d.date
          ? barActiveColor
          : barColor
      );

    // Line + Area: Retention Rate across days that have data
    const validPoints = data.filter((d) => d.retention !== null) as Array<
      DailyProgressPoint & { retention: number }
    >;

    if (validPoints.length > 1) {
      const areaGen = d3
        .area<DailyProgressPoint & { retention: number }>()
        .x((d) => (x(d.date) || 0) + x.bandwidth() / 2)
        .y0(innerH)
        .y1((d) => yRet(d.retention))
        .curve(d3.curveMonotoneX);

      g.append('path').datum(validPoints).attr('fill', `url(#${gradId})`).attr('d', areaGen);

      const lineGen = d3
        .line<DailyProgressPoint & { retention: number }>()
        .x((d) => (x(d.date) || 0) + x.bandwidth() / 2)
        .y((d) => yRet(d.retention))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(validPoints)
        .attr('fill', 'none')
        .attr('stroke', lineColor)
        .attr('stroke-width', 2.5)
        .attr('d', lineGen);
    }

    // Data point nodes
    g.selectAll('.ret-dot')
      .data(validPoints)
      .enter()
      .append('circle')
      .attr('class', 'ret-dot')
      .attr('cx', (d) => (x(d.date) || 0) + x.bandwidth() / 2)
      .attr('cy', (d) => yRet(d.retention))
      .attr('r', (d) => (hoveredPoint?.date === d.date ? 6 : 4.2))
      .attr('fill', (d) => (d.retention >= 85 ? lineColor : '#D97706'))
      .attr('stroke', isLightTheme ? '#F8F3EA' : '#0F172A')
      .attr('stroke-width', 2);

    // X-axis date labels (spaced cleanly on narrow mobile viewports)
    const step = rangeDays === 14 ? (width < 460 ? 3 : 2) : 1;
    data.forEach((d, idx) => {
      if (idx % step !== 0 && idx !== data.length - 1) return;
      g.append('text')
        .attr('x', (x(d.date) || 0) + x.bandwidth() / 2)
        .attr('y', innerH + 18)
        .attr('text-anchor', 'middle')
        .attr('font-size', '9.5px')
        .attr('font-weight', d.isStreakDay ? '700' : '500')
        .attr('fill', d.isStreakDay ? (isLightTheme ? '#1F170C' : '#F8FAFC') : axisText)
        .text(d.label.replace(/\s+/g, ' '));
    });

    // Invisible interactive hit bands
    g.selectAll('.hit-band')
      .data(data)
      .enter()
      .append('rect')
      .attr('x', (d) => x(d.date) || 0)
      .attr('y', 0)
      .attr('width', x.bandwidth())
      .attr('height', innerH)
      .attr('fill', 'transparent')
      .style('cursor', 'pointer')
      .on('mouseenter', (_event, d) => setHoveredPoint(d))
      .on('click', (_event, d) => setHoveredPoint(d));
  }, [isOpen, chartWidth, stats.dailySeries, isLightTheme, rangeDays, hoveredPoint]);

  if (!isOpen) return null;

  const surface = isLightTheme
    ? 'bg-[#FBF7EF] text-[#1F170C] border-[#DFD4C1]'
    : 'bg-slate-900 text-white border-white/15';
  const cardBg = isLightTheme
    ? 'bg-[#F2E9D9] border-[#DFD4C1]'
    : 'bg-white/[0.04] border-white/10';
  const muted = isLightTheme ? 'text-[#6E5D48]' : 'text-slate-400';

  const displayPages = activeTab === 'weakest' ? stats.weakestPages : stats.recentPages;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Memorization Progress Breakdown"
    >
      <div className={`w-full max-w-3xl max-h-[90vh] rounded-3xl border shadow-2xl overflow-hidden flex flex-col ${surface}`}>
        {/* Header */}
        <div className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${isLightTheme ? 'border-[#DFD4C1]' : 'border-white/10'}`}>
          <div className="min-w-0">
            <div className={`text-[10px] font-extrabold uppercase tracking-widest flex items-center gap-1.5 ${isLightTheme ? 'text-emerald-800' : 'text-emerald-400'}`}>
              <TrendingUp size={13} />
              <span>Hifz Analytics · Live Progress</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black tracking-tight truncate">
              Retention Rates &amp; Revision Streaks
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLogCurrentPage}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              title={`Save Page ${currentPageNumber} (${currentPageAccuracy}%) into your history`}
            >
              <PlusCircle size={14} />
              <span className="hidden sm:inline">Log Page {currentPageNumber}</span>
              <span className="sm:hidden">Log</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close progress panel"
              className={`min-w-[38px] min-h-[38px] rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${cardBg}`}
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className={`p-3.5 rounded-2xl border ${cardBg}`}>
              <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${muted}`}>
                <Flame size={13} className="text-amber-500" />
                <span>Revision Streak</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-black tabular-nums">{stats.currentStreak}</span>
                <span className={`text-xs font-semibold ${muted}`}>
                  day{stats.currentStreak === 1 ? '' : 's'}
                </span>
              </div>
              <div className={`text-[10px] mt-0.5 ${muted}`}>
                Best: <span className="font-bold tabular-nums">{stats.longestStreak}d</span>
              </div>
            </div>

            <div className={`p-3.5 rounded-2xl border ${cardBg}`}>
              <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${muted}`}>
                <Target size={13} className="text-emerald-500" />
                <span>Avg Retention</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-black tabular-nums">
                  {stats.totalSessions > 0 ? `${stats.averageRetention}%` : `${currentPageAccuracy}%`}
                </span>
              </div>
              <div className={`text-[10px] mt-0.5 ${muted}`}>
                {stats.totalSessions > 0 ? 'Across saved logs' : 'Current page live'}
              </div>
            </div>

            <div className={`p-3.5 rounded-2xl border ${cardBg}`}>
              <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${muted}`}>
                <BookOpenCheck size={13} className="text-sky-500" />
                <span>Pages Reviewed</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-black tabular-nums">{stats.pagesReviewed}</span>
                <span className={`text-xs font-semibold ${muted}`}>/ 604</span>
              </div>
              <div className={`text-[10px] mt-0.5 ${muted}`}>
                {stats.totalSessions} total session{stats.totalSessions === 1 ? '' : 's'}
              </div>
            </div>

            <div className={`p-3.5 rounded-2xl border ${cardBg}`}>
              <div className={`flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider ${muted}`}>
                <Calendar size={13} className="text-violet-500" />
                <span>Active Page</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-black tabular-nums">P.{currentPageNumber}</span>
              </div>
              <div className={`text-[10px] mt-0.5 truncate ${muted}`}>
                {currentPageSurahName} · {currentPageMistakes} err
              </div>
            </div>
          </div>

          {/* Combined D3 Chart */}
          <div className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black">Retention Rate &amp; Daily Revision Sessions</h3>
                <div className={`flex flex-wrap items-center gap-3 text-[11px] mt-0.5 ${muted}`}>
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${isLightTheme ? 'bg-emerald-700' : 'bg-emerald-400'}`} />
                    Retention %
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`w-2.5 h-2.5 rounded-sm ${isLightTheme ? 'bg-amber-600/70' : 'bg-amber-400/70'}`} />
                    Revisions (right axis)
                  </span>
                </div>
              </div>

              <div className={`flex items-center rounded-xl border p-0.5 ${isLightTheme ? 'border-[#D4C5AE] bg-white/60' : 'border-white/10 bg-black/25'}`}>
                {([7, 14] as const).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => {
                      setRangeDays(days);
                      setHoveredPoint(null);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      rangeDays === days
                        ? 'bg-emerald-600 text-white'
                        : `${muted} hover:opacity-100`
                    }`}
                  >
                    {days}D
                  </button>
                ))}
              </div>
            </div>

            <div ref={svgWrapRef} className="w-full overflow-x-auto">
              <svg
                ref={svgRef}
                width={chartWidth}
                height={230}
                className="block w-full select-none"
                role="img"
                aria-label="Memorization retention rate and revision sessions chart"
              />
            </div>

            {/* Interactive readout bar */}
            <div className={`pt-2 border-t flex flex-wrap items-center justify-between gap-2 text-xs ${isLightTheme ? 'border-[#DFD4C1]' : 'border-white/10'}`}>
              {hoveredPoint ? (
                <>
                  <span className="font-bold">{hoveredPoint.label}</span>
                  <div className="flex flex-wrap items-center gap-3 tabular-nums">
                    <span className={hoveredPoint.retention !== null ? (hoveredPoint.retention >= 85 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-amber-600 dark:text-amber-400 font-bold') : muted}>
                      Retention: {hoveredPoint.retention !== null ? `${hoveredPoint.retention}%` : 'No session'}
                    </span>
                    <span className={muted}>
                      Revisions: <strong className={isLightTheme ? 'text-[#1F170C]' : 'text-white'}>{hoveredPoint.sessionsCount}</strong>
                    </span>
                    <span className={muted}>
                      Mistakes: <strong className={isLightTheme ? 'text-[#1F170C]' : 'text-white'}>{hoveredPoint.mistakes}</strong>
                    </span>
                  </div>
                </>
              ) : (
                <span className={muted}>
                  {stats.totalSessions === 0
                    ? `No completed revisions saved yet. Complete a page or tap "Log Page ${currentPageNumber}" to build your retention curve and streak.`
                    : 'Tap or hover any day on the chart to inspect retention, revisions, and mistake counts.'}
                </span>
              )}
            </div>

            {/* Revision Streak Tile Strip */}
            <div className="pt-2 space-y-1.5">
              <div className={`text-[10px] font-bold uppercase tracking-wider ${muted}`}>
                {rangeDays}-Day Streak Calendar
              </div>
              <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5">
                {stats.dailySeries.map((day) => {
                  const active = day.isStreakDay;
                  const high = day.retention !== null && day.retention >= 85;
                  return (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => setHoveredPoint(day)}
                      title={`${day.label}: ${day.sessionsCount} revision(s)${day.retention !== null ? `, ${day.retention}% retention` : ''}`}
                      className={`h-8 rounded-lg border text-[9px] font-bold tabular-nums flex items-center justify-center cursor-pointer transition-all ${
                        active
                          ? high
                            ? 'bg-emerald-500/85 border-emerald-400 text-white'
                            : 'bg-amber-500/80 border-amber-400 text-slate-950'
                          : isLightTheme
                          ? 'bg-[#E9DFCE] border-[#DFD4C1] text-[#8A7963]'
                          : 'bg-white/[0.04] border-white/10 text-slate-500'
                      }`}
                    >
                      {day.date.slice(-2)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Per-Page Retention Breakdown */}
          <div className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black">Page-by-Page Retention Breakdown</h3>
              <div className="flex items-center gap-1.5">
                {(['weakest', 'recent'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      activeTab === tab
                        ? isLightTheme
                          ? 'bg-[#1F170C] text-[#FBF7EF]'
                          : 'bg-white/15 text-white'
                        : `${muted} hover:opacity-100`
                    }`}
                  >
                    {tab === 'weakest' ? 'Needs Review' : 'Recently Revised'}
                  </button>
                ))}
              </div>
            </div>

            {displayPages.length === 0 ? (
              <p className={`text-xs py-4 text-center ${muted}`}>
                Finish reciting any page (or tap &ldquo;Log Page {currentPageNumber}&rdquo;) to track page retention and spaced-revision priority.
              </p>
            ) : (
              <div className="space-y-2.5">
                {displayPages.map((p) => {
                  const statusColor =
                    p.lastRetention >= 92
                      ? 'bg-emerald-500'
                      : p.lastRetention >= 80
                      ? 'bg-amber-500'
                      : 'bg-rose-500';
                  const statusLabel =
                    p.lastRetention >= 92
                      ? 'Strong'
                      : p.lastRetention >= 80
                      ? 'Reinforcing'
                      : 'Needs Review';
                  return (
                    <div
                      key={p.pageNumber}
                      className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center gap-3 ${isLightTheme ? 'bg-white/70 border-[#DFD4C1]' : 'bg-black/25 border-white/10'}`}
                    >
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-black truncate">
                            Page {p.pageNumber} · {p.surahName}
                          </span>
                          <span className="font-bold tabular-nums shrink-0">
                            {p.lastRetention}%{' '}
                            <span className={`font-medium ${muted}`}>
                              ({statusLabel})
                            </span>
                          </span>
                        </div>
                        <div className={`w-full h-2 rounded-full overflow-hidden ${isLightTheme ? 'bg-[#E5DAC6]' : 'bg-white/10'}`}>
                          <div
                            className={`h-full rounded-full transition-all ${statusColor}`}
                            style={{ width: `${Math.max(4, Math.min(100, p.lastRetention))}%` }}
                          />
                        </div>
                        <div className={`flex flex-wrap items-center gap-3 text-[10px] tabular-nums ${muted}`}>
                          <span>{p.attempts} attempt{p.attempts === 1 ? '' : 's'}</span>
                          <span>Best: {p.bestRetention}%</span>
                          <span>Last mistakes: {p.mistakeCount}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          onJumpToPage(p.pageNumber);
                          onClose();
                        }}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer shrink-0"
                      >
                        <span>Revise</span>
                        <ChevronRight size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className={`px-5 py-3 border-t flex items-center justify-between gap-2 text-xs ${isLightTheme ? 'border-[#DFD4C1] bg-[#F2E9D9]/60' : 'border-white/10 bg-black/25'}`}>
          {stats.totalSessions > 0 ? (
            <button
              type="button"
              onClick={onClearHistory}
              className="text-rose-500 hover:text-rose-400 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw size={13} />
              <span>Reset History</span>
            </button>
          ) : (
            <span className={muted}>Progress is saved locally on this device.</span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
