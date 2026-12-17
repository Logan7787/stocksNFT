// ==============================================================================
// Read-Only Market Adapter for Pro Strategy Lab
// Maps stocksNFT's live ProcessedOptionRow[] + Spot + Metrics state into
// UnderlyingSnapshot, OptionChainSnapshot, and TechnicalIndicatorData
// without modifying any existing stocksNFT state or services.
// ==============================================================================

import type {
  ProcessedOptionRow,
  MarketMetrics,
  BrokerApiConfig,
  ConnectionMode,
} from '../types/optionChain';
import type { CandleData } from '../types/niftyAnalysis';
import type {
  UnderlyingSnapshot,
  OptionChainSnapshot,
  OptionChainRow,
  TechnicalIndicatorData,
  Candle,
  BrokerProvider,
  MarketStatus,
} from '../types/market';
import { IndicatorService } from './marketEngine';
import { getActiveWeeklyExpiryDate, KNOWN_WEEKLY_EXPIRIES } from '../utils/marketSchedule';

function normalizeExpiryToIso(raw?: string): string {
  if (!raw) return getActiveWeeklyExpiryDate();
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
  if (match) {
    const months: Record<string, string> = {
      jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
      jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
    };
    const day = match[1].padStart(2, '0');
    const mon = months[match[2].toLowerCase()] || '01';
    return `${match[3]}-${mon}-${day}`;
  }
  return getActiveWeeklyExpiryDate();
}

function getCurrentIstMarketStatus(connectionMode: ConnectionMode): MarketStatus {
  if (connectionMode === 'historical') return 'CLOSED';
  const ist = new Date(Date.now() + 5.5 * 3600 * 1000);
  const day = ist.getUTCDay();
  const mins = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  if (day >= 1 && day <= 5) {
    if (mins >= 9 * 60 && mins < 9 * 60 + 15) return 'PRE-OPEN';
    if (mins >= 9 * 60 + 15 && mins <= 15 * 60 + 30) return 'OPEN';
  }
  return 'CLOSED';
}

/**
 * Builds deterministic 5m session candles anchored cleanly from prevClose to live spotPrice
 * when historical broker candles aren't available. Zero random jitter on ticks.
 */
function buildDeterministic5mCandles(
  spotPrice: number,
  spotChange: number,
  externalCandles?: CandleData[]
): Candle[] {
  const istNow = new Date(Date.now() + 5.5 * 3600 * 1000);
  const sessionDateStr = istNow.toISOString().slice(0, 10);

  if (externalCandles && externalCandles.length >= 20) {
    return externalCandles.map((c, idx) => {
      let epochSec = Math.floor(Date.now() / 1000) - (externalCandles.length - idx) * 300;
      const parsed = Date.parse(c.timestamp);
      if (!isNaN(parsed)) {
        epochSec = Math.floor(parsed / 1000);
      } else if (/^\d{2}:\d{2}/.test(c.timestamp)) {
        const [hh, mm] = c.timestamp.split(':').map(Number);
        const dt = Date.parse(`${sessionDateStr}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+05:30`);
        if (!isNaN(dt)) epochSec = Math.floor(dt / 1000);
      }
      return {
        timestamp: c.timestamp,
        time: epochSec,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: c.volume,
      };
    });
  }

  // Synthesize 75 deterministic 5m bars (09:15 IST -> 15:25 IST) anchored to prevClose -> spotPrice
  const count = 75;
  const startUtcMs = Date.parse(`${sessionDateStr}T09:15:00+05:30`);
  const prevClose = spotPrice - spotChange;
  const driftPerBar = (spotPrice - prevClose) / count;
  const candles: Candle[] = [];

  let cursor = prevClose;
  for (let i = 0; i < count; i++) {
    const barTimeMs = startUtcMs + i * 300 * 1000;
    const wave = Math.sin((i + 1) * 0.45) * 9.5 + Math.cos((i + 1) * 0.22) * 5.0;
    const open = Number(cursor.toFixed(2));
    const rawClose = i === count - 1
      ? spotPrice
      : prevClose + driftPerBar * (i + 1) + wave;
    const close = Number(rawClose.toFixed(2));
    const wick = 4 + (Math.abs(Math.sin(i * 0.9)) * 6);
    const high = Number((Math.max(open, close) + wick).toFixed(2));
    const low = Number((Math.min(open, close) - wick).toFixed(2));
    const volume = Math.round(140000 + Math.abs(Math.cos(i * 0.7)) * 180000);

    candles.push({
      timestamp: new Date(barTimeMs).toISOString(),
      time: Math.floor(barTimeMs / 1000),
      open,
      high,
      low,
      close,
      volume,
    });
    cursor = close;
  }

  return candles;
}

