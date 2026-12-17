// ==============================================================================
// Market Data & Quantitative Strategy Types (Isolated Pro Strategy Lab)
// ==============================================================================

export type BrokerProvider = 'angelone' | 'upstox' | 'mock';
export type MarketStatus = 'PRE-OPEN' | 'OPEN' | 'CLOSED' | 'UNKNOWN';
export type ConnectionStatus = 'connected' | 'disconnected' | 'authenticating' | 'error' | 'token_expired';
export type OptionType = 'CE' | 'PE';
export type Moneyness = 'ITM' | 'ATM' | 'OTM';

export interface UnderlyingSnapshot {
  symbol: string;
  spotPrice: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  dayHigh?: number;
  dayLow?: number;
  prevClose: number;
  atmStrike: number;
  nearestExpiry: string;
  availableExpiries: string[];
  indiaVix?: number;
  marketStatus: MarketStatus;
  lastUpdate: string;
  isSimulated: boolean;
}

export interface OptionContractData {
  instrumentKey: string;
  symbol: string;
  strike: number;
  expiry: string;
  optionType: OptionType;
  moneyness: Moneyness;
  ltp: number | null;
  change: number | null;
  changePercent: number | null;
  open?: number | null;
  high?: number | null;
  low?: number | null;
  prevClose?: number | null;
  bid: number | null;
  ask: number | null;
  volume: number | null;
  oi: number | null;
  oiChange: number | null;
  iv: number | null;
  delta: number | null;
  theta: number | null;
  gamma: number | null;
  vega: number | null;
  lastUpdate: string | null;
  isStale: boolean;
}

export interface OptionChainRow {
  strike: number;
  isAtm: boolean;
  distanceFromAtm: number;
  ce: OptionContractData;
  pe: OptionContractData;
}

export interface OptionChainSnapshot {
  underlying: UnderlyingSnapshot;
  selectedExpiry: string;
  atmStrike: number;
  strikeInterval: number;
  rows: OptionChainRow[];
  totalCeOi: number;
  totalPeOi: number;
  totalCeVolume: number;
  totalPeVolume: number;
  oiPcr: number;
  volumePcr: number;
  maxPainStrike: number;
  supportStrike: number;
  resistanceStrike: number;
  provider: BrokerProvider;
  dataFreshness: 'LIVE' | 'DELAYED' | 'STALE' | 'SIMULATED';
  timestamp: string;
}

export interface Candle {
  timestamp: string;
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TechnicalIndicatorData {
  timeframe: '1m' | '3m' | '5m' | '15m';
  candles: Candle[];
  ema9: number | null;
  ema20: number | null;
  ema50: number | null;
  vwap: number | null;
  rsi14: number | null;
  macd: {
    macdLine: number | null;
    signalLine: number | null;
    histogram: number | null;
  };
  atr14: number | null;
  dayHigh: number;
  dayLow: number;
  prevClose: number;
  openingRange: {
    high: number;
    low: number;
  };
  support: number;
  resistance: number;
  sourceInstrument: string;
  lastUpdate: string;
}
