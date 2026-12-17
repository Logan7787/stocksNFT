// ==============================================================================
// Technical Indicators & Option Greeks Service (Standalone for Pro Strategy Lab)
// ==============================================================================

import type { Candle, OptionType, TechnicalIndicatorData } from '../types/market';

export class IndicatorService {
  public static calculateEMA(values: number[], period: number): number {
    if (values.length === 0) return 0;
    if (values.length < period) period = values.length;
    const k = 2 / (period + 1);
    let ema = values[0];
    for (let i = 1; i < values.length; i++) {
      ema = values[i] * k + ema * (1 - k);
    }
    return Number(ema.toFixed(2));
  }

  public static calculateRSI(closes: number[], period: number = 14): number {
    if (closes.length <= period) return 50.0;
    let gains = 0;
    let losses = 0;

    for (let i = 1; i <= period; i++) {
      const diff = closes[i] - closes[i - 1];
      if (diff >= 0) gains += diff;
      else losses += Math.abs(diff);
    }

    let avgGain = gains / period;
    let avgLoss = losses / period;

    for (let i = period + 1; i < closes.length; i++) {
      const diff = closes[i] - closes[i - 1];
      const gain = diff > 0 ? diff : 0;
      const loss = diff < 0 ? Math.abs(diff) : 0;
      avgGain = (avgGain * (period - 1) + gain) / period;
      avgLoss = (avgLoss * (period - 1) + loss) / period;
    }

    if (avgLoss === 0) return 100.0;
    const rs = avgGain / avgLoss;
    return Number((100 - (100 / (1 + rs))).toFixed(2));
  }

  private static getIstDateKey(ts: string, epochSec: number): string {
    try {
      const d = ts ? new Date(ts) : new Date(epochSec * 1000);
      if (!isNaN(d.getTime())) {
        const ist = new Date(d.getTime() + 5.5 * 3600 * 1000);
        return ist.toISOString().slice(0, 10);
      }
    } catch {
      // Ignore invalid dates
    }
    return '';
  }

  public static getSessionCandles(candles: Candle[]): Candle[] {
    if (candles.length === 0) return [];
    const last = candles[candles.length - 1];
    const latestDay = this.getIstDateKey(last.timestamp, last.time);
    if (!latestDay) return candles;
    const session = candles.filter((c) => this.getIstDateKey(c.timestamp, c.time) === latestDay);
    return session.length > 0 ? session : candles;
  }

  public static calculateVWAP(candles: Candle[]): number {
    if (candles.length === 0) return 0;
    const sessionCandles = this.getSessionCandles(candles);
    let cumVolPrice = 0;
    let cumVol = 0;
    for (const c of sessionCandles) {
      const tp = (c.high + c.low + c.close) / 3;
      const vol = c.volume > 0 ? c.volume : 1;
      cumVolPrice += tp * vol;
      cumVol += vol;
    }
    return cumVol > 0 ? Number((cumVolPrice / cumVol).toFixed(2)) : sessionCandles[sessionCandles.length - 1].close;
  }

  public static calculateMACD(closes: number[]): { macdLine: number; signalLine: number; histogram: number } {
    if (closes.length < 26) return { macdLine: 0, signalLine: 0, histogram: 0 };
    const k12 = 2 / 13;
    const k26 = 2 / 27;
    const k9 = 2 / 10;

    let ema12 = closes[0];
    let ema26 = closes[0];
    const macdSeries: number[] = [];

    for (let i = 0; i < closes.length; i++) {
      const price = closes[i];
      if (i > 0) {
        ema12 = price * k12 + ema12 * (1 - k12);
        ema26 = price * k26 + ema26 * (1 - k26);
      }
      if (i >= 25) {
        macdSeries.push(ema12 - ema26);
      }
    }

    if (macdSeries.length === 0) return { macdLine: 0, signalLine: 0, histogram: 0 };
    let signal = macdSeries[0];
    for (let i = 1; i < macdSeries.length; i++) {
      signal = macdSeries[i] * k9 + signal * (1 - k9);
    }

    const macdLine = macdSeries[macdSeries.length - 1];
    const histogram = macdLine - signal;
    return {
      macdLine: Number(macdLine.toFixed(2)),
      signalLine: Number(signal.toFixed(2)),
      histogram: Number(histogram.toFixed(2)),
    };
  }

  private static normCdf(x: number): number {
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const d = 0.3989423 * Math.exp((-x * x) / 2);
    const prob = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - prob : prob;
  }

  private static normPdf(x: number): number {
    return 0.3989422804014327 * Math.exp(-0.5 * x * x);
  }