export function buildProStrategyInputs(params: {
  rows: ProcessedOptionRow[];
  spotPrice: number;
  spotChange: number;
  spotChangePercent: number;
  metrics: MarketMetrics;
  brokerConfig: BrokerApiConfig;
  connectionMode: ConnectionMode;
  intradayCandles?: CandleData[];
}): {
  underlying: UnderlyingSnapshot | null;
  optionChain: OptionChainSnapshot | null;
  indicators: TechnicalIndicatorData | null;
} {
  const {
    rows,
    spotPrice,
    spotChange,
    spotChangePercent,
    metrics,
    brokerConfig,
    connectionMode,
    intradayCandles,
  } = params;

  if (!rows || rows.length === 0 || spotPrice <= 0) {
    return { underlying: null, optionChain: null, indicators: null };
  }

  const expiryIso = normalizeExpiryToIso(brokerConfig.expiryDate);
  const atmStrike = metrics.atmStrike || Math.round(spotPrice / 50) * 50;
  const prevClose = Number((spotPrice - spotChange).toFixed(2));
  const candles = buildDeterministic5mCandles(spotPrice, spotChange, intradayCandles);
  const indicators = IndicatorService.computeIndicatorSnapshot(candles, '5m', prevClose, 'NIFTY 50');

  const dayHigh = Math.max(spotPrice, indicators.dayHigh || spotPrice);
  const dayLow = Math.min(spotPrice, indicators.dayLow || spotPrice);
  const marketStatus = getCurrentIstMarketStatus(connectionMode);
  const isSimulated = connectionMode !== 'broker_api';

  const underlying: UnderlyingSnapshot = {
    symbol: 'NIFTY 50',
    spotPrice,
    change: spotChange,
    changePercent: spotChangePercent,
    open: candles[0]?.open ?? prevClose,
    high: dayHigh,
    low: dayLow,
    dayHigh,
    dayLow,
    prevClose,
    atmStrike,
    nearestExpiry: expiryIso,
    availableExpiries: KNOWN_WEEKLY_EXPIRIES,
    marketStatus,
    lastUpdate: new Date().toISOString(),
    isSimulated,
  };

  let maxCeVol = -1;
  let resistanceStrike = atmStrike + 200;
  let maxPeVol = -1;
  let supportStrike = atmStrike - 200;

  const mappedRows: OptionChainRow[] = rows.map((r) => {
    const ceLtp = r.call_ltp > 0 ? r.call_ltp : r.call_close;
    const peLtp = r.put_ltp > 0 ? r.put_ltp : r.put_close;

    if (r.strike >= atmStrike && r.call_volume > maxCeVol) {
      maxCeVol = r.call_volume;
      resistanceStrike = r.strike;
    }
    if (r.strike <= atmStrike && r.put_volume > maxPeVol) {
      maxPeVol = r.put_volume;
      supportStrike = r.strike;
    }

    const ceGreeks = IndicatorService.calculateOptionGreeks({
      spot: spotPrice,
      strike: r.strike,
      expiry: expiryIso,
      ltp: ceLtp,
      optionType: 'CE',
    });
    const peGreeks = IndicatorService.calculateOptionGreeks({
      spot: spotPrice,
      strike: r.strike,
      expiry: expiryIso,
      ltp: peLtp,
      optionType: 'PE',
    });

    return {
      strike: r.strike,
      isAtm: r.strike === atmStrike,
      distanceFromAtm: r.strike - atmStrike,
      ce: {
        instrumentKey: `NIFTY_${r.strike}_CE`,
        symbol: `NIFTY ${r.strike} CE`,
        strike: r.strike,
        expiry: expiryIso,
        optionType: 'CE',
        moneyness: r.strike === atmStrike ? 'ATM' : r.strike < atmStrike ? 'ITM' : 'OTM',
        ltp: ceLtp,
        change: r.call_change ?? (r.call_prev_close ? Number((ceLtp - r.call_prev_close).toFixed(2)) : 0),
        changePercent: null,
        open: null,
        high: r.call_high,
        low: r.call_low,
        prevClose: r.call_prev_close ?? null,
        bid: null,
        ask: null,
        volume: r.call_volume,
        oi: null,
        oiChange: null,
        iv: ceGreeks.iv,
        delta: ceGreeks.delta,
        theta: ceGreeks.theta,
        gamma: ceGreeks.gamma,
        vega: ceGreeks.vega,
        lastUpdate: new Date().toISOString(),
        isStale: false,
      },
      pe: {
        instrumentKey: `NIFTY_${r.strike}_PE`,
        symbol: `NIFTY ${r.strike} PE`,
        strike: r.strike,
        expiry: expiryIso,
        optionType: 'PE',
        moneyness: r.strike === atmStrike ? 'ATM' : r.strike > atmStrike ? 'ITM' : 'OTM',
        ltp: peLtp,
        change: r.put_change ?? (r.put_prev_close ? Number((peLtp - r.put_prev_close).toFixed(2)) : 0),
        changePercent: null,
        open: null,
        high: r.put_high,
        low: r.put_low,
        prevClose: r.put_prev_close ?? null,
        bid: null,
        ask: null,
        volume: r.put_volume,
        oi: null,
        oiChange: null,
        iv: peGreeks.iv,
        delta: peGreeks.delta,
        theta: peGreeks.theta,
        gamma: peGreeks.gamma,
        vega: peGreeks.vega,
        lastUpdate: new Date().toISOString(),
        isStale: false,
      },
    };
  });

  const provider: BrokerProvider = brokerConfig.enabled
    ? (brokerConfig.provider === 'upstox' ? 'upstox' : 'angelone')
    : 'mock';

  const optionChain: OptionChainSnapshot = {
    underlying,
    selectedExpiry: expiryIso,
    atmStrike,
    strikeInterval: 50,
    rows: mappedRows,
    totalCeOi: metrics.totalCallVolume,
    totalPeOi: metrics.totalPutVolume,
    totalCeVolume: metrics.totalCallVolume,
    totalPeVolume: metrics.totalPutVolume,
    oiPcr: metrics.pcrVolume || 1,
    volumePcr: metrics.pcrVolume || 1,
    maxPainStrike: metrics.maxPainStrike || atmStrike,
    supportStrike,
    resistanceStrike,
    provider,
    dataFreshness: connectionMode === 'broker_api' ? 'LIVE' : 'SIMULATED',
    timestamp: new Date().toISOString(),
  };

  return { underlying, optionChain, indicators };
}
