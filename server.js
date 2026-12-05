
'use strict';

// SMART TRADE INDIA V18 LITE
// PART 1 - CONFIG + INDICATORS

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const CONFIG = {
  VERSION: 'SMART_TRADE_INDIA_V18_LITE',
  PORT: Number(process.env.PORT || 10000),
  TOKEN: process.env.UPSTOX_ACCESS_TOKEN || '',
  API_KEY: process.env.SCANNER_API_KEY || '',
  TIMEFRAME: 5,
  EMA_FAST: 9,
  EMA_SLOW: 15,
  ADX_PERIOD: 14,
  MIN_ADX: 20,
  VOLUME_MULTIPLIER: 1.5,
  SL_PERCENT: 20,
  TARGET1_PERCENT: 30,
  TARGET2_PERCENT: 50,
  MANUAL_TRADE_ONLY: true,
  AUTO_ORDER: false
};

const INSTRUMENTS = (
  process.env.UPSTOX_INSTRUMENT_KEYS || ''
).split(',').map(x => x.trim()).filter(Boolean);

const NAMES = (
  process.env.INSTRUMENT_NAMES || ''
).split(',').map(x => x.trim());

const candleStore = new Map();
const previousQuote = new Map();

const state = {
  version: CONFIG.VERSION,
  connection: 'STARTING',
  market: 'UNKNOWN',
  updatedAt: null,
  rows: [],
  errors: [],
  features: {
    websocket: 'PENDING',
    premarket: 'PENDING',
    news: 'PENDING',
    fundamentals: 'PENDING',
    quarterlyResults: 'PENDING',
    bulkBlockDeals: 'PENDING',
    nearestExpiry: 'PENDING'
  }
};

function istParts() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(new Date());

  return Object.fromEntries(
    parts.map(p => [p.type, p.value])
  );
}

function marketSession() {
  const p = istParts();
  const hm = `${p.hour}:${p.minute}`;

  return !['Sat', 'Sun'].includes(p.weekday)
    && hm >= '09:15'
    && hm <= '15:30';
}

function signalTime() {
  const p = istParts();
  const hm = `${p.hour}:${p.minute}`;

  return marketSession() && hm >= '09:20';
}

function ema(values, period) {
  if (values.length < period) return null;

  let result = values.slice(0, period)
    .reduce((a, b) => a + b, 0) / period;

  const k = 2 / (period + 1);

  for (const price of values.slice(period)) {
    result = price * k + result * (1 - k);
  }

  return result;
}

function adx(candles, period = 14) {
  if (candles.length < period * 2 + 1) return null;

  const tr = [], plus = [], minus = [];

  for (let i = 1; i < candles.length; i++) {
    const c = candles[i];
    const p = candles[i - 1];

    const up = c.h - p.h;
    const down = p.l - c.l;

    tr.push(Math.max(
      c.h - c.l,
      Math.abs(c.h - p.c),
      Math.abs(c.l - p.c)
    ));

    plus.push(up > down && up > 0 ? up : 0);
    minus.push(down > up && down > 0 ? down : 0);
  }

  const dx = [];

  for (let i = period - 1; i < tr.length; i++) {
    const sum = arr => arr.slice(
      i - period + 1, i + 1
    ).reduce((a, b) => a + b, 0);

    const totalTR = sum(tr);
    const pdi = totalTR ? 100 * sum(plus) / totalTR : 0;
    const mdi = totalTR ? 100 * sum(minus) / totalTR : 0;

    dx.push(pdi + mdi
      ? 100 * Math.abs(pdi - mdi) / (pdi + mdi)
      : 0);
  }

  if (dx.length < period) return null;

  return dx.slice(-period)
    .reduce((a, b) => a + b, 0) / period;
}

function fakeBreakout(candles) {
  if (candles.length < 3) {
    return { up: false, down: false };
  }

  const last = candles.at(-1);
  const previous = candles.at(-2);

  return {
    up: last.h > previous.h &&
        last.c < previous.h,
    down: last.l < previous.l &&
        last.c > previous.l
  };
}

