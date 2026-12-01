'use strict';

const http = require('http');

const CONFIG = {
  VERSION: 'SMART_TRADE_INDIA_V13_LOW_RAM',

  TIMEFRAME: 5,

  EMA_FAST: 9,
  EMA_SLOW: 15,

  VOLUME_PERIOD: 20,
  VOLUME_MULTIPLIER: 1.5,

  MIN_CONDITIONS: 5,

  SCAN_LIMIT: 220,
  CONCURRENCY: 2,

  ATR_PERIOD: 14,
  SL_ATR: 1.5,

  TARGET1_RR: 1.5,
  TARGET2_RR: 2.5,

  INDEX_MIN_DELTA: 0.30,
  INDEX_MAX_DELTA: 0.40,

  MAX_SPREAD: 2,

  PORT: process.env.PORT || 10000
};

const TOKEN = process.env.UPSTOX_ACCESS_TOKEN;

const BASE = 'https://api.upstox.com';

const MASTER_URL =
  'https://assets.upstox.com/market-quote/instruments/exchange/complete.json.gz';

const state = {
  instruments: [],
  stocks: [],
  indexes: [],
  options: [],
  signals: [],
  errors: [],

  lastAlerts: new Map(),
  lastIndexOi: new Map(),

  lastScan: null,
  running: false
};

// ---------- API ----------

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

let nextApiTime = 0;

const indexApiQueue = [];
const stockApiQueue = [];

let apiQueueRunning = false;

const { AsyncLocalStorage } = require('async_hooks');

const scanContext = new AsyncLocalStorage();

async function processApiQueue() {

  if (apiQueueRunning) return;

  apiQueueRunning = true;

  try {

    while (
      indexApiQueue.length ||
      stockApiQueue.length
    ) {

      const wait = nextApiTime - Date.now();

      if (wait > 0) {
        await sleep(wait);
        continue;
      }

      const job =
        indexApiQueue.shift() ||
        stockApiQueue.shift();

      nextApiTime = Date.now() + 200;

      job();

    }

  } finally {

    apiQueueRunning = false;

  }
}

function waitForApiSlot() {

  return new Promise(resolve => {

    const mode = scanContext.getStore();

    if (mode === 'INDEX') {

      indexApiQueue.push(resolve);

    } else {

      stockApiQueue.push(resolve);

    }

    processApiQueue();

  });
}

// ---------- API RETRY ----------

async function api(path) {

  if (!TOKEN) {
    throw new Error('UPSTOX_ACCESS_TOKEN missing');
  }

  const backoff = [30000, 60000, 120000];

  for (let attempt = 0; attempt < 3; attempt++) {

    await waitForApiSlot();

    let response;

    try {

      response = await fetch(BASE + path, {
        headers: {
          Authorization: `Bearer ${TOKEN}`,
          Accept: 'application/json'
        },
        signal: AbortSignal.timeout(20000)
      });

    } catch (error) {

      console.error('[API NETWORK ERROR]', {
        attempt: attempt + 1,
        message: error.message,
        cause: error.cause?.code || error.name
      });

      if (attempt === 2) {
        throw new Error(
          `API FETCH FAILED: ${error.message}`
        );
      }

      const delay = (attempt + 1) * 2000;

      console.log('[API NETWORK RETRY]', delay);

      await sleep(delay);

      continue;
    }

    if (response.status === 429) {

      const retryAfter =
        response.headers.get('retry-after');

      const seconds = Number(retryAfter);

      const delay = retryAfter === null
        ? backoff[attempt]
        : Number.isFinite(seconds)
          ? seconds * 1000
          : Date.parse(retryAfter) - Date.now();

      const wait = Math.max(
        backoff[attempt],
        Number.isFinite(delay) ? delay : 0
      );

      nextApiTime = Math.max(
        nextApiTime,
        Date.now() + wait
      );

      console.log(
        '[API RATE LIMIT]',
        wait / 1000,
        'seconds'
      );

      if (attempt === 2) {
        throw new Error('API RATE LIMIT RETRY FAILED');
      }

      continue;
    }

    if (response.status >= 500) {

      console.log(
        '[API SERVER ERROR]',
        response.status
      );

      if (attempt === 2) {
        throw new Error(
          `UPSTOX SERVER ERROR ${response.status}`
        );
      }

      await sleep((attempt + 1) * 2000);

      continue;
    }

    if (response.status === 401 ||
        response.status === 403) {

      throw new Error(
        `UPSTOX AUTH ERROR ${response.status}`
      );
    }

    const data = await response.json();

    if (!response.ok || data.status === 'error') {
      throw new Error(JSON.stringify(data));
    }

    return data;
  }

  throw new Error('API RETRY FAILED');
}

// ---------- DATE ----------

const istDateFormatter = new Intl.DateTimeFormat(
  'en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }
);

function istDate(date = new Date()) {
  return istDateFormatter.format(date);
}

function expiryOf(value) {

  if (typeof value === 'number') {
    return istDate(new Date(value));
  }

  return String(value || '').slice(0, 10);
  }
// ========================================
// PART 2 - LOW RAM INSTRUMENT MASTER
// ========================================

async function loadInstruments() {

  const response = await fetch(MASTER_URL, {
    signal: AbortSignal.timeout(60000)
  });

  if (!response.ok) {
    throw new Error(
      'Instrument master download failed'
    );
  }

  const { Readable } = require('stream');
  const { createGunzip } = require('zlib');

  const stream = Readable
    .fromWeb(response.body)
    .pipe(createGunzip());

  const records = [];

  const masterToday = istDate();

  let depth = 0;
  let quoted = false;
  let escaped = false;
  let object = '';

  const decoder = new TextDecoder();

  console.log(
    '[LOW RAM INSTRUMENT LOADING]'
  );

  for await (const chunk of stream) {

    for (const ch of decoder.decode(
      chunk, { stream: true }
    )) {

      if (!depth && ch !== '{') continue;

      object += ch;

      if (quoted) {

        if (escaped) {

          escaped = false;

        } else if (ch === '\\') {

          escaped = true;

        } else if (ch === '"') {

          quoted = false;

        }

      } else if (ch === '"') {

        quoted = true;

      } else if (ch === '{') {

        depth++;

      } else if (ch === '}') {

        if (--depth === 0) {

          const x = JSON.parse(object);

          object = '';

          if (

            String(x.segment)
              .endsWith('_INDEX') ||

            (
              ['NSE_FO', 'BSE_FO']
                .includes(x.segment) &&

              ['FUT', 'CE', 'PE']
                .includes(x.instrument_type) &&

              expiryOf(x.expiry) >= masterToday
            )

          ) {

            records.push({

              segment: x.segment,

              instrument_type:
                x.instrument_type,

              underlying_type:
                x.underlying_type,

              underlying_symbol:
                x.underlying_symbol,

              underlying_key:
                x.underlying_key,

              instrument_key:
                x.instrument_key,

              expiry: x.expiry,

              trading_symbol:
                x.trading_symbol,

              name: x.name,

              strike_price:
                x.strike_price,

              lot_size: x.lot_size

            });

          }

        }

      }

    }

  }

  if (depth || quoted) {

    throw new Error(
      'Incomplete instrument master'
    );

  }

  console.log(
    '[FILTERED MASTER]',
    records.length
  );

  // ---------- NSE F&O STOCKS ----------

  const futures = records.filter(x =>

    x.segment === 'NSE_FO' &&

    x.instrument_type === 'FUT' &&

    x.underlying_type === 'EQUITY' &&

    x.underlying_symbol &&

    x.instrument_key &&

    x.underlying_key &&

    x.expiry &&

    expiryOf(x.expiry) >= masterToday

  );

  const nearest = new Map();

  for (const item of futures) {

    const symbol =
      item.underlying_symbol;

    const old = nearest.get(symbol);

    if (

      !old ||

      expiryOf(item.expiry) <
      expiryOf(old.expiry)

    ) {

      nearest.set(symbol, item);

    }

  }

  state.stocks = [...nearest.values()];

  console.log(

    '[NSE F&O STOCKS]',

    state.stocks.length

  );

  // ---------- FOUR INDEXES ONLY ----------

  const normalizeIndexName = value =>

    String(value || '')

      .toUpperCase()

      .replace(/[^A-Z0-9]/g, '');

  const wantedIndexes = new Set([

    'NIFTY',

    'NIFTY50',

    'NIFTYBANK',

    'BANKNIFTY',

    'NIFTYFINSERVICE',

    'FINNIFTY',

    'NIFTYFINANCIALSERVICES',

    'SENSEX'

  ]);

  state.indexes = records.filter(x => {

    const segment =
      String(x.segment || '');

    const name = normalizeIndexName(

      x.trading_symbol ||

      x.name ||

      x.underlying_symbol ||

      ''

    );

    return (

      segment.endsWith('_INDEX') &&

      wantedIndexes.has(name) &&

      Boolean(x.instrument_key)

    );

  });

  console.log(

    '[V13 SELECTED INDEXES]',

    state.indexes.map(x => ({

      name: x.trading_symbol,

      segment: x.segment,

      key: x.instrument_key

    }))

  );

  // ---------- LOW RAM FILTER ----------

  const allowedKeys = new Set([

    ...state.stocks.map(
      x => x.underlying_key
    ),

    ...state.indexes.map(
      x => x.instrument_key
    )

  ]);

  // Retain required futures only.

  state.instruments = records.filter(x =>

    x.instrument_type === 'FUT' &&

    allowedKeys.has(x.underlying_key)

  );

  // ---------- OPTION CONTRACTS ----------

  state.options = records.filter(x =>

    allowedKeys.has(x.underlying_key) &&

    ['NSE_FO', 'BSE_FO']
      .includes(x.segment) &&

    ['CE', 'PE']
      .includes(x.instrument_type) &&

    x.underlying_key &&

    x.instrument_key &&

    x.expiry

  );

  console.log(

    '[OPTION CONTRACTS]',

    state.options.length

  );

  console.log(

    '[INSTRUMENT LOADING SUCCESS]'

  );

  console.log(

    '[RAM USAGE MB]',

    Math.round(
      process.memoryUsage().rss /
      1024 / 1024
    )

  );

  return {

    stockFutures:
      state.stocks.length,

    indexes: state.indexes.map(x => ({

      symbol: x.trading_symbol,

      key: x.instrument_key

    })),

    options: state.options.length

  };

}

