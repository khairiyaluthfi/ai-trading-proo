import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { analyzeCandles } from "./src/signal-engine.js";

dotenv.config();
const app = express();
const PORT = Number(process.env.PORT || 3000);
const TOKEN = process.env.API_TOKEN || "change-this-to-a-long-random-secret";
const MAX_CANDLES = Number(process.env.MAX_CANDLES || 500);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const store = new Map();

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

function authorized(req, res, next) {
  const supplied = req.get("x-api-token") || req.body?.token;
  if (!TOKEN || TOKEN === "change-this-to-a-long-random-secret") {
    return res.status(503).json({ error: "Server belum diamankan. Atur API_TOKEN di file .env." });
  }
  if (supplied !== TOKEN) return res.status(401).json({ error: "API token tidak valid." });
  next();
}

function keyOf(symbol, timeframe) {
  return `${String(symbol || "XAUUSD").toUpperCase()}:${String(timeframe || "M5").toUpperCase()}`;
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "AI Trading Pro", time: new Date().toISOString(), feeds: store.size });
});

app.get("/api/signal", (req, res) => {
  const key = keyOf(req.query.symbol, req.query.timeframe);
  const candles = store.get(key) || [];
  if (candles.length < 60) {
    return res.json({
      status: "WAITING_FOR_DATA", symbol: key.split(":")[0], timeframe: key.split(":")[1],
      candles: candles.length, required: 60,
      message: "Menunggu minimal 60 candle valid dari TradingView atau MT5. Belum ada sinyal live."
    });
  }
  res.json(analyzeCandles(candles, key.split(":")[0], key.split(":")[1]));
});

app.get("/api/candles", (req, res) => {
  const key = keyOf(req.query.symbol, req.query.timeframe);
  res.json({ key, candles: store.get(key) || [] });
});

// Accepts one closed OHLC candle from TradingView webhook or MT5 bridge.
app.post("/api/candles", authorized, (req, res) => {
  const { symbol = "XAUUSD", timeframe = "M5", time, open, high, low, close, volume = 0 } = req.body || {};
  const values = [open, high, low, close].map(Number);
  if (!values.every(Number.isFinite) || values.some(v => v <= 0)) {
    return res.status(400).json({ error: "OHLC harus berupa angka positif." });
  }
  const [o, h, l, c] = values;
  if (h < Math.max(o, c, l) || l > Math.min(o, c, h)) {
    return res.status(400).json({ error: "Struktur OHLC tidak valid." });
  }
  const candle = { time: time || new Date().toISOString(), open: o, high: h, low: l, close: c, volume: Number(volume) || 0 };
  const key = keyOf(symbol, timeframe);
  const arr = store.get(key) || [];
  const stamp = String(candle.time);
  const last = arr[arr.length - 1];
  if (last && String(last.time) === stamp) arr[arr.length - 1] = candle;
  else arr.push(candle);
  if (arr.length > MAX_CANDLES) arr.splice(0, arr.length - MAX_CANDLES);
  store.set(key, arr);
  const analysis = arr.length >= 60 ? analyzeCandles(arr, key.split(":")[0], key.split(":")[1]) : null;
  res.json({ accepted: true, key, candles: arr.length, analysis });
});

app.get("/api/history", (req, res) => {
  const key = keyOf(req.query.symbol, req.query.timeframe);
  const candles = store.get(key) || [];
  res.json({ key, candles: candles.slice(-100) });
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, () => console.log(`AI Trading Pro berjalan di http://localhost:${PORT}`));