function analyse(candles, quote, previous) {
  const completed = candles.slice(0, -1);
  const closes = completed.map(c => c.c);

  const ema9 = ema(closes, 9);
  const ema15 = ema(closes, 15);
  const strength = adx(completed);

  const oiChange = previous &&
    quote.oi > 0 && previous.oi > 0
    ? (quote.oi - previous.oi) /
      previous.oi * 100
    : null;

  const volumes = completed.map(c => c.v);

  const averageVolume = volumes.length >= 20
    ? volumes.slice(-20).reduce(
        (a, b) => a + b, 0
      ) / 20
    : null;

  const latestVolume = completed.at(-1)?.v ?? null;

  const volumeRatio = averageVolume > 0 &&
    latestVolume !== null
    ? latestVolume / averageVolume
    : null;

  const fake = fakeBreakout(completed);

  const ready = completed.length >= 29 &&
    ema9 !== null &&
    ema15 !== null &&
    strength !== null &&
    volumeRatio !== null &&
    oiChange !== null;

  const bullish = ready &&
    quote.ltp > ema9 &&
    ema9 > ema15 &&
    oiChange > 0 &&
    volumeRatio >= 1.5 &&
    strength >= 20 &&
    !fake.up;

  const bearish = ready &&
    quote.ltp < ema9 &&
    ema9 < ema15 &&
    oiChange > 0 &&
    volumeRatio >= 1.5 &&
    strength >= 20 &&
    !fake.down;

  const signal = !signalTime() || !ready
    ? 'WAIT'
    : bullish ? 'UP WATCH'
    : bearish ? 'DOWN WATCH'
    : 'WAIT';

  return {
    signal,
    ema9,
    ema15,
    adx: strength,
    oiChange,
    volumeRatio,
    fakeBreakout: fake.up,
    fakeBreakdown: fake.down,
    dataQuality: ready ? 'READY' : 'WARMING_UP'
  };
}

// END PART 1
    
 // SMART TRADE INDIA V18 LITE
 // PART 2 - UPSTOX LIVE + SERVER

function fiveMinuteBucket() {
  return Math.floor(Date.now() / 300000) * 300000;
}

function updateCandles(key, q, previous) {
  const bucket = fiveMinuteBucket();
  const list = candleStore.get(key) || [];

  const volumeDelta = previous &&
    q.volume >= previous.volume
    ? q.volume - previous.volume
    : 0;

  if (!list.length || list.at(-1).t !== bucket) {
    list.push({
      t: bucket,
      o: q.ltp,
      h: q.ltp,
      l: q.ltp,
      c: q.ltp,
      v: volumeDelta
    });
  } else {
    const c = list.at(-1);
    c.h = Math.max(c.h, q.ltp);
    c.l = Math.min(c.l, q.ltp);
    c.c = q.ltp;
    c.v += volumeDelta;
  }

  if (list.length > 200) list.shift();

  candleStore.set(key, list);
  return list;
}

function parseQuote(q) {
  return {
    ltp: Number(q.last_price ?? q.ltp ?? 0),
    oi: Number(q.oi ?? 0),
    volume: Number(q.volume ?? 0),
    prevClose: Number(q.ohlc?.close ?? 0),
    open: Number(q.ohlc?.open ?? 0),
    high: Number(q.ohlc?.high ?? 0),
    low: Number(q.ohlc?.low ?? 0)
  };
}

let scanRunning = false;