// ========================================
// INDEX FUTURES SELECTION
// ========================================

function getIndexFutureKey(item) {

  const today = istDate();

  const futures = state.instruments.filter(x =>

    ['NSE_FO', 'BSE_FO']
      .includes(x.segment) &&

    x.instrument_type === 'FUT' &&

    x.underlying_key === item.underlyingKey &&

    x.instrument_key &&

    expiryOf(x.expiry) >= today

  );

  futures.sort((a, b) =>

    expiryOf(a.expiry).localeCompare(

      expiryOf(b.expiry)

    )

  );

  const selected = futures[0];

  if (!selected) {

    console.error(

      '[INDEX FUTURE NOT FOUND]',

      item.symbol

    );

    return null;

  }

  console.log(

    '[FUTURE SELECTED]',

    {

      symbol: item.symbol,

      key: selected.instrument_key,

      contract: selected.trading_symbol,

      expiry: expiryOf(selected.expiry)

    }

  );

  return selected.instrument_key;

}

// ========================================
// PART 3 - LOW RAM LIVE CANDLE ENGINE
// ========================================

const CACHE_CONFIG = {

  INDEX_HISTORY_LIMIT: 250,

  STOCK_HISTORY_LIMIT: 60,

  DAILY_HISTORY_LIMIT: 110,

  MAX_HISTORY_KEYS: 500,

  MAX_DAILY_KEYS: 250,

  INTRADAY_CACHE_MS: 10000,

  MAX_INTRADAY_KEYS: 32

};

const historicalCandleCache = new Map();

const dailyCandleCache = new Map();

const intradayCandleCache = new Map();

const pendingCandleRequests = new Map();

// ---------- LIMITED MEMORY CACHE ----------

function setLimitedCache(
  cache,
  key,
  value,
  limit
) {

  cache.delete(key);

  cache.set(key, value);

  while (cache.size > limit) {

    const oldest =
      cache.keys().next().value;

    cache.delete(oldest);

  }

}

function getLimitedCache(cache, key) {

  const value = cache.get(key);

  if (value !== undefined) {

    cache.delete(key);

    cache.set(key, value);

  }

  return value;

}

// ---------- DUPLICATE REQUEST PROTECTION ----------

async function sharedRequest(key, task) {

  if (pendingCandleRequests.has(key)) {

    return pendingCandleRequests.get(key);

  }

  const promise = Promise.resolve()
    .then(task);

  pendingCandleRequests.set(
    key,
    promise
  );

  try {

    return await promise;

  } finally {

    pendingCandleRequests.delete(key);

  }

}

// ---------- COMPLETED CANDLES ONLY ----------

function normalizeCandles(rows) {

  const now = Date.now();

  const unique = new Map();

  for (const c of rows || []) {

    if (!Array.isArray(c)) continue;

    const time =
      new Date(c[0]).getTime();

    if (!Number.isFinite(time)) continue;

    // Ignore running 5-minute candle.

    if (time + 300000 > now) continue;

    const open = Number(c[1]);

    const high = Number(c[2]);

    const low = Number(c[3]);

    const close = Number(c[4]);

    if (

      ![open, high, low, close]
        .every(Number.isFinite) ||

      open <= 0 ||

      close <= 0 ||

      high < low

    ) {

      continue;

    }

    unique.set(time, {

      time: c[0],

      open,

      high,

      low,

      close,

      volume: c[5] == null
        ? null : Number(c[5]),

      oi: c[6] == null
        ? null : Number(c[6])

    });

  }

  return [...unique.values()].sort(

    (a, b) =>

      new Date(a.time) -

      new Date(b.time)

  );

}

// ========================================
// LIVE 5 MINUTE CANDLES
// ========================================

async function getCandles(instrumentKey) {

  const isIndex =
    scanContext.getStore() === 'INDEX';

  const limit = isIndex

    ? CACHE_CONFIG.INDEX_HISTORY_LIMIT

    : CACHE_CONFIG.STOCK_HISTORY_LIMIT;

  const requestKey =

    `5MIN:${instrumentKey}:${limit}`;

  return sharedRequest(
    requestKey,
    async () => {

      const today = istDate();

      const key =
        encodeURIComponent(instrumentKey);

      let cached = getLimitedCache(

        historicalCandleCache,

        requestKey

      );

      // ---------- HISTORICAL CACHE ----------

      if (!cached || cached.date !== today) {

        const days = isIndex ? 25 : 10;

        const from = istDate(

          new Date(

            Date.now() -

            days * 86400000

          )

        );

        const yesterday = istDate(

          new Date(

            Date.now() - 86400000

          )

        );

        const history = await api(

          `/v3/historical-candle/${key}/minutes/5/${yesterday}/${from}`

        );

        const candles =

          (history.data?.candles || [])

            .filter(c =>

              istDate(new Date(c[0])) < today

            )

            .sort((a, b) =>

              new Date(b[0]) -

              new Date(a[0])

            )

            .slice(0, limit);

        cached = {

          date: today,

          candles

        };

        if (candles.length >= 30) {

          setLimitedCache(

            historicalCandleCache,

            requestKey,

            cached,

            CACHE_CONFIG.MAX_HISTORY_KEYS

          );

        }

        console.log(

          '[HISTORY CACHE LOADED]',

          instrumentKey,

          candles.length

        );

      }

      // ---------- LIVE INTRADAY CACHE ----------

      const currentSlot = Math.floor(

        Date.now() / 300000

      );

      const liveCache = getLimitedCache(

        intradayCandleCache,

        requestKey

      );

      if (

        liveCache &&

        liveCache.slot === currentSlot &&

        Date.now() - liveCache.time <

          CACHE_CONFIG.INTRADAY_CACHE_MS

      ) {

        return liveCache.candles;

      }

      // ---------- LIVE UPSTOX DATA ----------

      const intraday = await api(

        `/v3/historical-candle/intraday/${key}/minutes/5`

      );

      const candles = normalizeCandles([

        ...cached.candles,

        ...(intraday.data?.candles || [])

      ]).slice(-limit);

      setLimitedCache(

        intradayCandleCache,

        requestKey,

        {

          time: Date.now(),

          slot: currentSlot,

          candles

        },

        CACHE_CONFIG.MAX_INTRADAY_KEYS

      );

      return candles;

    }

  );

}

// ========================================
// STOCK DAILY EMA CANDLES
// ========================================

async function getDailyCandles(instrumentKey) {

  const today = istDate();

  const cached = getLimitedCache(

    dailyCandleCache,

    instrumentKey

  );

  if (cached && cached.date === today) {

    return cached.candles;

  }

  return sharedRequest(

    `DAILY:${instrumentKey}`,

    async () => {

      const key = encodeURIComponent(

        instrumentKey

      );

      const from = istDate(

        new Date(

          Date.now() - 150 * 86400000

        )

      );

      const yesterday = istDate(

        new Date(

          Date.now() - 86400000

        )

      );

      const response = await api(

        `/v3/historical-candle/${key}/days/1/${yesterday}/${from}`

      );

      const candles =

        (response.data?.candles || [])

          .map(c => ({

            time: c[0],

            close: Number(c[4])

          }))

          .filter(c =>

            Number.isFinite(c.close) &&

            c.close > 0 &&

            istDate(new Date(c.time)) < today

          )

          .sort((a, b) =>

            new Date(a.time) -

            new Date(b.time)

          )

          .slice(

            -CACHE_CONFIG.DAILY_HISTORY_LIMIT

          );

      if (candles.length >= 30) {

        setLimitedCache(

          dailyCandleCache,

          instrumentKey,

          {

            date: today,

            candles

          },

          CACHE_CONFIG.MAX_DAILY_KEYS

        );

      }

      return candles;

    }

  );

}

// ========================================
// INDEX SPOT + FUTURES OI + VOLUME
// ========================================

async function getIndexCandles(item) {

  const futureKey = getIndexFutureKey(item);

  if (!futureKey) {

    throw new Error(

      'INDEX FUTURE NOT AVAILABLE'

    );

  }

  const [spotCandles, futureCandles] =

    await Promise.all([

      getCandles(item.instrumentKey),

      getCandles(futureKey)

    ]);

  const futureMap = new Map(

    futureCandles.map(c => [

      new Date(c.time).getTime(),

      c

    ])

  );

  const lastSpot = spotCandles.at(-1);

  const lastFuture = futureCandles.at(-1);

  console.log(

    '[INDEX DATA CHECK]',

    JSON.stringify({

      symbol: item.symbol,

      futureKey,

      spotCount: spotCandles.length,

      futureCount: futureCandles.length,

      spotTime: lastSpot?.time,

      futureTime: lastFuture?.time,

      volume: lastFuture?.volume,

      oi: lastFuture?.oi,

      matched: lastSpot

        ? futureMap.has(

            new Date(lastSpot.time).getTime()

          )

        : false

    })

  );

  return spotCandles.map(c => {

    const time =

      new Date(c.time).getTime();

    const future = futureMap.get(time);

    const validOI =

      future &&

      Number.isFinite(future.oi) &&

      future.oi > 0;

    const validVolume =

      future &&

      Number.isFinite(future.volume) &&

      future.volume >= 0;

    if (c === lastSpot) {

      console.log(

        '[INDEX OI CHECK]',

        {

          symbol: item.symbol,

          futureKey,

          candleTime: c.time,

          matched: Boolean(future),

          oi: validOI

            ? future.oi : null,

          volume: validVolume

            ? future.volume : null,

          oiAvailable: Boolean(validOI)

        }

      );

    }

    return {

      ...c,

      volume: validVolume

        ? future.volume : null,

      oi: validOI

        ? future.oi : null

    };

  });

}

