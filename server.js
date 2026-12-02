'use strict'; 

const http = require('http');
const crypto = require('crypto');
const zlib = require('zlib');
const { AsyncLocalStorage } = require('async_hooks');

const CONFIG = {
  VERSION: 'SMART_TRADE_INDIA_V15_LOW_RAM',

  PORT: process.env.PORT || 10000,

  TIMEFRAME: 5,

  EMA_FAST: 9,
  EMA_SLOW: 15,

  INDEX_CROSS_LOOKBACK: 3,

  VOLUME_PERIOD: 20,
  VOLUME_MULTIPLIER: 1.5,

  OI_INCREASE_REQUIRED: true,
  POSITIVE_OI_CHANGE_REQUIRED: true,

  MIN_CONDITIONS: 5,

  SCAN_LIMIT: 220,
  CONCURRENCY: 2,

  ATR_PERIOD: 14,
  SL_ATR: 1.5,

  TARGET1_RR: 1.5,
  TARGET2_RR: 2.5,

  INDEX_MIN_DELTA: 0.30,
  INDEX_MAX_DELTA: 0.40,

  STOCK_MIN_DELTA: 0.50,
  STOCK_MAX_DELTA: 0.80,

  MAX_SPREAD: 2,

  RAM_TARGET_MB: 250,
  RAM_WARNING_MB: 300,

  MAX_CANDLES: 250,
  MAX_HISTORY_CACHE: 480,
  MAX_SIGNALS: 200,
  MAX_ERRORS: 50,

  LIVE_REFRESH_MS: 1000,

  RSI_ENABLED: false,
  VWAP_ENABLED: false,

  RISK_FILTER_ENABLED: false,
  AUTO_ORDER: false
};

const TOKEN = process.env.UPSTOX_ACCESS_TOKEN;

const BASE = 'https://api.upstox.com';

const MASTER_URL =
  'https://assets.upstox.com/market-quote/instruments/exchange/complete.json.gz';

const SERVER_API_KEY =
  process.env.SCANNER_API_KEY || '';

const INDEX_NAMES = [
  'NIFTY',
  'BANKNIFTY',
  'FINNIFTY',
  'SENSEX'
];

const state = {
  instruments: [],
  stocks: [],
  indexes: [],
  options: [],

  signals: [],
  errors: [],

  livePrices: new Map(),
  optionPrices: new Map(),

  lastAlerts: new Map(),
  lastIndexOi: new Map(),

  historicalCache: new Map(),
  dailyCache: new Map(),

  indexConfirmation: new Map(),
  stockConfirmation: new Map(),

  scanLocks: {
    INDEX: false,
    STOCK: false,
    ALL: false
  },

  lastScan: null,
  running: false,
  ready: false,

  ramMB: 0
};

const scanContext = new AsyncLocalStorage();

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

// ---------- LOW MEMORY CACHE ----------

function trimMap(map, limit) {
  while (map.size > limit) {
    map.delete(map.keys().next().value);
  }
}

function cleanupMemory() {

  trimMap(
    state.historicalCache,
    CONFIG.MAX_HISTORY_CACHE
  );

  trimMap(state.dailyCache, 240);
  trimMap(state.optionPrices, 200);
  trimMap(state.stockConfirmation, 250);
  trimMap(state.lastIndexOi, 20);

  state.signals =
    state.signals.slice(0, CONFIG.MAX_SIGNALS);

  state.errors =
    state.errors.slice(0, CONFIG.MAX_ERRORS);

  const now = Date.now();

  for (const [key, time] of state.lastAlerts) {

    if (now - time > 86400000) {
      state.lastAlerts.delete(key);
    }
  }

  state.ramMB = Math.round(
    process.memoryUsage().rss / 1048576
  );

  console.log(
    '[RAM USAGE MB]',
    state.ramMB
  );

  if (state.ramMB > CONFIG.RAM_TARGET_MB) {

    console.log('[LOW MEMORY CLEANUP]');

    trimMap(state.historicalCache, 100);
    trimMap(state.dailyCache, 100);

    if (typeof global.gc === 'function') {
      global.gc();
    }
  }

  if (state.ramMB > CONFIG.RAM_WARNING_MB) {

    console.warn('[HIGH RAM WARNING]');
  }
}

const memoryTimer = setInterval(
  cleanupMemory,
  30000
);

memoryTimer.unref();

console.log('================================');
console.log(CONFIG.VERSION);
console.log('[LOW RAM TARGET 250 MB]');
console.log('[EMA 9/15 ENABLED]');
console.log('[OI INCREASE REQUIRED]');
console.log('[POSITIVE OI CHANGE REQUIRED]');
console.log('[VOLUME 1.5X REQUIRED]');
console.log('[PRICE INCREASE / DECREASE]');
console.log('[ALL 5 CONDITIONS REQUIRED]');
console.log('[LIVE MARKET DASHBOARD]');
console.log('[ALL NSE F&O STOCKS]');
console.log('[MANUAL TRADE ONLY]');
console.log('================================');

// ========== PART 2 START ==========

// ---------- UPSTOX API QUEUE ----------

let nextApiTime = 0;
let apiQueueRunning = false;

const indexApiQueue = [];
const stockApiQueue = [];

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

      nextApiTime = Date.now() + 250;

      job();
    }

  } finally {

    apiQueueRunning = false;
  }
}

function waitForApiSlot() {

  return new Promise(resolve => {

    if (scanContext.getStore() === 'INDEX') {

      indexApiQueue.push(resolve);

    } else {

      stockApiQueue.push(resolve);
    }

    processApiQueue();
  });
}

// ---------- UPSTOX API RETRY ----------

async function api(path) {

  if (!TOKEN) {

    throw new Error(
      'UPSTOX_ACCESS_TOKEN MISSING'
    );
  }

  const backoff = [
    30000,
    60000,
    120000
  ];

  for (let attempt = 0; attempt < 4; attempt++) {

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

      console.error(
        '[API NETWORK ERROR]',
        error.message
      );

      if (attempt === 3) throw error;

      await sleep((attempt + 1) * 2000);

      continue;
    }

    // ---------- AUTH PROTECTION ----------

    if (
      response.status === 401 ||
      response.status === 403
    ) {

      await response.body?.cancel();

      throw new Error(
        `UPSTOX AUTH ERROR ${response.status}`
      );
    }

    // ---------- RATE LIMIT ----------

    if (response.status === 429) {

      const retryAfter =
        response.headers.get('retry-after');

      const seconds = Number(retryAfter);

      const delay = retryAfter === null
        ? 0
        : Number.isFinite(seconds)
          ? seconds * 1000
          : Date.parse(retryAfter) - Date.now();

      const wait = Math.max(
        backoff[Math.min(attempt, 2)],
        Number.isFinite(delay) ? delay : 0
      );

      nextApiTime = Math.max(
        nextApiTime,
        Date.now() + wait
      );

      await response.body?.cancel();

      console.log(
        '[API RATE LIMIT]',
        wait / 1000,
        'SECONDS'
      );

      if (attempt === 3) {

        throw new Error(
          'API RATE LIMIT RETRY FAILED'
        );
      }

      continue;
    }

    // ---------- SERVER ERROR ----------

    if (response.status >= 500) {

      await response.body?.cancel();

      if (attempt === 3) {

        throw new Error(
          `UPSTOX SERVER ERROR ${response.status}`
        );
      }

      await sleep((attempt + 1) * 2000);

      continue;
    }

    if (!response.ok) {

      await response.body?.cancel();

      throw new Error(
        `UPSTOX HTTP ERROR ${response.status}`
      );
    }

    let result;

    try {

      result = await response.json();

    } catch (error) {

      if (attempt === 3) throw error;

      await sleep(2000);

      continue;
    }

    if (result.status === 'error') {

      throw new Error(
        JSON.stringify(result.errors || result)
          .slice(0, 1000)
      );
    }

    return result;
  }

  throw new Error('UPSTOX API FAILED');
}

// ---------- IST DATE ----------

const istFormatter = new Intl.DateTimeFormat(
  'en-CA',
  {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }
);

function istDate(date = new Date()) {

  const parts = Object.fromEntries(

    istFormatter.formatToParts(date)
      .map(x => [x.type, x.value])

  );

  return `${parts.year}-${parts.month}-${parts.day}`;
}

function expiryOf(value) {

  if (
    typeof value === 'number' ||
    /^\d{13}$/.test(String(value))
  ) {

    return istDate(new Date(Number(value)));
  }

  return String(value || '').slice(0, 10);
}

// ---------- INDEX KEYS ----------

const INDEX_KEYS = new Map([

  ['NSE_INDEX|Nifty 50', 'NIFTY'],

  ['NSE_INDEX|Nifty Bank', 'BANKNIFTY'],

  ['NSE_INDEX|Nifty Fin Service', 'FINNIFTY'],

  ['BSE_INDEX|SENSEX', 'SENSEX']

]);

// ---------- STREAM JSON MASTER ----------

const { Readable } = require('stream');
const { StringDecoder } = require('string_decoder');

async function streamInstrumentMaster(onRecord) {

  const response = await fetch(MASTER_URL, {

    signal: AbortSignal.timeout(120000)

  });

  if (!response.ok || !response.body) {

    throw new Error(
      'INSTRUMENT DOWNLOAD FAILED'
    );
  }

  const source = Readable.fromWeb(response.body);
  const gunzip = zlib.createGunzip();

  source.on('error', error => {
    gunzip.destroy(error);
  });

  source.pipe(gunzip);

  const decoder = new StringDecoder('utf8');

  let record = '';
  let depth = 0;
  let inString = false;
  let escaped = false;
  let arrayStarted = false;
  let arrayEnded = false;

  function consume(text) {

    for (const char of text) {

      if (depth === 0) {

        if (/\s/.test(char)) continue;

        if (arrayEnded) {
          throw new Error('INVALID MASTER END');
        }

        if (!arrayStarted) {

          if (char !== '[') {
            throw new Error('INVALID MASTER JSON');
          }

          arrayStarted = true;
          continue;
        }

        if (char === ',') continue;

        if (char === ']') {

          arrayEnded = true;
          continue;
        }

        if (char !== '{') {

          throw new Error(
            'INVALID MASTER RECORD'
          );
        }

        record = '{';
        depth = 1;
        continue;
      }

      record += char;

      if (record.length > 1048576) {

        throw new Error(
          'MASTER RECORD TOO LARGE'
        );
      }

      if (inString) {

        if (escaped) {

          escaped = false;

        } else if (char === '\\') {

          escaped = true;

        } else if (char === '"') {

          inString = false;
        }

        continue;
      }

      if (char === '"') {

        inString = true;

      } else if (char === '{') {

        depth++;

      } else if (char === '}') {

        depth--;

        if (depth === 0) {

          onRecord(JSON.parse(record));

          record = '';
        }
      }
    }
  }

  try {

    for await (const chunk of gunzip) {

      consume(decoder.write(chunk));
    }

    consume(decoder.end());

    if (depth !== 0 || !arrayEnded) {

      throw new Error(
        'INCOMPLETE INSTRUMENT MASTER'
      );
    }

  } finally {

    source.destroy();
    gunzip.destroy();
  }
}

// ---------- LOW MEMORY INSTRUMENT ----------

function compactInstrument(x, expiry) {

  return {

    segment: x.segment,

    instrument_type: x.instrument_type,

    instrument_key: x.instrument_key,

    underlying_key: x.underlying_key,

    underlying_symbol: x.underlying_symbol,

    trading_symbol: x.trading_symbol,

    underlying_type: x.underlying_type,

    expiry,

    lot_size: Number(x.lot_size || 0),

    strike_price: Number(x.strike_price || 0)

  };
}

// ---------- DAILY INSTRUMENT REFRESH ----------

let instrumentLoading = null;
let masterDate = '';
let masterRefresh = null;
let nextMasterRetry = 0;

async function ensureDailyMaster() {

  if (masterDate === istDate()) return true;

  if (masterRefresh) return masterRefresh;

  if (
    Date.now() < nextMasterRetry ||
    state.scanLocks.INDEX ||
    state.scanLocks.STOCK ||
    state.scanLocks.ALL
  ) return false;

  masterRefresh = (async () => {

    try {

      await loadInstruments();

      state.historicalCache.clear();
      state.dailyCache.clear();
      state.indexConfirmation.clear();
      state.stockConfirmation.clear();

      console.log(
        '[DAILY INSTRUMENT REFRESH SUCCESS]',
        masterDate
      );

      return masterDate === istDate();

    } catch (error) {

      nextMasterRetry = Date.now() + 60000;

      console.error(
        '[DAILY INSTRUMENT REFRESH FAILED]',
        error.message
      );

      return false;
    }

  })();

  try {

    return await masterRefresh;

  } finally {

    masterRefresh = null;
  }
}

// ---------- SAFE INSTRUMENT LOADING ----------

async function loadInstruments() {

  if (instrumentLoading) {
    return instrumentLoading;
  }

  instrumentLoading = loadMasterInternal();

  try {

    return await instrumentLoading;

  } finally {

    instrumentLoading = null;
  }
}

async function loadMasterInternal() {

  console.log(
    '[LOW MEMORY INSTRUMENT LOADING]'
  );

  const today = istDate();

  const nearestStocks = new Map();
  const nearestIndexFutures = new Map();
  const indexes = new Map();
  const nearestOptions = new Map();

  let recordsCount = 0;

  await streamInstrumentMaster(x => {

    recordsCount++;

    if (!x.instrument_key) return;

    // ---------- FOUR INDEXES ----------

    if (INDEX_KEYS.has(x.instrument_key)) {

      indexes.set(x.instrument_key, {

        segment: x.segment,

        instrument_type: 'INDEX',

        instrument_key: x.instrument_key,

        trading_symbol:
          INDEX_KEYS.get(x.instrument_key),

        name: INDEX_KEYS.get(x.instrument_key)

      });

      return;
    }

    if (
      x.segment !== 'NSE_FO' &&
      x.segment !== 'BSE_FO'
    ) return;

    if (
      !x.underlying_key ||
      !x.expiry
    ) return;

    const expiry = expiryOf(x.expiry);

    // ---------- EXPIRED CONTRACT REMOVAL ----------

    if (expiry < today) return;

    const isIndex = INDEX_KEYS.has(
      x.underlying_key
    );

    const isStock =
      x.segment === 'NSE_FO' &&
      x.underlying_type === 'EQUITY';

    if (!isIndex && !isStock) return;

    // ---------- NEAREST FUTURES ----------

    if (x.instrument_type === 'FUT') {

      const map = isIndex
        ? nearestIndexFutures
        : nearestStocks;

      const key = x.underlying_key;

      const old = map.get(key);

      if (!old || expiry < old.expiry) {

        map.set(
          key,
          compactInstrument(x, expiry)
        );
      }

      return;
    }

    // ---------- OPTION CONTRACTS ----------

    if (
      x.instrument_type !== 'CE' &&
      x.instrument_type !== 'PE'
    ) return;

    const key =
      x.underlying_key + '|' +
      x.instrument_type;

    let group = nearestOptions.get(key);

    // ---------- NEAREST EXPIRY UPDATE ----------

    if (!group || expiry < group.expiry) {

      group = {

        expiry,

        contracts: []

      };

      nearestOptions.set(key, group);
    }

    if (expiry === group.expiry) {

      group.contracts.push(
        compactInstrument(x, expiry)
      );
    }
  });

  // ---------- VALIDATION ----------

  if (
    indexes.size !== 4 ||
    nearestIndexFutures.size !== 4 ||
    nearestStocks.size === 0
  ) {

    throw new Error(
      'REQUIRED INSTRUMENTS MISSING'
    );
  }

  const options = [];

  for (const group of nearestOptions.values()) {

    for (const contract of group.contracts) {

      if (
        INDEX_KEYS.has(contract.underlying_key) ||
        nearestStocks.has(contract.underlying_key)
      ) {

        options.push(contract);
      }
    }
  }

  if (!options.length) {

    throw new Error(
      'OPTION CONTRACT LOADING FAILED'
    );
  }

  state.indexes = [...indexes.values()];

  state.stocks = [...nearestStocks.values()];

  state.instruments = [
    ...nearestIndexFutures.values(),
    ...state.stocks
  ];

  state.options = options;

  masterDate = today;

  state.ready = true;

  console.log(
    '[MASTER RECORDS PROCESSED]',
    recordsCount
  );

  console.log(
    '[NSE F&O STOCKS]',
    state.stocks.length
  );

  console.log(
    '[INDEXES]',
    state.indexes.length
  );

  console.log(
    '[OPTION CONTRACTS]',
    state.options.length
  );

  cleanupMemory();

  console.log(
    '[INSTRUMENT LOADING SUCCESS]'
  );

  return {

    stockFutures: state.stocks.length,

    indexes: state.indexes,

    options: state.options.length

  };
}

