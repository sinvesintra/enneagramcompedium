import type { ExhibitionFocusId, ExhibitionThemeMode } from '../exhibition3d/geometry3d';
import { DimensionExhibition } from './DimensionExhibition';

export interface ModelViewerProps {
  focus: ExhibitionFocusId;
  onFocusChange: (focus: ExhibitionFocusId) => void;
  theme?: ExhibitionThemeMode;
  allowMediaTexture?: boolean;
  heightClassName?: string;
}

export function ModelViewer({
  focus,
  onFocusChange,
  theme,
  heightClassName = 'h-[440px] sm:h-[520px] lg:h-[600px]',
}: ModelViewerProps) {
  return (
    <DimensionExhibition
      theme={theme}
      focus={focus}
      heightClassName={heightClassName}
      onSelectCore={(core) => {
        onFocusChange(core ?? 'hourglass');
      }}
    />
  );
}

export default ModelViewer;