// ========================================
// EMA CALCULATION
// ========================================

function EMA(values, period) {

  if (

    !Array.isArray(values) ||

    values.length < period ||

    !values.every(Number.isFinite)

  ) {

    return null;

  }

  const k = 2 / (period + 1);

  let result = 0;

  for (let i = 0; i < period; i++) {

    result += values[i];

  }

  result /= period;

  for (

    let i = period;

    i < values.length;

    i++

  ) {

    result =

      values[i] * k +

      result * (1 - k);

  }

  return result;

}

// ---------- AVERAGE ----------

function average(values) {

  if (!values.length) return 0;

  let total = 0;

  for (const value of values) {

    total += value;

  }

  return total / values.length;

}

// ========================================
// LOW RAM ATR CALCULATION
// ========================================

function ATR(candles, period = 14) {

  if (candles.length < period + 1) {

    return null;

  }

  let total = 0;

  const start = candles.length - period;

  for (

    let i = start;

    i < candles.length;

    i++

  ) {

    const c = candles[i];

    const p = candles[i - 1];

    total += Math.max(

      c.high - c.low,

      Math.abs(c.high - p.close),

      Math.abs(c.low - p.close)

    );

  }

  return total / period;

}

// ========================================
// EXACT EMA 9/15 CROSS
// ========================================

function detectEMACross(closes) {

  if (

    closes.length < 30 ||

    !closes.every(Number.isFinite)

  ) {

    return 'NONE';

  }

  const previousCloses =

    closes.slice(0, -1);

  const currentFast =

    EMA(closes, CONFIG.EMA_FAST);

  const currentSlow =

    EMA(closes, CONFIG.EMA_SLOW);

  const previousFast =

    EMA(previousCloses, CONFIG.EMA_FAST);

  const previousSlow =

    EMA(previousCloses, CONFIG.EMA_SLOW);

  if (

    previousFast <= previousSlow &&

    currentFast > currentSlow

  ) {

    return 'UP';

  }

  if (

    previousFast >= previousSlow &&

    currentFast < currentSlow

  ) {

    return 'DOWN';

  }

  return 'NONE';

}

// ========================================
// RECENT 3 CANDLE CROSS - INDEX ONLY
// ========================================

function detectRecentIndexCross(candles) {

  const last = candles.at(-1);

  if (!last) return 'NONE';

  const today = istDate(

    new Date(last.time)

  );

  const closes = candles.map(

    c => c.close

  );

  if (!closes.every(Number.isFinite)) {

    return 'NONE';

  }

  for (

    let offset = 0;

    offset < 3;

    offset++

  ) {

    const end =

      candles.length - 1 - offset;

    if (end < 29) break;

    const candle = candles[end];

    if (

      istDate(new Date(candle.time)) !== today

    ) {

      break;

    }

    if (

      new Date(last.time).getTime() -

      new Date(candle.time).getTime()

      !== offset * 300000

    ) {

      break;

    }

    const cross = detectEMACross(

      closes.slice(0, end + 1)

    );

    if (cross !== 'NONE') {

      return cross;

    }

  }

  return 'NONE';

}

// ========================================
// CACHE CLEANUP
// ========================================

function cleanupCandleCaches() {

  const today = istDate();

  const now = Date.now();

  for (

    const [key, value]

    of historicalCandleCache

  ) {

    if (value.date !== today) {

      historicalCandleCache.delete(key);

    }

  }

  for (

    const [key, value]

    of dailyCandleCache

  ) {

    if (value.date !== today) {

      dailyCandleCache.delete(key);

    }

  }

  for (

    const [key, value]

    of intradayCandleCache

  ) {

    if (now - value.time > 60000) {

      intradayCandleCache.delete(key);

    }

  }

}

const candleCleanupTimer = setInterval(

  cleanupCandleCaches,

  60000

);

candleCleanupTimer.unref();

// ========================================
// PART 4 - LIVE SIGNAL ENGINE
// ========================================

function analyseInstrument(
  item,
  candles,
  dailyCandles = [],
  spotCandles = []
) {

  if (!candles || candles.length < 30) {

    return null;

  }

  const isIndex =
    item.marketType === 'INDEX';

  const isStock =
    item.marketType === 'STOCK';

  const closes =
    candles.map(c => c.close);

  if (!closes.every(Number.isFinite)) {

    return null;

  }

  const last = candles.at(-1);

  const prev = candles.at(-2);

  const today = istDate();

  const lastDate =
    istDate(new Date(last.time));

  const prevDate =
    istDate(new Date(prev.time));

  // ======================================
  // FIRST MARKET CANDLE PROTECTION
  // ======================================

  const firstIndexCandle =

    isIndex &&

    lastDate === today &&

    prevDate < today &&

    last.time.slice(11, 16) === '09:15' &&

    prev.time.slice(11, 16) === '15:25';

  if (

    lastDate !== today ||

    (!firstIndexCandle &&
      prevDate !== today)

  ) {

    return null;

  }

  // ======================================
  // SIGNAL FRESHNESS PROTECTION
  // ======================================

  const candleEnd =

    new Date(last.time).getTime() +

    300000;

  const candleAge =
    Date.now() - candleEnd;

  if (

    !Number.isFinite(candleAge) ||

    candleAge < 0 ||

    candleAge >= 300000

  ) {

    if (isIndex) {

      console.log(

        '[STALE CANDLE REJECT]',

        item.symbol,

        last.time,

        Math.round(candleAge / 1000)

      );

    }

    return null;

  }

  if (

    !firstIndexCandle &&

    new Date(last.time).getTime() -

    new Date(prev.time).getTime()

    !== 300000

  ) {

    return null;

  }

  // ======================================
  // INDEX 5 MIN / STOCK DAILY EMA
  // ======================================

  let emaCloses = closes;

  if (isStock) {

    if (dailyCandles.length < 30) {

      return null;

    }

    const spotLast = spotCandles.at(-1);

    if (

      !spotLast ||

      !Number.isFinite(spotLast.close) ||

      spotLast.close <= 0 ||

      new Date(spotLast.time).getTime() !==

      new Date(last.time).getTime()

    ) {

      return null;

    }

    const previousSession =
      spotCandles.findLast(c =>

        istDate(new Date(c.time)) < today

      );

    if (

      previousSession &&

      istDate(
        new Date(dailyCandles.at(-1).time)
      ) !==

      istDate(
        new Date(previousSession.time)
      )

    ) {

      return null;

    }

    emaCloses = [

      ...dailyCandles.map(c => c.close),

      spotLast.close

    ];

  }

  const ema9 = EMA(

    emaCloses,

    CONFIG.EMA_FAST

  );

  const ema15 = EMA(

    emaCloses,

    CONFIG.EMA_SLOW

  );

  if (

    !Number.isFinite(ema9) ||

    !Number.isFinite(ema15)

  ) {

    return null;

  }

  // ======================================
  // RECENT 3 CANDLE INDEX EMA CROSS
  // ======================================

  const cross = isIndex

    ? detectRecentIndexCross(candles)

    : detectEMACross(emaCloses);

  // ======================================
  // ATR RISK CALCULATION
  // ======================================

  const atr = ATR(

    candles,

    CONFIG.ATR_PERIOD

  );

  if (

    !Number.isFinite(atr) ||

    atr <= 0

  ) {

    return null;

  }

  // ======================================
  // VOLUME 1.5X CONFIRMATION
  // ======================================

  const volumeHistory = candles

    .slice(
      -(CONFIG.VOLUME_PERIOD + 1),
      -1
    )

    .map(c => c.volume);

  if (

    volumeHistory.length !==

      CONFIG.VOLUME_PERIOD ||

    !volumeHistory.every(

      x => Number.isFinite(x) && x >= 0

    ) ||

    !Number.isFinite(last.volume) ||

    !Number.isFinite(prev.volume) ||

    last.volume <= 0

  ) {

    if (isIndex) {

      console.log(

        '[VOLUME DATA NOT AVAILABLE]',

        item.symbol

      );

    }

    return null;

  }

  const volumeAverage =

    average(volumeHistory);

  if (volumeAverage <= 0) {

    return null;

  }

  const volumeRatio =

    last.volume / volumeAverage;

  const volumeChange =

    last.volume - prev.volume;

  const volumeChangePct =

    prev.volume > 0

      ? (volumeChange / prev.volume) * 100

      : null;

  const volumeIncrease =

    last.volume > prev.volume &&

    volumeRatio >= CONFIG.VOLUME_MULTIPLIER;

  // ======================================
  // REAL FUTURES OI CONFIRMATION
  // ======================================

  if (

    !Number.isFinite(last.oi) ||

    !Number.isFinite(prev.oi) ||

    last.oi <= 0 ||

    prev.oi <= 0

  ) {

    if (isIndex) {

      console.log(

        '[OI DATA NOT AVAILABLE]',

        item.symbol

      );

    }

    return null;

  }

  const oiChangeValue =

    last.oi - prev.oi;

  const oiChange =

    (oiChangeValue / prev.oi) * 100;

  const oiIncrease =

    last.oi > prev.oi &&

    oiChangeValue > 0 &&

    oiChange > 0;

  // ======================================
  // PRICE CONFIRMATION
  // ======================================

  const priceChange =

    last.close - prev.close;

  const priceChangePct =

    prev.close > 0

      ? (priceChange / prev.close) * 100

      : null;

  const priceIncrease =

    priceChange > 0;

  const priceDecrease =

    priceChange < 0;

  // ======================================
  // EMA TREND FILTER
  // ======================================

  const bullishTrend =

    ema9 > ema15 &&

    last.close > ema9 &&

    last.close > ema15;

  const bearishTrend =

    ema9 < ema15 &&

    last.close < ema9 &&

    last.close < ema15;

  // ======================================
  // BULLISH 5/5 CONDITIONS
  // ======================================

  const buy = {

    emaCross: isIndex

      ? cross === 'UP' && bullishTrend

      : cross === 'UP' && ema9 > ema15,

    priceIncrease:

      priceIncrease,

    volumeIncrease:

      volumeIncrease,

    oiIncrease:

      oiIncrease,

    bullishCandle:

      last.close > last.open

  };

  // ======================================
  // BEARISH 5/5 CONDITIONS
  // ======================================

  const sell = {

    emaCross: isIndex

      ? cross === 'DOWN' && bearishTrend

      : cross === 'DOWN' && ema9 < ema15,

    priceDecrease:

      priceDecrease,

    volumeIncrease:

      volumeIncrease,

    oiIncrease:

      oiIncrease,

    bearishCandle:

      last.close < last.open

  };

  const buyCount =

    Object.values(buy)

      .filter(Boolean).length;

  const sellCount =

    Object.values(sell)

      .filter(Boolean).length;

  // ======================================
  // INDEX LIVE CONFIRMATION LOG
  // ======================================

  if (isIndex) {

    console.log(

      '[INDEX CONFIRMATION]',

      JSON.stringify({

        symbol: item.symbol,

        ema9,

        ema15,

        cross,

        price: last.close,

        previousPrice: prev.close,

        priceChange,

        priceChangePct,

        volume: last.volume,

        previousVolume: prev.volume,

        volumeAverage,

        volumeChange,

        volumeChangePct,

        volumeRatio,

        volumeIncrease,

        oi: last.oi,

        previousOI: prev.oi,

        oiChange,

        oiChangeValue,

        oiIncrease,

        bullishTrend,

        bearishTrend,

        buyConditions: buy,

        sellConditions: sell,

        buyCount,

        sellCount,

        candleTime: last.time,

        candleAgeSeconds:

          Math.round(candleAge / 1000)

      })

    );

  }

  // ======================================
  // ALL 5 CONDITIONS REQUIRED
  // ======================================

  let signal = 'WAIT';

  if (

    buyCount === CONFIG.MIN_CONDITIONS &&

    (!isIndex || bullishTrend)

  ) {

    signal = 'VERY_STRONG_BUY';

  } else if (

    sellCount === CONFIG.MIN_CONDITIONS &&

    (!isIndex || bearishTrend)

  ) {

    signal = 'VERY_STRONG_SELL';

  }

  if (signal === 'WAIT') {

    if (isIndex) {

      console.log(

        '[INDEX CONFIRMATION WAIT]',

        item.symbol,

        'EMA:', cross,

        'BUY:', buyCount + '/5',

        'SELL:', sellCount + '/5'

      );

    }

    return null;

  }

  // ======================================
  // AUTOMATIC TRADE DIRECTION
  // ======================================

  const isBuy =

    signal === 'VERY_STRONG_BUY';

  const action = isIndex

    ? (isBuy ? 'SELL PE' : 'SELL CE')

    : (isBuy ? 'BUY CE' : 'BUY PE');

  console.log(

    '[TECHNICAL CONFIRMATION 5/5]',

    JSON.stringify({

      symbol: item.symbol,

      signal,

      action,

      confirmation: '5/5',

      candleTime: last.time

    })

  );

  // ======================================
  // ENTRY SL TARGET
  // ======================================

  const risk =

    atr * CONFIG.SL_ATR;

  const entry = last.close;

  return {

    symbol: item.symbol,

    marketType: item.marketType,

    instrumentKey: item.instrumentKey,

    underlyingKey: item.underlyingKey,

    signal,

    action,

    confirmation: '5/5',

    cross,

    conditions: isBuy ? buy : sell,

    entry,

    stopLoss: isBuy

      ? entry - risk

      : entry + risk,

    target1: isBuy

      ? entry + risk * CONFIG.TARGET1_RR

      : entry - risk * CONFIG.TARGET1_RR,

    target2: isBuy

      ? entry + risk * CONFIG.TARGET2_RR

      : entry - risk * CONFIG.TARGET2_RR,

    ema9,

    ema15,

    priceChange,

    priceChangePct,

    volume: last.volume,

    previousVolume: prev.volume,

    volumeAverage,

    volumeRatio,

    volumeChange,

    volumeChangePct,

    oi: last.oi,

    previousOI: prev.oi,

    oiChange,

    oiChangeValue,

    oiSource: isIndex

      ? 'INDEX_FUTURES'

      : 'STOCK_FUTURES',

    volumeSource: isIndex

      ? 'INDEX_FUTURES'

      : 'STOCK_FUTURES',

    candleTime: last.time,

    timeframe: isStock

      ? '1D'

      : '5min',

    confirmationTimeframe: '5min',

    dataSource: 'UPSTOX',

    candleClosed: true

  };

}

