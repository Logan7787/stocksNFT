export interface VisibleMetricColumns {
  volume: boolean;
  high: boolean;
  low: boolean;
  premium: boolean;
  avg: boolean;
  prev_close: boolean;
  close: boolean;
  ltp: boolean;
}

export type MetricColumnKey = keyof VisibleMetricColumns;

export const DEFAULT_VISIBLE_COLUMNS: VisibleMetricColumns = {
  volume: true,
  high: true,
  low: true,
  premium: true,
  avg: true,
  prev_close: true,
  close: true,
  ltp: true,
};

export const METRIC_COLUMN_OPTIONS: Array<{ key: MetricColumnKey; label: string }> = [
  { key: 'volume', label: 'VOLUME' },
  { key: 'high', label: 'HIGH' },
  { key: 'low', label: 'LOW' },
  { key: 'premium', label: 'PREMIUM' },
  { key: 'avg', label: 'AVG' },
  { key: 'prev_close', label: 'PREVIOUS CLOSE' },
  { key: 'close', label: 'CLOSE' },
  { key: 'ltp', label: 'LTP' },
];

export const VISIBLE_COLUMNS_STORAGE_KEY = 'nifty_prev_close_visible_columns';

export function loadVisibleColumns(fallbackHighLow = true): VisibleMetricColumns {
  try {
    const raw = localStorage.getItem(VISIBLE_COLUMNS_STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_VISIBLE_COLUMNS,
        high: fallbackHighLow,
        low: fallbackHighLow,
      };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_VISIBLE_COLUMNS };
    }
    return {
      volume: parsed.volume !== false,
      high: parsed.high !== false,
      low: parsed.low !== false,
      premium: parsed.premium !== false,
      avg: parsed.avg !== false,
      prev_close: parsed.prev_close !== false,
      close: parsed.close !== false,
      ltp: parsed.ltp !== false,
    };
  } catch {
    return { ...DEFAULT_VISIBLE_COLUMNS };
  }
}

export function saveVisibleColumns(cols: VisibleMetricColumns): void {
  try {
    localStorage.setItem(VISIBLE_COLUMNS_STORAGE_KEY, JSON.stringify(cols));
  } catch {
    // Ignore storage quota errors
  }
}
