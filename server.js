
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
const response = await v18SafeFetch(url, {
  
      headers: {
        Authorization: `Bearer ${CONFIG.TOKEN}`,
        Accept: 'application/json'
      },
      signal: AbortSignal.timeout(30000)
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

    return sendJSON(res, 200, v18BuildStatusResponse());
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

  
const response = await v18SafeFetch(url, {
  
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

    
const response = await v18SafeFetch(url, {
  
      headers: {
        Authorization: `Bearer ${CONFIG.TOKEN}`,
        Accept: 'application/json'
      },
      signal: AbortSignal.timeout(30000)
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
     row.advanced = await v18IntegratedScanner(row);

row.signal = row.advanced.signal;

      console.log(
  '[V18 ADVANCED SIGNAL]',
  row.symbol,
  row.advanced.signal,
  row.advanced.buyScore ?? 'NOT_EVALUATED',
  row.advanced.sellScore ?? 'NOT_EVALUATED',
  row.advanced.reason ?? 'NO_REASON'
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
// ======================================
// V18 LITE - PART 5A
// UPSTOX HISTORICAL CANDLE ENGINE
// ======================================

function v18HistoryDate(daysAgo = 0) {

  const date = new Date(
    Date.now() - daysAgo * 86400000
  );

  return new Intl.DateTimeFormat('en-CA', {

    timeZone: 'Asia/Kolkata',

    year: 'numeric',
    month: '2-digit',
    day: '2-digit'

  }).format(date);
}

async function v18FetchHistoricalCandles(key) {

  if (!CONFIG.TOKEN || !key)
    throw new Error('TOKEN OR KEY MISSING');

  const to = v18HistoryDate(0);
  const from = v18HistoryDate(7);

  const url =
    'https://api.upstox.com/v3/' +
    'historical-candle/' +
    encodeURIComponent(key) +
    '/minutes/5/' + to + '/' + from;

  
const response = await v18SafeFetch(url, {
  

    headers: {

      Authorization:
        `Bearer ${CONFIG.TOKEN}`,

      Accept: 'application/json'

    },

    signal: AbortSignal.timeout(15000)

  });

  if (!response.ok) {

    throw new Error(
      'Historical HTTP ' + response.status
    );

  }

  const result = await response.json();

  const raw = result.data?.candles;

  if (!Array.isArray(raw))
    throw new Error('INVALID CANDLE DATA');

  const unique = new Map();

  for (const c of raw) {

    if (!Array.isArray(c) ||
        c.length < 6)
      continue;

    const row = {

      t: Date.parse(c[0]),

      o: Number(c[1]),

      h: Number(c[2]),

      l: Number(c[3]),

      c: Number(c[4]),

      v: Number(c[5]),

      oi: c[6] == null
        ? null : Number(c[6])

    };

    if (![row.t, row.o, row.h,
          row.l, row.c, row.v]
          .every(Number.isFinite))
      continue;

    if (row.l <= 0 ||
        row.v < 0 ||
        row.h < Math.max(row.o, row.c) ||
        row.l > Math.min(row.o, row.c))
      continue;

    if (row.t + 300000 > Date.now())
      continue;

    unique.set(row.t, row);

  }

  const candles = [...unique.values()]

    .sort((a, b) => a.t - b.t)

    .slice(-200);

  console.log(

    '[V18 HISTORICAL CANDLES]',

    key,

    'COUNT:', candles.length

  );

  return candles;
}

console.log('[V18 HISTORY ENGINE READY]');

// END PART 5A
// ======================================
// V18 LITE - PART 5B
// AUTOMATIC HISTORICAL CANDLE LOADING
// ======================================

const v18HistoryLoaded = new Map();

const v18HistoryLoading = new Set();

async function v18LoadHistory(key) {

  if (!key) return false;

  const today = v18HistoryDate(0);

  if (v18HistoryLoaded.get(key) === today)
    return true;

  if (v18HistoryLoading.has(key))
    return false;

  v18HistoryLoading.add(key);

  try {

    const candles =
      await v18FetchHistoricalCandles(key);

    if (candles.length < 29) {

      console.log(
        '[V18 HISTORY INSUFFICIENT]',
        key,
        candles.length
      );

      return false;

    }

    const existing =
      candleStore.get(key) || [];

    const merged = new Map();

    for (const c of existing)
      merged.set(c.t, c);

    for (const c of candles)
      merged.set(c.t, c);

    const sorted = [...merged.values()]
      .sort((a, b) => a.t - b.t)
      .slice(-200);

    candleStore.set(key, sorted);

    v18HistoryLoaded.set(key, today);

    console.log(
      '[V18 HISTORY LOADED]',
      key,
      'CANDLES:', sorted.length
    );

    return true;

  } catch (error) {

    console.error(
      '[V18 HISTORY LOAD ERROR]',
      key,
      error.message
    );

    return false;

  } finally {

    v18HistoryLoading.delete(key);

  }
}

async function v18LoadAllFuturesHistory() {

  for (const contract of v18Futures.values()) {

    await v18LoadHistory(
      contract.instrumentKey
    );

    await new Promise(resolve =>
      setTimeout(resolve, 500)
    );

  }
}

console.log('[V18 AUTO HISTORY LOADER READY]');

// END PART 5B
// ======================================
// V18 LITE - PART 5C
// PREVIOUS SESSION CANDLE MANAGEMENT
// ======================================

function v18CandleSession(timestamp) {

  if (!Number.isFinite(timestamp))
    return null;

  const parts = new Intl.DateTimeFormat(
    'en-GB', {

      timeZone: 'Asia/Kolkata',

      year: 'numeric',
      month: '2-digit',
      day: '2-digit',

      weekday: 'short',

      hour: '2-digit',
      minute: '2-digit',

      hourCycle: 'h23'

    }
  ).formatToParts(new Date(timestamp));

  const p = Object.fromEntries(
    parts.map(x => [x.type, x.value])
  );

  const minutes =
    Number(p.hour) * 60 +
    Number(p.minute);

  return {

    date: `${p.year}-${p.month}-${p.day}`,

    minutes,

    valid:
      !['Sat', 'Sun'].includes(p.weekday) &&
      minutes >= 555 &&
      minutes < 930

  };
}

function v18ManageSessions(candles) {

  const today = v18HistoryDate(0);

  const current = [];
  const previous = [];

  const unique = new Map();

  for (const c of candles) {

    const session = v18CandleSession(c.t);

    if (!session?.valid)
      continue;

    if (c.t + 300000 > Date.now())
      continue;

    unique.set(c.t, c);

  }

  const sorted = [...unique.values()]
    .sort((a, b) => a.t - b.t);

  for (const c of sorted) {

    const session =
      v18CandleSession(c.t);

    if (session.date === today) {

      current.push(c);

    } else if (session.date < today) {

      previous.push(c);

    }
  }

  return {

    currentSession: current,

    previousSessions: previous,

    allCandles: sorted.slice(-200),

    currentCount: current.length,

    previousCount: previous.length,

    previousClose:
      previous.at(-1)?.c ?? null,

    sessionOpen:
      current[0]?.o ?? null,

    sessionDate: today

  };
}

console.log('[V18 SESSION MANAGER READY]');

// END PART 5C
// ======================================
// V18 LITE - PART 5D
// LIVE + HISTORICAL CANDLE MERGE
// ======================================

function v18MergeCandles(key, liveCandles = []) {

  const historical =
    candleStore.get(key) || [];

  const merged = new Map();

  for (const c of [
    ...liveCandles,
    ...historical
  ]) {

    if (!c || ![
      c.t, c.o, c.h,
      c.l, c.c, c.v
    ].every(Number.isFinite))
      continue;

    if (c.l <= 0 ||
        c.v < 0 ||
        c.h < Math.max(c.o, c.c) ||
        c.l > Math.min(c.o, c.c))
      continue;

    const session =
      v18CandleSession(c.t);

    if (!session?.valid)
      continue;

    if (c.t + 300000 > Date.now())
      continue;

    merged.set(c.t, c);

  }

  return [...merged.values()]

    .sort((a, b) => a.t - b.t)

    .slice(-200);
}

function v18GetCompletedCandles(key) {

  return v18MergeCandles(key);

}

function v18CandleSummary(key) {

  const candles =
    v18GetCompletedCandles(key);

  const sessions =
    v18ManageSessions(candles);

  return {

    totalCandles: candles.length,

    currentCandles:
      sessions.currentCount,

    previousCandles:
      sessions.previousCount,

    previousClose:
      sessions.previousClose,

    sessionOpen:
      sessions.sessionOpen,

    lastCandleTime:
      candles.at(-1)?.t ?? null,

    ready: candles.length >= 29,

    timeframe: '5 MIN',

    source: 'UPSTOX',

    completedCandleOnly: true

  };
}

console.log('[V18 CANDLE MERGE READY]');
console.log('[V18 COMPLETED CANDLE READY]');

// END PART 5D
// ======================================
// V18 LITE - PART 5E
// CANDLE FRESHNESS + GAP PROTECTION
// ======================================

function v18CandleProtection(candles) {

  const result = {

    ready: false,

    freshness: false,

    gapProtection: false,

    completedOnly: false,

    currentSession: false,

    missingCandles: 0,

    reason: 'WAIT'

  };

  if (!Array.isArray(candles) ||
      candles.length < 29) {

    result.reason = 'INSUFFICIENT_CANDLES';

    return result;

  }

  const now = Date.now();

  const interval = 300000;

  const last = candles.at(-1);

  const expected =
    Math.floor(now / interval) *
    interval - interval;

  result.completedOnly = candles.every(c =>
    Number.isFinite(c.t) &&
    c.t + interval <= now
  );

  result.freshness =
    last.t === expected;

  const session =
    v18CandleSession(last.t);

  result.currentSession =
    session?.valid === true &&
    session.date === v18HistoryDate(0);

  for (let i = 1; i < candles.length; i++) {

    const p = candles[i - 1];

    const c = candles[i];

    const ps = v18CandleSession(p.t);

    const cs = v18CandleSession(c.t);

    if (!ps?.valid || !cs?.valid) {

      result.reason = 'INVALID_SESSION';

      return result;

    }

    if (c.t <= p.t) {

      result.reason = 'INVALID_CANDLE_ORDER';

      return result;

    }

    if (ps.date !== cs.date)
      continue;

    const gap = c.t - p.t;

    if (gap !== interval) {

      result.missingCandles += Math.max(
        1,
        Math.floor(gap / interval) - 1
      );

    }

  }

  result.gapProtection =
    result.missingCandles === 0;

  result.ready =

    signalTime() &&

    result.freshness &&

    result.gapProtection &&

    result.completedOnly &&

    result.currentSession;

  result.reason = result.ready

    ? 'ALL_CANDLE_CHECKS_PASS'

    : !signalTime()
      ? 'MARKET_CLOSED_OR_EARLY'

    : !result.completedOnly
      ? 'INCOMPLETE_CANDLE'

    : !result.currentSession
      ? 'OLD_SESSION'

    : !result.freshness
      ? 'STALE_CANDLE'

    : 'CANDLE_GAP_DETECTED';

  return result;
}

console.log('[V18 CANDLE FRESHNESS READY]');

console.log('[V18 CANDLE GAP PROTECTION READY]');

// END PART 5E
// ======================================
// V18 LITE - PART 5F
// HISTORICAL SCANNER INTEGRATION
// ======================================

const v18HistoryRetry = new Map();

async function v18PrepareHistory(key) {

  const today = v18HistoryDate(0);

  if (v18HistoryLoaded.get(key) === today)
    return true;

  const lastTry =
    v18HistoryRetry.get(key) || 0;

  if (Date.now() - lastTry < 60000)
    return false;

  v18HistoryRetry.set(key, Date.now());

  return await v18LoadHistory(key);
}

async function v18IntegratedScanner(row) {

  const key = row.instrumentKey;

  if (!key) {

    return {
      signal: 'WAIT',
      reason: 'KEY_MISSING'
    };

  }

  const loaded =
    await v18PrepareHistory(key);

  const summary =
    v18CandleSummary(key);

  if (!loaded || !marketSession()) {

    return {

      signal: 'WAIT',

      reason: !loaded
        ? 'HISTORY_PENDING'
        : 'MARKET_CLOSED',

      candleCount: summary.totalCandles,

      history: summary,

      buyScore: '0/4',

      sellScore: '0/4',

      risk: null

    };
  }

  const advanced =
    v18IntegrateAdvanced(row);

  const candles =
    v18GetCompletedCandles(key);

  const protection =
    v18CandleProtection(candles);

  return {

    ...advanced,

    signal: protection.ready
      ? advanced.signal : 'WAIT',

    risk: protection.ready
      ? advanced.risk : null,

    candleCount: candles.length,

    history: v18CandleSummary(key),

    candleProtection: protection,

    reason: protection.reason,

    manualTradeOnly: true,

    autoOrder: false

  };
}

console.log('[V18 HISTORY INTEGRATION READY]');

// END PART 5F
// ======================================
// V18 LITE - PART 5G
// HISTORICAL BACKTEST VALIDATION
// ======================================

function v18Backtest(key) {

  const candles =
    v18GetCompletedCandles(key);

  const result = {

    instrumentKey: key,

    totalCandles: candles.length,

    tested: 0,

    bullishCross: 0,

    bearishCross: 0,

    wins: 0,

    losses: 0,

    neutral: 0,

    winRate: null,

    mode: 'EMA_CROSS_VALIDATION',

    autoOrder: false

  };

  if (candles.length < 40)
    return result;

  function calcEMA(values, period) {

    const k = 2 / (period + 1);

    let value = values[0];

    for (let i = 1; i < values.length; i++) {

      value =
        values[i] * k +
        value * (1 - k);

    }

    return value;
  }

  for (let i = 29; i < candles.length - 3; i++) {

    const previous = candles
      .slice(0, i)
      .map(c => c.c);

    const current = candles
      .slice(0, i + 1)
      .map(c => c.c);

    const p9 = calcEMA(previous, 9);

    const p15 = calcEMA(previous, 15);

    const e9 = calcEMA(current, 9);

    const e15 = calcEMA(current, 15);

    const buy = p9 <= p15 && e9 > e15;

    const sell = p9 >= p15 && e9 < e15;

    if (!buy && !sell)
      continue;

    const entry = candles[i + 1].o;

    const exit = candles[i + 3].c;

    const start = v18CandleSession(
      candles[i].t
    );

    const end = v18CandleSession(
      candles[i + 3].t
    );

    if (start?.date !== end?.date)
      continue;

    if (candles[i + 3].t -
        candles[i].t !== 900000)
      continue;

    result.tested++;

    if (buy) result.bullishCross++;

    if (sell) result.bearishCross++;

    const points = buy

      ? exit - entry

      : entry - exit;

    if (points > 0) result.wins++;

    else if (points < 0) result.losses++;

    else result.neutral++;

  }

  result.winRate = result.tested

    ? Number(
        (result.wins /
         result.tested * 100).toFixed(2)
      )

    : null;

  return result;
}

function v18BacktestAll() {

  const results = [];

  for (const contract of v18Futures.values()) {

    results.push({

      symbol: contract.symbol,

      ...v18Backtest(contract.instrumentKey)

    });

  }

  return results;
}

console.log('[V18 BACKTEST ENGINE READY]');

// END PART 5G// ======================================
// V18 LITE - PART 6A
// DASHBOARD HISTORY DATA
// ======================================

function v18DashboardHistory() {

  const rows = [];

  for (const contract of v18Futures.values()) {

    const key = contract.instrumentKey;

    const history = v18CandleSummary(key);

    const backtest = v18Backtest(key);

    rows.push({

      symbol: contract.symbol,

      instrumentKey: key,

      history,

      backtest,

      updatedAt: new Date().toISOString(),

      manualTradeOnly: true,

      autoOrder: false

    });

  }

  return {

    status: 'OK',

    version: CONFIG.VERSION,

    source: 'UPSTOX',

    instruments: rows,

    total: rows.length

  };
}

console.log('[V18 DASHBOARD HISTORY READY]');

// END PART 6A
// ======================================
// V18 LITE - PART 6B
// BACKEND HISTORY API CONNECTION
// ======================================

function v18BuildStatusResponse() {
v18UpdateExpiryStatus();
  return {

    ...state,
    bharatStock: state.bharatStock ?? null,
websocketLive: v18WSDashboardData(),
    candleQuality: v18CheckAllCandleQuality(),
  historicalAnalysis:
  v18SafeHistoryDashboard(),

historicalValidation:
  v18ValidateHistoryEngine(),

    historicalEngine: {

      enabled: true,

      timeframe: '5 MIN',

      maximumCandles: 200,

      completedCandleOnly: true,

      manualTradeOnly: true,

      autoOrder: false

    }

  };
}

console.log('[V18 HISTORY API READY]');

// END PART 6b
// ======================================
// V18 LITE - PART 6E
// FINAL VALIDATION + ERROR PROTECTION
// ======================================

function v18ValidateHistoryEngine() {

  const checks = {

    historicalEngine:
      typeof v18FetchHistoricalCandles === 'function',

    autoLoader:
      typeof v18LoadHistory === 'function',

    sessionManager:
      typeof v18ManageSessions === 'function',

    candleMerge:
      typeof v18MergeCandles === 'function',

    candleProtection:
      typeof v18CandleProtection === 'function',

    scannerIntegration:
      typeof v18IntegratedScanner === 'function',

    backtestEngine:
      typeof v18Backtest === 'function',

    dashboardBuilder:
      typeof v18DashboardHistory === 'function',

    apiConnection:
      typeof v18BuildStatusResponse === 'function',

    manualTradeOnly:
      CONFIG.MANUAL_TRADE_ONLY === true,

    autoOrderDisabled:
      CONFIG.AUTO_ORDER === false

  };

  const total = Object.keys(checks).length;

  const passed =
    Object.values(checks).filter(Boolean).length;

  return {

    checks,

    passed,

    total,

    ready: passed === total,

    status: passed === total
      ? 'FUNCTIONS_READY'
      : 'CHECK_REQUIRED',

    liveDataVerified: false

  };
}

function v18SafeHistoryDashboard() {

  try {

    return v18DashboardHistory();

  } catch (error) {

    console.error(
      '[V18 DASHBOARD ERROR]',
      error.message
    );

    return {

      status: 'ERROR',

      instruments: [],

      total: 0

    };

  }
}

console.log(
  '[V18 FINAL VALIDATION]',
  JSON.stringify(v18ValidateHistoryEngine())
);

// END PART 6E

// ======================================
// V18 LITE - PART 7A
// NEAREST EXPIRY STATUS
// ======================================

function v18UpdateExpiryStatus() {

  const today = v18HistoryDate(0);

  const rows = [];

  for (const contract of v18Futures.values()) {

    const raw = contract.expiry;

    const date = typeof raw === 'number'
      ? new Date(raw)
      : new Date(String(raw || ''));

    if (!Number.isFinite(date.getTime()))
      continue;

    const expiry = date.toISOString()
      .slice(0, 10);

    if (expiry < today)
      continue;

    rows.push({

      symbol: contract.symbol,

      expiry,

      instrumentKey:
        contract.instrumentKey

    });
  }

  state.nearestExpiry = rows;

  state.features.nearestExpiry =
    rows.length === 4
      ? 'FUTURES LOADED'
      : 'PENDING';

  return rows;
}

// END PART 7A
// ======================================
// V18 LITE - PART 7B-1
// UPSTOX V3 WEBSOCKET AUTHORIZATION
// ======================================

async function v18AuthorizeWebSocket() {

  state.features.websocket =
    'AUTHORIZING';

  try {

    if (!CONFIG.TOKEN)
      throw new Error('TOKEN MISSING');

    const response = await fetch(

      'https://api.upstox.com/v3/feed/market-data-feed/authorize',

      {

        headers: {

          Authorization:
            `Bearer ${CONFIG.TOKEN}`,

          Accept: 'application/json'

        },

        signal: AbortSignal.timeout(15000)

      }

    );

    if (!response.ok)
      throw new Error(
        'WS AUTH HTTP ' + response.status
      );

    const result = await response.json();

    const url =
      result.data?.authorized_redirect_uri;

    if (!url || !url.startsWith('wss://'))
      throw new Error('INVALID WS URL');

    state.features.websocket =
      'AUTHORIZED';

    console.log('[V18 WS AUTH SUCCESS]');

    return url;

  } catch (error) {

    state.features.websocket =
      'AUTH ERROR';

    console.error(
      '[V18 WS AUTH ERROR]',
      error.message
    );

    return null;

  }
}

console.log('[V18 WS AUTH ENGINE READY]');

// END PART 7B-1
// ======================================
// V18 LITE - PART 7B-2
// WEBSOCKET CONNECTION
// ======================================

let v18WS = null;

let v18WSConnecting = false;

let v18WSLastMessage = 0;

async function v18ConnectWebSocket() {

  if (v18WSConnecting) return;

  if (v18WS &&
      [0, 1].includes(v18WS.readyState))
    return;

  v18WSConnecting = true;

  try {

    const url =
      await v18AuthorizeWebSocket();

    if (!url) return;

    const WS = require('ws');

    const socket = new WS(url, {
      handshakeTimeout: 15000
    });

    v18WS = socket;

    socket.on('open', () => {

      state.features.websocket =
        'CONNECTED_WAITING_DATA';

      v18WSLastMessage = Date.now();

      console.log('[V18 WS CONNECTED]');

      v18SubscribeWebSocket();

    });

    socket.on('message', buffer => {

      v18WSLastMessage = Date.now();

      try {

        v18DecodeWebSocket(buffer);

      } catch (error) {

        console.error(
          '[V18 WS DECODE ERROR]',
          error.message
        );

      }

    });

    socket.on('error', error => {

      state.features.websocket =
        'CONNECTION ERROR';

      console.error(
        '[V18 WS CONNECTION ERROR]',
        error.message
      );

    });

    socket.on('close', () => {

      if (v18WS === socket)
        v18WS = null;

      state.features.websocket =
        'DISCONNECTED';

      console.log('[V18 WS CLOSED]');

    });

  } catch (error) {

    state.features.websocket =
      'START ERROR';

    console.error(
      '[V18 WS START ERROR]',
      error.message
    );

  } finally {

    v18WSConnecting = false;

  }
}

console.log('[V18 WS CONNECTION READY]');

// END PART 7B-2
// ======================================
// V18 LITE - PART 7B-3
// PROTOBUF DECODER
// ======================================

let v18ProtoType = null;

let v18WSDecoded = null;

function v18LoadProto() {

  if (v18ProtoType)
    return v18ProtoType;

  const protobuf = require('protobufjs');

  const file = path.join(
    __dirname,
    'MarketDataFeedV3.proto'
  );

  if (!fs.existsSync(file))
    throw new Error('PROTO FILE MISSING');

  const root = protobuf.loadSync(file);

  v18ProtoType = root.lookupType(
    'com.upstox.marketdatafeederv3udapi.rpc.proto.FeedResponse'
  );

  console.log('[V18 PROTOBUF READY]');

  return v18ProtoType;
}

function v18DecodeWebSocket(buffer) {

  const type = v18LoadProto();

  const decoded = type.decode(buffer);

  const data = type.toObject(decoded, {

    longs: Number,

    enums: String,

    defaults: false

  });

  v18WSDecoded = data;
  v18ProcessWSData(data);

  if (data.feeds &&
      Object.keys(data.feeds).length > 0) {

    state.features.websocket =
      'FEED RECEIVED';

  }

  return data;
}

console.log('[V18 WS DECODER READY]');

// END PART 7B-3
// ======================================
// V18 LITE - PART 7B-4
// INDEX + FUTURES SUBSCRIPTION
// ======================================

function v18SubscribeWebSocket() {

  if (!v18WS || v18WS.readyState !== 1)
    return false;

  const keys = new Set([

    'NSE_INDEX|Nifty 50',

    'NSE_INDEX|Nifty Bank',

    'BSE_INDEX|SENSEX',

    'NSE_INDEX|Nifty Fin Service'

  ]);

  for (const contract of v18Futures.values()) {

    if (contract.instrumentKey)
      keys.add(contract.instrumentKey);

  }

  const request = {

    guid: 'v18-' + Date.now(),

    method: 'sub',

    data: {

      mode: 'full',

      instrumentKeys: [...keys]

    }

  };

  v18WS.send(
    Buffer.from(JSON.stringify(request))
  );

  console.log(

    '[V18 WS SUBSCRIPTION SENT]',

    'INSTRUMENTS:', keys.size

  );

  return true;
}

console.log('[V18 WS SUBSCRIPTION READY]');

// END PART 7B-4
// ======================================
// V18 LITE - PART 7B-5
// LIVE WEBSOCKET MARKET DATA
// ======================================

const v18WSMarket = new Map();

function v18ProcessWSData(data) {

  for (const [key, feed] of
       Object.entries(data?.feeds || {})) {

    const market = feed.fullFeed?.marketFF;

    const index = feed.fullFeed?.indexFF;

    const level = feed.firstLevelWithGreeks;

    const ltpc =
      market?.ltpc ||
      index?.ltpc ||
      level?.ltpc ||
      feed.ltpc;

    if (!ltpc ||
        !Number.isFinite(ltpc.ltp) ||
        ltpc.ltp <= 0)
      continue;

    const row = {

      instrumentKey: key,

      ltp: ltpc.ltp,

      previousClose: ltpc.cp ?? null,

      oi: market?.oi ?? level?.oi ?? null,

      volume: market?.vtt ??
              level?.vtt ?? null,

      exchangeTime: ltpc.ltt ?? null,

      receivedAt: Date.now(),

      source: 'UPSTOX_WS_V3'

    };

    row.change = row.previousClose > 0
      ? row.ltp - row.previousClose
      : null;

    row.changePercent = row.previousClose > 0
      ? row.change / row.previousClose * 100
      : null;

    v18WSMarket.set(key, row);

  }

  if (v18WSMarket.size > 0) {

    state.features.websocket =
      'FEED RECEIVED';

  }
}

console.log('[V18 WS MARKET ENGINE READY]');

// END PART 7B-5
// ======================================
// V18 LITE - PART 7B-6
// HEARTBEAT + AUTO RECONNECT
// ======================================

let v18WSMonitor = null;

let v18WSRetryAt = 0;

function v18StartWSMonitor() {

  if (v18WSMonitor) return;

  v18WSMonitor = setInterval(() => {

    if (!marketSession()) {

      state.features.websocket =
        'MARKET CLOSED';

      if (v18WS)
        v18WS.close();

      return;
    }

    const now = Date.now();

    if (v18WS?.readyState === 1) {

      const age = now - v18WSLastMessage;

      if (age > 60000) {

        state.features.websocket =
          'STALE CONNECTION';

        v18WS.terminate();

        return;
      }

      v18WS.ping();

      return;
    }

    if (v18WSConnecting ||
        v18WS?.readyState === 0)
      return;

    if (now - v18WSRetryAt < 30000)
      return;

    v18WSRetryAt = now;

    v18ConnectWebSocket();

  }, 15000);

  console.log('[V18 WS MONITOR STARTED]');
}

function v18StopWSMonitor() {

  clearInterval(v18WSMonitor);

  v18WSMonitor = null;

  if (v18WS)
    v18WS.close();

}

console.log('[V18 WS RECONNECT READY]');

// END PART 7B-6
// ======================================
// V18 LITE - PART 7B-7
// WEBSOCKET DASHBOARD DATA
// ======================================

function v18WSDashboardData() {

  const now = Date.now();

  const rows = [...v18WSMarket.values()]

    .map(row => ({

      ...row,

      ageSeconds: Math.floor(
        (now - row.receivedAt) / 1000
      ),

      fresh:
        marketSession() &&
        v18WS?.readyState === 1 &&
        now - row.receivedAt <= 15000

    }));

  return {

    status: state.features.websocket,

    connected: v18WS?.readyState === 1,

    total: rows.length,

    freshCount:
      rows.filter(r => r.fresh).length,

    source: 'UPSTOX_WS_V3',

    instruments: rows,

    manualTradeOnly: true,

    autoOrder: false

  };
}

console.log('[V18 WS DASHBOARD READY]');

// END PART 7B-7
// ======================================
// V18 LITE - PART 7B-8
// WEBSOCKET STARTUP VALIDATION
// ======================================

function v18BootWebSocket() {

  try {

    require.resolve('ws');

    require.resolve('protobufjs');

    v18LoadProto();

    console.log(
      '[V18 WS DEPENDENCIES PASS]'
    );

    v18StartWSMonitor();

    if (marketSession()) {

      v18ConnectWebSocket();

    } else {

      state.features.websocket =
        'MARKET CLOSED';

    }

  } catch (error) {

    state.features.websocket =
      'DEPENDENCY ERROR';

    console.error(

      '[V18 WS BOOT ERROR]',

      error.message

    );

  }
}

setTimeout(v18BootWebSocket, 5000);

process.once('SIGTERM', v18StopWSMonitor);

process.once('SIGINT', v18StopWSMonitor);

console.log('[V18 WS STARTUP READY]');

// END PART 7B-8
// ======================================
// V18 LITE - PART 8A
// HISTORICAL CANDLE QUALITY CHECK
// ======================================

function v18CheckCandleQuality(key) {

  const raw = candleStore.get(key) || [];

  const clean = v18GetCompletedCandles(key);

  const accepted = new Set(
    clean.map(c => c.t)
  );

  const rejected = raw.filter(
    c => !accepted.has(c.t)
  );

  let missing = 0;

  for (let i = 1; i < clean.length; i++) {

    const p = clean[i - 1];

    const c = clean[i];

    const ps = v18CandleSession(p.t);

    const cs = v18CandleSession(c.t);

    if (ps?.date !== cs?.date)
      continue;

    const gap = c.t - p.t;

    if (gap > 300000) {

      missing += Math.floor(
        gap / 300000
      ) - 1;

    }
  }

  return {

    instrumentKey: key,

    rawCandles: raw.length,

    validCandles: clean.length,

    removedCandles:
      raw.length - clean.length,

    missingCandles: missing,

    rejectedTimes: rejected.map(c =>
      Number.isFinite(c.t)
        ? new Date(c.t).toISOString()
        : 'INVALID_TIME'
    ),

    quality:
      clean.length < 29
        ? 'INSUFFICIENT_DATA'
        : missing > 0
          ? 'GAP_DETECTED'
          : 'CHECK_PASS'

  };
}

function v18CheckAllCandleQuality() {

  return [...v18Futures.values()]
    .map(contract => ({

      symbol: contract.symbol,

      ...v18CheckCandleQuality(
        contract.instrumentKey
      )

    }));
}

console.log('[V18 CANDLE QUALITY READY]');

// END PART 8A
// ======================================
// V18 LITE - PART 8A-1
// UPSTOX API STABILITY
// ======================================

async function v18SafeFetch(url, options = {}) {

  const maxAttempts = 3;

  for (let attempt = 1;
       attempt <= maxAttempts;
       attempt++) {

    let delay = attempt * 2000;

    try {

      const response = await fetch(url, {

        ...options,

        signal: AbortSignal.timeout(20000)

      });

      if ([401, 403].includes(response.status)) {

        console.error(
          '[V18 API AUTH ERROR]',
          response.status
        );

        return response;
      }

      const retryable =
        response.status === 429 ||
        response.status >= 500;

      if (!retryable ||
          attempt === maxAttempts) {

        return response;
      }

      const retryAfter = Number(
        response.headers.get('retry-after')
      );

      if (retryAfter > 0) {

        delay = Math.max(
          delay, retryAfter * 1000
        );
      }

      await response.body?.cancel();

    } catch (error) {

      console.error(
        '[V18 API RETRY]',
        attempt,
        error.message
      );

      if (attempt === maxAttempts)
        throw error;

    }

    await new Promise(resolve =>
      setTimeout(resolve, delay)
    );
  }
}

console.log('[V18 API STABILITY READY]');

// END PART 8A-1
setTimeout(() => {

  console.log(
    '[V18 CANDLE QUALITY]',
    JSON.stringify(
      v18CheckAllCandleQuality()
    )
  );

}, 60000);

 // ======================================
 // V18 LITE - PART 8B-1
 // ADVANCED 4 GAP DIRECTION ENGINE
 // ======================================

function v18GapDirectionEngine(key) {

  const candles =
    v18GetCompletedCandles(key);

  const session =
    v18ManageSessions(candles);

  const current = session.currentSession;

  const prevClose = session.previousClose;
  const open = session.sessionOpen;

  const pending = {
    pattern: 'DATA_PENDING',
    direction: 'WAIT',
    gapPct: null
  };

  if (!signalTime() ||
      !(prevClose > 0) ||
      !(open > 0) ||
      current.length < 2) {
    return pending;
  }

  const first = current[0];
  const last = current.at(-1);

  if (v18CandleSession(first.t)?.minutes !== 555 ||
      Date.now() - last.t > 600000) {
    return pending;
  }

  const gap =
    (open - prevClose) / prevClose * 100;

  const move =
    (last.c - open) / open * 100;

  const bullish =
    move >= 0.10 &&
    last.c > first.h;

  const bearish =
    move <= -0.10 &&
    last.c < first.l;

  let pattern = 'SIDEWAYS';
  let direction = 'WAIT';

  if (gap > 0.10) {

    if (bullish) {
      pattern = 'GAP_UP_CONTINUATION';
      direction = 'BULLISH';
    } else if (bearish) {
      pattern = 'GAP_UP_REVERSAL';
      direction = 'BEARISH';
    }

  } else if (gap < -0.10) {

    if (bearish) {
      pattern = 'GAP_DOWN_CONTINUATION';
      direction = 'BEARISH';
    } else if (bullish) {
      pattern = 'GAP_DOWN_REVERSAL';
      direction = 'BULLISH';
    }

  } else {

    pattern = bullish ? 'FLAT_OPEN_BULLISH'
      : bearish ? 'FLAT_OPEN_BEARISH'
      : 'FLAT_OPEN_SIDEWAYS';

    direction = bullish ? 'BULLISH'
      : bearish ? 'BEARISH'
      : 'WAIT';
  }

  return {
    pattern,
    direction,
    gapPct: Number(gap.toFixed(3)),
    movePct: Number(move.toFixed(3)),
    previousClose: prevClose,
    sessionOpen: open,
    firstHigh: first.h,
    firstLow: first.l,
    close: last.c,
    candleTime: last.t,
    manualTradeOnly: true,
    autoOrder: false
  };
}

console.log('[V18 GAP DIRECTION ENGINE READY]');

// END PART 8B-1

// ======================================
// V18 LITE - PART 8B-2
// OPENING RANGE BREAKOUT / BREAKDOWN
// ======================================

function v18OpeningRangeEngine(key) {

  const session = v18ManageSessions(
    v18GetCompletedCandles(key)
  );

  const candles = session.currentSession;

  const pending = {
    signal: 'WAIT',
    status: 'DATA_PENDING'
  };

  if (!signalTime() || candles.length < 3)
    return pending;

  const first = candles[0];
  const second = candles[1];
  const last = candles.at(-1);

  if (v18CandleSession(first.t)?.minutes !== 555 ||
      second.t - first.t !== 300000 ||
      Date.now() - last.t > 600000)
    return pending;

  const high = Math.max(first.h, second.h);
  const low = Math.min(first.l, second.l);

  const range = last.h - last.l;
  const body = Math.abs(last.c - last.o);

  const strong = range > 0 &&
    body / range >= 0.50;

  const breakout =
    last.c > high &&
    last.c > last.o &&
    strong;

  const breakdown =
    last.c < low &&
    last.c < last.o &&
    strong;

  return {
    openingHigh: high,
    openingLow: low,
    breakout,
    breakdown,
    strongCandle: strong,
    signal: breakout ? 'ORB_UP'
      : breakdown ? 'ORB_DOWN'
      : 'WAIT',
    status: 'READY'
  };
}

console.log('[V18 OPENING RANGE ENGINE READY]');

// END PART 8B-2

// ======================================
// V18 LITE - PART 8B-3
// VWAP RETEST + EMA GAP STRENGTH
// ======================================

function v18VWAPRetestEngine(key) {

  const candles =
    v18GetCompletedCandles(key);

  const session =
    v18ManageSessions(candles);

  const current = session.currentSession;

  const pending = {
    signal: 'WAIT',
    status: 'DATA_PENDING'
  };

  if (!signalTime() ||
      candles.length < 29 ||
      current.length < 3)
    return pending;

  const last = current.at(-1);
  const prev = current.at(-2);

  if (Date.now() - last.t > 600000 ||
      last.t - prev.t !== 300000)
    return pending;

  const closes = candles.map(c => c.c);

  const fast = ema(closes, 9);
  const slow = ema(closes, 15);

  if (!(fast > 0) || !(slow > 0))
    return pending;

  const emaGap =
    Math.abs(fast - slow) / slow * 100;

  function sessionVWAP(rows) {

    let pv = 0;
    let volume = 0;

    for (const c of rows) {

      pv += ((c.h + c.l + c.c) / 3) * c.v;
      volume += c.v;
    }

    return volume > 0 ? pv / volume : null;
  }

  const vwap = sessionVWAP(current);

  const previousVWAP =
    sessionVWAP(current.slice(0, -1));

  if (!(vwap > 0) || !(previousVWAP > 0))
    return pending;

  const tolerance = vwap * 0.0005;

  const touched =
    last.l <= vwap + tolerance &&
    last.h >= vwap - tolerance;

  const bullish =
    prev.c > previousVWAP &&
    touched &&
    last.c > vwap &&
    last.c > last.o &&
    fast > slow &&
    emaGap >= 0.02;

  const bearish =
    prev.c < previousVWAP &&
    touched &&
    last.c < vwap &&
    last.c < last.o &&
    fast < slow &&
    emaGap >= 0.02;

  return {
    ema9: fast,
    ema15: slow,
    emaGap: Number(emaGap.toFixed(4)),
    vwap: Number(vwap.toFixed(2)),
    emaStrength: emaGap >= 0.02,
    bullishRetest: bullish,
    bearishRetest: bearish,
    signal: bullish ? 'VWAP_RETEST_UP'
      : bearish ? 'VWAP_RETEST_DOWN'
      : 'WAIT',
    status: 'READY'
  };
}

console.log('[V18 VWAP RETEST ENGINE READY]');

// END PART 8B-3
  
// ======================================
// V18 LITE - PART 8B-4
// CONTINUOUS MOMENTUM + MARKET STRUCTURE
// ======================================

function v18MomentumEngine(key) {

  const candles =
    v18GetCompletedCandles(key);

  const session =
    v18ManageSessions(candles);

  const current = session.currentSession;

  const pending = {
    signal: 'WAIT',
    status: 'DATA_PENDING'
  };

  if (!signalTime() ||
      candles.length < 29 ||
      current.length < 3)
    return pending;

  const a = current.at(-3);
  const b = current.at(-2);
  const c = current.at(-1);

  if (Date.now() - c.t > 600000 ||
      b.t - a.t !== 300000 ||
      c.t - b.t !== 300000)
    return pending;

  const hh =
    c.h > b.h && b.h > a.h;

  const hl =
    c.l > b.l && b.l > a.l;

  const lh =
    c.h < b.h && b.h < a.h;

  const ll =
    c.l < b.l && b.l < a.l;

  const continuousUp =
    c.c > b.c && b.c > a.c;

  const continuousDown =
    c.c < b.c && b.c < a.c;

  const history =
    candles.slice(-21, -1);

  const avgVolume =
    history.reduce(
      (sum, x) => sum + x.v, 0
    ) / history.length;

  const volumeRatio = avgVolume > 0
    ? c.v / avgVolume : null;

  const strength = adx(candles, 14);

  const bullish =
    hh && hl &&
    continuousUp &&
    volumeRatio !== null &&
    volumeRatio >= 1.5 &&
    strength !== null &&
    strength >= 20;

  const bearish =
    lh && ll &&
    continuousDown &&
    volumeRatio !== null &&
    volumeRatio >= 1.5 &&
    strength !== null &&
    strength >= 20;

  return {
    higherHigh: hh,
    higherLow: hl,
    lowerHigh: lh,
    lowerLow: ll,
    continuousUp,
    continuousDown,
    volumeRatio,
    adx: strength,
    signal: bullish ? 'STRONG_UP_MOMENTUM'
      : bearish ? 'STRONG_DOWN_MOMENTUM'
      : 'WAIT',
    status: 'READY'
  };
}

console.log('[V18 MOMENTUM ENGINE READY]');

// END PART 8B-4
  
// ======================================
// V18 LITE - PART 8B-5
// SIDEWAYS + FAKE MOMENTUM PROTECTION
// ======================================

function v18MomentumProtection(key) {

  const candles = v18GetCompletedCandles(key);

  const current =
    v18ManageSessions(candles).currentSession;

  const pending = {
    status: 'DATA_PENDING',
    allowBuy: false,
    allowSell: false
  };

  if (!signalTime() ||
      candles.length < 29 ||
      current.length < 3)
    return pending;

  const last = current.at(-1);
  const prev = current.at(-2);

  if (Date.now() - last.t > 600000 ||
      last.t - prev.t !== 300000)
    return pending;

  const atr = v18ATR(candles.slice(0, -1), 14);
  const strength = adx(candles, 14);

  if (!(atr > 0) || strength === null)
    return pending;

  const range = last.h - last.l;
  const body = Math.abs(last.c - last.o);

  const bodyRatio =
    range > 0 ? body / range : 0;

  const upperWick =
    last.h - Math.max(last.o, last.c);

  const lowerWick =
    Math.min(last.o, last.c) - last.l;

  const sideways = strength < 20;

  const spike = range > atr * 2.5;

  const fakeUp =
    last.h > prev.h &&
    last.c < prev.h;

  const fakeDown =
    last.l < prev.l &&
    last.c > prev.l;

  const weakCandle = bodyRatio < 0.50;

  const allowBuy =
    !sideways &&
    !spike &&
    !fakeUp &&
    !weakCandle &&
    last.c > last.o &&
    upperWick <= body;

  const allowSell =
    !sideways &&
    !spike &&
    !fakeDown &&
    !weakCandle &&
    last.c < last.o &&
    lowerWick <= body;

  return {
    status: 'READY',
    sideways,
    spike,
    fakeUp,
    fakeDown,
    weakCandle,
    bodyRatio,
    adx: strength,
    allowBuy,
    allowSell
  };
}

console.log('[V18 MOMENTUM PROTECTION READY]');

// END PART 8B-5

// ======================================
// V18 LITE - PART 8B-6
// MORNING DIRECTION CONFIRMATION
// ======================================

function v18MorningConfirmation(key) {

  const current = v18ManageSessions(
    v18GetCompletedCandles(key)
  ).currentSession;

  const pending = {
    firstConfirmation: 'WAIT',
    continuation: 'WAIT',
    status: 'DATA_PENDING'
  };

  if (!signalTime() || !current.length)
    return pending;

  const first = current[0];
  const second = current[1];

  if (v18CandleSession(first.t)?.minutes !== 555)
    return pending;

  const range = first.h - first.l;

  const body = Math.abs(first.c - first.o);

  const strong =
    range > 0 && body / range >= 0.50;

  const firstConfirmation =
    strong && first.c > first.o
      ? 'BULLISH'
      : strong && first.c < first.o
      ? 'BEARISH'
      : 'WAIT';

  let continuation = 'WAIT';

  if (second &&
      second.t - first.t === 300000) {

    if (firstConfirmation === 'BULLISH' &&
        second.c > first.h &&
        second.c > second.o) {

      continuation = 'BULLISH';

    } else if (
        firstConfirmation === 'BEARISH' &&
        second.c < first.l &&
        second.c < second.o) {

      continuation = 'BEARISH';

    } else if (second.c < first.l) {

      continuation = 'DOWNSIDE_REVERSAL';

    } else if (second.c > first.h) {

      continuation = 'UPSIDE_REVERSAL';
    }
  }

  return {
    firstConfirmation,
    continuation,
    firstHigh: first.h,
    firstLow: first.l,
    firstTime: '09:20',
    secondTime: '09:25',
    status: second &&
      second.t - first.t === 300000
      ? 'READY' : 'FIRST_CANDLE_ONLY'
  };
}

console.log('[V18 MORNING CONFIRMATION READY]');

// END PART 8B-6

// ======================================
// V18 LITE - PART 8B-7
// FINAL MARKET DIRECTION ENGINE
// ======================================

function v18FinalMarketDirection(key) {

  const gap = v18GapDirectionEngine(key);

  const orb = v18OpeningRangeEngine(key);

  const vwap = v18VWAPRetestEngine(key);

  const momentum = v18MomentumEngine(key);

  const protection = v18MomentumProtection(key);

  const morning = v18MorningConfirmation(key);

  const buyChecks = {

    gap: gap.direction === 'BULLISH',

    openingRange: orb.breakout === true,

    vwap: vwap.bullishRetest === true,

    momentum:
      momentum.signal === 'STRONG_UP_MOMENTUM',

    protection: protection.allowBuy === true,

    morning:
      morning.continuation === 'BULLISH' ||
      morning.continuation === 'UPSIDE_REVERSAL'
  };

  const sellChecks = {

    gap: gap.direction === 'BEARISH',

    openingRange: orb.breakdown === true,

    vwap: vwap.bearishRetest === true,

    momentum:
      momentum.signal === 'STRONG_DOWN_MOMENTUM',

    protection: protection.allowSell === true,

    morning:
      morning.continuation === 'BEARISH' ||
      morning.continuation === 'DOWNSIDE_REVERSAL'
  };

  const buy = Object.values(buyChecks)
    .filter(Boolean).length;

  const sell = Object.values(sellChecks)
    .filter(Boolean).length;

  let signal = 'WAIT';

  if (signalTime() &&
      protection.status === 'READY') {

    if (buy === 6) {
      signal = 'VERY STRONG UP WATCH';
    }

    if (sell === 6) {
      signal = 'VERY STRONG DOWN WATCH';
    }
  }

  return {
    signal,
    buyScore: `${buy}/6`,
    sellScore: `${sell}/6`,
    buyChecks,
    sellChecks,
    gap,
    orb,
    vwap,
    momentum,
    protection,
    morning,
    updatedAt: new Date().toISOString(),
    manualTradeOnly: true,
    autoOrder: false
  };
}

console.log('[V18 FINAL MARKET DIRECTION READY]');

// END PART 8B-7
  
// ======================================
// V18 LITE - PART 8B-8
// MARKET DIRECTION API INTEGRATION
// ======================================

function v18UpdateMarketDirection() {

  const results = [];

  for (const [symbol, contract]
       of v18Futures.entries()) {

    try {

      const key = contract.instrumentKey;

      const direction =
        v18FinalMarketDirection(key);

      const live = v18FuturesLive.get(symbol);

      const fresh = live &&
        Date.now() -
        Date.parse(live.updatedAt) <= 30000 &&
        live.instrumentKey === key &&
        !state.futuresError;

      const existingSignal = fresh
        ? live.advanced?.signal ?? 'WAIT'
        : 'WAIT';

      let finalSignal = 'WAIT';

      if (fresh && signalTime()) {

        if (
          direction.signal ===
            'VERY STRONG UP WATCH' &&
          existingSignal === 'STRONG UP WATCH'
        ) {
          finalSignal = 'VERY STRONG UP WATCH';
        }

        if (
          direction.signal ===
            'VERY STRONG DOWN WATCH' &&
          existingSignal === 'STRONG DOWN WATCH'
        ) {
          finalSignal = 'VERY STRONG DOWN WATCH';
        }
      }

      results.push({
        symbol,
        instrumentKey: key,
        ...direction,
        existingSignal,
        finalSignal,
        dataFresh: Boolean(fresh),
        source: 'UPSTOX_FUTURES',
        signalType: 'WATCH_ONLY'
      });

    } catch (error) {

      results.push({
        symbol,
        finalSignal: 'WAIT',
        error: error.message
      });
    }
  }

  state.marketDirection = results;

  state.marketDirectionUpdatedAt =
    new Date().toISOString();

  return results;
}

setInterval(
  v18UpdateMarketDirection,
  15000
);

console.log('[V18 MARKET DIRECTION API READY]');

// END PART 8B-8

// ======================================
// V18 LITE - PART 8B-9
// VALIDATION + SIGNAL MONITOR
// ======================================

function v18ValidateDirectionEngine() {

  const checks = {

    gapEngine:
      typeof v18GapDirectionEngine === 'function',

    openingRange:
      typeof v18OpeningRangeEngine === 'function',

    vwapRetest:
      typeof v18VWAPRetestEngine === 'function',

    momentum:
      typeof v18MomentumEngine === 'function',

    protection:
      typeof v18MomentumProtection === 'function',

    morningConfirmation:
      typeof v18MorningConfirmation === 'function',

    finalDirection:
      typeof v18FinalMarketDirection === 'function',

    apiIntegration:
      typeof v18UpdateMarketDirection === 'function',

    manualTradeOnly:
      CONFIG.MANUAL_TRADE_ONLY === true,

    autoOrderDisabled:
      CONFIG.AUTO_ORDER === false
  };

  const passed = Object.values(checks)
    .filter(Boolean).length;

  const total = Object.keys(checks).length;

  return {
    checks,
    passed,
    total,
    ready: passed === total,
    liveDataVerified: false
  };
}

state.directionValidation =
  v18ValidateDirectionEngine();

console.log(
  '[V18 DIRECTION VALIDATION]',
  JSON.stringify(state.directionValidation)
);

const v18DirectionLogMemory = new Map();

setInterval(() => {

  if (!signalTime()) return;

  for (const row of state.marketDirection || []) {

    const signature = [
      row.gap?.pattern,
      row.buyScore,
      row.sellScore,
      row.finalSignal
    ].join('|');

    if (
      v18DirectionLogMemory.get(row.symbol)
      === signature
    ) continue;

    v18DirectionLogMemory.set(
      row.symbol,
      signature
    );

    console.log(
      '[V18 MARKET DIRECTION]',
      JSON.stringify({
        symbol: row.symbol,
        gap: row.gap?.pattern,
        gapPct: row.gap?.gapPct,
        buy: row.buyScore,
        sell: row.sellScore,
        signal: row.finalSignal,
        fresh: row.dataFresh
      })
    );
  }

}, 15000);

console.log('[V18 DIRECTION MONITOR READY]');

// END PART 8B-9
// ======================================
// V18 LITE - PART 8C-1
// LIVE OPTION CHAIN API
// ======================================

async function v18FetchOptionChain(key, expiry) {

  if (!CONFIG.TOKEN)
    throw new Error('UPSTOX TOKEN MISSING');

  if (!key || !expiry)
    throw new Error('OPTION INPUT MISSING');

  const url =
    'https://api.upstox.com/v2/option/chain?' +
    new URLSearchParams({
      instrument_key: key,
      expiry_date: expiry
    });

  
const response = await v18SafeFetch(url, {
  
    headers: {
      Authorization: `Bearer ${CONFIG.TOKEN}`,
      Accept: 'application/json'
    },
    signal: AbortSignal.timeout(12000)
  });

  if (!response.ok)
    throw new Error(
      'OPTION CHAIN HTTP ' + response.status
    );

  const result = await response.json();

  if (result.status !== 'success' ||
      !Array.isArray(result.data) ||
      !result.data.length) {

    throw new Error('OPTION CHAIN DATA MISSING');
  }

  return result.data;
}

console.log('[V18 OPTION CHAIN FUNCTION READY]');

// END PART 8C-1
// PART 8C-2

const V18_OPTION_KEYS = {
  NIFTY: 'NSE_INDEX|Nifty 50',
  BANKNIFTY: 'NSE_INDEX|Nifty Bank',
  SENSEX: 'BSE_INDEX|SENSEX',
  FINNIFTY: 'NSE_INDEX|Nifty Fin Service'
};

const v18OptionCache = new Map();

async function v18OptionContracts(symbol) {

  const key = V18_OPTION_KEYS[symbol];

  if (!key || !CONFIG.TOKEN)
    throw new Error('OPTION CONFIG MISSING');

  const p = istParts();
  const today = `${p.year}-${p.month}-${p.day}`;

  const cached = v18OptionCache.get(symbol);

  if (cached?.date === today)
    return cached;

  const url =
    'https://api.upstox.com/v2/option/contract?' +
    new URLSearchParams({ instrument_key: key });

  
const res = await v18SafeFetch(url, {
  
    headers: {
      Authorization: `Bearer ${CONFIG.TOKEN}`,
      Accept: 'application/json'
    },
    signal: AbortSignal.timeout(12000)
  });

  if (!res.ok)
    throw new Error('OPTION CONTRACT HTTP ' + res.status);

  const json = await res.json();

  if (!Array.isArray(json.data))
    throw new Error('CONTRACT DATA MISSING');

  const contracts = json.data.filter(
    x => x.expiry >= today &&
    ['CE', 'PE'].includes(x.instrument_type)
  );

  const expiry = contracts.map(x => x.expiry)
    .sort()[0];

  if (!expiry)
    throw new Error('EXPIRY NOT FOUND');

  const result = {
    date: today,
    expiry,
    contracts: contracts.filter(
      x => x.expiry === expiry
    )
  };

  v18OptionCache.set(symbol, result);

  return result;
}

console.log('[V18 OPTION EXPIRY READY]');

// END PART 8C-2
// PART 8C-3

function v18OptionSide(signal) {

  if (signal === 'VERY STRONG UP WATCH')
    return 'CE';

  if (signal === 'VERY STRONG DOWN WATCH')
    return 'PE';

  return null;
}

console.log('[V18 CE PE SELECTION READY]');

// END PART 8C-3// PART 8C-4

function v18FilterOptionDelta(chain, side) {

  if (!['CE', 'PE'].includes(side))
    return [];

  return chain.map(row => {

    const option = side === 'CE'
      ? row.call_options
      : row.put_options;

    const spot = Number(row.underlying_spot_price);
    const strike = Number(row.strike_price);

    const delta = Number(
      option?.option_greeks?.delta
    );

    const otm = side === 'CE'
      ? strike > spot
      : strike < spot;

    if (!option || !(spot > 0) ||
        !(strike > 0) || !otm ||
        !Number.isFinite(delta))
      return null;

    if (side === 'CE' && delta <= 0)
      return null;

    if (side === 'PE' && delta >= 0)
      return null;

    if (Math.abs(delta) < 0.30 ||
        Math.abs(delta) > 0.40)
      return null;

    return {
      strike,
      spot,
      side,
      delta,
      expiry: row.expiry,
      option
    };

  }).filter(Boolean);
}

console.log('[V18 OTM DELTA FILTER READY]');

// END PART 8C-4
// PART 8C-5

function v18OptionLiquidity(candidates) {

  return candidates.map(row => {

    const m = row.option.market_data || {};

    const ltp = Number(m.ltp);
    const bid = Number(m.bid_price);
    const ask = Number(m.ask_price);
    const oi = Number(m.oi);
    const volume = Number(m.volume);

    if (![ltp, bid, ask, oi, volume]
        .every(Number.isFinite))
      return null;

    if (ltp < 5 || ltp > 1000 ||
        bid <= 0 || ask < bid ||
        oi <= 0 || volume <= 0)
      return null;

    const spread =
      (ask - bid) / ((ask + bid) / 2) * 100;

    if (spread > 2)
      return null;

    return {
      ...row,
      ltp,
      bid,
      ask,
      oi,
      volume,
      spread,
      iv: row.option.option_greeks?.iv ?? null,
      instrumentKey: row.option.instrument_key
    };

  }).filter(Boolean).sort((a, b) =>
    a.spread - b.spread ||
    b.volume - a.volume
  );
}

console.log('[V18 OPTION LIQUIDITY READY]');

// END PART 8C-5
// PART 8C-6

function v18OptionLevels(row, tickSize) {

  const tick = Number(tickSize) / 100;

  if (!(tick > 0) || !(row.ask > 0))
    return null;

  const round = n =>
    Number((Math.round(n / tick) * tick)
      .toFixed(2));

  const entry = round(row.ask);

  const sl = round(
    entry * (1 - CONFIG.SL_PERCENT / 100)
  );

  const t1 = round(
    entry * (1 + CONFIG.TARGET1_PERCENT / 100)
  );

  const t2 = round(
    entry * (1 + CONFIG.TARGET2_PERCENT / 100)
  );

  if (!(sl > 0 && sl < entry &&
        t1 > entry && t2 > t1))
    return null;

  return {
    entry,
    sl,
    t1,
    t2,
    riskPoints: Number((entry - sl).toFixed(2))
  };
}

console.log('[V18 OPTION LEVELS READY]');

// END PART 8C-6// PART 8C-7

function v18OptionRisk(levels, lotSize) {

  const lot = Number(lotSize);

  if (!levels || !Number.isInteger(lot) ||
      lot <= 0)
    return null;

  return {
    lotSize: lot,

    capitalRequired: Number(
      (levels.entry * lot).toFixed(2)
    ),

    riskPerLot: Number(
      ((levels.entry - levels.sl) * lot)
      .toFixed(2)
    ),

    rewardT1: Number(
      ((levels.t1 - levels.entry) * lot)
      .toFixed(2)
    ),

    rewardT2: Number(
      ((levels.t2 - levels.entry) * lot)
      .toFixed(2)
    ),

    chargesIncluded: false
  };
}

console.log('[V18 OPTION RISK READY]');

// END PART 8C-7
// PART 8C-8

state.optionSignals = [];

let v18OptionBusy = false;

async function v18ScanOptions() {

  if (v18OptionBusy) return;

  if (!signalTime()) {
    state.optionSignals = [];
    return;
  }

  v18OptionBusy = true;

  const results = [];

  try {

    for (const row of state.marketDirection || []) {

      const symbol = row.symbol;

      const side = v18OptionSide(row.finalSignal);

      if (!side || !row.dataFresh ||
          Math.abs(Date.now() -
            Date.parse(row.updatedAt)) > 30000 ||
          !Number.isFinite(Date.parse(row.updatedAt))) {

        results.push({
          symbol,
          signal: 'WAIT'
        });

        continue;
      }

      try {

        const info =
          await v18OptionContracts(symbol);

        const chain =
          await v18FetchOptionChain(
            V18_OPTION_KEYS[symbol],
            info.expiry
          );

        const candidates = v18OptionLiquidity(
          v18FilterOptionDelta(chain, side)
        );

        const best = candidates[0];

        if (!best)
          throw new Error('NO VALID STRIKE');

        const contract = info.contracts.find(
          x => x.instrument_key === best.instrumentKey
        );

        if (!contract)
          throw new Error('CONTRACT NOT FOUND');

        const levels = v18OptionLevels(
          best, contract.tick_size
        );

        const risk = v18OptionRisk(
          levels, contract.lot_size
        );

        if (!levels || !risk)
          throw new Error('INVALID OPTION RISK');

        const latest = state.marketDirection.find(
          x => x.symbol === symbol
        );

        if (!signalTime() ||
            !latest?.dataFresh ||
            latest.finalSignal !== row.finalSignal ||
            !(Math.abs(Date.now() -
              Date.parse(latest.updatedAt)) <= 30000))
          throw new Error('SIGNAL CHANGED');

        results.push({
          symbol,
          signal: 'BUY ' + side + ' WATCH',
          strikePrice: best.strike,
          tradingSymbol: contract.trading_symbol,
          instrumentKey: best.instrumentKey,
          expiry: info.expiry,
          ltp: best.ltp,
          delta: best.delta,
          oi: best.oi,
          volume: best.volume,
          spread: best.spread,
          iv: best.iv,
          ...levels,
          ...risk,
          updatedAt: new Date().toISOString(),
          manualTradeOnly: true,
          autoOrder: false
        });

      } catch (error) {

        results.push({
          symbol,
          signal: 'WAIT',
          reason: error.message
        });
      }
    }

    state.optionSignals = results;

  } finally {

    v18OptionBusy = false;
  }
}

setInterval(v18ScanOptions, 15000);

console.log('[V18 OPTION SCANNER READY]');

// END PART 8C-8
// PART 8C-9

function v18ValidateOptions() {

  const checks = {

    optionChain:
      typeof v18FetchOptionChain === 'function',

    nearestExpiry:
      typeof v18OptionContracts === 'function',

    sideSelection:
      typeof v18OptionSide === 'function',

    deltaFilter:
      typeof v18FilterOptionDelta === 'function',

    liquidity:
      typeof v18OptionLiquidity === 'function',

    levels:
      typeof v18OptionLevels === 'function',

    risk:
      typeof v18OptionRisk === 'function',

    scanner:
      typeof v18ScanOptions === 'function',

    manualOnly:
      CONFIG.MANUAL_TRADE_ONLY === true,

    autoOrderDisabled:
      CONFIG.AUTO_ORDER === false
  };

  return {
    checks,
    passed: Object.values(checks)
      .filter(Boolean).length,
    total: Object.keys(checks).length,
    liveDataVerified: false
  };
}

state.optionValidation = v18ValidateOptions();

console.log(
  '[V18 OPTION VALIDATION]',
  JSON.stringify(state.optionValidation)
);

setInterval(() => {

  if (!signalTime()) return;

  for (const row of state.optionSignals || []) {

    if (row.signal === 'WAIT') continue;

    if (!(Math.abs(Date.now() -
        Date.parse(row.updatedAt)) <= 30000))
      continue;

    console.log(
      '[V18 OPTION SIGNAL]',
      JSON.stringify(row)
    );
  }

}, 15000);

console.log('[V18 OPTION MONITOR READY]');

// END PART 8C-9

function v18LiveValidation() {
  const ws = v18WSDashboardData();

  const restOK =
    state.connection === 'CONNECTED_REST_POLLING' &&
    (state.rows || []).length > 0 &&
    Date.now() - Date.parse(state.updatedAt) <= 30000;

  const wsOK =
    ws.connected && ws.freshCount > 0;

  const optionOK =
    signalTime() &&
    (state.optionSignals || []).some(r =>
      r.strikePrice > 0 &&
      r.entry > 0 &&
      r.sl > 0 &&
      r.t1 > r.entry &&
      r.t2 > r.t1 &&
      Date.now() - Date.parse(r.updatedAt) <= 30000
    );

  state.liveValidation = {
    upstoxAPI: restOK ? 'PASS' : 'PENDING',
    websocket: wsOK ? 'PASS' : 'PENDING',
    optionStrike: optionOK ? 'PASS' : 'PENDING',
    dashboard: 'CLIENT TEST REQUIRED',
    marketOpen: marketSession(),
    checkedAt: new Date().toISOString()
  };

  console.log(
    '[V18 LIVE VALIDATION]',
    JSON.stringify(state.liveValidation)
  );
}

setInterval(v18LiveValidation, 15000);


// ==========================================
// V18 PART 9A - PRE-MARKET CONFIG
// ==========================================

const V18_PREMARKET_CONFIG = {
  enabled: true,
  timezone: 'Asia/Kolkata',

  globalScan: '08:30',
  newsScan: '08:45',
  premarketStart: '09:00',
  premarketEnd: '09:08',
  watchTime: '09:10',
  confirmationTime: '09:20',

  symbols: [
    'NIFTY',
    'BANKNIFTY',
    'SENSEX',
    'FINNIFTY'
  ],

  gapThreshold: 0.10,
  volumeMultiplier: 1.5,

  requireVerifiedData: true,
  manualTradeOnly: true,
  autoOrder: false
};

state.premarket = {
  status: 'DATA_PENDING',
  updatedAt: null,
  verified: false,
  rows: []
};

state.features.premarket = 'CONFIG_READY';

console.log('[V18 PRE-MARKET CONFIG READY]');

// END PART 9A

// ==========================================
// V18 PART 9B - PRE-MARKET DATA FETCH
// ==========================================

async function v18FetchPremarket() {
  const p = istParts();
  const hm = `${p.hour}:${p.minute}`;

  if (
    ['Sat', 'Sun'].includes(p.weekday) ||
    hm < '09:00' ||
    hm >= '09:15'
  ) return;

  if (!CONFIG.TOKEN || !INSTRUMENTS.length) {
    state.premarket.status = 'NOT_CONFIGURED';
    return;
  }

  try {
    const url =
      'https://api.upstox.com/v2/market-quote/quotes?' +
      new URLSearchParams({
        instrument_key: INSTRUMENTS.join(',')
      });

    const response = await v18SafeFetch(url, {
      headers: {
        Authorization: `Bearer ${CONFIG.TOKEN}`,
        Accept: 'application/json'
      },
      signal: AbortSignal.timeout(30000)
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const result = await response.json();

    state.premarket.rawQuotes = result.data || {};
    state.premarket.updatedAt =
      new Date().toISOString();

    state.premarket.verified = false;
    state.premarket.status = 'QUOTE_RECEIVED';

    state.features.premarket =
      'VERIFICATION_PENDING';

    console.log('[V18 PRE-MARKET QUOTES RECEIVED]');

  } catch (error) {
    state.premarket.verified = false;
    state.premarket.status = 'DATA_ERROR';
    state.premarket.error = error.message;

    console.error(
      '[V18 PRE-MARKET ERROR]',
      error.message
    );
  }
}

console.log('[V18 PRE-MARKET FETCH READY]');

// END PART 9B
      
// ==========================================
// V18 PART 9C - PREVIOUS CLOSE COMPARISON
// ==========================================

function v18PremarketComparison() {
  const pm = state.premarket;

  if (pm.status !== 'QUOTE_RECEIVED') return;

  pm.rows = INSTRUMENTS.map((key, i) => {

    const item = Object.entries(
      pm.rawQuotes || {}
    ).find(([name, q]) =>
      name === key ||
      q.instrument_token === key
    );

    const q = item?.[1] || {};

    const price = Number(q.last_price);
    const prevClose = Number(q.ohlc?.close);

    const valid =
      Number.isFinite(price) &&
      Number.isFinite(prevClose) &&
      price > 0 &&
      prevClose > 0;

    const change = valid
      ? price - prevClose
      : null;

    const changePct = valid
      ? change / prevClose * 100
      : null;

    return {
      symbol: NAMES[i] || key,
      instrumentKey: key,
      previousClose: valid ? prevClose : null,
      quotePrice: valid ? price : null,
      change,
      changePct,
      verified: false,
      signal: 'WAIT',
      status: valid
        ? 'VERIFICATION_PENDING'
        : 'DATA_PENDING'
    };
  });

  pm.status = 'COMPARISON_READY';

  console.log(
    '[V18 PRE-MARKET COMPARISON]',
    JSON.stringify(pm.rows)
  );
}

console.log('[V18 PRE-MARKET COMPARISON READY]');

// END PART 9

// ==========================================
// V18 PART 9D - PRE-MARKET GAP DETECTION
// ==========================================

function v18PremarketGapDetection() {

  const pm = state.premarket;

  if (pm.status !== 'COMPARISON_READY')
    return;

  const threshold =
    V18_PREMARKET_CONFIG.gapThreshold;

  pm.rows = pm.rows.map(row => {

    const gap = row.changePct;

    let gapDirection = 'DATA_PENDING';

    if (Number.isFinite(gap)) {

      gapDirection =
        gap > threshold ? 'GAP UP' :
        gap < -threshold ? 'GAP DOWN' :
        'GAP FLAT';
    }

    return {
      ...row,

      estimatedGapPct: gap,

      estimatedGapDirection: gapDirection,

      gapVerified: false,

      signal: 'WAIT',

      reason: 'PREMARKET_VERIFICATION_PENDING'
    };
  });

  pm.status = 'GAP_ANALYSIS_READY';

  console.log(
    '[V18 PRE-MARKET GAP]',
    JSON.stringify(pm.rows)
  );
}

console.log('[V18 PRE-MARKET GAP ENGINE READY]');

// END PART 9D

// ==========================================
// V18 PART 9E - BUY SELL QUANTITY ANALYSIS
// ==========================================

function v18PremarketPressure() {

  const pm = state.premarket;

  if (pm.status !== 'GAP_ANALYSIS_READY')
    return;

  pm.rows = pm.rows.map(row => {

    const item = Object.entries(
      pm.rawQuotes || {}
    ).find(([key, q]) =>
      key === row.instrumentKey ||
      q.instrument_token === row.instrumentKey
    );

    const q = item?.[1] || {};

    const buy = Number(q.total_buy_quantity);
    const sell = Number(q.total_sell_quantity);

    const valid =
      Number.isFinite(buy) &&
      Number.isFinite(sell) &&
      buy >= 0 &&
      sell >= 0 &&
      buy + sell > 0;

    const buyPct = valid
      ? buy / (buy + sell) * 100
      : null;

    const sellPct = valid
      ? 100 - buyPct
      : null;

    const pressure = !valid
      ? 'DATA_UNAVAILABLE'
      : buyPct >= 60
      ? 'BUYING_PRESSURE'
      : sellPct >= 60
      ? 'SELLING_PRESSURE'
      : 'NEUTRAL';

    return {
      ...row,
      buyQuantity: valid ? buy : null,
      sellQuantity: valid ? sell : null,
      buyPressure: buyPct,
      sellPressure: sellPct,
      pressure,
      pressureVerified: false,
      signal: 'WAIT'
    };
  });

  pm.status = 'PRESSURE_ANALYSIS_READY';

  console.log(
    '[V18 PRE-MARKET PRESSURE]',
    JSON.stringify(pm.rows)
  );
}

console.log('[V18 PRE-MARKET PRESSURE READY]');

// END PART 9E
    
// ==========================================
// V18 PART 9F - INDEX CONSTITUENT STRENGTH
// ==========================================

function v18ConstituentStrength(stocks = []) {

  let bullish = 0;
  let bearish = 0;
  let neutral = 0;

  for (const stock of stocks) {

    if (stock.verified !== true) continue;

    const change = stock.changePct;

    if (!Number.isFinite(change)) continue;

    if (change > 0.10) bullish++;
    else if (change < -0.10) bearish++;
    else neutral++;
  }

  const total = bullish + bearish + neutral;

  const bullPct = total
    ? bullish / total * 100
    : null;

  const bearPct = total
    ? bearish / total * 100
    : null;

  return {
    bullish,
    bearish,
    neutral,
    total,
    bullPct,
    bearPct,

    strength: total < 5
      ? 'DATA_PENDING'
      : bullPct >= 70
      ? 'STRONG_BULLISH'
      : bearPct >= 70
      ? 'STRONG_BEARISH'
      : 'MIXED'
  };
}

function v18PremarketConstituents() {

  const pm = state.premarket;

  if (pm.status !== 'PRESSURE_ANALYSIS_READY')
    return;

  pm.rows = pm.rows.map(row => ({

    ...row,

    constituentStrength:
      v18ConstituentStrength(
        pm.constituents?.[row.symbol] || []
      ),

    signal: 'WAIT'
  }));

  pm.status = 'CONSTITUENT_ANALYSIS_READY';

  console.log(
    '[V18 CONSTITUENT ANALYSIS READY]'
  );
}

// END PART 9F

// ==========================================
// V18 PART 9G - GLOBAL MARKET ENGINE
// ==========================================

function v18GlobalMarketAnalysis() {

  const pm = state.premarket;

  const markets = [
    'GIFT_NIFTY',
    'DOW_JONES',
    'NASDAQ',
    'SP500',
    'NIKKEI',
    'HANG_SENG',
    'CRUDE_OIL',
    'USD_INR'
  ];

  const rows = markets.map(symbol => {

    const q = pm.globalQuotes?.[symbol];

    const change = q?.changePct;

    const valid =
      q?.verified === true &&
      Number.isFinite(change) &&
      Number.isFinite(Date.parse(q.updatedAt)) &&
      Date.now() >= Date.parse(q.updatedAt) &&
      Date.now() - Date.parse(q.updatedAt)
        <= 15 * 60 * 1000;

    return {
      symbol,
      price: valid ? q.price : null,
      changePct: valid ? change : null,
      verified: valid,

      direction: !valid
        ? 'DATA_PENDING'
        : change > 0.10
        ? 'UP'
        : change < -0.10
        ? 'DOWN'
        : 'FLAT'
    };
  });

  const gift = rows.find(
    r => r.symbol === 'GIFT_NIFTY'
  );

  pm.globalMarket = {
    rows,

    giftNiftyDirection:
      gift?.direction || 'DATA_PENDING',

    verified: rows.every(r => r.verified),

    signal: 'WAIT',

    updatedAt: new Date().toISOString()
  };

  console.log(
    '[V18 GLOBAL MARKET]',
    JSON.stringify(pm.globalMarket)
  );
}

console.log('[V18 GLOBAL MARKET ENGINE READY]');

// END PART 9G
        
  
// ==========================================
// V18 PART 9H - PRE-MARKET DIRECTION WATCH
// ==========================================

function v18PremarketWatch() {

  const pm = state.premarket;

  if (pm.status !== 'CONSTITUENT_ANALYSIS_READY')
    return;

  pm.rows = pm.rows.map(row => {

    let signal = 'WAIT';
    let score = 0;

    const gap = row.estimatedGapDirection;
    const pressure = row.pressure;
    const strength =
      row.constituentStrength?.strength;

    const gift =
      pm.globalMarket?.giftNiftyDirection;

    if (
      row.gapVerified === true &&
      row.pressureVerified === true &&
      pm.verified === true
    ) {

      if (gap === 'GAP UP') score++;
      if (gap === 'GAP DOWN') score--;

      if (pressure === 'BUYING_PRESSURE')
        score++;

      if (pressure === 'SELLING_PRESSURE')
        score--;

      if (strength === 'STRONG_BULLISH')
        score++;

      if (strength === 'STRONG_BEARISH')
        score--;

      if (gift === 'UP') score++;
      if (gift === 'DOWN') score--;

      if (score >= 3)
        signal = 'BULLISH WATCH';

      else if (score <= -3)
        signal = 'BEARISH WATCH';
    }

    return {
      ...row,
      score,
      signal,
      tradeAllowed: false,
      confirmationRequired: true,
      confirmationTime: '09:20'
    };
  });

  pm.status = 'WATCH_READY';

  console.log(
    '[V18 PRE-MARKET WATCH]',
    JSON.stringify(pm.rows)
  );
}

console.log('[V18 PRE-MARKET WATCH READY]');

// END PART 9H

// ==========================================
// V18 PART 9I - PRE-MARKET SCHEDULER
// ==========================================

let v18PremarketBusy = false;
let v18PremarketWatchDate = '';

async function v18PremarketScheduler() {

  if (v18PremarketBusy) return;
  if (!V18_PREMARKET_CONFIG.enabled) return;

  const now = new Date();

  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    }).formatToParts(now)
      .map(p => [p.type, p.value])
  );

  if (['Sat', 'Sun'].includes(parts.weekday))
    return;

  const hm = `${parts.hour}:${parts.minute}`;

  const date =
    `${parts.year}-${parts.month}-${parts.day}`;

  if (hm < '09:00' || hm >= '09:15')
    return;

  v18PremarketBusy = true;

  try {

    if (state.premarket.sessionDate !== date) {

      state.premarket = {
        sessionDate: date,
        status: 'DATA_PENDING',
        verified: false,
        rows: []
      };
    }

    if (hm < '09:09') {

      await v18FetchPremarket();

      v18PremarketComparison();
      v18PremarketGapDetection();
      v18PremarketPressure();
      v18PremarketConstituents();
      v18GlobalMarketAnalysis();
    }

    if (
      hm >= '09:10' &&
      v18PremarketWatchDate !== date
    ) {

      v18PremarketWatch();

      if (state.premarket.status === 'WATCH_READY') {

        v18PremarketWatchDate = date;

        console.log(
          '[V18 09:10 PRE-MARKET WATCH READY]'
        );
      }
    }

  } catch (error) {

    console.error(
      '[V18 PRE-MARKET SCHEDULER ERROR]',
      error.message
    );

  } finally {

    v18PremarketBusy = false;
  }
}

const v18PremarketTimer = setInterval(
  v18PremarketScheduler,
  30000
);

console.log('[V18 PRE-MARKET SCHEDULER READY]');

// END PART 9I

// ==========================================
// V18 PART 9J - PRE-MARKET VALIDATION
// ==========================================

function v18PremarketDashboard() {

  const pm = state.premarket || {};

  return {
    enabled: V18_PREMARKET_CONFIG.enabled,
    status: pm.status || 'DATA_PENDING',
    sessionDate: pm.sessionDate || null,
    updatedAt: pm.updatedAt || null,
    verified: pm.verified === true,
    rows: pm.rows || [],
    globalMarket: pm.globalMarket || null,
    watchTime: '09:10',
    confirmationTime: '09:20',
    manualTradeOnly: true,
    autoOrder: false
  };
}

function v18ValidatePremarket() {

  const checks = {

    config: !!V18_PREMARKET_CONFIG,

    dataFetch:
      typeof v18FetchPremarket === 'function',

    comparison:
      typeof v18PremarketComparison === 'function',

    gapDetection:
      typeof v18PremarketGapDetection === 'function',

    pressure:
      typeof v18PremarketPressure === 'function',

    constituents:
      typeof v18PremarketConstituents === 'function',

    globalMarket:
      typeof v18GlobalMarketAnalysis === 'function',

    watch:
      typeof v18PremarketWatch === 'function',

    scheduler:
      typeof v18PremarketScheduler === 'function',

    dashboard:
      typeof v18PremarketDashboard === 'function'
  };

  const passed =
    Object.values(checks).filter(Boolean).length;

  const total = Object.keys(checks).length;

  state.premarket.validation = {
    checks,
    passed,
    total,
    ready: passed === total,
    liveDataVerified: false
  };

  state.features.premarket =
    passed === total
      ? 'FUNCTIONS_READY'
      : 'INCOMPLETE';

  console.log(
    '[V18 PRE-MARKET VALIDATION]',
    JSON.stringify(state.premarket.validation)
  );
}

v18ValidatePremarket();

// END PART 9J

// PART 9K - DATA VERIFICATION

function v18PMVerify() {
  const pm = state.premarket;

  pm.verified = false;

  pm.verificationStatus =
    'AUCTION_FEED_REQUIRED';

  return false;
}

console.log('[V18 9K VERIFICATION READY]');
   // PART 9L - DATA FRESHNESS

function v18PMFresh() {
  const pm = state.premarket;
  const time = Date.parse(pm.updatedAt);
  const age = Date.now() - time;

  return Number.isFinite(time) &&
    age >= 0 &&
    age <= 180000;
}

console.log('[V18 9L FRESHNESS READY]');

   // PART 9M - GAP PRESSURE

function v18PMGapPressure(row) {
  if (!row.gapVerified ||
      !row.pressureVerified) {
    return 'WAIT';
  }

  if (
    row.estimatedGapDirection === 'GAP UP' &&
    row.pressure === 'BUYING_PRESSURE'
  ) return 'BULLISH WATCH';

  if (
    row.estimatedGapDirection === 'GAP DOWN' &&
    row.pressure === 'SELLING_PRESSURE'
  ) return 'BEARISH WATCH';

  return 'WAIT';
}

console.log('[V18 9M GAP PRESSURE READY]');                          
// PART 9N - GLOBAL VALIDATION

function v18PMGlobalCheck() {
  v18GlobalMarketAnalysis();

  return state.premarket.globalMarket
    ?.verified === true;
}

console.log('[V18 9N GLOBAL CHECK READY]');
// PART 9O - DIRECTION WATCH

function v18PMDirection() {
  const pm = state.premarket;

  pm.directionWatch = (pm.rows || [])
    .map(row => ({
      symbol: row.symbol,
      gap: row.estimatedGapDirection,
      pressure: row.pressure,
      signal: pm.verified && v18PMFresh()
        ? v18PMGapPressure(row)
        : 'WAIT',
      tradeAllowed: false
    }));
}

console.log('[V18 9O WATCH READY]');
// PART 9P - MOMENTUM CONFIRMATION

function v18PMConfirmation() {
  if (!signalTime()) return;

  state.premarket.confirmation =
    (state.futures || []).map(row => {

      const age = Date.now() -
        Date.parse(row.updatedAt);

      const fresh = age >= 0 &&
        age <= 30000 &&
        !state.futuresError;

      return {
        symbol: row.symbol,
        signal: fresh
          ? row.advanced?.signal || 'WAIT'
          : 'WAIT',
        source: 'UPSTOX_FUTURES',
        manualTradeOnly: true,
        autoOrder: false
      };
    });
}

console.log('[V18 9P CONFIRMATION READY]');
// PART 9Q - STATUS INTEGRATION

function v18PMStatusUpdate() {
  const pm = state.premarket;

  pm.extendedStatus = {
    fresh: v18PMFresh(),
    verified: pm.verified === true,
    globalVerified:
      pm.globalMarket?.verified === true,
    watchTime: '09:10',
    confirmationTime: '09:20',
    manualTradeOnly: true,
    autoOrder: false
  };
}

console.log('[V18 9Q STATUS READY]');
// PART 9R - FINAL INTEGRATION

function v18PMFinalEngine() {
  try {
    const p = istParts();
    const hm = `${p.hour}:${p.minute}`;

    if (['Sat', 'Sun'].includes(p.weekday))
      return;

    if (v18PremarketBusy) return;

    if (hm >= '09:00' && hm < '09:15') {
      v18PMVerify();
      v18PMGlobalCheck();

      if (hm >= '09:10')
        v18PMDirection();
    }

    if (hm >= '09:20' && hm < '15:30')
      v18PMConfirmation();

    v18PMStatusUpdate();

  } catch (error) {
    console.error(
      '[V18 PM ERROR]', error.message
    );
  }
}

setInterval(v18PMFinalEngine, 30000);

console.log('[V18 PART 9K-9R LOADED]');
console.log('[V18 LIVE VERIFICATION PENDING]');
console.log('[V18 MANUAL TRADING ONLY]');

// END PART 9R
// PART 10A - NEWS DATA ENGINE

const V18_INFO_CONFIG = {
  news: process.env.NEWS_API_URL || '',
  fundamentals:
    process.env.FUNDAMENTALS_API_URL || '',
  quarterlyResults:
    process.env.RESULTS_API_URL || '',
  bulkBlockDeals:
    process.env.DEALS_API_URL || ''
};

state.marketIntelligence = {};

async function v18InfoFetch(type) {

  const url = V18_INFO_CONFIG[type];

  if (!url) {
    state.features[type] = 'SOURCE_PENDING';
    return null;
  }

  try {
    if (new URL(url).protocol !== 'https:')
      throw new Error('HTTPS REQUIRED');

    const headers = {
      Accept: 'application/json'
    };

    const token = process.env[
      'INFO_' + type.toUpperCase() + '_TOKEN'
    ];

    if (token)
      headers.Authorization = `Bearer ${token}`;

    const response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(15000)
    });

    if (!response.ok)
      throw new Error('HTTP ' + response.status);

    const result = await response.json();

    const rows = Array.isArray(result)
      ? result : result.data;

    if (!Array.isArray(rows))
      throw new Error('INVALID DATA FORMAT');

    return rows.slice(0, 200);

  } catch (error) {
    state.features[type] = 'DATA_ERROR';

    console.error(
      '[V18 INFO ERROR]', type, error.message
    );

    return null;
  }
}

function v18InfoSave(type, rows) {

  state.marketIntelligence[type] = {
    rows,
    count: rows.length,
    fetchedAt: new Date().toISOString(),
    sourceVerified: false
  };

  state.features[type] = rows.length
    ? 'DATA_RECEIVED_UNVERIFIED'
    : 'NO_DATA';
}

async function v18NewsEngine() {

  const rows = await v18InfoFetch('news');

  if (!rows) return;

  const news = rows.filter(x =>
    x && typeof x.title === 'string' &&
    Number.isFinite(Date.parse(x.publishedAt))
  ).map(x => ({
    title: x.title.slice(0, 300),
    symbol: x.symbol || null,
    source: x.source || null,
    publishedAt: x.publishedAt,
    sentiment: 'UNVERIFIED'
  }));

  v18InfoSave('news', news);
}

console.log('[V18 10A NEWS ENGINE READY]');
// PART 10B - FUNDAMENTALS

function v18InfoNumber(value) {
  if (value == null || value === '')
    return null;

  const n = Number(value);

  return Number.isFinite(n) ? n : null;
}

async function v18FundamentalEngine() {

  const rows = await v18InfoFetch(
    'fundamentals'
  );

  if (!rows) return;

  const data = rows.filter(x =>
    x && x.symbol
  ).map(x => ({
    symbol: x.symbol,
    revenue: v18InfoNumber(x.revenue),
    profit: v18InfoNumber(x.profit),
    debt: v18InfoNumber(x.debt),
    equity: v18InfoNumber(x.equity),
    promoterHolding:
      v18InfoNumber(x.promoterHolding),
    pe: v18InfoNumber(x.pe),
    roe: v18InfoNumber(x.roe),
    period: x.period || null,
    source: x.source || null,
    strength: 'UNVERIFIED'
  }));

  v18InfoSave('fundamentals', data);
}

console.log('[V18 10B FUNDAMENTALS READY]');
// PART 10C - QUARTERLY RESULTS

async function v18QuarterlyEngine() {

  const rows = await v18InfoFetch(
    'quarterlyResults'
  );

  if (!rows) return;

  const results = rows.filter(x =>
    x && x.symbol
  ).map(x => {

    const profit = v18InfoNumber(x.profit);

    const previous = v18InfoNumber(
      x.previousYearProfit
    );

    const growth =
      profit !== null && previous > 0
      ? (profit - previous) /
        previous * 100
      : null;

    return {
      symbol: x.symbol,
      quarter: x.quarter || null,
      revenue: v18InfoNumber(x.revenue),
      profit,
      previousYearProfit: previous,
      profitGrowthPct: growth,
      announcedAt: x.announcedAt || null,
      source: x.source || null,
      result: 'UNVERIFIED'
    };
  });

  v18InfoSave('quarterlyResults', results);
}

console.log('[V18 10C RESULTS READY]');
// PART 10D - BULK BLOCK DEALS

async function v18DealsEngine() {

  const rows = await v18InfoFetch(
    'bulkBlockDeals'
  );

  if (!rows) return;

  const deals = rows.filter(x =>
    x && x.symbol
  ).map(x => {

    const quantity = v18InfoNumber(
      x.quantity
    );

    const price = v18InfoNumber(x.price);

    return {
      symbol: x.symbol,
      dealType: x.dealType || null,
      client: x.client || null,
      side: x.side || null,
      quantity,
      price,
      dealValue:
        quantity > 0 && price > 0
          ? quantity * price : null,
      date: x.date || null,
      source: x.source || null,
      verified: false
    };
  });

  v18InfoSave('bulkBlockDeals', deals);
}

console.log('[V18 10D DEALS READY]');
// PART 10E - AUTO REFRESH

let v18InfoBusy = false;

const v18InfoLastRun = {};

async function v18InfoRefresh() {

  if (v18InfoBusy) return;

  v18InfoBusy = true;

  const tasks = [
    ['news', v18NewsEngine, 300000],
    ['fundamentals',
      v18FundamentalEngine, 3600000],
    ['quarterlyResults',
      v18QuarterlyEngine, 900000],
    ['bulkBlockDeals',
      v18DealsEngine, 900000]
  ];

  try {

    for (const [name, run, interval] of tasks) {

      if (Date.now() -
          (v18InfoLastRun[name] || 0)
          < interval) continue;

      v18InfoLastRun[name] = Date.now();

      await run();
    }

  } catch (error) {

    console.error(
      '[V18 INFO REFRESH ERROR]',
      error.message
    );

  } finally {
    v18InfoBusy = false;
  }
}

setTimeout(v18InfoRefresh, 10000);

setInterval(v18InfoRefresh, 60000);

console.log('[V18 10E AUTO REFRESH READY]');
// PART 10F - FINAL VALIDATION

function v18InfoValidation() {

  const checks = {
    news:
      typeof v18NewsEngine === 'function',
    fundamentals:
      typeof v18FundamentalEngine === 'function',
    quarterlyResults:
      typeof v18QuarterlyEngine === 'function',
    bulkBlockDeals:
      typeof v18DealsEngine === 'function',
    autoRefresh:
      typeof v18InfoRefresh === 'function'
  };

  const passed = Object.values(checks)
    .filter(Boolean).length;

  state.intelligenceValidation = {
    checks,
    passed,
    total: Object.keys(checks).length,
    configuredSources:
      Object.entries(V18_INFO_CONFIG)
        .filter(([key, url]) => Boolean(url))
        .map(([key]) => key),
    liveDataVerified: false,
    manualTradeOnly: true,
    autoOrder: false
  };

  console.log(
    '[V18 INTELLIGENCE VALIDATION]',
    JSON.stringify(
      state.intelligenceValidation
    )
  );
}

v18InfoValidation();

console.log('[V18 PART 10A-10F LOADED]');
console.log('[V18 NEWS SOURCE CHECK READY]');
console.log('[V18 MANUAL TRADING ONLY]');

// END PART 10F

// ======================================
// PART 11A - BHARATSTOCK API AUTH
// ======================================

const V18_BHARAT_CONFIG = {
  API_KEY: process.env.BHARATSTOCK_API_KEY || '',
  BASE_URL: 'https://bharatstockapi.com/v1',
  DAILY_LIMIT: 60
};

async function v18BharatAuthTest() {

  if (!V18_BHARAT_CONFIG.API_KEY) {
    console.log('[V18 BHARAT] API KEY MISSING');
    return false;
  }

  try {

    const response = await fetch(
      V18_BHARAT_CONFIG.BASE_URL +
      '/stocks/RELIANCE',
      {
        headers: {
          'X-API-Key': V18_BHARAT_CONFIG.API_KEY,
          'Accept': 'application/json'
        },
        signal: AbortSignal.timeout(15000)
      }
    );

    if (!response.ok) {
      console.log(
        '[V18 BHARAT AUTH ERROR]',
        response.status
      );
      return false;
    }

    const data = await response.json();

    if (!data || typeof data !== 'object') {
      console.log('[V18 BHARAT] INVALID DATA');
      return false;
    }

    console.log('[V18 BHARAT AUTH PASS]');
    console.log('[V18 BHARAT DATA RECEIVED]');

    return true;

  } catch (error) {

    console.log(
      '[V18 BHARAT ERROR]',
      error.message
    );

    return false;
  }
}

v18BharatAuthTest();

console.log('[V18 PART 11A READY]');

// END PART 11A
// PART 11B - FUNDAMENTALS

async function v18BharatFundamentals(symbol) {

  const data = await v18BharatRequest(
    '/stocks/' + encodeURIComponent(symbol)
  );

  const m = data.metrics || {};

  return {
    symbol,
    revenue: m.revenue_ttm ?? null,
    profit: m.net_profit_ttm ?? null,
    debt: m.total_debt ?? null,
    promoterHolding: m.promoter_holding ?? null,
    pe: m.pe_ratio ?? null,
    roe: m.roe ?? null,
    source: 'BHARATSTOCK',
    fetchedAt: new Date().toISOString()
  };
}

console.log('[V18 FUNDAMENTALS ENGINE READY]');

// END PART 11B
// PART 11C - QUARTERLY RESULTS

async function v18BharatResults(symbol) {

  return await v18BharatRequest(
    '/stocks/' +
    encodeURIComponent(symbol) +
    '/financials?period_type=quarterly&page_size=4'
  );
}

console.log('[V18 RESULTS ENGINE READY]');

// END PART 11C
// PART 11D - BULK BLOCK DEALS

async function v18BharatDeals() {

  const bulk = await v18BharatRequest(
    '/deals/bulk?page_size=50'
  );

  const block = await v18BharatRequest(
    '/deals/block?page_size=50'
  );

  return {
    bulk,
    block,
    source: 'BHARATSTOCK',
    fetchedAt: new Date().toISOString()
  };
}

console.log('[V18 DEALS ENGINE READY]');

// END PART 11D
// PART 11E - API LIMIT PROTECTION

const v18BharatCache = new Map();
const v18BharatPending = new Map();

let v18BharatDay = '';
let v18BharatCount = 0;

async function v18BharatRequest(endpoint) {

  const day = new Date()
    .toISOString().slice(0, 10);

  if (v18BharatDay !== day) {
    v18BharatDay = day;
    v18BharatCount = 0;
  }

  const cached = v18BharatCache.get(endpoint);

  if (cached &&
      Date.now() - cached.time < 21600000) {
    return cached.data;
  }

  if (v18BharatPending.has(endpoint)) {
    return v18BharatPending.get(endpoint);
  }

  if (!V18_BHARAT_CONFIG.API_KEY) {
    throw new Error('BHARAT API KEY MISSING');
  }

  if (v18BharatCount >= 55) {
    throw new Error('DAILY SAFE LIMIT REACHED');
  }

  v18BharatCount++;

  const task = (async () => {

    const response = await fetch(
      V18_BHARAT_CONFIG.BASE_URL + endpoint,
      {
        headers: {
          'X-API-Key': V18_BHARAT_CONFIG.API_KEY,
          'Accept': 'application/json'
        },
        signal: AbortSignal.timeout(15000)
      }
    );

    if (response.status === 429) {
      v18BharatCount = 55;
      throw new Error('BHARAT DAILY LIMIT');
    }

    if (!response.ok) {
      throw new Error(
        'BHARAT HTTP ' + response.status
      );
    }

    const data = await response.json();

    v18BharatCache.set(endpoint, {
      data,
      time: Date.now()
    });

    console.log(
      '[V18 BHARAT USAGE]',
      v18BharatCount + '/55'
    );

    return data;

  })();

  v18BharatPending.set(endpoint, task);

  try {
    return await task;
  } finally {
    v18BharatPending.delete(endpoint);
  }
}

console.log('[V18 BHARAT CACHE READY]');
console.log('[V18 BHARAT LIMIT PROTECTION READY]');

// END PART 11E
// ======================================
// PART 11F - AUTO DATA LOADING
// ======================================

const V18_BHARAT_SYMBOLS = [
  'RELIANCE',
  'HDFCBANK',
  'ICICIBANK',
  'INFY',
  'TCS'
];

let v18BharatLoading = false;

async function v18LoadBharatData() {

  if (v18BharatLoading) return;
  if (!V18_BHARAT_CONFIG.API_KEY) return;

  v18BharatLoading = true;

  const fundamentals = [];
  const results = [];
  const errors = [];

  try {

    for (const symbol of V18_BHARAT_SYMBOLS) {

      try {

        fundamentals.push(
          await v18BharatFundamentals(symbol)
        );

        results.push({
          symbol,
          data: await v18BharatResults(symbol)
        });

      } catch (error) {

        errors.push({
          symbol,
          error: error.message
        });

      }
    }

    let deals = null;

    try {
      deals = await v18BharatDeals();
    } catch (error) {
      errors.push({
        source: 'DEALS',
        error: error.message
      });
    }

    state.bharatStock = {
      source: 'BHARATSTOCK',
      fundamentals,
      results,
      deals,
      errors,
      requestsUsed: v18BharatCount,
      dailyLimit: 60,
      updatedAt: new Date().toISOString()
    };

    console.log(
      '[V18 BHARAT FUNDAMENTALS]',
      fundamentals.length
    );

    console.log(
      '[V18 BHARAT RESULTS]',
      results.length
    );

    console.log(
      '[V18 BHARAT DEALS]',
      deals ? 'RECEIVED' : 'PENDING'
    );

    console.log(
      '[V18 BHARAT ERRORS]',
      errors.length
    );

  } finally {

    v18BharatLoading = false;

  }
}

setTimeout(v18LoadBharatData, 30000);

setInterval(
  v18LoadBharatData,
  6 * 60 * 60 * 1000
);

console.log('[V18 PART 11F READY]');

// END PART 11F