  public static calculateOptionGreeks(params: {
    spot: number;
    strike: number;
    expiry: string;
    ltp: number;
    optionType: OptionType;
    fallbackIvPercent?: number;
  }): { iv: number; delta: number; theta: number; gamma: number; vega: number } {
    const { spot, strike, expiry, ltp, optionType, fallbackIvPercent = 13.8 } = params;
    const nowMs = Date.now();
    let expMs = nowMs + 3 * 24 * 3600 * 1000;
    if (expiry) {
      const parsed = Date.parse(`${expiry}T10:00:00.000Z`);
      if (!isNaN(parsed)) expMs = parsed;
    }
    const minYearFraction = 1 / (365 * 24);
    const T = Math.max(minYearFraction, (expMs - nowMs) / (365 * 24 * 3600 * 1000));
    const r = 0.07;
    const sqrtT = Math.sqrt(T);

    const bsPrice = (sigma: number) => {
      const d1 = (Math.log(spot / strike) + (r + 0.5 * sigma * sigma) * T) / (sigma * sqrtT);
      const d2 = d1 - sigma * sqrtT;
      const discK = strike * Math.exp(-r * T);
      return optionType === 'CE'
        ? spot * this.normCdf(d1) - discK * this.normCdf(d2)
        : discK * this.normCdf(-d2) - spot * this.normCdf(-d1);
    };

    const intrinsic = optionType === 'CE' ? Math.max(0, spot - strike) : Math.max(0, strike - spot);
    let sigma = Math.max(0.05, Math.min(1.2, fallbackIvPercent / 100));

    if (ltp > intrinsic + 0.5 && spot > 0 && strike > 0) {
      let low = 0.04;
      let high = 1.2;
      const lowPrice = bsPrice(low);
      const highPrice = bsPrice(high);
      if (ltp >= lowPrice && ltp <= highPrice) {
        for (let iter = 0; iter < 18; iter++) {
          const mid = 0.5 * (low + high);
          const p = bsPrice(mid);
          if (p > ltp) high = mid;
          else low = mid;
        }
        sigma = 0.5 * (low + high);
      }
    }

    const d1 = (Math.log(spot / strike) + (r + 0.5 * sigma * sigma) * T) / (sigma * sqrtT);
    const d2 = d1 - sigma * sqrtT;
    const pdfD1 = this.normPdf(d1);

    const delta = optionType === 'CE' ? this.normCdf(d1) : this.normCdf(d1) - 1;
    const gamma = pdfD1 / (spot * sigma * sqrtT);
    const vega = (spot * pdfD1 * sqrtT) / 100;
    const thetaAnnual = optionType === 'CE'
      ? -(spot * pdfD1 * sigma) / (2 * sqrtT) - r * strike * Math.exp(-r * T) * this.normCdf(d2)
      : -(spot * pdfD1 * sigma) / (2 * sqrtT) + r * strike * Math.exp(-r * T) * this.normCdf(-d2);
    const thetaPerDay = thetaAnnual / 365;

    return {
      iv: Number((sigma * 100).toFixed(1)),
      delta: Number(delta.toFixed(3)),
      theta: Number(thetaPerDay.toFixed(2)),
      gamma: Number(gamma.toFixed(5)),
      vega: Number(vega.toFixed(2)),
    };
  }

  public static calculateATR(candles: Candle[], period: number = 14): number {
    if (candles.length < 2) return 0;
    const trs: number[] = [];
    for (let i = 1; i < candles.length; i++) {
      const high = candles[i].high;
      const low = candles[i].low;
      const prevClose = candles[i - 1].close;
      const tr = Math.max(high - low, Math.abs(high - prevClose), Math.abs(low - prevClose));
      trs.push(tr);
    }
    return this.calculateEMA(trs, period);
  }

  public static calculatePivots(high: number, low: number, close: number) {
    const pp = Number(((high + low + close) / 3).toFixed(2));
    const r1 = Number((2 * pp - low).toFixed(2));
    const s1 = Number((2 * pp - high).toFixed(2));
    const r2 = Number((pp + (high - low)).toFixed(2));
    const s2 = Number((pp - (high - low)).toFixed(2));
    return { pp, r1, s1, r2, s2 };
  }

  public static computeIndicatorSnapshot(
    candles: Candle[],
    timeframe: '1m' | '3m' | '5m' | '15m' = '5m',
    prevClose: number = 0,
    symbol: string = 'NIFTY 50'
  ): TechnicalIndicatorData {
    const closes = candles.map(c => c.close);
    const sessionCandles = this.getSessionCandles(candles);
    const last = candles[candles.length - 1] || { close: prevClose, high: prevClose, low: prevClose };
    const sessionHigh = sessionCandles.length > 0 ? Math.max(...sessionCandles.map(c => c.high)) : last.high;
    const sessionLow = sessionCandles.length > 0 ? Math.min(...sessionCandles.map(c => c.low)) : last.low;
    const openingSlice = sessionCandles.slice(0, 3);
    const openingHigh = openingSlice.length > 0 ? Math.max(...openingSlice.map(c => c.high)) : last.high;
    const openingLow = openingSlice.length > 0 ? Math.min(...openingSlice.map(c => c.low)) : last.low;

    const ema9 = this.calculateEMA(closes, 9);
    const ema20 = this.calculateEMA(closes, 20);
    const ema50 = this.calculateEMA(closes, 50);
    const vwap = this.calculateVWAP(candles);
    const rsi14 = this.calculateRSI(closes, 14);
    const macd = this.calculateMACD(closes);
    const atr14 = this.calculateATR(candles, 14);
    const pivots = this.calculatePivots(sessionHigh, sessionLow, last.close);

    return {
      timeframe,
      candles,
      ema9,
      ema20,
      ema50,
      vwap,
      rsi14,
      macd: {
        macdLine: macd.macdLine,
        signalLine: macd.signalLine,
        histogram: macd.histogram,
      },
      atr14,
      dayHigh: sessionHigh,
      dayLow: sessionLow,
      prevClose,
      openingRange: {
        high: openingHigh,
        low: openingLow,
      },
      support: pivots.s1,
      resistance: pivots.r1,
      sourceInstrument: symbol,
      lastUpdate: new Date().toISOString(),
    };
  }
}