// ---------- INDEX FUTURE KEY ----------

function getIndexFutureKey(item) {

  const key =
    item.underlyingKey ||
    item.underlying_key ||
    item.instrument_key;

  const future = state.instruments.find(x =>

    x.instrument_type === 'FUT' &&

    x.underlying_key === key &&

    x.expiry >= istDate()

  );

  return future?.instrument_key || null;
}

// ========== PART 3 START ==========

// ---------- CANDLE RETRY SETTINGS ----------

const CANDLE_RETRY_COUNT = 2;

const CANDLE_RETRY_DELAY_MS = 2000;

// ---------- IST MARKET TIME ----------

function getCandleMarketTime() {

  const parts = new Intl.DateTimeFormat(
    'en-GB',
    {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23'
    }
  ).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(x => [x.type, x.value])
  );

  return {

    hour: Number(values.hour),

    minute: Number(values.minute),

    second: Number(values.second)

  };
}

// ---------- EXPECTED COMPLETED CANDLE ----------

function expectedCompletedCandle() {

  const now = Date.now();

  const marketTime =
    getCandleMarketTime();

  const minutes =

    marketTime.hour * 60 +

    marketTime.minute;

  // Before first completed candle

  if (minutes < 560) {

    return null;
  }

  // Market close protection

  if (minutes >= 930) {

    return new Date(

      `${istDate()}T15:25:00+05:30`

    ).getTime();
  }

  return (

    Math.floor(now / 300000) *

    300000 - 300000

  );
}

// ---------- COMPLETED CANDLES ----------

function normalizeCandles(rows) {

  const now = Date.now();

  const unique = new Map();

  for (const c of rows || []) {

    if (!Array.isArray(c)) continue;

    const time = new Date(c[0]).getTime();

    if (!Number.isFinite(time)) continue;

    // Ignore running candle

    if (time + 300000 > now) continue;

    const candle = {

      time: c[0],

      open: Number(c[1]),

      high: Number(c[2]),

      low: Number(c[3]),

      close: Number(c[4]),

      volume: c[5] == null

        ? null : Number(c[5]),

      oi: c[6] == null

        ? null : Number(c[6])

    };

    if (

      ![
        candle.open,
        candle.high,
        candle.low,
        candle.close
      ].every(Number.isFinite)

    ) continue;

    if (

      candle.open <= 0 ||

      candle.close <= 0 ||

      candle.high < candle.low

    ) continue;

    unique.set(time, candle);
  }

  return [...unique.values()]

    .sort((a, b) =>

      new Date(a.time) -

      new Date(b.time)

    )

    .slice(-CONFIG.MAX_CANDLES);
}

// ---------- INTRADAY CANDLE RETRY ----------

async function getIntradayWithRetry(

  instrumentKey,

  historical = []

) {

  const key = encodeURIComponent(

    instrumentKey

  );

  const expected =

    expectedCompletedCandle();

  let latestCandles = [];

  for (

    let attempt = 0;

    attempt <= CANDLE_RETRY_COUNT;

    attempt++

  ) {

    const response = await api(

      `/v3/historical-candle/intraday/${key}/minutes/5`

    );

    latestCandles = normalizeCandles([

      ...historical,

      ...(response.data?.candles || [])

    ]);

    const last = latestCandles.at(-1);

    if (expected === null) {

      return latestCandles;
    }

    const lastTime = last

      ? new Date(last.time).getTime()

      : 0;

    if (lastTime >= expected) {

      if (attempt > 0) {

        console.log(

          '[CANDLE RETRY SUCCESS]',

          instrumentKey,

          last.time

        );
      }

      return latestCandles;
    }

    if (attempt < CANDLE_RETRY_COUNT) {

      console.log(

        '[CANDLE DELAY RETRY]',

        instrumentKey,

        attempt + 1

      );

      await sleep(

        CANDLE_RETRY_DELAY_MS *

        (attempt + 1)

      );
    }
  }

  console.warn(

    '[LATEST CANDLE NOT AVAILABLE]',

    instrumentKey

  );

  // Part 4 freshness check rejects stale data

  return latestCandles;
}

// ---------- HISTORICAL 5 MIN CANDLES ----------

async function getCandles(instrumentKey) {

  const today = istDate();

  const key = encodeURIComponent(

    instrumentKey

  );

  let cached =

    state.historicalCache.get(instrumentKey);

  if (!cached || cached.date !== today) {

    const from = istDate(

      new Date(

        Date.now() - 25 * 86400000

      )

    );

    const yesterday = istDate(

      new Date(

        Date.now() - 86400000

      )

    );

    const response = await api(

      `/v3/historical-candle/${key}/minutes/5/${yesterday}/${from}`

    );

    const candles = (

      response.data?.candles || []

    )

      .filter(c =>

        istDate(new Date(c[0])) < today

      )

      .sort((a, b) =>

        new Date(b[0]) -

        new Date(a[0])

      )

      .slice(0, CONFIG.MAX_CANDLES);

    cached = {

      date: today,

      candles

    };

    if (candles.length >= 30) {

      state.historicalCache.set(

        instrumentKey,

        cached

      );

      trimMap(

        state.historicalCache,

        CONFIG.MAX_HISTORY_CACHE

      );
    }

    console.log(

      '[HISTORY CACHE LOADED]',

      instrumentKey

    );
  }

  return getIntradayWithRetry(

    instrumentKey,

    cached.candles

  );
}

// ---------- STOCK DAILY CANDLES ----------

async function getDailyCandles(instrumentKey) {

  const today = istDate();

  const cached =

    state.dailyCache.get(instrumentKey);

  if (cached?.date === today) {

    return cached.candles;
  }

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

  const candles = (

    response.data?.candles || []

  )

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

    );

  if (candles.length >= 30) {

    state.dailyCache.set(

      instrumentKey,

      {

        date: today,

        candles

      }

    );

    trimMap(

      state.dailyCache,

      240

    );
  }

  return candles;
}

// ---------- INDEX SPOT + FUTURES ----------

async function getIndexCandles(item) {

  const futureKey =

    getIndexFutureKey(item);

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

  const candles = spotCandles.map(c => {

    const future = futureMap.get(

      new Date(c.time).getTime()

    );

    const validOI =

      future &&

      Number.isFinite(future.oi) &&

      future.oi > 0;

    const validVolume =

      future &&

      Number.isFinite(future.volume) &&

      future.volume >= 0;

    return {

      ...c,

      volume: validVolume

        ? future.volume : null,

      oi: validOI

        ? future.oi : null

    };
  });

  const last = candles.at(-1);

  console.log(

    '[INDEX OI CHECK]',

    {

      symbol: item.symbol,

      futureKey,

      candleTime: last?.time,

      oi: last?.oi,

      volume: last?.volume,

      oiAvailable:

        Number.isFinite(last?.oi) &&

        last.oi > 0

    }

  );

  return candles;
}

// ---------- EMA CALCULATION ----------

function EMA(values, period) {

  if (

    !Array.isArray(values) ||

    values.length < period ||

    !values.every(Number.isFinite)

  ) {

    return null;
  }

  const k = 2 / (period + 1);

  let result = values

    .slice(0, period)

    .reduce((a, b) => a + b, 0)

    / period;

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

  return values.length

    ? values.reduce(

        (a, b) => a + b,

        0

      ) / values.length

    : 0;
}

// ---------- ATR ----------

function ATR(candles, period = 14) {

  const ranges = [];

  for (

    let i = 1;

    i < candles.length;

    i++

  ) {

    const c = candles[i];

    const p = candles[i - 1];

    ranges.push(

      Math.max(

        c.high - c.low,

        Math.abs(c.high - p.close),

        Math.abs(c.low - p.close)

      )

    );
  }

  return ranges.length >= period

    ? average(ranges.slice(-period))

    : null;
}

// ---------- EXACT EMA 9/15 CROSS ----------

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

// ---------- RECENT 3 CANDLE INDEX CROSS ----------

function detectRecentIndexCross(candles) {

  const last = candles.at(-1);

  if (!last) return 'NONE';

  const today =

    istDate(new Date(last.time));

  const closes =

    candles.map(c => c.close);

  if (!closes.every(Number.isFinite)) {

    return 'NONE';
  }

  for (

    let offset = 0;

    offset < CONFIG.INDEX_CROSS_LOOKBACK;

    offset++

  ) {

    const end =

      candles.length - 1 - offset;

    if (end < 29) break;

    const candle = candles[end];

    if (

      istDate(new Date(candle.time))

      !== today

    ) break;

    if (

      new Date(last.time) -

      new Date(candle.time)

      !== offset * 300000

    ) break;

    const cross = detectEMACross(

      closes.slice(0, end + 1)

    );

    if (cross !== 'NONE') {

      return cross;
    }
  }

  return 'NONE';
}

// ---------- OI VOLUME PRICE CONFIRMATION ----------

function calculateMarketConfirmation(candles) {

  if (

    !candles ||

    candles.length < 30

  ) return null;

  const last = candles.at(-1);

  const prev = candles.at(-2);

  const volumeHistory = candles

    .slice(

      -(CONFIG.VOLUME_PERIOD + 1),

      -1

    )

    .map(c => c.volume);

  // ---------- VOLUME VALIDATION ----------

  if (

    volumeHistory.length !==

      CONFIG.VOLUME_PERIOD ||

    !volumeHistory.every(x =>

      Number.isFinite(x) && x >= 0

    ) ||

    !Number.isFinite(last.volume) ||

    !Number.isFinite(prev.volume) ||

    last.volume <= 0 ||

    prev.volume < 0

  ) return null;

  // ---------- OI VALIDATION ----------

  if (

    !Number.isFinite(last.oi) ||

    !Number.isFinite(prev.oi) ||

    last.oi <= 0 ||

    prev.oi <= 0

  ) return null;

  // ---------- PRICE VALIDATION ----------

  if (

    !Number.isFinite(last.close) ||

    !Number.isFinite(prev.close) ||

    prev.close <= 0

  ) return null;

  // ---------- PRICE CONFIRMATION ----------

  const priceChange =

    last.close - prev.close;

  const priceChangePct =

    priceChange / prev.close * 100;

  const priceIncrease =

    priceChange > 0;

  const priceDecrease =

    priceChange < 0;

  // ---------- VOLUME CONFIRMATION ----------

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

      ? volumeChange /

        prev.volume * 100

      : null;

  const volumeIncrease =

    last.volume > prev.volume &&

    volumeRatio >=

      CONFIG.VOLUME_MULTIPLIER;

  // ---------- OPEN INTEREST ----------

  const oiChangeValue =

    last.oi - prev.oi;

  const oiChangePct =

    oiChangeValue / prev.oi * 100;

  const oiIncrease =

    last.oi > prev.oi &&

    oiChangeValue > 0 &&

    oiChangePct > 0;

  // ---------- CANDLE DIRECTION ----------

  const bullishCandle =

    last.close > last.open;

  const bearishCandle =

    last.close < last.open;

  // ---------- FINAL CONFIRMATION ----------

  return {

    price: last.close,

    previousPrice: prev.close,

    priceChange,

    priceChangePct,

    priceIncrease,

    priceDecrease,

    volume: last.volume,

    previousVolume: prev.volume,

    volumeAverage,

    volumeRatio,

    volumeChange,

    volumeChangePct,

    volumeIncrease,

    oi: last.oi,

    previousOI: prev.oi,

    oiChange: oiChangePct,

    oiChangeValue,

    oiChangePct,

    oiIncrease,

    positiveOIChange:

      oiChangeValue > 0,

    bullishCandle,

    bearishCandle,

    candleTime: last.time,

    candleClosed: true,

    dataSource: 'UPSTOX'

  };
}

console.log('[CANDLE DELAY RETRY ENABLED]');
console.log('[COMPLETED 5 MIN CANDLE ONLY]');
console.log('[INDEX RECENT 3 CANDLE CROSS]');
console.log('[STOCK DAILY EMA ENABLED]');
console.log('[FUTURES OI CONFIRMATION READY]');
console.log('[VOLUME 1.5X CONFIRMATION READY]');
console.log('[PRICE CONFIRMATION READY]');

// ========== PART 4 START ==========

// ---------- CANDLE FRESHNESS ----------

function isFreshCandle(candle) {

  if (!candle?.time) return false;

  const start =

    new Date(candle.time).getTime();

  if (!Number.isFinite(start)) {

    return false;
  }

  const end = start + 300000;

  const age = Date.now() - end;

  const expected =

    expectedCompletedCandle();

  if (expected === null) {

    return false;
  }

  return (

    istDate(new Date(start)) === istDate() &&

    start === expected &&

    age >= 0 &&

    age < 300000

  );
}

// ---------- DASHBOARD CONFIRMATION ----------

function saveConfirmation(item, data) {

  const map = item.marketType === 'INDEX'

    ? state.indexConfirmation

    : state.stockConfirmation;

  map.set(item.symbol, {

    ...data,

    symbol: item.symbol,

    marketType: item.marketType,

    updatedAt: new Date().toISOString()

  });

  trimMap(

    map,

    item.marketType === 'INDEX'

      ? 4 : 250

  );
}

// ---------- MAIN SIGNAL ENGINE ----------

