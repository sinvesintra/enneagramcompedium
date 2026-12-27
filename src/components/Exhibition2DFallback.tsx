import type { CoreType } from '../types/enneagram';
import type {
  ExhibitionTriadGroupingId,
  ExhibitionTriadSubgroupSelection,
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
  triadSubgroup: ExhibitionTriadSubgroupSelection;
  onTriadGroupingChange: (grouping: ExhibitionTriadGroupingId) => void;
  onTriadSubgroupChange: (subgroup: ExhibitionTriadSubgroupSelection) => void;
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
  triadSubgroup,
  onTriadGroupingChange,
  onTriadSubgroupChange,
  theme = 'light',
  reason = 'unsupported',
  onRetryWebGL,
}: Exhibition2DFallbackProps) {
  const cx = 240;
  const cy = 200;
  const radius = 150;
  const pts = (['9', '1', '2', '3', '4', '5', '6', '7', '8'] as CoreType[])
    .map((type) => {
      const angle = Math.PI / 2 - (Number(type) % 9) * (Math.PI * 2 / 9);
      const labelRadius = radius + 24;
      return {
        type,
        center: getCenterForType(type),
        x: cx + radius * Math.cos(angle),
        y: cy - radius * Math.sin(angle),
        lx: cx + labelRadius * Math.cos(angle),
        ly: cy - labelRadius * Math.sin(angle),
      };
    });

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
  const selectedGroup =
    triadSubgroup === 'all'
      ? null
      : activeGrouping?.groups[triadSubgroup] ?? null;
  const groupingColors = ['#9a2828', '#8c5c2e', '#3e5663'];

  const bgClass =
    theme === 'dark'
      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-line)]'
      : theme === 'sepia'
        ? 'bg-[#F1E8D5] text-[#211A13] border-[#C2B193]'
        : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-line)]';

  const makeClosedPath = (types: readonly CoreType[]) =>
    [...types, types[0]]
      .map((type, index) => {
        const point = getPt(type);
        return `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`;
      })
      .join(' ');
  const hexadPath = makeClosedPath(HEXAD_SEQUENCE);
  const trianglePath = makeClosedPath(TRIANGLE_SEQUENCE);

  return (
    <div className={`border p-4 sm:p-6 ${bgClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-line)]">
        <div className="space-y-0.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-text)]">
            2D Broadsheet Diagram Fallback
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {reason === 'context-lost'
              ? 'WebGL rendering context paused. Showing the interactive Enneagram symbol.'
              : reason === 'unsupported'
                ? 'Interactive WebGL is unavailable in this browser. Showing the interactive Enneagram symbol.'
                : 'Showing the interactive Enneagram symbol.'}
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
          aria-label="Interactive 2D Enneagram symbol"
        >
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeOpacity="0.85"
          />
          <path
            d={hexadPath}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeOpacity="0.72"
          />
          <path
            d={trianglePath}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="1.8"
            strokeOpacity="0.82"
          />

          {/* 9 Interactive Points */}
          {pts.map((pt) => {
            const groupingIndex =
              activeGrouping?.groups.findIndex((group) => group.types.includes(pt.type)) ?? -1;
            const isSelectedGroupMember =
              selectedGroup?.types.includes(pt.type) ?? false;
            const groupingColor =
              groupingIndex >= 0 &&
              (triadSubgroup === 'all' || isSelectedGroupMember)
                ? groupingColors[groupingIndex]
                : undefined;
            const isSelectedCore = activeCore === pt.type;
            const inActiveCenter =
              activeCenter !== null &&
              CENTER_POINTS[activeCenter].includes(pt.type);
            const isFocusHighlighted =
              isSelectedCore ||
              inActiveCenter ||
              (focus === 'triangle' && TRIANGLE_SEQUENCE.includes(pt.type)) ||
              (focus === 'hexad' && HEXAD_SEQUENCE.includes(pt.type));
            const isDimmed =
              selectedGroup !== null &&
              !isSelectedGroupMember &&
              !isFocusHighlighted;
            const isActive =
              isFocusHighlighted || groupingColor !== undefined;

            if (pt.type === '9') {
              // Point 9 keeps its white badge at the top of the symbol.
              return (
                <g
                  key={pt.type}
                  className="cursor-pointer"
                  onClick={() => onSelectFocus('9')}
                >
                  {groupingColor && (
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="18"
                      fill="none"
                      stroke={groupingColor}
                      strokeWidth="2.5"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelectedCore ? 16 : 14}
                    fill="#FFFFFF"
                    stroke={isSelectedCore ? 'var(--accent)' : '#14110E'}
                    strokeWidth={isSelectedCore ? 3 : 2.2}
                    opacity={isDimmed ? 0.32 : 1}
                  />
                  <text
                    x={pt.x}
                    y={pt.y + 1}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#14110E"
                    fontSize="13"
                    fontWeight="700"
                    fontFamily="Source Serif 4, Georgia, serif"
                    opacity={isDimmed ? 0.32 : 1}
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
                  opacity={isDimmed ? 0.28 : 1}
                />
                <text
                  x={pt.lx}
                  y={pt.ly}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={isDimmed ? '#8F8578' : groupingColor ?? (isSelectedCore ? 'var(--accent)' : 'currentColor')}
                  fontSize="13"
                  fontWeight={isSelectedCore ? '700' : '600'}
                  fontFamily="Source Serif 4, Georgia, serif"
                  opacity={isDimmed ? 0.42 : 1}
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
                if (option) {
                  onTriadGroupingChange(option.id);
                  onTriadSubgroupChange('all');
                }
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
            <div className="space-y-2">
              <div
                role="group"
                aria-label={`${activeGrouping.label} subgroup selection`}
                className="flex flex-wrap gap-1"
              >
                <button
                  type="button"
                  aria-pressed={triadSubgroup === 'all'}
                  onClick={() => onTriadSubgroupChange('all')}
                  className={`h-7 px-2 font-mono text-[10px] uppercase border ${
                    triadSubgroup === 'all'
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)]'
                  }`}
                >
                  All
                </button>
                {activeGrouping.groups.map((group, index) => {
                  const active = triadSubgroup === index;
                  return (
                    <button
                      key={group.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onTriadSubgroupChange(index)}
                      style={active ? { borderColor: groupingColors[index], color: groupingColors[index] } : undefined}
                      className="h-7 px-2 font-mono text-[10px] uppercase border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)]"
                    >
                      {group.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  aria-pressed={false}
                  onClick={() => {
                    onTriadGroupingChange('off');
                    onTriadSubgroupChange('all');
                  }}
                  className="h-7 px-2 font-mono text-[10px] uppercase border border-[var(--border-line)] bg-[var(--bg-input)] text-[var(--text-secondary)]"
                >
                  Off
                </button>
              </div>
              <div
                role="group"
                aria-label={`${activeGrouping.label} triad legend`}
                className="space-y-1 border-t border-[var(--border-line)] pt-1.5"
              >
                {activeGrouping.groups.map((group, index) => (
                  <div
                    key={group.label}
                    className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]"
                    style={{
                      opacity:
                        triadSubgroup === 'all' || triadSubgroup === index ? 1 : 0.52,
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: groupingColors[index] }}
                      />
                      {group.label}
                    </span>
                    <span className="font-mono text-[var(--text-muted)]">
                      {group.types.join(' · ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
            Centers &amp; Structures
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'hourglass', label: 'Enneagram' },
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
                aria-pressed={focus === item.id}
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
