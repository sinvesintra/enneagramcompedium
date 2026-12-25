import { Sparkles } from 'lucide-react';
import {
  PRESET_MAP,
  type IconValue,
  type SiteIconSlotId,
  useSiteIcon,
} from '../lib/iconStore';

interface IconGlyphProps {
  value: IconValue;
  className?: string;
  strokeWidth?: number;
  title?: string;
}

function GeometricMark({
  id,
  className = 'w-5 h-5',
  strokeWidth = 1.45,
}: {
  id: string;
  className?: string;
  strokeWidth?: number;
}) {
  switch (id) {
    case 'geom-hexad':
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          fill="none"
          stroke="currentColor"
          strokeLinecap="square"
          strokeLinejoin="miter"
          className={className}
        >
          <polygon
            points="50,10.65 85.2,70.9 14.8,70.9"
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
          <polygon
            points="75.8,20.05 63.7,89.35 89.9,43.9 24.2,20.05 36.3,89.35 10.1,43.9"
            strokeWidth={strokeWidth}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      );
    case 'geom-circle-triangle':
      return (
        <svg
          viewBox="0 0 28 28"
          className={className}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="14" cy="14" r="10.5" strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
          <path d="M14 3.5 L23.1 19.25 L4.9 19.25 Z" strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
          <circle cx="14" cy="14" r="1.25" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'geom-diamond':
      return (
        <svg
          viewBox="0 0 28 28"
          className={className}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M14 2.5 L24 14 L14 25.5 L4 14 Z" strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
          <path d="M4 14 L24 14" strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
          <path d="M9.5 8.5 L18.5 19.5" strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
          <path d="M18.5 8.5 L9.5 19.5" strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
        </svg>
      );
    case 'geom-vesica':
      return (
        <svg
          viewBox="0 0 28 28"
          className={className}
          fill="none"
          stroke="currentColor"
          aria-hidden="true"
        >
          <circle cx="10.5" cy="14" r="7.5" strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
          <circle cx="17.5" cy="14" r="7.5" strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
        </svg>
      );
    case 'geom-rings':
      return (
        <svg
          viewBox="0 0 28 28"
          className={className}
          fill="none"
          stroke="currentColor"
          aria-hidden="true"
        >
          <circle cx="14" cy="9.5" r="5.5" strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
          <circle cx="9.8" cy="17.5" r="5.5" strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
          <circle cx="18.2" cy="17.5" r="5.5" strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
        </svg>
      );
    case 'geom-axis':
      return (
        <svg
          viewBox="0 0 28 28"
          className={className}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="14" cy="14" r="9.5" strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
          <line x1="14" y1="2.5" x2="14" y2="25.5" strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
          <line x1="2.5" y1="14" x2="25.5" y2="14" strokeWidth={strokeWidth} vectorEffect="non-scaling-stroke" />
          <circle cx="14" cy="14" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      );
    default:
      return (
        <Sparkles
          className={className}
          strokeWidth={strokeWidth}
          absoluteStrokeWidth
          aria-hidden="true"
        />
      );
  }
}

export function IconGlyph({
  value,
  className = 'w-5 h-5',
  strokeWidth = 1.45,
  title,
}: IconGlyphProps) {
  if (value.kind === 'image') {
    return (
      <img
        src={value.src}
        alt={title || value.name || ''}
        aria-hidden={title ? undefined : true}
        className={`${className} object-contain shrink-0`}
      />
    );
  }
  const preset = PRESET_MAP[value.id];
  if (preset?.geom) {
    return <GeometricMark id={preset.id} className={className} strokeWidth={strokeWidth} />;
  }
  const LucideComp = preset?.component ?? Sparkles;
  return (
    <LucideComp
      className={className}
      strokeWidth={strokeWidth}
      absoluteStrokeWidth
      aria-hidden="true"
    />
  );
}

interface SiteIconProps {
  slot: SiteIconSlotId;
  className?: string;
  strokeWidth?: number;
}

export function SiteIcon({ slot, className, strokeWidth }: SiteIconProps) {
  const value = useSiteIcon(slot);
  return <IconGlyph value={value} className={className} strokeWidth={strokeWidth} />;
}