function analyseInstrument(

  item,

  candles,

  dailyCandles = [],

  spotCandles = []

) {

  const isIndex =

    item.marketType === 'INDEX';

  const isStock =

    item.marketType === 'STOCK';

  // ---------- REJECTION PROTECTION ----------

  function reject(reason) {

    saveConfirmation(item, {

      signal: 'WAIT',

      reason,

      buyCount: null,

      sellCount: null,

      dataAvailable: false

    });

    console.log(

      '[SIGNAL WAIT]',

      item.symbol,

      reason

    );

    return null;
  }

  // ---------- MARKET VALIDATION ----------

  if (!isIndex && !isStock) {

    return reject('INVALID MARKET TYPE');
  }

  if (

    isIndex &&

    !INDEX_NAMES.includes(item.symbol)

  ) {

    return reject('INDEX NOT ALLOWED');
  }

  // ---------- CANDLE VALIDATION ----------

  if (

    !Array.isArray(candles) ||

    candles.length < 30

  ) {

    return reject('INSUFFICIENT CANDLES');
  }

  const last = candles.at(-1);

  const prev = candles.at(-2);

  const today = istDate();

  const lastDate =

    istDate(new Date(last.time));

  const prevDate =

    istDate(new Date(prev.time));

  // ---------- FIRST INDEX CANDLE ----------

  const firstIndexCandle =

    isIndex &&

    lastDate === today &&

    prevDate < today &&

    last.time.slice(11, 16) === '09:15' &&

    prev.time.slice(11, 16) === '15:25';

  // ---------- OLD CANDLE PROTECTION ----------

  if (

    lastDate !== today ||

    (

      !firstIndexCandle &&

      prevDate !== today

    )

  ) {

    return reject('OLD CANDLE');
  }

  // ---------- FRESH CANDLE REQUIRED ----------

  if (!isFreshCandle(last)) {

    return reject('STALE CANDLE');
  }

  // ---------- CANDLE GAP PROTECTION ----------

  if (

    !firstIndexCandle &&

    new Date(last.time).getTime() -

    new Date(prev.time).getTime()

    !== 300000

  ) {

    return reject('CANDLE GAP');
  }

  // ---------- EMA DATA ----------

  let emaCloses =

    candles.map(c => c.close);

  // ---------- STOCK DAILY EMA ----------

  if (isStock) {

    if (

      !Array.isArray(dailyCandles) ||

      dailyCandles.length < 30

    ) {

      return reject(

        'DAILY EMA DATA MISSING'

      );
    }

    const previousSession = candles

      .filter(c =>

        istDate(new Date(c.time)) < today

      )

      .at(-1);

    if (

      !previousSession ||

      istDate(

        new Date(

          dailyCandles.at(-1).time

        )

      ) !== istDate(

        new Date(previousSession.time)

      )

    ) {

      return reject('DAILY CANDLE MISMATCH');
    }

    // ---------- STOCK SPOT PRICE ----------

    const spotLast =

      spotCandles.at(-1);

    if (

      !spotLast ||

      !Number.isFinite(spotLast.close) ||

      spotLast.close <= 0 ||

      new Date(spotLast.time).getTime() !==

      new Date(last.time).getTime()

    ) {

      return reject(

        'SPOT FUTURE TIME MISMATCH'

      );
    }

    emaCloses = [

      ...dailyCandles.map(c => c.close),

      spotLast.close

    ];
  }

  // ---------- EMA VALIDATION ----------

  if (!emaCloses.every(Number.isFinite)) {

    return reject('INVALID EMA DATA');
  }

  // ---------- EMA 9 / 15 ----------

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

    return reject('EMA NOT AVAILABLE');
  }

  // ---------- EMA CROSS ----------

  const cross = isIndex

    ? detectRecentIndexCross(candles)

    : detectEMACross(emaCloses);

  // ---------- MARKET CONFIRMATION ----------

  const market =

    calculateMarketConfirmation(candles);

  if (!market) {

    return reject(

      'OI VOLUME PRICE DATA MISSING'

    );
  }

  // ---------- ATR CALCULATION ----------

  const atr = ATR(

    candles,

    CONFIG.ATR_PERIOD

  );

  if (

    !Number.isFinite(atr) ||

    atr <= 0

  ) {

    return reject('ATR NOT AVAILABLE');
  }

  // ---------- BULLISH TREND ----------

  const bullishTrend =

    ema9 > ema15 &&

    (

      !isIndex ||

      (

        last.close > ema9 &&

        last.close > ema15

      )

    );

  // ---------- BEARISH TREND ----------

  const bearishTrend =

    ema9 < ema15 &&

    (

      !isIndex ||

      (

        last.close < ema9 &&

        last.close < ema15

      )

    );

  // ---------- BULLISH 5 CONDITIONS ----------

  const buy = {

    emaCross:

      cross === 'UP' &&

      bullishTrend,

    priceIncrease:

      market.priceIncrease,

    volumeIncrease:

      market.volumeIncrease,

    oiIncrease:

      market.oiIncrease &&

      market.positiveOIChange,

    bullishCandle:

      market.bullishCandle

  };

  // ---------- BEARISH 5 CONDITIONS ----------

  const sell = {

    emaCross:

      cross === 'DOWN' &&

      bearishTrend,

    priceDecrease:

      market.priceDecrease,

    volumeIncrease:

      market.volumeIncrease,

    oiIncrease:

      market.oiIncrease &&

      market.positiveOIChange,

    bearishCandle:

      market.bearishCandle

  };

  // ---------- CONFIRMATION COUNT ----------

  const buyCount =

    Object.values(buy)

      .filter(Boolean).length;

  const sellCount =

    Object.values(sell)

      .filter(Boolean).length;

  // ---------- FINAL SIGNAL ----------

  let signal = 'WAIT';

  if (

    buyCount === CONFIG.MIN_CONDITIONS &&

    bullishTrend

  ) {

    signal = 'VERY_STRONG_BUY';

  } else if (

    sellCount === CONFIG.MIN_CONDITIONS &&

    bearishTrend

  ) {

    signal = 'VERY_STRONG_SELL';
  }

  // ---------- MARKET TREND ----------

  const trend = bullishTrend

    ? 'BULLISH'

    : bearishTrend

      ? 'BEARISH'

      : 'NEUTRAL';

  // ---------- DASHBOARD CONFIRMATION ----------

  const confirmationData = {

    ...market,

    symbol: item.symbol,

    marketType: item.marketType,

    ema9,

    ema15,

    cross,

    trend,

    signal,

    buyCount,

    sellCount,

    buyConfirmation: `${buyCount}/5`,

    sellConfirmation: `${sellCount}/5`,

    buyConditions: buy,

    sellConditions: sell,

    bullishTrend,

    bearishTrend,

    dataAvailable: true,

    priceSource: isIndex

      ? 'INDEX_SPOT'

      : 'STOCK_FUTURES',

    oiSource: isIndex

      ? 'INDEX_FUTURES'

      : 'STOCK_FUTURES',

    volumeSource: isIndex

      ? 'INDEX_FUTURES'

      : 'STOCK_FUTURES',

    timeframe: isStock

      ? '1D'

      : '5min',

    confirmationTimeframe: '5min',

    candleTime: last.time,

    candleClosed: true,

    dataSource: 'UPSTOX'

  };

  saveConfirmation(

    item,

    confirmationData

  );

  // ---------- INDEX LIVE LOG ----------

  if (isIndex) {

    console.log(

      '[INDEX CONFIRMATION]',

      JSON.stringify(

        confirmationData

      )

    );
  }

  // ---------- WAIT SIGNAL ----------

  if (signal === 'WAIT') {

    if (isIndex) {

      console.log(

        '[INDEX WAIT]',

        item.symbol,

        'EMA:', cross,

        'BUY:', buyCount + '/5',

        'SELL:', sellCount + '/5'

      );
    }

    return null;
  }

  // ---------- FINAL FRESHNESS CHECK ----------

  if (!isFreshCandle(last)) {

    return reject(

      'SIGNAL CANDLE EXPIRED'

    );
  }

  // ---------- TRADE DIRECTION ----------

  const isBuy =

    signal === 'VERY_STRONG_BUY';

  const action = isIndex

    ? (

        isBuy

          ? 'SELL PE'

          : 'SELL CE'

      )

    : (

        isBuy

          ? 'BUY CE'

          : 'BUY PE'

      );

  // ---------- ENTRY PRICE ----------

  const entry = last.close;

  // ---------- ATR RISK ----------

  const risk =

    atr * CONFIG.SL_ATR;

  // ---------- STOP LOSS ----------

  const stopLoss = isBuy

    ? entry - risk

    : entry + risk;

  // ---------- TARGET 1 ----------

  const target1 = isBuy

    ? entry +

      risk * CONFIG.TARGET1_RR

    : entry -

      risk * CONFIG.TARGET1_RR;

  // ---------- TARGET 2 ----------

  const target2 = isBuy

    ? entry +

      risk * CONFIG.TARGET2_RR

    : entry -

      risk * CONFIG.TARGET2_RR;

  // ---------- ENTRY VALIDATION ----------

  if (

    ![

      entry,

      stopLoss,

      target1,

      target2

    ].every(Number.isFinite) ||

    entry <= 0 ||

    stopLoss <= 0 ||

    target1 <= 0 ||

    target2 <= 0

  ) {

    return reject('INVALID TRADE LEVELS');
  }

  // ---------- 5/5 SIGNAL LOG ----------

  console.log(

    '[5/5 CONFIRMATION SUCCESS]',

    JSON.stringify({

      symbol: item.symbol,

      marketType: item.marketType,

      signal,

      action,

      confirmation: '5/5',

      ema9,

      ema15,

      cross,

      price: market.price,

      priceChange: market.priceChange,

      volume: market.volume,

      volumeRatio: market.volumeRatio,

      oi: market.oi,

      oiChange: market.oiChangeValue,

      candleTime: last.time

    })

  );

  // ---------- FINAL SIGNAL RESULT ----------

  return {

    ...confirmationData,

    instrumentKey:

      item.instrumentKey,

    underlyingKey:

      item.underlyingKey,

    signal,

    action,

    confirmation: '5/5',

    conditions:

      isBuy ? buy : sell,

    entry,

    stopLoss,

    target1,

    target2,

    atr,

    candleTime: last.time,

    candleClosed: true,

    dataSource: 'UPSTOX'

  };
}

// ---------- DASHBOARD CONFIRMATIONS ----------

function getDashboardConfirmations() {

  const now = Date.now();

  function formatData(data) {

    const candleEnd =

      new Date(data.candleTime).getTime()

      + 300000;

    const age = now - candleEnd;

    const stale =

      !Number.isFinite(age) ||

      age < 0 ||

      age >= 300000 ||

      data.dataAvailable === false;

    return {

      ...data,

      stale,

      ageSeconds:

        Number.isFinite(age)

          ? Math.round(age / 1000)

          : null

    };
  }

  return {

    status: 'OK',

    version: CONFIG.VERSION,

    indexes: [

      ...state.indexConfirmation.values()

    ].map(formatData),

    stocks: [

      ...state.stockConfirmation.values()

    ].map(formatData),

    updatedAt:

      new Date().toISOString()

  };
}

// ---------- SIGNAL ENGINE STARTUP LOG ----------

console.log('[5/5 SIGNAL ENGINE READY]');
console.log('[CANDLE FRESHNESS PROTECTION]');
console.log('[OLD CANDLE REJECTION ENABLED]');
console.log('[CANDLE GAP PROTECTION ENABLED]');
console.log('[INDEX RECENT 3 CANDLE CROSS]');
console.log('[STOCK DAILY EMA EXACT CROSS]');
console.log('[NIFTY ENABLED]');
console.log('[BANKNIFTY ENABLED]');
console.log('[SENSEX ENABLED]');
console.log('[FINNIFTY ENABLED]');
console.log('[NSE F&O STOCK SIGNAL ENGINE]');
console.log('[MARKET UP = PE SELL]');
console.log('[MARKET DOWN = CE SELL]');
console.log('[STOCK UP = CE BUY]');
console.log('[STOCK DOWN = PE BUY]');
console.log('[RSI DISABLED]');
console.log('[VWAP DISABLED]');
console.log('[AUTO ORDER DISABLED]');
console.log('[MANUAL TRADE ONLY]');

// ========== PART 5 START ==========

// ---------- AUTOMATIC STRIKE SELECTION ----------

async function selectStrike(signal) {

  const isIndex =
    signal.marketType === 'INDEX';

  const isBuy =
    signal.signal === 'VERY_STRONG_BUY';

  const side = isIndex

    ? (isBuy ? 'PE' : 'CE')

    : (isBuy ? 'CE' : 'PE');

  const today = istDate();

  const contracts = state.options.filter(x =>

    x.underlying_key ===
      signal.underlyingKey &&

    x.instrument_type === side &&

    expiryOf(x.expiry) >= today

  );

  if (!contracts.length) {

    console.log(
      '[OPTION CONTRACT NOT FOUND]',
      signal.symbol
    );

    return null;
  }

  // ---------- NEAREST EXPIRY ----------

  const expiry = contracts

    .map(x => expiryOf(x.expiry))

    .sort()[0];

  const contractMap = new Map(

    contracts

      .filter(x =>
        expiryOf(x.expiry) === expiry
      )

      .map(x => [
        x.instrument_key,
        x
      ])

  );

  // ---------- LIVE OPTION CHAIN ----------

  const response = await api(

    `/v2/option/chain?instrument_key=${
      encodeURIComponent(
        signal.underlyingKey
      )
    }&expiry_date=${expiry}`

  );

  const rows = response.data || [];

  const choices = [];

  // ---------- DELTA SETTINGS ----------

  const minDelta = isIndex

    ? CONFIG.INDEX_MIN_DELTA

    : CONFIG.STOCK_MIN_DELTA;

  const maxDelta = isIndex

    ? CONFIG.INDEX_MAX_DELTA

    : CONFIG.STOCK_MAX_DELTA;

  // ---------- OPTION FILTER ----------

  for (const row of rows) {

    const option = side === 'CE'

      ? row.call_options

      : row.put_options;

    if (!option) continue;

    const contract = contractMap.get(

      option.instrument_key

    );

    if (!contract) continue;

    const md =
      option.market_data || {};

    const greeks =
      option.option_greeks || {};

    const ltp = Number(md.ltp || 0);

    const bid =
      Number(md.bid_price || 0);

    const ask =
      Number(md.ask_price || 0);

    const delta =
      Number(greeks.delta);

    const oi =
      Number(md.oi || 0);

    const previousOI =

      md.prev_oi == null

        ? null

        : Number(md.prev_oi);

    const volume =
      Number(md.volume || 0);

    const strike =
      Number(contract.strike_price);

    const lotSize =
      Number(contract.lot_size);

    const spot = Number(

      row.underlying_spot_price

    );

    // ---------- DATA VALIDATION ----------

    if (

      ![
        ltp,
        bid,
        ask,
        delta,
        oi,
        volume,
        strike,
        lotSize
      ].every(Number.isFinite) ||

      ltp < 5 ||

      ltp > 1000 ||

      bid <= 0 ||

      ask < bid ||

      oi <= 0 ||

      volume <= 0 ||

      strike <= 0 ||

      lotSize <= 0

    ) continue;

    // ---------- INDEX OTM ONLY ----------

    if (isIndex) {

      if (

        !Number.isFinite(spot) ||

        spot <= 0

      ) continue;

      const isOTM = side === 'CE'

        ? strike > spot

        : strike < spot;

      if (!isOTM) continue;
    }

    // ---------- DELTA FILTER ----------

    const deltaPass = side === 'CE'

      ? (

          delta >= minDelta &&

          delta <= maxDelta

        )

      : (

          delta <= -minDelta &&

          delta >= -maxDelta

        );

    // ---------- SPREAD FILTER ----------

    const spread =

      (ask - bid) / bid * 100;

    if (

      !deltaPass ||

      spread > CONFIG.MAX_SPREAD

    ) {

      console.log(

        '[OPTION REJECT]',

        JSON.stringify({

          symbol: signal.symbol,

          strike,

          side,

          delta,

          spread,

          reason: !deltaPass

            ? 'DELTA FILTER FAILED'

            : 'SPREAD TOO HIGH'

        })

      );

      continue;
    }

    // ---------- OPTION OI CHANGE ----------

    const oiChangeValue =

      Number.isFinite(previousOI) &&

      previousOI > 0

        ? oi - previousOI

        : null;

    const oiChangePct =

      oiChangeValue !== null

        ? oiChangeValue /
          previousOI * 100

        : null;

    choices.push({

      symbol:
        contract.trading_symbol,

      instrumentKey:
        contract.instrument_key,

      strike,

      expiry,

      side,

      lotSize,

      ltp,

      bid,

      ask,

      delta,

      oi,

      previousOI,

      oiChangeValue,

      oiChangePct,

      volume,

      spread,

      spotPrice:

        Number.isFinite(spot)

          ? spot : null

    });
  }

  // ---------- NO VALID OPTION ----------

  if (!choices.length) {

    console.log(

      '[OPTION WAIT]',

      signal.symbol,

      'NO VALID OPTION'

    );

    return null;
  }

  // ---------- OPTION RANKING ----------

  const maxVolume = Math.max(

    ...choices.map(x => x.volume),

    1

  );

  const maxOI = Math.max(

    ...choices.map(x => x.oi),

    1

  );

  function score(x) {

    const targetDelta = isIndex

      ? 0.35

      : 0.65;

    const deltaRange = isIndex

      ? 0.05

      : 0.15;

    return (

      (x.volume / maxVolume) * 40 +

      (x.oi / maxOI) * 30 +

      (

        1 - Math.min(

          Math.abs(

            Math.abs(x.delta) -
            targetDelta

          ) / deltaRange,

          1

        )

      ) * 20 +

      (

        1 - Math.min(

          x.spread / 8,

          1

        )

      ) * 10

    );
  }

  choices.sort(

    (a, b) => score(b) - score(a)

  );

  const selected = choices[0];

  console.log(

    '[OPTION SELECTED]',

    JSON.stringify({

      symbol: signal.symbol,

      strike: selected.strike,

      side: selected.side,

      premium: selected.ltp,

      delta: selected.delta,

      oi: selected.oi,

      volume: selected.volume,

      spread: selected.spread,

      lotSize: selected.lotSize

    })

  );

  return selected;
}

