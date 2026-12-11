import React, { memo, useState } from 'react';
import type { ProcessedOptionRow } from '../../types/optionChain';
import {
  getColumnInlineStyle,
  type ColumnColorMap,
  type OptionColumnKey,
} from '../../utils/columnColors';
import { DEFAULT_VISIBLE_COLUMNS, type VisibleMetricColumns } from '../../utils/columnVisibility';
import { ColumnColorPopover } from './ColumnColorPopover';

export type TableFontSize = 'normal' | 'large' | 'xlarge';

interface OptionChainDesktopTableProps {
  rows: ProcessedOptionRow[];
  spotPrice: number;
  fontSize?: TableFontSize;
  atmStrike?: number;
  printAtmRangeOnly?: boolean;
  showPreviousCloseColumn?: boolean;
  showHighLowColumns?: boolean;
  visibleColumns?: Partial<VisibleMetricColumns>;
  columnColors?: ColumnColorMap;
  onChangeColumnColors?: (next: ColumnColorMap) => void;
}

// Memoized single row component to ensure zero-lag rendering
const OptionRowItem = memo(({
  row,
  spotPrice,
  fontSize = 'large',
  isPrintHidden = false,
  showPreviousCloseColumn = false,
  cols,
  columnColors,
}: {
  row: ProcessedOptionRow;
  spotPrice: number;
  fontSize?: TableFontSize;
  isPrintHidden?: boolean;
  showPreviousCloseColumn?: boolean;
  cols: VisibleMetricColumns;
  columnColors?: ColumnColorMap;
}) => {
  const isCallITM = row.strike < spotPrice;
  const isPutITM = row.strike > spotPrice;

  const sizeConfig = {
    normal: {
      tr: 'text-[14px]',
      cell: 'py-2 px-3',
      strike: 'text-[15px]',
      badge: 'text-[10px]',
      signal: 'text-xs px-2 py-0.5',
    },
    large: {
      tr: 'text-[16px]',
      cell: 'py-2.5 px-3.5',
      strike: 'text-[17px]',
      badge: 'text-[11px]',
      signal: 'text-[13px] px-2.5 py-1',
    },
    xlarge: {
      tr: 'text-[18px]',
      cell: 'py-3.5 px-4',
      strike: 'text-[19px]',
      badge: 'text-xs',
      signal: 'text-sm px-3 py-1.5',
    },
  }[fontSize];

  return (
    <tr className={`border-b border-slate-200 dark:border-slate-800/60 hover:bg-slate-100/90 dark:hover:bg-slate-800/50 transition-colors font-mono ${sizeConfig.tr} group ${isPrintHidden ? 'print:hidden' : ''}`}>
      {/* ============================================================== */}
      {/* CALL SECTION (LEFT): VOLUME | PREMIUM | AVG | CLOSE           */}
      {/* ============================================================== */}

      {/* 1. CALL VOLUME */}
      {cols.volume && (
      <td
        className={`${sizeConfig.cell} text-right font-medium transition-all ${row.isTopCallVolume
            ? 'bg-[#fde047] text-slate-950 font-black shadow-inner'
            : isCallITM
              ? 'bg-emerald-50/80 dark:bg-emerald-950/20 text-slate-900 dark:text-slate-200'
              : 'text-slate-700 dark:text-slate-300'
          }`}
        style={getColumnInlineStyle(columnColors, 'call_volume', Boolean(row.isTopCallVolume))}
        title={`Call Volume: ${row.call_volume.toLocaleString('en-IN')} ${row.isTopCallVolume ? '(Top 2 Highest CE Volume)' : ''}`}
      >
        <span className="flex items-center justify-end gap-1">
          {row.isTopCallVolume && (
            <span className={`${sizeConfig.badge} top-badge px-1.5 py-0.5 bg-black/80 text-yellow-300 rounded font-bold uppercase`}>
              TOP
            </span>
          )}
          <span>{row.call_volume.toLocaleString('en-IN')}</span>
        </span>
      </td>
      )}

      {/* 1B. CALL HIGH */}
      {cols.high && (
        <td
          className={`${sizeConfig.cell} text-right font-semibold transition-colors ${
            isCallITM
              ? 'bg-emerald-50/70 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-300'
              : 'text-emerald-700 dark:text-emerald-400'
          }`}
          style={getColumnInlineStyle(columnColors, 'call_high')}
          title={`Call Day High: ${row.call_high.toFixed(2)}`}
        >
          <span>{row.call_high.toFixed(2)}</span>
        </td>
      )}

      {/* 1C. CALL LOW */}
      {cols.low && (
        <td
          className={`${sizeConfig.cell} text-right font-semibold transition-colors ${
            isCallITM
              ? 'bg-rose-50/70 dark:bg-rose-950/20 text-rose-900 dark:text-rose-300'
              : 'text-rose-700 dark:text-rose-400'
          }`}
          style={getColumnInlineStyle(columnColors, 'call_low')}
          title={`Call Day Low: ${row.call_low.toFixed(2)}`}
        >
          <span>{row.call_low.toFixed(2)}</span>
        </td>
      )}

      {/* 2. CALL PREMIUM: (Call Low + Put High) / 2 */}
      {cols.premium && (
      <td
        className={`${sizeConfig.cell} text-right transition-all ${row.isMinCallPremium
            ? 'bg-[#7dd3fc] text-slate-950 font-black shadow-inner ring-1 ring-sky-500'
            : isCallITM
              ? 'bg-emerald-50/90 dark:bg-emerald-950/25 text-sky-700 dark:text-sky-300 font-semibold'
              : 'text-sky-600 dark:text-sky-400 font-medium'
          }`}
        style={getColumnInlineStyle(columnColors, 'call_premium', Boolean(row.isMinCallPremium))}
        title={`Call Premium = (${row.call_low.toFixed(2)} + ${row.put_high.toFixed(2)}) / 2 = ${row.call_premium.toFixed(2)} ${row.isMinCallPremium ? '(Lowest CE Premium)' : ''}`}
      >
        <div className="flex items-center justify-end gap-1">
          {row.isMinCallPremium && (
            <span className={`${sizeConfig.badge} min-badge px-1.5 py-0.5 bg-black/80 text-sky-300 rounded font-bold uppercase`}>
              MIN
            </span>
          )}
          <span>{row.call_premium.toFixed(2)}</span>
        </div>
      </td>
      )}

      {/* 3. CALL AVG: (Call Close + Put Close) / 2 */}
      {cols.avg && (
      <td
        className={`${sizeConfig.cell} text-right transition-all ${row.isMinAvg
            ? 'bg-[#86efac] text-slate-950 font-black shadow-inner ring-1 ring-emerald-500'
            : isCallITM
              ? 'bg-emerald-50/80 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 font-semibold'
              : 'text-emerald-700 dark:text-emerald-400 font-medium'
          }`}
        style={getColumnInlineStyle(columnColors, 'call_avg', Boolean(row.isMinAvg))}
        title={`AVG Price = (${row.call_close.toFixed(2)} + ${row.put_close.toFixed(2)}) / 2 = ${row.call_avg.toFixed(2)} ${row.isMinAvg ? '(Lowest AVG across table)' : ''}`}
      >
        <div className="flex items-center justify-end gap-1">
          {row.isMinAvg && (
            <span className={`${sizeConfig.badge} min-badge px-1.5 py-0.5 bg-black/80 text-emerald-300 rounded font-bold uppercase`}>
              MIN
            </span>
          )}
          <span>{row.call_avg.toFixed(2)}</span>
        </div>
      </td>
      )}

      {/* 3B. CALL PREVIOUS CLOSE (Only for Previous Day Market Close Data view) */}
      {showPreviousCloseColumn && cols.prev_close && (
        <td
          className={`${sizeConfig.cell} text-right font-semibold transition-colors ${isCallITM
              ? 'bg-slate-100/90 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300'
              : 'text-slate-600 dark:text-slate-400'
            }`}
          style={getColumnInlineStyle(columnColors, 'call_prev_close')}
          title={`Call Previous Day Close: ${(row.call_prev_close && row.call_prev_close > 0 ? row.call_prev_close : row.call_close).toFixed(2)}`}
        >
          <span>{(row.call_prev_close && row.call_prev_close > 0 ? row.call_prev_close : row.call_close).toFixed(2)}</span>
        </td>
      )}

      {/* 4. CALL CLOSE (Official Settlement Close after 20:30 PM NSE) */}
      {cols.close && (
      <td
        className={`${sizeConfig.cell} text-right font-bold transition-colors ${row.callTickDirection === 'up'
            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/30 dark:text-emerald-300'
            : row.callTickDirection === 'down'
              ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/30 dark:text-rose-300'
              : isCallITM
                ? 'bg-emerald-100/70 dark:bg-emerald-950/30 text-emerald-950 dark:text-white font-extrabold'
                : 'text-slate-900 dark:text-slate-100'
          }`}
        style={getColumnInlineStyle(columnColors, 'call_close', row.callTickDirection === 'up' || row.callTickDirection === 'down')}
        title={
          showPreviousCloseColumn
            ? `Call Official Settlement Close: ${(row.call_settlement_close && row.call_settlement_close > 0 ? row.call_settlement_close : row.call_close).toFixed(2)}`
            : `Call Close: ${row.call_close.toFixed(2)} | Low: ${row.call_low.toFixed(2)} | High: ${row.call_high.toFixed(2)}`
        }
      >
        <span>
          {showPreviousCloseColumn
            ? (row.call_settlement_close && row.call_settlement_close > 0 
                ? row.call_settlement_close.toFixed(2) 
                : (row.call_settlement_close === 0 ? '-' : (row.call_close && row.call_close > 0 ? row.call_close.toFixed(2) : '-')))
            : ((row.call_close && row.call_close > 0) ? row.call_close.toFixed(2) : ((row.call_ltp && row.call_ltp > 0) ? row.call_ltp.toFixed(2) : '-'))}
        </span>
      </td>
      )}

      {/* 5. CALL LTP */}
      {cols.ltp && (
      <td
        className={`${sizeConfig.cell} text-right font-black transition-colors ${isCallITM
            ? 'bg-cyan-50/80 dark:bg-cyan-950/25 text-cyan-950 dark:text-cyan-200 font-extrabold'
            : 'text-cyan-900 dark:text-cyan-300 font-bold'
          }`}
        style={getColumnInlineStyle(columnColors, 'call_ltp')}
        title={`Call LTP (Last Traded Price): ${((row.call_ltp && row.call_ltp > 0) ? row.call_ltp : row.call_close).toFixed(2)}`}
      >
        <span>{((row.call_ltp && row.call_ltp > 0) ? row.call_ltp : row.call_close).toFixed(2)}</span>
      </td>
      )}

      {/* ============================================================== */}
      {/* CENTER SECTION: STRIKE PRICE (Orange ATM Highlight)            */}
      {/* ============================================================== */}
      <td
        className={`${sizeConfig.cell} strike-cell text-center font-black transition-all border-x-2 border-slate-300 dark:border-slate-700/80 ${row.isATM
            ? 'bg-[#f97316] text-white shadow-lg shadow-orange-500/40 scale-105 z-10 ring-2 ring-orange-400'
            : row.isFormulaAtm
              ? 'bg-amber-400 dark:bg-amber-500 text-slate-950 shadow-md ring-2 ring-amber-400 font-black'
              : row.breakLevelRole === 'ATM_MINUS_100'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 ring-1 ring-emerald-500/60'
                : row.breakLevelRole === 'ATM_PLUS_100'
                  ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 ring-1 ring-rose-500/60'
                  : 'bg-slate-100 dark:bg-slate-900/95 text-slate-900 dark:text-slate-200'
          }`}
        style={getColumnInlineStyle(columnColors, 'strike', Boolean(row.isATM || row.isFormulaAtm))}
      >
        <div className="flex flex-col items-center justify-center gap-0.5">
          <div className="flex items-center justify-center gap-1.5">
            {row.isATM && <span className="text-[10px] px-1.5 py-0.5 bg-black/70 rounded text-amber-200 font-sans font-black">ATM</span>}
            {row.isFormulaAtm && !row.isATM && (
              <span className="text-[9px] px-1.5 py-0.5 bg-black text-amber-300 rounded font-black font-sans uppercase">
                FORMULA ATM
              </span>
            )}
            <span className={`${sizeConfig.strike} strike-text`}>{row.strike}</span>
          </div>
          {row.breakLevelRole === 'ATM_MINUS_100' && (
            <span className="text-[9px] px-1.5 py-0.5 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-400/40 rounded font-sans font-bold whitespace-nowrap">
              ATM - 100
            </span>
          )}
          {row.breakLevelRole === 'ATM_PLUS_100' && (
            <span className="text-[9px] px-1.5 py-0.5 bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-400/40 rounded font-sans font-bold whitespace-nowrap">
              ATM + 100
            </span>
          )}
        </div>
      </td>

      {/* ============================================================== */}
      {/* ACTION SIGNALS COLUMN: BUY CE (Green) / BUY PE (Red) Badges    */}
      {/* ============================================================== */}
      <td
        className={`${sizeConfig.cell} text-center transition-all border-r-2 border-slate-300 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900/60`}
        style={getColumnInlineStyle(columnColors, 'action')}
        title={
          row.ceSignal && row.peSignal
            ? 'Dual Breakout: Both CE and PE breakout conditions triggered!'
            : row.ceSignal
              ? `Bullish Breakout: Call Close (${row.call_close.toFixed(2)}) > AVG (${row.call_avg.toFixed(2)}) & > Premium (${row.call_premium.toFixed(2)})`
              : row.peSignal
                ? `Bearish Breakout: Put Close (${row.put_close.toFixed(2)}) > AVG (${row.put_avg.toFixed(2)}) & > Premium (${row.put_premium.toFixed(2)})`
                : 'No signal: Waiting for breakout condition (Close > AVG & Close > Premium)'
        }
      >
        <div className="flex items-center justify-center gap-1.5 flex-wrap">
          {row.ceSignal && (
            <span className={`signal-badge inline-flex items-center gap-1.5 rounded-lg font-black bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/30 ring-1 ring-emerald-400/60 transition-transform scale-100 hover:scale-105 cursor-default ${sizeConfig.signal}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-slate-950"></span>
              BUY CE
            </span>
          )}
          {row.peSignal && (
            <span className={`signal-badge inline-flex items-center gap-1.5 rounded-lg font-black bg-rose-500 hover:bg-rose-400 text-white shadow-md shadow-rose-500/30 ring-1 ring-rose-400/60 transition-transform scale-100 hover:scale-105 cursor-default ${sizeConfig.signal}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
              BUY PE
            </span>
          )}
          {!row.ceSignal && !row.peSignal && (
            <span className="text-slate-400 dark:text-slate-600 font-mono font-bold">-</span>
          )}
        </div>
      </td>

      {/* ============================================================== */}
      {/* PUT SECTION (RIGHT): LTP | CLOSE | AVG | PREMIUM | VOLUME      */}
      {/* ============================================================== */}

      {/* 1. PUT LTP */}
      {cols.ltp && (
      <td
        className={`${sizeConfig.cell} text-left font-black transition-colors ${isPutITM
            ? 'bg-cyan-50/80 dark:bg-cyan-950/25 text-cyan-950 dark:text-cyan-200 font-extrabold'
            : 'text-cyan-900 dark:text-cyan-300 font-bold'
          }`}
        style={getColumnInlineStyle(columnColors, 'put_ltp')}
        title={`Put LTP (Last Traded Price): ${((row.put_ltp && row.put_ltp > 0) ? row.put_ltp : row.put_close).toFixed(2)}`}
      >
        <span>{((row.put_ltp && row.put_ltp > 0) ? row.put_ltp : row.put_close).toFixed(2)}</span>
      </td>
      )}

      {/* 2. PUT CLOSE (Official Settlement Close after 20:30 PM NSE) */}
      {cols.close && (
      <td
        className={`${sizeConfig.cell} text-left font-bold transition-colors ${row.putTickDirection === 'up'
            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/30 dark:text-emerald-300'
            : row.putTickDirection === 'down'
              ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/30 dark:text-rose-300'
              : isPutITM
                ? 'bg-rose-100/70 dark:bg-rose-950/30 text-rose-950 dark:text-white font-extrabold'
                : 'text-slate-900 dark:text-slate-100'
          }`}
        style={getColumnInlineStyle(columnColors, 'put_close', row.putTickDirection === 'up' || row.putTickDirection === 'down')}
        title={
          showPreviousCloseColumn
            ? `Put Official Settlement Close: ${(row.put_settlement_close && row.put_settlement_close > 0 ? row.put_settlement_close : row.put_close).toFixed(2)}`
            : `Put Close: ${row.put_close.toFixed(2)} | Low: ${row.put_low.toFixed(2)} | High: ${row.put_high.toFixed(2)}`
        }
      >
        <span>
          {showPreviousCloseColumn
            ? (row.put_settlement_close && row.put_settlement_close > 0 
                ? row.put_settlement_close.toFixed(2) 
                : (row.put_settlement_close === 0 ? '-' : (row.put_close && row.put_close > 0 ? row.put_close.toFixed(2) : '-')))
            : ((row.put_close && row.put_close > 0) ? row.put_close.toFixed(2) : ((row.put_ltp && row.put_ltp > 0) ? row.put_ltp.toFixed(2) : '-'))}
        </span>
      </td>
      )}

      {/* 2B. PUT PREVIOUS CLOSE (Only for Previous Day Market Close Data view) */}
      {showPreviousCloseColumn && cols.prev_close && (
        <td
          className={`${sizeConfig.cell} text-left font-semibold transition-colors ${isPutITM
              ? 'bg-slate-100/90 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300'
              : 'text-slate-600 dark:text-slate-400'
            }`}
          style={getColumnInlineStyle(columnColors, 'put_prev_close')}
          title={`Put Previous Day Close: ${(row.put_prev_close && row.put_prev_close > 0 ? row.put_prev_close : row.put_close).toFixed(2)}`}
        >
          <span>{(row.put_prev_close && row.put_prev_close > 0 ? row.put_prev_close : row.put_close).toFixed(2)}</span>
        </td>
      )}

      {/* 6. PUT AVG: (Call Close + Put Close) / 2 */}
      {cols.avg && (
      <td
        className={`${sizeConfig.cell} text-left transition-all ${row.isMinAvg
            ? 'bg-[#86efac] text-slate-950 font-black shadow-inner ring-1 ring-emerald-500'
            : isPutITM
              ? 'bg-rose-50/80 dark:bg-rose-950/20 text-emerald-800 dark:text-emerald-300 font-semibold'
              : 'text-emerald-700 dark:text-emerald-400 font-medium'
          }`}
        style={getColumnInlineStyle(columnColors, 'put_avg', Boolean(row.isMinAvg))}
        title={`AVG Price = (${row.call_close.toFixed(2)} + ${row.put_close.toFixed(2)}) / 2 = ${row.put_avg.toFixed(2)} ${row.isMinAvg ? '(Lowest AVG across table)' : ''}`}
      >
        <div className="flex items-center justify-start gap-1">
          <span>{row.put_avg.toFixed(2)}</span>
          {row.isMinAvg && (
            <span className={`${sizeConfig.badge} min-badge px-1.5 py-0.5 bg-black/80 text-emerald-300 rounded font-bold uppercase`}>
              MIN
            </span>
          )}
        </div>
      </td>
      )}

      {/* 7. PUT PREMIUM: (Put Low + Call High) / 2 */}
      {cols.premium && (
      <td
        className={`${sizeConfig.cell} text-left transition-all ${row.isMinPutPremium
            ? 'bg-[#7dd3fc] text-slate-950 font-black shadow-inner ring-1 ring-sky-500'
            : isPutITM
              ? 'bg-rose-50/90 dark:bg-rose-950/25 text-sky-700 dark:text-sky-300 font-semibold'
              : 'text-sky-600 dark:text-sky-400 font-medium'
          }`}
        style={getColumnInlineStyle(columnColors, 'put_premium', Boolean(row.isMinPutPremium))}
        title={`Put Premium = (${row.put_low.toFixed(2)} + ${row.call_high.toFixed(2)}) / 2 = ${row.put_premium.toFixed(2)} ${row.isMinPutPremium ? '(Lowest PE Premium)' : ''}`}
      >
        <div className="flex items-center justify-start gap-1">
          <span>{row.put_premium.toFixed(2)}</span>
          {row.isMinPutPremium && (
            <span className={`${sizeConfig.badge} min-badge px-1.5 py-0.5 bg-black/80 text-sky-300 rounded font-bold uppercase`}>
              MIN
            </span>
          )}
        </div>
      </td>
      )}

      {/* 7B. PUT LOW */}
      {cols.low && (
        <td
          className={`${sizeConfig.cell} text-left font-semibold transition-colors ${
            isPutITM
              ? 'bg-rose-50/70 dark:bg-rose-950/20 text-rose-900 dark:text-rose-300'
              : 'text-rose-700 dark:text-rose-400'
          }`}
          style={getColumnInlineStyle(columnColors, 'put_low')}
          title={`Put Day Low: ${row.put_low.toFixed(2)}`}
        >
          <span>{row.put_low.toFixed(2)}</span>
        </td>
      )}

      {/* 7C. PUT HIGH */}
      {cols.high && (
        <td
          className={`${sizeConfig.cell} text-left font-semibold transition-colors ${
            isPutITM
              ? 'bg-emerald-50/70 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-300'
              : 'text-emerald-700 dark:text-emerald-400'
          }`}
          style={getColumnInlineStyle(columnColors, 'put_high')}
          title={`Put Day High: ${row.put_high.toFixed(2)}`}
        >
          <span>{row.put_high.toFixed(2)}</span>
        </td>
      )}

      {/* 8. PUT VOLUME */}
      {cols.volume && (
      <td
        className={`${sizeConfig.cell} text-left font-medium transition-all ${row.isTopPutVolume
            ? 'bg-[#fde047] text-slate-950 font-black shadow-inner'
            : isPutITM
              ? 'bg-rose-50/80 dark:bg-rose-950/20 text-slate-900 dark:text-slate-200'
              : 'text-slate-700 dark:text-slate-300'
          }`}
        style={getColumnInlineStyle(columnColors, 'put_volume', Boolean(row.isTopPutVolume))}
        title={`Put Volume: ${row.put_volume.toLocaleString('en-IN')} ${row.isTopPutVolume ? '(Top 2 Highest PE Volume)' : ''}`}
      >
        <span className="flex items-center justify-start gap-1">
          <span>{row.put_volume.toLocaleString('en-IN')}</span>
          {row.isTopPutVolume && (
            <span className={`${sizeConfig.badge} top-badge px-1.5 py-0.5 bg-black/80 text-yellow-300 rounded font-bold uppercase`}>
              TOP
            </span>
          )}
        </span>
      </td>
      )}
    </tr>
  );
});

OptionRowItem.displayName = 'OptionRowItem';

export const OptionChainDesktopTable: React.FC<OptionChainDesktopTableProps> = ({
  rows,
  spotPrice,
  fontSize = 'large',
  atmStrike,
  printAtmRangeOnly = true,
  showPreviousCloseColumn = false,
  showHighLowColumns = false,
  visibleColumns,
  columnColors,
  onChangeColumnColors,
}) => {
  const cols: VisibleMetricColumns = {
    ...DEFAULT_VISIBLE_COLUMNS,
    high: showHighLowColumns,
    low: showHighLowColumns,
    ...visibleColumns,
  };
  const [activePicker, setActivePicker] = useState<{
    key: OptionColumnKey;
    rect: { left: number; bottom: number; width: number };
  } | null>(null);

  const handleHeaderClick = (key: OptionColumnKey, e: React.MouseEvent<HTMLTableCellElement>) => {
    if (!onChangeColumnColors) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setActivePicker({
      key,
      rect: { left: rect.left, bottom: rect.bottom, width: rect.width },
    });
  };

  const clickableHeaderClass = onChangeColumnColors
    ? 'cursor-pointer hover:brightness-95 dark:hover:brightness-110 transition-all select-none'
    : '';

  const effectiveAtm = atmStrike ?? rows.find((r) => r.isATM)?.strike ?? (spotPrice ? Math.round(spotPrice / 50) * 50 : undefined);
  const headerSizes = {
    normal: {
      super: 'py-2.5 px-4 text-xs font-black',
      col: 'py-2 px-3 text-xs font-bold',
    },
    large: {
      super: 'py-3 px-4 text-sm font-black',
      col: 'py-2.5 px-3.5 text-[13px] font-extrabold',
    },
    xlarge: {
      super: 'py-3.5 px-4 text-base font-black',
      col: 'py-3 px-4 text-[15px] font-extrabold',
    },
  }[fontSize];

  const sideColSpan =
    (cols.volume ? 1 : 0) +
    (cols.high ? 1 : 0) +
    (cols.low ? 1 : 0) +
    (cols.premium ? 1 : 0) +
    (cols.avg ? 1 : 0) +
    (showPreviousCloseColumn && cols.prev_close ? 1 : 0) +
    (cols.close ? 1 : 0) +
    (cols.ltp ? 1 : 0);
  const totalVisibleCols = 2 + sideColSpan * 2;
  const printColClass = totalVisibleCols <= 14 ? 'print-cols-14' : 'print-cols-18';

  return (
    <div className={`w-full overflow-x-auto shadow-2xl rounded-b-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080b12] transition-colors print-table-container print-font-${fontSize} ${printColClass}`}>
      <table className={`w-full text-left border-collapse select-text min-w-4xl print-table print-table-${fontSize} ${printColClass}`}>
        {/* Table Header Container */}
        <thead>
          {/* Top Super Header: CALLS (CE) | STRIKE | ACTION | PUTS (PE) */}
          <tr className="border-b border-slate-300 dark:border-slate-700 uppercase tracking-wider">
            {sideColSpan > 0 && (
              <th colSpan={sideColSpan} className={`super-header ${headerSizes.super} text-center text-cyan-800 dark:text-cyan-400 bg-cyan-100/70 dark:bg-cyan-950/40 border-r border-slate-300 dark:border-slate-700/80`}>
                CALLS (CE)
              </th>
            )}
            <th className={`super-header ${headerSizes.super} text-center text-amber-800 dark:text-amber-400 bg-amber-100/70 dark:bg-amber-950/40 border-r border-slate-300 dark:border-slate-700/80`}>
              STRIKE
            </th>
            <th className={`super-header ${headerSizes.super} text-center text-emerald-800 dark:text-emerald-400 bg-emerald-100/70 dark:bg-emerald-950/40 ${sideColSpan > 0 ? 'border-r border-slate-300 dark:border-slate-700/80' : ''}`}>
              ACTION SIGNALS
            </th>
            {sideColSpan > 0 && (
              <th colSpan={sideColSpan} className={`super-header ${headerSizes.super} text-center text-rose-800 dark:text-rose-400 bg-rose-100/70 dark:bg-rose-950/40`}>
                PUTS (PE)
              </th>
            )}
          </tr>

          {/* Exact Columns Header */}
          <tr className="border-b border-slate-300 dark:border-slate-800 font-mono uppercase text-slate-700 dark:text-slate-300 bg-slate-200/90 dark:bg-[#0f172a]">
            {/* CALLS */}
            {cols.volume && (
            <th
              onClick={(e) => handleHeaderClick('call_volume', e)}
              style={getColumnInlineStyle(columnColors, 'call_volume')}
              className={`${headerSizes.col} ${clickableHeaderClass} text-right bg-amber-100/90 text-amber-950 font-bold dark:bg-amber-950/70 dark:text-amber-300 border-r border-slate-300/80 dark:border-slate-800`}
              title={onChangeColumnColors ? 'Click to change Call VOLUME color' : undefined}
            >
              VOLUME
            </th>
            )}
            {cols.high && (
                <th
                  onClick={(e) => handleHeaderClick('call_high', e)}
                  style={getColumnInlineStyle(columnColors, 'call_high')}
                  className={`${headerSizes.col} ${clickableHeaderClass} text-right bg-emerald-100/90 text-emerald-950 font-bold dark:bg-emerald-950/70 dark:text-emerald-300 border-r border-slate-300/80 dark:border-slate-800`}
                  title={onChangeColumnColors ? 'Click to change Call HIGH color' : 'Call Day High Price'}
                >
                  HIGH
                </th>
            )}
            {cols.low && (
                <th
                  onClick={(e) => handleHeaderClick('call_low', e)}
                  style={getColumnInlineStyle(columnColors, 'call_low')}
                  className={`${headerSizes.col} ${clickableHeaderClass} text-right bg-rose-100/90 text-rose-950 font-bold dark:bg-rose-950/70 dark:text-rose-300 border-r border-slate-300/80 dark:border-slate-800`}
                  title={onChangeColumnColors ? 'Click to change Call LOW color' : 'Call Day Low Price'}
                >
                  LOW
                </th>
            )}
            {cols.premium && (
            <th
              onClick={(e) => handleHeaderClick('call_premium', e)}
              style={getColumnInlineStyle(columnColors, 'call_premium')}
              className={`${headerSizes.col} ${clickableHeaderClass} text-right bg-sky-100/90 text-sky-950 font-bold dark:bg-sky-950/70 dark:text-sky-300 border-r border-slate-300/80 dark:border-slate-800`}
              title={onChangeColumnColors ? 'Click to change Call PREMIUM color' : undefined}
            >
              PREMIUM
            </th>
            )}
            {cols.avg && (
            <th
              onClick={(e) => handleHeaderClick('call_avg', e)}
              style={getColumnInlineStyle(columnColors, 'call_avg')}
              className={`${headerSizes.col} ${clickableHeaderClass} text-right bg-emerald-100/90 text-emerald-950 font-bold dark:bg-emerald-950/70 dark:text-emerald-300 border-r border-slate-300/80 dark:border-slate-800`}
              title={onChangeColumnColors ? 'Click to change Call AVG color' : undefined}
            >
              AVG
            </th>
            )}
            {showPreviousCloseColumn && cols.prev_close && (
              <th
                onClick={(e) => handleHeaderClick('call_prev_close', e)}
                style={getColumnInlineStyle(columnColors, 'call_prev_close')}
                className={`${headerSizes.col} ${clickableHeaderClass} text-right bg-slate-200/90 text-slate-900 font-bold dark:bg-slate-800 dark:text-slate-200 border-r border-slate-300/80 dark:border-slate-800`}
                title={onChangeColumnColors ? 'Click to change Call PREVIOUS CLOSE color' : 'Previous Day Close (T-1 Settlement Close)'}
              >
                PREVIOUS CLOSE
              </th>
            )}
            {cols.close && (
            <th
              onClick={(e) => handleHeaderClick('call_close', e)}
              style={getColumnInlineStyle(columnColors, 'call_close')}
              className={`${headerSizes.col} ${clickableHeaderClass} text-right bg-purple-100/90 text-purple-950 font-black dark:bg-purple-950/70 dark:text-purple-300 border-r border-slate-300/80 dark:border-slate-800`}
              title={onChangeColumnColors ? 'Click to change Call CLOSE color' : (showPreviousCloseColumn ? 'Official Settlement Close (Derived after 20:30 PM from NSE)' : 'Call Close')}
            >
              CLOSE
            </th>
            )}
            {cols.ltp && (
            <th
              onClick={(e) => handleHeaderClick('call_ltp', e)}
              style={getColumnInlineStyle(columnColors, 'call_ltp')}
              className={`${headerSizes.col} ${clickableHeaderClass} text-right bg-cyan-100/90 text-cyan-950 font-black dark:bg-cyan-950/70 dark:text-cyan-300`}
              title={onChangeColumnColors ? 'Click to change Call LTP color' : undefined}
            >
              LTP
            </th>
            )}

            {/* CENTER STRIKE */}
            <th
              onClick={(e) => handleHeaderClick('strike', e)}
              style={getColumnInlineStyle(columnColors, 'strike')}
              className={`${headerSizes.col} ${clickableHeaderClass} text-center bg-slate-300/80 dark:bg-slate-950 text-amber-900 dark:text-amber-400 border-x-2 border-slate-400 dark:border-slate-700`}
              title={onChangeColumnColors ? 'Click to change STRIKE color' : undefined}
            >
              STRIKE
            </th>

            {/* ACTION SIGNALS COLUMN */}
            <th
              onClick={(e) => handleHeaderClick('action', e)}
              style={getColumnInlineStyle(columnColors, 'action')}
              className={`${headerSizes.col} ${clickableHeaderClass} text-center bg-slate-200 dark:bg-slate-900/90 text-emerald-800 dark:text-emerald-400 border-r-2 border-slate-400 dark:border-slate-700`}
              title={onChangeColumnColors ? 'Click to change ACTION color' : undefined}
            >
              ACTION
            </th>

            {/* PUTS */}
            {cols.ltp && (
            <th
              onClick={(e) => handleHeaderClick('put_ltp', e)}
              style={getColumnInlineStyle(columnColors, 'put_ltp')}
              className={`${headerSizes.col} ${clickableHeaderClass} text-left bg-cyan-100/90 text-cyan-950 font-black dark:bg-cyan-950/70 dark:text-cyan-300 border-r border-slate-300/80 dark:border-slate-800`}
              title={onChangeColumnColors ? 'Click to change Put LTP color' : undefined}
            >
              LTP
            </th>
            )}
            {cols.close && (
            <th
              onClick={(e) => handleHeaderClick('put_close', e)}
              style={getColumnInlineStyle(columnColors, 'put_close')}
              className={`${headerSizes.col} ${clickableHeaderClass} text-left bg-purple-100/90 text-purple-950 font-black dark:bg-purple-950/70 dark:text-purple-300 border-r border-slate-300/80 dark:border-slate-800`}
              title={onChangeColumnColors ? 'Click to change Put CLOSE color' : (showPreviousCloseColumn ? 'Official Settlement Close (Derived after 20:30 PM from NSE)' : 'Put Close')}
            >
              CLOSE
            </th>
            )}
            {showPreviousCloseColumn && cols.prev_close && (
              <th
                onClick={(e) => handleHeaderClick('put_prev_close', e)}
                style={getColumnInlineStyle(columnColors, 'put_prev_close')}
                className={`${headerSizes.col} ${clickableHeaderClass} text-left bg-slate-200/90 text-slate-900 font-bold dark:bg-slate-800 dark:text-slate-200 border-r border-slate-300/80 dark:border-slate-800`}
                title={onChangeColumnColors ? 'Click to change Put PREVIOUS CLOSE color' : 'Previous Day Close (T-1 Settlement Close)'}
              >
                PREVIOUS CLOSE
              </th>
            )}
            {cols.avg && (
            <th
              onClick={(e) => handleHeaderClick('put_avg', e)}
              style={getColumnInlineStyle(columnColors, 'put_avg')}
              className={`${headerSizes.col} ${clickableHeaderClass} text-left bg-emerald-100/90 text-emerald-950 font-bold dark:bg-emerald-950/70 dark:text-emerald-300 border-r border-slate-300/80 dark:border-slate-800`}
              title={onChangeColumnColors ? 'Click to change Put AVG color' : undefined}
            >
              AVG
            </th>
            )}
            {cols.premium && (
            <th
              onClick={(e) => handleHeaderClick('put_premium', e)}
              style={getColumnInlineStyle(columnColors, 'put_premium')}
              className={`${headerSizes.col} ${clickableHeaderClass} text-left bg-sky-100/90 text-sky-950 font-bold dark:bg-sky-950/70 dark:text-sky-300 border-r border-slate-300/80 dark:border-slate-800`}
              title={onChangeColumnColors ? 'Click to change Put PREMIUM color' : undefined}
            >
              PREMIUM
            </th>
            )}
            {cols.low && (
                <th
                  onClick={(e) => handleHeaderClick('put_low', e)}
                  style={getColumnInlineStyle(columnColors, 'put_low')}
                  className={`${headerSizes.col} ${clickableHeaderClass} text-left bg-rose-100/90 text-rose-950 font-bold dark:bg-rose-950/70 dark:text-rose-300 border-r border-slate-300/80 dark:border-slate-800`}
                  title={onChangeColumnColors ? 'Click to change Put LOW color' : 'Put Day Low Price'}
                >
                  LOW
                </th>
            )}
            {cols.high && (
                <th
                  onClick={(e) => handleHeaderClick('put_high', e)}
                  style={getColumnInlineStyle(columnColors, 'put_high')}
                  className={`${headerSizes.col} ${clickableHeaderClass} text-left bg-emerald-100/90 text-emerald-950 font-bold dark:bg-emerald-950/70 dark:text-emerald-300 border-r border-slate-300/80 dark:border-slate-800`}
                  title={onChangeColumnColors ? 'Click to change Put HIGH color' : 'Put Day High Price'}
                >
                  HIGH
                </th>
            )}
            {cols.volume && (
            <th
              onClick={(e) => handleHeaderClick('put_volume', e)}
              style={getColumnInlineStyle(columnColors, 'put_volume')}
              className={`${headerSizes.col} ${clickableHeaderClass} text-left bg-amber-100/90 text-amber-950 font-bold dark:bg-amber-950/70 dark:text-amber-300`}
              title={onChangeColumnColors ? 'Click to change Put VOLUME color' : undefined}
            >
              VOLUME
            </th>
            )}
          </tr>
        </thead>

        {/* Table Body */}
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800/40">
          {rows.map((row) => {
            const isOutsidePrintRange =
              printAtmRangeOnly &&
              effectiveAtm != null &&
              Math.abs(row.strike - effectiveAtm) > 500;

            return (
              <OptionRowItem
                key={row.strike}
                row={row}
                spotPrice={spotPrice}
                fontSize={fontSize}
                isPrintHidden={isOutsidePrintRange}
                showPreviousCloseColumn={showPreviousCloseColumn}
                cols={cols}
                columnColors={columnColors}
              />
            );
          })}
        </tbody>
      </table>

      {/* Click-header color picker popover */}
      {activePicker && onChangeColumnColors && (
        <ColumnColorPopover
          columnKey={activePicker.key}
          anchorRect={activePicker.rect}
          columnColors={columnColors || {}}
          onUpdate={onChangeColumnColors}
          onClose={() => setActivePicker(null)}
        />
      )}
    </div>
  );
};