// ========================================
// PART 5 - AUTOMATIC OPTION SELECTION
// ========================================

const OPTION_CONFIG = {

  MIN_PREMIUM: 5,

  MAX_PREMIUM: 1000,

  STOCK_MIN_DELTA: 0.50,

  STOCK_MAX_DELTA: 0.80,

  STOP_LOSS_PERCENT: 20,

  TARGET1_PERCENT: 30,

  TARGET2_PERCENT: 50,

  CAPITAL: 120000,

  MAX_RISK: 1200,

  RISK_FILTER_ENABLED: false

};

// ========================================
// AUTOMATIC STRIKE SELECTION
// ========================================

async function selectStrike(signal) {

  const isIndex =

    signal.marketType === 'INDEX';

  const isBuy =

    signal.signal === 'VERY_STRONG_BUY';

  const side = isIndex

    ? (isBuy ? 'PE' : 'CE')

    : (isBuy ? 'CE' : 'PE');

  const today = istDate();

  let expiry = null;

  // ---------- NEAREST EXPIRY ----------

  for (const x of state.options) {

    if (

      x.underlying_key !==
        signal.underlyingKey ||

      x.instrument_type !== side

    ) {

      continue;

    }

    const date = expiryOf(x.expiry);

    if (date < today) continue;

    if (!expiry || date < expiry) {

      expiry = date;

    }

  }

  if (!expiry) {

    console.log(

      '[OPTION EXPIRY NOT FOUND]',

      signal.symbol

    );

    return null;

  }

  // ---------- LOW RAM CONTRACT MAP ----------

  const contracts = new Map();

  for (const x of state.options) {

    if (

      x.underlying_key ===
        signal.underlyingKey &&

      x.instrument_type === side &&

      expiryOf(x.expiry) === expiry

    ) {

      contracts.set(

        x.instrument_key,

        x

      );

    }

  }

  // ---------- LIVE OPTION CHAIN ----------

  const key = encodeURIComponent(

    signal.underlyingKey

  );

  const response = await api(

    `/v2/option/chain?instrument_key=${key}&expiry_date=${expiry}`

  );

  const rows = response.data;

  if (!Array.isArray(rows)) {

    console.log(

      '[INVALID OPTION CHAIN]',

      signal.symbol

    );

    return null;

  }

  const choices = [];

  let rejected = 0;

  let maxVolume = 1;

  let maxOI = 1;

  // ======================================
  // OPTION FILTERS
  // ======================================

  for (const row of rows) {

    const option = side === 'CE'

      ? row.call_options

      : row.put_options;

    if (!option) continue;

    const contract = contracts.get(

      option.instrument_key

    );

    if (!contract) continue;

    const md = option.market_data || {};

    const greeks =

      option.option_greeks || {};

    const ltp = Number(md.ltp);

    const bid = Number(md.bid_price);

    const ask = Number(md.ask_price);

    const delta = Number(greeks.delta);

    const oi = Number(md.oi);

    const volume = Number(md.volume);

    const strike = Number(

      contract.strike_price

    );

    const lotSize = Number(

      contract.lot_size

    );

    const spot = Number(

      row.underlying_spot_price

    );

    // ---------- VALID DATA ----------

    if (

      ![

        ltp, bid, ask,

        delta, oi, volume,

        strike, lotSize, spot

      ].every(Number.isFinite) ||

      ltp <= 0 ||

      bid <= 0 ||

      ask <= 0 ||

      ask < bid ||

      oi <= 0 ||

      volume <= 0 ||

      strike <= 0 ||

      spot <= 0 ||

      lotSize <= 0

    ) {

      rejected++;

      continue;

    }

    // ---------- EXECUTABLE ENTRY ----------

    const entry = isIndex ? bid : ask;

    // ---------- PREMIUM FILTER ----------

    if (

      entry < OPTION_CONFIG.MIN_PREMIUM ||

      entry > OPTION_CONFIG.MAX_PREMIUM ||

      ltp < OPTION_CONFIG.MIN_PREMIUM ||

      ltp > OPTION_CONFIG.MAX_PREMIUM

    ) {

      rejected++;

      continue;

    }

    // ---------- INDEX OTM ONLY ----------

    if (isIndex) {

      const isOTM = side === 'CE'

        ? strike > spot

        : strike < spot;

      if (!isOTM) {

        rejected++;

        continue;

      }

    }

    // ---------- DELTA FILTER ----------

    const minDelta = isIndex

      ? CONFIG.INDEX_MIN_DELTA

      : OPTION_CONFIG.STOCK_MIN_DELTA;

    const maxDelta = isIndex

      ? CONFIG.INDEX_MAX_DELTA

      : OPTION_CONFIG.STOCK_MAX_DELTA;

    const deltaPass = side === 'CE'

      ? delta >= minDelta &&

        delta <= maxDelta

      : delta <= -minDelta &&

        delta >= -maxDelta;

    if (!deltaPass) {

      rejected++;

      continue;

    }

    // ---------- SPREAD FILTER ----------

    const spread =

      ((ask - bid) / bid) * 100;

    if (spread > CONFIG.MAX_SPREAD) {

      rejected++;

      continue;

    }

    // ---------- RISK PER LOT ----------

    const riskPerLot =

      entry *

      (OPTION_CONFIG.STOP_LOSS_PERCENT / 100) *

      lotSize;

    if (

      OPTION_CONFIG.RISK_FILTER_ENABLED &&

      riskPerLot > OPTION_CONFIG.MAX_RISK

    ) {

      rejected++;

      continue;

    }

    maxVolume = Math.max(

      maxVolume,

      volume

    );

    maxOI = Math.max(

      maxOI,

      oi

    );

    choices.push({

      symbol: contract.trading_symbol,

      instrumentKey:

        contract.instrument_key,

      strike,

      expiry,

      side,

      lotSize,

      ltp,

      entry,

      bid,

      ask,

      delta,

      oi,

      volume,

      spread,

      spotPrice: spot,

      distance: Math.abs(strike - spot),

      riskPerLot

    });

  }

  // ======================================
  // SMART OPTION RANKING
  // ======================================

  const preferredDelta = isIndex

    ? 0.35

    : 0.65;

  const deltaRange = isIndex

    ? 0.05

    : 0.15;

  function score(x) {

    const volumeScore =

      (x.volume / maxVolume) * 40;

    const oiScore =

      (x.oi / maxOI) * 30;

    const deltaScore =

      (1 - Math.min(

        Math.abs(

          Math.abs(x.delta) -

          preferredDelta

        ) / deltaRange,

        1

      )) * 20;

    const spreadScore =

      (1 - Math.min(

        x.spread / CONFIG.MAX_SPREAD,

        1

      )) * 10;

    return (

      volumeScore +

      oiScore +

      deltaScore +

      spreadScore

    );

  }

  // ---------- BEST STRIKE ----------

  let selected = null;

  let bestScore = -Infinity;

  for (const option of choices) {

    const currentScore = score(option);

    if (

      currentScore > bestScore ||

      (

        currentScore === bestScore &&

        selected &&

        option.distance < selected.distance

      )

    ) {

      selected = option;

      bestScore = currentScore;

    }

  }

  console.log(

    '[OPTION FILTER SUMMARY]',

    JSON.stringify({

      symbol: signal.symbol,

      side,

      expiry,

      accepted: choices.length,

      rejected

    })

  );

  if (!selected) {

    console.log(

      '[OPTION SELECTION WAIT]',

      signal.symbol,

      side

    );

    return null;

  }

  console.log(

    '[OPTION SELECTED]',

    JSON.stringify({

      symbol: signal.symbol,

      side: selected.side,

      strike: selected.strike,

      expiry: selected.expiry,

      premium: selected.ltp,

      entry: selected.entry,

      bid: selected.bid,

      ask: selected.ask,

      delta: selected.delta,

      oi: selected.oi,

      volume: selected.volume,

      spread: selected.spread,

      lotSize: selected.lotSize,

      riskPerLot: selected.riskPerLot

    })

  );

  return selected;

}