// ---------- PRICE ROUNDING ----------

function round2(value) {

  return Math.round(

    (value + Number.EPSILON) * 100

  ) / 100;
}

// ---------- OPTION ENTRY SL TARGET ----------

function calculateOptionRisk(

  option,

  marketType

) {

  if (

    !option ||

    !Number.isFinite(option.ltp) ||

    option.ltp <= 0 ||

    !Number.isFinite(option.lotSize) ||

    option.lotSize <= 0 ||

    !['INDEX', 'STOCK'].includes(
      marketType
    )

  ) return null;

  const isSell =
    marketType === 'INDEX';

  // ---------- SIGNAL REFERENCE ENTRY ----------

  const entry = option.ltp;

  // ---------- 20% STOP LOSS ----------

  const risk = entry * 0.20;

  const stopLoss = isSell

    ? entry + risk

    : entry - risk;

  // ---------- TARGET 1 ----------

  const target1 = isSell

    ? entry -

      risk * CONFIG.TARGET1_RR

    : entry +

      risk * CONFIG.TARGET1_RR;

  // ---------- TARGET 2 ----------

  const target2 = isSell

    ? entry -

      risk * CONFIG.TARGET2_RR

    : entry +

      risk * CONFIG.TARGET2_RR;

  const riskPerLot =

    risk * option.lotSize;

  return {

    optionEntry: round2(entry),

    optionSL: round2(stopLoss),

    optionTarget1: round2(target1),

    optionTarget2: round2(target2),

    riskPerUnit: round2(risk),

    riskPerLot: round2(riskPerLot),

    reward1PerLot: round2(

      riskPerLot *
      CONFIG.TARGET1_RR

    ),

    reward2PerLot: round2(

      riskPerLot *
      CONFIG.TARGET2_RR

    ),

    stopLossPercent: 20,

    target1Percent: 30,

    target2Percent: 50,

    riskFilterEnabled:

      CONFIG.RISK_FILTER_ENABLED

  };
}

// ---------- LIVE OPTION PROFIT LOSS ----------

function calculateLivePnL(

  entry,

  ltp,

  lotSize,

  action

) {

  if (

    ![entry, ltp, lotSize]

      .every(Number.isFinite) ||

    entry <= 0 ||

    ltp <= 0 ||

    lotSize <= 0 ||

    ![
      'SELL CE',
      'SELL PE',
      'BUY CE',
      'BUY PE'
    ].includes(action)

  ) return null;

  const isSell =

    action.startsWith('SELL');

  const points = isSell

    ? entry - ltp

    : ltp - entry;

  return {

    pnlPoints: round2(points),

    pnlPerLot: round2(

      points * lotSize

    ),

    pnlPercent: round2(

      points / entry * 100

    ),

    estimated: true

  };
}

// ---------- DUPLICATE SIGNAL PROTECTION ----------

function getSignalTime(signal) {

  return signal.marketType === 'STOCK'

    ? istDate(

        new Date(signal.candleTime)

      )

    : new Date(

        signal.candleTime

      ).toISOString();
}

function getSignalKey(signal) {

  return [

    signal.marketType,

    signal.symbol,

    signal.signal,

    getSignalTime(signal)

  ].join('_');
}

function isNewSignal(signal) {

  const key = getSignalKey(signal);

  if (state.lastAlerts.has(key)) {

    console.log(

      '[DUPLICATE SIGNAL BLOCKED]',

      signal.symbol,

      signal.signal

    );

    return false;
  }

  state.lastAlerts.set(

    key,

    Date.now()

  );

  trimMap(state.lastAlerts, 5000);

  return true;
}

// ---------- LIVE ALERT CREATION ----------

function createLiveAlert(result) {

  const option = result.option;

  const risk = result.optionRisk;

  return {

    title:

      'SMART TRADE INDIA V15 LIVE ALERT',

    symbol: result.symbol,

    marketType: result.marketType,

    signal: result.signal,

    action: result.action,

    trend: result.trend,

    confirmation: result.confirmation,

    ema9: result.ema9,

    ema15: result.ema15,

    cross: result.cross,

    price: result.price,

    previousPrice: result.previousPrice,

    priceChange: result.priceChange,

    priceChangePct: result.priceChangePct,

    volume: result.volume,

    previousVolume: result.previousVolume,

    volumeRatio: result.volumeRatio,

    volumeChange: result.volumeChange,

    volumeChangePct: result.volumeChangePct,

    oi: result.oi,

    previousOI: result.previousOI,

    oiChange: result.oiChange,

    oiChangeValue: result.oiChangeValue,

    oiIncrease: result.oiIncrease,

    strike: option.strike,

    optionSymbol: option.symbol,

    optionInstrumentKey:

      option.instrumentKey,

    expiry: option.expiry,

    lotSize: option.lotSize,

    optionSide: option.side,

    optionPremium: option.ltp,

    optionLTP: option.ltp,

    optionOI: option.oi,

    optionOIChange:

      option.oiChangeValue,

    optionOIChangePct:

      option.oiChangePct,

    optionVolume: option.volume,

    delta: option.delta,

    bid: option.bid,

    ask: option.ask,

    spread: option.spread,

    entry: risk.optionEntry,

    stopLoss: risk.optionSL,

    target1: risk.optionTarget1,

    target2: risk.optionTarget2,

    riskPerLot: risk.riskPerLot,

    reward1PerLot: risk.reward1PerLot,

    reward2PerLot: risk.reward2PerLot,

    pnlPoints: 0,

    pnlPerLot: 0,

    pnlPercent: 0,

    pnlEstimated: true,

    timeframe: result.timeframe,

    confirmationTimeframe: '5min',

    candleTime: result.candleTime,

    alertTime: new Date().toISOString(),

    dataSource: 'UPSTOX',

    autoOrder: false,

    manualTradeOnly: true

  };
}

// ---------- PART 5 STARTUP LOG ----------

console.log('[AUTOMATIC STRIKE SELECTION READY]');
console.log('[NEAREST EXPIRY PROTECTION]');
console.log('[INDEX OTM STRIKE ONLY]');
console.log('[INDEX DELTA 0.30 - 0.40]');
console.log('[STOCK DELTA 0.50 - 0.80]');
console.log('[MAX SPREAD 2 PERCENT]');
console.log('[PREMIUM 5 - 1000]');
console.log('[OPTION STOP LOSS 20 PERCENT]');
console.log('[OPTION TARGET 1 - 30 PERCENT]');
console.log('[OPTION TARGET 2 - 50 PERCENT]');
console.log('[RISK PER LOT DISPLAY ENABLED]');
console.log('[LIVE OPTION PNL READY]');
console.log('[DUPLICATE SIGNAL PROTECTION READY]');
console.log('[AUTO ORDER DISABLED]');
console.log('[MANUAL TRADE ONLY]');

// ========== PART 6A START ==========

const WebSocket = require('ws');
const protobuf = require('protobufjs');

// ---------- LIVE CONFIG ----------

const LIVE_CONFIG = {

  MAX_OPTION_TRACKING: 40,

  RECONNECT_MIN: 5000,

  RECONNECT_MAX: 120000,

  STALE_MS: 15000,

  HEARTBEAT_TIMEOUT: 60000

};

// ---------- PROTOBUF DECODER ----------

const liveProto = protobuf.parse(`

syntax = "proto3";

message LTPC {

  double ltp = 1;

  int64 ltt = 2;

  int64 ltq = 3;

  double cp = 4;

}

message Feed {

  LTPC ltpc = 1;

}

message FeedResponse {

  int32 type = 1;

  map<string, Feed> feeds = 2;

  int64 currentTs = 3;

}

`).root.lookupType('FeedResponse');

// ---------- WEBSOCKET STATE ----------

let marketWS = null;

let liveTimer = null;

let reconnectTimer = null;

let marketConnecting = false;

let reconnectAllowed = true;

let reconnectDelay =
  LIVE_CONFIG.RECONNECT_MIN;

let lastSocketActivity = 0;

let liveFeedStatus = 'WAITING';

const subscribedKeys = new Set();

console.log(
  '[LIVE MARKET CONFIG LOADED]'
);

console.log(
  '[LOW MEMORY WEBSOCKET MODE]'
);

console.log(
  '[LIVE INDEX TRACKING ENABLED]'
);

console.log(
  '[LIVE OPTION TRACKING ENABLED]'
);

// ========== PART 6B START ==========

// ---------- TRACK ACTIVE OPTIONS ----------

function getTrackedOptionKeys() {

  const keys = new Set();

  const today = istDate();

  for (const signal of state.signals) {

    const alert = signal.alert || signal;

    const key = alert.optionInstrumentKey;

    if (!key) continue;

    if (!alert.alertTime) continue;

    if (

      istDate(new Date(alert.alertTime))

      !== today

    ) continue;

    if (

      alert.expiry &&

      alert.expiry < today

    ) continue;

    keys.add(key);

    if (

      keys.size >=

      LIVE_CONFIG.MAX_OPTION_TRACKING

    ) break;
  }

  return [...keys];
}

// ---------- LIVE INSTRUMENT KEYS ----------

function getLiveKeys() {

  return [

    ...new Set([

      ...INDEX_KEYS.keys(),

      ...getTrackedOptionKeys()

    ])

  ];
}

// ---------- WEBSOCKET SUBSCRIPTION ----------

function sendLiveSubscription(

  method,

  keys

) {

  if (

    !marketWS ||

    marketWS.readyState !== WebSocket.OPEN ||

    !keys.length

  ) return false;

  const message = {

    guid: crypto.randomUUID(),

    method,

    data: {

      mode: 'ltpc',

      instrumentKeys: keys

    }

  };

  marketWS.send(

    Buffer.from(

      JSON.stringify(message)

    ),

    { binary: true }

  );

  return true;
}

// ---------- SUBSCRIPTION UPDATE ----------

function syncLiveSubscriptions() {

  if (

    !marketWS ||

    marketWS.readyState !== WebSocket.OPEN

  ) return;

  const wanted = new Set(

    getLiveKeys()

  );

  const removed = [

    ...subscribedKeys

  ].filter(key => !wanted.has(key));

  const added = [

    ...wanted

  ].filter(key => !subscribedKeys.has(key));

  if (

    removed.length &&

    sendLiveSubscription('unsub', removed)

  ) {

    for (const key of removed) {

      subscribedKeys.delete(key);

      state.optionPrices.delete(key);
    }
  }

  if (

    added.length &&

    sendLiveSubscription('sub', added)

  ) {

    for (const key of added) {

      subscribedKeys.add(key);
    }

    console.log(

      '[LIVE SUBSCRIPTIONS]',

      subscribedKeys.size

    );
  }
}

// ---------- LIVE MARKET DATA RECEIVER ----------

function processLiveMarketData(buffer) {

  try {

    const decoded = liveProto.decode(buffer);

    const message = liveProto.toObject(

      decoded,

      { longs: Number }

    );

    for (

      const [key, feed] of

      Object.entries(message.feeds || {})

    ) {

      if (!subscribedKeys.has(key)) {

        continue;
      }

      const ltpc = feed.ltpc;

      if (!ltpc) continue;

      const price = Number(ltpc.ltp);

      const previousClose = Number(ltpc.cp);

      const tradeTime = Number(ltpc.ltt);

      if (

        !Number.isFinite(price) ||

        price <= 0

      ) continue;

      // ---------- CHANGE POINTS ----------

      const validClose =

        Number.isFinite(previousClose) &&

        previousClose > 0;

      const change = validClose

        ? price - previousClose

        : null;

      // ---------- CHANGE PERCENTAGE ----------

      const changePct = validClose

        ? change / previousClose * 100

        : null;

      // ---------- LIVE QUOTE ----------

      const quote = {

        instrumentKey: key,

        price,

        ltp: price,

        previousClose:

          validClose ? previousClose : null,

        change,

        changePoints: change,

        changePct,

        changePercent: changePct,

        tradeTime:

          Number.isFinite(tradeTime) &&
          tradeTime > 0

            ? tradeTime : null,

        receivedAt: Date.now(),

        updatedAt: new Date().toISOString(),

        dataSource: 'UPSTOX_WEBSOCKET'

      };

      // ---------- INDEX LIVE PRICE ----------

      if (INDEX_KEYS.has(key)) {

        state.livePrices.set(

          key,

          {

            ...quote,

            symbol: INDEX_KEYS.get(key)

          }

        );

      } else {

        // ---------- OPTION LIVE PRICE ----------

        state.optionPrices.set(

          key,

          quote

        );
      }
    }

    // ---------- LOW MEMORY PROTECTION ----------

    trimMap(state.livePrices, 4);

    trimMap(

      state.optionPrices,

      LIVE_CONFIG.MAX_OPTION_TRACKING

    );

  } catch (error) {

    console.error(

      '[LIVE PROTOBUF ERROR]',

      error.message

    );
  }
}

// ---------- LIVE PRICE FRESHNESS ----------

