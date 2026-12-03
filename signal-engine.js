const round = (n) => Number(Number(n).toFixed(2));

function ema(values, period) {
  const k = 2 / (period + 1);
  let result = values[0];
  const out = [result];
  for (let i = 1; i < values.length; i++) {
    result = values[i] * k + result * (1 - k);
    out.push(result);
  }
  return out;
}
function rsi(values, period = 14) {
  if (values.length <= period) return 50;
  let gains = 0, losses = 0;
  for (let i = values.length - period; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    if (d > 0) gains += d; else losses -= d;
  }
  if (losses === 0) return 100;
  const rs = (gains / period) / (losses / period);
  return 100 - 100 / (1 + rs);
}
function atr(candles, period = 14) {
  const trs = [];
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i], prev = candles[i - 1];
    trs.push(Math.max(c.high - c.low, Math.abs(c.high - prev.close), Math.abs(c.low - prev.close)));
  }
  const slice = trs.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / Math.max(1, slice.length);
}

export function analyzeCandles(candles, symbol = "XAUUSD", timeframe = "M5") {
  const closes = candles.map(c => Number(c.close));
  const last = candles[candles.length - 1];
  const e9 = ema(closes, 9).at(-1), e21 = ema(closes, 21).at(-1), e50 = ema(closes, 50).at(-1);
  const momentum = rsi(closes, 14), volatility = atr(candles, 14);
  const trendUp = e9 > e21 && e21 > e50;
  const trendDown = e9 < e21 && e21 < e50;
  const buyScore = (trendUp ? 45 : 0) + (last.close > e9 ? 15 : 0) + (momentum >= 52 && momentum <= 68 ? 25 : 0) + (last.close > candles.at(-2).close ? 15 : 0);
  const sellScore = (trendDown ? 45 : 0) + (last.close < e9 ? 15 : 0) + (momentum <= 48 && momentum >= 32 ? 25 : 0) + (last.close < candles.at(-2).close ? 15 : 0);
  let side = "WAIT", score = Math.max(buyScore, sellScore);
  if (buyScore >= 70 && buyScore > sellScore) side = "BUY";
  if (sellScore >= 70 && sellScore > buyScore) side = "SELL";
  const slDistance = Math.max(volatility * 1.25, last.close * 0.0008);
  const entry = last.close;
  const stopLoss = side === "BUY" ? entry - slDistance : entry + slDistance;
  const direction = side === "BUY" ? 1 : -1;
  const tp1 = entry + direction * slDistance * 1.0;
  const tp2 = entry + direction * slDistance * 1.8;
  const tp3 = entry + direction * slDistance * 2.5;
  const reasons = [];
  reasons.push(trendUp ? "EMA 9 > 21 > 50 (tren naik)" : trendDown ? "EMA 9 < 21 < 50 (tren turun)" : "EMA belum searah; tren belum kuat");
  reasons.push(`RSI(14): ${round(momentum)}`);
  reasons.push(`ATR(14): ${round(volatility)}`);
  reasons.push(last.close > e9 ? "Harga di atas EMA 9" : "Harga di bawah EMA 9");
  return {
    status: side === "WAIT" ? "NO_TRADE" : "SIGNAL",
    symbol, timeframe, side, score: Math.round(score), entry: round(entry),
    stopLoss: side === "WAIT" ? null : round(stopLoss),
    takeProfits: side === "WAIT" ? [] : [round(tp1), round(tp2), round(tp3)],
    riskReward: side === "WAIT" ? null : "1:1 / 1:1.8 / 1:2.5",
    indicators: { ema9: round(e9), ema21: round(e21), ema50: round(e50), rsi14: round(momentum), atr14: round(volatility) },
    reasons, candleTime: last.time,
    generatedAt: new Date().toISOString(),
    disclaimer: "Sinyal berbasis aturan teknikal, bukan prediksi pasti. Konfirmasi spread, news, dan kondisi broker sebelum entry."
  };
}
