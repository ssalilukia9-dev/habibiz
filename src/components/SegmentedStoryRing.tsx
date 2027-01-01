import React, { useId } from 'react';

interface SegmentedStoryRingProps {
  /** Whether each story in this user's group has been seen, ordered oldest -> newest. */
  seenFlags: boolean[];
  /** Outer diameter in px (e.g., 64 for tray avatar, 28 for grid mini-avatar). */
  size?: number;
  /** Ring stroke thickness in px. */
  strokeWidth?: number;
  /** Optional Tailwind ringStyle hint from the story to tint the unseen gradient. */
  ringStyle?: string;
  children: React.ReactNode;
  className?: string;
}

function getGradientStops(ringStyle?: string): [string, string, string] {
  const s = (ringStyle || '').toLowerCase();
  if (s.includes('sky') || s.includes('blue') || s.includes('cyan')) {
    return ['#38bdf8', '#2dd4bf', '#34d399'];
  }
  if (s.includes('purple') || s.includes('violet') || s.includes('fuchsia')) {
    return ['#c084fc', '#fb7185', '#fbbf24'];
  }
  if (s.includes('emerald') || s.includes('teal')) {
    return ['#10b981', '#14b8a6', '#fbbf24'];
  }
  // Classic radiant Sanctuary emerald-teal-amber gradient (matches WhatsApp/IG clarity)
  return ['#10b981', '#14b8a6', '#f59e0b'];
}

export const SegmentedStoryRing: React.FC<SegmentedStoryRingProps> = ({
  seenFlags,
  size = 64,
  strokeWidth = 2.6,
  ringStyle,
  children,
  className = '',
}) => {
  const gradId = useId().replace(/:/g, '_');
  const count = Math.max(1, seenFlags.length);
  const cx = size / 2;
  const cy = size / 2;
  const radius = Math.max(4, (size - strokeWidth) / 2);
  const circumference = 2 * Math.PI * radius;

  // With strokeLinecap="round", each end extends by strokeWidth/2, so account for it explicitly
  const useRoundCap = count <= 14;
  const capExtend = useRoundCap ? strokeWidth : 0;
  const slot = circumference / count;
  const visualGap = count === 1 ? 0 : Math.min(4.2, Math.max(2.2, slot * 0.22));
  const segLength =
    count === 1 ? circumference : Math.max(0.8, slot - visualGap - capExtend);
  const hasUnseen = seenFlags.some((seen) => !seen);
  const [c1, c2, c3] = getGradientStops(ringStyle);

  // Inner avatar padding so there's a crisp breathing gap between the segmented ring and avatar photo
  const innerInset = Math.ceil(strokeWidth + (size >= 44 ? 3 : 2));

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{ transform: 'rotate(-90deg)' }}
      >
        <defs>
          <linearGradient
            id={`storyRingGrad_${gradId}`}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2={size}
            y2={size}
          >
            <stop offset="0%" stopColor={c1} />
            <stop offset="52%" stopColor={c2} />
            <stop offset="100%" stopColor={c3} />
          </linearGradient>
        </defs>

        {count === 1 ? (
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={seenFlags[0] ? 'rgba(148,163,184,0.38)' : `url(#storyRingGrad_${gradId})`}
            strokeWidth={hasUnseen ? strokeWidth : Math.max(1.8, strokeWidth - 0.5)}
          />
        ) : (
          seenFlags.map((isSeen, idx) => {
            // Start offset places the center of the gap right at 12 o'clock
            const offset = -(idx * slot + (visualGap + capExtend) / 2);
            return (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke={isSeen ? 'rgba(148,163,184,0.35)' : `url(#storyRingGrad_${gradId})`}
                strokeWidth={isSeen ? Math.max(1.8, strokeWidth - 0.5) : strokeWidth}
                strokeDasharray={`${segLength} ${circumference - segLength}`}
                strokeDashoffset={offset}
                strokeLinecap={useRoundCap ? 'round' : 'butt'}
              />
            );
          })
        )}
      </svg>

      <div
        className="rounded-full overflow-hidden w-full h-full flex items-center justify-center"
        style={{ padding: innerInset }}
      >
        <div className="w-full h-full rounded-full overflow-hidden bg-slate-900 flex items-center justify-center">
          {children}
        </div>
      </div>
    </div>
  );
};

export default SegmentedStoryRing;