function isLiveQuoteFresh(quote) {

  return Boolean(

    quote &&

    liveFeedStatus === 'CONNECTED' &&

    Date.now() - quote.receivedAt

      <= LIVE_CONFIG.STALE_MS

  );
}

// ---------- LIVE INDEX DASHBOARD ----------

function getLiveIndexPrices() {

  return [...INDEX_KEYS.entries()]

    .map(([key, symbol]) => {

      const quote = state.livePrices.get(key);

      const confirmation =

        state.indexConfirmation.get(symbol);

      const fresh = isLiveQuoteFresh(quote);

      return {

        symbol,

        instrumentKey: key,

        price: quote?.price ?? null,

        ltp: quote?.ltp ?? null,

        previousClose:

          quote?.previousClose ?? null,

        change:

          quote?.change ?? null,

        changePoints:

          quote?.change ?? null,

        changePct:

          quote?.changePct ?? null,

        changePercent:

          quote?.changePct ?? null,

        ema9:

          confirmation?.ema9 ?? null,

        ema15:

          confirmation?.ema15 ?? null,

        oi:

          confirmation?.oi ?? null,

        previousOI:

          confirmation?.previousOI ?? null,

        oiChange:

          confirmation?.oiChange ?? null,

        oiChangeValue:

          confirmation?.oiChangeValue ?? null,

        oiChangePct:

          confirmation?.oiChangePct ?? null,

        volume:

          confirmation?.volume ?? null,

        volumeRatio:

          confirmation?.volumeRatio ?? null,

        volumeChange:

          confirmation?.volumeChange ?? null,

        volumeChangePct:

          confirmation?.volumeChangePct ?? null,

        buyCount:

          confirmation?.buyCount ?? null,

        sellCount:

          confirmation?.sellCount ?? null,

        trend:

          confirmation?.trend || 'WAIT',

        signal:

          confirmation?.signal || 'WAIT',

        candleTime:

          confirmation?.candleTime ?? null,

        confirmationFresh: Boolean(

          confirmation?.dataAvailable &&

          isFreshCandle({

            time: confirmation.candleTime

          })

        ),

        live: fresh,

        stale: !fresh,

        tradeTime:

          quote?.tradeTime ?? null,

        updatedAt:

          quote?.updatedAt ?? null,

        dataSource: 'UPSTOX',

        priceSource: 'WEBSOCKET',

        confirmationTimeframe: '5min'

      };
    });
}

console.log(

  '[LIVE INDEX PRICE ENGINE LOADED]'

);

console.log(

  '[LIVE CHANGE POINTS ENABLED]'

);

console.log(

  '[LIVE CHANGE PERCENTAGE ENABLED]'

);

// ========== PART 6C START ==========

// ---------- CLEAR OLD LIVE CACHE ----------

function clearLiveQuoteCache() {

  state.livePrices.clear();

  state.optionPrices.clear();

  subscribedKeys.clear();
}

// ---------- AUTOMATIC RECONNECT ----------

function scheduleMarketReconnect() {

  if (

    reconnectTimer ||

    !TOKEN ||

    !reconnectAllowed

  ) return;

  const delay = reconnectDelay;

  liveFeedStatus = 'RECONNECTING';

  console.log(

    '[MARKET WS RECONNECT]',

    delay / 1000,

    'SECONDS'

  );

  reconnectTimer = setTimeout(() => {

    reconnectTimer = null;

    connectMarketWebSocket();

  }, delay);

  reconnectDelay = Math.min(

    reconnectDelay * 2,

    LIVE_CONFIG.RECONNECT_MAX

  );
}

// ---------- CONNECT UPSTOX WEBSOCKET ----------

async function connectMarketWebSocket() {

  // ---------- DUPLICATE CONNECTION PROTECTION ----------

  if (

    marketConnecting ||

    !state.ready ||

    !TOKEN ||

    !reconnectAllowed ||

    reconnectTimer

  ) return;

  if (

    marketWS &&

    [

      WebSocket.CONNECTING,

      WebSocket.OPEN,

      WebSocket.CLOSING

    ].includes(marketWS.readyState)

  ) return;

  marketConnecting = true;

  liveFeedStatus = 'CONNECTING';

  console.log(

    '[MARKET WS CONNECTING]'

  );

  try {

    // ---------- UPSTOX V3 AUTHORIZATION ----------

    const response = await scanContext.run(

      'INDEX',

      () => api(

        '/v3/feed/market-data-feed/authorize'

      )

    );

    const wsURL =

      response.data?.authorized_redirect_uri;

    if (

      typeof wsURL !== 'string' ||

      !wsURL.startsWith('wss://')

    ) {

      throw new Error(

        'INVALID MARKET WS URL'

      );
    }

    if (!reconnectAllowed) return;

    // ---------- LOW MEMORY WEBSOCKET ----------

    const socket = new WebSocket(wsURL, {

      handshakeTimeout: 15000,

      maxPayload: 2 * 1024 * 1024,

      perMessageDeflate: false

    });

    marketWS = socket;

    // ---------- CONNECTION SUCCESS ----------

    socket.on('open', () => {

      if (marketWS !== socket) return;

      liveFeedStatus = 'CONNECTED';

      lastSocketActivity = Date.now();

      clearLiveQuoteCache();

      console.log(

        '[MARKET WS CONNECTED]'

      );

      try {

        syncLiveSubscriptions();

      } catch (error) {

        console.error(

          '[SUBSCRIPTION ERROR]',

          error.message

        );

        socket.terminate();
      }
    });

    // ---------- LIVE MARKET MESSAGE ----------

    socket.on('message', buffer => {

      if (marketWS !== socket) return;

      lastSocketActivity = Date.now();

      reconnectDelay =

        LIVE_CONFIG.RECONNECT_MIN;

      processLiveMarketData(buffer);
    });

    // ---------- HEARTBEAT PING ----------

    socket.on('ping', () => {

      if (marketWS !== socket) return;

      lastSocketActivity = Date.now();

    });

    // ---------- HEARTBEAT PONG ----------

    socket.on('pong', () => {

      if (marketWS !== socket) return;

      lastSocketActivity = Date.now();

    });

    // ---------- WEBSOCKET ERROR ----------

    socket.on('error', error => {

      if (marketWS !== socket) return;

      liveFeedStatus = 'ERROR';

      console.error(

        '[MARKET WS ERROR]',

        error.message

      );

      socket.terminate();
    });

    // ---------- CONNECTION CLOSED ----------

    socket.on('close', (code, reason) => {

      if (marketWS !== socket) return;

      marketWS = null;

      liveFeedStatus = 'DISCONNECTED';

      subscribedKeys.clear();

      console.log(

        '[MARKET WS DISCONNECTED]',

        'CODE:', code,

        'REASON:',

        reason.toString() || 'NO REASON'

      );

      scheduleMarketReconnect();
    });

  } catch (error) {

    liveFeedStatus = 'ERROR';

    console.error(

      '[MARKET WS CONNECT ERROR]',

      error.message

    );

    // ---------- TOKEN ERROR PROTECTION ----------

    if (

      /AUTH ERROR (401|403)/.test(

        error.message

      )

    ) {

      reconnectAllowed = false;

      liveFeedStatus = 'AUTH_ERROR';

      console.log(

        '[UPDATE UPSTOX ACCESS TOKEN]'

      );

    } else {

      scheduleMarketReconnect();
    }

  } finally {

    marketConnecting = false;
  }
}

// ---------- LIVE MARKET ENGINE ----------

function startLiveMarketEngine() {

  if (liveTimer) return;

  if (!state.ready) return;

  if (!TOKEN) {

    liveFeedStatus = 'AUTH_ERROR';

    console.error(

      '[UPSTOX ACCESS TOKEN MISSING]'

    );

    return;
  }

  reconnectAllowed = true;

  console.log(

    '[LIVE MARKET ENGINE STARTED]'

  );

  connectMarketWebSocket();

  let lastPingTime = 0;

  liveTimer = setInterval(() => {

    try {

      if (

        marketWS &&

        marketWS.readyState === WebSocket.OPEN

      ) {

        const now = Date.now();

        // ---------- HEARTBEAT TIMEOUT ----------

        if (

          now - lastSocketActivity >

          LIVE_CONFIG.HEARTBEAT_TIMEOUT

        ) {

          console.log(

            '[MARKET WS HEARTBEAT TIMEOUT]'

          );

          marketWS.terminate();

          return;
        }

        // ---------- PING EVERY 30 SECONDS ----------

        if (now - lastPingTime >= 30000) {

          marketWS.ping();

          lastPingTime = now;
        }

        // ---------- LIVE SUBSCRIPTION UPDATE ----------

        syncLiveSubscriptions();

      } else if (

        !reconnectTimer &&

        !marketConnecting &&

        reconnectAllowed

      ) {

        connectMarketWebSocket();
      }

    } catch (error) {

      console.error(

        '[LIVE ENGINE ERROR]',

        error.message

      );
    }

  }, CONFIG.LIVE_REFRESH_MS);

  liveTimer.unref();
}

// ---------- SAFE SHUTDOWN ----------

function stopLiveMarketEngine() {

  reconnectAllowed = false;

  clearInterval(liveTimer);

  clearTimeout(reconnectTimer);

  liveTimer = null;

  reconnectTimer = null;

  if (marketWS) {

    const socket = marketWS;

    marketWS = null;

    socket.terminate();
  }

  clearLiveQuoteCache();

  liveFeedStatus = 'STOPPED';

  console.log(

    '[LIVE MARKET ENGINE STOPPED]'

  );
}

// ---------- STARTUP LOGS ----------

console.log(

  '[WEBSOCKET RECONNECT ENABLED]'

);

console.log(

  '[HEARTBEAT PROTECTION ENABLED]'

);

console.log(

  '[DUPLICATE CONNECTION PROTECTION ENABLED]'

);

console.log(

  '[TOKEN ERROR PROTECTION ENABLED]'

);

console.log(

  '[LOW RAM LIVE ENGINE READY]'

);

// ========== PART 6D START ==========

// ---------- OPTION TRACKING CACHE ----------

const optionTracking = new Map();

const MAX_TRACKING_RECORDS = 200;

// ---------- OPTION TRACKING KEY ----------

function getOptionTrackingKey(alert) {

  return [

    alert.symbol,

    alert.optionInstrumentKey,

    alert.action,

    alert.alertTime

  ].join('|');
}

// ---------- LIVE OPTION TRACKING ----------

function updateOptionTracking(alert) {

  const key = getOptionTrackingKey(alert);

  let tracking = optionTracking.get(key);

  if (!tracking) {

    tracking = {

      status: 'WAITING_FOR_LTP',

      target1Hit: false,

      target2Hit: false,

      stopLossHit: false,

      target1Time: null,

      target2Time: null,

      stopLossTime: null,

      highestProfit: null,

      highestLoss: null,

      exitPrice: null,

      exitTime: null,

      exitPnL: null,

      closed: false

    };

    optionTracking.set(key, tracking);

    trimMap(

      optionTracking,

      MAX_TRACKING_RECORDS

    );
  }

  // ---------- HISTORY PROTECTION ----------

  const today = istDate();

  if (

    !alert.alertTime ||

    istDate(new Date(alert.alertTime))

      !== today

  ) {

    return {

      ...tracking,

      status: 'HISTORY'

    };
  }

  // ---------- CLOSED SIGNAL PROTECTION ----------

  if (tracking.closed) {

    return tracking;
  }

  // ---------- LIVE OPTION QUOTE ----------

  const quote = state.optionPrices.get(

    alert.optionInstrumentKey

  );

  if (!isLiveQuoteFresh(quote)) {

    tracking.status = 'WAITING_FOR_LTP';

    return tracking;
  }

  const ltp = Number(quote.ltp);

  const entry = Number(alert.entry);

  const lotSize = Number(alert.lotSize);

  const stopLoss = Number(alert.stopLoss);

  const target1 = Number(alert.target1);

  const target2 = Number(alert.target2);

  // ---------- DATA VALIDATION ----------

  if (

    ![
      ltp,
      entry,
      lotSize,
      stopLoss,
      target1,
      target2
    ].every(Number.isFinite) ||

    ltp <= 0 ||

    entry <= 0 ||

    lotSize <= 0 ||

    stopLoss <= 0 ||

    target1 <= 0 ||

    target2 <= 0 ||

    ![
      'SELL CE',
      'SELL PE',
      'BUY CE',
      'BUY PE'
    ].includes(alert.action)

  ) {

    tracking.status = 'INVALID_DATA';

    return tracking;
  }

  // ---------- BUY / SELL DIRECTION ----------

  const isSell =

    alert.action.startsWith('SELL');

  const validLevels = isSell

    ? (

        stopLoss > entry &&

        target1 < entry &&

        target2 < target1

      )

    : (

        stopLoss < entry &&

        target1 > entry &&

        target2 > target1

      );

  if (!validLevels) {

    tracking.status = 'INVALID_LEVELS';

    return tracking;
  }

  // ---------- LIVE PROFIT LOSS ----------

  const pnl = calculateLivePnL(

    entry,

    ltp,

    lotSize,

    alert.action

  );

  if (!pnl) return tracking;

  tracking.highestProfit = Math.max(

    tracking.highestProfit ?? 0,

    pnl.pnlPerLot

  );

  tracking.highestLoss = Math.min(

    tracking.highestLoss ?? 0,

    pnl.pnlPerLot

  );

  tracking.status = tracking.target1Hit

    ? 'TARGET1_HIT'

    : 'TRACKING';

  // ---------- STOP LOSS CHECK ----------

  const slHit = isSell

    ? ltp >= stopLoss

    : ltp <= stopLoss;

  // ---------- TARGET CHECK ----------

  const t1Hit = isSell

    ? ltp <= target1

    : ltp >= target1;

  const t2Hit = isSell

    ? ltp <= target2

    : ltp >= target2;

  const now = new Date().toISOString();

  // ---------- STOP LOSS HIT ----------

  if (slHit) {

    tracking.stopLossHit = true;

    tracking.stopLossTime = now;

    tracking.status = 'STOP_LOSS_HIT';

    tracking.closed = true;

    tracking.exitPrice = ltp;

    tracking.exitTime = now;

    tracking.exitPnL = pnl.pnlPerLot;

    console.log(

      '[STOP LOSS HIT]',

      alert.symbol,

      alert.strike,

      alert.action,

      'LTP:', ltp,

      'EST PNL:', pnl.pnlPerLot

    );

    return tracking;
  }

  // ---------- TARGET 1 HIT ----------

  if (t1Hit && !tracking.target1Hit) {

    tracking.target1Hit = true;

    tracking.target1Time = now;

    tracking.status = 'TARGET1_HIT';

    console.log(

      '[TARGET 1 HIT]',

      alert.symbol,

      alert.strike,

      'LTP:', ltp,

      'EST PNL:', pnl.pnlPerLot

    );
  }

  // ---------- TARGET 2 HIT ----------

  if (t2Hit) {

    tracking.target2Hit = true;

    tracking.target2Time = now;

    tracking.status = 'TARGET2_HIT';

    tracking.closed = true;

    tracking.exitPrice = ltp;

    tracking.exitTime = now;

    tracking.exitPnL = pnl.pnlPerLot;

    console.log(

      '[TARGET 2 HIT]',

      alert.symbol,

      alert.strike,

      'LTP:', ltp,

      'EST PNL:', pnl.pnlPerLot

    );
  }

  return tracking;
}

