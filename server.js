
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
          

'use strict';

// V18 LITE - PART 3A
// AUTOMATIC FUTURES INSTRUMENT FINDER

const zlibV18 = require('node:zlib');
const { promisify: v18Promisify } = require('node:util');

const v18Gunzip = v18Promisify(zlibV18.gunzip);

const V18_FUTURE_INDEXES = {
  NIFTY: {
    segment: 'NSE_FO',
    underlying: 'NIFTY',
    exchange: 'NSE'
  },
  BANKNIFTY: {
    segment: 'NSE_FO',
    underlying: 'BANKNIFTY',
    exchange: 'NSE'
  },
  FINNIFTY: {
    segment: 'NSE_FO',
    underlying: 'FINNIFTY',
    exchange: 'NSE'
  },
  SENSEX: {
    segment: 'BSE_FO',
    underlying: 'SENSEX',
    exchange: 'BSE'
  }
};

const v18Futures = new Map();

let v18FuturesUpdatedAt = null;
let v18FuturesError = null;

function v18ExpiryTime(value) {
  if (typeof value === 'number') {
    return value < 1e12 ? value * 1000 : value;
  }

  if (typeof value === 'string' &&
      /^\d+$/.test(value)) {
    const n = Number(value);
    return n < 1e12 ? n * 1000 : n;
  }

  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : NaN;
}

function v18InstrumentMatches(item, symbol, config) {
  if (item.segment !== config.segment) return false;

  const type = String(
    item.instrument_type || ''
  ).toUpperCase();


if (!['FUT', 'FUTIDX'].includes(type)) return false;
  

  const underlying = String(
    item.underlying_symbol ||
    item.underlying ||
    ''
  ).toUpperCase().replace(/[^A-Z0-9]/g, '');

  const expected = symbol.replace(/[^A-Z0-9]/g, '');

  return underlying === expected;
}

async function v18DownloadMaster(exchange) {
  const url =
    'https://assets.upstox.com/market-quote/' +
    'instruments/exchange/' + exchange + '.json.gz';

  const response = await fetch(url, {
    signal: AbortSignal.timeout(30000)
  });

  if (!response.ok) {
    throw new Error(
      'Instrument master HTTP ' + response.status
    );
  }

  const compressed = Buffer.from(
    await response.arrayBuffer()
  );

  const uncompressed = await v18Gunzip(compressed);
  const instruments = JSON.parse(
    uncompressed.toString('utf8')
  );

  if (!Array.isArray(instruments)) {
    throw new Error('Invalid instrument master');
  }

  return instruments;
}

async function v18RefreshFutures() {
  try {
    const [nse, bse] = await Promise.all([
      v18DownloadMaster('NSE'),
      v18DownloadMaster('BSE')
    ]);

    const now = Date.now();
    const next = new Map();

    for (const [symbol, config] of
      Object.entries(V18_FUTURE_INDEXES)) {

      const master = config.exchange === 'NSE'
        ? nse : bse;

      const matches = master.filter(item => {
        const expiry = v18ExpiryTime(item.expiry);

        return v18InstrumentMatches(
          item, symbol, config
        ) &&
        Number.isFinite(expiry) &&
        expiry >= now - 86400000 &&
        typeof item.instrument_key === 'string';
      });

      matches.sort((a, b) =>
        v18ExpiryTime(a.expiry) -
        v18ExpiryTime(b.expiry)
      );

      if (matches.length) {
        const selected = matches[0];

        next.set(symbol, {
          symbol,
          instrumentKey: selected.instrument_key,
          tradingSymbol: selected.trading_symbol,
          expiry: selected.expiry,
          lotSize: selected.lot_size,
          segment: selected.segment
        });
      }
    }

    v18Futures.clear();

    for (const [symbol, item] of next) {
      v18Futures.set(symbol, item);
    }

    v18FuturesUpdatedAt = new Date().toISOString();
    v18FuturesError = null;

    console.log(
      '[V18 FUTURES MASTER]',
      [...v18Futures.keys()].join(',')
    );

  } catch (error) {
    v18FuturesError = error.message;
    console.error(
      '[V18 FUTURES MASTER ERROR]',
      error.message
    );
  }
}

// END PART 3A
    
// V18 LITE - PART 3B
// FUTURES OI + PRICE + VOLUME ENGINE

const v18FuturesLive = new Map();
const v18PreviousFutures = new Map();

let v18FuturesScanBusy = false;