// ========================================
// OPTION ENTRY / STOP LOSS / TARGET
// ========================================

function round2(value) {

  return Math.round(

    (value + Number.EPSILON) * 100

  ) / 100;

}

function calculateOptionRisk(

  option,

  marketType

) {

  if (

    !option ||

    !['INDEX', 'STOCK'].includes(marketType)

  ) {

    return null;

  }

  const isSell = marketType === 'INDEX';

  const entry = Number(

    option.entry ?? option.ltp

  );

  const lotSize = Number(option.lotSize);

  if (

    !Number.isFinite(entry) ||

    !Number.isFinite(lotSize) ||

    entry <= 0 ||

    lotSize <= 0

  ) {

    return null;

  }

  const risk = entry *

    (OPTION_CONFIG.STOP_LOSS_PERCENT / 100);

  const target1Move = entry *

    (OPTION_CONFIG.TARGET1_PERCENT / 100);

  const target2Move = entry *

    (OPTION_CONFIG.TARGET2_PERCENT / 100);

  const sl = isSell

    ? entry + risk

    : entry - risk;

  const target1 = isSell

    ? entry - target1Move

    : entry + target1Move;

  const target2 = isSell

    ? entry - target2Move

    : entry + target2Move;

  const riskPerLot = risk * lotSize;

  const maxLots = Math.floor(

    OPTION_CONFIG.MAX_RISK / riskPerLot

  );

  const riskWarning =

    riskPerLot > OPTION_CONFIG.MAX_RISK;

  if (

    OPTION_CONFIG.RISK_FILTER_ENABLED &&

    riskWarning

  ) {

    console.log(

      '[RISK REJECT]',

      riskPerLot

    );

    return null;

  }

  return {

    optionEntry: round2(entry),

    optionSL: round2(sl),

    optionTarget1: round2(target1),

    optionTarget2: round2(target2),

    stopLossPercent: 20,

    target1Percent: 30,

    target2Percent: 50,

    riskPerUnit: round2(risk),

    riskPerLot: round2(riskPerLot),

    maxRisk: OPTION_CONFIG.MAX_RISK,

    maxLots,

    riskWarning,

    riskFilterEnabled:

      OPTION_CONFIG.RISK_FILTER_ENABLED,

    target1ProfitPerLot:

      round2(target1Move * lotSize),

    target2ProfitPerLot:

      round2(target2Move * lotSize),

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ========================================
// SIGNAL FRESHNESS CHECK
// ========================================

function isSignalFresh(signal) {

  if (!signal || !signal.candleTime) {

    return false;

  }

  const candleTime = new Date(

    signal.candleTime

  ).getTime();

  const candleEnd = candleTime + 300000;

  const age = Date.now() - candleEnd;

  return (

    Number.isFinite(age) &&

    age >= 0 &&

    age < 300000 &&

    istDate(new Date(candleTime)) === istDate()

  );

}

// ========================================
// DUPLICATE SIGNAL PROTECTION
// ========================================

function getSignalTime(signal) {

  return signal.marketType === 'STOCK'

    ? istDate(new Date(signal.candleTime))

    : new Date(signal.candleTime).toISOString();

}

function getSignalKey(signal) {

  return [

    signal.marketType,

    signal.symbol,

    signal.action,

    getSignalTime(signal)

  ].join(':');

}

// ========================================
// PART 6 - AUTOMATIC LIVE SCANNER
// ========================================

const SCANNER_CONFIG = {

  INDEX_CONCURRENCY: 4,

  STOCK_CONCURRENCY: 2,

  MAX_SIGNAL_HISTORY: 200,

  MAX_ERROR_HISTORY: 50,

  SCAN_DELAY_SECONDS: 15,

  SCHEDULER_INTERVAL: 5000,

  MARKET_START: 560,

  MARKET_END: 930

};

let indexScanRunning = false;

let stockScanRunning = false;

let lastIndexScanSlot = null;

let lastStockScanSlot = null;

let scannerTimer = null;

let scannerReady = false;

const scannerStats = {

  indexScanned: 0,

  stockScanned: 0,

  buySignals: 0,

  sellSignals: 0,

  errors: 0,

  lastIndexScan: null,

  lastStockScan: null

};

// ========================================
// INDIA MARKET TIME
// ========================================

function getISTTime() {

  const parts = new Intl.DateTimeFormat(

    'en-GB',

    {

      timeZone: 'Asia/Kolkata',

      weekday: 'short',

      hour: '2-digit',

      minute: '2-digit',

      second: '2-digit',

      hourCycle: 'h23'

    }

  ).formatToParts(new Date());

  const data = {};

  for (const p of parts) {

    data[p.type] = p.value;

  }

  return {

    hour: Number(data.hour),

    minute: Number(data.minute),

    second: Number(data.second),

    weekday: data.weekday,

    totalMinutes:

      Number(data.hour) * 60 +

      Number(data.minute)

  };

}

function isMarketOpen() {

  const time = getISTTime();

  if (

    time.weekday === 'Sat' ||

    time.weekday === 'Sun'

  ) {

    return false;

  }

  return (

    time.totalMinutes >=

      SCANNER_CONFIG.MARKET_START &&

    time.totalMinutes <

      SCANNER_CONFIG.MARKET_END

  );

}

// ========================================
// INDEX NAME NORMALIZATION
// ========================================

function getIndexSymbol(item) {

  const value = String(

    item.instrument_key ||

    item.trading_symbol ||

    item.name ||

    ''

  )

    .toUpperCase()

    .replace(/[^A-Z0-9]/g, '');

  if (value.includes('SENSEX')) {

    return 'SENSEX';

  }

  if (

    value.includes('FINNIFTY') ||

    value.includes('NIFTYFINSERVICE') ||

    value.includes('NIFTYFINANCIAL')

  ) {

    return 'FINNIFTY';

  }

  if (

    value.includes('BANKNIFTY') ||

    value.includes('NIFTYBANK')

  ) {

    return 'BANKNIFTY';

  }

  if (

    value === 'NSEINDEXNIFTY50' ||

    value === 'NIFTY50' ||

    value === 'NIFTY'

  ) {

    return 'NIFTY';

  }

  return null;

}

// ========================================
// PREPARE FOUR INDEXES
// ========================================

function prepareIndexItems() {

  const indexes = new Map();

  for (const x of state.indexes) {

    const symbol = getIndexSymbol(x);

    if (!symbol || !x.instrument_key) {

      continue;

    }

    indexes.set(symbol, {

      symbol,

      marketType: 'INDEX',

      instrumentKey:

        x.instrument_key,

      underlyingKey:

        x.instrument_key

    });

  }

  const order = [

    'NIFTY',

    'BANKNIFTY',

    'FINNIFTY',

    'SENSEX'

  ];

  const items = order

    .map(symbol => indexes.get(symbol))

    .filter(Boolean);

  for (const symbol of order) {

    if (!indexes.has(symbol)) {

      console.error(

        '[INDEX MISSING]',

        symbol

      );

    }

  }

  return items;

}

// ========================================
// PREPARE NSE F&O STOCKS
// ========================================

function prepareStockItems() {

  return state.stocks

    .filter(x =>

      x.instrument_key &&

      x.underlying_key &&

      x.underlying_symbol

    )

    .map(x => ({

      symbol: x.underlying_symbol,

      marketType: 'STOCK',

      instrumentKey:

        x.instrument_key,

      underlyingKey:

        x.underlying_key

    }));

}

// ========================================
// LIMITED MEMORY ERROR HISTORY
// ========================================

function saveScanError(item, error) {

  const data = {

    symbol: item.symbol,

    marketType: item.marketType,

    message: String(

      error.message || error

    ).slice(0, 500),

    time: new Date().toISOString()

  };

  state.errors.unshift(data);

  if (

    state.errors.length >

    SCANNER_CONFIG.MAX_ERROR_HISTORY

  ) {

    state.errors.length =

      SCANNER_CONFIG.MAX_ERROR_HISTORY;

  }

  scannerStats.errors++;

  console.error(

    '[SCAN ERROR]',

    JSON.stringify(data)

  );

}

// ========================================
// LOW RAM SIGNAL HISTORY
// ========================================

function saveLiveSignal(signal) {

  const key = getSignalKey(signal);

  if (state.lastAlerts.has(key)) {

    console.log(

      '[DUPLICATE SIGNAL BLOCKED]',

      signal.symbol

    );

    return false;

  }

  state.lastAlerts.set(

    key,

    Date.now()

  );

  state.signals.unshift(signal);

  if (

    state.signals.length >

    SCANNER_CONFIG.MAX_SIGNAL_HISTORY

  ) {

    state.signals.length =

      SCANNER_CONFIG.MAX_SIGNAL_HISTORY;

  }

  if (

    signal.signal ===

    'VERY_STRONG_BUY'

  ) {

    scannerStats.buySignals++;

  } else {

    scannerStats.sellSignals++;

  }

  console.log(

    '[LIVE SIGNAL]',

    JSON.stringify(signal)

  );

  return true;

}

// ========================================
// SCAN SINGLE INSTRUMENT
// ========================================

async function scanInstrument(item) {

  try {

    if (!isMarketOpen()) {

      return null;

    }

    const isIndex =

      item.marketType === 'INDEX';

    let candles;

    let dailyCandles = [];

    let spotCandles = [];

    // ---------- INDEX DATA ----------

    if (isIndex) {

      candles = await getIndexCandles(

        item

      );

    } else {

      // ---------- STOCK DATA ----------

      [

        candles,

        dailyCandles,

        spotCandles

      ] = await Promise.all([

        getCandles(

          item.instrumentKey

        ),

        getDailyCandles(

          item.underlyingKey

        ),

        getCandles(

          item.underlyingKey

        )

      ]);

    }

    // ---------- 5/5 CONFIRMATION ----------

    const technical = analyseInstrument(

      item,

      candles,

      dailyCandles,

      spotCandles

    );

    if (!technical) {

      return null;

    }

    // ---------- DUPLICATE CHECK ----------

    const signalKey =

      getSignalKey(technical);

    if (

      state.lastAlerts.has(signalKey)

    ) {

      return null;

    }

    // ---------- FRESHNESS CHECK ----------

    if (!isSignalFresh(technical)) {

      console.log(

        '[STALE SIGNAL REJECT]',

        item.symbol

      );

      return null;

    }

    // ---------- AUTOMATIC STRIKE ----------

    const option = await selectStrike(

      technical

    );

    if (!option) {

      return null;

    }

    // ---------- OPTION RISK ----------

    const risk = calculateOptionRisk(

      option,

      item.marketType

    );

    if (!risk) {

      return null;

    }

    // ---------- FINAL FRESHNESS ----------

    if (

      !isMarketOpen() ||

      !isSignalFresh(technical)

    ) {

      console.log(

        '[FINAL STALE SIGNAL REJECT]',

        item.symbol

      );

      return null;

    }

    // ---------- FINAL LIVE SIGNAL ----------

    const signal = {

      ...technical,

      ...risk,

      optionSymbol:

        option.symbol,

      optionInstrumentKey:

        option.instrumentKey,

      strike:

        option.strike,

      expiry:

        option.expiry,

      side:

        option.side,

      premium:

        option.ltp,

      bid:

        option.bid,

      ask:

        option.ask,

      delta:

        option.delta,

      spread:

        option.spread,

      lotSize:

        option.lotSize,

      optionOI:

        option.oi,

      optionVolume:

        option.volume,

      signalTime:

        new Date().toISOString(),

      status: 'LIVE_SIGNAL',

      autoOrder: false,

      manualTradeOnly: true

    };

    console.log(

      '[SIGNAL FRESHNESS OK]',

      item.symbol

    );

    if (!saveLiveSignal(signal)) {

      return null;

    }

    return signal;

  } catch (error) {

    saveScanError(item, error);

    return null;

  }

}

// ========================================
// LOW RAM CONCURRENT WORKER
// ========================================

async function runScanWorkers(

  items,

  concurrency,

  mode

) {

  let cursor = 0;

  let scanned = 0;

  let buy = 0;

  let sell = 0;

  const errorsBefore =

    scannerStats.errors;

  async function worker() {

    while (cursor < items.length) {

      if (!isMarketOpen()) {

        break;

      }

      // Index scanner gets first priority.

      if (mode === 'STOCK') {

        while (

          indexScanRunning &&

          isMarketOpen()

        ) {

          await sleep(250);

        }

      }

      if (

        cursor >= items.length ||

        !isMarketOpen()

      ) {

        break;

      }

      const item = items[cursor++];

      const result =

        await scanContext.run(

          mode,

          () => scanInstrument(item)

        );

      scanned++;

      if (result) {

        if (

          result.signal ===

          'VERY_STRONG_BUY'

        ) {

          buy++;

        } else {

          sell++;

        }

      }

      if (

        mode === 'STOCK' &&

        (

          scanned % 10 === 0 ||

          scanned === items.length

        )

      ) {

        console.log(

          '[SCAN PROGRESS]',

          `${scanned}/${items.length}`,

          item.symbol

        );

      }

    }

  }

  const workers = Array.from(

    {

      length: Math.min(

        concurrency,

        items.length

      )

    },

    () => worker()

  );

  await Promise.all(workers);

  return {

    scanned,

    buy,

    sell,

    errors:

      scannerStats.errors -

      errorsBefore

  };

}

// ========================================
// INDEX FIRST PRIORITY SCANNER
// ========================================

async function scanIndexes() {

  if (

    indexScanRunning ||

    !scannerReady ||

    !isMarketOpen()

  ) {

    return null;

  }

  indexScanRunning = true;

  state.running = true;

  const started = Date.now();

  try {

    const items = prepareIndexItems();

    console.log(

      '[INDEX SCAN START]',

      items.map(x => x.symbol).join(', ')

    );

    const result = await runScanWorkers(

      items,

      SCANNER_CONFIG.INDEX_CONCURRENCY,

      'INDEX'

    );

    scannerStats.indexScanned =

      result.scanned;

    scannerStats.lastIndexScan =

      new Date().toISOString();

    state.lastScan =

      scannerStats.lastIndexScan;

    console.log(

      '[INDEX SCAN COMPLETE]',

      JSON.stringify({

        ...result,

        durationSeconds:

          Math.round(

            (Date.now() - started) / 1000

          )

      })

    );

    return result;

  } catch (error) {

    saveScanError(

      {

        symbol: 'ALL_INDEXES',

        marketType: 'INDEX'

      },

      error

    );

    return null;

  } finally {

    indexScanRunning = false;

    state.running = stockScanRunning;

  }

}

// ========================================
// ALL NSE F&O STOCK SCANNER
// ========================================

async function scanStocks() {

  if (

    stockScanRunning ||

    !scannerReady ||

    !isMarketOpen()

  ) {

    return null;

  }

  stockScanRunning = true;

  state.running = true;

  const started = Date.now();

  try {

    const items = prepareStockItems();

    console.log(

      '[STOCK SCAN START]',

      items.length

    );

    const result = await runScanWorkers(

      items,

      SCANNER_CONFIG.STOCK_CONCURRENCY,

      'STOCK'

    );

    scannerStats.stockScanned =

      result.scanned;

    scannerStats.lastStockScan =

      new Date().toISOString();

    state.lastScan =

      scannerStats.lastStockScan;

    console.log(

      '[STOCK SCAN COMPLETE]',

      JSON.stringify({

        ...result,

        durationSeconds:

          Math.round(

            (Date.now() - started) / 1000

          )

      })

    );

    return result;

  } catch (error) {

    saveScanError(

      {

        symbol: 'ALL_STOCKS',

        marketType: 'STOCK'

      },

      error

    );

    return null;

  } finally {

    stockScanRunning = false;

    state.running = indexScanRunning;

  }

}

// ========================================
// MANUAL SCAN API SUPPORT
// ========================================

async function scanMarket(mode = 'ALL') {

  mode = String(mode).toUpperCase();

  if (!scannerReady) {

    return {

      status: 'INITIALIZING'

    };

  }

  if (!isMarketOpen()) {

    return {

      status: 'MARKET_CLOSED'

    };

  }

  if (mode === 'INDEX') {

    return scanIndexes();

  }

  if (mode === 'STOCK') {

    return scanStocks();

  }

  const indexes = await scanIndexes();

  const stocks = await scanStocks();

  return {

    indexes,

    stocks

  };

}

// ========================================
// AUTOMATIC 5 MINUTE SCHEDULER
// ========================================

function schedulerTick() {

  if (

    !scannerReady ||

    !isMarketOpen()

  ) {

    return;

  }

  const time = getISTTime();

  if (

    time.second <

    SCANNER_CONFIG.SCAN_DELAY_SECONDS

  ) {

    return;

  }

  const slot =

    istDate() + ':' +

    Math.floor(

      time.totalMinutes / 5

    );

  // ---------- INDEX FIRST ----------

  if (

    lastIndexScanSlot !== slot &&

    !indexScanRunning

  ) {

    lastIndexScanSlot = slot;

    console.log(

      '[AUTO INDEX SCAN START]',

      slot

    );

    scanIndexes().catch(error => {

      console.error(

        '[INDEX SCHEDULER ERROR]',

        error.message

      );

    });

  }

  // ---------- STOCK SCAN ----------

  if (

    lastStockScanSlot !== slot &&

    !stockScanRunning &&

    !indexScanRunning

  ) {

    lastStockScanSlot = slot;

    console.log(

      '[AUTO STOCK SCAN START]',

      slot

    );

    scanStocks().catch(error => {

      console.error(

        '[STOCK SCHEDULER ERROR]',

        error.message

      );

    });

  }

}

// ========================================
// START AUTOMATIC SCANNER
// ========================================

function startAutoScanner() {

  if (scannerTimer) return;

  scannerReady = true;

  console.log(

    '[AUTO 5-MIN SCANNER STARTED]'

  );

  console.log(

    '[INDEX FIRST PRIORITY ENABLED]'

  );

  console.log(

    '[FIRST SCAN] 09:20:15 AM IST'

  );

  console.log(

    '[ALL NSE F&O STOCKS ENABLED]'

  );

  scannerTimer = setInterval(

    schedulerTick,

    SCANNER_CONFIG.SCHEDULER_INTERVAL

  );

  schedulerTick();

}

// ========================================
// STOP AUTOMATIC SCANNER
// ========================================

function stopAutoScanner() {

  scannerReady = false;

  if (scannerTimer) {

    clearInterval(scannerTimer);

    scannerTimer = null;

  }

  console.log(

    '[AUTO SCANNER STOPPED]'

  );

}

// ========================================
// DUPLICATE MEMORY CLEANUP
// ========================================

const signalCleanupTimer = setInterval(

  () => {

    const now = Date.now();

    const maxAge = 24 * 60 * 60 * 1000;

    for (

      const [key, time]

      of state.lastAlerts

    ) {

      if (now - time > maxAge) {

        state.lastAlerts.delete(key);

      }

    }

    for (

      const [key, time]

      of state.lastIndexOi

    ) {

      if (

        typeof time === 'number' &&

        now - time > maxAge

      ) {

        state.lastIndexOi.delete(key);

      }

    }

  },

  60000

);

signalCleanupTimer.unref();

// ========================================
// PART 7 - SERVER + DASHBOARD + LOW RAM
// ========================================

const fs = require('fs');
const path = require('path');

const SERVER_CONFIG = {

  RAM_WARNING_MB: 350,

  RAM_CRITICAL_MB: 420,

  RAM_CHECK_INTERVAL: 30000,

  STARTUP_RETRY_MS: 60000,

  MAX_RESPONSE_SIGNALS: 200

};

let startupRunning = false;

let startupRetryTimer = null;

let ramMonitorTimer = null;

let shuttingDown = false;

let lastStartupError = null;

// ========================================
// RAM USAGE
// ========================================

function getRAMUsage() {

  const memory = process.memoryUsage();

  return {

    rss: Math.round(
      memory.rss / 1024 / 1024
    ),

    heapUsed: Math.round(
      memory.heapUsed / 1024 / 1024
    ),

    heapTotal: Math.round(
      memory.heapTotal / 1024 / 1024
    ),

    external: Math.round(
      memory.external / 1024 / 1024
    )

  };

}

// ========================================
// LOW RAM PROTECTION
// ========================================

function monitorRAM() {

  const ram = getRAMUsage();

  console.log(

    '[RAM USAGE MB]',

    ram.rss,

    'HEAP:',

    ram.heapUsed

  );

  if (

    ram.rss >=

    SERVER_CONFIG.RAM_WARNING_MB

  ) {

    console.warn(

      '[RAM WARNING]',

      ram.rss

    );

    cleanupCandleCaches();

    intradayCandleCache.clear();

    while (

      historicalCandleCache.size > 250

    ) {

      const key =

        historicalCandleCache.keys()

          .next().value;

      historicalCandleCache.delete(key);

    }

  }

  if (

    ram.rss >=

    SERVER_CONFIG.RAM_CRITICAL_MB

  ) {

    console.warn(

      '[CRITICAL RAM CLEANUP]',

      ram.rss

    );

    historicalCandleCache.clear();

    intradayCandleCache.clear();

    dailyCandleCache.clear();

    if (state.signals.length > 100) {

      state.signals.length = 100;

    }

    if (state.errors.length > 20) {

      state.errors.length = 20;

    }

    if (typeof global.gc === 'function') {

      global.gc();

    }

  }

}

// ========================================
// START RAM MONITOR
// ========================================

function startRAMMonitor() {

  if (ramMonitorTimer) return;

  ramMonitorTimer = setInterval(

    monitorRAM,

    SERVER_CONFIG.RAM_CHECK_INTERVAL

  );

  ramMonitorTimer.unref();

  console.log('[RAM MONITOR STARTED]');

  monitorRAM();

}

// ========================================
// DASHBOARD STATUS
// ========================================

function getServerStatus() {

  return {

    status: scannerReady

      ? 'READY'

      : 'INITIALIZING',

    version: CONFIG.VERSION,

    dataSource: 'LIVE UPSTOX',

    marketOpen: isMarketOpen(),

    ready: scannerReady,

    running: state.running,

    indexScanRunning,

    stockScanRunning,

    stocks: state.stocks.length,

    indexes: prepareIndexItems()

      .map(x => x.symbol),

    options: state.options.length,

    totalSignals: state.signals.length,

    buySignals: scannerStats.buySignals,

    sellSignals: scannerStats.sellSignals,

    lastScan: state.lastScan,

    lastIndexScan:

      scannerStats.lastIndexScan,

    lastStockScan:

      scannerStats.lastStockScan,

    indexScanned:

      scannerStats.indexScanned,

    stockScanned:

      scannerStats.stockScanned,

    errors: scannerStats.errors,

    lastStartupError,

    ram: getRAMUsage(),

    cache: {

      history:

        historicalCandleCache.size,

      daily:

        dailyCandleCache.size,

      intraday:

        intradayCandleCache.size,

      pending:

        pendingCandleRequests.size

    },

    settings: {

      timeframe: '5min',

      indexEMA: '9/15',

      stockEMA: 'DAILY 9/15',

      recentIndexCross: 3,

      volumeMultiplier: 1.5,

      confirmation: '5/5',

      oiIncreaseRequired: true,

      positiveChangeOI: true,

      rsiEnabled: false,

      vwapEnabled: false,

      indexDeltaMin: 0.30,

      indexDeltaMax: 0.40,

      maxSpread: 2,

      riskFilterEnabled:

        OPTION_CONFIG.RISK_FILTER_ENABLED,

      riskPerLotDisplay: true,

      autoOrder: false,

      manualTradeOnly: true

    },

    uptime: Math.round(

      process.uptime()

    ),

    time: new Date().toISOString()

  };

}

// ========================================
// JSON RESPONSE
// ========================================

function sendJSON(res, data, status = 200) {

  res.writeHead(status, {

    'Content-Type':

      'application/json; charset=utf-8',

    'Cache-Control': 'no-store',

    'X-Content-Type-Options': 'nosniff'

  });

  res.end(JSON.stringify(data));

}

// ========================================
// STATIC DASHBOARD FILES
// ========================================

function sendStaticFile(res, filename, type) {

  const candidates = [

    path.join(__dirname, 'public', filename),

    path.join(__dirname, filename)

  ];

  const file = candidates.find(

    name => fs.existsSync(name)

  );

  if (!file) {

    return sendJSON(res, {

      status: 'ERROR',

      message: 'File not found'

    }, 404);

  }

  const stream = fs.createReadStream(file);

  stream.on('error', () => {

    if (!res.headersSent) {

      sendJSON(res, {

        status: 'ERROR',

        message: 'File read failed'

      }, 500);

    } else {

      res.destroy();

    }

  });

  res.setHeader('Content-Type', type);

  res.setHeader('Cache-Control', 'no-cache');

  stream.pipe(res);

}

// ========================================
// HTTP SERVER
// ========================================

const server = http.createServer(

  async (req, res) => {

    try {

      const url = new URL(

        req.url,

        'http://localhost'

      );

      const route = url.pathname;

      if (

        req.method !== 'GET' &&

        req.method !== 'HEAD'

      ) {

        return sendJSON(res, {

          status: 'ERROR',

          message: 'Method not allowed'

        }, 405);

      }

      // ==================================
      // HEALTH CHECK
      // ==================================

      if (route === '/health') {

        return sendJSON(res, {

          status: 'OK',

          ready: scannerReady,

          version: CONFIG.VERSION,

          uptime: process.uptime(),

          ram: getRAMUsage()

        });

      }

      // ==================================
      // OPTIONAL API KEY SECURITY
      // ==================================

      const dashboardKey =

        process.env.DASHBOARD_API_KEY;

      if (

        dashboardKey &&

        route.startsWith('/api/') &&

        req.headers['x-api-key'] !==

          dashboardKey

      ) {

        return sendJSON(res, {

          status: 'ERROR',

          message: 'Unauthorized'

        }, 401);

      }

      // ==================================
      // SERVER STATUS
      // ==================================

      if (route === '/api/status') {

        return sendJSON(

          res,

          getServerStatus()

        );

      }

      // ==================================
      // ALL LIVE SIGNALS
      // ==================================

      if (

        route === '/api/alerts' ||

        route === '/api/signals'

      ) {

        const signals = state.signals

          .filter(isSignalFresh)

          .slice(

            0,

            SERVER_CONFIG.MAX_RESPONSE_SIGNALS

          );

        return sendJSON(res, {

          status: 'SUCCESS',

          count: signals.length,

          signals,

          data: signals

        });

      }

      // ==================================
      // SIGNAL HISTORY
      // ==================================

      if (route === '/api/history') {

        return sendJSON(res, {

          status: 'SUCCESS',

          count: state.signals.length,

          signals: state.signals

        });

      }

      // ==================================
      // BULLISH SIGNALS
      // ==================================

      if (route === '/api/bullish') {

        const signals = state.signals.filter(

          x =>

            x.signal === 'VERY_STRONG_BUY' &&

            isSignalFresh(x)

        );

        return sendJSON(res, {

          status: 'SUCCESS',

          count: signals.length,

          signals,

          data: signals

        });

      }

      // ==================================
      // BEARISH SIGNALS
      // ==================================

      if (route === '/api/bearish') {

        const signals = state.signals.filter(

          x =>

            x.signal === 'VERY_STRONG_SELL' &&

            isSignalFresh(x)

        );

        return sendJSON(res, {

          status: 'SUCCESS',

          count: signals.length,

          signals,

          data: signals

        });

      }

      // ==================================
      // INDEX SELL SIGNALS
      // ==================================

      if (route === '/api/index-sell-scan') {

        if (

          url.searchParams.get('refresh')

            === 'true' &&

          scannerReady &&

          isMarketOpen() &&

          !indexScanRunning

        ) {

          scanIndexes().catch(error => {

            console.error(

              '[MANUAL INDEX SCAN ERROR]',

              error.message

            );

          });

        }

        const signals = state.signals.filter(

          x =>

            x.marketType === 'INDEX' &&

            isSignalFresh(x)

        );

        return sendJSON(res, {

          status: 'SUCCESS',

          running: indexScanRunning,

          count: signals.length,

          signals,

          data: signals

        });

      }

      // ==================================
      // ALL NSE F&O STOCKS
      // ==================================

      if (route === '/api/fno-stocks') {

        const stocks = prepareStockItems();

        return sendJSON(res, {

          status: 'SUCCESS',

          count: stocks.length,

          stocks,

          data: stocks

        });

      }

      // ==================================
      // MANUAL SCAN
      // ==================================

      if (route === '/api/scan') {

        if (!scannerReady) {

          return sendJSON(res, {

            status: 'INITIALIZING'

          }, 503);

        }

        const mode = String(

          url.searchParams.get('mode') ||

          'ALL'

        ).toUpperCase();

        if (

          !['ALL', 'INDEX', 'STOCK']

            .includes(mode)

        ) {

          return sendJSON(res, {

            status: 'ERROR',

            message: 'Invalid scan mode'

          }, 400);

        }

        if (

          url.searchParams.get('refresh')

            === 'true' &&

          isMarketOpen()

        ) {

          scanMarket(mode).catch(error => {

            console.error(

              '[MANUAL SCAN ERROR]',

              error.message

            );

          });

        }

        return sendJSON(res, {

          status: 'SUCCESS',

          marketOpen: isMarketOpen(),

          running: state.running,

          indexScanRunning,

          stockScanRunning,

          signals: state.signals.filter(

            isSignalFresh

          ),

          lastScan: state.lastScan

        });

      }

      // ==================================
      // RAM STATUS
      // ==================================

      if (route === '/api/ram') {

        return sendJSON(res, {

          status: 'SUCCESS',

          memory: getRAMUsage(),

          historyCache:

            historicalCandleCache.size,

          dailyCache:

            dailyCandleCache.size,

          intradayCache:

            intradayCandleCache.size

        });

      }

      // ==================================
      // ERROR HISTORY
      // ==================================

      if (route === '/api/errors') {

        return sendJSON(res, {

          status: 'SUCCESS',

          count: state.errors.length,

          errors: state.errors

        });

      }

      // ==================================
      // DASHBOARD HTML
      // ==================================

      if (

        route === '/' ||

        route === '/index.html'

      ) {

        return sendStaticFile(

          res,

          'index.html',

          'text/html; charset=utf-8'

        );

      }

      // ==================================
      // PWA MANIFEST
      // ==================================

      if (route === '/manifest.json') {

        return sendStaticFile(

          res,

          'manifest.json',

          'application/manifest+json'

        );

      }

      // ==================================
      // PWA SERVICE WORKER
      // ==================================

      if (

        route === '/sw.js' ||

        route === '/service-worker.js'

      ) {

        return sendStaticFile(

          res,

          route.slice(1),

          'application/javascript'

        );

      }

      return sendJSON(res, {

        status: 'ERROR',

        message: 'Route not found'

      }, 404);

    } catch (error) {

      console.error(

        '[HTTP ERROR]',

        error.message

      );

      if (!res.headersSent) {

        sendJSON(res, {

          status: 'ERROR',

          message: 'Internal server error'

        }, 500);

      } else {

        res.destroy();

      }

    }

  }

);

// ========================================
// SERVER TIMEOUT PROTECTION
// ========================================

server.keepAliveTimeout = 5000;

server.headersTimeout = 10000;

server.requestTimeout = 30000;

// ========================================
// STARTUP INITIALIZATION
// ========================================

async function initializeScanner() {

  if (

    startupRunning ||

    scannerReady ||

    shuttingDown

  ) {

    return;

  }

  startupRunning = true;

  try {

    console.log(

      '[SCANNER INITIALIZING]'

    );

    if (!TOKEN) {

      throw new Error(

        'UPSTOX_ACCESS_TOKEN MISSING'

      );

    }

    await loadInstruments();

    if (shuttingDown) return;

    const indexes = prepareIndexItems();

    if (indexes.length !== 4) {

      throw new Error(

        'ALL FOUR INDEXES NOT LOADED'

      );

    }

    if (state.stocks.length === 0) {

      throw new Error(

        'NSE F&O STOCKS NOT LOADED'

      );

    }

    if (state.options.length === 0) {

      throw new Error(

        'OPTION CONTRACTS NOT LOADED'

      );

    }

    for (const item of indexes) {

      if (!getIndexFutureKey(item)) {

        throw new Error(

          item.symbol +

          ' FUTURE NOT AVAILABLE'

        );

      }

    }

    lastStartupError = null;

    startAutoScanner();

    console.log('[SCANNER READY]');

    console.log(

      '[INDEXES READY]',

      indexes.map(x => x.symbol)

    );

    console.log(

      '[NSE F&O STOCKS READY]',

      state.stocks.length

    );

    console.log(

      '[RAM USAGE MB]',

      getRAMUsage().rss

    );

  } catch (error) {

    scannerReady = false;

    lastStartupError =

      String(error.message).slice(0, 500);

    console.error(

      '[STARTUP ERROR]',

      lastStartupError

    );

    state.instruments = [];

    state.stocks = [];

    state.indexes = [];

    state.options = [];

    if (!shuttingDown) {

      console.log(

        '[STARTUP RETRY IN 60 SECONDS]'

      );

      startupRetryTimer = setTimeout(

        initializeScanner,

        SERVER_CONFIG.STARTUP_RETRY_MS

      );

    }

  } finally {

    startupRunning = false;

  }

}

// ========================================
// SERVER STARTUP
// ========================================

server.listen(

  CONFIG.PORT,

  '0.0.0.0',

  () => {

    console.log(

      '================================'

    );

    console.log(

      CONFIG.VERSION + ' STARTED'

    );

    console.log('[PORT]', CONFIG.PORT);

    console.log('[LOW RAM MODE ENABLED]');

    console.log('[INDEX FIRST PRIORITY]');

    console.log('[INDEX 5 MINUTE EMA]');

    console.log('[STOCK DAILY EMA]');

    console.log('[EMA 9/15 CROSS]');

    console.log('[RECENT 3 CANDLE INDEX CROSS]');

    console.log('[OI INCREASE REQUIRED]');

    console.log('[POSITIVE CHANGE OI REQUIRED]');

    console.log('[VOLUME INCREASE 1.5X]');

    console.log('[ALL 5 CONDITIONS REQUIRED]');

    console.log('[MARKET UP = PE SELL]');

    console.log('[MARKET DOWN = CE SELL]');

    console.log('[INDEX OTM STRIKE ONLY]');

    console.log('[INDEX DELTA 0.30 - 0.40]');

    console.log('[RSI DISABLED]');

    console.log('[VWAP DISABLED]');

    console.log('[NIFTY BANKNIFTY FINNIFTY SENSEX]');

    console.log('[ALL NSE F&O STOCKS]');

    console.log('[LIVE UPSTOX DATA ONLY]');

    console.log('[1200 RISK FILTER DISABLED]');

    console.log('[RISK PER LOT DISPLAY ENABLED]');

    console.log('[AUTO ORDER DISABLED]');

    console.log('[MANUAL TRADE ONLY]');

    console.log(

      '================================'

    );

    startRAMMonitor();

    initializeScanner();

  }

);

server.on('error', error => {

  console.error(

    '[SERVER ERROR]',

    error.message

  );

  process.exit(1);

});

// ========================================
// SAFE SERVER SHUTDOWN
// ========================================

function shutdown(reason) {

  if (shuttingDown) return;

  shuttingDown = true;

  console.log(

    '[SAFE SHUTDOWN]',

    reason

  );

  stopAutoScanner();

  clearInterval(ramMonitorTimer);

  clearInterval(candleCleanupTimer);

  clearInterval(signalCleanupTimer);

  clearTimeout(startupRetryTimer);

  server.close(() => {

    process.exit(0);

  });

  setTimeout(() => {

    process.exit(0);

  }, 5000).unref();

}

process.on('SIGTERM', () => {

  shutdown('SIGTERM');

});

process.on('SIGINT', () => {

  shutdown('SIGINT');

});

process.on('unhandledRejection', error => {

  console.error(

    '[UNHANDLED REJECTION]',

    error?.message || String(error)

  );

});

process.on('uncaughtException', error => {

  console.error(

    '[UNCAUGHT EXCEPTION]',

    error.message

  );

  process.exit(1);

});