// ---------- LIVE ALERT DASHBOARD ----------

function getLiveAlerts() {

  const today = istDate();

  return state.signals.map(result => {

    const alert = result.alert || result;

    const quote = state.optionPrices.get(

      alert.optionInstrumentKey

    );

    const sameDay = Boolean(

      alert.alertTime &&

      istDate(new Date(alert.alertTime))

        === today

    );

    const fresh =

      sameDay &&

      isLiveQuoteFresh(quote);

    const ltp = fresh

      ? quote.ltp

      : null;

    const trackingKey =

      getOptionTrackingKey(alert);

    const tracking =

      optionTracking.get(trackingKey) || {

        status: 'WAITING_FOR_LTP',

        closed: false

      };

    const pnl = fresh

      ? calculateLivePnL(

          Number(alert.entry),

          ltp,

          Number(alert.lotSize),

          alert.action

        )

      : null;

    return {

      ...alert,

      optionLTP: ltp,

      latestPrice: ltp,

      pnlPoints:

        tracking.closed

          ? round2(

              tracking.exitPnL /

              Number(alert.lotSize)

            )

          : pnl?.pnlPoints ?? null,

      pnlPerLot:

        tracking.closed

          ? tracking.exitPnL

          : pnl?.pnlPerLot ?? null,

      pnlPercent:

        tracking.closed

          ? round2(

              tracking.exitPnL /

              (

                Number(alert.entry) *

                Number(alert.lotSize)

              ) * 100

            )

          : pnl?.pnlPercent ?? null,

      highestProfit:

        tracking.highestProfit ?? null,

      highestLoss:

        tracking.highestLoss ?? null,

      target1Hit:

        tracking.target1Hit || false,

      target2Hit:

        tracking.target2Hit || false,

      stopLossHit:

        tracking.stopLossHit || false,

      target1Time:

        tracking.target1Time ?? null,

      target2Time:

        tracking.target2Time ?? null,

      stopLossTime:

        tracking.stopLossTime ?? null,

      exitPrice:

        tracking.exitPrice ?? null,

      exitTime:

        tracking.exitTime ?? null,

      tradeStatus: sameDay

        ? tracking.status

        : 'HISTORY',

      trackingClosed:

        tracking.closed,

      pnlEstimated: true,

      live: fresh,

      stale: !fresh,

      priceUpdatedAt:

        quote?.updatedAt ?? null,

      manualTradeOnly: true,

      autoOrder: false

    };
  });
}

// ---------- AUTOMATIC OPTION MONITOR ----------

let optionMonitorTimer = null;

function startOptionMonitor() {

  if (optionMonitorTimer) return;

  console.log(

    '[LIVE OPTION MONITOR STARTED]'

  );

  optionMonitorTimer = setInterval(() => {

    try {

      const activeKeys = new Set(

        getTrackedOptionKeys()

      );

      for (const result of state.signals) {

        const alert = result.alert || result;

        if (

          !activeKeys.has(

            alert.optionInstrumentKey

          )

        ) continue;

        updateOptionTracking(alert);
      }

      trimMap(

        optionTracking,

        MAX_TRACKING_RECORDS

      );

      trimMap(

        state.optionPrices,

        LIVE_CONFIG.MAX_OPTION_TRACKING

      );

    } catch (error) {

      console.error(

        '[OPTION MONITOR ERROR]',

        error.message

      );
    }

  }, CONFIG.LIVE_REFRESH_MS);

  optionMonitorTimer.unref();
}

// ---------- SAFE MONITOR SHUTDOWN ----------

function stopOptionMonitor() {

  clearInterval(optionMonitorTimer);

  optionMonitorTimer = null;

  console.log(

    '[OPTION MONITOR STOPPED]'

  );
}

// ---------- STARTUP LOGS ----------

console.log('[LIVE OPTION LTP ENABLED]');

console.log('[LIVE PROFIT LOSS ENABLED]');

console.log('[TARGET 1 TRACKING ENABLED]');

console.log('[TARGET 2 TRACKING ENABLED]');

console.log('[STOP LOSS TRACKING ENABLED]');

console.log('[DUPLICATE EXIT PROTECTION]');

console.log('[MANUAL TRADE ONLY]');

// ========== PART 6E START ==========

// ---------- DASHBOARD SIGNAL HISTORY ----------

function getSignalHistory() {

  return getLiveAlerts()

    .sort((a, b) =>

      new Date(b.alertTime).getTime() -

      new Date(a.alertTime).getTime()

    )

    .slice(0, CONFIG.MAX_SIGNALS);
}

// ---------- TODAY SIGNALS ----------

function getTodaySignals() {

  const today = istDate();

  return getSignalHistory().filter(x =>

    x.alertTime &&

    istDate(new Date(x.alertTime))

      === today

  );
}

// ---------- BULLISH SIGNALS ----------

function getBullishSignals() {

  return getTodaySignals().filter(x =>

    x.signal === 'VERY_STRONG_BUY'

  );
}

// ---------- BEARISH SIGNALS ----------

function getBearishSignals() {

  return getTodaySignals().filter(x =>

    x.signal === 'VERY_STRONG_SELL'

  );
}

// ---------- INDEX SIGNALS ----------

function getIndexSignals() {

  return getTodaySignals().filter(x =>

    x.marketType === 'INDEX'

  );
}

// ---------- STOCK SIGNALS ----------

function getStockSignals() {

  return getTodaySignals().filter(x =>

    x.marketType === 'STOCK'

  );
}

// ---------- RAM STATUS ----------

function getRAMStatus() {

  const memory = process.memoryUsage();

  const rss = Math.round(

    memory.rss / 1048576

  );

  const heap = Math.round(

    memory.heapUsed / 1048576

  );

  return {

    ramMB: rss,

    heapMB: heap,

    targetMB: CONFIG.RAM_TARGET_MB,

    warningMB: CONFIG.RAM_WARNING_MB,

    status:

      rss <= CONFIG.RAM_TARGET_MB

        ? 'NORMAL'

        : rss <= CONFIG.RAM_WARNING_MB

          ? 'WARNING'

          : 'HIGH_MEMORY',

    historicalCache:

      state.historicalCache.size,

    dailyCache:

      state.dailyCache.size,

    liveIndexCache:

      state.livePrices.size,

    optionPriceCache:

      state.optionPrices.size,

    trackingRecords:

      optionTracking.size,

    signals:

      state.signals.length,

    errors:

      state.errors.length

  };
}

// ---------- DASHBOARD CACHE ----------

let dashboardCache = null;

let dashboardCacheTime = 0;

// ---------- FULL LIVE DASHBOARD ----------

function getLiveDashboard() {

  const now = Date.now();

  if (

    dashboardCache &&

    now - dashboardCacheTime <

      CONFIG.LIVE_REFRESH_MS

  ) {

    return dashboardCache;
  }

  const today = istDate();

  const history = getSignalHistory();

  const alerts = history.filter(x =>

    x.alertTime &&

    istDate(new Date(x.alertTime))

      === today

  );

  const bullish = alerts.filter(x =>

    x.signal === 'VERY_STRONG_BUY'

  );

  const bearish = alerts.filter(x =>

    x.signal === 'VERY_STRONG_SELL'

  );

  const indexSignals = alerts.filter(x =>

    x.marketType === 'INDEX'

  );

  const stockSignals = alerts.filter(x =>

    x.marketType === 'STOCK'

  );

  // ---------- TARGET / SL SUMMARY ----------

  const target1Hits = alerts.filter(x =>

    x.target1Hit

  ).length;

  const target2Hits = alerts.filter(x =>

    x.target2Hit

  ).length;

  const stopLossHits = alerts.filter(x =>

    x.stopLossHit

  ).length;

  const activeSignals = alerts.filter(x =>

    !x.trackingClosed

  ).length;

  // ---------- ESTIMATED PNL ----------

  const trackedAlerts = alerts.filter(x =>

    Number.isFinite(x.pnlPerLot)

  );

  const totalPnL = trackedAlerts.length

    ? trackedAlerts.reduce(

        (sum, x) =>

          sum + x.pnlPerLot,

        0

      )

    : null;

  // ---------- DASHBOARD RESPONSE ----------

  dashboardCache = {

    status: 'OK',

    version: CONFIG.VERSION,

    ready: state.ready,

    marketOpen: isMarketOpen(),

    websocket: liveFeedStatus,

    liveRefreshMs: CONFIG.LIVE_REFRESH_MS,

    dataSource: 'UPSTOX',

    // ---------- LIVE INDEX PRICES ----------

    indexes: getLiveIndexPrices(),

    // ---------- CONFIRMATIONS ----------

    confirmations:

      getDashboardConfirmations(),

    // ---------- SIGNALS ----------

    bullish,

    bearish,

    indexSignals,

    stockSignals,

    alerts,

    history,

    // ---------- SIGNAL COUNTS ----------

    totalSignals: alerts.length,

    bullishCount: bullish.length,

    bearishCount: bearish.length,

    indexSignalCount:

      indexSignals.length,

    stockSignalCount:

      stockSignals.length,

    activeSignals,

    target1Hits,

    target2Hits,

    stopLossHits,

    // ---------- PROFIT LOSS ----------

    estimatedTotalPnL:

      totalPnL === null

        ? null

        : round2(totalPnL),

    pnlEstimated: true,

    pnlQuantityMode: 'ONE_LOT_PER_SIGNAL',

    pnlTrackedSignals:

      trackedAlerts.length,

    // ---------- SCANNER STATUS ----------

    lastScan: state.lastScan,

    scanning: Boolean(

      state.scanLocks.INDEX ||

      state.scanLocks.STOCK ||

      state.scanLocks.ALL

    ),

    stockCount:

      state.stocks.length,

    indexCount:

      state.indexes.length,

    optionCount:

      state.options.length,

    // ---------- WEBSOCKET STATUS ----------

    subscribedCount:

      subscribedKeys.size,

    liveIndexCount:

      state.livePrices.size,

    trackedOptions:

      state.optionPrices.size,

    // ---------- MEMORY ----------

    memory: getRAMStatus(),

    ramMB: Math.round(

      process.memoryUsage().rss / 1048576

    ),

    // ---------- SECURITY ----------

    autoOrder: false,

    manualTradeOnly: true,

    updatedAt:

      new Date().toISOString()

  };

  dashboardCacheTime = now;

  return dashboardCache;
}

// ---------- DASHBOARD API ROUTER ----------

function handleLiveDashboardAPI(

  path,

  send

) {

  // ---------- FULL DASHBOARD ----------

  if (path === '/api/dashboard') {

    send(200, getLiveDashboard());

    return true;
  }

  // ---------- LIVE INDEX PRICE ----------

  if (path === '/api/index-prices') {

    send(200, {

      status: 'OK',

      websocket: liveFeedStatus,

      indexes: getLiveIndexPrices(),

      updatedAt:

        new Date().toISOString()

    });

    return true;
  }

  // ---------- BULLISH SIGNALS ----------

  if (path === '/api/bullish') {

    const signals = getBullishSignals();

    send(200, {

      status: 'OK',

      count: signals.length,

      signals

    });

    return true;
  }

  // ---------- BEARISH SIGNALS ----------

  if (path === '/api/bearish') {

    const signals = getBearishSignals();

    send(200, {

      status: 'OK',

      count: signals.length,

      signals

    });

    return true;
  }

  // ---------- INDEX SIGNALS ----------

  if (path === '/api/index-signals') {

    const signals = getIndexSignals();

    send(200, {

      status: 'OK',

      count: signals.length,

      signals

    });

    return true;
  }

  // ---------- STOCK SIGNALS ----------

  if (path === '/api/stock-signals') {

    const signals = getStockSignals();

    send(200, {

      status: 'OK',

      count: signals.length,

      signals

    });

    return true;
  }

  // ---------- LIVE ALERTS ----------

  if (

    path === '/api/live-alerts' ||

    path === '/api/alerts'

  ) {

    const alerts = getTodaySignals();

    send(200, {

      status: 'OK',

      count: alerts.length,

      alerts

    });

    return true;
  }

  // ---------- SIGNAL HISTORY ----------

  if (

    path === '/api/history' ||

    path === '/api/signals'

  ) {

    const signals = getSignalHistory();

    send(200, {

      status: 'OK',

      count: signals.length,

      signals

    });

    return true;
  }

  // ---------- 5/5 CONFIRMATIONS ----------

  if (path === '/api/confirmations') {

    send(

      200,

      getDashboardConfirmations()

    );

    return true;
  }

  // ---------- LIVE CONNECTION STATUS ----------

  if (path === '/api/live-status') {

    send(200, {

      status: 'OK',

      websocket: liveFeedStatus,

      subscribed:

        subscribedKeys.size,

      trackedOptions:

        state.optionPrices.size,

      liveIndexes:

        state.livePrices.size,

      memory:

        getRAMStatus()

    });

    return true;
  }

  // ---------- RAM STATUS ----------

  if (path === '/api/ram') {

    send(200, getRAMStatus());

    return true;
  }

  return false;
}

// ---------- LOW RAM PROTECTION ----------

let dashboardMemoryTimer = null;

function startDashboardMemoryMonitor() {

  if (dashboardMemoryTimer) return;

  dashboardMemoryTimer = setInterval(() => {

    try {

      const ram = getRAMStatus();

      // ---------- LIMIT SIGNAL HISTORY ----------

      if (

        state.signals.length >

        CONFIG.MAX_SIGNALS

      ) {

        state.signals = state.signals

          .slice(0, CONFIG.MAX_SIGNALS);
      }

      // ---------- LIMIT TRACKING CACHE ----------

      trimMap(

        optionTracking,

        MAX_TRACKING_RECORDS

      );

      trimMap(

        state.livePrices,

        4

      );

      trimMap(

        state.optionPrices,

        LIVE_CONFIG.MAX_OPTION_TRACKING

      );

      // ---------- RAM CLEANUP ----------

      if (

        ram.ramMB >

        CONFIG.RAM_TARGET_MB

      ) {

        dashboardCache = null;

        dashboardCacheTime = 0;

        trimMap(

          state.historicalCache,

          100

        );

        trimMap(

          state.dailyCache,

          100

        );

        console.log(

          '[DASHBOARD MEMORY CLEANUP]',

          ram.ramMB,

          'MB'

        );
      }

      if (

        ram.ramMB >

        CONFIG.RAM_WARNING_MB

      ) {

        console.warn(

          '[HIGH RAM WARNING]',

          ram.ramMB,

          'MB'

        );
      }

    } catch (error) {

      console.error(

        '[DASHBOARD RAM ERROR]',

        error.message

      );
    }

  }, 60000);

  dashboardMemoryTimer.unref();

  console.log(

    '[DASHBOARD RAM MONITOR STARTED]'

  );
}

// ---------- SAFE SHUTDOWN ----------

function stopDashboardMemoryMonitor() {

  clearInterval(dashboardMemoryTimer);

  dashboardMemoryTimer = null;

  dashboardCache = null;

  dashboardCacheTime = 0;

}

// ---------- STARTUP LOGS ----------

console.log('[LIVE DASHBOARD API READY]');

console.log('[BULLISH SIGNAL API READY]');

console.log('[BEARISH SIGNAL API READY]');

console.log('[INDEX PRICE API READY]');

console.log('[SIGNAL HISTORY API READY]');

console.log('[LIVE PROFIT LOSS API READY]');

