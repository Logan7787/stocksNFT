import React, { useEffect } from 'react';
import { X, RotateCcw, ArrowLeftRight, Palette } from 'lucide-react';
import {
  COLUMN_COLOR_META,
  COLUMN_COLOR_PRESETS,
  type ColumnColorMap,
  type ColumnColorSetting,
  type OptionColumnKey,
} from '../../utils/columnColors';

interface ColumnColorPopoverProps {
  columnKey: OptionColumnKey;
  anchorRect: { left: number; bottom: number; width: number };
  columnColors: ColumnColorMap;
  onUpdate: (next: ColumnColorMap) => void;
  onClose: () => void;
}

export const ColumnColorPopover: React.FC<ColumnColorPopoverProps> = ({
  columnKey,
  anchorRect,
  columnColors,
  onUpdate,
  onClose,
}) => {
  const meta = COLUMN_COLOR_META[columnKey];
  const current: ColumnColorSetting = columnColors[columnKey] || {};

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const popoverWidth = 310;
  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 800;

  const left = Math.max(
    12,
    Math.min(anchorRect.left + anchorRect.width / 2 - popoverWidth / 2, viewportWidth - popoverWidth - 12)
  );
  const top = Math.min(anchorRect.bottom + 8, viewportHeight - 400);

  const setColor = (patch: ColumnColorSetting) => {
    const merged: ColumnColorSetting = { ...current, ...patch };
    onUpdate({
      ...columnColors,
      [columnKey]: merged,
    });
  };

  const applyToMirror = () => {
    if (!meta.mirrorKey) return;
    const next = { ...columnColors };
    if (!current.bg && !current.text) {
      delete next[meta.mirrorKey];
    } else {
      next[meta.mirrorKey] = { ...current };
    }
    onUpdate(next);
  };

  const resetColumn = () => {
    const next = { ...columnColors };
    delete next[columnKey];
    onUpdate(next);
  };

  const resetAll = () => {
    onUpdate({});
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 print:hidden" onClick={onClose}>
      <div
        className="fixed z-50 w-[310px] rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-3.5 text-slate-900 dark:text-slate-100 font-sans"
        style={{ left: `${left}px`, top: `${Math.max(12, top)}px` }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
              <Palette className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-black tracking-tight">{meta.label}</div>
              <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">{meta.side} Column Color</div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Preview */}
        <div className="mt-2.5 flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Preview:</span>
          <span
            className="px-3 py-1 rounded-lg font-mono font-extrabold text-sm border border-slate-300 dark:border-slate-700"
            style={{
              backgroundColor: current.bg || '#ffffff',
              color: current.text || '#0f172a',
            }}
          >
            25,921.20
          </span>
        </div>

        {/* Quick Paired Presets */}
        <div className="mt-3">
          <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
            Quick Color Themes (Bg + Font)
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {COLUMN_COLOR_PRESETS.map((preset) => {
              const isSelected = current.bg === preset.bg && current.text === preset.text;
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => setColor({ bg: preset.bg, text: preset.text })}
                  className={`px-1.5 py-1.5 rounded-lg text-[10px] font-extrabold border transition-all cursor-pointer truncate ${
                    isSelected
                      ? 'ring-2 ring-cyan-500 border-cyan-600 scale-[1.03]'
                      : 'border-slate-300 dark:border-slate-700 hover:scale-[1.03]'
                  }`}
                  style={{ backgroundColor: preset.bg, color: preset.text }}
                  title={`${preset.name}: Background ${preset.bg}, Font ${preset.text}`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Background & Font Pickers */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 cursor-pointer">
            <span className="text-[11px] font-bold">Background</span>
            <input
              type="color"
              value={current.bg || '#ffffff'}
              onChange={(e) => setColor({ bg: e.target.value })}
              className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer p-0"
              title="Pick custom background color"
            />
          </label>
          <label className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 cursor-pointer">
            <span className="text-[11px] font-bold">Font Color</span>
            <input
              type="color"
              value={current.text || '#0f172a'}
              onChange={(e) => setColor({ text: e.target.value })}
              className="w-7 h-7 rounded border-0 bg-transparent cursor-pointer p-0"
              title="Pick custom font color"
            />
          </label>
        </div>

        {/* Mirror & Reset Actions */}
        <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
          {meta.mirrorKey && meta.mirrorLabel && (
            <button
              type="button"
              onClick={applyToMirror}
              className="w-full py-1.5 px-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Copy same color to {meta.mirrorLabel}</span>
            </button>
          )}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={resetColumn}
              disabled={!current.bg && !current.text}
              className="flex-1 py-1.5 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Column</span>
            </button>
            <button
              type="button"
              onClick={resetAll}
              disabled={Object.keys(columnColors).length === 0}
              className="flex-1 py-1.5 px-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/25 text-[11px] font-bold cursor-pointer disabled:opacity-40"
            >
              Reset All ({Object.keys(columnColors).length})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
