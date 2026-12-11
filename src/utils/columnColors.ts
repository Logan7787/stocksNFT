import type React from 'react';

export type OptionColumnKey =
  | 'call_volume'
  | 'call_high'
  | 'call_low'
  | 'call_premium'
  | 'call_avg'
  | 'call_prev_close'
  | 'call_close'
  | 'call_ltp'
  | 'strike'
  | 'action'
  | 'put_ltp'
  | 'put_close'
  | 'put_prev_close'
  | 'put_avg'
  | 'put_premium'
  | 'put_low'
  | 'put_high'
  | 'put_volume';

export interface ColumnColorSetting {
  bg?: string;
  text?: string;
}

export type ColumnColorMap = Partial<Record<OptionColumnKey, ColumnColorSetting>>;

export interface ColumnColorMeta {
  label: string;
  side: 'CALL (CE)' | 'CENTER' | 'PUT (PE)';
  mirrorKey?: OptionColumnKey;
  mirrorLabel?: string;
}

export const COLUMN_COLOR_META: Record<OptionColumnKey, ColumnColorMeta> = {
  call_volume: { label: 'Call VOLUME', side: 'CALL (CE)', mirrorKey: 'put_volume', mirrorLabel: 'Put VOLUME' },
  call_high: { label: 'Call HIGH', side: 'CALL (CE)', mirrorKey: 'put_high', mirrorLabel: 'Put HIGH' },
  call_low: { label: 'Call LOW', side: 'CALL (CE)', mirrorKey: 'put_low', mirrorLabel: 'Put LOW' },
  call_premium: { label: 'Call PREMIUM', side: 'CALL (CE)', mirrorKey: 'put_premium', mirrorLabel: 'Put PREMIUM' },
  call_avg: { label: 'Call AVG', side: 'CALL (CE)', mirrorKey: 'put_avg', mirrorLabel: 'Put AVG' },
  call_prev_close: { label: 'Call PREVIOUS CLOSE', side: 'CALL (CE)', mirrorKey: 'put_prev_close', mirrorLabel: 'Put PREVIOUS CLOSE' },
  call_close: { label: 'Call CLOSE', side: 'CALL (CE)', mirrorKey: 'put_close', mirrorLabel: 'Put CLOSE' },
  call_ltp: { label: 'Call LTP', side: 'CALL (CE)', mirrorKey: 'put_ltp', mirrorLabel: 'Put LTP' },
  strike: { label: 'STRIKE', side: 'CENTER' },
  action: { label: 'ACTION', side: 'CENTER' },
  put_ltp: { label: 'Put LTP', side: 'PUT (PE)', mirrorKey: 'call_ltp', mirrorLabel: 'Call LTP' },
  put_close: { label: 'Put CLOSE', side: 'PUT (PE)', mirrorKey: 'call_close', mirrorLabel: 'Call CLOSE' },
  put_prev_close: { label: 'Put PREVIOUS CLOSE', side: 'PUT (PE)', mirrorKey: 'call_prev_close', mirrorLabel: 'Call PREVIOUS CLOSE' },
  put_avg: { label: 'Put AVG', side: 'PUT (PE)', mirrorKey: 'call_avg', mirrorLabel: 'Call AVG' },
  put_premium: { label: 'Put PREMIUM', side: 'PUT (PE)', mirrorKey: 'call_premium', mirrorLabel: 'Call PREMIUM' },
  put_low: { label: 'Put LOW', side: 'PUT (PE)', mirrorKey: 'call_low', mirrorLabel: 'Call LOW' },
  put_high: { label: 'Put HIGH', side: 'PUT (PE)', mirrorKey: 'call_high', mirrorLabel: 'Call HIGH' },
  put_volume: { label: 'Put VOLUME', side: 'PUT (PE)', mirrorKey: 'call_volume', mirrorLabel: 'Call VOLUME' },
};

export interface ColorPreset {
  name: string;
  bg: string;
  text: string;
}

/** High-contrast presets optimized for both screen readability and color printing */
export const COLUMN_COLOR_PRESETS: ColorPreset[] = [
  { name: 'Emerald', bg: '#dcfce7', text: '#166534' },
  { name: 'Rose', bg: '#ffe4e6', text: '#be123c' },
  { name: 'Sky Blue', bg: '#e0f2fe', text: '#0369a1' },
  { name: 'Cyan', bg: '#cffafe', text: '#155e75' },
  { name: 'Purple', bg: '#f3e8ff', text: '#6b21a8' },
  { name: 'Amber', bg: '#fef3c7', text: '#b45309' },
  { name: 'Yellow', bg: '#fef9c3', text: '#854d0e' },
  { name: 'Indigo', bg: '#e0e7ff', text: '#3730a3' },
  { name: 'Teal', bg: '#ccfbf1', text: '#115e59' },
  { name: 'Orange', bg: '#ffedd5', text: '#c2410c' },
  { name: 'Slate', bg: '#f1f5f9', text: '#0f172a' },
  { name: 'Pure White', bg: '#ffffff', text: '#000000' },
];

export const COLUMN_COLORS_STORAGE_KEY = 'nifty_prev_close_column_colors';

export function loadColumnColors(): ColumnColorMap {
  try {
    const raw = localStorage.getItem(COLUMN_COLORS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveColumnColors(colors: ColumnColorMap): void {
  try {
    localStorage.setItem(COLUMN_COLORS_STORAGE_KEY, JSON.stringify(colors));
  } catch {
    // Ignore storage quota errors
  }
}

export function getColumnInlineStyle(
  columnColors: ColumnColorMap | undefined,
  key: OptionColumnKey,
  preserveSpecialHighlight = false
): React.CSSProperties | undefined {
  if (!columnColors || preserveSpecialHighlight) return undefined;
  const cfg = columnColors[key];
  if (!cfg || (!cfg.bg && !cfg.text)) return undefined;
  const style: React.CSSProperties = {};
  if (cfg.bg) style.backgroundColor = cfg.bg;
  if (cfg.text) style.color = cfg.text;
  return style;
}
