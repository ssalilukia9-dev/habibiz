import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { MarketplaceOrderRecord, toOrderTimeMs } from '../services/marketOrdersService.ts';
import { useMarketCurrency } from '../services/currencyService.ts';

interface SellerRevenueChartProps {
  orders: MarketplaceOrderRecord[];
  days: 7 | 14 | 30;
  onDaysChange: (days: 7 | 14 | 30) => void;
}

interface DayDatum {
  key: string;
  date: Date;
  label: string;
  revenueUsd: number;
  orderCount: number;
}

type MetricMode = 'revenue' | 'orders';

function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function readCssColor(el: Element | null, varName: string, fallback: string): string {
  if (!el || typeof window === 'undefined') return fallback;
  const val = getComputedStyle(el).getPropertyValue(varName).trim();
  return val || fallback;
}

export const SellerRevenueChart: React.FC<SellerRevenueChartProps> = ({
  orders,
  days,
  onDaysChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [width, setWidth] = useState(640);
  const [metric, setMetric] = useState<MetricMode>('revenue');
  const [hoverDatum, setHoverDatum] = useState<{
    datum: DayDatum;
    x: number;
    y: number;
  } | null>(null);

  const { currencyCode, isUsd, format, formatUsdRef } = useMarketCurrency();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const rectW = Math.floor(el.getBoundingClientRect().width);
      if (rectW > 0) setWidth(Math.max(260, rectW));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const nextWidth = Math.floor(entries[0]?.contentRect?.width || 0);
      if (nextWidth > 0) setWidth(Math.max(260, nextWidth));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const series = useMemo<DayDatum[]>(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const buckets = new Map<string, DayDatum>();

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = toLocalDateKey(d);
      buckets.set(key, {
        key,
        date: d,
        label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        revenueUsd: 0,
        orderCount: 0,
      });
    }

    for (const order of orders) {
      if (order.status === 'cancelled') continue;
      const ms = toOrderTimeMs(order.createdAt) || toOrderTimeMs(order.updatedAt);
      if (!ms) continue;
      const key = toLocalDateKey(new Date(ms));
      const bucket = buckets.get(key);
      if (!bucket) continue;
      bucket.revenueUsd += Math.max(0, Number(order.totalUsd || 0));
      bucket.orderCount += 1;
    }

    return Array.from(buckets.values());
  }, [orders, days]);

  const totalRevenueUsd = useMemo(
    () => series.reduce((sum, d) => sum + d.revenueUsd, 0),
    [series]
  );

  const totalOrdersInWindow = useMemo(
    () => series.reduce((sum, d) => sum + d.orderCount, 0),
    [series]
  );

  const hasData = totalOrdersInWindow > 0 || totalRevenueUsd > 0;

  useEffect(() => {
    const svgEl = svgRef.current;
    const hostEl = containerRef.current;
    if (!svgEl || series.length === 0) return;

    const primaryColor = readCssColor(hostEl, '--color-brand-primary', '#10b981');
    const accentColor = readCssColor(hostEl, '--color-brand-accent', '#34d399');
    const borderColor = readCssColor(hostEl, '--color-brand-border', 'rgba(148,163,184,0.28)');
    const dimColor = readCssColor(hostEl, '--color-app-text-dim', '#94a3b8');
    const surfaceColor = readCssColor(hostEl, '--color-brand-sidebar', '#0f172a');
    const monoFont = readCssColor(hostEl, '--font-mono', 'ui-monospace, SFMono-Regular, Menlo, monospace');

    const height = 260;
    const margin = {
      top: 20,
      right: 18,
      bottom: 34,
      left: metric === 'orders' ? 42 : Math.max(58, currencyCode === 'UGX' ? 74 : 62),
    };
    const innerW = Math.max(120, width - margin.left - margin.right);
    const innerH = height - margin.top - margin.bottom;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();
    svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', '100%')
      .attr('height', height);

    const gradId = `seller-stat-grad-${metric}`;
    const defs = svg.append('defs');
    const grad = defs
      .append('linearGradient')
      .attr('id', gradId)
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    grad.append('stop').attr('offset', '0%').attr('stop-color', primaryColor).attr('stop-opacity', 0.36);
    grad.append('stop').attr('offset', '100%').attr('stop-color', primaryColor).attr('stop-opacity', 0.02);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const x = d3
      .scaleTime()
      .domain(d3.extent(series, (d) => d.date) as [Date, Date])
      .range([0, innerW]);

    const getVal = (d: DayDatum) => (metric === 'revenue' ? d.revenueUsd : d.orderCount);
    const maxVal = d3.max(series, getVal) || 0;
    const yMax =
      metric === 'orders'
        ? Math.max(4, Math.ceil(maxVal * 1.25))
        : maxVal > 0
          ? maxVal * 1.2
          : 100;

    const y = d3.scaleLinear().domain([0, yMax]).nice(4).range([innerH, 0]);

    // Horizontal gridlines
    const yTicks =
      metric === 'orders'
        ? y.ticks(4).filter((t) => Number.isInteger(t))
        : y.ticks(4);

    g.selectAll('.grid-line')
      .data(yTicks)
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', innerW)
      .attr('y1', (d) => y(d))
      .attr('y2', (d) => y(d))
      .attr('stroke', borderColor)
      .attr('stroke-opacity', 0.65)
      .attr('stroke-dasharray', '3,4');

    // Baseline
    g.append('line')
      .attr('x1', 0)
      .attr('x2', innerW)
      .attr('y1', innerH)
      .attr('y2', innerH)
      .attr('stroke', borderColor);

    // Y axis labels
    g.selectAll('.y-label')
      .data(yTicks)
      .enter()
      .append('text')
      .attr('x', -10)
      .attr('y', (d) => y(d) + 4)
      .attr('text-anchor', 'end')
      .attr('fill', dimColor)
      .attr('font-size', '11px')
      .attr('font-family', monoFont)
      .text((d) => (metric === 'orders' ? `${d}` : format(d, { compact: true })));

    // Duplicate-safe X axis ticks evenly picked from series
    const step = days === 7 ? 1 : days === 14 ? 2 : 5;
    const xLabelData = series.filter((_, idx) => idx % step === 0 || idx === series.length - 1);
    g.selectAll('.x-label')
      .data(xLabelData)
      .enter()
      .append('text')
      .attr('x', (d) => x(d.date))
      .attr('y', innerH + 22)
      .attr('text-anchor', (d, i) => {
        if (i === 0) return 'start';
        if (i === xLabelData.length - 1) return 'end';
        return 'middle';
      })
      .attr('fill', dimColor)
      .attr('font-size', '10px')
      .text((d) => d.label);

    // Area
    const area = d3
      .area<DayDatum>()
      .x((d) => x(d.date))
      .y0(innerH)
      .y1((d) => y(getVal(d)))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(series)
      .attr('fill', `url(#${gradId})`)
      .attr('d', area);

    // Line
    const line = d3
      .line<DayDatum>()
      .x((d) => x(d.date))
      .y((d) => y(getVal(d)))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(series)
      .attr('fill', 'none')
      .attr('stroke', primaryColor)
      .attr('stroke-width', 2.5)
      .attr('stroke-linecap', 'round')
      .attr('d', line);

    // Explicit dots for days with activity
    g.selectAll('.data-dot')
      .data(series.filter((d) => d.orderCount > 0))
      .enter()
      .append('circle')
      .attr('cx', (d) => x(d.date))
      .attr('cy', (d) => y(getVal(d)))
      .attr('r', 4)
      .attr('fill', primaryColor)
      .attr('stroke', surfaceColor)
      .attr('stroke-width', 2);

    // Hover elements
    const hoverLine = g
      .append('line')
      .attr('y1', 0)
      .attr('y2', innerH)
      .attr('stroke', accentColor)
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '3,3')
      .style('opacity', 0);

    const hoverDot = g
      .append('circle')
      .attr('r', 5.5)
      .attr('fill', primaryColor)
      .attr('stroke', surfaceColor)
      .attr('stroke-width', 2)
      .style('opacity', 0);

    const bisect = d3.bisector<DayDatum, Date>((d) => d.date).left;

    g.append('rect')
      .attr('width', innerW)
      .attr('height', innerH)
      .attr('fill', 'transparent')
      .on('mousemove touchstart', function (event: MouseEvent | TouchEvent) {
        const [mx] = d3.pointer(event, this);
        const hoveredDate = x.invert(mx);
        const idx = Math.min(series.length - 1, Math.max(0, bisect(series, hoveredDate, 1)));
        const prev = series[Math.max(0, idx - 1)];
        const curr = series[idx];
        const chosen =
          hoveredDate.getTime() - prev.date.getTime() >
          curr.date.getTime() - hoveredDate.getTime()
            ? curr
            : prev;
        const cx = x(chosen.date);
        const cy = y(getVal(chosen));
        hoverLine.attr('x1', cx).attr('x2', cx).style('opacity', 1);
        hoverDot.attr('cx', cx).attr('cy', cy).style('opacity', 1);
        setHoverDatum({ datum: chosen, x: margin.left + cx, y: margin.top + cy });
      })
      .on('mouseleave', () => {
        hoverLine.style('opacity', 0);
        hoverDot.style('opacity', 0);
        setHoverDatum(null);
      });
  }, [series, width, days, metric, currencyCode, format]);

  return (
    <div className="rounded-2xl border border-brand-border bg-brand-sidebar/80 p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-app-text">
            {metric === 'revenue' ? 'Revenue over time' : 'Orders over time'}
          </h3>
          <p className="text-xs text-app-text-muted font-mono tabular-nums mt-0.5">
            {metric === 'revenue' ? (
              <>
                {format(totalRevenueUsd)}
                {!isUsd && (
                  <span className="text-app-text-dim ml-2">{formatUsdRef(totalRevenueUsd)}</span>
                )}
              </>
            ) : (
              `${totalOrdersInWindow} order${totalOrdersInWindow === 1 ? '' : 's'}`
            )}
            <span className="font-sans text-app-text-dim ml-2">· last {days} days</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-brand-border bg-brand-depth/70">
            {(['revenue', 'orders'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetric(m)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                  metric === m
                    ? 'bg-brand-primary text-on-primary'
                    : 'text-app-text-muted hover:text-app-text'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-brand-border bg-brand-depth/70">
            {([7, 14, 30] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => onDaysChange(d)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  days === d
                    ? 'bg-brand-primary text-on-primary'
                    : 'text-app-text-muted hover:text-app-text'
                }`}
              >
                {d}D
              </button>
            ))}
          </div>
        </div>
      </div>

      <div ref={containerRef} className="relative w-full overflow-hidden">
        <svg
          ref={svgRef}
          className="w-full block select-none"
          role="img"
          aria-label={metric === 'revenue' ? 'Revenue over time chart' : 'Orders over time chart'}
        />
        {!hasData && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center pb-6">
            <span className="px-3 py-1.5 rounded-xl bg-brand-depth/85 border border-brand-border text-[11px] text-app-text-muted">
              No active orders in the last {days} days
            </span>
          </div>
        )}
        {hoverDatum && (
          <div
            className="pointer-events-none absolute top-2 z-10 rounded-xl border border-brand-border bg-brand-depth/95 px-3 py-2 shadow-xl text-xs"
            style={{
              left: Math.min(Math.max(12, hoverDatum.x - 75), Math.max(12, width - 175)),
            }}
          >
            <p className="text-app-text-dim font-medium">{hoverDatum.datum.label}</p>
            <p className="font-mono font-bold text-app-text tabular-nums mt-0.5">
              {format(hoverDatum.datum.revenueUsd)}
            </p>
            {!isUsd && (
              <p className="font-mono text-[11px] text-app-text-dim tabular-nums">
                {formatUsdRef(hoverDatum.datum.revenueUsd)}
              </p>
            )}
            <p className="text-[11px] text-app-text-muted mt-0.5 tabular-nums">
              {hoverDatum.datum.orderCount} order{hoverDatum.datum.orderCount === 1 ? '' : 's'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