function v18Number(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function v18Buildup(priceChange, oiChange) {
  if (priceChange === null || oiChange === null) {
    return 'DATA_PENDING';
  }

  if (priceChange > 0 && oiChange > 0) {
    return 'LONG_BUILDUP';
  }

  if (priceChange < 0 && oiChange > 0) {
    return 'SHORT_BUILDUP';
  }

  if (priceChange > 0 && oiChange < 0) {
    return 'SHORT_COVERING';
  }

  if (priceChange < 0 && oiChange < 0) {
    return 'LONG_UNWINDING';
  }

  return 'NEUTRAL';
}

async function v18ScanFuturesOI() {
  if (v18FuturesScanBusy) return;
  if (!CONFIG.TOKEN || !v18Futures.size) return;

  v18FuturesScanBusy = true;

  try {
    const contracts = [...v18Futures.values()];
    const keys = contracts.map(x => x.instrumentKey);

    const url =
      'https://api.upstox.com/v2/market-quote/quotes?' +
      new URLSearchParams({
        instrument_key: keys.join(',')
      });

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${CONFIG.TOKEN}`,
        Accept: 'application/json'
      },
      signal: AbortSignal.timeout(12000)
    });

    if (!response.ok) {
      throw new Error(
        'Futures Quote HTTP ' + response.status
      );
    }

    const result = await response.json();
    const quotes = result.data || {};

    for (const contract of contracts) {
      const quoteEntry = Object.entries(quotes)
        .find(([key, value]) =>
          key === contract.instrumentKey ||
          value.instrument_token === contract.instrumentKey
        );

      if (!quoteEntry) continue;

      const q = quoteEntry[1];
      const ltp = v18Number(q.last_price);
      const oi = v18Number(q.oi);
      const volume = v18Number(q.volume);

      if (ltp === null || ltp <= 0) continue;

      const prevClose = v18Number(q.ohlc?.close);

      const priceChange = prevClose > 0
        ? (ltp - prevClose) / prevClose * 100
        : null;

      const previous = v18PreviousFutures.get(
        contract.instrumentKey
      );

      // Previous poll comparison only.
      // NOT previous-day OI change.
      const oiChange = previous &&
        previous.oi > 0 &&
        oi !== null
        ? (oi - previous.oi) /
          previous.oi * 100
        : null;

      const buildup = v18Buildup(
        priceChange,
        oiChange
      );

      const row = {
        symbol: contract.symbol,
        tradingSymbol: contract.tradingSymbol,
        instrumentKey: contract.instrumentKey,
        expiry: contract.expiry,
        ltp,
        oi,
        volume,
        priceChange,
        oiChange,
        oiChangeBasis: 'PREVIOUS_POLL',
        buildup,
        direction: 'WAIT',
        signal: 'WAIT',
        updatedAt: new Date().toISOString(),
        source: 'UPSTOX_REST',
        isRealtimeWebSocket: false
      };
     row.advanced = v18IntegrateAdvanced(row);

row.signal = row.advanced.signal;

console.log(
  '[V18 ADVANCED SIGNAL]',
  row.symbol,
  row.advanced.signal,
  row.advanced.buyScore,
  row.advanced.sellScore
);
      v18FuturesLive.set(contract.symbol, row);

      if (oi !== null) {
        v18PreviousFutures.set(
          contract.instrumentKey,
          { oi, volume, ltp }
        );
      }

      console.log(
        '[V18 FUTURES OI]',
        contract.symbol,
        'LTP:', ltp,
        'OI:', oi,
        'BUILDUP:', buildup
      );
    }

    state.futures = [...v18FuturesLive.values()];
    state.futuresUpdatedAt =
      new Date().toISOString();
    state.futuresError = null;

  } catch (error) {
    state.futuresError = error.message;

    console.error(
      '[V18 FUTURES OI ERROR]',
      error.message
    );
  } finally {
    v18FuturesScanBusy = false;
  }
}

// Start after server initialization.
// Existing server.listen stays unchanged.

async function v18StartFuturesEngine() {
  await v18RefreshFutures();
  await v18ScanFuturesOI();
}

v18StartFuturesEngine();

setInterval(v18ScanFuturesOI, 15000);

setInterval(
  v18RefreshFutures,
  6 * 60 * 60 * 1000
);

// END PART 3B

// ==========================================
// V18 LITE - PART 4A
// INDEX + FUTURES OI SIGNAL INTEGRATION
// ==========================================

const v18CombinedPrevious = new Map();
const v18CombinedVolume = new Map();
const v18CombinedResults = new Map();

function v18IndexSignalEngine() {

  const symbols = [
    'NIFTY',
    'BANKNIFTY',
    'SENSEX',
    'FINNIFTY'
  ];

  for (const symbol of symbols) {

    const spot = state.rows.find(row =>
      String(row.name).toUpperCase()
        .replace(/[^A-Z0-9]/g, '') === symbol
    );

    const future = v18FuturesLive.get(symbol);

    
if (!spot || !future) {
  v18CombinedResults.set(symbol, {
    symbol,
    spotPrice: spot?.ltp ?? null,
    futuresPrice: future?.ltp ?? null,
    oi: future?.oi ?? null,
    volume: future?.volume ?? null,
    oiChange: null,
    volumeRatio: null,
    ema9: spot?.ema9 ?? null,
    ema15: spot?.ema15 ?? null,
    adx: spot?.adx ?? null,
    buildup: future?.buildup ?? 'DATA_PENDING',
    buy: '0/6',
    sell: '0/6',
    signal: 'WAIT',
    dataQuality: 'DATA_PENDING',
    reason: 'SPOT_OR_FUTURES_MISSING',
    updatedAt: future?.updatedAt ?? null
  });
  continue;
}
    

    const fresh =
      Date.now() - Date.parse(future.updatedAt)
        <= 30000 &&
      Date.now() - Date.parse(state.updatedAt)
        <= 30000 &&
      state.connection === 'CONNECTED_REST_POLLING' &&
      !state.futuresError;

    
if (!fresh || !signalTime()) {
  v18CombinedResults.set(symbol, {
    symbol,
    spotPrice: spot.ltp ?? null,
    futuresPrice: future.ltp ?? null,
    oi: future.oi ?? null,
    volume: future.volume ?? null,
    oiChange: future.oiChange ?? null,
    volumeRatio: null,
    ema9: spot.ema9 ?? null,
    ema15: spot.ema15 ?? null,
    adx: spot.adx ?? null,
    buildup: future.buildup ?? 'DATA_PENDING',
    buy: '0/6',
    sell: '0/6',
    signal: 'WAIT',
    dataQuality: 'MARKET_CLOSED_OR_STALE',
    reason: 'STALE_DATA_OR_MARKET_CLOSED',
    updatedAt: future.updatedAt ?? null
  });
  continue;
                              }
    

    const previous = v18CombinedPrevious.get(symbol);

    if (previous?.updatedAt === future.updatedAt) {
      continue;
    }

    v18CombinedPrevious.set(symbol, {
      ...future
    });

    if (!previous ||
        previous.instrumentKey !== future.instrumentKey ||
        !(previous.oi > 0) ||
        !(future.oi > 0) ||
        !(previous.ltp > 0) ||
        !Number.isFinite(future.volume) ||
        !Number.isFinite(previous.volume) ||
        future.volume < previous.volume) {

      v18CombinedVolume.delete(symbol);

      v18CombinedResults.set(symbol, {
        symbol,
        signal: 'WAIT',
        reason: 'FUTURES_WARMING_UP'
      });

      continue;
    }

    const priceChange =
      (future.ltp - previous.ltp) /
      previous.ltp * 100;

    const oiChange =
      (future.oi - previous.oi) /
      previous.oi * 100;

    const volumeDelta =
      future.volume - previous.volume;

    const history =
      v18CombinedVolume.get(symbol) || [];

    const averageVolume = history.length >= 20
      ? history.reduce((a, b) => a + b, 0) /
        history.length
      : null;

    const volumeRatio = averageVolume > 0
      ? volumeDelta / averageVolume
      : null;

    history.push(volumeDelta);

    if (history.length > 20) history.shift();

    v18CombinedVolume.set(symbol, history);

    const ready =
      Number.isFinite(spot.ema9) &&
      Number.isFinite(spot.ema15) &&
      Number.isFinite(spot.adx) &&
      Number.isFinite(volumeRatio);

    const buyChecks = [
      ready && spot.ltp > spot.ema9,
      ready && spot.ema9 > spot.ema15,
      priceChange > 0,
      oiChange > 0,
      ready && volumeRatio >= 1.5,
      ready && spot.adx >= 20
    ];

    const sellChecks = [
      ready && spot.ltp < spot.ema9,
      ready && spot.ema9 < spot.ema15,
      priceChange < 0,
      oiChange > 0,
      ready && volumeRatio >= 1.5,
      ready && spot.adx >= 20
    ];

    const buyScore =
      buyChecks.filter(Boolean).length;

    const sellScore =
      sellChecks.filter(Boolean).length;

    let signal = 'WAIT';

    if (ready && buyScore === 6 &&
        !spot.fakeBreakout) {
      signal = 'UP WATCH';
    }

    if (ready && sellScore === 6 &&
        !spot.fakeBreakdown) {
      signal = 'DOWN WATCH';
    }

    const result = {
      symbol,
      spotPrice: spot.ltp,
      futuresPrice: future.ltp,
      futuresKey: future.instrumentKey,
      ema9: spot.ema9,
      ema15: spot.ema15,
      adx: spot.adx,
      oi: future.oi,
      oiChange,
      priceChange,
      volume: future.volume,
      volumeRatio,
      buildup: v18Buildup(
        priceChange, oiChange
      ),
      buy: `${buyScore}/6`,
      sell: `${sellScore}/6`,
      signal,
      dataQuality: ready
        ? 'READY' : 'WARMING_UP',
      updatedAt: future.updatedAt,
      source: 'UPSTOX_REST',
      signalType: 'WATCH_ONLY'
    };

    v18CombinedResults.set(symbol, result);

    console.log(
      '[V18 INDEX COMBINED]',
      JSON.stringify(result)
    );
  }

  state.indexSignals =
    [...v18CombinedResults.values()];
}

setInterval(v18IndexSignalEngine, 1000);

console.log(
  '[V18 INDEX + FUTURES ENGINE STARTED]'
);

// END PART 4A
        
// ======================================
// V18 LITE - PART 4A
// ATR + CANDLESTICK REVERSAL ENGINE
// ======================================

function v18ATR(candles, period = 14) {

  if (candles.length < period + 1)
    return null;

  const tr = [];

  for (let i = 1; i < candles.length; i++) {

    const c = candles[i];
    const p = candles[i - 1];

    tr.push(Math.max(
      c.h - c.l,
      Math.abs(c.h - p.c),
      Math.abs(c.l - p.c)
    ));
  }

  let atr = tr.slice(0, period)
    .reduce((a, b) => a + b, 0) / period;

  for (let i = period; i < tr.length; i++) {

    atr = (
      atr * (period - 1) + tr[i]
    ) / period;

  }

  return Number.isFinite(atr) && atr > 0
    ? atr : null;
}

function v18CandlePatterns(candles) {

  if (candles.length < 2) return null;

  const c = candles.at(-1);
  const p = candles.at(-2);

  const range = c.h - c.l;

  if (range <= 0) return null;

  const body = Math.abs(c.c - c.o);

  const upper = c.h -
    Math.max(c.o, c.c);

  const lower =
    Math.min(c.o, c.c) - c.l;

  const bullishEngulfing =
    p.c < p.o &&
    c.c > c.o &&
    c.o <= p.c &&
    c.c >= p.o;

  const bearishEngulfing =
    p.c > p.o &&
    c.c < c.o &&
    c.o >= p.c &&
    c.c <= p.o;

  const hammer =
    body > 0 &&
    lower >= body * 2 &&
    upper <= body &&
    lower >= range * 0.60;

  const bullishPinBar =
    lower >= range * 0.60 &&
    c.c >= c.l + range * 0.65;

  const bearishPinBar =
    upper >= range * 0.60 &&
    c.c <= c.l + range * 0.35;

  return {

    hammer,
    bullishPinBar,
    bearishPinBar,
    bullishEngulfing,
    bearishEngulfing,

    bullish:
      hammer ||
      bullishPinBar ||
      bullishEngulfing,

    bearish:
      bearishPinBar ||
      bearishEngulfing

  };
}

console.log('[V18 ATR ENGINE READY]');
console.log('[V18 CANDLE PATTERNS READY]');

// END PART 4A
// ======================================
// V18 LITE - PART 4B
// AUTOMATIC PIVOT HIGH & LOW
// ======================================

function v18FindPivots(candles, left = 3, right = 3) {

  const highs = [];
  const lows = [];

  if (candles.length < left + right + 1) {

    return { highs, lows };

  }

  for (
    let i = left;
    i < candles.length - right;
    i++
  ) {

    const c = candles[i];

    let pivotHigh = true;
    let pivotLow = true;

    for (
      let j = i - left;
      j <= i + right;
      j++
    ) {

      if (j === i) continue;

      if (candles[j].h >= c.h)
        pivotHigh = false;

      if (candles[j].l <= c.l)
        pivotLow = false;

    }

    if (pivotHigh) {

      highs.push({
        index: i,
        price: c.h,
        time: c.t
      });

    }

    if (pivotLow) {

      lows.push({
        index: i,
        price: c.l,
        time: c.t
      });

    }

  }

  return {

    highs,
    lows,

    lastHigh: highs.at(-1) || null,

    lastLow: lows.at(-1) || null

  };
}

console.log('[V18 PIVOT ENGINE READY]');

// END PART 4B
// ======================================
// V18 LITE - PART 4C
// ANCHORED VWAP ENGINE
// ======================================

function v18AnchoredVWAP(candles, anchor) {

  if (!anchor || !candles.length)
    return null;

  const start = anchor.index;

  if (!Number.isInteger(start) ||
      start < 0 ||
      start >= candles.length)
    return null;

  let totalPV = 0;
  let totalVolume = 0;

  for (let i = start; i < candles.length; i++) {

    const c = candles[i];

    if (![c.h, c.l, c.c, c.v]
      .every(Number.isFinite))
      return null;

    if (c.v < 0) return null;

    const typicalPrice =
      (c.h + c.l + c.c) / 3;

    totalPV += typicalPrice * c.v;

    totalVolume += c.v;

  }

  if (totalVolume <= 0)
    return null;

  return totalPV / totalVolume;
}

function v18VWAPConfirmation(candles) {

  const pivots = v18FindPivots(candles);

  const bullishVWAP = v18AnchoredVWAP(
    candles,
    pivots.lastLow
  );

  const bearishVWAP = v18AnchoredVWAP(
    candles,
    pivots.lastHigh
  );

  const close = candles.at(-1)?.c;

  return {

    bullishVWAP,
    bearishVWAP,

    bullish:
      Number.isFinite(close) &&
      bullishVWAP !== null &&
      close > bullishVWAP,

    bearish:
      Number.isFinite(close) &&
      bearishVWAP !== null &&
      close < bearishVWAP

  };
}

console.log('[V18 ANCHORED VWAP READY]');

// END PART 4C
// ======================================
// V18 LITE - PART 4D
// AUTOMATIC FIBONACCI ENGINE
// ======================================

function v18Fibonacci(candles) {

  const pivots = v18FindPivots(candles);

  const high = pivots.lastHigh;
  const low = pivots.lastLow;

  if (!high || !low) return null;

  const range = high.price - low.price;

  if (range <= 0 ||
      high.index === low.index)
    return null;

  const bullish = low.index < high.index;

  const levels = {};

  for (const ratio of [
    0.382, 0.500, 0.618, 0.786
  ]) {

    levels[ratio.toFixed(3)] = bullish
      ? high.price - range * ratio
      : low.price + range * ratio;

  }

  const zoneLow = Math.min(
    levels['0.382'],
    levels['0.618']
  );

  const zoneHigh = Math.max(
    levels['0.382'],
    levels['0.618']
  );

  const c = candles.at(-1);

  const zoneTouched =
    c.l <= zoneHigh &&
    c.h >= zoneLow;

  const validSwing =
    c.c > low.price &&
    c.c < high.price;

  return {

    direction: bullish ? 'UP' : 'DOWN',

    swingHigh: high.price,
    swingLow: low.price,

    levels,
    zoneLow,
    zoneHigh,
    zoneTouched,

    bullish:
      bullish &&
      validSwing &&
      zoneTouched &&
      c.c >= zoneLow,

    bearish:
      !bullish &&
      validSwing &&
      zoneTouched &&
      c.c <= zoneHigh

  };
}

console.log('[V18 AUTO FIBONACCI READY]');

// END PART 4D
// ======================================
// V18 LITE - PART 4E
// ATR STOP LOSS + TARGET ENGINE
// ======================================

function v18ATRRisk(candles, direction) {

  const atr = v18ATR(candles, 14);

  const entry = candles.at(-1)?.c;

  if (!Number.isFinite(atr) ||
      atr <= 0 ||
      !Number.isFinite(entry) ||
      entry <= 0)
    return null;

  if (!['UP', 'DOWN'].includes(direction))
    return null;

  const multiplier = 1.5;

  const risk = atr * multiplier;

  const bullish = direction === 'UP';

  const side = bullish ? 1 : -1;

  const stopLoss = entry - side * risk;

  const target1 = entry + side * risk;

  const target2 = entry + side * risk * 2;

  const target3 = entry + side * risk * 3;

  if (Math.min(
    stopLoss, target1, target2, target3
  ) <= 0) return null;

  const round = n => Number(n.toFixed(2));

  return {

    direction,

    entry: round(entry),

    atr: round(atr),

    stopLoss: round(stopLoss),

    target1: round(target1),

    target2: round(target2),

    target3: round(target3),

    riskPoints: round(risk),

    riskReward1: '1:1',

    riskReward2: '1:2',

    riskReward3: '1:3',

    priceType: 'UNDERLYING',

    manualTradeOnly: true,

    autoOrder: false

  };
}

console.log('[V18 ATR RISK ENGINE READY]');

// END PART 4E
// ======================================
// V18 LITE - PART 4F
// ADVANCED SIGNAL CONFIRMATION
// ======================================

function v18AdvancedConfirmation(
  candles, analysis
) {

  const completed = candles.filter(c =>
    Number.isFinite(c.t) &&
    c.t + 300000 <= Date.now()
  );

  const waiting = {
    signal: 'WAIT',
    buyScore: '0/4',
    sellScore: '0/4',
    risk: null
  };

  if (completed.length < 29)
    return waiting;

  const last = completed.at(-1);

  if (Date.now() - last.t > 600000)
    return waiting;

  const vwap =
    v18VWAPConfirmation(completed);

  const fib =
    v18Fibonacci(completed);

  const pattern =
    v18CandlePatterns(completed);

  const buyChecks = {

    existingScanner:
      analysis?.signal === 'UP WATCH',

    anchoredVWAP:
      vwap?.bullish === true,

    fibonacci:
      fib?.bullish === true,

    reversalCandle:
      pattern?.bullish === true

  };

  const sellChecks = {

    existingScanner:
      analysis?.signal === 'DOWN WATCH',

    anchoredVWAP:
      vwap?.bearish === true,

    fibonacci:
      fib?.bearish === true,

    reversalCandle:
      pattern?.bearish === true

  };

  const buy = Object.values(buyChecks)
    .filter(Boolean).length;

  const sell = Object.values(sellChecks)
    .filter(Boolean).length;

  let signal = 'WAIT';
  let risk = null;

  if (signalTime() && buy === 4) {

    risk = v18ATRRisk(completed, 'UP');

    if (risk)
      signal = 'STRONG UP WATCH';

  } else if (signalTime() && sell === 4) {

    risk = v18ATRRisk(completed, 'DOWN');

    if (risk)
      signal = 'STRONG DOWN WATCH';

  }

  return {

    signal,

    buyScore: `${buy}/4`,

    sellScore: `${sell}/4`,

    buyChecks,
    sellChecks,

    vwap,
    fibonacci: fib,
    candlePatterns: pattern,

    risk,

    candleTime: last.t,

    manualTradeOnly: true,

    autoOrder: false

  };
}

console.log('[V18 ADVANCED CONFIRMATION READY]');

// END PART 4F
// ======================================
// V18 LITE - PART 4G
// FUTURES SCANNER INTEGRATION
// ======================================

const v18AdvancedPrevious = new Map();

function v18IntegrateAdvanced(row) {

  if (!marketSession()) {

    return {
      signal: 'WAIT',
      reason: 'MARKET_CLOSED'
    };

  }

  const key = row.instrumentKey;

  const q = {
    ltp: row.ltp,
    oi: row.oi,
    volume: row.volume
  };

  if (!key ||
      !Number.isFinite(q.ltp) ||
      !Number.isFinite(q.oi) ||
      !Number.isFinite(q.volume) ||
      q.ltp <= 0 ||
      q.oi <= 0 ||
      q.volume <= 0) {

    return {
      signal: 'WAIT',
      reason: 'INVALID_FUTURES_DATA'
    };

  }

  const previous =
    v18AdvancedPrevious.get(key);

  const candles =
    updateCandles(key, q, previous);

  const analysis =
    analyse(candles, q, previous);

  v18AdvancedPrevious.set(key, q);

  const advanced =
    v18AdvancedConfirmation(
      candles,
      analysis
    );

  return {

    ...advanced,

    ema9: analysis.ema9,
    ema15: analysis.ema15,
    adx: analysis.adx,
    oiChange: analysis.oiChange,
    volumeRatio: analysis.volumeRatio,

    candleCount: candles.length,

    source: 'UPSTOX_FUTURES_REST',

    manualTradeOnly: true,

    autoOrder: false

  };
}

console.log('[V18 ADVANCED INTEGRATION READY]');

// END PART 4G