console.log('[LOW RAM DASHBOARD READY]');

console.log('[PART 6 COMPLETED]');

// ========== PART 7A START ==========

// ---------- IST MARKET TIME ----------

const marketTimeFormatter =
  new Intl.DateTimeFormat('en-GB', {

    timeZone: 'Asia/Kolkata',

    weekday: 'short',

    hour: '2-digit',

    minute: '2-digit',

    second: '2-digit',

    hourCycle: 'h23'

  });

function getISTMarketTime() {

  const parts = Object.fromEntries(

    marketTimeFormatter

      .formatToParts(new Date())

      .map(x => [x.type, x.value])

  );

  return {

    day: parts.weekday,

    hour: Number(parts.hour),

    minute: Number(parts.minute),

    second: Number(parts.second)

  };
}

// ---------- MARKET SESSION ----------

function isMarketOpen() {

  const t = getISTMarketTime();

  if (

    t.day === 'Sat' ||

    t.day === 'Sun'

  ) return false;

  const minutes =

    t.hour * 60 + t.minute;

  return (

    minutes >= 555 &&

    minutes < 930

  );
}

// ---------- SCAN TIME ----------

function isScanTime() {

  if (!isMarketOpen()) return false;

  const t = getISTMarketTime();

  const minutes =

    t.hour * 60 + t.minute;

  return (

    minutes >= 560 &&

    minutes < 930

  );
}

// ---------- INDEX FIELD INTEGRATION ----------

function getIndexScanItems() {

  return state.indexes.map(x => ({

    symbol:

      INDEX_KEYS.get(x.instrument_key),

    marketType: 'INDEX',

    instrumentKey: x.instrument_key,

    underlyingKey: x.instrument_key,

    instrument_key: x.instrument_key

  })).filter(x => x.symbol);
}

// ---------- STOCK FIELD INTEGRATION ----------

function getStockScanItems() {

  return state.stocks.map(x => ({

    symbol:

      x.underlying_symbol ||

      x.trading_symbol,

    marketType: 'STOCK',

    instrumentKey: x.instrument_key,

    underlyingKey: x.underlying_key,

    futureKey: x.instrument_key,

    lotSize: x.lot_size

  })).filter(x =>

    x.symbol &&

    x.instrumentKey &&

    x.underlyingKey

  );
}

// ---------- SCANNER ERROR HANDLING ----------

function saveScannerError(item, error) {

  const record = {

    symbol: item?.symbol || 'SYSTEM',

    message:

      String(error.message || error)

        .slice(0, 500),

    time: new Date().toISOString()

  };

  state.errors.unshift(record);

  state.errors = state.errors.slice(

    0,

    CONFIG.MAX_ERRORS

  );

  console.error(

    '[SCAN ERROR]',

    JSON.stringify(record)

  );
}

// ---------- PROCESS CONFIRMED SIGNAL ----------

async function processConfirmedSignal(result) {

  if (!result) return null;

  if (!isScanTime()) return null;

  if (

    !isFreshCandle({

      time: result.candleTime

    })

  ) {

    console.log(

      '[SIGNAL REJECT STALE]',

      result.symbol

    );

    return null;
  }

  const signalKey = getSignalKey(result);

  if (state.lastAlerts.has(signalKey)) {

    return null;
  }

  // ---------- AUTOMATIC STRIKE ----------

  const option = await selectStrike(result);

  if (!option) return null;

  // ---------- FRESHNESS AFTER API ----------

  if (

    !isScanTime() ||

    !isFreshCandle({

      time: result.candleTime

    })

  ) {

    console.log(

      '[OPTION SIGNAL EXPIRED]',

      result.symbol

    );

    return null;
  }

  // ---------- ENTRY SL TARGET ----------

  const optionRisk = calculateOptionRisk(

    option,

    result.marketType

  );

  if (!optionRisk) return null;

  const completeResult = {

    ...result,

    option,

    optionRisk

  };

  const alert = createLiveAlert(

    completeResult

  );

  // ---------- DUPLICATE PROTECTION ----------

  if (!isNewSignal(result)) {

    return null;
  }

  // ---------- SAVE SIGNAL ----------

  state.signals.unshift(alert);

  state.signals = state.signals.slice(

    0,

    CONFIG.MAX_SIGNALS

  );

  // ---------- REFRESH DASHBOARD ----------

  dashboardCache = null;

  dashboardCacheTime = 0;

  // ---------- LIVE OPTION SUBSCRIPTION ----------

  try {

    syncLiveSubscriptions();

  } catch (error) {

    console.error(

      '[LIVE SUBSCRIPTION UPDATE ERROR]',

      error.message

    );
  }

  console.log(

    '[LIVE SIGNAL]',

    JSON.stringify(alert)

  );

  return alert;
}

// ---------- SINGLE INDEX SCAN ----------

async function scanSingleIndex(item) {

  try {

    const candles = await getIndexCandles(

      item

    );

    const result = analyseInstrument(

      item,

      candles

    );

    return await processConfirmedSignal(

      result

    );

  } catch (error) {

    saveScannerError(item, error);

    return null;
  }
}

// ---------- SINGLE STOCK SCAN ----------

async function scanSingleStock(item) {

  try {

    // ---------- DAILY EMA + FUTURES OI ----------

    const [

      futuresCandles,

      dailyCandles,

      spotCandles

    ] = await Promise.all([

      getCandles(item.futureKey),

      getDailyCandles(item.underlyingKey),

      getIntradayWithRetry(item.underlyingKey)

    ]);

    const result = analyseInstrument(

      item,

      futuresCandles,

      dailyCandles,

      spotCandles

    );

    return await processConfirmedSignal(

      result

    );

  } catch (error) {

    saveScannerError(item, error);

    return null;
  }
}

// ---------- INDEX AUTO SCANNER ----------

async function scanIndexes() {

  if (

    masterRefresh ||

    masterDate !== istDate()

  ) return;

  if (

    !state.ready ||

    state.scanLocks.INDEX ||

    !isScanTime()

  ) return;

  state.scanLocks.INDEX = true;

  let scanned = 0;

  let bullish = 0;

  let bearish = 0;

  console.log('[INDEX AUTO SCAN START]');

  try {

    await scanContext.run(

      'INDEX',

      async () => {

        const items = getIndexScanItems();

        for (const item of items) {

          if (!isScanTime()) break;

          const signal =

            await scanSingleIndex(item);

          scanned++;

          if (

            signal?.signal ===

            'VERY_STRONG_BUY'

          ) bullish++;

          if (

            signal?.signal ===

            'VERY_STRONG_SELL'

          ) bearish++;
        }
      }

    );

  } finally {

    state.scanLocks.INDEX = false;

    state.lastScan =

      new Date().toISOString();

    dashboardCache = null;

    console.log(

      '[INDEX SCAN COMPLETE]',

      'SCANNED:', scanned,

      'BULLISH:', bullish,

      'BEARISH:', bearish

    );
  }
}

// ---------- NSE F&O STOCK SCANNER ----------

async function scanStocks() {

  if (

    masterRefresh ||

    masterDate !== istDate()

  ) return;

  if (

    !state.ready ||

    state.scanLocks.STOCK ||

    !isScanTime()

  ) return;

  state.scanLocks.STOCK = true;

  let scanned = 0;

  let bullish = 0;

  let bearish = 0;

  const items = getStockScanItems();

  console.log(

    '[STOCK AUTO SCAN START]',

    items.length

  );

  try {

    await scanContext.run(

      'STOCK',

      async () => {

        let cursor = 0;

        async function worker() {

          while (

            cursor < items.length &&

            isScanTime()

          ) {

            // ---------- INDEX PRIORITY ----------

            while (

              state.scanLocks.INDEX &&

              isScanTime()

            ) {

              await sleep(250);
            }

            if (!isScanTime()) break;

            const item = items[cursor++];

            const signal =

              await scanSingleStock(item);

            scanned++;

            if (

              signal?.signal ===

              'VERY_STRONG_BUY'

            ) bullish++;

            if (

              signal?.signal ===

              'VERY_STRONG_SELL'

            ) bearish++;

            console.log(

              '[SCAN PROGRESS]',

              `${scanned}/${items.length}`,

              item.symbol

            );

            // ---------- LOW RAM CLEANUP ----------

            if (scanned % 20 === 0) {

              cleanupMemory();
            }
          }
        }

        await Promise.all(

          Array.from({

            length: CONFIG.CONCURRENCY

          }, worker)

        );
      }

    );

  } finally {

    state.scanLocks.STOCK = false;

    state.lastScan =

      new Date().toISOString();

    dashboardCache = null;

    console.log(

      '[STOCK SCAN COMPLETE]',

      'SCANNED:', scanned,

      'BULLISH:', bullish,

      'BEARISH:', bearish

    );
  }
}

// ---------- AUTO SCAN SCHEDULER ----------

let autoScannerTimer = null;

let lastIndexScanSlot = '';

let lastStockScanSlot = '';

function startAutoScanner() {

  if (autoScannerTimer) return;

  console.log(

    '[AUTO SCANNER STARTED]'

  );

  console.log(

    '[FIRST SCAN 09:20 AM IST]'

  );

  console.log(

    '[INDEX 5 MINUTE AUTO SCAN]'

  );

  console.log(

    '[STOCK DAILY EMA AUTO SCAN]'

  );

  autoScannerTimer = setInterval(async () => {

    // ---------- DAILY INSTRUMENT REFRESH ----------

    if (

      state.ready &&

      masterDate !== istDate()

    ) {

      await ensureDailyMaster();

      return;
    }

    if (

      !state.ready ||

      !isScanTime()

    ) return;

    const t = getISTMarketTime();

    const minutes =

      t.hour * 60 + t.minute;

    // Allow completed candle API update.

    if (t.second < 15) return;

    const slot =

      istDate() + '_' +

      Math.floor(minutes / 5);

    // ---------- INDEX SCAN ----------

    if (

      slot !== lastIndexScanSlot &&

      !state.scanLocks.INDEX

    ) {

      lastIndexScanSlot = slot;

      scanIndexes().catch(error => {

        saveScannerError(null, error);

      });
    }

    // ---------- STOCK SCAN ----------

    if (

      slot !== lastStockScanSlot &&

      !state.scanLocks.STOCK

    ) {

      lastStockScanSlot = slot;

      scanStocks().catch(error => {

        saveScannerError(null, error);

      });
    }

  }, 5000);

  autoScannerTimer.unref();
}

// ---------- STOP AUTO SCANNER ----------

function stopAutoScanner() {

  clearInterval(autoScannerTimer);

  autoScannerTimer = null;

  console.log(

    '[AUTO SCANNER STOPPED]'

  );
}

// ---------- STARTUP LOGS ----------

console.log('[INDEX PRIORITY ENABLED]');

console.log('[INDEX EMA 9/15 5 MINUTE]');

console.log('[STOCK EMA 9/15 DAILY]');

console.log('[FUTURES OI INCREASE REQUIRED]');

console.log('[POSITIVE OI CHANGE REQUIRED]');

console.log('[VOLUME INCREASE 1.5X]');

console.log('[ALL 5 CONDITIONS REQUIRED]');

console.log('[MARKET UP = PE SELL]');

