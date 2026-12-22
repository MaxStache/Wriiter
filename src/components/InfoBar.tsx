import { ELEMENT_LABELS } from '../lib/layout';
import type { ElementType } from '../lib/types';

interface InfoBarProps {
  elementType: ElementType | null;
  page: number;
  pageCount: number;
  sceneLabel: string | null;
  runtime: string;
  words: number;
  saveState: string;
  /** Where the script lives, shown on hover rather than spelled out. */
  fileLabel: string;
}

/** Reading only, no buttons: what you are on, where you are, and whether it is safe. */
export default function InfoBar({
  elementType,
  page,
  pageCount,
  sceneLabel,
  runtime,
  words,
  saveState,
  fileLabel,
}: InfoBarProps) {
  return (
    <footer className="infobar">
      <span className="infobar__element" title="Press Tab to change this">
        {elementType ? ELEMENT_LABELS[elementType] : ''}
      </span>

      <span className="infobar__spacer" />

      <span title={sceneLabel ?? undefined}>
        {page}/{pageCount}
      </span>
      <span title="estimated runtime">{runtime}</span>
      <span title="words">{words.toLocaleString()}w</span>
      <span title={fileLabel}>{saveState}</span>
    </footer>
  );
}
