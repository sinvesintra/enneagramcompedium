import type { CoreType } from '../types/enneagram';
import type {
  ExhibitionTriadGroupingId,
  ExhibitionFocusId,
  ExhibitionThemeMode,
} from '../exhibition3d/geometry3d';
import { TRIAD_GROUPING_OPTIONS } from '../exhibition3d/geometry3d';
import {
  CENTER_POINTS,
  HEXAD_SEQUENCE,
  TRIANGLE_SEQUENCE,
  getCenterForType,
} from '../exhibition3d/geometry3d';

interface Exhibition2DFallbackProps {
  focus: ExhibitionFocusId;
  onSelectFocus: (focus: ExhibitionFocusId) => void;
  triadGrouping: ExhibitionTriadGroupingId;
  onTriadGroupingChange: (grouping: ExhibitionTriadGroupingId) => void;
  theme?: ExhibitionThemeMode;
  reason?: 'unsupported' | 'context-lost' | 'manual';
  onRetryWebGL?: () => void;
}

const VALID_CORES = new Set<CoreType>([
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
]);

export function Exhibition2DFallback({
  focus,
  onSelectFocus,
  triadGrouping,
  onTriadGroupingChange,
  theme = 'light',
  reason = 'unsupported',
  onRetryWebGL,
}: Exhibition2DFallbackProps) {
  const cx = 240;
  const cy = 200;
  const H = 150;
  const W = 95;

  // 2D Coordinates corresponding directly to the reference diamond layout
  const pts: Array<{
    type: CoreType;
    center: 'Gut' | 'Heart' | 'Head';
    x: number;
    y: number;
    lx: number;
    ly: number;
  }> = [
    {
      type: '1',
      center: 'Gut',
      x: cx,
      y: cy - H,
      lx: cx,
      ly: cy - H - 20,
    },
    {
      type: '8',
      center: 'Gut',
      x: cx,
      y: cy + H,
      lx: cx,
      ly: cy + H + 22,
    },
    {
      type: '9',
      center: 'Gut',
      x: cx,
      y: cy,
      lx: cx,
      ly: cy,
    },
    {
      type: '5',
      center: 'Head',
      x: cx - W,
      y: cy,
      lx: cx - W - 20,
      ly: cy,
    },
    {
      type: '4',
      center: 'Heart',
      x: cx + W,
      y: cy,
      lx: cx + W + 20,
      ly: cy,
    },
    {
      type: '3',
      center: 'Heart',
      x: cx - W * 0.52,
      y: cy - H * 0.515,
      lx: cx - W * 0.52 - 18,
      ly: cy - H * 0.515 - 12,
    },
    {
      type: '7',
      center: 'Head',
      x: cx + W * 0.52,
      y: cy - H * 0.515,
      lx: cx + W * 0.52 + 18,
      ly: cy - H * 0.515 - 12,
    },
    {
      type: '2',
      center: 'Heart',
      x: cx - W * 0.51,
      y: cy + H * 0.495,
      lx: cx - W * 0.51 - 18,
      ly: cy + H * 0.495 + 12,
    },
    {
      type: '6',
      center: 'Head',
      x: cx + W * 0.51,
      y: cy + H * 0.495,
      lx: cx + W * 0.51 + 18,
      ly: cy + H * 0.495 + 12,
    },
  ];

  const getPt = (t: CoreType) => pts.find((p) => p.type === t) ?? pts[0];
  const activeCore = VALID_CORES.has(focus as CoreType)
    ? (focus as CoreType)
    : null;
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
  const activeGrouping = TRIAD_GROUPING_OPTIONS.find(
    (option) => option.id === triadGrouping,
  );
  const groupingColors = ['#9a2828', '#8c5c2e', '#3e5663'];

  const bgClass =
    theme === 'dark'
      ? 'bg-[#000000] text-[#EDE6D9] border-[#242424]'
      : theme === 'sepia'
        ? 'bg-[#F1E8D5] text-[#211A13] border-[#C2B193]'
        : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-line)]';

  const p1 = getPt('1');
  const p7 = getPt('7');
  const p4 = getPt('4');
  const p6 = getPt('6');
  const p8 = getPt('8');
  const p2 = getPt('2');
  const p5 = getPt('5');
  const p3 = getPt('3');
  const p9 = getPt('9');

  const perimeterPath = `M ${p1.x} ${p1.y} L ${p7.x} ${p7.y} L ${p4.x} ${p4.y} L ${p6.x} ${p6.y} L ${p8.x} ${p8.y} L ${p2.x} ${p2.y} L ${p5.x} ${p5.y} L ${p3.x} ${p3.y} Z`;

  return (
    <div className={`border p-4 sm:p-6 ${bgClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-line)]">
        <div className="space-y-0.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
            2D Broadsheet Diagram Fallback
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {reason === 'context-lost'
              ? 'WebGL rendering context paused. Showing the interactive diamond bipyramidal projection.'
              : reason === 'unsupported'
                ? 'Interactive WebGL is unavailable in this browser. Showing the interactive diamond bipyramidal diagram.'
                : 'Showing the interactive diamond bipyramidal projection.'}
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
          aria-label="Interactive 2D Diamond Bipyramid Enneagram Diagram"
        >
          {/* Translucent Diamond Facets */}
          {/* Upper Left */}
          <polygon
            points={`${p1.x},${p1.y} ${p3.x},${p3.y} ${p9.x},${p9.y}`}
            fill="currentColor"
            fillOpacity="0.08"
          />
          <polygon
            points={`${p3.x},${p3.y} ${p5.x},${p5.y} ${p9.x},${p9.y}`}
            fill="currentColor"
            fillOpacity="0.14"
          />
          {/* Upper Right */}
          <polygon
            points={`${p1.x},${p1.y} ${p9.x},${p9.y} ${p7.x},${p7.y}`}
            fill="currentColor"
            fillOpacity="0.05"
          />
          <polygon
            points={`${p7.x},${p7.y} ${p9.x},${p9.y} ${p4.x},${p4.y}`}
            fill="currentColor"
            fillOpacity="0.11"
          />
          {/* Lower Left */}
          <polygon
            points={`${p9.x},${p9.y} ${p5.x},${p5.y} ${p2.x},${p2.y}`}
            fill="currentColor"
            fillOpacity="0.12"
          />
          <polygon
            points={`${p9.x},${p9.y} ${p2.x},${p2.y} ${p8.x},${p8.y}`}
            fill="currentColor"
            fillOpacity="0.07"
          />
          {/* Lower Right */}
          <polygon
            points={`${p9.x},${p9.y} ${p4.x},${p4.y} ${p6.x},${p6.y}`}
            fill="currentColor"
            fillOpacity="0.15"
          />
          <polygon
            points={`${p9.x},${p9.y} ${p6.x},${p6.y} ${p8.x},${p8.y}`}
            fill="currentColor"
            fillOpacity="0.09"
          />

          {/* Inner 4-Point Diamond Collar around 9 */}
          <polygon
            points={`${cx},${cy - 22} ${cx + 20},${cy} ${cx},${cy + 22} ${cx - 20},${cy}`}
            fill="currentColor"
            fillOpacity="0.1"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeWidth="1"
          />

          {/* Outer Perimeter Outline */}
          <path
            d={perimeterPath}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeOpacity="0.85"
          />

          {/* Central Vertical Axis: 1 to 9 to 8 */}
          <line
            x1={p1.x}
            y1={p1.y}
            x2={p8.x}
            y2={p8.y}
            stroke="currentColor"
            strokeWidth="1.4"
            strokeOpacity="0.65"
          />

          {/* Central Equatorial Axis: 5 to 9 to 4 */}
          <line
            x1={p5.x}
            y1={p5.y}
            x2={p4.x}
            y2={p4.y}
            stroke="currentColor"
            strokeWidth="1.4"
            strokeOpacity="0.65"
          />

          {/* Radial Diagonals from 9 to 3, 7, 2, 6 */}
          <line
            x1={p9.x}
            y1={p9.y}
            x2={p3.x}
            y2={p3.y}
            stroke="currentColor"
            strokeWidth="1.1"
            strokeOpacity="0.5"
          />
          <line
            x1={p9.x}
            y1={p9.y}
            x2={p7.x}
            y2={p7.y}
            stroke="currentColor"
            strokeWidth="1.1"
            strokeOpacity="0.5"
          />
          <line
            x1={p9.x}
            y1={p9.y}
            x2={p2.x}
            y2={p2.y}
            stroke="currentColor"
            strokeWidth="1.1"
            strokeOpacity="0.5"
          />
          <line
            x1={p9.x}
            y1={p9.y}
            x2={p6.x}
            y2={p6.y}
            stroke="currentColor"
            strokeWidth="1.1"
            strokeOpacity="0.5"
          />

          {/* Horizontal Dashed Cross-Ties (3-7 and 2-6) */}
          <line
            x1={p3.x}
            y1={p3.y}
            x2={p7.x}
            y2={p7.y}
            stroke="#3C5A66"
            strokeWidth="1.6"
            strokeDasharray="5 4"
            strokeOpacity="0.85"
          />
          <line
            x1={p2.x}
            y1={p2.y}
            x2={p6.x}
            y2={p6.y}
            stroke="#3C5A66"
            strokeWidth="1.6"
            strokeDasharray="5 4"
            strokeOpacity="0.85"
          />

          {/* 9 Interactive Points */}
          {pts.map((pt) => {
            const groupingIndex =
              activeGrouping?.groups.findIndex((group) => group.types.includes(pt.type)) ?? -1;
            const groupingColor =
              groupingIndex >= 0 ? groupingColors[groupingIndex] : undefined;
            const isSelectedCore = activeCore === pt.type;
            const inActiveCenter =
              activeCenter !== null &&
              CENTER_POINTS[activeCenter].includes(pt.type);
            const isActive =
              isSelectedCore ||
              groupingIndex >= 0 ||
              inActiveCenter ||
              (focus === 'triangle' && TRIANGLE_SEQUENCE.includes(pt.type)) ||
              (focus === 'hexad' && HEXAD_SEQUENCE.includes(pt.type));

            if (pt.type === '9') {
              // Point 9: White circular badge in the center
              return (
                <g
                  key={pt.type}
                  className="cursor-pointer"
                  onClick={() => onSelectFocus('9')}
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelectedCore ? 16 : 14}
                    fill={groupingColor ?? '#FFFFFF'}
                    stroke={groupingColor ?? (isSelectedCore ? 'var(--accent)' : '#14110E')}
                    strokeWidth={isSelectedCore ? 3 : 2.2}
                  />
                  <text
                    x={pt.x}
                    y={pt.y + 1}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={groupingColor ? '#FFFFFF' : '#14110E'}
                    fontSize="13"
                    fontWeight="700"
                    fontFamily="Source Serif 4, Georgia, serif"
                  >
                    9
                  </text>
                </g>
              );
            }

            return (
              <g
                key={pt.type}
                className="cursor-pointer"
                onClick={() => onSelectFocus(pt.type)}
              >
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelectedCore ? 8.5 : isActive ? 6.5 : 5}
                  fill={groupingColor ?? (isSelectedCore ? 'var(--accent)' : 'currentColor')}
                  stroke={groupingColor ?? (isSelectedCore ? 'var(--accent)' : 'currentColor')}
                  strokeWidth={isSelectedCore ? 2 : 1}
                />
                <text
                  x={pt.lx}
                  y={pt.ly}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={groupingColor ?? (isSelectedCore ? 'var(--accent)' : 'currentColor')}
                  fontSize="13"
                  fontWeight={isSelectedCore ? '700' : '600'}
                  fontFamily="Source Serif 4, Georgia, serif"
                >
                  {pt.type}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="w-full md:max-w-[230px] space-y-2.5">
          <label className="block space-y-1">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
              Triad Groupings
            </span>
            <select
              aria-label="Triad Groupings"
              value={triadGrouping}
              onChange={(event) => {
                const option = TRIAD_GROUPING_OPTIONS.find(
                  (item) => item.id === event.currentTarget.value,
                );
                if (option) onTriadGroupingChange(option.id);
              }}
              className="w-full h-8 border border-[var(--border-line)] bg-[var(--bg-input)] px-2 text-xs text-[var(--text-primary)]"
            >
              {TRIAD_GROUPING_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          {activeGrouping && activeGrouping.groups.length > 0 && (
            <div className="space-y-1">
              {activeGrouping.groups.map((group, index) => (
                <div key={group.label} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: groupingColors[index] }}
                    />
                    {group.label}
                  </span>
                  <span className="font-mono text-[var(--text-muted)]">
                    {group.types.join(' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Centers &amp; Structures
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'hourglass', label: 'Diamond' },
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