console.log('[MARKET DOWN = CE SELL]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ========== PART 7B START ==========

const fs = require('fs');
const path = require('path');

// ---------- HTTP SECURITY ----------

function setSecurityHeaders(res) {

  res.setHeader(

    'X-Content-Type-Options',

    'nosniff'

  );

  res.setHeader(

    'X-Frame-Options',

    'DENY'

  );

  res.setHeader(

    'Referrer-Policy',

    'no-referrer'

  );

  res.setHeader(

    'Cache-Control',

    'no-store'

  );
}

// ---------- JSON RESPONSE ----------

function sendJSON(res, status, data) {

  if (res.writableEnded) return;

  setSecurityHeaders(res);

  res.writeHead(status, {

    'Content-Type':

      'application/json; charset=utf-8'

  });

  res.end(JSON.stringify(data));
}

// ---------- API KEY SECURITY ----------

function isAuthorized(req) {

  if (!SERVER_API_KEY) {

    return false;
  }

  const auth = String(

    req.headers.authorization || ''

  );

  const provided = String(

    req.headers['x-api-key'] ||

    auth.replace(/^Bearer\s+/i, '')

  );

  const expectedBuffer = Buffer.from(

    SERVER_API_KEY

  );

  const providedBuffer = Buffer.from(

    provided

  );

  if (

    expectedBuffer.length !==

    providedBuffer.length

  ) return false;

  return crypto.timingSafeEqual(

    expectedBuffer,

    providedBuffer

  );
}

// ---------- HEALTH CHECK ----------

function getHealthStatus() {

  const memory = process.memoryUsage();

  return {

    status: 'OK',

    version: CONFIG.VERSION,

    ready: state.ready,

    uptime: Math.floor(

      process.uptime()

    ),

    ramMB: Math.round(

      memory.rss / 1048576

    ),

    timestamp:

      new Date().toISOString()

  };
}

// ---------- SCANNER STATUS ----------

function getScannerStatus() {

  return {

    status: 'OK',

    version: CONFIG.VERSION,

    ready: state.ready,

    marketOpen: isMarketOpen(),

    websocket: liveFeedStatus,

    stockCount: state.stocks.length,

    indexCount: state.indexes.length,

    optionCount: state.options.length,

    totalSignals: state.signals.length,

    lastScan: state.lastScan,

    scanning: Boolean(

      state.scanLocks.INDEX ||

      state.scanLocks.STOCK ||

      state.scanLocks.ALL

    ),

    indexScanning:

      state.scanLocks.INDEX,

    stockScanning:

      state.scanLocks.STOCK,

    memory: getRAMStatus(),

    emaFast: CONFIG.EMA_FAST,

    emaSlow: CONFIG.EMA_SLOW,

    volumeMultiplier:

      CONFIG.VOLUME_MULTIPLIER,

    minConditions:

      CONFIG.MIN_CONDITIONS,

    rsiEnabled:

      CONFIG.RSI_ENABLED,

    vwapEnabled:

      CONFIG.VWAP_ENABLED,

    riskFilterEnabled:

      CONFIG.RISK_FILTER_ENABLED,

    securityEnabled:

      Boolean(SERVER_API_KEY),

    autoOrder: false,

    manualTradeOnly: true,

    dataSource: 'UPSTOX',

    updatedAt:

      new Date().toISOString()

  };
}

// ---------- STATIC FILE RESPONSE ----------

function sendStaticFile(

  res,

  fileName,

  contentType

) {

  const filePath = path.join(

    __dirname,

    fileName

  );

  fs.stat(filePath, (error, stats) => {

    if (error || !stats.isFile()) {

      return sendJSON(res, 404, {

        status: 'ERROR',

        message: 'FILE NOT FOUND'

      });
    }

    if (res.destroyed) return;

    setSecurityHeaders(res);

    res.writeHead(200, {

      'Content-Type': contentType,

      'Content-Length': stats.size

    });

    const stream = fs.createReadStream(

      filePath

    );

    stream.on('error', () => {

      res.destroy();

    });

    res.on('close', () => {

      stream.destroy();

    });

    stream.pipe(res);
  });
}

// ---------- MANUAL SCAN REQUEST ----------

function handleManualScan(

  res,

  scanType

) {

  if (

    !state.ready ||

    masterRefresh ||

    masterDate !== istDate()

  ) {

    return sendJSON(res, 503, {

      status: 'WAIT',

      message: 'SCANNER INITIALIZING'

    });
  }

  if (!isScanTime()) {

    return sendJSON(res, 400, {

      status: 'WAIT',

      message:

        'MARKET CLOSED OR SCAN TIME NOT STARTED'

    });
  }

  if (

    state.scanLocks.INDEX ||

    state.scanLocks.STOCK ||

    state.scanLocks.ALL

  ) {

    return sendJSON(res, 409, {

      status: 'WAIT',

      message: 'SCAN ALREADY RUNNING'

    });
  }

  if (

    !['INDEX', 'STOCK', 'ALL']

      .includes(scanType)

  ) {

    return sendJSON(res, 400, {

      status: 'ERROR',

      message: 'INVALID SCAN TYPE'

    });
  }

  // ---------- INDEX SCAN ----------

  if (scanType === 'INDEX') {

    scanIndexes().catch(error => {

      saveScannerError(null, error);

    });
  }

  // ---------- STOCK SCAN ----------

  if (scanType === 'STOCK') {

    scanStocks().catch(error => {

      saveScannerError(null, error);

    });
  }

  // ---------- ALL MARKET SCAN ----------

  if (scanType === 'ALL') {

    state.scanLocks.ALL = true;

    (async () => {

      try {

        await scanIndexes();

        await scanStocks();

      } catch (error) {

        saveScannerError(null, error);

      } finally {

        state.scanLocks.ALL = false;

      }

    })();
  }

  return sendJSON(res, 202, {

    status: 'ACCEPTED',

    message: 'SCAN REQUEST ACCEPTED',

    scanType,

    autoOrder: false

  });
}

// ---------- HTTP SERVER ----------

const server = http.createServer(

  async (req, res) => {

    try {

      setSecurityHeaders(res);

      const url = new URL(

        req.url,

        'http://localhost'

      );

      const route = url.pathname;

      const method = req.method;

      // ---------- METHOD PROTECTION ----------

      if (

        !['GET', 'POST'].includes(method)

      ) {

        return sendJSON(res, 405, {

          status: 'ERROR',

          message: 'METHOD NOT ALLOWED'

        });
      }

      // ---------- PUBLIC HEALTH CHECK ----------

      if (

        method === 'GET' &&

        route === '/health'

      ) {

        return sendJSON(res, 200,

          getHealthStatus()

        );
      }

      // ---------- DASHBOARD HTML ----------

      if (

        method === 'GET' &&

        (

          route === '/' ||

          route === '/index.html'

        )

      ) {

        return sendStaticFile(

          res,

          'index.html',

          'text/html; charset=utf-8'

        );
      }

      // ---------- PWA MANIFEST ----------

      if (

        method === 'GET' &&

        route === '/manifest.json'

      ) {

        return sendStaticFile(

          res,

          'manifest.json',

          'application/manifest+json'

        );
      }

      // ---------- SERVICE WORKER ----------

      if (

        method === 'GET' &&

        route === '/sw.js'

      ) {

        return sendStaticFile(

          res,

          'sw.js',

          'application/javascript'

        );
      }

      // ---------- API SECURITY ----------

      if (route.startsWith('/api/')) {

        if (!isAuthorized(req)) {

          return sendJSON(res, 401, {

            status: 'ERROR',

            message: 'UNAUTHORIZED'

          });
        }
      }

      // ---------- SCANNER STATUS ----------

      if (

        method === 'GET' &&

        route === '/api/status'

      ) {

        return sendJSON(

          res,

          200,

          getScannerStatus()

        );
      }

      // ---------- LIVE DASHBOARD ROUTES ----------

      if (method === 'GET') {

        const handled =

          handleLiveDashboardAPI(

            route,

            (status, data) => {

              sendJSON(

                res,

                status,

                data

              );
            }

          );

        if (handled) return;
      }

      // ---------- NSE F&O STOCK LIST ----------

      if (

        method === 'GET' &&

        route === '/api/fno-stocks'

      ) {

        const stocks = getStockScanItems();

        return sendJSON(res, 200, {

          status: 'OK',

          count: stocks.length,

          stocks

        });
      }

      // ---------- INDEX LIST ----------

      if (

        method === 'GET' &&

        route === '/api/indexes'

      ) {

        const indexes = getIndexScanItems();

        return sendJSON(res, 200, {

          status: 'OK',

          count: indexes.length,

          indexes

        });
      }

      // ---------- INSTRUMENT SUMMARY ----------

      if (

        method === 'GET' &&

        route === '/api/market/instruments'

      ) {

        return sendJSON(res, 200, {

          status: 'OK',

          stocks: state.stocks.length,

          indexes: state.indexes.length,

          options: state.options.length

        });
      }

      // ---------- ERROR HISTORY ----------

      if (

        method === 'GET' &&

        route === '/api/errors'

      ) {

        return sendJSON(res, 200, {

          status: 'OK',

          count: state.errors.length,

          errors: state.errors

        });
      }

      // ---------- MANUAL SCAN ----------

      if (

        method === 'POST' &&

        route === '/api/scan'

      ) {

        if (!SERVER_API_KEY) {

          return sendJSON(res, 403, {

            status: 'ERROR',

            message: 'SET SCANNER_API_KEY FIRST'

          });
        }

        const scanType = String(

          url.searchParams.get('type')

          || 'ALL'

        ).toUpperCase();

        return handleManualScan(

          res,

          scanType

        );
      }

      // ---------- INDEX MANUAL SCAN ----------

      if (

        method === 'POST' &&

        route === '/api/index-sell-scan'

      ) {

        if (!SERVER_API_KEY) {

          return sendJSON(res, 403, {

            status: 'ERROR',

            message: 'SET SCANNER_API_KEY FIRST'

          });
        }

        return handleManualScan(

          res,

          'INDEX'

        );
      }

      // ---------- ROUTE NOT FOUND ----------

      return sendJSON(res, 404, {

        status: 'ERROR',

        message: 'ROUTE NOT FOUND'

      });

    } catch (error) {

      console.error(

        '[HTTP SERVER ERROR]',

        error.message

      );

      if (res.headersSent) {

        res.destroy();

        return;
      }

      return sendJSON(res, 500, {

        status: 'ERROR',

        message: 'INTERNAL SERVER ERROR'

      });
    }
  }
);

// ---------- SERVER TIMEOUT PROTECTION ----------

server.keepAliveTimeout = 5000;

server.headersTimeout = 10000;

server.requestTimeout = 30000;

server.maxHeadersCount = 50;

server.maxRequestsPerSocket = 100;

// ---------- SERVER CONNECTION ERROR ----------

server.on('clientError', (error, socket) => {

  if (socket.writable) {

    socket.end(

      'HTTP/1.1 400 Bad Request\r\n' +

      'Connection: close\r\n\r\n'

    );

  } else {

    socket.destroy();
  }
});

// ---------- SERVER ERROR ----------

server.on('error', error => {

  console.error(

    '[SERVER ERROR]',

    error.message

  );

  process.exitCode = 1;

});

// ---------- STARTUP LOGS ----------

console.log('[HTTP SERVER CONFIG READY]');

console.log('[HEALTH CHECK READY]');

console.log('[DASHBOARD ROUTES READY]');

console.log('[API SECURITY READY]');

console.log('[SERVER TIMEOUT PROTECTION]');

console.log('[MANUAL SCAN API READY]');

console.log('[PART ]');
// ========== PART 7C START ==========

// ---------- SERVER STARTUP STATE ----------

let serverStarting = false;

let shuttingDown = false;

let initializationRetryTimer = null;

let initializationAttempts = 0;

// ---------- INITIALIZATION RETRY ----------

function scheduleInitializationRetry() {

  if (

    shuttingDown ||

    initializationRetryTimer ||

    state.ready

  ) return;

  const delay = Math.min(

    30000 * Math.pow(

      2,

      Math.min(initializationAttempts, 3)

    ),

    120000

  );

  console.log(

    '[INITIALIZATION RETRY]',

    delay / 1000,

    'SECONDS'

  );

  initializationRetryTimer = setTimeout(() => {

    initializationRetryTimer = null;

    initializeScanner();

  }, delay);
}

// ---------- INITIALIZE SCANNER ----------

async function initializeScanner() {

  if (

    serverStarting ||

    state.ready ||

    shuttingDown

  ) return;

  serverStarting = true;

  console.log(

    '[SCANNER INITIALIZING]'

  );

  try {

    // ---------- TOKEN VALIDATION ----------

    if (!TOKEN) {

      throw new Error(

        'UPSTOX ACCESS TOKEN MISSING'

      );
    }

    // ---------- CLEAR PARTIAL INSTRUMENT DATA ----------

    state.instruments.length = 0;

    state.stocks.length = 0;

    state.indexes.length = 0;

    state.options.length = 0;

    // ---------- LOW MEMORY INSTRUMENT LOADING ----------

    console.log(

      '[LOW MEMORY INSTRUMENT LOADING]'

    );

    await loadInstruments();

    if (shuttingDown) return;

    // ---------- INSTRUMENT VALIDATION ----------

    const loadedIndexes = new Set(

      getIndexScanItems().map(

        x => x.symbol

      )

    );

    const requiredIndexes = [

      'NIFTY',

      'BANKNIFTY',

      'SENSEX',

      'FINNIFTY'

    ];

    const missingIndexes =

      requiredIndexes.filter(

        x => !loadedIndexes.has(x)

      );

    if (missingIndexes.length) {

      throw new Error(

        'MISSING INDEXES: ' +

        missingIndexes.join(', ')

      );
    }

    if (!getStockScanItems().length) {

      throw new Error(

        'NSE F&O STOCK LOADING FAILED'

      );
    }

    if (!state.options.length) {

      throw new Error(

        'OPTION CONTRACT LOADING FAILED'

      );
    }

    console.log(

      '[INSTRUMENT LOADING SUCCESS]'

    );

    console.log(

      '[NSE F&O STOCKS]',

      state.stocks.length

    );

    console.log(

      '[OPTION CONTRACTS]',

      state.options.length

    );

    console.log(

      '[INDEXES]',

      state.indexes.length

    );

    console.log(

      '[INDEX LIST]',

      [...loadedIndexes].join(', ')

    );

    // ---------- MEMORY CLEANUP ----------

    cleanupMemory();

    // ---------- SCANNER READY ----------

    state.ready = true;

    initializationAttempts = 0;

    // ---------- START LIVE WEBSOCKET ----------

    startLiveMarketEngine();

    // ---------- START OPTION MONITOR ----------

    startOptionMonitor();

    // ---------- START DASHBOARD RAM MONITOR ----------

    startDashboardMemoryMonitor();

    // ---------- START AUTOMATIC SCANNER ----------

    startAutoScanner();

    console.log(

      '[V15 SCANNER READY]'

    );

    if (isScanTime()) {

      console.log(

        '[MARKET OPEN - AUTO SCANNER ACTIVE]'

      );

    } else {

      console.log(

        '[WAITING FOR MARKET SCAN WINDOW]'

      );
    }

    console.log(

      '[RAM USAGE MB]',

      Math.round(

        process.memoryUsage().rss /

        1048576

      )

    );

  } catch (error) {

    state.ready = false;

    initializationAttempts++;

    stopAutoScanner();

    stopOptionMonitor();

    stopLiveMarketEngine();

    stopDashboardMemoryMonitor();

    console.error(

      '[INITIALIZATION ERROR]',

      error.message

    );

    if (

      /TOKEN MISSING|AUTH ERROR (401|403)/i

        .test(error.message)

    ) {

      console.error(

        '[UPDATE UPSTOX ACCESS TOKEN]'

      );

    } else {

      scheduleInitializationRetry();
    }

  } finally {

    serverStarting = false;
  }
}

// ---------- SAFE SHUTDOWN ----------

function safeShutdown(reason, exitCode = 0) {

  if (shuttingDown) return;

  shuttingDown = true;

  state.ready = false;

  console.log(

    '[SAFE SHUTDOWN STARTED]',

    reason

  );

  // ---------- STOP ALL TIMERS ----------

  clearTimeout(

    initializationRetryTimer

  );

  initializationRetryTimer = null;

  clearInterval(memoryTimer);

  stopAutoScanner();

  stopOptionMonitor();

  stopDashboardMemoryMonitor();

  stopLiveMarketEngine();

  // ---------- CLOSE HTTP SERVER ----------

  const forceExitTimer = setTimeout(() => {

    console.error(

      '[FORCE SHUTDOWN]'

    );

    process.exit(exitCode || 1);

  }, 10000);

  forceExitTimer.unref();

  server.close(() => {

    clearTimeout(forceExitTimer);

    state.historicalCache.clear();

    state.dailyCache.clear();

    state.livePrices.clear();

    state.optionPrices.clear();

    state.indexConfirmation.clear();

    state.stockConfirmation.clear();

    optionTracking.clear();

    console.log(

      '[SAFE SHUTDOWN COMPLETE]'

    );

    process.exit(exitCode);
  });

  if (

    typeof server.closeIdleConnections

      === 'function'

  ) {

    server.closeIdleConnections();
  }
}

// ---------- RENDER SHUTDOWN SIGNALS ----------

process.once('SIGTERM', () => {

  safeShutdown('SIGTERM');

});

process.once('SIGINT', () => {

  safeShutdown('SIGINT');

});

// ---------- UNHANDLED ERROR PROTECTION ----------

process.on('unhandledRejection', error => {

  console.error(

    '[UNHANDLED REJECTION]',

    error?.message || String(error)

  );

  safeShutdown('UNHANDLED REJECTION', 1);

});

process.on('uncaughtException', error => {

  console.error(

    '[UNCAUGHT EXCEPTION]',

    error.message

  );

  safeShutdown('UNCAUGHT EXCEPTION', 1);

});

// ---------- START HTTP SERVER ----------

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

    console.log(

      '[PORT]',

      CONFIG.PORT

    );

    console.log(

      '[LIVE UPSTOX DATA ONLY]'

    );

    console.log(

      '[NIFTY BANKNIFTY SENSEX FINNIFTY]'

    );

    console.log(

      '[ALL NSE F&O STOCKS]'

    );

    console.log(

      '[INDEX EMA 9/15 5 MINUTE]'

    );

    console.log(

      '[STOCK EMA 9/15 DAILY]'

    );

    console.log(

      '[ALL 5 CONDITIONS REQUIRED]'

    );

    console.log(

      '[OI INCREASE REQUIRED]'

    );

    console.log(

      '[POSITIVE CHANGE IN OI REQUIRED]'

    );

    console.log(

      '[VOLUME INCREASE 1.5X]'

    );

    console.log(

      '[PRICE INCREASE / DECREASE]'

    );

    console.log(

      '[INDEX DELTA 0.30 - 0.40]'

    );

    console.log(

      '[MAX SPREAD 2 PERCENT]'

    );

    console.log(

      '[LIVE DASHBOARD REFRESH 1 SECOND]'

    );

    console.log(

      '[RAM TARGET 250 MB]'

    );

    console.log(

      '[AUTO SCAN 09:20 AM IST]'

    );

    console.log(

      '[AUTO ORDER DISABLED]'

    );

    console.log(

      '[MANUAL TRADE ONLY]'

    );

    console.log(

      '================================'

    );

    initializeScanner();
  }
);