async function scanMarket() {
  if (scanRunning) return;
  scanRunning = true;

  try {
    if (!CONFIG.TOKEN || !INSTRUMENTS.length) {
      state.connection = 'NOT_CONFIGURED';
      state.errors = [
        'Configure Upstox token and instrument keys'
      ];
      return;
    }

    const url =
      'https://api.upstox.com/v2/market-quote/quotes?' +
      new URLSearchParams({
        instrument_key: INSTRUMENTS.join(',')
      });

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${CONFIG.TOKEN}`,
        Accept: 'application/json'
      },
      signal: AbortSignal.timeout(12000)
    });

    if (!response.ok) {
      throw new Error(`Upstox HTTP ${response.status}`);
    }

    const result = await response.json();
    const data = result.data || {};

    const rows = [];
    const errors = [];

    for (let i = 0; i < INSTRUMENTS.length; i++) {
      const key = INSTRUMENTS[i];

      const item = Object.entries(data).find(
        ([name, value]) =>
          name === key ||
          value.instrument_token === key
      );

      if (!item) {
        errors.push(`Quote missing: ${key}`);
        continue;
      }

      const q = parseQuote(item[1]);

      if (!Number.isFinite(q.ltp) || q.ltp <= 0) {
        errors.push(`Invalid LTP: ${key}`);
        continue;
      }

      const previous = previousQuote.get(key);
      const candles = updateCandles(key, q, previous);
      const analysis = analyse(candles, q, previous);

      const change = q.prevClose > 0
        ? (q.ltp - q.prevClose) / q.prevClose * 100
        : null;

      const gap = q.prevClose > 0 && q.open > 0
        ? (q.open - q.prevClose) /
          q.prevClose * 100
        : null;

      const gapDirection = gap === null
        ? 'UNKNOWN'
        : gap > 0.1 ? 'GAP UP'
        : gap < -0.1 ? 'GAP DOWN'
        : 'FLAT';

      // Illustrative underlying-price levels only.
      // Not executable option premium SL/TP.
      const entry = analysis.signal === 'WAIT'
        ? null : q.ltp;

      const direction = analysis.signal === 'UP WATCH'
        ? 1
        : analysis.signal === 'DOWN WATCH'
        ? -1 : 0;

      const risk = entry === null ? null : entry * 0.02;

      rows.push({
        name: NAMES[i] || key,
        key,
        ltp: q.ltp,
        change,
        oi: q.oi,
        volume: q.volume,
        ...analysis,
        gapDirection,
        gapPct: gap,
        entry,
        indicativeSL: risk === null
          ? null : entry - direction * risk,
        indicativeT1: risk === null
          ? null : entry + direction * risk * 1.5,
        indicativeT2: risk === null
          ? null : entry + direction * risk * 2.5,
        marketType: 'INSTRUMENT',
        source: 'UPSTOX_REST',
        signalType: 'WATCH_ONLY'
      });

      previousQuote.set(key, {
        oi: q.oi,
        volume: q.volume
      });
    }

    state.rows = rows;
    state.errors = errors;
    state.updatedAt = new Date().toISOString();
    state.connection = 'CONNECTED_REST_POLLING';
    state.market = marketSession()
      ? 'SESSION_TIME_HOLIDAY_UNVERIFIED'
      : 'MARKET_CLOSED_OR_OUTSIDE_SESSION';

    console.log(
      '[V18 SCAN]',
      'Rows:', rows.length,
      'Time:', state.updatedAt
    );

  } catch (error) {
    state.connection = 'ERROR';
    state.errors = [error.message];
    console.error('[V18 ERROR]', error.message);
  } finally {
    scanRunning = false;
  }
}

function sendJSON(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function authorized(req) {
  return !CONFIG.API_KEY ||
    req.headers['x-api-key'] === CONFIG.API_KEY;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/health') {
    return sendJSON(res, 200, {
      ok: true,
      version: CONFIG.VERSION,
      connection: state.connection
    });
  }

  if (url.pathname === '/api/status') {
    if (!authorized(req)) {
      return sendJSON(res, 401, {
        error: 'Unauthorized'
      });
    }

    return sendJSON(res, 200, state);
  }

  if (url.pathname === '/' ||
      url.pathname === '/index.html') {
    const file = path.join(__dirname, 'index.html');

    if (!fs.existsSync(file)) {
      return sendJSON(res, 404, {
        error: 'index.html missing'
      });
    }

    res.writeHead(200, {
      'Content-Type': 'text/html'
    });

    return fs.createReadStream(file).pipe(res);
  }

  return sendJSON(res, 404, {
    error: 'Not found'
  });
});

server.listen(CONFIG.PORT, '0.0.0.0', () => {
  console.log('================================');
  console.log('SMART TRADE INDIA V18 LITE');
  console.log('SERVER STARTED:', CONFIG.PORT);
  console.log('MANUAL TRADING ONLY');
  console.log('================================');

  scanMarket();
});

setInterval(scanMarket, 15000);

// END PART 2
          
