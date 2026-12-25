import type { CoreType } from '../types/enneagram';
import type { ExhibitionFocusId, ExhibitionThemeMode } from '../exhibition3d/geometry3d';
import {
  CENTER_POINTS,
  ENNEAGRAM_SEQUENCE,
  HEXAD_SEQUENCE,
  TRIANGLE_SEQUENCE,
  getCenterForType,
} from '../exhibition3d/geometry3d';

interface Exhibition2DFallbackProps {
  focus: ExhibitionFocusId;
  onSelectFocus: (focus: ExhibitionFocusId) => void;
  theme?: ExhibitionThemeMode;
  reason?: 'unsupported' | 'context-lost' | 'manual';
  onRetryWebGL?: () => void;
}

const VALID_CORES = new Set<CoreType>(['1', '2', '3', '4', '5', '6', '7', '8', '9']);

export function Exhibition2DFallback({
  focus,
  onSelectFocus,
  theme = 'light',
  reason = 'unsupported',
  onRetryWebGL,
}: Exhibition2DFallbackProps) {
  const cx = 240;
  const cy = 200;
  const r = 132;

  const pts = ENNEAGRAM_SEQUENCE.map((type, idx) => {
    const rad = (idx * 40 - 90) * (Math.PI / 180);
    return {
      type,
      center: getCenterForType(type),
      x: cx + Math.cos(rad) * r,
      y: cy + Math.sin(rad) * r,
      lx: cx + Math.cos(rad) * (r + 24),
      ly: cy + Math.sin(rad) * (r + 24),
    };
  });

  const getPt = (t: CoreType) => pts.find((p) => p.type === t) ?? pts[0];
  const activeCore = VALID_CORES.has(focus as CoreType) ? (focus as CoreType) : null;
  const activeCenter =
    focus === 'gut'
      ? 'Gut'
      : focus === 'heart'
        ? 'Heart'
        : focus === 'head'
          ? 'Head'
          : activeCore
            ? getCenterForType(activeCore)
            : null;

  const bgClass =
    theme === 'dark'
      ? 'bg-[#000000] text-[#EDE6D9] border-[#242424]'
      : theme === 'sepia'
        ? 'bg-[#F1E8D5] text-[#211A13] border-[#C2B193]'
        : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-line)]';

  const trianglePath = TRIANGLE_SEQUENCE.map((t, idx) => {
    const p = getPt(t);
    return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }).join(' ') + ' Z';

  const hexadPath = HEXAD_SEQUENCE.map((t, idx) => {
    const p = getPt(t);
    return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  }).join(' ') + ' Z';

  return (
    <div className={`border p-4 sm:p-6 ${bgClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-line)]">
        <div className="space-y-0.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
            2D Broadsheet Diagram Fallback
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {reason === 'context-lost'
              ? 'WebGL rendering context paused. Showing the interactive planar Enneagram and diamond hourglass projection.'
              : reason === 'unsupported'
                ? 'Interactive WebGL is unavailable in this browser. Showing the interactive planar broadsheet diagram.'
                : 'Showing the interactive planar Enneagram and diamond hourglass projection.'}
          </p>
        </div>
        {onRetryWebGL && (
          <button
            type="button"
            onClick={onRetryWebGL}
            className="h-8 px-3 font-mono text-[11px] uppercase tracking-wider border border-[var(--border-strong)] bg-[var(--bg-input)] text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
          >
            Retry 3D Stage
          </button>
        )}
      </div>

      <div className="mt-4 flex flex-col md:flex-row items-center justify-center gap-6">
        <svg
          viewBox="0 0 480 400"
          className="w-full max-w-[440px] h-auto select-none"
          role="img"
          aria-label="Interactive 2D Planar Enneagram and Diamond Hourglass Diagram"
        >
          {/* Outer broadsheet compass ring */}
          <circle
            cx={cx}
            cy={cy}
            r={r + 36}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.16"
            strokeDasharray="4 4"
          />
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.55"
            strokeWidth="1.6"
          />

          {/* Diamond Hourglass Projection Facets centered along 9-3-6 axis */}
          <polygon
            points={`${cx},${cy - r * 0.92} ${cx + r * 0.42},${cy - r * 0.42} ${cx},${cy} ${cx - r * 0.42},${cy - r * 0.42}`}
            fill="var(--accent)"
            fillOpacity={focus === 'hourglass' ? '0.16' : '0.06'}
            stroke="var(--accent)"
            strokeOpacity={focus === 'hourglass' ? '0.85' : '0.35'}
            strokeWidth="1.2"
          />
          <polygon
            points={`${cx},${cy} ${cx + r * 0.42},${cy + r * 0.42} ${cx},${cy + r * 0.92} ${cx - r * 0.42},${cy + r * 0.42}`}
            fill="var(--accent)"
            fillOpacity={focus === 'hourglass' ? '0.14' : '0.05'}
            stroke="var(--accent)"
            strokeOpacity={focus === 'hourglass' ? '0.8' : '0.32'}
            strokeWidth="1.2"
          />

          {/* Inner Triangle 9-3-6 */}
          <path
            d={trianglePath}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={focus === 'triangle' ? '2.6' : '1.7'}
            strokeOpacity={focus === 'hexad' ? '0.3' : '0.85'}
          />

          {/* Inner Hexad 1-4-2-8-5-7 */}
          <path
            d={hexadPath}
            fill="none"
            stroke="currentColor"
            strokeWidth={focus === 'hexad' ? '2.2' : '1.3'}
            strokeOpacity={focus === 'triangle' ? '0.25' : '0.58'}
          />

          {/* 9 Interactive Points */}
          {pts.map((pt) => {
            const isSelectedCore = activeCore === pt.type;
            const inActiveCenter =
              activeCenter !== null && CENTER_POINTS[activeCenter].includes(pt.type);
            const isActive =
              isSelectedCore ||
              inActiveCenter ||
              (focus === 'triangle' && TRIANGLE_SEQUENCE.includes(pt.type)) ||
              (focus === 'hexad' && HEXAD_SEQUENCE.includes(pt.type));

            return (
              <g
                key={pt.type}
                className="cursor-pointer"
                onClick={() => onSelectFocus(pt.type)}
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelectedCore ? 11 : isActive ? 8 : 6}
                  fill={isSelectedCore ? 'var(--accent)' : 'var(--bg-surface)'}
                  stroke={isActive ? 'var(--accent)' : 'currentColor'}
                  strokeWidth={isSelectedCore ? 2.5 : 1.8}
                />
                <text
                  x={pt.lx}
                  y={pt.ly}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={isSelectedCore ? 'var(--accent)' : 'currentColor'}
                  fontSize="14"
                  fontWeight={isSelectedCore ? '700' : '600'}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {pt.type}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="w-full md:max-w-[230px] space-y-2.5">
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Centers &amp; Structures
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'hourglass', label: 'Hourglass' },
                { id: 'triangle', label: '3-6-9 Triad' },
                { id: 'hexad', label: 'Hexad' },
                { id: 'gut', label: 'Gut (8-9-1)' },
                { id: 'heart', label: 'Heart (2-3-4)' },
                { id: 'head', label: 'Head (5-6-7)' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectFocus(item.id)}
                className={`h-8 px-2 font-mono text-[11px] uppercase tracking-wider border text-left cursor-pointer ${
                  focus === item.id
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                    : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
