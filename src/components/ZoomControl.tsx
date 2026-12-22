import { useEffect, useRef, useState } from 'react';
import { ZOOM_STEPS, zoomLabel } from '../lib/zoom';
import type { ZoomSetting } from '../lib/zoom';

interface ZoomControlProps {
  zoom: ZoomSetting;
  /** What 'fit' currently works out to, so the menu can show it. */
  resolved: number;
  onChange: (next: ZoomSetting) => void;
}

/**
 * One button in the action bar showing the current scale, opening a short
 * list. A single control rather than a pair of steppers, because the bar earns
 * its calm by holding as few things as possible.
 */
export default function ZoomControl({ zoom, resolved, onChange }: ZoomControlProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(event: MouseEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function pick(next: ZoomSetting) {
    onChange(next);
    setOpen(false);
  }

  return (
    <div className="zoom" ref={wrapRef}>
      <button
        type="button"
        className="action"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        title="Page size"
      >
        {zoomLabel(zoom, resolved)}
      </button>

      {open && (
        <div className="zoom__menu" role="menu">
          <button
            type="button"
            className={zoom === 'fit' ? 'zoom__item zoom__item--on' : 'zoom__item'}
            onClick={() => pick('fit')}
          >
            <span>Fit the window</span>
            <span className="zoom__hint">{Math.round(resolved * 100)}%</span>
          </button>

          <div className="zoom__rule" />

          {ZOOM_STEPS.map((step) => (
            <button
              key={step}
              type="button"
              className={zoom === step ? 'zoom__item zoom__item--on' : 'zoom__item'}
              onClick={() => pick(step)}
            >
              <span>{Math.round(step * 100)}%</span>
              {step === 1 && <span className="zoom__hint">true size</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
