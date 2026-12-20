import { useEffect, useRef } from "react";
import {
  READER_FONT_MAX,
  READER_FONT_MIN,
  READER_FONT_STEP,
  setReaderSettings,
  useReaderSettings,
} from "../lib/readerSettings";
import { ChevronDownIcon } from "./ControlIcons";

const LINE_HEIGHT_OPTIONS: Array<{ label: string; value: number }> = [
  { label: "Tight", value: 1.6 },
  { label: "Normal", value: 1.9 },
  { label: "Loose", value: 2.2 },
];

const MEASURE_OPTIONS: Array<{ label: string; value: number }> = [
  { label: "Narrow", value: 58 },
  { label: "Medium", value: 68 },
  { label: "Wide", value: 80 },
];

const THEME_OPTIONS: Array<{ label: string; value: "light" | "sepia" | "night" }> = [
  { label: "Light", value: "light" },
  { label: "Sepia", value: "sepia" },
  { label: "Night", value: "night" },
];

/** PDF-reader style controls: text size, spacing, measure, and page theme. */
export function ReaderToolbar() {
  const settings = useReaderSettings();
  return (
    <div className="reader-toolbar" role="group" aria-label="Reading settings">
      <div className="reader-tool-group" role="group" aria-label="Text size">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setReaderSettings({ fontSize: settings.fontSize - READER_FONT_STEP })}
          disabled={settings.fontSize <= READER_FONT_MIN}
          aria-label="Smaller text"
        >
          A−
        </button>
        <span className="reader-tool-value" aria-live="polite">{settings.fontSize}px</span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setReaderSettings({ fontSize: settings.fontSize + READER_FONT_STEP })}
          disabled={settings.fontSize >= READER_FONT_MAX}
          aria-label="Larger text"
        >
          A+
        </button>
      </div>
      <div className="reader-tool-group" role="group" aria-label="Line spacing">
        {LINE_HEIGHT_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className="btn btn-secondary btn-sm"
            aria-pressed={settings.lineHeight === option.value}
            onClick={() => setReaderSettings({ lineHeight: option.value })}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="reader-tool-group" role="group" aria-label="Column width">
        {MEASURE_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className="btn btn-secondary btn-sm"
            aria-pressed={settings.measure === option.value}
            onClick={() => setReaderSettings({ measure: option.value })}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="reader-tool-group" role="group" aria-label="Reading theme">
        {THEME_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className="btn btn-secondary btn-sm"
            aria-pressed={settings.theme === option.value}
            onClick={() => setReaderSettings({ theme: option.value })}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The Aa popover: reader settings shown only when asked for. */
export function ReaderSettingsPopover({ open, onClose }: { open: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="reader-sheet" role="dialog" aria-modal="true" aria-label="Reading settings" data-testid="reader-sheet">
      <button type="button" className="sheet-backdrop" tabIndex={-1} aria-hidden="true" onClick={onClose} />
      <div className="reader-sheet-panel">
        <header className="sheet-head">
          <span className="eyebrow">Reading settings</span>
          <button ref={closeRef} type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Close reading settings">
            <ChevronDownIcon />Close
          </button>
        </header>
        <ReaderToolbar />
        <p className="small">Preferences stay on this device.</p>
      </div>
    </div>
  );
}
