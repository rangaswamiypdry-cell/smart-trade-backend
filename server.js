'use strict';

const http = require('http');
const crypto = require('crypto');
const zlib = require('zlib');
const { AsyncLocalStorage } = require('async_hooks');

// ========== V16 PRO CONFIGURATION ==========

const CONFIG = {

  VERSION: 'SMART_TRADE_INDIA_V16_PRO',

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

  AUTO_ORDER: false,
  MANUAL_TRADE_ONLY: true,

  // ---------- V16 ADVANCED PROTECTION ----------

  V16_PROTECTION_ENABLED: false,
  V16_SHADOW_MODE: true,

  EMA_GAP_FILTER_ENABLED: true,
  MIN_EMA_GAP_PERCENT: 0.02,

  OI_STRENGTH_FILTER_ENABLED: true,
  MIN_OI_CHANGE_PERCENT: 0.20,

  ADX_FILTER_ENABLED: true,
  ADX_PERIOD: 14,
  MIN_ADX: 20,

  V16_VWAP_ENABLED: true,

  MIN_ADVANCED_CONDITIONS: 4,

  // ---------- LIVE MONITORING ----------

  CONTINUOUS_MONITORING: true,

  HOLD_STATUS_ENABLED: true,
  WAIT_STATUS_ENABLED: true,

  EARLY_EXIT_ENABLED: true,
  EARLY_EXIT_MAX_CONFIRMATION: 2,

  SL_EXIT_ENABLED: true,
  TARGET_EXIT_ENABLED: true,

  FINAL_PNL_LOCK_ENABLED: true,
  SIGNAL_HISTORY_ENABLED: true,

  EXPIRY_PROTECTION_ENABLED: true,

  EXPIRY_ENTRY_CUTOFF_HOUR: 14,
  EXPIRY_ENTRY_CUTOFF_MINUTE: 30,

  DUPLICATE_SIGNAL_PROTECTION: true,

  RISK_PER_LOT_ENABLED: true,
  REWARD_PER_LOT_ENABLED: true,

  // ---------- AUTOMATIC SCANNER ----------

  AUTO_SCAN_ENABLED: true,

  MORNING_SCAN_HOUR: 9,
  MORNING_SCAN_MINUTE: 20,

  DATA_SOURCE: 'UPSTOX',

  ALL_NSE_FNO_STOCKS: true

};

// ---------- UPSTOX CONFIGURATION ----------

const TOKEN = process.env.UPSTOX_ACCESS_TOKEN;

const BASE = 'https://api.upstox.com';

const MASTER_URL =
  'https://assets.upstox.com/market-quote/instruments/exchange/complete.json.gz';

const SERVER_API_KEY =
  process.env.SCANNER_API_KEY || '';

// ---------- INDEX CONFIGURATION ----------

const INDEX_NAMES = [

  'NIFTY',
  'BANKNIFTY',
  'FINNIFTY',
  'SENSEX'

];

// ---------- SERVER STATE ----------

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

// ---------- MEMORY CLEANUP ----------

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

// ---------- RAM MONITOR ----------

const memoryTimer = setInterval(
  cleanupMemory,
  30000
);

memoryTimer.unref();

// ---------- STARTUP INFORMATION ----------

console.log('================================');

console.log(CONFIG.VERSION);

console.log('[LOW RAM TARGET 250 MB]');

console.log('[EMA 9/15 ENABLED]');

console.log('[INDEX 5 MINUTE EMA]');

console.log('[INDEX RECENT 3 CANDLE CROSS]');

console.log('[OI INCREASE REQUIRED]');

console.log('[POSITIVE OI CHANGE REQUIRED]');

console.log('[VOLUME 1.5X REQUIRED]');

console.log('[PRICE INCREASE / DECREASE]');

console.log('[ALL 5 CONDITIONS REQUIRED]');

console.log('[V16 ADVANCED FILTERS CONFIGURED]');

console.log('[EMA GAP 0.02 PERCENT]');

console.log('[OI STRENGTH 0.20 PERCENT]');

console.log('[ADX 14 MINIMUM 20]');

console.log('[FUTURES VWAP CONFIGURED]');

console.log('[V16 SHADOW MODE ENABLED]');

console.log('[V16 SIGNAL BLOCKING DISABLED]');

console.log('[RISK PER LOT CONFIGURED]');

console.log('[REWARD PER LOT CONFIGURED]');

console.log('[MORNING SCAN 09:20 IST CONFIGURED]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[ALL NSE F&O STOCKS CONFIGURED]');

console.log('[NIFTY BANKNIFTY FINNIFTY SENSEX]');

console.log('[AUTO ORDER DISABLED]');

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

// ---------- INDEX PRIORITY ----------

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

  for (
    let attempt = 0;
    attempt < 4;
    attempt++
  ) {

    await waitForApiSlot();

    let response;

    // ---------- NETWORK PROTECTION ----------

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

      const retryDelay =
        (attempt + 1) * 2000;

      console.log(

        '[API NETWORK RETRY]',

        retryDelay / 1000,

        'SECONDS'

      );

      await sleep(retryDelay);

      continue;

    }

    // ---------- AUTH PROTECTION ----------

    if (

      response.status === 401 ||

      response.status === 403

    ) {

      await response.body?.cancel();

      console.error(

        '[UPSTOX AUTH ERROR]',

        response.status

      );

      throw new Error(

        `UPSTOX AUTH ERROR ${response.status}`

      );

    }

    // ---------- RATE LIMIT PROTECTION ----------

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

    // ---------- SERVER ERROR PROTECTION ----------

    if (response.status >= 500) {

      await response.body?.cancel();

      console.warn(

        '[UPSTOX SERVER ERROR]',

        response.status

      );

      if (attempt === 3) {

        throw new Error(

          `UPSTOX SERVER ERROR ${response.status}`

        );

      }

      await sleep((attempt + 1) * 2000);

      continue;

    }

    // ---------- HTTP ERROR PROTECTION ----------

    if (!response.ok) {

      await response.body?.cancel();

      throw new Error(

        `UPSTOX HTTP ERROR ${response.status}`

      );

    }

    // ---------- JSON VALIDATION ----------

    let result;

    try {

      result = await response.json();

    } catch (error) {

      console.warn(

        '[V16 INVALID JSON RESPONSE]'

      );

      if (attempt === 3) throw error;

      await sleep(2000);

      continue;

    }

    // ---------- V16 RESPONSE VALIDATION ----------

    if (

      !result ||

      typeof result !== 'object' ||

      Array.isArray(result)

    ) {

      console.warn(

        '[V16 INVALID API RESPONSE]'

      );

      if (attempt === 3) {

        throw new Error(

          'UPSTOX INVALID RESPONSE'

        );

      }

      await sleep(2000);

      continue;

    }

    // ---------- UPSTOX ERROR RESPONSE ----------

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

// ---------- API CONFIGURATION LOG ----------

console.log('[UPSTOX API QUEUE CONFIGURED]');

console.log('[INDEX PRIORITY CONFIGURED]');

console.log('[API NETWORK RETRY CONFIGURED]');

console.log('[API TIMEOUT 20 SECONDS]');

console.log('[API RATE LIMIT 429 PROTECTION]');

console.log('[API BACKOFF 30 60 120 SECONDS]');

console.log('[API AUTH 401 403 PROTECTION]');

console.log('[API SERVER ERROR PROTECTION]');

console.log('[V16 API RESPONSE VALIDATION]');

// ========== PART 3A START ==========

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

// ---------- EXPIRY DATE ----------

function expiryOf(value) {

  if (
    typeof value === 'number' ||
    /^\d{13}$/.test(String(value))
  ) {

    const date = new Date(Number(value));

    if (!Number.isFinite(date.getTime())) {
      return '';
    }

    return istDate(date);
  }

  return String(value || '').slice(0, 10);
}

// ---------- FOUR INDEX KEYS ----------

const INDEX_KEYS = new Map([

  ['NSE_INDEX|Nifty 50', 'NIFTY'],

  ['NSE_INDEX|Nifty Bank', 'BANKNIFTY'],

  ['NSE_INDEX|Nifty Fin Service', 'FINNIFTY'],

  ['BSE_INDEX|SENSEX', 'SENSEX']

]);

// ---------- STREAM JSON MASTER ----------

const { Readable } = require('stream');

const { StringDecoder } =
  require('string_decoder');

// ---------- LOW RAM MASTER DOWNLOAD ----------

async function streamInstrumentMaster(onRecord) {

  const response = await fetch(MASTER_URL, {

    signal: AbortSignal.timeout(120000)

  });

  if (!response.ok || !response.body) {

    await response.body?.cancel();

    throw new Error(
      'INSTRUMENT DOWNLOAD FAILED'
    );
  }

  const source =
    Readable.fromWeb(response.body);

  const gunzip = zlib.createGunzip();

  source.on('error', error => {

    gunzip.destroy(error);

  });

  source.pipe(gunzip);

  const decoder =
    new StringDecoder('utf8');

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

          throw new Error(
            'INVALID MASTER END'
          );

        }

        if (!arrayStarted) {

          if (char !== '[') {

            throw new Error(
              'INVALID MASTER JSON'
            );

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

      // ---------- RECORD SIZE PROTECTION ----------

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

// ---------- COMPACT INSTRUMENT ----------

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

// ---------- INSTRUMENT LOADING STATE ----------

let instrumentLoading = null;

let masterDate = '';

let masterRefresh = null;

let nextMasterRetry = 0;

// ========== PART 3B START ==========

// ---------- DAILY INSTRUMENT REFRESH ----------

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

// ---------- MASTER INSTRUMENT ENGINE ----------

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

        name:

          INDEX_KEYS.get(x.instrument_key)

      });

      return;

    }

    // ---------- NSE AND BSE F&O ----------

    if (

      x.segment !== 'NSE_FO' &&

      x.segment !== 'BSE_FO'

    ) return;

    if (

      !x.underlying_key ||

      !x.expiry

    ) return;

    const expiry = expiryOf(x.expiry);

    // ---------- EXPIRY VALIDATION ----------

    if (

      !/^\d{4}-\d{2}-\d{2}$/.test(expiry) ||

      !Number.isFinite(Date.parse(expiry)) ||

      new Date(expiry).toISOString()
        .slice(0, 10) !== expiry ||

      expiry < today

    ) return;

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

    // ---------- CE PE CONTRACTS ----------

    if (

      x.instrument_type !== 'CE' &&

      x.instrument_type !== 'PE'

    ) return;

    const key =

      x.underlying_key + '|' +

      x.instrument_type;

    let group = nearestOptions.get(key);

    // ---------- NEAREST OPTION EXPIRY ----------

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

  // ---------- MASTER VALIDATION ----------

  if (

    indexes.size !== 4 ||

    nearestIndexFutures.size !== 4 ||

    nearestStocks.size === 0

  ) {

    throw new Error(

      'REQUIRED INSTRUMENTS MISSING'

    );

  }

  // ---------- LOW RAM OPTION STORAGE ----------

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

  // ---------- UPDATE SERVER STATE ----------

  state.indexes = [...indexes.values()];

  state.stocks = [...nearestStocks.values()];

  state.instruments = [

    ...nearestIndexFutures.values(),

    ...state.stocks

  ];

  state.options = options;

  masterDate = today;

  nextMasterRetry = 0;

  state.ready = true;

  // ---------- RELEASE TEMPORARY MAPS ----------

  nearestStocks.clear();

  nearestIndexFutures.clear();

  nearestOptions.clear();

  indexes.clear();

  // ---------- MASTER LOADING LOGS ----------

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

  console.log(

    '[MASTER DATE]',

    masterDate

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

// ---------- PART 3B CONFIGURATION LOG ----------

console.log('[ALL NSE F&O STOCKS CONFIGURED]');

console.log('[NIFTY CONFIGURED]');

console.log('[BANKNIFTY CONFIGURED]');

console.log('[FINNIFTY CONFIGURED]');

console.log('[SENSEX CONFIGURED]');

console.log('[NEAREST FUTURES CONFIGURED]');

console.log('[NEAREST OPTION EXPIRY CONFIGURED]');

console.log('[EXPIRED CONTRACT VALIDATION]');

console.log('[DAILY MASTER REFRESH CONFIGURED]');

console.log('[LOW RAM INSTRUMENT ENGINE CONFIGURED]');

// ========== PART 3C-1 START ==========

// ---------- CANDLE SETTINGS ----------

const CANDLE_RETRY_COUNT = 2;

const CANDLE_RETRY_DELAY_MS = 2000;

const CANDLE_MS = 300000;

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

  const marketTime = getCandleMarketTime();

  const minutes =

    marketTime.hour * 60 +

    marketTime.minute;

  // Before 09:20 AM

  if (minutes < 560) return null;

  // After market close

  if (minutes >= 930) {

    return new Date(

      `${istDate()}T15:25:00+05:30`

    ).getTime();

  }

  return (

    Math.floor(now / CANDLE_MS) *

    CANDLE_MS - CANDLE_MS

  );
}

// ---------- COMPLETED CANDLE NORMALIZATION ----------

function normalizeCandles(rows) {

  const now = Date.now();

  const unique = new Map();

  for (const c of rows || []) {

    if (!Array.isArray(c)) continue;

    const time = new Date(c[0]).getTime();

    if (!Number.isFinite(time)) continue;

    // Ignore running candle

    if (time + CANDLE_MS > now) continue;

    if (time % CANDLE_MS !== 0) continue;

    if (c.slice(1, 5).some(x => x == null)) {

      continue;

    }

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

    // ---------- OHLC VALIDATION ----------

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

      candle.low <= 0 ||

      candle.high < candle.low ||

      candle.high < candle.open ||

      candle.high < candle.close ||

      candle.low > candle.open ||

      candle.low > candle.close

    ) continue;

    // ---------- VOLUME VALIDATION ----------

    if (

      !Number.isFinite(candle.volume) ||

      candle.volume < 0

    ) {

      candle.volume = null;

    }

    // ---------- OI VALIDATION ----------

    if (

      !Number.isFinite(candle.oi) ||

      candle.oi < 0

    ) {

      candle.oi = null;

    }

    unique.set(time, candle);

  }

  return [...unique.values()]

    .sort((a, b) =>

      new Date(a.time) -

      new Date(b.time)

    )

    .slice(-CONFIG.MAX_CANDLES);

}

// ---------- LIVE INTRADAY RETRY ----------

async function getIntradayWithRetry(

  instrumentKey,

  historical = []

) {

  if (!instrumentKey) {

    throw new Error(

      'INSTRUMENT KEY MISSING'

    );

  }

  const key = encodeURIComponent(

    instrumentKey

  );

  let latestCandles = [];

  for (

    let attempt = 0;

    attempt <= CANDLE_RETRY_COUNT;

    attempt++

  ) {

    const response = await api(

      `/v3/historical-candle/intraday/${key}/minutes/5`

    );

    if (!Array.isArray(response.data?.candles)) {

      throw new Error(

        'INVALID INTRADAY CANDLE DATA'

      );

    }

    latestCandles = normalizeCandles([

      ...historical,

      ...response.data.candles

    ]);

    const expected =

      expectedCompletedCandle();

    const last = latestCandles.at(-1);

    if (expected === null) {

      return latestCandles;

    }

    const lastTime = last

      ? new Date(last.time).getTime()

      : 0;

    if (lastTime === expected) {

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

  // Freshness validation will reject stale signals

  return latestCandles;

}

// ---------- HISTORICAL 5 MIN CANDLES ----------

async function getCandles(instrumentKey) {

  if (!instrumentKey) {

    throw new Error(

      'INSTRUMENT KEY MISSING'

    );

  }

  const today = istDate();

  const key = encodeURIComponent(

    instrumentKey

  );

  let cached =

    state.historicalCache.get(

      instrumentKey

    );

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

    if (!Array.isArray(response.data?.candles)) {

      throw new Error(

        'INVALID HISTORICAL DATA'

      );

    }

    const candles = response.data.candles

      .filter(c =>

        Array.isArray(c) &&

        Number.isFinite(Date.parse(c[0])) &&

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

// ---------- PART 3C-1 LOG ----------

console.log('[HISTORICAL CACHE CONFIGURED]');

console.log('[COMPLETED 5 MIN CANDLE ONLY]');

console.log('[RUNNING CANDLE REJECTION]');

console.log('[DUPLICATE CANDLE REMOVAL]');

console.log('[OHLC VALIDATION]');

console.log('[VOLUME DATA VALIDATION]');

console.log('[OI DATA VALIDATION]');

console.log('[CANDLE DELAY RETRY CONFIGURED]');

console.log('[LIVE UPSTOX DATA ONLY]');

// ========== PART 3C-2 START ==========

// ---------- STOCK DAILY CANDLES ----------

async function getDailyCandles(instrumentKey) {

  if (!instrumentKey) {

    throw new Error('DAILY KEY MISSING');

  }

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

    new Date(Date.now() - 150 * 86400000)

  );

  const yesterday = istDate(

    new Date(Date.now() - 86400000)

  );

  const response = await api(

    `/v3/historical-candle/${key}/days/1/${yesterday}/${from}`

  );

  if (!Array.isArray(response.data?.candles)) {

    throw new Error('INVALID DAILY DATA');

  }

  const unique = new Map();

  for (const c of response.data.candles) {

    if (!Array.isArray(c)) continue;

    if (!Number.isFinite(Date.parse(c[0]))) {

      continue;

    }

    const date = istDate(new Date(c[0]));

    const close = Number(c[4]);

    if (

      date >= today ||

      !Number.isFinite(close) ||

      close <= 0

    ) continue;

    unique.set(date, {

      time: c[0],

      close

    });

  }

  const candles = [...unique.values()]

    .sort((a, b) =>

      new Date(a.time) - new Date(b.time)

    )

    .slice(-CONFIG.MAX_CANDLES);

  if (candles.length >= 30) {

    state.dailyCache.set(

      instrumentKey,

      {

        date: today,

        candles

      }

    );

    trimMap(state.dailyCache, 240);

  }

  return candles;

}

// ---------- INDEX FUTURE KEY ----------

function getIndexFutureKey(item) {

  const key =

    item.underlyingKey ||

    item.underlying_key ||

    item.instrumentKey ||

    item.instrument_key;

  const future = state.instruments.find(x =>

    x.instrument_type === 'FUT' &&

    x.underlying_key === key &&

    x.expiry >= istDate()

  );

  return future?.instrument_key || null;

}

// ---------- INDEX SPOT + FUTURES ----------

async function getIndexCandles(item) {

  const futureKey = getIndexFutureKey(item);

  const spotKey =

    item.instrumentKey ||

    item.instrument_key;

  if (!futureKey || !spotKey) {

    throw new Error(

      'INDEX SPOT OR FUTURE NOT AVAILABLE'

    );

  }

  const [spotCandles, futureCandles] =

    await Promise.all([

      getCandles(spotKey),

      getCandles(futureKey)

    ]);

  // ---------- EXACT TIME MATCHING ----------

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

        ? future.oi : null,

      // V16 FUTURES VWAP DATA

      futureOpen: future?.open ?? null,

      futureHigh: future?.high ?? null,

      futureLow: future?.low ?? null,

      futureClose: future?.close ?? null,

      futureVolume: validVolume

        ? future.volume : null,

      futureMatched: Boolean(future)

    };

  });

  const last = candles.at(-1);

  console.log(

    '[INDEX OI CHECK]',

    {

      symbol:

        item.symbol ||

        item.trading_symbol,

      futureKey,

      candleTime: last?.time,

      matched: last?.futureMatched,

      oi: last?.oi,

      volume: last?.volume,

      oiAvailable:

        Number.isFinite(last?.oi) &&

        last.oi > 0

    }

  );

  return candles;

}

// ---------- CANDLE FRESHNESS ----------

function isFreshCandle(candle) {

  if (!candle?.time) return false;

  const start =

    new Date(candle.time).getTime();

  if (!Number.isFinite(start)) {

    return false;

  }

  const end = start + CANDLE_MS;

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

    age < CANDLE_MS

  );

}

// ---------- CANDLE GAP PROTECTION ----------

function validateCandleSequence(

  candles,

  isIndex = false

) {

  if (

    !Array.isArray(candles) ||

    candles.length < 30

  ) {

    return {

      valid: false,

      reason: 'INSUFFICIENT CANDLES'

    };

  }

  const last = candles.at(-1);

  const prev = candles.at(-2);

  const today = istDate();

  const lastTime = Date.parse(last.time);

  const prevTime = Date.parse(prev.time);

  if (

    !Number.isFinite(lastTime) ||

    !Number.isFinite(prevTime)

  ) {

    return {

      valid: false,

      reason: 'INVALID CANDLE TIME'

    };

  }

  const lastDate = istDate(new Date(lastTime));

  const prevDate = istDate(new Date(prevTime));

  const firstIndexCandle =

    isIndex &&

    lastDate === today &&

    prevDate < today &&

    lastTime === Date.parse(

      `${today}T09:15:00+05:30`

    ) &&

    prevTime === Date.parse(

      `${prevDate}T15:25:00+05:30`

    );

  // ---------- OLD CANDLE REJECTION ----------

  if (

    lastDate !== today ||

    (!firstIndexCandle && prevDate !== today)

  ) {

    return {

      valid: false,

      reason: 'OLD CANDLE'

    };

  }

  // ---------- STALE CANDLE REJECTION ----------

  if (!isFreshCandle(last)) {

    return {

      valid: false,

      reason: 'STALE CANDLE'

    };

  }

  // ---------- MISSING CANDLE REJECTION ----------

  if (

    !firstIndexCandle &&

    lastTime - prevTime !== CANDLE_MS

  ) {

    return {

      valid: false,

      reason: 'CANDLE GAP'

    };

  }

  // ---------- FUTURES DATA VALIDATION ----------

  if (

    isIndex &&

    (

      !last.futureMatched ||

      !prev.futureMatched

    )

  ) {

    return {

      valid: false,

      reason: 'FUTURES CANDLE MISMATCH'

    };

  }

  // ---------- OI DATA VALIDATION ----------

  if (

    !Number.isFinite(last.oi) ||

    !Number.isFinite(prev.oi) ||

    last.oi <= 0 ||

    prev.oi <= 0

  ) {

    return {

      valid: false,

      reason: 'FUTURES OI MISSING'

    };

  }

  // ---------- VOLUME DATA VALIDATION ----------

  if (

    !Number.isFinite(last.volume) ||

    !Number.isFinite(prev.volume) ||

    last.volume < 0 ||

    prev.volume < 0

  ) {

    return {

      valid: false,

      reason: 'FUTURES VOLUME MISSING'

    };

  }

  return {

    valid: true,

    reason: 'CANDLE DATA VALID',

    firstIndexCandle

  };

}

// ---------- PART 3C-2 LOGS ----------

console.log('[STOCK DAILY EMA DATA READY]');

console.log('[INDEX SPOT FUTURES MATCHING READY]');

console.log('[FUTURES OI CONFIRMATION READY]');

console.log('[FUTURES VOLUME CONFIRMATION READY]');

console.log('[V16 FUTURES VWAP DATA READY]');

console.log('[CANDLE FRESHNESS PROTECTION]');

console.log('[OLD CANDLE REJECTION ENABLED]');

console.log('[CANDLE GAP PROTECTION READY]');

console.log('[FUTURES DATA VALIDATION READY]');

console.log('[FIRST INDEX CANDLE SUPPORT]');

// ========== PART 4A START ==========

// ---------- EMA CALCULATION ----------

function EMA(values, period) {

  if (

    !Array.isArray(values) ||

    !Number.isInteger(period) ||

    period <= 0 ||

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

// ---------- ATR CALCULATION ----------

function ATR(

  candles,

  period = CONFIG.ATR_PERIOD

) {

  if (

    !Array.isArray(candles) ||

    !Number.isInteger(period) ||

    period <= 0 ||

    candles.length < period + 1

  ) return null;

  const ranges = [];

  for (

    let i = 1;

    i < candles.length;

    i++

  ) {

    const c = candles[i];

    const p = candles[i - 1];

    if (

      ![

        c.high,

        c.low,

        p.close

      ].every(Number.isFinite)

    ) return null;

    if (c.high < c.low) return null;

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

    !Array.isArray(closes) ||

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

  // ---------- EMA VALIDATION ----------

  if (

    ![

      currentFast,

      currentSlow,

      previousFast,

      previousSlow

    ].every(Number.isFinite)

  ) return 'NONE';

  // ---------- BULLISH CROSS ----------

  if (

    previousFast <= previousSlow &&

    currentFast > currentSlow

  ) {

    return 'UP';

  }

  // ---------- BEARISH CROSS ----------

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

  if (

    !Array.isArray(candles) ||

    candles.length < 30

  ) return 'NONE';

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

    // Same trading session only

    if (

      istDate(new Date(candle.time))

      !== today

    ) break;

    // Missing candle protection

    if (

      new Date(last.time) -

      new Date(candle.time)

      !== offset * CANDLE_MS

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

// ---------- V16 EMA GAP PERCENT ----------

function v16EmaGap(ema9, ema15) {

  if (

    !Number.isFinite(ema9) ||

    !Number.isFinite(ema15) ||

    ema9 <= 0 ||

    ema15 <= 0

  ) return null;

  return (

    Math.abs(ema9 - ema15) /

    ema15

  ) * 100;

}

// ---------- V16 EMA GAP CONFIRMATION ----------

function checkV16EmaGap(ema9, ema15) {

  const gapPercent =

    v16EmaGap(ema9, ema15);

  const available =

    Number.isFinite(gapPercent);

  const passed =

    available &&

    gapPercent >=

      CONFIG.MIN_EMA_GAP_PERCENT;

  return {

    enabled:

      CONFIG.EMA_GAP_FILTER_ENABLED,

    available,

    gapPercent,

    requiredGap:

      CONFIG.MIN_EMA_GAP_PERCENT,

    passed

  };

}

// ---------- EMA TREND VALIDATION ----------

function getEMATrend(

  ema9,

  ema15,

  price,

  isIndex = false

) {

  if (

    ![

      ema9,

      ema15,

      price

    ].every(Number.isFinite) ||

    price <= 0 ||

    ema9 <= 0 ||

    ema15 <= 0

  ) {

    return {

      bullishTrend: false,

      bearishTrend: false

    };

  }

  const bullishTrend =

    ema9 > ema15 &&

    (

      !isIndex ||

      (

        price > ema9 &&

        price > ema15

      )

    );

  const bearishTrend =

    ema9 < ema15 &&

    (

      !isIndex ||

      (

        price < ema9 &&

        price < ema15

      )

    );

  return {

    bullishTrend,

    bearishTrend

  };

}

// ---------- PART 4A LOGS ----------

console.log('[EMA 9/15 ENGINE READY]');

console.log('[INDEX 5 MINUTE EMA READY]');

console.log('[STOCK DAILY EMA READY]');

console.log('[INDEX RECENT 3 CANDLE CROSS]');

console.log('[STOCK EXACT EMA CROSS]');

console.log('[ATR 14 ENGINE READY]');

console.log('[EMA TREND VALIDATION READY]');

console.log('[V16 EMA GAP FILTER READY]');

console.log('[V16 MIN EMA GAP 0.02%]');

console.log('[V16 SHADOW MODE CONFIGURED]');

// ========== PART 4B START ==========

// ---------- OI VOLUME PRICE CONFIRMATION ----------

function calculateMarketConfirmation(candles) {

  if (

    !Array.isArray(candles) ||

    candles.length < 30

  ) return null;

  const last = candles.at(-1);

  const prev = candles.at(-2);

  // ---------- VOLUME HISTORY ----------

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

    !Number.isFinite(last.open) ||

    last.close <= 0 ||

    prev.close <= 0 ||

    last.open <= 0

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

  // ---------- FUTURES OPEN INTEREST ----------

  const oiChangeValue =

    last.oi - prev.oi;

  const oiChangePct =

    oiChangeValue / prev.oi * 100;

  const oiIncrease =

    last.oi > prev.oi &&

    oiChangeValue > 0 &&

    oiChangePct > 0;

  const positiveOIChange =

    oiChangeValue > 0;

  // ---------- V16 STRONG OI FILTER ----------

  const strongOI =

    oiIncrease &&

    oiChangePct >=

      CONFIG.MIN_OI_CHANGE_PERCENT;

  // ---------- CANDLE DIRECTION ----------

  const bullishCandle =

    last.close > last.open;

  const bearishCandle =

    last.close < last.open;

  // ---------- CANDLE BODY STRENGTH ----------

  const candleRange =

    last.high - last.low;

  const candleBody =

    Math.abs(last.close - last.open);

  const candleBodyPct =

    Number.isFinite(candleRange) &&

    candleRange > 0

      ? candleBody / candleRange * 100

      : null;

  // ---------- FINAL MARKET CONFIRMATION ----------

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

    positiveOIChange,

    strongOI,

    bullishCandle,

    bearishCandle,

    candleBodyPct,

    candleTime: last.time,

    candleClosed: true,

    dataSource: 'UPSTOX'

  };

}

// ---------- V16 OI STRENGTH ----------

function v16OiStrength(candles) {

  if (

    !Array.isArray(candles) ||

    candles.length < 2

  ) return null;

  const last = candles.at(-1);

  const prev = candles.at(-2);

  if (

    !Number.isFinite(last.oi) ||

    !Number.isFinite(prev.oi) ||

    last.oi <= 0 ||

    prev.oi <= 0

  ) return null;

  return (

    (last.oi - prev.oi) /

    prev.oi

  ) * 100;

}

// ---------- V16 OI FILTER CONFIRMATION ----------

function checkV16OiStrength(candles) {

  const oiChangePercent =

    v16OiStrength(candles);

  const available =

    Number.isFinite(oiChangePercent);

  const passed =

    available &&

    oiChangePercent > 0 &&

    oiChangePercent >=

      CONFIG.MIN_OI_CHANGE_PERCENT;

  return {

    enabled:

      CONFIG.OI_STRENGTH_FILTER_ENABLED,

    available,

    oiChangePercent,

    requiredOIChange:

      CONFIG.MIN_OI_CHANGE_PERCENT,

    passed

  };

}

// ---------- PRICE OI BUILDUP ----------

function getMarketBuildup(candles) {

  if (

    !Array.isArray(candles) ||

    candles.length < 2

  ) return 'DATA_UNAVAILABLE';

  const last = candles.at(-1);

  const prev = candles.at(-2);

  const lastPrice =

    last.futureClose ?? last.close;

  const prevPrice =

    prev.futureClose ?? prev.close;

  if (

    ![

      lastPrice,

      prevPrice,

      last.oi,

      prev.oi

    ].every(Number.isFinite) ||

    lastPrice <= 0 ||

    prevPrice <= 0 ||

    last.oi <= 0 ||

    prev.oi <= 0 ||

    last.futureMatched === false ||

    prev.futureMatched === false

  ) return 'DATA_UNAVAILABLE';

  const priceChange =

    lastPrice - prevPrice;

  const oiChange =

    last.oi - prev.oi;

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

// ---------- PART 4B LOGS ----------

console.log('[PRICE CONFIRMATION READY]');

console.log('[VOLUME 1.5X CONFIRMATION READY]');

console.log('[FUTURES OI INCREASE REQUIRED]');

console.log('[POSITIVE OI CHANGE REQUIRED]');

console.log('[V16 OI STRENGTH FILTER READY]');

console.log('[V16 MIN OI CHANGE 0.20%]');

console.log('[CANDLE BODY MONITOR READY]');

console.log('[MARKET BUILDUP MONITOR READY]');

console.log('[LONG BUILDUP DETECTION READY]');

console.log('[SHORT BUILDUP DETECTION READY]');

console.log('[SHORT COVERING DETECTION READY]');

console.log('[LONG UNWINDING DETECTION READY]');

// ========== PART 4C START ==========

// ---------- V16 ADX CALCULATION ----------

function v16ADX(

  candles,

  period = CONFIG.ADX_PERIOD

) {

  if (

    !Array.isArray(candles) ||

    !Number.isInteger(period) ||

    period < 2 ||

    candles.length < period * 2

  ) return null;

  const tr = [];

  const plusDM = [];

  const minusDM = [];

  for (let i = 1; i < candles.length; i++) {

    const c = candles[i];

    const p = candles[i - 1];

    if (

      ![

        c.high,

        c.low,

        p.high,

        p.low,

        p.close

      ].every(Number.isFinite)

    ) return null;

    if (

      c.high < c.low ||

      p.high < p.low

    ) return null;

    const upMove = c.high - p.high;

    const downMove = p.low - c.low;

    tr.push(

      Math.max(

        c.high - c.low,

        Math.abs(c.high - p.close),

        Math.abs(c.low - p.close)

      )

    );

    plusDM.push(

      upMove > downMove && upMove > 0

        ? upMove : 0

    );

    minusDM.push(

      downMove > upMove && downMove > 0

        ? downMove : 0

    );

  }

  let smoothTR = tr

    .slice(0, period)

    .reduce((a, b) => a + b, 0);

  let smoothPlus = plusDM

    .slice(0, period)

    .reduce((a, b) => a + b, 0);

  let smoothMinus = minusDM

    .slice(0, period)

    .reduce((a, b) => a + b, 0);

  const dx = [];

  for (

    let i = period - 1;

    i < tr.length;

    i++

  ) {

    if (i >= period) {

      smoothTR =

        smoothTR -

        smoothTR / period +

        tr[i];

      smoothPlus =

        smoothPlus -

        smoothPlus / period +

        plusDM[i];

      smoothMinus =

        smoothMinus -

        smoothMinus / period +

        minusDM[i];

    }

    if (smoothTR <= 0) {

      dx.push(0);

      continue;

    }

    const plusDI =

      100 * smoothPlus / smoothTR;

    const minusDI =

      100 * smoothMinus / smoothTR;

    const sum = plusDI + minusDI;

    dx.push(

      sum > 0

        ? 100 *

          Math.abs(plusDI - minusDI) /

          sum

        : 0

    );

  }

  if (dx.length < period) return null;

  let adx = average(

    dx.slice(0, period)

  );

  // Wilder ADX smoothing

  for (

    let i = period;

    i < dx.length;

    i++

  ) {

    adx = (

      adx * (period - 1) +

      dx[i]

    ) / period;

  }

  return Number.isFinite(adx)

    ? adx : null;

}

// ---------- ADX CONFIRMATION ----------

function checkV16ADX(candles) {

  const adx = v16ADX(candles);

  const available =

    Number.isFinite(adx);

  return {

    enabled: CONFIG.ADX_FILTER_ENABLED,

    available,

    adx,

    requiredADX: CONFIG.MIN_ADX,

    passed:

      available &&

      adx >= CONFIG.MIN_ADX

  };

}

// ---------- V16 FUTURES SESSION VWAP ----------

function v16VWAP(

  candles,

  isIndex = false

) {

  if (

    !Array.isArray(candles) ||

    !candles.length

  ) return null;

  const today = istDate();

  const sessionStart = Date.parse(

    `${today}T09:15:00+05:30`

  );

  const sessionEnd = Date.parse(

    `${today}T15:30:00+05:30`

  );

  const session = candles.filter(c => {

    const time = Date.parse(c.time);

    return (

      time >= sessionStart &&

      time < sessionEnd

    );

  });

  if (!session.length) return null;

  // Require complete session data

  if (

    Date.parse(session[0].time) !==

    sessionStart

  ) return null;

  let totalPV = 0;

  let totalVolume = 0;

  for (let i = 0; i < session.length; i++) {

    const c = session[i];

    if (

      i > 0 &&

      Date.parse(c.time) -

      Date.parse(session[i - 1].time)

      !== CANDLE_MS

    ) return null;

    if (

      isIndex &&

      !c.futureMatched

    ) return null;

    const high = isIndex

      ? c.futureHigh : c.high;

    const low = isIndex

      ? c.futureLow : c.low;

    const close = isIndex

      ? c.futureClose : c.close;

    const volume = isIndex

      ? c.futureVolume : c.volume;

    if (

      ![

        high,

        low,

        close,

        volume

      ].every(Number.isFinite) ||

      high < low ||

      low <= 0 ||

      close <= 0 ||

      volume < 0

    ) return null;

    const typicalPrice =

      (high + low + close) / 3;

    totalPV += typicalPrice * volume;

    totalVolume += volume;

  }

  if (totalVolume <= 0) return null;

  const vwap = totalPV / totalVolume;

  return Number.isFinite(vwap)

    ? vwap : null;

}

// ---------- VWAP CONFIRMATION ----------

function checkV16VWAP(

  candles,

  direction,

  isIndex = false

) {

  const vwap = v16VWAP(

    candles,

    isIndex

  );

  const last = candles?.at(-1);

  const price = isIndex

    ? last?.futureClose

    : last?.close;

  const available =

    Number.isFinite(vwap) &&

    Number.isFinite(price) &&

    vwap > 0 &&

    price > 0;

  let passed = false;

  if (available) {

    if (direction === 'UP') {

      passed = price > vwap;

    } else if (direction === 'DOWN') {

      passed = price < vwap;

    }

  }

  return {

    enabled: CONFIG.V16_VWAP_ENABLED,

    available,

    vwap,

    price,

    priceAboveVWAP:

      available && price > vwap,

    priceBelowVWAP:

      available && price < vwap,

    passed

  };

}

// ---------- ADVANCED 4/4 PROTECTION ----------

function evaluateV16Protection(

  candles,

  ema9,

  ema15,

  direction,

  isIndex = false

) {

  const emaGap = checkV16EmaGap(

    ema9,

    ema15

  );

  const oiStrength =

    checkV16OiStrength(candles);

  const adx =

    checkV16ADX(candles);

  const vwap = checkV16VWAP(

    candles,

    direction,

    isIndex

  );

  const checks = {

    emaGap,

    oiStrength,

    adx,

    vwap

  };

  const activeChecks =

    Object.values(checks)

      .filter(x => x.enabled);

  const passedCount = activeChecks

    .filter(x => x.passed)

    .length;

  const requiredCount = Math.min(

    CONFIG.MIN_ADVANCED_CONDITIONS,

    activeChecks.length

  );

  const failedChecks =

    Object.entries(checks)

      .filter(([name, value]) =>

        value.enabled && !value.passed

      )

      .map(([name]) => name);

  const allDataAvailable =

    activeChecks.every(

      x => x.available

    );

  const validDirection =

    direction === 'UP' ||

    direction === 'DOWN';

  const advancedPassed =

    validDirection &&

    allDataAvailable &&

    passedCount >= requiredCount;

  // ---------- SHADOW MODE ----------

  const shadowMode =

    CONFIG.V16_SHADOW_MODE === true;

  const protectionEnabled =

    CONFIG.V16_PROTECTION_ENABLED === true;

  const shouldBlock =

    protectionEnabled &&

    !shadowMode &&

    !advancedPassed;

  return {

    enabled: protectionEnabled,

    shadowMode,

    direction,

    checks,

    passedCount,

    requiredCount,

    totalChecks: activeChecks.length,

    advancedPassed,

    allDataAvailable,

    failedChecks,

    shouldBlock,

    status: advancedPassed

      ? 'ADVANCED_PASS'

      : shouldBlock

        ? 'ADVANCED_BLOCK'

        : shadowMode

          ? 'SHADOW_WARNING'

          : 'ADVANCED_MONITOR'

  };

}

// ---------- PART 4C LOGS ----------

console.log('[V16 ADX ENGINE READY]');

console.log('[V16 ADX PERIOD 14]');

console.log('[V16 MIN ADX 20]');

console.log('[V16 FUTURES VWAP READY]');

console.log('[V16 SESSION VWAP RESET READY]');

console.log('[V16 VWAP CANDLE GAP PROTECTION]');

console.log('[V16 ADVANCED 4/4 ENGINE READY]');

console.log('[V16 EMA GAP 0.02%]');

console.log('[V16 OI STRENGTH 0.20%]');

console.log('[V16 SHADOW MODE]',

  CONFIG.V16_SHADOW_MODE

);

console.log('[V16 PROTECTION ENABLED]',

  CONFIG.V16_PROTECTION_ENABLED

);

// ========== PART 5A START ==========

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

// ---------- BASE 5/5 SIGNAL ENGINE ----------

function analyseBaseSignal(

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

  const validation =

    validateCandleSequence(

      candles,

      isIndex

    );

  if (!validation.valid) {

    return reject(validation.reason);

  }

  const last = candles.at(-1);

  const today = istDate();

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

      return reject(

        'DAILY CANDLE MISMATCH'

      );

    }

    // ---------- STOCK SPOT PRICE ----------

    const spotLast = spotCandles.at(-1);

    if (

      !spotLast ||

      !Number.isFinite(spotLast.close) ||

      spotLast.close <= 0 ||

      Date.parse(spotLast.time) !==

      Date.parse(last.time)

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

  // ---------- EMA DATA VALIDATION ----------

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

    !Number.isFinite(ema15) ||

    ema9 <= 0 ||

    ema15 <= 0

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

  // ---------- EMA TREND ----------

  const {

    bullishTrend,

    bearishTrend

  } = getEMATrend(

    ema9,

    ema15,

    last.close,

    isIndex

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

  // ---------- BASE SIGNAL ----------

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

  // ---------- SIGNAL DIRECTION ----------

  const direction =

    signal === 'VERY_STRONG_BUY'

      ? 'UP'

      : signal === 'VERY_STRONG_SELL'

        ? 'DOWN'

        : 'NONE';

  // ---------- MARKET BUILDUP ----------

  const marketBuildup =

    getMarketBuildup(candles);

  // ---------- BASE CONFIRMATION DATA ----------

  const confirmationData = {

    ...market,

    symbol: item.symbol,

    marketType: item.marketType,

    ema9,

    ema15,

    cross,

    trend,

    signal,

    direction,

    buyCount,

    sellCount,

    buyConfirmation: `${buyCount}/5`,

    sellConfirmation: `${sellCount}/5`,

    buyConditions: buy,

    sellConditions: sell,

    bullishTrend,

    bearishTrend,

    marketBuildup,

    atr,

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

  // ---------- RETURN BASE RESULT ----------

  return {

    isIndex,

    isStock,

    signal,

    direction,

    trend,

    ema9,

    ema15,

    cross,

    atr,

    market,

    buy,

    sell,

    buyCount,

    sellCount,

    bullishTrend,

    bearishTrend,

    confirmationData

  };

}

// ---------- PART 5A LOGS ----------

console.log('[BASE 5/5 SIGNAL ENGINE READY]');

console.log('[INDEX 5 MINUTE EMA READY]');

console.log('[STOCK DAILY EMA READY]');

console.log('[INDEX RECENT 3 CANDLE CROSS]');

console.log('[STOCK EXACT EMA CROSS]');

console.log('[PRICE CONFIRMATION READY]');

console.log('[VOLUME 1.5X REQUIRED]');

console.log('[FUTURES OI INCREASE REQUIRED]');

console.log('[POSITIVE OI CHANGE REQUIRED]');

console.log('[CANDLE DIRECTION REQUIRED]');

console.log('[ALL 5 CONDITIONS REQUIRED]');

console.log('[MARKET BUILDUP DATA READY]');

console.log('[BASE DASHBOARD DATA READY]');

// ========== PART 5B START ==========

// ---------- V16 ADVANCED SIGNAL ENGINE ----------

function applyV16Protection(

  item,

  candles,

  baseResult

) {

  if (!baseResult) return null;

  const {

    isIndex,

    signal,

    direction,

    ema9,

    ema15,

    buyCount,

    sellCount,

    confirmationData

  } = baseResult;

  // ---------- BULLISH ADVANCED CHECK ----------

  const buyProtection =

    evaluateV16Protection(

      candles,

      ema9,

      ema15,

      'UP',

      isIndex

    );

  // ---------- BEARISH ADVANCED CHECK ----------

  const sellProtection =

    evaluateV16Protection(

      candles,

      ema9,

      ema15,

      'DOWN',

      isIndex

    );

  // ---------- TOTAL CONFIRMATION ----------

  const buyTotal =

    buyCount +

    buyProtection.passedCount;

  const sellTotal =

    sellCount +

    sellProtection.passedCount;

  const buyMaximum =

    5 + buyProtection.totalChecks;

  const sellMaximum =

    5 + sellProtection.totalChecks;

  // ---------- ACTIVE DIRECTION ----------

  const activeProtection =

    direction === 'UP'

      ? buyProtection

      : direction === 'DOWN'

        ? sellProtection

        : null;

  // ---------- FINAL SIGNAL ----------

  let finalSignal = signal;

  let finalDirection = direction;

  let signalReason =

    'WAITING FOR 5/5 CONFIRMATION';

  let signalQuality = 'WAIT';

  let protectionStatus = 'MONITORING';

  // ---------- BASE SIGNAL CONFIRMED ----------

  if (

    signal === 'VERY_STRONG_BUY' ||

    signal === 'VERY_STRONG_SELL'

  ) {

    signalReason =

      'BASE 5/5 CONFIRMED';

    signalQuality = 'BASE_5_OF_5';

    if (activeProtection) {

      protectionStatus =

        activeProtection.status;

      // ---------- ADVANCED PASS ----------

      if (activeProtection.advancedPassed) {

        signalQuality =

          'ADVANCED_CONFIRMED';

        signalReason =

          'BASE AND ADVANCED CONFIRMED';

      }

      // ---------- SHADOW MODE WARNING ----------

      else if (

        activeProtection.shadowMode

      ) {

        signalQuality =

          'BASE_5_OF_5_SHADOW_WARNING';

        signalReason =

          'BASE PASSED ADVANCED WARNING';

        console.log(

          '[V16 SHADOW WARNING]',

          JSON.stringify({

            symbol: item.symbol,

            signal,

            direction,

            advancedPassed:

              activeProtection.passedCount,

            advancedRequired:

              activeProtection.requiredCount,

            failedChecks:

              activeProtection.failedChecks

          })

        );

      }

      // ---------- MANDATORY PROTECTION ----------

      if (activeProtection.shouldBlock) {

        finalSignal = 'WAIT';

        finalDirection = 'NONE';

        signalQuality =

          'ADVANCED_BLOCKED';

        signalReason =

          'ADVANCED PROTECTION FAILED';

        console.log(

          '[V16 SIGNAL BLOCKED]',

          JSON.stringify({

            symbol: item.symbol,

            originalSignal: signal,

            failedChecks:

              activeProtection.failedChecks

          })

        );

      }

    }

  }

  // ---------- ADVANCED CONFIRMATION DATA ----------

  const v16Protection = {

    enabled:

      CONFIG.V16_PROTECTION_ENABLED,

    shadowMode:

      CONFIG.V16_SHADOW_MODE,

    status: protectionStatus,

    signalQuality,

    originalSignal: signal,

    finalSignal,

    blocked:

      activeProtection?.shouldBlock === true,

    // ---------- EMA GAP ----------

    emaGapPercent:

      buyProtection.checks.emaGap.gapPercent,

    emaGapPassed:

      buyProtection.checks.emaGap.passed,

    // ---------- OI STRENGTH ----------

    oiChangePercent:

      buyProtection.checks.oiStrength

        .oiChangePercent,

    oiStrengthPassed:

      buyProtection.checks.oiStrength.passed,

    // ---------- ADX ----------

    adx:

      buyProtection.checks.adx.adx,

    adxPassed:

      buyProtection.checks.adx.passed,

    // ---------- FUTURES VWAP ----------

    vwap:

      buyProtection.checks.vwap.vwap,

    futuresPrice:

      buyProtection.checks.vwap.price,

    bullishVWAP:

      buyProtection.checks.vwap.passed,

    bearishVWAP:

      sellProtection.checks.vwap.passed,

    // ---------- ADVANCED BUY ----------

    buyAdvancedCount:

      buyProtection.passedCount,

    buyAdvancedRequired:

      buyProtection.requiredCount,

    buyAdvancedPassed:

      buyProtection.advancedPassed,

    buyFailedChecks:

      buyProtection.failedChecks,

    // ---------- ADVANCED SELL ----------

    sellAdvancedCount:

      sellProtection.passedCount,

    sellAdvancedRequired:

      sellProtection.requiredCount,

    sellAdvancedPassed:

      sellProtection.advancedPassed,

    sellFailedChecks:

      sellProtection.failedChecks,

    // ---------- TOTAL SCORE ----------

    buyTotal,

    sellTotal,

    buyMaximum,

    sellMaximum,

    buyTotalConfirmation:

      `${buyTotal}/${buyMaximum}`,

    sellTotalConfirmation:

      `${sellTotal}/${sellMaximum}`,

    activeProtection,

    buyChecks:

      buyProtection.checks,

    sellChecks:

      sellProtection.checks

  };

  // ---------- FINAL DASHBOARD DATA ----------

  const finalConfirmationData = {

    ...confirmationData,

    originalSignal: signal,

    signal: finalSignal,

    direction: finalDirection,

    reason: signalReason,

    signalQuality,

    baseBuyCount: buyCount,

    baseSellCount: sellCount,

    advancedBuyCount:

      buyProtection.passedCount,

    advancedSellCount:

      sellProtection.passedCount,

    buyTotalConfirmation:

      `${buyTotal}/${buyMaximum}`,

    sellTotalConfirmation:

      `${sellTotal}/${sellMaximum}`,

    v16Protection,

    updatedAt:

      new Date().toISOString()

  };

  // ---------- ADVANCED CONFIRMATION LOG ----------

  console.log(

    '[V16 ADVANCED CONFIRMATION]',

    JSON.stringify({

      symbol: item.symbol,

      marketType: item.marketType,

      signal: finalSignal,

      emaGap:

        v16Protection.emaGapPercent,

      oiChange:

        v16Protection.oiChangePercent,

      adx:

        v16Protection.adx,

      vwap:

        v16Protection.vwap,

      buy:

        `${buyTotal}/${buyMaximum}`,

      sell:

        `${sellTotal}/${sellMaximum}`,

      quality: signalQuality,

      shadowMode:

        CONFIG.V16_SHADOW_MODE

    })

  );

  // ---------- FINAL ADVANCED RESULT ----------

  return {

    ...baseResult,

    originalSignal: signal,

    signal: finalSignal,

    direction: finalDirection,

    signalReason,

    signalQuality,

    buyTotal,

    sellTotal,

    buyMaximum,

    sellMaximum,

    v16Protection,

    confirmationData:

      finalConfirmationData

  };

}

// ---------- PART 5B LOGS ----------

console.log('[V16 BASE 5/5 ENGINE READY]');

console.log('[V16 ADVANCED 4/4 ENGINE READY]');

console.log('[V16 TOTAL 9/9 CONFIRMATION READY]');

console.log('[V16 EMA GAP FILTER READY]');

console.log('[V16 OI STRENGTH FILTER READY]');

console.log('[V16 ADX FILTER READY]');

console.log('[V16 FUTURES VWAP FILTER READY]');

console.log('[V16 SIGNAL QUALITY MONITOR READY]');

console.log('[V16 SHADOW WARNING READY]');

console.log('[V16 SIGNAL BLOCK PROTECTION READY]');

console.log(

  '[V16 SHADOW MODE]',

  CONFIG.V16_SHADOW_MODE

);

console.log(

  '[V16 MANDATORY PROTECTION]',

  CONFIG.V16_PROTECTION_ENABLED

);

// ========== PART 5C START ==========

// ---------- EXPIRY ENTRY PROTECTION ----------

function checkExpiryProtection(expiry) {

  if (!CONFIG.EXPIRY_PROTECTION_ENABLED) {

    return {

      allowed: true,

      reason: 'PROTECTION_DISABLED'

    };

  }

  const today = istDate();

  const expiryDate = expiryOf(expiry);

  if (

    !expiryDate ||

    !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate) ||

    !Number.isFinite(Date.parse(expiryDate))

  ) {

    return {

      allowed: false,

      reason: 'INVALID_EXPIRY'

    };

  }

  if (expiryDate < today) {

    return {

      allowed: false,

      reason: 'OPTION_EXPIRED'

    };

  }

  const t = getCandleMarketTime();

  const minutes =

    t.hour * 60 + t.minute;

  const cutoff =

    CONFIG.EXPIRY_ENTRY_CUTOFF_HOUR * 60 +

    CONFIG.EXPIRY_ENTRY_CUTOFF_MINUTE;

  if (

    expiryDate === today &&

    minutes >= cutoff

  ) {

    return {

      allowed: false,

      expiryDate,

      reason: 'EXPIRY_ENTRY_CUTOFF'

    };

  }

  return {

    allowed: true,

    expiryDate,

    reason: 'EXPIRY_CHECK_PASSED'

  };

}

// ---------- AUTOMATIC TRADE ACTION ----------

function getTradeAction(

  marketType,

  direction

) {

  if (

    direction !== 'UP' &&

    direction !== 'DOWN'

  ) return null;

  if (marketType === 'INDEX') {

    return direction === 'UP'

      ? {

          action: 'SELL PE',

          optionType: 'PE',

          transactionType: 'SELL'

        }

      : {

          action: 'SELL CE',

          optionType: 'CE',

          transactionType: 'SELL'

        };

  }

  if (marketType === 'STOCK') {

    return direction === 'UP'

      ? {

          action: 'BUY CE',

          optionType: 'CE',

          transactionType: 'BUY'

        }

      : {

          action: 'BUY PE',

          optionType: 'PE',

          transactionType: 'BUY'

        };

  }

  return null;

}

// ---------- UNDERLYING ATR LEVELS ----------

function calculateUnderlyingLevels(

  entry,

  atr,

  direction

) {

  if (

    !Number.isFinite(entry) ||

    !Number.isFinite(atr) ||

    entry <= 0 ||

    atr <= 0 ||

    !['UP', 'DOWN'].includes(direction)

  ) return null;

  const risk = atr * CONFIG.SL_ATR;

  const isBuy = direction === 'UP';

  const stopLoss = isBuy

    ? entry - risk

    : entry + risk;

  const target1 = isBuy

    ? entry + risk * CONFIG.TARGET1_RR

    : entry - risk * CONFIG.TARGET1_RR;

  const target2 = isBuy

    ? entry + risk * CONFIG.TARGET2_RR

    : entry - risk * CONFIG.TARGET2_RR;

  if (

    ![

      entry,

      risk,

      stopLoss,

      target1,

      target2

    ].every(Number.isFinite) ||

    risk <= 0 ||

    stopLoss <= 0 ||

    target1 <= 0 ||

    target2 <= 0

  ) return null;

  return {

    entry,

    stopLoss,

    target1,

    target2,

    risk,

    atr,

    rr1: CONFIG.TARGET1_RR,

    rr2: CONFIG.TARGET2_RR

  };

}

// ---------- FINAL SIGNAL ENGINE ----------

function analyseInstrument(

  item,

  candles,

  dailyCandles = [],

  spotCandles = []

) {

  // ---------- BASE 5/5 ----------

  const base = analyseBaseSignal(

    item,

    candles,

    dailyCandles,

    spotCandles

  );

  if (!base) return null;

  // ---------- ADVANCED 4/4 ----------

  const result = applyV16Protection(

    item,

    candles,

    base

  );

  if (!result) return null;

  const confirmation = {

    ...result.confirmationData

  };

  // ---------- FINAL REJECTION ----------

  function rejectFinal(reason) {

    saveConfirmation(item, {

      ...confirmation,

      signal: 'WAIT',

      direction: 'NONE',

      reason,

      tradeReady: false

    });

    console.log(

      '[FINAL SIGNAL WAIT]',

      item.symbol,

      reason

    );

    return null;

  }

  // ---------- DASHBOARD WAIT STATUS ----------

  if (result.signal === 'WAIT') {

    saveConfirmation(item, {

      ...confirmation,

      tradeReady: false

    });

    if (result.isIndex) {

      console.log(

        '[INDEX CONFIRMATION]',

        JSON.stringify(confirmation)

      );

      console.log(

        '[INDEX WAIT]',

        item.symbol,

        'EMA:', result.cross,

        'BUY:', result.buyCount + '/5',

        'SELL:', result.sellCount + '/5',

        'ADV BUY:',

          result.buyTotal +

          '/' + result.buyMaximum,

        'ADV SELL:',

          result.sellTotal +

          '/' + result.sellMaximum

      );

    }

    return null;

  }

  // ---------- FINAL CANDLE FRESHNESS ----------

  const last = candles.at(-1);

  if (!isFreshCandle(last)) {

    return rejectFinal(

      'SIGNAL CANDLE EXPIRED'

    );

  }

  // ---------- FINAL ACTION ----------

  const trade = getTradeAction(

    item.marketType,

    result.direction

  );

  if (!trade) {

    return rejectFinal(

      'INVALID TRADE DIRECTION'

    );

  }

  // ---------- ATR ENTRY SL TARGET ----------

  const levels = calculateUnderlyingLevels(

    last.close,

    result.atr,

    result.direction

  );

  if (!levels) {

    return rejectFinal(

      'INVALID ATR LEVELS'

    );

  }

  // ---------- CONFIRMATION SCORE ----------

  const isBullish =

    result.direction === 'UP';

  const baseCount = isBullish

    ? result.buyCount

    : result.sellCount;

  const totalCount = isBullish

    ? result.buyTotal

    : result.sellTotal;

  const maximumCount = isBullish

    ? result.buyMaximum

    : result.sellMaximum;

  const advancedCount = isBullish

    ? result.v16Protection.buyAdvancedCount

    : result.v16Protection.sellAdvancedCount;

  // ---------- FINAL DASHBOARD DATA ----------

  const finalData = {

    ...confirmation,

    action: trade.action,

    optionType: trade.optionType,

    transactionType: trade.transactionType,

    baseConfirmation:

      `${baseCount}/5`,

    advancedConfirmation:

      `${advancedCount}/${maximumCount - 5}`,

    totalConfirmation:

      `${totalCount}/${maximumCount}`,

    underlyingEntry: levels.entry,

    underlyingSL: levels.stopLoss,

    underlyingTarget1: levels.target1,

    underlyingTarget2: levels.target2,

    tradeReady: false,

    technicalSignalReady: true,

    optionSelectionPending: true,

    autoOrder: false,

    manualTradeOnly: true

  };

  saveConfirmation(item, finalData);

  if (result.isIndex) {

    console.log(

      '[INDEX CONFIRMATION]',

      JSON.stringify(finalData)

    );

  }

  // ---------- FINAL TECHNICAL SIGNAL ----------

  const finalSignal = {

    ...item,

    ...result.market,

    symbol: item.symbol,

    marketType: item.marketType,

    instrumentKey: item.instrumentKey,

    underlyingKey: item.underlyingKey ||

      item.instrumentKey,

    futureKey: result.isIndex

      ? getIndexFutureKey(item)

      : item.futureKey,

    signal: result.signal,

    originalSignal: result.originalSignal,

    direction: result.direction,

    trend: result.trend,

    action: trade.action,

    optionType: trade.optionType,

    side: trade.optionType,

    transactionType: trade.transactionType,

    ema9: result.ema9,

    ema15: result.ema15,

    cross: result.cross,

    atr: result.atr,

    entry: levels.entry,

    stopLoss: levels.stopLoss,

    target1: levels.target1,

    target2: levels.target2,

    risk: levels.risk,

    underlyingLevels: levels,

    buyCount: result.buyCount,

    sellCount: result.sellCount,

    buyConditions: result.buy,

    sellConditions: result.sell,

    baseConfirmation:

      `${baseCount}/5`,

    advancedConfirmation:

      `${advancedCount}/${maximumCount - 5}`,

    totalConfirmation:

      `${totalCount}/${maximumCount}`,

    signalQuality: result.signalQuality,

    v16Protection: result.v16Protection,

    confirmationData: finalData,

    candleTime: last.time,

    candleClosed: true,

    dataSource: 'UPSTOX',

    createdAt: new Date().toISOString(),

    optionSelectionPending: true,

    autoOrder: false,

    manualTradeOnly: true

  };

  console.log(

    '[TECHNICAL SIGNAL CONFIRMED]',

    JSON.stringify({

      symbol: finalSignal.symbol,

      signal: finalSignal.signal,

      action: finalSignal.action,

      base: finalSignal.baseConfirmation,

      advanced:

        finalSignal.advancedConfirmation,

      total: finalSignal.totalConfirmation,

      quality: finalSignal.signalQuality,

      candleTime: finalSignal.candleTime,

      status: 'OPTION_SELECTION_PENDING'

    })

  );

  return finalSignal;

}

// ---------- PART 5C LOGS ----------

console.log('[FINAL SIGNAL ENGINE READY]');

console.log('[OLD 5/5 CONFIRMATION READY]');

console.log('[NEW 4/4 CONFIRMATION READY]');

console.log('[TOTAL 9/9 CONFIRMATION READY]');

console.log('[MARKET UP = PE SELL]');

console.log('[MARKET DOWN = CE SELL]');

console.log('[STOCK UP = CE BUY]');

console.log('[STOCK DOWN = PE BUY]');

console.log('[ATR ENTRY SL TARGET READY]');

console.log('[EXPIRY PROTECTION FUNCTION READY]');

console.log('[EXPIRY ENTRY CUTOFF 02:30 PM IST]');

console.log('[FINAL CANDLE FRESHNESS READY]');

console.log('[DASHBOARD CONFIRMATION READY]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ========== PART 6A START ==========

// ---------- OPTION NUMBER VALIDATION ----------

function optionNumber(value) {

  if (

    value === null ||

    value === undefined ||

    value === '' ||

    typeof value === 'boolean'

  ) return null;

  const number = Number(value);

  return Number.isFinite(number)

    ? number : null;

}

// ---------- OPTION WAIT STATUS ----------

function saveOptionWait(signal, reason) {

  const data =

    signal.confirmationData || {};

  saveConfirmation(signal, {

    ...data,

    tradeReady: false,

    optionSelectionPending: false,

    optionStatus: 'WAIT',

    optionReason: reason

  });

  console.log(

    '[OPTION WAIT]',

    signal.symbol,

    reason

  );

  return null;

}

// ---------- OPTION SIDE VALIDATION ----------

function getOptionSide(signal) {

  if (

    signal.signal !== 'VERY_STRONG_BUY' &&

    signal.signal !== 'VERY_STRONG_SELL'

  ) return null;

  const direction =

    signal.signal === 'VERY_STRONG_BUY'

      ? 'UP' : 'DOWN';

  const trade = getTradeAction(

    signal.marketType,

    direction

  );

  if (!trade) return null;

  return trade.optionType;

}

// ---------- NEAREST OPTION CONTRACTS ----------

function getNearestOptionContracts(signal) {

  const side = getOptionSide(signal);

  if (!side || !signal.underlyingKey) {

    return null;

  }

  const today = istDate();

  let nearestExpiry = null;

  const contractMap = new Map();

  for (const x of state.options) {

    if (

      x.underlying_key !==

        signal.underlyingKey ||

      x.instrument_type !== side

    ) continue;

    const expiry = expiryOf(x.expiry);

    if (

      !expiry ||

      !/^\d{4}-\d{2}-\d{2}$/.test(expiry) ||

      !Number.isFinite(Date.parse(expiry)) ||

      expiry < today

    ) continue;

    if (

      nearestExpiry === null ||

      expiry < nearestExpiry

    ) {

      nearestExpiry = expiry;

      contractMap.clear();

    }

    if (expiry === nearestExpiry) {

      contractMap.set(

        x.instrument_key,

        x

      );

    }

  }

  if (

    !nearestExpiry ||

    contractMap.size === 0

  ) {

    return null;

  }

  return {

    side,

    expiry: nearestExpiry,

    contractMap

  };

}

// ---------- LIVE UPSTOX OPTION CHAIN ----------

async function getLiveOptionChain(signal) {

  const selection =

    getNearestOptionContracts(signal);

  if (!selection) {

    return saveOptionWait(

      signal,

      'OPTION CONTRACT NOT FOUND'

    );

  }

  const {

    side,

    expiry,

    contractMap

  } = selection;

  // ---------- EXPIRY PROTECTION ----------

  const expiryCheck =

    checkExpiryProtection(expiry);

  if (!expiryCheck.allowed) {

    return saveOptionWait(

      signal,

      expiryCheck.reason

    );

  }

  // ---------- CANDLE FRESHNESS ----------

  if (

    !isFreshCandle({

      time: signal.candleTime

    })

  ) {

    return saveOptionWait(

      signal,

      'SIGNAL CANDLE EXPIRED'

    );

  }

  // ---------- UPSTOX OPTION CHAIN API ----------

  const underlyingKey =

    encodeURIComponent(

      signal.underlyingKey

    );

  const response = await api(

    `/v2/option/chain?instrument_key=${underlyingKey}&expiry_date=${expiry}`

  );

  // ---------- RESPONSE VALIDATION ----------

  if (

    !Array.isArray(response?.data) ||

    response.data.length === 0

  ) {

    return saveOptionWait(

      signal,

      'OPTION CHAIN DATA MISSING'

    );

  }

  // ---------- FRESHNESS AFTER API ----------

  if (

    !isFreshCandle({

      time: signal.candleTime

    })

  ) {

    return saveOptionWait(

      signal,

      'OPTION CHAIN RESPONSE DELAY'

    );

  }

  // ---------- EXPIRY RECHECK ----------

  const finalExpiryCheck =

    checkExpiryProtection(expiry);

  if (!finalExpiryCheck.allowed) {

    return saveOptionWait(

      signal,

      finalExpiryCheck.reason

    );

  }

  const rows = response.data;

  console.log(

    '[LIVE OPTION CHAIN SUCCESS]',

    JSON.stringify({

      symbol: signal.symbol,

      side,

      expiry,

      rows: rows.length,

      contracts: contractMap.size

    })

  );

  return {

    side,

    expiry,

    contractMap,

    rows,

    receivedAt: Date.now(),

    dataSource: 'UPSTOX'

  };

}

// ---------- NORMALIZE OPTION DATA ----------

function normalizeOptionData(

  row,

  side,

  expiry,

  contractMap

) {

  if (!row || typeof row !== 'object') {

    return null;

  }

  const option = side === 'CE'

    ? row.call_options

    : row.put_options;

  if (!option?.instrument_key) {

    return null;

  }

  const contract = contractMap.get(

    option.instrument_key

  );

  if (!contract) return null;

  const md = option.market_data || {};

  const greeks = option.option_greeks || {};

  // ---------- LIVE MARKET DATA ----------

  const ltp = optionNumber(md.ltp);

  const bid = optionNumber(md.bid_price);

  const ask = optionNumber(md.ask_price);

  const oi = optionNumber(md.oi);

  const previousOI = optionNumber(md.prev_oi);

  const volume = optionNumber(md.volume);

  // ---------- OPTION GREEKS ----------

  const delta = optionNumber(greeks.delta);

  const theta = optionNumber(greeks.theta);

  const gamma = optionNumber(greeks.gamma);

  const vega = optionNumber(greeks.vega);

  const iv = optionNumber(greeks.iv);

  // ---------- CONTRACT DATA ----------

  const strike = optionNumber(

    contract.strike_price

  );

  const lotSize = optionNumber(

    contract.lot_size

  );

  const spot = optionNumber(

    row.underlying_spot_price

  );

  // ---------- OPTION OI CHANGE ----------

  const oiChangeValue =

    Number.isFinite(previousOI) &&

    previousOI > 0 &&

    Number.isFinite(oi)

      ? oi - previousOI

      : null;

  const oiChangePct =

    oiChangeValue !== null

      ? oiChangeValue / previousOI * 100

      : null;

  // ---------- BID ASK SPREAD ----------

  const spread =

    Number.isFinite(bid) &&

    Number.isFinite(ask) &&

    bid > 0 &&

    ask >= bid

      ? (ask - bid) / bid * 100

      : null;

  // ---------- STRIKE DISTANCE ----------

  const strikeDistance =

    Number.isFinite(strike) &&

    Number.isFinite(spot) &&

    spot > 0

      ? Math.abs(strike - spot)

      : null;

  // ---------- FINAL OPTION DATA ----------

  return {

    symbol: contract.trading_symbol,

    instrumentKey: contract.instrument_key,

    underlyingKey: contract.underlying_key,

    strike,

    expiry,

    side,

    lotSize,

    ltp,

    bid,

    ask,

    delta,

    theta,

    gamma,

    vega,

    iv,

    oi,

    previousOI,

    oiChangeValue,

    oiChangePct,

    volume,

    spread,

    strikeDistance,

    spotPrice: spot,

    dataSource: 'UPSTOX',

    quoteReceivedAt:

      new Date().toISOString()

  };

}

// ---------- PART 6A LOGS ----------

console.log('[OPTION CHAIN ENGINE READY]');

console.log('[AUTOMATIC CE PE SELECTION READY]');

console.log('[NEAREST EXPIRY SELECTION READY]');

console.log('[LIVE UPSTOX OPTION CHAIN READY]');

console.log('[OPTION CONTRACT MATCHING READY]');

console.log('[OPTION DATA VALIDATION READY]');

console.log('[OPTION GREEKS DATA READY]');

console.log('[OPTION DELTA DATA READY]');

console.log('[OPTION THETA DATA READY]');

console.log('[OPTION GAMMA DATA READY]');

console.log('[OPTION VEGA DATA READY]');

console.log('[OPTION IV DATA READY]');

console.log('[OPTION OI CHANGE DATA READY]');

console.log('[OPTION BID ASK SPREAD READY]');

console.log('[EXPIRY ENTRY PROTECTION CONNECTED]');

console.log('[OPTION CHAIN FRESHNESS READY]');

console.log('[LOW RAM OPTION PROCESSING READY]');

// ========== PART 6B START ==========

// ---------- OPTION FILTER VALIDATION ----------

function validateOptionCandidate(

  option,

  isIndex

) {

  function reject(reason) {

    return {

      valid: false,

      reason

    };

  }

  if (!option) {

    return reject('OPTION DATA MISSING');

  }

  // ---------- MARKET DATA VALIDATION ----------

  if (

    ![

      option.ltp,

      option.bid,

      option.ask,

      option.delta,

      option.oi,

      option.volume,

      option.strike,

      option.lotSize,

      option.spread

    ].every(Number.isFinite)

  ) {

    return reject('INVALID OPTION DATA');

  }

  // ---------- PREMIUM FILTER ----------

  if (

    option.ltp < 5 ||

    option.ltp > 1000

  ) {

    return reject('PREMIUM OUTSIDE RANGE');

  }

  // ---------- BID ASK VALIDATION ----------

  if (

    option.bid <= 0 ||

    option.ask <= 0 ||

    option.ask < option.bid

  ) {

    return reject('INVALID BID ASK');

  }

  // ---------- OI VALIDATION ----------

  if (option.oi <= 0) {

    return reject('OPTION OI MISSING');

  }

  // ---------- VOLUME VALIDATION ----------

  if (option.volume <= 0) {

    return reject('OPTION VOLUME MISSING');

  }

  // ---------- CONTRACT VALIDATION ----------

  if (

    option.strike <= 0 ||

    option.lotSize <= 0 ||

    !Number.isInteger(option.lotSize)

  ) {

    return reject('INVALID CONTRACT');

  }

  // ---------- EXPIRY PROTECTION ----------

  const expiryCheck =

    checkExpiryProtection(option.expiry);

  if (!expiryCheck.allowed) {

    return reject(expiryCheck.reason);

  }

  // ---------- OPTION SIDE VALIDATION ----------

  if (

    option.side !== 'CE' &&

    option.side !== 'PE'

  ) {

    return reject('INVALID OPTION SIDE');

  }

  // ---------- INDEX OTM STRIKE ONLY ----------

  if (isIndex) {

    const spot = option.spotPrice;

    if (

      !Number.isFinite(spot) ||

      spot <= 0

    ) {

      return reject('INDEX SPOT MISSING');

    }

    const isOTM = option.side === 'CE'

      ? option.strike > spot

      : option.strike < spot;

    if (!isOTM) {

      return reject('INDEX OTM REQUIRED');

    }

  }

  // ---------- DELTA SETTINGS ----------

  const minDelta = isIndex

    ? CONFIG.INDEX_MIN_DELTA

    : CONFIG.STOCK_MIN_DELTA;

  const maxDelta = isIndex

    ? CONFIG.INDEX_MAX_DELTA

    : CONFIG.STOCK_MAX_DELTA;

  // ---------- CE PE DELTA FILTER ----------

  const deltaPass = option.side === 'CE'

    ? (

        option.delta >= minDelta &&

        option.delta <= maxDelta

      )

    : (

        option.delta <= -minDelta &&

        option.delta >= -maxDelta

      );

  if (!deltaPass) {

    return reject('DELTA FILTER FAILED');

  }

  // ---------- SPREAD FILTER ----------

  if (

    option.spread < 0 ||

    option.spread > CONFIG.MAX_SPREAD

  ) {

    return reject('SPREAD TOO HIGH');

  }

  return {

    valid: true,

    reason: 'OPTION FILTER PASSED'

  };

}

// ---------- OPTION RANKING ENGINE ----------

function rankOptionCandidates(

  choices,

  isIndex

) {

  if (

    !Array.isArray(choices) ||

    choices.length === 0

  ) return [];

  let maxVolume = 1;

  let maxOI = 1;

  for (const option of choices) {

    maxVolume = Math.max(

      maxVolume,

      option.volume

    );

    maxOI = Math.max(

      maxOI,

      option.oi

    );

  }

  const targetDelta = isIndex

    ? 0.35 : 0.65;

  const deltaRange = isIndex

    ? 0.05 : 0.15;

  // ---------- OLD V15 RANKING SCORE ----------

  for (const option of choices) {

    const volumeScore =

      option.volume / maxVolume * 40;

    const oiScore =

      option.oi / maxOI * 30;

    const deltaScore = (

      1 - Math.min(

        Math.abs(

          Math.abs(option.delta) -

          targetDelta

        ) / deltaRange,

        1

      )

    ) * 20;

    const spreadScore = (

      1 - Math.min(

        option.spread / 8,

        1

      )

    ) * 10;

    option.selectionScore =

      volumeScore +

      oiScore +

      deltaScore +

      spreadScore;

  }

  // ---------- BEST OPTION SORT ----------

  choices.sort((a, b) => {

    const scoreDifference =

      b.selectionScore -

      a.selectionScore;

    if (scoreDifference !== 0) {

      return scoreDifference;

    }

    // Lower spread preferred on equal score

    if (a.spread !== b.spread) {

      return a.spread - b.spread;

    }

    // Nearest strike preferred on equal score

    const distanceA =

      a.strikeDistance ?? Infinity;

    const distanceB =

      b.strikeDistance ?? Infinity;

    if (distanceA !== distanceB) {

      return distanceA < distanceB

        ? -1 : 1;

    }

    return a.instrumentKey.localeCompare(

      b.instrumentKey

    );

  });

  return choices;

}

// ---------- AUTOMATIC STRIKE SELECTION ----------

async function selectStrike(signal) {

  if (!signal) return null;

  const isIndex =

    signal.marketType === 'INDEX';

  const isStock =

    signal.marketType === 'STOCK';

  if (!isIndex && !isStock) {

    return saveOptionWait(

      signal,

      'INVALID MARKET TYPE'

    );

  }

  // ---------- LIVE OPTION CHAIN ----------

  const chain = await getLiveOptionChain(

    signal

  );

  if (!chain) return null;

  const {

    side,

    expiry,

    rows,

    contractMap

  } = chain;

  const choices = [];

  const rejected = {};

  const seen = new Set();

  let checked = 0;

  // ---------- FILTER ALL OPTIONS ----------

  for (const row of rows) {

    const option = normalizeOptionData(

      row,

      side,

      expiry,

      contractMap

    );

    if (!option) continue;

    if (seen.has(option.instrumentKey)) {

      continue;

    }

    seen.add(option.instrumentKey);

    checked++;

    const validation =

      validateOptionCandidate(

        option,

        isIndex

      );

    if (!validation.valid) {

      const reason = validation.reason;

      rejected[reason] =

        (rejected[reason] || 0) + 1;

      continue;

    }

    choices.push(option);

  }

  // ---------- REJECTION SUMMARY ----------

  console.log(

    '[OPTION FILTER SUMMARY]',

    JSON.stringify({

      symbol: signal.symbol,

      side,

      expiry,

      checked,

      accepted: choices.length,

      rejected

    })

  );

  // ---------- NO VALID STRIKE ----------

  if (!choices.length) {

    return saveOptionWait(

      signal,

      'NO VALID OPTION'

    );

  }

  // ---------- BEST STRIKE RANKING ----------

  const ranked = rankOptionCandidates(

    choices,

    isIndex

  );

  const selected = ranked[0];

  if (!selected) {

    return saveOptionWait(

      signal,

      'OPTION RANKING FAILED'

    );

  }

  // ---------- FINAL CANDLE FRESHNESS ----------

  if (

    !isFreshCandle({

      time: signal.candleTime

    })

  ) {

    return saveOptionWait(

      signal,

      'OPTION SIGNAL EXPIRED'

    );

  }

  // ---------- FINAL EXPIRY CHECK ----------

  const expiryCheck =

    checkExpiryProtection(

      selected.expiry

    );

  if (!expiryCheck.allowed) {

    return saveOptionWait(

      signal,

      expiryCheck.reason

    );

  }

  // ---------- FINAL OPTION RESULT ----------

  selected.selectionScore =

    Math.round(

      selected.selectionScore * 100

    ) / 100;

  selected.selectionRank = 1;

  selected.validCandidates =

    choices.length;

  selected.checkedCandidates = checked;

  selected.optionStatus = 'SELECTED';

  selected.selectedAt =

    new Date().toISOString();

  // ---------- OPTION SELECTED LOG ----------

  console.log(

    '[OPTION SELECTED]',

    JSON.stringify({

      symbol: signal.symbol,

      strike: selected.strike,

      side: selected.side,

      expiry: selected.expiry,

      premium: selected.ltp,

      bid: selected.bid,

      ask: selected.ask,

      delta: selected.delta,

      oi: selected.oi,

      volume: selected.volume,

      spread: selected.spread,

      lotSize: selected.lotSize,

      score: selected.selectionScore,

      validCandidates:

        selected.validCandidates

    })

  );

  return selected;

}

// ---------- PART 6B LOGS ----------

console.log('[AUTOMATIC STRIKE SELECTION READY]');

console.log('[INDEX DELTA 0.30 - 0.40]');

console.log('[STOCK DELTA 0.50 - 0.80]');

console.log('[INDEX OTM STRIKE ONLY]');

console.log('[OPTION PREMIUM 5 - 1000]');

console.log('[MAXIMUM SPREAD 2%]');

console.log('[OPTION OI VALIDATION READY]');

console.log('[OPTION VOLUME VALIDATION READY]');

console.log('[OPTION BID ASK VALIDATION READY]');

console.log('[OPTION EXPIRY PROTECTION READY]');

console.log('[BEST STRIKE RANKING READY]');

console.log('[OPTION DUPLICATE ROW PROTECTION]');

console.log('[OPTION FILTER SUMMARY READY]');

console.log('[LOW RAM OPTION RANKING READY]');

// ========== PART 6C START ==========

// ---------- PRICE ROUNDING ----------

function round2(value) {

  if (!Number.isFinite(value)) {

    return null;

  }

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

    !Number.isInteger(option.lotSize) ||

    option.lotSize <= 0 ||

    !['INDEX', 'STOCK'].includes(

      marketType

    )

  ) return null;

  // ---------- BUY SELL DIRECTION ----------

  const isSell =

    marketType === 'INDEX';

  const transactionType =

    isSell ? 'SELL' : 'BUY';

  // ---------- REFERENCE ENTRY ----------

  const entry = round2(option.ltp);

  // ---------- STOP LOSS 20% ----------

  const stopLossPercent = 20;

  const risk =

    entry * stopLossPercent / 100;

  const stopLoss = round2(

    isSell

      ? entry + risk

      : entry - risk

  );

  // ---------- TARGET 1 : 30% ----------

  const target1 = round2(

    isSell

      ? entry -

        risk * CONFIG.TARGET1_RR

      : entry +

        risk * CONFIG.TARGET1_RR

  );

  // ---------- TARGET 2 : 50% ----------

  const target2 = round2(

    isSell

      ? entry -

        risk * CONFIG.TARGET2_RR

      : entry +

        risk * CONFIG.TARGET2_RR

  );

  // ---------- LEVEL VALIDATION ----------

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

  ) return null;

  if (isSell) {

    if (

      stopLoss <= entry ||

      target1 >= entry ||

      target2 >= target1

    ) return null;

  } else {

    if (

      stopLoss >= entry ||

      target1 <= entry ||

      target2 <= target1

    ) return null;

  }

  // ---------- RISK PER UNIT ----------

  const riskPerUnit = round2(

    Math.abs(stopLoss - entry)

  );

  // ---------- RISK PER LOT ----------

  const riskPerLot = round2(

    riskPerUnit * option.lotSize

  );

  // ---------- TARGET 1 REWARD ----------

  const reward1PerLot = round2(

    Math.abs(target1 - entry) *

    option.lotSize

  );

  // ---------- TARGET 2 REWARD ----------

  const reward2PerLot = round2(

    Math.abs(target2 - entry) *

    option.lotSize

  );

  // ---------- RISK REWARD VALIDATION ----------

  if (

    ![

      riskPerLot,

      reward1PerLot,

      reward2PerLot

    ].every(Number.isFinite) ||

    riskPerLot <= 0

  ) return null;

  // ---------- REFERENCE CAPITAL ----------

  const referenceCapital = 120000;

  const referenceMaxRisk = 1200;

  const riskPercentOfCapital = round2(

    riskPerLot /

    referenceCapital * 100

  );

  const withinReferenceRisk =

    riskPerLot <= referenceMaxRisk;

  // ---------- OPTIONAL RISK FILTER ----------

  const riskFilterEnabled =

    CONFIG.RISK_FILTER_ENABLED === true;

  const riskRejected =

    riskFilterEnabled &&

    !withinReferenceRisk;

  // ---------- PREMIUM VALUE PER LOT ----------

  const premiumValuePerLot = round2(

    entry * option.lotSize

  );

  // ---------- FINAL RISK DATA ----------

  return {

    transactionType,

    optionEntry: entry,

    optionSL: stopLoss,

    optionTarget1: target1,

    optionTarget2: target2,

    stopLossPercent,

    target1Percent: round2(

      stopLossPercent *

      CONFIG.TARGET1_RR

    ),

    target2Percent: round2(

      stopLossPercent *

      CONFIG.TARGET2_RR

    ),

    riskPerUnit,

    riskPerLot,

    reward1PerLot,

    reward2PerLot,

    riskReward1: round2(

      reward1PerLot / riskPerLot

    ),

    riskReward2: round2(

      reward2PerLot / riskPerLot

    ),

    lotSize: option.lotSize,

    premiumValuePerLot,

    referenceCapital,

    referenceMaxRisk,

    riskPercentOfCapital,

    withinReferenceRisk,

    riskFilterEnabled,

    riskRejected,

    riskStatus: riskRejected

      ? 'RISK_REJECTED'

      : withinReferenceRisk

        ? 'WITHIN_REFERENCE_RISK'

        : 'HIGH_RISK_WARNING',

    riskDisplayEnabled:

      CONFIG.RISK_PER_LOT_ENABLED,

    rewardDisplayEnabled:

      CONFIG.REWARD_PER_LOT_ENABLED,

    entrySource: 'OPTION_LTP',

    pnlEstimated: true,

    chargesIncluded: false,

    slippageIncluded: false,

    actualFillConfirmed: false,

    marginCalculated: false,

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ---------- OPTION RISK LOG ----------

function logOptionRisk(

  signal,

  option,

  risk

) {

  console.log(

    '[OPTION RISK REWARD]',

    JSON.stringify({

      symbol: signal.symbol,

      action: signal.action,

      strike: option.strike,

      expiry: option.expiry,

      entry: risk.optionEntry,

      stopLoss: risk.optionSL,

      target1: risk.optionTarget1,

      target2: risk.optionTarget2,

      lotSize: option.lotSize,

      riskPerLot: risk.riskPerLot,

      reward1PerLot:

        risk.reward1PerLot,

      reward2PerLot:

        risk.reward2PerLot,

      riskPercentOfCapital:

        risk.riskPercentOfCapital,

      riskStatus: risk.riskStatus,

      riskFilterEnabled:

        risk.riskFilterEnabled

    })

  );

  if (!risk.withinReferenceRisk) {

    console.warn(

      '[RISK ABOVE REFERENCE LIMIT]',

      signal.symbol,

      'RISK:', risk.riskPerLot,

      'REFERENCE:', risk.referenceMaxRisk,

      'FILTER:',

        risk.riskFilterEnabled

          ? 'ENABLED'

          : 'DISABLED'

    );

  }

}

// ---------- FINAL OPTION RISK ENGINE ----------

function prepareOptionRisk(

  signal,

  option

) {

  if (!signal || !option) return null;

  // ---------- FINAL EXPIRY VALIDATION ----------

  const expiryCheck =

    checkExpiryProtection(option.expiry);

  if (!expiryCheck.allowed) {

    return saveOptionWait(

      signal,

      expiryCheck.reason

    );

  }

  // ---------- FINAL CANDLE VALIDATION ----------

  if (

    !isFreshCandle({

      time: signal.candleTime

    })

  ) {

    return saveOptionWait(

      signal,

      'OPTION RISK SIGNAL EXPIRED'

    );

  }

  // ---------- CALCULATE OPTION RISK ----------

  const risk = calculateOptionRisk(

    option,

    signal.marketType

  );

  if (!risk) {

    return saveOptionWait(

      signal,

      'OPTION RISK CALCULATION FAILED'

    );

  }

  logOptionRisk(

    signal,

    option,

    risk

  );

  // ---------- RISK FILTER ----------

  if (risk.riskRejected) {

    return saveOptionWait(

      signal,

      'RISK LIMIT EXCEEDED'

    );

  }

  // ---------- DASHBOARD OPTION DATA ----------

  const confirmationData = {

    ...signal.confirmationData,

    optionStatus: 'SELECTED',

    optionSelectionPending: false,

    technicalSignalReady: true,

    tradeReady: true,

    optionSymbol: option.symbol,

    optionInstrumentKey:

      option.instrumentKey,

    strike: option.strike,

    expiry: option.expiry,

    optionSide: option.side,

    optionLTP: option.ltp,

    optionEntry: risk.optionEntry,

    optionSL: risk.optionSL,

    optionTarget1:

      risk.optionTarget1,

    optionTarget2:

      risk.optionTarget2,

    lotSize: option.lotSize,

    delta: option.delta,

    bid: option.bid,

    ask: option.ask,

    spread: option.spread,

    optionOI: option.oi,

    optionVolume: option.volume,

    riskPerLot: risk.riskPerLot,

    reward1PerLot:

      risk.reward1PerLot,

    reward2PerLot:

      risk.reward2PerLot,

    riskStatus: risk.riskStatus,

    riskFilterEnabled:

      risk.riskFilterEnabled,

    actualFillConfirmed: false,

    autoOrder: false,

    manualTradeOnly: true

  };

  saveConfirmation(

    signal,

    confirmationData

  );

  return {

    ...signal,

    option,

    optionRisk: risk,

    confirmationData,

    optionSelectionPending: false,

    actualFillConfirmed: false,

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ---------- PART 6C LOGS ----------

console.log('[OPTION ENTRY ENGINE READY]');

console.log('[OPTION STOP LOSS 20%]');

console.log('[OPTION TARGET 1 : 30%]');

console.log('[OPTION TARGET 2 : 50%]');

console.log('[RISK REWARD 1:1.5]');

console.log('[RISK REWARD 1:2.5]');

console.log('[RISK PER LOT DISPLAY READY]');

console.log('[REWARD PER LOT DISPLAY READY]');

console.log('[REFERENCE CAPITAL 120000]');

console.log('[REFERENCE MAX RISK 1200]');

console.log(

  '[RISK FILTER]',

  CONFIG.RISK_FILTER_ENABLED

    ? 'ENABLED'

    : 'DISABLED'

);

console.log('[HIGH RISK WARNING READY]');

console.log('[OPTION DASHBOARD DATA READY]');

console.log('[ESTIMATED PNL ONLY]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ========== PART 7A START ==========

const WebSocket = require('ws');

const protobuf = require('protobufjs');

// ---------- LIVE CONFIGURATION ----------

const LIVE_CONFIG = {

  MAX_OPTION_TRACKING: 40,

  RECONNECT_MIN: 5000,

  RECONNECT_MAX: 120000,

  STALE_MS: 15000,

  HEARTBEAT_TIMEOUT: 60000,

  HANDSHAKE_TIMEOUT: 15000,

  MAX_PAYLOAD: 2 * 1024 * 1024,

  MONITOR_INTERVAL: 5000

};

// ---------- LOW MEMORY PROTOBUF ----------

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

let lastMarketDataTime = 0;

let liveFeedStatus = 'WAITING';

let marketConnectionGeneration = 0;

const subscribedKeys = new Set();

// ---------- CLEAR LIVE CACHE ----------

function clearLiveQuoteCache() {

  state.livePrices.clear();

  state.optionPrices.clear();

  subscribedKeys.clear();

  lastMarketDataTime = 0;

}

// ---------- SAFE ERROR MESSAGE ----------

function safeMarketError(error) {

  return String(

    error?.message || 'UNKNOWN ERROR'

  )

    .replace(

      /(?:https?|wss?):\/\/[^\s]+/gi,

      '[URL HIDDEN]'

    )

    .replace(

      /Bearer\s+\S+/gi,

      '[TOKEN HIDDEN]'

    )

    .slice(0, 200);

}

// ---------- AUTOMATIC RECONNECT ----------

function scheduleMarketReconnect() {

  if (

    reconnectTimer ||

    !TOKEN ||

    !state.ready ||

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

  reconnectTimer.unref();

  reconnectDelay = Math.min(

    reconnectDelay * 2,

    LIVE_CONFIG.RECONNECT_MAX

  );

}

// ---------- CONNECT UPSTOX V3 ----------

async function connectMarketWebSocket() {

  // ---------- CONNECTION PROTECTION ----------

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

  const generation =

    ++marketConnectionGeneration;

  console.log('[MARKET WS CONNECTING]');

  try {

    // ---------- UPSTOX AUTHORIZATION ----------

    const response = await scanContext.run(

      'INDEX',

      () => api(

        '/v3/feed/market-data-feed/authorize'

      )

    );

    const wsURL =

      response?.data?.authorized_redirect_uri;

    if (typeof wsURL !== 'string') {

      throw new Error(

        'INVALID MARKET WS URL'

      );

    }

    const parsedURL = new URL(wsURL);

    if (parsedURL.protocol !== 'wss:') {

      throw new Error(

        'INSECURE MARKET WS URL'

      );

    }

    if (

      !reconnectAllowed ||

      generation !==

        marketConnectionGeneration

    ) return;

    // ---------- LOW MEMORY CONNECTION ----------

    const socket = new WebSocket(wsURL, {

      handshakeTimeout:

        LIVE_CONFIG.HANDSHAKE_TIMEOUT,

      maxPayload:

        LIVE_CONFIG.MAX_PAYLOAD,

      perMessageDeflate: false,

      rejectUnauthorized: true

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

          safeMarketError(error)

        );

        socket.terminate();

      }

    });

    // ---------- LIVE MARKET MESSAGE ----------

    socket.on('message', (buffer, isBinary) => {

      if (marketWS !== socket) return;

      lastSocketActivity = Date.now();

      if (!isBinary) return;

      try {

        processLiveMarketData(buffer);

      } catch (error) {

        console.error(

          '[MARKET DATA ERROR]',

          safeMarketError(error)

        );

      }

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

    // ---------- CONNECTION ERROR ----------

    socket.on('error', error => {

      if (marketWS !== socket) return;

      liveFeedStatus = 'ERROR';

      console.error(

        '[MARKET WS ERROR]',

        safeMarketError(error)

      );

      socket.terminate();

    });

    // ---------- CONNECTION CLOSED ----------

    socket.on('close', (code, reason) => {

      if (marketWS !== socket) return;

      marketWS = null;

      clearLiveQuoteCache();

      liveFeedStatus = 'DISCONNECTED';

      console.log(

        '[MARKET WS DISCONNECTED]',

        JSON.stringify({

          code,

          reason: safeMarketError(

            reason?.toString() || 'NO REASON'

          )

        })

      );

      if (reconnectAllowed) {

        scheduleMarketReconnect();

      }

    });

  } catch (error) {

    if (

      generation !==

        marketConnectionGeneration ||

      !reconnectAllowed

    ) return;

    liveFeedStatus = 'AUTH_ERROR';

    console.error(

      '[MARKET WS AUTH ERROR]',

      safeMarketError(error)

    );

    scheduleMarketReconnect();

  } finally {

    marketConnecting = false;

  }

}

// ---------- WEBSOCKET HEARTBEAT ----------

function monitorMarketWebSocket() {

  if (!reconnectAllowed) return;

  if (

    marketWS &&

    marketWS.readyState === WebSocket.OPEN

  ) {

    const inactiveTime =

      Date.now() - lastSocketActivity;

    if (

      inactiveTime >

      LIVE_CONFIG.HEARTBEAT_TIMEOUT

    ) {

      console.warn(

        '[MARKET WS HEARTBEAT TIMEOUT]'

      );

      marketWS.terminate();

      return;

    }

    try {

      marketWS.ping();

    } catch (error) {

      marketWS.terminate();

    }

    return;

  }

  if (

    !marketWS &&

    !marketConnecting &&

    !reconnectTimer &&

    state.ready

  ) {

    connectMarketWebSocket();

  }

}

// ---------- START LIVE MARKET FEED ----------

function startMarketWebSocket() {

  if (liveTimer) return;

  reconnectAllowed = true;

  connectMarketWebSocket();

  liveTimer = setInterval(

    monitorMarketWebSocket,

    LIVE_CONFIG.MONITOR_INTERVAL

  );

  liveTimer.unref();

  console.log(

    '[MARKET WS MONITOR STARTED]'

  );

}

// ---------- SAFE WEBSOCKET SHUTDOWN ----------

function stopMarketWebSocket() {

  reconnectAllowed = false;

  marketConnectionGeneration++;

  if (liveTimer) {

    clearInterval(liveTimer);

    liveTimer = null;

  }

  if (reconnectTimer) {

    clearTimeout(reconnectTimer);

    reconnectTimer = null;

  }

  const socket = marketWS;

  marketWS = null;

  if (socket) {

    try {

      socket.terminate();

    } catch (error) {

      console.error(

        '[WS SHUTDOWN ERROR]',

        safeMarketError(error)

      );

    }

  }

  clearLiveQuoteCache();

  liveFeedStatus = 'STOPPED';

  console.log(

    '[MARKET WS SAFE SHUTDOWN]'

  );

}

// ---------- PART 7A LOGS ----------

console.log('[UPSTOX V3 WEBSOCKET READY]');

console.log('[PROTOBUF LTPC DECODER READY]');

console.log('[LOW MEMORY WEBSOCKET MODE]');

console.log('[SECURE WSS CONNECTION READY]');

console.log('[DUPLICATE CONNECTION PROTECTION]');

console.log('[AUTO RECONNECT READY]');

console.log('[HEARTBEAT MONITOR READY]');

console.log('[STALE LIVE CACHE PROTECTION]');

console.log('[WEBSOCKET SAFE SHUTDOWN READY]');

console.log('[MAX OPTION TRACKING 40]');

console.log('[AUTO ORDER DISABLED]');

// ========== PART 7B START ==========

// ---------- LIVE TIMESTAMP VALIDATION ----------

function normalizeLiveTimestamp(value) {

  const time = Number(value);

  if (

    !Number.isFinite(time) ||

    time <= 0

  ) return null;

  const timestamp = time < 1e12

    ? time * 1000

    : time;

  if (timestamp > Date.now() + 5000) {

    return null;

  }

  return timestamp;

}

// ---------- LIVE MARKET DATA RECEIVER ----------

function processLiveMarketData(buffer) {

  try {

    const decoded = liveProto.decode(buffer);

    const message = liveProto.toObject(

      decoded,

      { longs: Number }

    );

    const now = Date.now();

    let validQuotes = 0;

    // ---------- FEED PROCESSING ----------

    for (const [key, feed] of

      Object.entries(message.feeds || {})

    ) {

      if (!subscribedKeys.has(key)) {

        continue;

      }

      const ltpc = feed.ltpc;

      if (!ltpc) continue;

      // ---------- LIVE PRICE ----------

      const price = optionNumber(

        ltpc.ltp

      );

      if (

        !Number.isFinite(price) ||

        price <= 0

      ) continue;

      // ---------- TRADE TIMESTAMP ----------

      const tradeTime =

        normalizeLiveTimestamp(ltpc.ltt);

      if (!tradeTime) continue;

      const isIndex = INDEX_KEYS.has(key);

      const cache = isIndex

        ? state.livePrices

        : state.optionPrices;

      const oldQuote = cache.get(key);

      // ---------- OLD TICK PROTECTION ----------

      if (

        oldQuote?.tradeTime &&

        tradeTime < oldQuote.tradeTime

      ) continue;

      // ---------- PREVIOUS CLOSE ----------

      const rawClose = optionNumber(

        ltpc.cp

      );

      let previousClose = null;

      if (

        Number.isFinite(rawClose) &&

        rawClose > 0

      ) {

        previousClose = rawClose;

      } else if (

        oldQuote?.previousClose > 0 &&

        istDate(new Date(oldQuote.tradeTime))

          === istDate(new Date(tradeTime))

      ) {

        previousClose =

          oldQuote.previousClose;

      }

      // ---------- CHANGE POINTS ----------

      const change = previousClose !== null

        ? round2(price - previousClose)

        : null;

      // ---------- CHANGE PERCENTAGE ----------

      const changePct = previousClose !== null

        ? round2(

            (price - previousClose) /

            previousClose * 100

          )

        : null;

      // ---------- EXCHANGE FEED TIME ----------

      const feedTime =

        normalizeLiveTimestamp(

          message.currentTs

        );

      // ---------- LIVE QUOTE DATA ----------

      const quote = {

        instrumentKey: key,

        price,

        ltp: price,

        previousClose,

        change,

        changePoints: change,

        changePct,

        changePercent: changePct,

        tradeTime,

        feedTime,

        receivedAt: now,

        updatedAt:

          new Date(now).toISOString(),

        dataSource: 'UPSTOX_WEBSOCKET'

      };

      // ---------- INDEX LIVE PRICE ----------

      if (isIndex) {

        state.livePrices.set(key, {

          ...quote,

          symbol: INDEX_KEYS.get(key)

        });

      } else {

        // ---------- OPTION LIVE PRICE ----------

        state.optionPrices.set(

          key,

          quote

        );

      }

      validQuotes++;

    }

    // ---------- VALID FEED RECOVERY ----------

    if (validQuotes > 0) {

      lastMarketDataTime = now;

      reconnectDelay =

        LIVE_CONFIG.RECONNECT_MIN;

      liveFeedStatus = 'CONNECTED';

    }

    // ---------- LOW MEMORY PROTECTION ----------

    trimMap(

      state.livePrices,

      4

    );

    trimMap(

      state.optionPrices,

      LIVE_CONFIG.MAX_OPTION_TRACKING

    );

  } catch (error) {

    console.error(

      '[LIVE PROTOBUF ERROR]',

      safeMarketError(error)

    );

  }

}

// ---------- LIVE QUOTE FRESHNESS ----------

function isLiveQuoteFresh(quote) {

  if (

    !quote ||

    liveFeedStatus !== 'CONNECTED' ||

    !marketWS ||

    marketWS.readyState !== WebSocket.OPEN

  ) return false;

  if (

    !Number.isFinite(quote.receivedAt) ||

    !Number.isFinite(quote.tradeTime)

  ) return false;

  const now = Date.now();

  const receivedAge =

    now - quote.receivedAt;

  const tradeAge =

    now - quote.tradeTime;

  // ---------- STALE DATA PROTECTION ----------

  return (

    receivedAge >= 0 &&

    receivedAge <= LIVE_CONFIG.STALE_MS &&

    tradeAge >= -5000 &&

    tradeAge <= LIVE_CONFIG.STALE_MS

  );

}

// ---------- LIVE MARKET SESSION ----------

function getLiveSessionStatus() {

  const weekday = new Intl.DateTimeFormat(

    'en-US',

    {

      timeZone: 'Asia/Kolkata',

      weekday: 'short'

    }

  ).format(new Date());

  if (

    weekday === 'Sat' ||

    weekday === 'Sun'

  ) return 'CLOSED';

  const t = getCandleMarketTime();

  const minutes =

    t.hour * 60 + t.minute;

  if (minutes < 555) {

    return 'PRE_MARKET';

  }

  if (minutes >= 930) {

    return 'CLOSED';

  }

  return 'MARKET_HOURS';

}

// ---------- LIVE INDEX DASHBOARD ----------

function getLiveIndexPrices() {

  const sessionStatus =

    getLiveSessionStatus();

  return [...INDEX_KEYS.entries()]

    .map(([key, symbol]) => {

      const quote =

        state.livePrices.get(key);

      const confirmation =

        state.indexConfirmation.get(symbol);

      const advanced =

        confirmation?.v16Protection;

      const fresh =

        isLiveQuoteFresh(quote) &&

        sessionStatus === 'MARKET_HOURS';

      const confirmationFresh = Boolean(

        confirmation?.dataAvailable &&

        isFreshCandle({

          time: confirmation.candleTime

        })

      );

      // ---------- QUOTE STATUS ----------

      let quoteStatus = 'WAITING';

      if (sessionStatus === 'CLOSED') {

        quoteStatus = 'MARKET_CLOSED';

      } else if (

        sessionStatus === 'PRE_MARKET'

      ) {

        quoteStatus = 'PRE_MARKET';

      } else if (fresh) {

        quoteStatus = 'LIVE';

      } else if (quote) {

        quoteStatus = 'STALE';

      }

      // ---------- DASHBOARD OUTPUT ----------

      return {

        symbol,

        instrumentKey: key,

        // ---------- LIVE PRICE ----------

        price: quote?.price ?? null,

        ltp: quote?.ltp ?? null,

        previousClose:

          quote?.previousClose ?? null,

        change:

          quote?.change ?? null,

        changePoints:

          quote?.changePoints ?? null,

        changePct:

          quote?.changePct ?? null,

        changePercent:

          quote?.changePercent ?? null,

        // ---------- EMA ----------

        ema9:

          confirmation?.ema9 ?? null,

        ema15:

          confirmation?.ema15 ?? null,

        cross:

          confirmation?.cross ?? 'NONE',

        // ---------- FUTURES OI ----------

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

        // ---------- VOLUME ----------

        volume:

          confirmation?.volume ?? null,

        volumeRatio:

          confirmation?.volumeRatio ?? null,

        volumeChange:

          confirmation?.volumeChange ?? null,

        volumeChangePct:

          confirmation?.volumeChangePct ?? null,

        // ---------- OLD 5/5 ----------

        buyCount:

          confirmation?.buyCount ?? null,

        sellCount:

          confirmation?.sellCount ?? null,

        buyConditions:

          confirmation?.buyConditions ?? null,

        sellConditions:

          confirmation?.sellConditions ?? null,

        // ---------- ADVANCED FILTERS ----------

        emaGapPercent:

          advanced?.emaGapPercent ?? null,

        oiStrengthPercent:

          advanced?.oiChangePercent ?? null,

        adx:

          advanced?.adx ?? null,

        vwap:

          advanced?.vwap ?? null,

        futuresPrice:

          advanced?.futuresPrice ?? null,

        // ---------- NEW 4/4 ----------

        advancedBuyCount:

          advanced?.buyAdvancedCount ?? null,

        advancedSellCount:

          advanced?.sellAdvancedCount ?? null,

        // ---------- TOTAL 9/9 ----------

        buyTotalConfirmation:

          advanced?.buyTotalConfirmation ?? null,

        sellTotalConfirmation:

          advanced?.sellTotalConfirmation ?? null,

        // ---------- SIGNAL STATUS ----------

        trend: confirmationFresh

          ? confirmation?.trend || 'WAIT'

          : 'WAIT',

        signal: confirmationFresh

          ? confirmation?.signal || 'WAIT'

          : 'WAIT',

        action: confirmationFresh

          ? confirmation?.action ?? null

          : null,

        signalQuality:

          confirmation?.signalQuality ?? 'WAIT',

        marketBuildup:

          confirmation?.marketBuildup ?? null,

        tradeReady: Boolean(

          fresh &&

          confirmationFresh &&

          confirmation?.tradeReady

        ),

        // ---------- SHADOW MODE ----------

        shadowMode:

          CONFIG.V16_SHADOW_MODE,

        protectionEnabled:

          CONFIG.V16_PROTECTION_ENABLED,

        // ---------- DATA FRESHNESS ----------

        live: fresh,

        stale: !fresh,

        quoteStatus,

        confirmationFresh,

        sessionStatus,

        candleTime:

          confirmation?.candleTime ?? null,

        tradeTime:

          quote?.tradeTime ?? null,

        feedTime:

          quote?.feedTime ?? null,

        updatedAt:

          quote?.updatedAt ?? null,

        quoteAgeSeconds: quote

          ? Math.max(

              0,

              Math.floor(

                (Date.now() - quote.tradeTime)

                / 1000

              )

            )

          : null,

        confirmationUpdatedAt:

          confirmation?.updatedAt ?? null,

        // ---------- SOURCE ----------

        dataSource: 'UPSTOX',

        priceSource: 'WEBSOCKET',

        confirmationTimeframe: '5min',

        refreshInterval:

          CONFIG.LIVE_REFRESH_MS,

        autoOrder: false,

        manualTradeOnly: true

      };

    });

}

// ---------- LIVE FEED STATUS ----------

function getLiveFeedStatus() {

  return {

    status: liveFeedStatus,

    connected: Boolean(

      marketWS &&

      marketWS.readyState === WebSocket.OPEN

    ),

    indexesTracked:

      state.livePrices.size,

    optionsTracked:

      state.optionPrices.size,

    subscriptions:

      subscribedKeys.size,

    lastMarketDataTime:

      lastMarketDataTime > 0

        ? new Date(

            lastMarketDataTime

          ).toISOString()

        : null,

    lastSocketActivity:

      lastSocketActivity > 0

        ? new Date(

            lastSocketActivity

          ).toISOString()

        : null,

    reconnectPending:

      Boolean(reconnectTimer),

    refreshInterval:

      CONFIG.LIVE_REFRESH_MS,

    staleThreshold:

      LIVE_CONFIG.STALE_MS,

    sessionStatus:

      getLiveSessionStatus(),

    dataSource: 'UPSTOX',

    serverTime:

      new Date().toISOString()

  };

}

// ---------- PART 7B LOGS ----------

console.log('[LIVE INDEX PRICE ENGINE READY]');

console.log('[NIFTY LIVE PRICE READY]');

console.log('[BANKNIFTY LIVE PRICE READY]');

console.log('[FINNIFTY LIVE PRICE READY]');

console.log('[SENSEX LIVE PRICE READY]');

console.log('[LIVE CHANGE POINTS READY]');

console.log('[LIVE CHANGE PERCENTAGE READY]');

console.log('[PREVIOUS CLOSE DATA READY]');

console.log('[LIVE TRADE TIMESTAMP READY]');

console.log('[OLD TICK REJECTION READY]');

console.log('[15 SECOND STALE PROTECTION]');

console.log('[LIVE FEED STATUS READY]');

console.log('[1000 MS DASHBOARD REFRESH CONFIG]');

console.log('[5 MINUTE CONFIRMATION SEPARATE]');

console.log('[V16 ADVANCED DASHBOARD DATA READY]');

console.log('[LOW RAM LIVE CACHE READY]');

console.log('[LIVE UPSTOX DATA ONLY]');

// ========== PART 7C START ==========

// ---------- ACTIVE SIGNAL VALIDATION ----------

function isTrackableSignal(signal) {

  if (!signal) return false;

  const alert = signal.alert || signal;

  if (!alert.optionInstrumentKey) {

    return false;

  }

  if (!alert.alertTime) return false;

  const alertTime = Date.parse(

    alert.alertTime

  );

  if (!Number.isFinite(alertTime)) {

    return false;

  }

  const today = istDate();

  if (

    istDate(new Date(alertTime))

      !== today

  ) return false;

  // ---------- EXPIRY VALIDATION ----------

  const expiry = expiryOf(alert.expiry);

  if (

    !expiry ||

    expiry < today

  ) return false;

  // ---------- CLOSED SIGNAL PROTECTION ----------

  if (

    alert.pnlLocked === true ||

    alert.finalPnlLocked === true ||

    alert.closed === true

  ) return false;

  const status = String(

    alert.tradeStatus ||

    alert.monitorStatus ||

    ''

  ).toUpperCase();

  const closedStatuses = [

    'CLOSED',

    'SL_EXIT',

    'TARGET_EXIT',

    'TARGET2_EXIT',

    'MANUAL_EXIT',

    'EXPIRED'

  ];

  if (closedStatuses.includes(status)) {

    return false;

  }

  return true;

}

// ---------- TRACK ACTIVE OPTION CONTRACTS ----------

function getTrackedOptionKeys() {

  const keys = new Set();

  for (const signal of state.signals) {

    if (!isTrackableSignal(signal)) {

      continue;

    }

    const alert = signal.alert || signal;

    const key = alert.optionInstrumentKey;

    keys.add(key);

    if (

      keys.size >=

      LIVE_CONFIG.MAX_OPTION_TRACKING

    ) break;

  }

  return [...keys];

}

// ---------- FOUR INDEX + ACTIVE OPTIONS ----------

function getLiveKeys() {

  const indexKeys = [

    ...INDEX_KEYS.keys()

  ];

  const optionKeys =

    getTrackedOptionKeys();

  return [

    ...new Set([

      ...indexKeys,

      ...optionKeys

    ])

  ];

}

// ---------- SEND WEBSOCKET SUBSCRIPTION ----------

function sendLiveSubscription(

  method,

  keys

) {

  if (

    !marketWS ||

    marketWS.readyState !== WebSocket.OPEN ||

    !Array.isArray(keys) ||

    keys.length === 0

  ) return false;

  if (

    method !== 'sub' &&

    method !== 'unsub'

  ) return false;

  const socket = marketWS;

  const instrumentKeys = [

    ...new Set(keys)

  ].filter(key =>

    typeof key === 'string' &&

    key.length > 0

  );

  if (!instrumentKeys.length) {

    return false;

  }

  // ---------- SEND BUFFER PROTECTION ----------

  if (socket.bufferedAmount > 262144) {

    console.warn(

      '[WS SEND BUFFER LIMIT]'

    );

    socket.terminate();

    return false;

  }

  // ---------- UPSTOX LTPC MESSAGE ----------

  const message = {

    guid: crypto.randomUUID(),

    method,

    data: {

      mode: 'ltpc',

      instrumentKeys

    }

  };

  try {

    socket.send(

      Buffer.from(

        JSON.stringify(message)

      ),

      { binary: true },

      error => {

        if (!error) return;

        console.error(

          '[LIVE SUBSCRIPTION SEND ERROR]',

          safeMarketError(error)

        );

        if (marketWS === socket) {

          socket.terminate();

        }

      }

    );

    return true;

  } catch (error) {

    console.error(

      '[LIVE SUBSCRIPTION ERROR]',

      safeMarketError(error)

    );

    if (marketWS === socket) {

      socket.terminate();

    }

    return false;

  }

}

// ---------- AUTOMATIC SUBSCRIPTION SYNC ----------

function syncLiveSubscriptions() {

  if (

    !marketWS ||

    marketWS.readyState !== WebSocket.OPEN

  ) return false;

  const wanted = new Set(

    getLiveKeys()

  );

  // ---------- REMOVE OLD CONTRACTS ----------

  const removed = [

    ...subscribedKeys

  ].filter(key =>

    !wanted.has(key)

  );

  // ---------- ADD NEW CONTRACTS ----------

  const added = [

    ...wanted

  ].filter(key =>

    !subscribedKeys.has(key)

  );

  // ---------- AUTOMATIC UNSUBSCRIBE ----------

  if (removed.length > 0) {

    const success =

      sendLiveSubscription(

        'unsub',

        removed

      );

    if (!success) return false;

    for (const key of removed) {

      subscribedKeys.delete(key);

      state.optionPrices.delete(key);

      state.livePrices.delete(key);

    }

    console.log(

      '[LIVE UNSUBSCRIBED]',

      removed.length

    );

  }

  // ---------- AUTOMATIC SUBSCRIBE ----------

  if (added.length > 0) {

    const success =

      sendLiveSubscription(

        'sub',

        added

      );

    if (!success) return false;

    for (const key of added) {

      subscribedKeys.add(key);

    }

    console.log(

      '[LIVE SUBSCRIBED]',

      added.length

    );

  }

  // ---------- LOW MEMORY CLEANUP ----------

  for (const key of state.optionPrices.keys()) {

    if (!wanted.has(key)) {

      state.optionPrices.delete(key);

    }

  }

  trimMap(

    state.livePrices,

    4

  );

  trimMap(

    state.optionPrices,

    LIVE_CONFIG.MAX_OPTION_TRACKING

  );

  // ---------- SUBSCRIPTION SUMMARY ----------

  if (

    added.length > 0 ||

    removed.length > 0

  ) {

    console.log(

      '[LIVE SUBSCRIPTIONS]',

      JSON.stringify({

        total: subscribedKeys.size,

        indexes: [

          ...subscribedKeys

        ].filter(key =>

          INDEX_KEYS.has(key)

        ).length,

        options: [

          ...subscribedKeys

        ].filter(key =>

          !INDEX_KEYS.has(key)

        ).length,

        maximumOptions:

          LIVE_CONFIG.MAX_OPTION_TRACKING

      })

    );

  }

  return true;

}

// ---------- LIVE OPTION QUOTE ----------

function getLiveOptionQuote(

  instrumentKey

) {

  if (!instrumentKey) return null;

  const quote =

    state.optionPrices.get(

      instrumentKey

    );

  if (!quote) return null;

  const fresh =

    isLiveQuoteFresh(quote) &&

    getLiveSessionStatus() === 'MARKET_HOURS';

  return {

    ...quote,

    live: fresh,

    stale: !fresh,

    quoteStatus: fresh

      ? 'LIVE'

      : 'STALE',

    quoteAgeSeconds:

      Math.max(

        0,

        Math.floor(

          (Date.now() - quote.tradeTime)

          / 1000

        )

      )

  };

}

// ---------- FRESH OPTION LTP ONLY ----------

function getLiveOptionLTP(

  instrumentKey

) {

  const quote = getLiveOptionQuote(

    instrumentKey

  );

  if (

    !quote ||

    !quote.live ||

    !Number.isFinite(quote.ltp) ||

    quote.ltp <= 0

  ) return null;

  return quote.ltp;

}

// ---------- LIVE OPTION DASHBOARD ----------

function getLiveOptionPrices() {

  const activeKeys =

    getTrackedOptionKeys();

  const sessionStatus =

    getLiveSessionStatus();

  return activeKeys.map(key => {

    const quote =

      getLiveOptionQuote(key);

    const subscribed =

      subscribedKeys.has(key);

    let quoteStatus = 'WAITING';

    if (sessionStatus === 'CLOSED') {

      quoteStatus = 'MARKET_CLOSED';

    } else if (

      sessionStatus === 'PRE_MARKET'

    ) {

      quoteStatus = 'PRE_MARKET';

    } else if (!subscribed) {

      quoteStatus = 'NOT_SUBSCRIBED';

    } else if (quote?.live) {

      quoteStatus = 'LIVE';

    } else if (quote) {

      quoteStatus = 'STALE';

    }

    return {

      instrumentKey: key,

      price: quote?.price ?? null,

      ltp: quote?.ltp ?? null,

      optionLTP: quote?.ltp ?? null,

      previousClose:

        quote?.previousClose ?? null,

      changePoints:

        quote?.changePoints ?? null,

      changePercent:

        quote?.changePercent ?? null,

      subscribed,

      live: quote?.live === true,

      stale: quote?.live !== true,

      quoteStatus,

      sessionStatus,

      tradeTime:

        quote?.tradeTime ?? null,

      feedTime:

        quote?.feedTime ?? null,

      updatedAt:

        quote?.updatedAt ?? null,

      quoteAgeSeconds:

        quote?.quoteAgeSeconds ?? null,

      dataSource: 'UPSTOX_WEBSOCKET'

    };

  });

}

// ---------- SUBSCRIPTION MONITOR STATE ----------

let subscriptionMonitorTimer = null;

// ---------- PERIODIC SUBSCRIPTION MONITOR ----------

function startSubscriptionMonitor() {

  if (subscriptionMonitorTimer) {

    return;

  }

  subscriptionMonitorTimer = setInterval(

    () => {

      if (!reconnectAllowed) return;

      if (

        !marketWS ||

        marketWS.readyState !== WebSocket.OPEN

      ) return;

      try {

        syncLiveSubscriptions();

      } catch (error) {

        console.error(

          '[SUBSCRIPTION MONITOR ERROR]',

          safeMarketError(error)

        );

      }

    },

    5000

  );

  subscriptionMonitorTimer.unref();

  console.log(

    '[SUBSCRIPTION MONITOR STARTED]'

  );

}

// ---------- STOP SUBSCRIPTION MONITOR ----------

function stopSubscriptionMonitor() {

  if (subscriptionMonitorTimer) {

    clearInterval(

      subscriptionMonitorTimer

    );

    subscriptionMonitorTimer = null;

  }

  console.log(

    '[SUBSCRIPTION MONITOR STOPPED]'

  );

}

// ---------- START COMPLETE LIVE ENGINE ----------

function startLiveMarketEngine() {

  startMarketWebSocket();

  startSubscriptionMonitor();

  console.log(

    '[LIVE MARKET ENGINE STARTED]'

  );

}

// ---------- STOP COMPLETE LIVE ENGINE ----------

function stopLiveMarketEngine() {

  stopSubscriptionMonitor();

  stopMarketWebSocket();

  console.log(

    '[LIVE MARKET ENGINE STOPPED]'

  );

}

// ---------- PART 7C LOGS ----------

console.log('[LIVE OPTION LTP ENGINE READY]');

console.log('[AUTOMATIC SUBSCRIPTION READY]');

console.log('[AUTOMATIC UNSUBSCRIPTION READY]');

console.log('[RECONNECT RESUBSCRIPTION READY]');

console.log('[FOUR INDEX TRACKING READY]');

console.log('[MAX OPTION TRACKING 40]');

console.log('[MAX TOTAL TRACKING 44]');

console.log('[DUPLICATE SUBSCRIPTION PROTECTION]');

console.log('[EXPIRED OPTION REMOVAL READY]');

console.log('[CLOSED SIGNAL REMOVAL READY]');

console.log('[STALE OPTION LTP PROTECTION]');

console.log('[WS SEND BUFFER PROTECTION]');

console.log('[LOW RAM LIVE CACHE PROTECTION]');

console.log('[SUBSCRIPTION MONITOR READY]');

console.log('[LIVE MARKET SAFE SHUTDOWN READY]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ========== PART 8A START ==========

// ---------- MONITOR CONFIGURATION ----------

const MONITOR_CONFIG = {

  INTERVAL_MS: 1000,

  MAX_RECORDS: 200,

  MIN_HOLD_CONFIRMATION: 3,

  EARLY_EXIT_CONFIRMATION: 2,

  LOG_STATUS_CHANGE_ONLY: true

};

// ---------- MONITOR STATE ----------

const optionTracking = new Map();

let optionMonitorTimer = null;

// ---------- SIGNAL TRACKING KEY ----------

function getOptionTrackingKey(alert) {

  if (

    !alert?.optionInstrumentKey ||

    !alert?.alertTime

  ) return null;

  return [

    alert.optionInstrumentKey,

    alert.alertTime,

    alert.action

  ].join('|');

}

// ---------- CREATE TRACKING RECORD ----------

function createOptionTracking(alert) {

  const key = getOptionTrackingKey(

    alert

  );

  if (!key) return null;

  const existing =

    optionTracking.get(key);

  if (existing) return existing;

  // ---------- TRACKING LIMIT ----------

  if (

    optionTracking.size >=

    MONITOR_CONFIG.MAX_RECORDS

  ) {

    for (const [oldKey, record] of

      optionTracking

    ) {

      if (record.closed) {

        optionTracking.delete(oldKey);

        break;

      }

    }

  }

  if (

    optionTracking.size >=

    MONITOR_CONFIG.MAX_RECORDS

  ) {

    console.warn(

      '[TRACKING CAPACITY REACHED]'

    );

    return null;

  }

  // ---------- INITIAL RECORD ----------

  const tracking = {

    key,

    symbol: alert.symbol,

    marketType: alert.marketType,

    instrumentKey:

      alert.optionInstrumentKey,

    action: alert.action,

    strike: alert.strike,

    expiry: alert.expiry,

    alertTime: alert.alertTime,

    status: 'WAIT',

    reason: 'WAITING_FOR_LIVE_DATA',

    closed: false,

    pnlLocked: false,

    finalPnlLocked: false,

    target1Hit: false,

    target2Hit: false,

    stopLossHit: false,

    earlyExitWarning: false,

    latestPrice: null,

    pnlPoints: null,

    pnlPerLot: null,

    pnlPercent: null,

    highestProfit: null,

    highestLoss: null,

    target1Time: null,

    target2Time: null,

    stopLossTime: null,

    exitPrice: null,

    exitTime: null,

    exitPnL: null,

    currentConfirmation: null,

    advancedConfirmation: null,

    lastCandleTime: null,

    lastUpdatedAt: null,

    createdAt:

      new Date().toISOString(),

    pnlEstimated: true,

    actualFillConfirmed: false,

    manualTradeOnly: true,

    autoOrder: false

  };

  optionTracking.set(

    key,

    tracking

  );

  console.log(

    '[SIGNAL MONITOR CREATED]',

    alert.symbol,

    alert.action,

    alert.strike

  );

  return tracking;

}

// ---------- GET SIGNAL DIRECTION ----------

function getAlertDirection(alert) {

  const action = String(

    alert.action || ''

  )

    .toUpperCase()

    .trim()

    .replace(/\s+/g, ' ');

  if (

    action === 'SELL PE' ||

    action === 'PE SELL' ||

    action === 'BUY CE' ||

    action === 'CE BUY'

  ) return 'UP';

  if (

    action === 'SELL CE' ||

    action === 'CE SELL' ||

    action === 'BUY PE' ||

    action === 'PE BUY'

  ) return 'DOWN';

  return null;

}

// ---------- GET LATEST CONFIRMATION ----------

function getMonitoringConfirmation(

  alert

) {

  const isIndex =

    alert.marketType === 'INDEX';

  const isStock =

    alert.marketType === 'STOCK';

  if (!isIndex && !isStock) {

    return null;

  }

  const map = isIndex

    ? state.indexConfirmation

    : state.stockConfirmation;

  const data = map.get(

    alert.symbol

  );

  if (

    !data ||

    data.dataAvailable !== true ||

    !data.candleTime

  ) return null;

  // ---------- FRESH CANDLE REQUIRED ----------

  if (

    !isFreshCandle({

      time: data.candleTime

    })

  ) return null;

  // ---------- SIGNAL DIRECTION ----------

  const direction =

    getAlertDirection(alert);

  if (!direction) return null;

  const isBullish =

    direction === 'UP';

  // ---------- CURRENT BASE CONDITIONS ----------

  const conditions = isBullish

    ? data.buyConditions

    : data.sellConditions;

  if (!conditions) return null;

  // ---------- CONTINUATION CONFIRMATION ----------

  // EMA cross is an entry condition.
  // HOLD uses the continuing EMA trend.

  const continuationChecks = {

    emaTrend: isBullish

      ? data.bullishTrend === true

      : data.bearishTrend === true,

    priceDirection: isBullish

      ? conditions.priceIncrease === true

      : conditions.priceDecrease === true,

    volumeIncrease:

      conditions.volumeIncrease === true,

    oiIncrease:

      conditions.oiIncrease === true,

    candleDirection: isBullish

      ? conditions.bullishCandle === true

      : conditions.bearishCandle === true

  };

  const currentCount =

    Object.values(

      continuationChecks

    ).filter(Boolean).length;

  // ---------- OPPOSITE CONFIRMATION ----------

  const oppositeCount = isBullish

    ? data.sellCount

    : data.buyCount;

  // ---------- ADVANCED CONFIRMATION ----------

  const advanced =

    data.v16Protection;

  const advancedCount = isBullish

    ? advanced?.buyAdvancedCount

    : advanced?.sellAdvancedCount;

  const advancedRequired = isBullish

    ? advanced?.buyAdvancedRequired

    : advanced?.sellAdvancedRequired;

  return {

    direction,

    currentCount,

    oppositeCount:

      Number.isFinite(oppositeCount)

        ? oppositeCount : null,

    continuationChecks,

    advancedCount:

      Number.isFinite(advancedCount)

        ? advancedCount : null,

    advancedRequired:

      Number.isFinite(advancedRequired)

        ? advancedRequired : null,

    trend: data.trend,

    cross: data.cross,

    ema9: data.ema9,

    ema15: data.ema15,

    price: data.price,

    volumeRatio: data.volumeRatio,

    oiChangePct: data.oiChangePct,

    adx: advanced?.adx ?? null,

    vwap: advanced?.vwap ?? null,

    candleTime: data.candleTime,

    updatedAt: data.updatedAt,

    fresh: true

  };

}

// ---------- UPDATE MONITOR STATUS ----------

function setMonitorStatus(

  alert,

  tracking,

  status,

  reason

) {

  if (

    !tracking ||

    tracking.closed ||

    tracking.pnlLocked

  ) return tracking;

  const previousStatus =

    tracking.status;

  const previousReason =

    tracking.reason;

  tracking.status = status;

  tracking.reason = reason;

  tracking.lastUpdatedAt =

    new Date().toISOString();

  alert.monitorStatus = status;

  alert.tradeStatus = status;

  if (

    previousStatus !== status ||

    previousReason !== reason

  ) {

    console.log(

      '[SIGNAL MONITOR STATUS]',

      JSON.stringify({

        symbol: alert.symbol,

        strike: alert.strike,

        action: alert.action,

        previousStatus,

        status,

        reason,

        confirmation:

          tracking.currentConfirmation

      })

    );

  }

  return tracking;

}

// ---------- HOLD WAIT ENGINE ----------

function evaluateHoldWait(

  alert,

  tracking

) {

  if (

    !tracking ||

    tracking.closed ||

    tracking.pnlLocked

  ) return tracking;

  // ---------- MARKET SESSION ----------

  if (

    getLiveSessionStatus()

      !== 'MARKET_HOURS'

  ) {

    return setMonitorStatus(

      alert,

      tracking,

      'WAIT',

      'OUTSIDE_MARKET_HOURS'

    );

  }

  // ---------- LIVE OPTION PRICE ----------

  const ltp = getLiveOptionLTP(

    alert.optionInstrumentKey

  );

  if (

    !Number.isFinite(ltp) ||

    ltp <= 0

  ) {

    tracking.latestPrice = null;

    return setMonitorStatus(

      alert,

      tracking,

      'WAIT',

      'LIVE_OPTION_DATA_UNAVAILABLE'

    );

  }

  tracking.latestPrice = ltp;

  // ---------- CURRENT CONFIRMATION ----------

  const confirmation =

    getMonitoringConfirmation(

      alert

    );

  if (!confirmation) {

    tracking.currentConfirmation = null;

    tracking.advancedConfirmation = null;

    return setMonitorStatus(

      alert,

      tracking,

      'WAIT',

      'FRESH_CONFIRMATION_UNAVAILABLE'

    );

  }

  tracking.currentConfirmation =

    confirmation.currentCount;

  tracking.advancedConfirmation =

    confirmation.advancedCount;

  tracking.lastCandleTime =

    confirmation.candleTime;

  tracking.confirmationData =

    confirmation;

  // ---------- HOLD CONFIRMATION ----------

  if (

    CONFIG.HOLD_STATUS_ENABLED &&

    confirmation.currentCount >=

      MONITOR_CONFIG.MIN_HOLD_CONFIRMATION &&

    confirmation.continuationChecks

      .emaTrend

  ) {

    return setMonitorStatus(

      alert,

      tracking,

      'HOLD',

      'CONTINUATION_CONFIRMED'

    );

  }

  // ---------- WEAK CONFIRMATION ----------

  return setMonitorStatus(

    alert,

    tracking,

    'WAIT',

    'CONTINUATION_WEAK'

  );

}

// ---------- MONITOR DASHBOARD DATA ----------

function getSignalMonitorData(alert) {

  const key =

    getOptionTrackingKey(alert);

  const tracking = key

    ? optionTracking.get(key)

    : null;

  if (!tracking) {

    return {

      monitorStatus: 'WAIT',

      monitorReason:

        'MONITOR_NOT_INITIALIZED',

      currentConfirmation: null,

      advancedConfirmation: null,

      trackingClosed: false

    };

  }

  return {

    monitorStatus:

      tracking.status,

    monitorReason:

      tracking.reason,

    currentConfirmation:

      tracking.currentConfirmation,

    advancedConfirmation:

      tracking.advancedConfirmation,

    continuationConfirmation:

      tracking.currentConfirmation !== null

        ? `${tracking.currentConfirmation}/5`

        : null,

    monitorCandleTime:

      tracking.lastCandleTime,

    monitorUpdatedAt:

      tracking.lastUpdatedAt,

    earlyExitWarning:

      tracking.earlyExitWarning,

    trackingClosed:

      tracking.closed,

    pnlLocked:

      tracking.pnlLocked,

    pnlEstimated: true,

    manualTradeOnly: true,

    autoOrder: false

  };

}

// ---------- PART 8A LOGS ----------

console.log('[CONTINUOUS MONITOR ENGINE READY]');

console.log('[SIGNAL TRACKING MAP READY]');

console.log('[HOLD STATUS READY]');

console.log('[WAIT STATUS READY]');

console.log('[CONTINUATION EMA TREND READY]');

console.log('[CURRENT 5 CONDITION MONITOR READY]');

console.log('[ADVANCED CONFIRMATION MONITOR READY]');

console.log('[FRESH CANDLE MONITOR READY]');

console.log('[STALE OPTION PRICE PROTECTION]');

console.log('[DUPLICATE TRACKING PROTECTION]');

console.log('[MAX TRACKING RECORDS 200]');

console.log('[STATUS CHANGE LOG PROTECTION]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ========== PART 8B START ==========

// ---------- EARLY EXIT CONFIGURATION ----------

const EARLY_EXIT_CONFIG = {

  MIN_OPPOSITE_CONFIRMATION: 4,

  MIN_WARNING_CONDITIONS: 2,

  EMA_REVERSAL_ENABLED: true,

  OI_WEAKNESS_ENABLED: true,

  VWAP_REVERSAL_ENABLED: true,

  OPPOSITE_SIGNAL_ENABLED: true

};

// ---------- EARLY EXIT CONFIRMATION ----------

function getEarlyExitConfirmation(alert) {

  const confirmation =

    getMonitoringConfirmation(alert);

  if (!confirmation) return null;

  const isBullish =

    confirmation.direction === 'UP';

  const map = alert.marketType === 'INDEX'

    ? state.indexConfirmation

    : state.stockConfirmation;

  const data = map.get(alert.symbol);

  if (!data) return null;

  // ---------- EMA REVERSAL ----------

  const ema9 = confirmation.ema9;

  const ema15 = confirmation.ema15;

  const emaAvailable =

    Number.isFinite(ema9) &&

    Number.isFinite(ema15);

  const emaReversal =

    emaAvailable &&

    (

      isBullish

        ? ema9 < ema15

        : ema9 > ema15

    );

  // ---------- PRICE REVERSAL ----------

  const priceReversal = isBullish

    ? data.priceDecrease === true

    : data.priceIncrease === true;

  // ---------- OI WEAKNESS ----------

  const oiChange =

    confirmation.oiChangePct;

  const oiAvailable =

    Number.isFinite(oiChange);

  const oiWeakness =

    oiAvailable && oiChange <= 0;

  // ---------- VOLUME WEAKNESS ----------

  const volumeRatio =

    confirmation.volumeRatio;

  const volumeAvailable =

    Number.isFinite(volumeRatio);

  const volumeWeakness =

    volumeAvailable &&

    volumeRatio < CONFIG.VOLUME_MULTIPLIER;

  // ---------- VWAP REVERSAL ----------

  const advanced =

    data.v16Protection;

  const vwap = advanced?.vwap;

  const futuresPrice =

    advanced?.futuresPrice;

  const vwapAvailable =

    Number.isFinite(vwap) &&

    Number.isFinite(futuresPrice) &&

    vwap > 0 &&

    futuresPrice > 0;

  const vwapReversal =

    vwapAvailable &&

    (

      isBullish

        ? futuresPrice < vwap

        : futuresPrice > vwap

    );

  // ---------- OPPOSITE SIGNAL ----------

  const oppositeSignal = isBullish

    ? data.originalSignal === 'VERY_STRONG_SELL' ||

      data.signal === 'VERY_STRONG_SELL'

    : data.originalSignal === 'VERY_STRONG_BUY' ||

      data.signal === 'VERY_STRONG_BUY';

  // ---------- OPPOSITE CONFIRMATION ----------

  const oppositeStrong =

    Number.isFinite(

      confirmation.oppositeCount

    ) &&

    confirmation.oppositeCount >=

      EARLY_EXIT_CONFIG

        .MIN_OPPOSITE_CONFIRMATION;

  // ---------- WEAK CONTINUATION ----------

  const weakContinuation =

    confirmation.currentCount <=

      CONFIG.EARLY_EXIT_MAX_CONFIRMATION;

  // ---------- WARNING CONDITIONS ----------

  const warnings = {

    emaReversal:

      EARLY_EXIT_CONFIG.EMA_REVERSAL_ENABLED &&

      emaReversal,

    oiWeakness:

      EARLY_EXIT_CONFIG.OI_WEAKNESS_ENABLED &&

      oiWeakness,

    vwapReversal:

      EARLY_EXIT_CONFIG.VWAP_REVERSAL_ENABLED &&

      vwapReversal,

    priceReversal,

    volumeWeakness

  };

  const warningCount =

    Object.values(warnings)

      .filter(Boolean).length;

  // ---------- EARLY EXIT DECISION ----------

  let earlyExit = false;

  let reason = 'NO_EXIT_WARNING';

  if (

    EARLY_EXIT_CONFIG.OPPOSITE_SIGNAL_ENABLED &&

    oppositeSignal

  ) {

    earlyExit = true;

    reason = 'OPPOSITE_SIGNAL_DETECTED';

  } else if (

    warnings.emaReversal &&

    priceReversal

  ) {

    earlyExit = true;

    reason = 'EMA_PRICE_REVERSAL';

  } else if (

    oppositeStrong &&

    priceReversal

  ) {

    earlyExit = true;

    reason = 'STRONG_OPPOSITE_CONFIRMATION';

  } else if (

    weakContinuation &&

    warningCount >=

      EARLY_EXIT_CONFIG.MIN_WARNING_CONDITIONS

  ) {

    earlyExit = true;

    reason = 'WEAK_CONTINUATION';

  }

  // ---------- FINAL WARNING RESULT ----------

  return {

    earlyExit,

    reason,

    direction: confirmation.direction,

    currentConfirmation:

      confirmation.currentCount,

    oppositeConfirmation:

      confirmation.oppositeCount,

    advancedConfirmation:

      confirmation.advancedCount,

    weakContinuation,

    warningCount,

    warnings,

    emaReversal,

    priceReversal,

    oiWeakness,

    volumeWeakness,

    vwapReversal,

    oppositeSignal,

    oppositeStrong,

    emaAvailable,

    oiAvailable,

    volumeAvailable,

    vwapAvailable,

    ema9,

    ema15,

    vwap: vwap ?? null,

    futuresPrice:

      futuresPrice ?? null,

    oiChangePct: oiChange ?? null,

    volumeRatio: volumeRatio ?? null,

    candleTime:

      confirmation.candleTime,

    checkedAt:

      new Date().toISOString(),

    warningOnly: true,

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ---------- EARLY EXIT MONITOR ----------

function evaluateEarlyExit(

  alert,

  tracking

) {

  if (

    !tracking ||

    tracking.closed ||

    tracking.pnlLocked

  ) return tracking;

  if (!CONFIG.EARLY_EXIT_ENABLED) {

    tracking.earlyExitWarning = false;

    tracking.earlyExitData = null;

    return tracking;

  }

  // ---------- MARKET HOURS PROTECTION ----------

  if (

    getLiveSessionStatus()

      !== 'MARKET_HOURS'

  ) return tracking;

  // ---------- FRESH OPTION PRICE ----------

  const ltp = getLiveOptionLTP(

    alert.optionInstrumentKey

  );

  if (

    !Number.isFinite(ltp) ||

    ltp <= 0

  ) {

    return setMonitorStatus(

      alert,

      tracking,

      'WAIT',

      'LIVE_OPTION_DATA_UNAVAILABLE'

    );

  }

  // ---------- CURRENT MARKET CONFIRMATION ----------

  const result =

    getEarlyExitConfirmation(alert);

  if (!result) {

    tracking.currentConfirmation = null;

    tracking.advancedConfirmation = null;

    return setMonitorStatus(

      alert,

      tracking,

      'WAIT',

      'FRESH_CONFIRMATION_UNAVAILABLE'

    );

  }

  // ---------- UPDATE WARNING DATA ----------

  const previousWarning =

    tracking.earlyExitWarning === true;

  const previousReason =

    tracking.earlyExitData?.reason;

  tracking.currentConfirmation =

    result.currentConfirmation;

  tracking.advancedConfirmation =

    result.advancedConfirmation;

  tracking.lastCandleTime =

    result.candleTime;

  tracking.earlyExitData = result;

  tracking.earlyExitWarning =

    result.earlyExit;

  // ---------- EARLY EXIT WARNING ----------

  if (result.earlyExit) {

    if (

      !previousWarning ||

      previousReason !== result.reason

    ) {

      tracking.earlyExitTime =

        new Date().toISOString();

      console.warn(

        '[EARLY EXIT WARNING]',

        JSON.stringify({

          symbol: alert.symbol,

          action: alert.action,

          strike: alert.strike,

          ltp,

          reason: result.reason,

          currentConfirmation:

            result.currentConfirmation,

          oppositeConfirmation:

            result.oppositeConfirmation,

          warningCount:

            result.warningCount,

          emaReversal:

            result.emaReversal,

          oiWeakness:

            result.oiWeakness,

          vwapReversal:

            result.vwapReversal,

          candleTime:

            result.candleTime

        })

      );

    }

    return setMonitorStatus(

      alert,

      tracking,

      'EARLY_EXIT',

      result.reason

    );

  }

  // ---------- WARNING RECOVERY ----------

  if (previousWarning) {

    tracking.earlyExitRecoveredAt =

      new Date().toISOString();

    console.log(

      '[EARLY EXIT WARNING CLEARED]',

      alert.symbol,

      alert.strike

    );

  }

  // ---------- NORMAL HOLD WAIT ----------

  return evaluateHoldWait(

    alert,

    tracking

  );

}

// ---------- COMPLETE TECHNICAL MONITOR ----------

function evaluateTechnicalMonitoring(

  alert,

  tracking

) {

  if (

    !CONFIG.CONTINUOUS_MONITORING ||

    !tracking ||

    tracking.closed ||

    tracking.pnlLocked

  ) return tracking;

  // ---------- EARLY EXIT PRIORITY ----------

  if (CONFIG.EARLY_EXIT_ENABLED) {

    return evaluateEarlyExit(

      alert,

      tracking

    );

  }

  // ---------- NORMAL MONITOR ----------

  return evaluateHoldWait(

    alert,

    tracking

  );

}

// ---------- EARLY EXIT DASHBOARD ----------

function getEarlyExitDashboardData(alert) {

  const key =

    getOptionTrackingKey(alert);

  const tracking = key

    ? optionTracking.get(key)

    : null;

  const data =

    tracking?.earlyExitData;

  const fresh = Boolean(

    data?.candleTime &&

    isFreshCandle({

      time: data.candleTime

    }) &&

    getLiveSessionStatus() === 'MARKET_HOURS'

  );

  return {

    earlyExitWarning:

      tracking?.earlyExitWarning === true,

    earlyExitDataFresh: fresh,

    earlyExitReason:

      data?.reason ?? null,

    earlyExitTime:

      tracking?.earlyExitTime ?? null,

    earlyExitRecoveredAt:

      tracking?.earlyExitRecoveredAt ?? null,

    currentConfirmation:

      fresh

        ? data.currentConfirmation

        : null,

    oppositeConfirmation:

      fresh

        ? data.oppositeConfirmation

        : null,

    warningCount:

      fresh

        ? data.warningCount

        : null,

    emaReversal:

      fresh && data.emaAvailable

        ? data.emaReversal

        : null,

    oiWeakness:

      fresh && data.oiAvailable

        ? data.oiWeakness

        : null,

    volumeWeakness:

      fresh && data.volumeAvailable

        ? data.volumeWeakness

        : null,

    vwapReversal:

      fresh && data.vwapAvailable

        ? data.vwapReversal

        : null,

    oppositeSignal:

      fresh

        ? data.oppositeSignal

        : null,

    warningOnly: true,

    actualPositionClosed: false,

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ---------- PART 8B LOGS ----------

console.log('[EARLY EXIT WARNING ENGINE READY]');

console.log('[EMA TREND REVERSAL READY]');

console.log('[PRICE REVERSAL DETECTION READY]');

console.log('[OI WEAKNESS DETECTION READY]');

console.log('[VOLUME WEAKNESS DETECTION READY]');

console.log('[VWAP REVERSAL DETECTION READY]');

console.log('[OPPOSITE SIGNAL DETECTION READY]');

console.log('[OPPOSITE 4/5 WARNING READY]');

console.log('[CONTINUATION 2/5 WARNING READY]');

console.log('[WARNING RECOVERY READY]');

console.log('[DUPLICATE WARNING LOG PROTECTION]');

console.log('[EARLY EXIT DASHBOARD READY]');

console.log('[EARLY EXIT WARNING ONLY]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ========== PART 8C START ==========

// ---------- LIVE PROFIT LOSS ----------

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

    !Number.isInteger(lotSize)

  ) return null;

  const validActions = [

    'SELL CE',

    'SELL PE',

    'BUY CE',

    'BUY PE'

  ];

  if (!validActions.includes(action)) {

    return null;

  }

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

    pnlEstimated: true,

    chargesIncluded: false,

    actualFillConfirmed: false

  };

}

// ---------- OPTION LEVEL VALIDATION ----------

function getMonitoringLevels(alert) {

  const entry = optionNumber(

    alert.optionEntry ?? alert.entry

  );

  const stopLoss = optionNumber(

    alert.optionSL ?? alert.stopLoss

  );

  const target1 = optionNumber(

    alert.optionTarget1 ?? alert.target1

  );

  const target2 = optionNumber(

    alert.optionTarget2 ?? alert.target2

  );

  const lotSize = optionNumber(

    alert.lotSize

  );

  const action = alert.action;

  if (

    ![

      entry,

      stopLoss,

      target1,

      target2,

      lotSize

    ].every(Number.isFinite) ||

    entry <= 0 ||

    stopLoss <= 0 ||

    target1 <= 0 ||

    target2 <= 0 ||

    lotSize <= 0 ||

    !Number.isInteger(lotSize)

  ) return null;

  if (

    ![

      'SELL CE',

      'SELL PE',

      'BUY CE',

      'BUY PE'

    ].includes(action)

  ) return null;

  const isSell =

    action.startsWith('SELL');

  const valid = isSell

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

  if (!valid) return null;

  return {

    entry,

    stopLoss,

    target1,

    target2,

    lotSize,

    action,

    isSell

  };

}

// ---------- SIMULATED EXIT RECORD ----------

function recordMonitoredExit(

  alert,

  tracking,

  status,

  ltp,

  pnl,

  quote

) {

  if (

    tracking.closed ||

    tracking.pnlLocked

  ) return tracking;

  const now = new Date().toISOString();

  setMonitorStatus(

    alert,

    tracking,

    status,

    status

  );

  tracking.closed = true;

  tracking.exitPrice = ltp;

  tracking.exitTime = now;

  tracking.exitPnL = pnl.pnlPerLot;

  tracking.exitTradeTime =

    quote.tradeTime;

  tracking.pnlPoints = pnl.pnlPoints;

  tracking.pnlPerLot = pnl.pnlPerLot;

  tracking.pnlPercent = pnl.pnlPercent;

  tracking.pnlLocked =

    CONFIG.FINAL_PNL_LOCK_ENABLED === true;

  tracking.finalPnlLocked =

    tracking.pnlLocked;

  tracking.earlyExitWarning = false;

  tracking.actualPositionClosed = false;

  tracking.pnlEstimated = true;

  // ---------- ALERT CLOSED STATUS ----------

  alert.closed = true;

  alert.pnlLocked = tracking.pnlLocked;

  alert.finalPnlLocked =

    tracking.finalPnlLocked;

  alert.tradeStatus = status;

  alert.monitorStatus = status;

  alert.exitPrice = ltp;

  alert.exitTime = now;

  alert.exitPnL = pnl.pnlPerLot;

  alert.actualPositionClosed = false;

  alert.pnlEstimated = true;

  console.log(

    '[SIMULATED EXIT RECORDED]',

    JSON.stringify({

      symbol: alert.symbol,

      strike: alert.strike,

      action: alert.action,

      status,

      exitPrice: ltp,

      estimatedPnL: pnl.pnlPerLot,

      pnlLocked: tracking.pnlLocked,

      actualPositionClosed: false

    })

  );

  return tracking;

}

// ---------- LIVE OPTION MONITOR ----------

function updateOptionTracking(alert) {

  if (!alert) return null;

  const tracking =

    createOptionTracking(alert);

  if (!tracking) return null;

  // ---------- DUPLICATE EXIT PROTECTION ----------

  if (

    tracking.closed ||

    tracking.pnlLocked

  ) return tracking;

  // ---------- SESSION PROTECTION ----------

  if (!isTrackableSignal(alert)) {

    return tracking;

  }

  if (

    getLiveSessionStatus()

      !== 'MARKET_HOURS'

  ) {

    return setMonitorStatus(

      alert,

      tracking,

      'WAIT',

      'OUTSIDE_MARKET_HOURS'

    );

  }

  // ---------- FRESH OPTION QUOTE ----------

  const quote = getLiveOptionQuote(

    alert.optionInstrumentKey

  );

  if (

    !quote?.live ||

    !Number.isFinite(quote.ltp) ||

    quote.ltp <= 0 ||

    quote.tradeTime < Date.parse(

      alert.alertTime

    )

  ) {

    tracking.latestPrice = null;

    tracking.pnlPoints = null;

    tracking.pnlPerLot = null;

    tracking.pnlPercent = null;

    return setMonitorStatus(

      alert,

      tracking,

      'WAIT',

      'FRESH_OPTION_PRICE_UNAVAILABLE'

    );

  }

  const ltp = quote.ltp;

  // ---------- OPTION LEVELS ----------

  const levels =

    getMonitoringLevels(alert);

  if (!levels) {

    return setMonitorStatus(

      alert,

      tracking,

      'WAIT',

      'INVALID_OPTION_LEVELS'

    );

  }

  const {

    entry,

    stopLoss,

    target1,

    target2,

    lotSize,

    action,

    isSell

  } = levels;

  // ---------- LIVE PNL ----------

  const pnl = calculateLivePnL(

    entry,

    ltp,

    lotSize,

    action

  );

  if (!pnl) return tracking;

  tracking.latestPrice = ltp;

  tracking.pnlPoints = pnl.pnlPoints;

  tracking.pnlPerLot = pnl.pnlPerLot;

  tracking.pnlPercent = pnl.pnlPercent;

  tracking.lastQuoteTime =

    quote.tradeTime;

  tracking.lastUpdatedAt =

    new Date().toISOString();

  // ---------- HIGHEST PROFIT ----------

  tracking.highestProfit = Math.max(

    tracking.highestProfit ?? 0,

    pnl.pnlPerLot

  );

  // ---------- HIGHEST LOSS ----------

  tracking.highestLoss = Math.min(

    tracking.highestLoss ?? 0,

    pnl.pnlPerLot

  );

  // ---------- STOP LOSS DETECTION ----------

  const slHit = isSell

    ? ltp >= stopLoss

    : ltp <= stopLoss;

  // ---------- TARGET 1 DETECTION ----------

  const t1Hit = isSell

    ? ltp <= target1

    : ltp >= target1;

  // ---------- TARGET 2 DETECTION ----------

  const t2Hit = isSell

    ? ltp <= target2

    : ltp >= target2;

  const now = new Date().toISOString();

  // ---------- PRIORITY 1 : STOP LOSS ----------

  if (

    CONFIG.SL_EXIT_ENABLED &&

    slHit

  ) {

    tracking.stopLossHit = true;

    tracking.stopLossTime = now;

    alert.stopLossHit = true;

    console.warn(

      '[STOP LOSS HIT]',

      alert.symbol,

      alert.strike,

      'LTP:', ltp,

      'EST PNL:', pnl.pnlPerLot

    );

    return recordMonitoredExit(

      alert,

      tracking,

      'SL_EXIT',

      ltp,

      pnl,

      quote

    );

  }

  // ---------- PRIORITY 2 : TARGET 2 ----------

  if (

    CONFIG.TARGET_EXIT_ENABLED &&

    t2Hit

  ) {

    if (!tracking.target1Hit) {

      tracking.target1Hit = true;

      tracking.target1Time = now;

      alert.target1Hit = true;

    }

    tracking.target2Hit = true;

    tracking.target2Time = now;

    alert.target2Hit = true;

    console.log(

      '[TARGET 2 HIT]',

      alert.symbol,

      alert.strike,

      'LTP:', ltp,

      'EST PNL:', pnl.pnlPerLot

    );

    return recordMonitoredExit(

      alert,

      tracking,

      'TARGET2_EXIT',

      ltp,

      pnl,

      quote

    );

  }

  // ---------- PRIORITY 3 : TARGET 1 ----------

  if (

    CONFIG.TARGET_EXIT_ENABLED &&

    t1Hit &&

    !tracking.target1Hit

  ) {

    tracking.target1Hit = true;

    tracking.target1Time = now;

    tracking.target1Price = ltp;

    tracking.target1PnL = pnl.pnlPerLot;

    alert.target1Hit = true;

    console.log(

      '[TARGET 1 HIT]',

      alert.symbol,

      alert.strike,

      'LTP:', ltp,

      'EST PNL:', pnl.pnlPerLot

    );

  }

  // ---------- PRIORITY 4 : EARLY EXIT ----------

  // ---------- PRIORITY 5 : HOLD WAIT ----------

  evaluateTechnicalMonitoring(

    alert,

    tracking

  );

  return tracking;

}

// ---------- LIVE PNL DASHBOARD ----------

function getLivePnLDashboard(alert) {

  const key =

    getOptionTrackingKey(alert);

  const tracking = key

    ? optionTracking.get(key)

    : null;

  const quote = getLiveOptionQuote(

    alert.optionInstrumentKey

  );

  const fresh = Boolean(

    quote?.live &&

    quote.tradeTime >= Date.parse(

      alert.alertTime

    )

  );

  const closed =

    tracking?.closed === true;

  const levels =

    getMonitoringLevels(alert);

  const pnl = fresh && levels

    ? calculateLivePnL(

        levels.entry,

        quote.ltp,

        levels.lotSize,

        levels.action

      )

    : null;

  return {

    optionLTP: fresh

      ? quote.ltp

      : null,

    latestPrice: fresh

      ? quote.ltp

      : null,

    pnlPoints: closed

      ? tracking.pnlPoints

      : pnl?.pnlPoints ?? null,

    pnlPerLot: closed

      ? tracking.exitPnL

      : pnl?.pnlPerLot ?? null,

    pnlPercent: closed

      ? tracking.pnlPercent

      : pnl?.pnlPercent ?? null,

    highestProfit:

      tracking?.highestProfit ?? null,

    highestLoss:

      tracking?.highestLoss ?? null,

    target1Hit:

      tracking?.target1Hit === true,

    target2Hit:

      tracking?.target2Hit === true,

    stopLossHit:

      tracking?.stopLossHit === true,

    target1Time:

      tracking?.target1Time ?? null,

    target2Time:

      tracking?.target2Time ?? null,

    stopLossTime:

      tracking?.stopLossTime ?? null,

    target1Price:

      tracking?.target1Price ?? null,

    target1PnL:

      tracking?.target1PnL ?? null,

    exitPrice:

      tracking?.exitPrice ?? null,

    exitTime:

      tracking?.exitTime ?? null,

    exitPnL:

      tracking?.exitPnL ?? null,

    pnlLocked:

      tracking?.pnlLocked === true,

    finalPnlLocked:

      tracking?.finalPnlLocked === true,

    tradeStatus:

      tracking?.status || 'WAIT',

    trackingClosed: closed,

    actualPositionClosed: false,

    live: fresh,

    stale: !fresh,

    priceUpdatedAt:

      quote?.updatedAt ?? null,

    pnlEstimated: true,

    chargesIncluded: false,

    actualFillConfirmed: false,

    manualTradeOnly: true,

    autoOrder: false

  };

}

// ---------- AUTOMATIC MONITOR TIMER ----------

function startOptionMonitor() {

  if (

    optionMonitorTimer ||

    !CONFIG.CONTINUOUS_MONITORING

  ) return;

  optionMonitorTimer = setInterval(

    () => {

      try {

        const activeKeys = new Set(

          getTrackedOptionKeys()

        );

        for (const result of state.signals) {

          const alert =

            result.alert || result;

          if (

            !isTrackableSignal(alert) ||

            !activeKeys.has(

              alert.optionInstrumentKey

            )

          ) continue;

          try {

            updateOptionTracking(alert);

          } catch (error) {

            console.error(

              '[SIGNAL MONITOR ERROR]',

              alert.symbol,

              safeMarketError(error)

            );

          }

        }

        // ---------- LOW RAM CLEANUP ----------

        trimMap(

          state.optionPrices,

          LIVE_CONFIG.MAX_OPTION_TRACKING

        );

      } catch (error) {

        console.error(

          '[OPTION MONITOR ERROR]',

          safeMarketError(error)

        );

      }

    },

    MONITOR_CONFIG.INTERVAL_MS

  );

  optionMonitorTimer.unref();

  console.log(

    '[LIVE OPTION MONITOR STARTED]'

  );

}

// ---------- SAFE MONITOR SHUTDOWN ----------

function stopOptionMonitor() {

  if (optionMonitorTimer) {

    clearInterval(optionMonitorTimer);

    optionMonitorTimer = null;

  }

  console.log(

    '[OPTION MONITOR STOPPED]'

  );

}

// ---------- PART 8C LOGS ----------

console.log('[LIVE PROFIT LOSS ENGINE READY]');

console.log('[BUY SELL PNL CALCULATION READY]');

console.log('[STOP LOSS PRIORITY READY]');

console.log('[TARGET 1 TRACKING READY]');

console.log('[TARGET 2 TRACKING READY]');

console.log('[HIGHEST PROFIT TRACKING READY]');

console.log('[HIGHEST LOSS TRACKING READY]');

console.log('[SIMULATED EXIT RECORD READY]');

console.log('[FINAL PNL LOCK READY]');

console.log('[DUPLICATE EXIT PROTECTION]');

console.log('[EARLY EXIT MONITOR CONNECTED]');

console.log('[HOLD WAIT MONITOR CONNECTED]');

console.log('[1 SECOND OPTION MONITOR READY]');

console.log('[LOW RAM MONITOR READY]');

console.log('[ESTIMATED PNL ONLY]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ========== PART 9A START ==========

// ---------- FINAL PNL SNAPSHOTS ----------

const finalPnLHistory = new Map();

const HISTORY_CONFIG = {

  MAX_RECORDS: 200,

  RETENTION_DAYS: 7

};

// ---------- FINAL PNL LOCK ----------

function lockFinalPnL(alert, tracking) {

  if (

    !CONFIG.FINAL_PNL_LOCK_ENABLED ||

    !alert ||

    !tracking ||

    !tracking.closed

  ) return null;

  const key = getOptionTrackingKey(alert);

  if (!key) return null;

  // ---------- DUPLICATE LOCK PROTECTION ----------

  if (finalPnLHistory.has(key)) {

    return finalPnLHistory.get(key);

  }

  // ---------- EXIT VALIDATION ----------

  if (

    !Number.isFinite(tracking.exitPrice) ||

    tracking.exitPrice <= 0 ||

    !Number.isFinite(tracking.exitPnL) ||

    !tracking.exitTime ||

    !Number.isFinite(

      Date.parse(tracking.exitTime)

    )

  ) return null;

  const levels = getMonitoringLevels(alert);

  if (!levels) return null;

  // ---------- FINAL IMMUTABLE RECORD ----------

  const record = Object.freeze({

    trackingKey: key,

    symbol: alert.symbol,

    marketType: alert.marketType,

    action: alert.action,

    signal: alert.signal,

    strike: alert.strike,

    expiry: alert.expiry,

    optionInstrumentKey:

      alert.optionInstrumentKey,

    entry: levels.entry,

    stopLoss: levels.stopLoss,

    target1: levels.target1,

    target2: levels.target2,

    lotSize: levels.lotSize,

    alertTime: alert.alertTime,

    exitPrice: tracking.exitPrice,

    exitTime: tracking.exitTime,

    exitTradeTime:

      tracking.exitTradeTime ?? null,

    exitReason: tracking.status,

    finalPnL: tracking.exitPnL,

    pnlPerLot: tracking.exitPnL,

    pnlPoints: tracking.pnlPoints,

    pnlPercent: tracking.pnlPercent,

    highestProfit:

      tracking.highestProfit,

    highestLoss:

      tracking.highestLoss,

    target1Hit:

      tracking.target1Hit === true,

    target2Hit:

      tracking.target2Hit === true,

    stopLossHit:

      tracking.stopLossHit === true,

    target1Time:

      tracking.target1Time ?? null,

    target2Time:

      tracking.target2Time ?? null,

    stopLossTime:

      tracking.stopLossTime ?? null,

    tradeStatus: tracking.status,

    result: tracking.exitPnL > 0

      ? 'PROFIT'

      : tracking.exitPnL < 0

        ? 'LOSS'

        : 'BREAKEVEN',

    pnlLocked: true,

    finalPnlLocked: true,

    trackingClosed: true,

    lockedAt: new Date().toISOString(),

    pnlEstimated: true,

    chargesIncluded: false,

    actualFillConfirmed: false,

    actualPositionClosed: false,

    manualTradeOnly: true,

    autoOrder: false

  });

  finalPnLHistory.set(key, record);

  trimMap(

    finalPnLHistory,

    HISTORY_CONFIG.MAX_RECORDS

  );

  tracking.pnlLocked = true;

  tracking.finalPnlLocked = true;

  alert.pnlLocked = true;

  alert.finalPnlLocked = true;

  console.log(

    '[FINAL PNL LOCKED]',

    JSON.stringify({

      symbol: record.symbol,

      strike: record.strike,

      action: record.action,

      exitReason: record.exitReason,

      finalPnL: record.finalPnL,

      result: record.result,

      estimated: true

    })

  );

  return record;

}

// ---------- SYNC CLOSED SIGNAL HISTORY ----------

function syncFinalPnLHistory() {

  if (!CONFIG.SIGNAL_HISTORY_ENABLED) {

    return;

  }

  for (const result of state.signals) {

    const alert = result.alert || result;

    const key = getOptionTrackingKey(alert);

    if (!key) continue;

    const tracking = optionTracking.get(key);

    if (

      tracking?.closed &&

      !finalPnLHistory.has(key)

    ) {

      lockFinalPnL(alert, tracking);

    }

  }

}

// ---------- LIVE ALERT DASHBOARD ----------

function getLiveAlerts() {

  const today = istDate();

  const alerts = [];

  for (const result of state.signals) {

    const alert = result.alert || result;

    const key = getOptionTrackingKey(alert);

    if (!key) continue;

    const tracking = optionTracking.get(key);

    const locked = finalPnLHistory.get(key);

    const levels = getMonitoringLevels(alert);

    const sameDay = Boolean(

      alert.alertTime &&

      Number.isFinite(

        Date.parse(alert.alertTime)

      ) &&

      istDate(new Date(alert.alertTime))

        === today

    );

    // ---------- LIVE MONITOR DATA ----------

    const monitor = getSignalMonitorData(alert);

    const earlyExit =

      getEarlyExitDashboardData(alert);

    const pnl = getLivePnLDashboard(alert);

    const closed = Boolean(

      locked || tracking?.closed

    );

    // ---------- FINAL DASHBOARD RECORD ----------

    const data = {

      ...alert,

      ...earlyExit,

      ...monitor,

      ...pnl,

      trackingKey: key,

      entry: levels?.entry ?? null,

      stopLoss: levels?.stopLoss ?? null,

      target1: levels?.target1 ?? null,

      target2: levels?.target2 ?? null,

      lotSize: levels?.lotSize ?? null,

      // ---------- ENTRY CONFIRMATION ----------

      entryConfirmation:

        alert.baseConfirmation ?? null,

      entryAdvancedConfirmation:

        alert.advancedConfirmation ?? null,

      entryTotalConfirmation:

        alert.totalConfirmation ?? null,

      // ---------- CURRENT STATUS ----------

      tradeStatus: closed

        ? locked?.tradeStatus ||

          tracking?.status ||

          'CLOSED'

        : sameDay

          ? tracking?.status || 'WAIT'

          : 'HISTORY',

      trackingClosed: closed,

      sameDay,

      history: !sameDay,

      actualFillConfirmed: false,

      actualPositionClosed: false,

      pnlEstimated: true,

      autoOrder: false,

      manualTradeOnly: true

    };

    // ---------- LOCKED PNL PRIORITY ----------

    if (locked) {

      Object.assign(data, {

        ...locked,

        optionLTP: null,

        latestPrice: locked.exitPrice,

        pnlPerLot: locked.finalPnL,

        earlyExitWarning: false,

        monitorStatus: locked.tradeStatus,

        monitorReason: locked.exitReason,

        live: false,

        stale: false,

        quoteStatus: 'FINAL_PNL_LOCKED'

      });

    } else if (closed) {

      data.optionLTP = null;

      data.latestPrice =

        tracking?.exitPrice ?? null;

      data.live = false;

      data.stale = false;

      data.earlyExitWarning = false;

      data.quoteStatus = 'TRACKING_CLOSED';

    } else if (!sameDay) {

      data.optionLTP = null;

      data.latestPrice = null;

      data.pnlPerLot = null;

      data.pnlPoints = null;

      data.pnlPercent = null;

      data.live = false;

      data.stale = true;

      data.quoteStatus = 'HISTORY';

      data.monitorStatus = 'HISTORY';

      data.earlyExitWarning = false;

    } else {

      data.quoteStatus = pnl.live

        ? 'LIVE'

        : 'WAITING_FOR_LTP';

    }

    alerts.push(data);

  }

  return alerts;

}

// ---------- COMPLETE SIGNAL HISTORY ----------

function getSignalHistory() {

  if (!CONFIG.SIGNAL_HISTORY_ENABLED) {

    return [];

  }

  const records = new Map();

  // ---------- LOCKED HISTORY ----------

  for (const [key, record] of finalPnLHistory) {

    records.set(key, {

      ...record,

      latestPrice: record.exitPrice,

      optionLTP: null,

      live: false,

      stale: false,

      quoteStatus: 'FINAL_PNL_LOCKED'

    });

  }

  // ---------- CURRENT SIGNALS ----------

  for (const alert of getLiveAlerts()) {

    records.set(alert.trackingKey, alert);

  }

  return [...records.values()]

    .sort((a, b) =>

      Date.parse(b.alertTime) -

      Date.parse(a.alertTime)

    )

    .slice(0, CONFIG.MAX_SIGNALS);

}

// ---------- TODAY SIGNALS ----------

function getTodaySignals() {

  const today = istDate();

  return getSignalHistory().filter(alert =>

    alert.alertTime &&

    Number.isFinite(

      Date.parse(alert.alertTime)

    ) &&

    istDate(new Date(alert.alertTime))

      === today

  );

}

// ---------- BULLISH SIGNALS ----------

function getBullishSignals() {

  return getTodaySignals().filter(alert =>

    alert.signal === 'VERY_STRONG_BUY'

  );

}

// ---------- BEARISH SIGNALS ----------

function getBearishSignals() {

  return getTodaySignals().filter(alert =>

    alert.signal === 'VERY_STRONG_SELL'

  );

}

// ---------- INDEX SIGNALS ----------

function getIndexSignals() {

  return getTodaySignals().filter(alert =>

    alert.marketType === 'INDEX'

  );

}

// ---------- STOCK SIGNALS ----------

function getStockSignals() {

  return getTodaySignals().filter(alert =>

    alert.marketType === 'STOCK'

  );

}

// ---------- ACTIVE SIGNALS ----------

function getActiveSignals() {

  return getTodaySignals().filter(alert =>

    !alert.trackingClosed &&

    !alert.pnlLocked

  );

}

// ---------- CLOSED SIGNALS ----------

function getClosedSignals() {

  return getSignalHistory().filter(alert =>

    alert.trackingClosed === true

  );

}

// ---------- FINAL PNL HISTORY ----------

function getFinalPnLHistory() {

  return [...finalPnLHistory.values()]

    .sort((a, b) =>

      Date.parse(b.exitTime) -

      Date.parse(a.exitTime)

    );

}

// ---------- HISTORY MONITOR ----------

let historyMonitorTimer = null;

function startHistoryMonitor() {

  if (

    historyMonitorTimer ||

    !CONFIG.SIGNAL_HISTORY_ENABLED

  ) return;

  historyMonitorTimer = setInterval(() => {

    try {

      syncFinalPnLHistory();

    } catch (error) {

      console.error(

        '[HISTORY MONITOR ERROR]',

        safeMarketError(error)

      );

    }

  }, 1000);

  historyMonitorTimer.unref();

  console.log('[HISTORY MONITOR STARTED]');

}

// ---------- SAFE HISTORY SHUTDOWN ----------

function stopHistoryMonitor() {

  if (historyMonitorTimer) {

    clearInterval(historyMonitorTimer);

    historyMonitorTimer = null;

  }

  syncFinalPnLHistory();

  console.log('[HISTORY MONITOR STOPPED]');

}

// ---------- PART 9A LOGS ----------

console.log('[FINAL PNL LOCK ENGINE READY]');

console.log('[IMMUTABLE EXIT RECORD READY]');

console.log('[SIGNAL HISTORY READY]');

console.log('[TODAY SIGNAL HISTORY READY]');

console.log('[BULLISH SIGNAL HISTORY READY]');

console.log('[BEARISH SIGNAL HISTORY READY]');

console.log('[INDEX SIGNAL HISTORY READY]');

console.log('[STOCK SIGNAL HISTORY READY]');

console.log('[ACTIVE SIGNAL HISTORY READY]');

console.log('[CLOSED SIGNAL HISTORY READY]');

console.log('[DUPLICATE PNL LOCK PROTECTION]');

console.log('[MAX FINAL PNL RECORDS 200]');

console.log('[HISTORY MONITOR READY]');

console.log('[ESTIMATED PNL ONLY]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ========== PART 9B START ==========

// ---------- PERFORMANCE CONFIG ----------

const PERFORMANCE_CONFIG = {

  QUANTITY_MODE: 'ONE_LOT_PER_SIGNAL',

  CHARGES_INCLUDED: false,

  ACTUAL_TRADES_ONLY: false,

  ESTIMATED_PNL: true

};

// ---------- EMPTY PERFORMANCE SUMMARY ----------

function createPerformanceSummary() {

  return {

    totalSignals: 0,

    activeSignals: 0,

    closedSignals: 0,

    bullishCount: 0,

    bearishCount: 0,

    holdCount: 0,

    waitCount: 0,

    earlyExitCount: 0,

    target1Hits: 0,

    target2Hits: 0,

    stopLossHits: 0,

    winningSignals: 0,

    losingSignals: 0,

    breakevenSignals: 0,

    closedPnLCount: 0,

    activePnLCount: 0,

    unavailablePnLCount: 0,

    totalProfit: 0,

    totalLoss: 0,

    closedNetPnL: null,

    activeNetPnL: null,

    estimatedTotalPnL: null,

    averageProfit: null,

    averageLoss: null,

    winRate: null,

    profitFactor: null,

    bestSignal: null,

    worstSignal: null

  };

}

// ---------- PERFORMANCE SIGNAL DETAILS ----------

function createPerformanceSignal(alert) {

  return {

    symbol: alert.symbol,

    marketType: alert.marketType,

    action: alert.action,

    strike: alert.strike,

    expiry: alert.expiry,

    entry: alert.entry ?? null,

    exitPrice: alert.exitPrice ?? null,

    pnlPerLot: alert.pnlPerLot,

    tradeStatus: alert.tradeStatus,

    alertTime: alert.alertTime,

    exitTime: alert.exitTime ?? null,

    pnlEstimated: true

  };

}

// ---------- CALCULATE PERFORMANCE ----------

function calculateSignalPerformance(alerts) {

  const summary =

    createPerformanceSummary();

  const seen = new Set();

  let closedPnL = 0;

  let activePnL = 0;

  for (const alert of alerts || []) {

    if (!alert) continue;

    // ---------- DUPLICATE COUNT PROTECTION ----------

    const key =

      alert.trackingKey ||

      getOptionTrackingKey(alert);

    if (!key || seen.has(key)) {

      continue;

    }

    seen.add(key);

    summary.totalSignals++;

    // ---------- BULLISH BEARISH COUNT ----------

    if (

      alert.signal === 'VERY_STRONG_BUY'

    ) {

      summary.bullishCount++;

    }

    if (

      alert.signal === 'VERY_STRONG_SELL'

    ) {

      summary.bearishCount++;

    }

    // ---------- TARGET SL COUNT ----------

    if (alert.target1Hit === true) {

      summary.target1Hits++;

    }

    if (alert.target2Hit === true) {

      summary.target2Hits++;

    }

    if (alert.stopLossHit === true) {

      summary.stopLossHits++;

    }

    // ---------- CLOSED SIGNAL ----------

    const closed =

      alert.trackingClosed === true;

    if (closed) {

      summary.closedSignals++;

      const pnl =

        alert.finalPnL ??

        alert.exitPnL ??

        alert.pnlPerLot;

      if (!Number.isFinite(pnl)) {

        summary.unavailablePnLCount++;

        continue;

      }

      summary.closedPnLCount++;

      closedPnL += pnl;

      // ---------- WINNING SIGNAL ----------

      if (pnl > 0) {

        summary.winningSignals++;

        summary.totalProfit += pnl;

      // ---------- LOSING SIGNAL ----------

      } else if (pnl < 0) {

        summary.losingSignals++;

        summary.totalLoss += Math.abs(pnl);

      // ---------- BREAKEVEN ----------

      } else {

        summary.breakevenSignals++;

      }

      // ---------- BEST SIGNAL ----------

      if (

        !summary.bestSignal ||

        pnl > summary.bestSignal.pnlPerLot

      ) {

        summary.bestSignal =

          createPerformanceSignal({

            ...alert,

            pnlPerLot: pnl

          });

      }

      // ---------- WORST SIGNAL ----------

      if (

        !summary.worstSignal ||

        pnl < summary.worstSignal.pnlPerLot

      ) {

        summary.worstSignal =

          createPerformanceSignal({

            ...alert,

            pnlPerLot: pnl

          });

      }

      continue;

    }

    // ---------- ACTIVE SIGNAL ----------

    summary.activeSignals++;

    const status =

      alert.monitorStatus ||

      alert.tradeStatus ||

      'WAIT';

    if (status === 'HOLD') {

      summary.holdCount++;

    } else if (status === 'EARLY_EXIT') {

      summary.earlyExitCount++;

    } else {

      summary.waitCount++;

    }

    // ---------- FRESH LIVE PNL ONLY ----------

    if (

      alert.live === true &&

      alert.stale !== true &&

      Number.isFinite(alert.pnlPerLot)

    ) {

      activePnL += alert.pnlPerLot;

      summary.activePnLCount++;

    } else {

      summary.unavailablePnLCount++;

    }

  }

  // ---------- TOTAL PROFIT LOSS ----------

  summary.totalProfit =

    round2(summary.totalProfit);

  summary.totalLoss =

    round2(summary.totalLoss);

  // ---------- CLOSED NET PNL ----------

  summary.closedNetPnL =

    summary.closedPnLCount > 0

      ? round2(closedPnL)

      : null;

  // ---------- ACTIVE NET PNL ----------

  summary.activeNetPnL =

    summary.activePnLCount > 0

      ? round2(activePnL)

      : null;

  // ---------- TOTAL ESTIMATED PNL ----------

  const trackedCount =

    summary.closedPnLCount +

    summary.activePnLCount;

  summary.estimatedTotalPnL =

    trackedCount > 0

      ? round2(closedPnL + activePnL)

      : null;

  summary.pnlTrackedSignals =

    trackedCount;

  // ---------- WIN RATE ----------

  const completedCount =

    summary.winningSignals +

    summary.losingSignals +

    summary.breakevenSignals;

  summary.winRate =

    completedCount > 0

      ? round2(

          summary.winningSignals /

          completedCount * 100

        )

      : null;

  // ---------- AVERAGE PROFIT ----------

  summary.averageProfit =

    summary.winningSignals > 0

      ? round2(

          summary.totalProfit /

          summary.winningSignals

        )

      : null;

  // ---------- AVERAGE LOSS ----------

  summary.averageLoss =

    summary.losingSignals > 0

      ? round2(

          summary.totalLoss /

          summary.losingSignals

        )

      : null;

  // ---------- PROFIT FACTOR ----------

  summary.profitFactor =

    summary.totalLoss > 0

      ? round2(

          summary.totalProfit /

          summary.totalLoss

        )

      : null;

  // ---------- PERFORMANCE COVERAGE ----------

  summary.pnlCoveragePercent =

    summary.totalSignals > 0

      ? round2(

          trackedCount /

          summary.totalSignals * 100

        )

      : null;

  summary.pnlComplete =

    summary.totalSignals > 0 &&

    summary.unavailablePnLCount === 0;

  summary.pnlEstimated = true;

  summary.chargesIncluded = false;

  summary.actualFillConfirmed = false;

  summary.pnlQuantityMode =

    PERFORMANCE_CONFIG.QUANTITY_MODE;

  summary.autoOrder = false;

  summary.manualTradeOnly = true;

  return summary;

}

// ---------- SYMBOL WISE PERFORMANCE ----------

function getSymbolWisePerformance(alerts) {

  const groups = new Map();

  for (const alert of alerts || []) {

    if (!alert?.symbol) continue;

    const key = [

      alert.marketType,

      alert.symbol

    ].join('|');

    if (!groups.has(key)) {

      groups.set(key, []);

    }

    groups.get(key).push(alert);

  }

  const results = [];

  for (const group of groups.values()) {

    results.push({

      symbol: group[0].symbol,

      marketType: group[0].marketType,

      ...calculateSignalPerformance(group)

    });

  }

  return results.sort((a, b) => {

    if (

      a.estimatedTotalPnL === null &&

      b.estimatedTotalPnL === null

    ) return a.symbol.localeCompare(b.symbol);

    if (a.estimatedTotalPnL === null) {

      return 1;

    }

    if (b.estimatedTotalPnL === null) {

      return -1;

    }

    return (

      b.estimatedTotalPnL -

      a.estimatedTotalPnL

    );

  });

}

// ---------- DAILY PERFORMANCE ----------

function getDailyPerformance(

  date = istDate()

) {

  if (

    typeof date !== 'string' ||

    !/^\d{4}-\d{2}-\d{2}$/.test(date)

  ) return null;

  const parsedDate = new Date(

    date + 'T00:00:00Z'

  );

  if (

    !Number.isFinite(parsedDate.getTime()) ||

    parsedDate.toISOString().slice(0, 10)

      !== date

  ) return null;

  // ---------- DATE WISE SIGNALS ----------

  const alerts = getSignalHistory()

    .filter(alert => {

      if (!alert.alertTime) {

        return false;

      }

      const time = Date.parse(

        alert.alertTime

      );

      if (!Number.isFinite(time)) {

        return false;

      }

      return (

        istDate(new Date(time)) === date

      );

    });

  // ---------- TOTAL PERFORMANCE ----------

  const total =

    calculateSignalPerformance(alerts);

  // ---------- INDEX SIGNALS ----------

  const indexAlerts = alerts.filter(

    alert => alert.marketType === 'INDEX'

  );

  // ---------- STOCK SIGNALS ----------

  const stockAlerts = alerts.filter(

    alert => alert.marketType === 'STOCK'

  );

  // ---------- FOUR INDEX PERFORMANCE ----------

  const indexWise = INDEX_NAMES.map(

    symbol => ({

      symbol,

      marketType: 'INDEX',

      ...calculateSignalPerformance(

        indexAlerts.filter(

          alert => alert.symbol === symbol

        )

      )

    })

  );

  // ---------- STOCK WISE PERFORMANCE ----------

  const stockWise =

    getSymbolWisePerformance(stockAlerts);

  // ---------- DAILY RESULT ----------

  return {

    status: 'OK',

    date,

    timezone: 'Asia/Kolkata',

    version: CONFIG.VERSION,

    ...total,

    indexPerformance:

      calculateSignalPerformance(

        indexAlerts

      ),

    stockPerformance:

      calculateSignalPerformance(

        stockAlerts

      ),

    indexWise,

    stockWise,

    dataSource: 'UPSTOX',

    pnlEstimated: true,

    actualTradingPnL: false,

    chargesIncluded: false,

    historyLimited: true,

    maxHistoryRecords:

      CONFIG.MAX_SIGNALS,

    autoOrder: false,

    manualTradeOnly: true,

    updatedAt:

      new Date().toISOString()

  };

}

// ---------- TODAY PERFORMANCE ----------

function getTodayPerformance() {

  return getDailyPerformance(

    istDate()

  );

}

// ---------- INDEX PERFORMANCE ----------

function getIndexPerformance() {

  const daily = getTodayPerformance();

  return {

    date: daily.date,

    summary: daily.indexPerformance,

    indexes: daily.indexWise,

    pnlEstimated: true

  };

}

// ---------- STOCK PERFORMANCE ----------

function getStockPerformance() {

  const daily = getTodayPerformance();

  return {

    date: daily.date,

    summary: daily.stockPerformance,

    stocks: daily.stockWise,

    pnlEstimated: true

  };

}

// ---------- PERFORMANCE LOG ----------

function logDailyPerformance() {

  const data = getTodayPerformance();

  if (!data) return;

  console.log(

    '[DAILY PERFORMANCE SUMMARY]',

    JSON.stringify({

      date: data.date,

      totalSignals: data.totalSignals,

      activeSignals: data.activeSignals,

      closedSignals: data.closedSignals,

      winningSignals: data.winningSignals,

      losingSignals: data.losingSignals,

      breakevenSignals: data.breakevenSignals,

      totalProfit: data.totalProfit,

      totalLoss: data.totalLoss,

      closedNetPnL: data.closedNetPnL,

      activeNetPnL: data.activeNetPnL,

      estimatedTotalPnL:

        data.estimatedTotalPnL,

      winRate: data.winRate,

      pnlCoveragePercent:

        data.pnlCoveragePercent,

      target1Hits: data.target1Hits,

      target2Hits: data.target2Hits,

      stopLossHits: data.stopLossHits,

      estimated: true

    })

  );

}

// ---------- PART 9B LOGS ----------

console.log('[DAILY PERFORMANCE ENGINE READY]');

console.log('[TOTAL SIGNAL COUNT READY]');

console.log('[TOTAL PROFIT CALCULATION READY]');

console.log('[TOTAL LOSS CALCULATION READY]');

console.log('[CLOSED NET PNL READY]');

console.log('[ACTIVE NET PNL READY]');

console.log('[TOTAL ESTIMATED PNL READY]');

console.log('[WIN LOSS COUNT READY]');

console.log('[BREAKEVEN COUNT READY]');

console.log('[WIN RATE CALCULATION READY]');

console.log('[AVERAGE PROFIT LOSS READY]');

console.log('[PROFIT FACTOR READY]');

console.log('[BEST WORST SIGNAL READY]');

console.log('[INDEX WISE PERFORMANCE READY]');

console.log('[STOCK WISE PERFORMANCE READY]');

console.log('[DATE WISE PERFORMANCE READY]');

console.log('[PNL COVERAGE CHECK READY]');

console.log('[DUPLICATE COUNT PROTECTION]');

console.log('[ONE LOT PER SIGNAL MODE]');

console.log('[ESTIMATED PNL ONLY]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ========== PART 9C START ==========

// ---------- DUPLICATE PROTECTION CONFIG ----------

const DUPLICATE_CONFIG = {

  SAME_CANDLE_PROTECTION: true,

  STOCK_DAILY_PROTECTION: true,

  ACTIVE_STRIKE_PROTECTION: true,

  MAX_DUPLICATE_KEYS: 5000,

  RETENTION_MS: 24 * 60 * 60 * 1000,

  CLEANUP_INTERVAL_MS: 60000

};

// ---------- PENDING SIGNAL PROTECTION ----------

const pendingSignalKeys = new Set();

let historyCleanupTimer = null;

// ---------- SIGNAL TIME ----------

function getSignalTime(signal) {

  if (!signal?.candleTime) return null;

  const time = Date.parse(

    signal.candleTime

  );

  if (!Number.isFinite(time)) {

    return null;

  }

  // ---------- STOCK DAILY PROTECTION ----------

  if (

    signal.marketType === 'STOCK' &&

    DUPLICATE_CONFIG.STOCK_DAILY_PROTECTION

  ) {

    return istDate(new Date(time));

  }

  // ---------- INDEX 5 MINUTE PROTECTION ----------

  return new Date(time).toISOString();

}

// ---------- UNIQUE SIGNAL KEY ----------

function getSignalKey(signal) {

  const time = getSignalTime(signal);

  if (

    !time ||

    !signal?.symbol ||

    !['INDEX', 'STOCK']

      .includes(signal.marketType) ||

    ![

      'VERY_STRONG_BUY',

      'VERY_STRONG_SELL'

    ].includes(signal.signal)

  ) return null;

  return [

    signal.marketType,

    signal.symbol,

    signal.signal,

    time

  ].join('|');

}

// ---------- CHECK EXISTING SIGNAL ----------

function hasDuplicateSignal(signal) {

  const key = getSignalKey(signal);

  if (!key) return true;

  if (!CONFIG.DUPLICATE_SIGNAL_PROTECTION) {

    return false;

  }

  if (state.lastAlerts.has(key)) {

    return true;

  }

  return state.signals.some(result => {

    const alert = result.alert || result;

    return getSignalKey(alert) === key;

  });

}

// ---------- RESERVE SIGNAL ----------

function reserveSignal(signal) {

  const key = getSignalKey(signal);

  if (!key) return null;

  if (

    hasDuplicateSignal(signal) ||

    pendingSignalKeys.has(key)

  ) {

    console.log(

      '[DUPLICATE SIGNAL BLOCKED]',

      signal.symbol,

      signal.signal

    );

    return null;

  }

  if (

    pendingSignalKeys.size >=

    CONFIG.SCAN_LIMIT + 4

  ) {

    console.warn(

      '[PENDING SIGNAL LIMIT REACHED]'

    );

    return null;

  }

  pendingSignalKeys.add(key);

  return key;

}

// ---------- RELEASE PENDING SIGNAL ----------

function releaseSignal(key) {

  if (key) {

    pendingSignalKeys.delete(key);

  }

}

// ---------- FINAL DUPLICATE CHECK ----------

function isNewSignal(signal) {

  const key = getSignalKey(signal);

  if (!key) return false;

  if (hasDuplicateSignal(signal)) {

    console.log(

      '[DUPLICATE SIGNAL BLOCKED]',

      signal.symbol,

      signal.signal

    );

    return false;

  }

  return true;

}

// ---------- MARK SAVED SIGNAL ----------

function markSignalSaved(signal) {

  const key = getSignalKey(signal);

  if (!key) return false;

  state.lastAlerts.set(

    key,

    Date.now()

  );

  trimMap(

    state.lastAlerts,

    DUPLICATE_CONFIG.MAX_DUPLICATE_KEYS

  );

  return true;

}

// ---------- SAME ACTIVE STRIKE PROTECTION ----------

function hasActiveStrike(option) {

  if (

    !CONFIG.DUPLICATE_SIGNAL_PROTECTION ||

    !DUPLICATE_CONFIG.ACTIVE_STRIKE_PROTECTION

  ) return false;

  const instrumentKey =

    option?.instrumentKey ||

    option?.optionInstrumentKey;

  if (!instrumentKey) return true;

  for (const result of state.signals) {

    const alert = result.alert || result;

    if (!isTrackableSignal(alert)) {

      continue;

    }

    if (

      alert.optionInstrumentKey ===

      instrumentKey

    ) {

      console.log(

        '[ACTIVE STRIKE DUPLICATE BLOCKED]',

        alert.symbol,

        alert.strike,

        alert.action

      );

      return true;

    }

  }

  return false;

}

// ---------- ACTIVE SIGNAL CAPACITY ----------

function canAcceptNewSignal(option) {

  if (!option?.instrumentKey) {

    return false;

  }

  if (hasActiveStrike(option)) {

    return false;

  }

  const activeKeys = new Set();

  for (const result of state.signals) {

    const alert = result.alert || result;

    if (isTrackableSignal(alert)) {

      activeKeys.add(

        alert.optionInstrumentKey

      );

    }

  }

  // ---------- MAX 40 ACTIVE CONTRACTS ----------

  if (

    !activeKeys.has(option.instrumentKey) &&

    activeKeys.size >=

      LIVE_CONFIG.MAX_OPTION_TRACKING

  ) {

    console.warn(

      '[ACTIVE OPTION CAPACITY REACHED]',

      activeKeys.size

    );

    return false;

  }

  return true;

}

// ---------- HISTORY RETENTION CHECK ----------

function isHistoryExpired(value) {

  const time = Date.parse(value);

  if (!Number.isFinite(time)) {

    return true;

  }

  const retention =

    HISTORY_CONFIG.RETENTION_DAYS *

    24 * 60 * 60 * 1000;

  return Date.now() - time > retention;

}

// ---------- CLEANUP DUPLICATE KEYS ----------

function cleanupDuplicateKeys() {

  const now = Date.now();

  let removed = 0;

  for (const [key, time] of

    state.lastAlerts

  ) {

    if (

      !Number.isFinite(time) ||

      now - time >

        DUPLICATE_CONFIG.RETENTION_MS

    ) {

      state.lastAlerts.delete(key);

      removed++;

    }

  }

  trimMap(

    state.lastAlerts,

    DUPLICATE_CONFIG.MAX_DUPLICATE_KEYS

  );

  return removed;

}

// ---------- CLEANUP FINAL PNL HISTORY ----------

function cleanupFinalPnLHistory() {

  let removed = 0;

  for (const [key, record] of

    finalPnLHistory

  ) {

    if (

      isHistoryExpired(

        record.exitTime ||

        record.alertTime

      )

    ) {

      finalPnLHistory.delete(key);

      removed++;

    }

  }

  trimMap(

    finalPnLHistory,

    HISTORY_CONFIG.MAX_RECORDS

  );

  return removed;

}

// ---------- CLEANUP SIGNAL HISTORY ----------

function cleanupSignalHistory() {

  const previousCount =

    state.signals.length;

  // Save completed records before cleanup.

  syncFinalPnLHistory();

  const active = [];

  const inactive = [];

  for (const result of state.signals) {

    const alert = result.alert || result;

    if (!alert) continue;

    if (isTrackableSignal(alert)) {

      active.push(result);

      continue;

    }

    if (

      !isHistoryExpired(

        alert.exitTime ||

        alert.alertTime

      )

    ) {

      inactive.push(result);

    }

  }

  // ---------- KEEP ACTIVE SIGNALS FIRST ----------

  inactive.sort((a, b) => {

    const x = a.alert || a;

    const y = b.alert || b;

    return Date.parse(y.alertTime) -

      Date.parse(x.alertTime);

  });

  const available = Math.max(

    0,

    CONFIG.MAX_SIGNALS - active.length

  );

  state.signals = [

    ...active,

    ...inactive.slice(0, available)

  ];

  state.signals.sort((a, b) => {

    const x = a.alert || a;

    const y = b.alert || b;

    return Date.parse(y.alertTime) -

      Date.parse(x.alertTime);

  });

  return previousCount -

    state.signals.length;

}

// ---------- CLEANUP OPTION TRACKING ----------

function cleanupOptionTracking() {

  const retainedKeys = new Set();

  for (const result of state.signals) {

    const alert = result.alert || result;

    const key = getOptionTrackingKey(alert);

    if (key) retainedKeys.add(key);

  }

  let removed = 0;

  for (const [key, tracking] of

    optionTracking

  ) {

    if (retainedKeys.has(key)) {

      continue;

    }

    if (

      tracking.closed &&

      CONFIG.FINAL_PNL_LOCK_ENABLED &&

      !finalPnLHistory.has(key) &&

      !isHistoryExpired(

        tracking.exitTime ||

        tracking.alertTime

      )

    ) {

      continue;

    }

    optionTracking.delete(key);

    removed++;

  }

  return removed;

}

// ---------- CLEANUP LIVE OPTION CACHE ----------

function cleanupLiveOptionCache() {

  const activeKeys = new Set(

    getTrackedOptionKeys()

  );

  let removed = 0;

  for (const key of

    state.optionPrices.keys()

  ) {

    if (!activeKeys.has(key)) {

      state.optionPrices.delete(key);

      removed++;

    }

  }

  trimMap(

    state.optionPrices,

    LIVE_CONFIG.MAX_OPTION_TRACKING

  );

  trimMap(

    state.livePrices,

    4

  );

  return removed;

}

// ---------- COMPLETE HISTORY CLEANUP ----------

function cleanupHistoryAndSignals() {

  // ---------- SAVE FINAL PNL FIRST ----------

  syncFinalPnLHistory();

  const duplicateRemoved =

    cleanupDuplicateKeys();

  const signalRemoved =

    cleanupSignalHistory();

  const finalPnLRemoved =

    cleanupFinalPnLHistory();

  const trackingRemoved =

    cleanupOptionTracking();

  const optionCacheRemoved =

    cleanupLiveOptionCache();

  // ---------- UPDATE LIVE SUBSCRIPTIONS ----------

  if (

    marketWS &&

    marketWS.readyState === WebSocket.OPEN

  ) {

    syncLiveSubscriptions();

  }

  const removed =

    duplicateRemoved +

    signalRemoved +

    finalPnLRemoved +

    trackingRemoved +

    optionCacheRemoved;

  // ---------- LOG ONLY WHEN CLEANUP OCCURS ----------

  if (removed > 0) {

    console.log(

      '[HISTORY CLEANUP COMPLETE]',

      JSON.stringify({

        duplicateRemoved,

        signalRemoved,

        finalPnLRemoved,

        trackingRemoved,

        optionCacheRemoved,

        remainingSignals:

          state.signals.length,

        remainingTracking:

          optionTracking.size,

        finalPnLRecords:

          finalPnLHistory.size,

        ramMB: Math.round(

          process.memoryUsage().rss /

          1048576

        )

      })

    );

  }

}

// ---------- SAFE SIGNAL SAVE ----------

function saveUniqueSignal(alert) {

  if (!alert) return false;

  if (!isNewSignal(alert)) {

    return false;

  }

  if (

    !isFreshCandle({

      time: alert.candleTime

    })

  ) {

    console.log(

      '[STALE SIGNAL SAVE BLOCKED]',

      alert.symbol

    );

    return false;

  }

  if (

    !canAcceptNewSignal({

      instrumentKey:

        alert.optionInstrumentKey

    })

  ) return false;

  // ---------- CHECK HISTORY CAPACITY ----------

  if (

    state.signals.length >=

    CONFIG.MAX_SIGNALS

  ) {

    cleanupHistoryAndSignals();

  }

  if (

    state.signals.length >=

    CONFIG.MAX_SIGNALS

  ) {

    // Remove oldest inactive signal only.

    let removeIndex = -1;

    for (

      let i = state.signals.length - 1;

      i >= 0;

      i--

    ) {

      const result = state.signals[i];

      const oldAlert = result.alert || result;

      if (!isTrackableSignal(oldAlert)) {

        removeIndex = i;

        break;

      }

    }

    if (removeIndex < 0) {

      console.warn(

        '[SIGNAL HISTORY CAPACITY REACHED]'

      );

      return false;

    }

    syncFinalPnLHistory();

    state.signals.splice(

      removeIndex,

      1

    );

  }

  // ---------- SAVE NEW SIGNAL ----------

  state.signals.unshift(alert);

  markSignalSaved(alert);

  console.log(

    '[UNIQUE SIGNAL SAVED]',

    alert.symbol,

    alert.action,

    alert.strike

  );

  return true;

}

// ---------- HISTORY MEMORY STATUS ----------

function getHistoryMemoryStatus() {

  return {

    signals: state.signals.length,

    trackingRecords:

      optionTracking.size,

    finalPnLRecords:

      finalPnLHistory.size,

    duplicateKeys:

      state.lastAlerts.size,

    pendingSignals:

      pendingSignalKeys.size,

    liveOptionCache:

      state.optionPrices.size,

    activeOptionContracts:

      getTrackedOptionKeys().length,

    maxSignals:

      CONFIG.MAX_SIGNALS,

    maxActiveOptions:

      LIVE_CONFIG.MAX_OPTION_TRACKING,

    retentionDays:

      HISTORY_CONFIG.RETENTION_DAYS,

    persistentStorage: false,

    ramMB: Math.round(

      process.memoryUsage().rss /

      1048576

    )

  };

}

// ---------- START HISTORY CLEANUP ----------

function startHistoryCleanup() {

  if (historyCleanupTimer) return;

  historyCleanupTimer = setInterval(

    () => {

      try {

        cleanupHistoryAndSignals();

      } catch (error) {

        console.error(

          '[HISTORY CLEANUP ERROR]',

          safeMarketError(error)

        );

      }

    },

    DUPLICATE_CONFIG.CLEANUP_INTERVAL_MS

  );

  historyCleanupTimer.unref();

  console.log(

    '[HISTORY CLEANUP MONITOR STARTED]'

  );

}

// ---------- STOP HISTORY CLEANUP ----------

function stopHistoryCleanup() {

  if (historyCleanupTimer) {

    clearInterval(

      historyCleanupTimer

    );

    historyCleanupTimer = null;

  }

  pendingSignalKeys.clear();

  syncFinalPnLHistory();

  console.log(

    '[HISTORY CLEANUP MONITOR STOPPED]'

  );

}

// ---------- PART 9C LOGS ----------

console.log('[DUPLICATE SIGNAL ENGINE READY]');

console.log('[INDEX SAME CANDLE PROTECTION]');

console.log('[STOCK DAILY DUPLICATE PROTECTION]');

console.log('[PENDING SIGNAL PROTECTION]');

console.log('[ACTIVE STRIKE PROTECTION]');

console.log('[MAX ACTIVE OPTIONS 40]');

console.log('[UNIQUE SIGNAL SAVE READY]');

console.log('[ACTIVE SIGNAL RETENTION READY]');

console.log('[7 DAY HISTORY RETENTION CONFIG]');

console.log('[24 HOUR DUPLICATE KEY CLEANUP]');

console.log('[FINAL PNL HISTORY CLEANUP READY]');

console.log('[OPTION TRACKING CLEANUP READY]');

console.log('[LIVE OPTION CACHE CLEANUP READY]');

console.log('[60 SECOND HISTORY CLEANUP READY]');

console.log('[LOW RAM HISTORY MANAGEMENT READY]');

console.log('[HISTORY MEMORY STATUS READY]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ========== PART 10A START ==========

// ---------- MARKET OPEN VALIDATION ----------

function isMarketOpen() {

  return getLiveSessionStatus()

    === 'MARKET_HOURS';

}

// ---------- SCAN TIME VALIDATION ----------

function isScanTime() {

  if (!isMarketOpen()) return false;

  const t = getCandleMarketTime();

  const minutes =

    t.hour * 60 + t.minute;

  const startMinutes =

    CONFIG.MORNING_SCAN_HOUR * 60 +

    CONFIG.MORNING_SCAN_MINUTE;

  return (

    minutes >= startMinutes &&

    minutes < 930

  );

}

// ---------- INDEX SCAN ITEMS ----------

function getIndexScanItems() {

  return state.indexes

    .filter(item =>

      INDEX_KEYS.has(

        item.instrument_key

      )

    )

    .map(item => ({

      symbol: INDEX_KEYS.get(

        item.instrument_key

      ),

      marketType: 'INDEX',

      instrumentKey:

        item.instrument_key,

      underlyingKey:

        item.instrument_key,

      instrument_key:

        item.instrument_key

    }));

}

// ---------- NSE F&O STOCK ITEMS ----------

function getStockScanItems() {

  return state.stocks

    .filter(item =>

      item.instrument_key &&

      item.underlying_key

    )

    .map(item => ({

      symbol:

        item.underlying_symbol ||

        item.trading_symbol,

      marketType: 'STOCK',

      instrumentKey:

        item.instrument_key,

      underlyingKey:

        item.underlying_key,

      futureKey:

        item.instrument_key,

      lotSize:

        item.lot_size

    }))

    .slice(

      0,

      CONFIG.SCAN_LIMIT

    );

}

// ---------- SCANNER ERROR PROTECTION ----------

function saveScannerError(item, error) {

  const record = {

    symbol:

      item?.symbol || 'SYSTEM',

    message:

      safeMarketError(error),

    time:

      new Date().toISOString()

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

// ---------- CREATE V16 LIVE ALERT ----------

function createLiveAlert(result) {

  const option = result.option;

  const risk = result.optionRisk;

  if (!option || !risk) return null;

  return {

    title:

      'SMART TRADE INDIA V16 PRO',

    version:

      CONFIG.VERSION,

    symbol: result.symbol,

    marketType: result.marketType,

    signal: result.signal,

    originalSignal:

      result.originalSignal,

    action: result.action,

    direction: result.direction,

    trend: result.trend,

    signalQuality:

      result.signalQuality,

    instrumentKey:

      result.instrumentKey,

    underlyingKey:

      result.underlyingKey,

    futureKey:

      result.futureKey,

    // ---------- CONFIRMATION ----------

    confirmation:

      result.baseConfirmation,

    baseConfirmation:

      result.baseConfirmation,

    advancedConfirmation:

      result.advancedConfirmation,

    totalConfirmation:

      result.totalConfirmation,

    buyCount:

      result.buyCount,

    sellCount:

      result.sellCount,

    buyConditions:

      result.buyConditions,

    sellConditions:

      result.sellConditions,

    v16Protection:

      result.v16Protection,

    shadowMode:

      CONFIG.V16_SHADOW_MODE,

    protectionEnabled:

      CONFIG.V16_PROTECTION_ENABLED,

    // ---------- EMA ----------

    ema9: result.ema9,

    ema15: result.ema15,

    cross: result.cross,

    // ---------- PRICE ----------

    price: result.price,

    previousPrice:

      result.previousPrice,

    priceChange:

      result.priceChange,

    priceChangePct:

      result.priceChangePct,

    // ---------- VOLUME ----------

    volume:

      result.volume,

    previousVolume:

      result.previousVolume,

    volumeAverage:

      result.volumeAverage,

    volumeRatio:

      result.volumeRatio,

    volumeChange:

      result.volumeChange,

    volumeChangePct:

      result.volumeChangePct,

    // ---------- FUTURES OI ----------

    oi: result.oi,

    previousOI:

      result.previousOI,

    oiChange:

      result.oiChange,

    oiChangeValue:

      result.oiChangeValue,

    oiChangePct:

      result.oiChangePct,

    oiIncrease:

      result.oiIncrease,

    marketBuildup:

      result.confirmationData

        ?.marketBuildup ?? null,

    // ---------- ADVANCED FILTERS ----------

    emaGapPercent:

      result.v16Protection

        ?.emaGapPercent ?? null,

    adx:

      result.v16Protection

        ?.adx ?? null,

    vwap:

      result.v16Protection

        ?.vwap ?? null,

    // ---------- OPTION DETAILS ----------

    strike:

      option.strike,

    optionSymbol:

      option.symbol,

    optionInstrumentKey:

      option.instrumentKey,

    expiry:

      option.expiry,

    optionSide:

      option.side,

    lotSize:

      option.lotSize,

    optionPremium:

      option.ltp,

    optionLTP: null,

    optionOI:

      option.oi,

    optionOIChange:

      option.oiChangeValue,

    optionOIChangePct:

      option.oiChangePct,

    optionVolume:

      option.volume,

    delta:

      option.delta,

    theta:

      option.theta,

    gamma:

      option.gamma,

    vega:

      option.vega,

    iv:

      option.iv,

    bid:

      option.bid,

    ask:

      option.ask,

    spread:

      option.spread,

    selectionScore:

      option.selectionScore,

    // ---------- ENTRY SL TARGET ----------

    entry:

      risk.optionEntry,

    stopLoss:

      risk.optionSL,

    target1:

      risk.optionTarget1,

    target2:

      risk.optionTarget2,

    optionEntry:

      risk.optionEntry,

    optionSL:

      risk.optionSL,

    optionTarget1:

      risk.optionTarget1,

    optionTarget2:

      risk.optionTarget2,

    underlyingLevels:

      result.underlyingLevels,

    // ---------- RISK REWARD ----------

    riskPerLot:

      risk.riskPerLot,

    reward1PerLot:

      risk.reward1PerLot,

    reward2PerLot:

      risk.reward2PerLot,

    riskReward1:

      risk.riskReward1,

    riskReward2:

      risk.riskReward2,

    riskStatus:

      risk.riskStatus,

    riskFilterEnabled:

      CONFIG.RISK_FILTER_ENABLED,

    riskPercentOfCapital:

      risk.riskPercentOfCapital,

    // ---------- LIVE MONITOR ----------

    monitorStatus: 'WAIT',

    tradeStatus: 'WAIT',

    closed: false,

    pnlLocked: false,

    finalPnlLocked: false,

    target1Hit: false,

    target2Hit: false,

    stopLossHit: false,

    earlyExitWarning: false,

    pnlPoints: null,

    pnlPerLot: null,

    pnlPercent: null,

    // ---------- TIME ----------

    timeframe:

      result.marketType === 'INDEX'

        ? '5min'

        : '1D',

    confirmationTimeframe:

      '5min',

    candleTime:

      result.candleTime,

    candleClosed: true,

    alertTime:

      new Date().toISOString(),

    // ---------- SAFETY ----------

    dataSource: 'UPSTOX',

    pnlEstimated: true,

    actualFillConfirmed: false,

    actualPositionClosed: false,

    chargesIncluded: false,

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ---------- SCANNER READINESS ----------

function isScannerReady() {

  return Boolean(

    state.ready &&

    TOKEN &&

    !masterRefresh &&

    masterDate === istDate() &&

    isScanTime()

  );

}

// ---------- CONFIRMED SIGNAL PROCESS ----------

async function processConfirmedSignal(

  result

) {

  if (!result) return null;

  if (!isScannerReady()) {

    return null;

  }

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

  // ---------- PENDING DUPLICATE LOCK ----------

  const reservation =

    reserveSignal(result);

  if (!reservation) return null;

  try {

    // ---------- AUTOMATIC STRIKE ----------

    const option =

      await selectStrike(result);

    if (!option) return null;

    // ---------- RECHECK AFTER API ----------

    if (

      !isScannerReady() ||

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

    // ---------- ACTIVE STRIKE CHECK ----------

    if (!canAcceptNewSignal(option)) {

      return saveOptionWait(

        result,

        'ACTIVE_STRIKE_OR_CAPACITY_LIMIT'

      );

    }

    // ---------- OPTION RISK ----------

    const completeResult =

      prepareOptionRisk(

        result,

        option

      );

    if (!completeResult) {

      return null;

    }

    // ---------- CREATE ALERT ----------

    const alert =

      createLiveAlert(

        completeResult

      );

    if (!alert) return null;

    // ---------- SAVE UNIQUE SIGNAL ----------

    if (!saveUniqueSignal(alert)) {

      return saveOptionWait(

        result,

        'SIGNAL_SAVE_REJECTED'

      );

    }

    // ---------- CREATE LIVE TRACKING ----------

    createOptionTracking(alert);

    // ---------- UPDATE SUBSCRIPTIONS ----------

    try {

      syncLiveSubscriptions();

    } catch (error) {

      console.error(

        '[LIVE SUBSCRIPTION UPDATE ERROR]',

        safeMarketError(error)

      );

    }

    // ---------- FINAL LIVE SIGNAL ----------

    console.log(

      '[LIVE SIGNAL]',

      JSON.stringify(alert)

    );

    return alert;

  } finally {

    // Always release pending signal lock.

    releaseSignal(reservation);

  }

}

// ---------- SINGLE INDEX SCAN ----------

async function scanSingleIndex(item) {

  if (!isScannerReady()) {

    return null;

  }

  try {

    const candles =

      await getIndexCandles(item);

    if (!Array.isArray(candles)) {

      return null;

    }

    const result =

      analyseInstrument(

        item,

        candles

      );

    return await processConfirmedSignal(

      result

    );

  } catch (error) {

    saveScannerError(

      item,

      error

    );

    return null;

  }

}

// ---------- SINGLE STOCK SCAN ----------

async function scanSingleStock(item) {

  if (!isScannerReady()) {

    return null;

  }

  try {

    const [

      futuresCandles,

      dailyCandles,

      spotCandles

    ] = await Promise.all([

      getCandles(

        item.futureKey

      ),

      getDailyCandles(

        item.underlyingKey

      ),

      getIntradayWithRetry(

        item.underlyingKey

      )

    ]);

    if (

      !Array.isArray(futuresCandles) ||

      !Array.isArray(dailyCandles) ||

      !Array.isArray(spotCandles)

    ) return null;

    const result =

      analyseInstrument(

        item,

        futuresCandles,

        dailyCandles,

        spotCandles

      );

    return await processConfirmedSignal(

      result

    );

  } catch (error) {

    saveScannerError(

      item,

      error

    );

    return null;

  }

}

// ---------- SCAN STATISTICS ----------

const scanStatistics = {

  INDEX: null,

  STOCK: null

};

// ---------- INDEX AUTO SCANNER ----------

async function scanIndexes() {

  if (

    !isScannerReady() ||

    state.scanLocks.INDEX

  ) return null;

  state.scanLocks.INDEX = true;

  const startedAt = Date.now();

  let scanned = 0;

  let bullish = 0;

  let bearish = 0;

  let total = 0;

  console.log(

    '[INDEX AUTO SCAN START]'

  );

  try {

    await scanContext.run(

      'INDEX',

      async () => {

        const items =

          getIndexScanItems();

        total = items.length;

        for (const item of items) {

          if (!isScannerReady()) {

            break;

          }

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

  } catch (error) {

    saveScannerError(

      { symbol: 'INDEX SCANNER' },

      error

    );

  } finally {

    state.scanLocks.INDEX = false;

    state.lastScan =

      new Date().toISOString();

    scanStatistics.INDEX = {

      total,

      scanned,

      bullish,

      bearish,

      signals: bullish + bearish,

      durationMs:

        Date.now() - startedAt,

      completed:

        scanned === total && total > 0,

      completedAt:

        state.lastScan

    };

    console.log(

      '[INDEX SCAN COMPLETE]',

      JSON.stringify(

        scanStatistics.INDEX

      )

    );

  }

  return scanStatistics.INDEX;

}

// ---------- NSE F&O STOCK SCANNER ----------

async function scanStocks() {

  if (

    !isScannerReady() ||

    state.scanLocks.STOCK

  ) return null;

  state.scanLocks.STOCK = true;

  const startedAt = Date.now();

  let scanned = 0;

  let bullish = 0;

  let bearish = 0;

  let total = 0;

  try {

    const items =

      getStockScanItems();

    total = items.length;

    console.log(

      '[STOCK AUTO SCAN START]',

      total

    );

    await scanContext.run(

      'STOCK',

      async () => {

        let cursor = 0;

        // ---------- STOCK WORKER ----------

        async function worker() {

          while (

            cursor < items.length &&

            isScannerReady()

          ) {

            // ---------- INDEX PRIORITY ----------

            while (

              state.scanLocks.INDEX &&

              isScannerReady()

            ) {

              await sleep(250);

            }

            if (

              !isScannerReady() ||

              cursor >= items.length

            ) break;

            const item =

              items[cursor++];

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

              `${scanned}/${total}`,

              item.symbol

            );

            // ---------- LOW RAM CLEANUP ----------

            if (scanned % 20 === 0) {

              cleanupMemory();

            }

          }

        }

        // ---------- TWO WORKERS ----------

        await Promise.all(

          Array.from(

            {

              length:

                CONFIG.CONCURRENCY

            },

            worker

          )

        );

      }

    );

  } catch (error) {

    saveScannerError(

      { symbol: 'STOCK SCANNER' },

      error

    );

  } finally {

    state.scanLocks.STOCK = false;

    state.lastScan =

      new Date().toISOString();

    scanStatistics.STOCK = {

      total,

      scanned,

      bullish,

      bearish,

      signals:

        bullish + bearish,

      durationMs:

        Date.now() - startedAt,

      completed:

        scanned === total && total > 0,

      completedAt:

        state.lastScan

    };

    console.log(

      '[STOCK SCAN COMPLETE]',

      JSON.stringify(

        scanStatistics.STOCK

      )

    );

  }

  return scanStatistics.STOCK;

}

// ---------- COMPLETE MARKET SCAN ----------

async function scanAll() {

  if (

    !isScannerReady() ||

    state.scanLocks.ALL

  ) return null;

  state.scanLocks.ALL = true;

  console.log(

    '[FULL MARKET SCAN START]'

  );

  try {

    // Indexes first.

    await scanIndexes();

    // NSE F&O stocks second.

    await scanStocks();

    return {

      index:

        scanStatistics.INDEX,

      stock:

        scanStatistics.STOCK,

      completedAt:

        new Date().toISOString()

    };

  } finally {

    state.scanLocks.ALL = false;

    console.log(

      '[FULL MARKET SCAN FINISHED]'

    );

  }

}

// ---------- SCANNER DASHBOARD STATUS ----------

function getScannerStatus() {

  return {

    version:

      CONFIG.VERSION,

    ready:

      state.ready,

    scannerReady:

      isScannerReady(),

    marketOpen:

      isMarketOpen(),

    scanTime:

      isScanTime(),

    masterDate,

    masterRefreshing:

      Boolean(masterRefresh),

    indexes:

      state.indexes.length,

    stocks:

      state.stocks.length,

    options:

      state.options.length,

    indexScanning:

      state.scanLocks.INDEX,

    stockScanning:

      state.scanLocks.STOCK,

    fullScanning:

      state.scanLocks.ALL,

    lastScan:

      state.lastScan,

    indexStatistics:

      scanStatistics.INDEX,

    stockStatistics:

      scanStatistics.STOCK,

    totalSignals:

      state.signals.length,

    pendingSignals:

      pendingSignalKeys.size,

    activeOptions:

      getTrackedOptionKeys().length,

    ramMB:

      Math.round(

        process.memoryUsage().rss /

        1048576

      ),

    concurrency:

      CONFIG.CONCURRENCY,

    dataSource: 'UPSTOX',

    autoOrder: false,

    manualTradeOnly: true,

    updatedAt:

      new Date().toISOString()

  };

}

// ---------- PART 10A LOGS ----------

console.log('[INDEX SCANNER READY]');

console.log('[NIFTY SCANNER READY]');

console.log('[BANKNIFTY SCANNER READY]');

console.log('[FINNIFTY SCANNER READY]');

console.log('[SENSEX SCANNER READY]');

console.log('[NSE FNO STOCK SCANNER READY]');

console.log('[INDEX PRIORITY ENABLED]');

console.log('[STOCK CONCURRENCY 2]');

console.log('[COMPLETED CANDLE VALIDATION]');

console.log('[5 OF 5 SIGNAL ENGINE CONNECTED]');

console.log('[V16 ADVANCED ENGINE CONNECTED]');

console.log('[AUTOMATIC STRIKE CONNECTED]');

console.log('[RISK REWARD ENGINE CONNECTED]');

console.log('[DUPLICATE PROTECTION CONNECTED]');

console.log('[LIVE OPTION TRACKING CONNECTED]');

console.log('[SCANNER ERROR PROTECTION READY]');

console.log('[SCAN STATISTICS READY]');

console.log('[LOW RAM SCANNER READY]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ========== PART 10B START ==========

// ---------- SCHEDULER CONFIGURATION ----------

const SCHEDULER_CONFIG = {

  CHECK_INTERVAL_MS: 5000,

  SCAN_INTERVAL_MINUTES: 5,

  CANDLE_DELAY_SECONDS: 15,

  MASTER_RETRY_MS: 60000,

  WEEKEND_PROTECTION: true,

  HOLIDAY_PROTECTION: true

};

// ---------- MARKET HOLIDAY CONFIG ----------

const MARKET_HOLIDAYS = new Set(

  String(

    process.env.MARKET_HOLIDAYS || ''

  )

    .split(',')

    .map(date => date.trim())

    .filter(date =>

      /^\d{4}-\d{2}-\d{2}$/.test(date)

    )

);

// ---------- SCHEDULER STATE ----------

let autoScannerTimer = null;

let schedulerBusy = false;

let schedulerEnabled = false;

let lastIndexScanSlot = '';

let lastStockScanSlot = '';

let schedulerDate = '';

let lastMasterAttempt = 0;

let lastSessionStatus = '';

let lastSchedulerCheck = null;

let lastPerformanceLogDate = '';

// ---------- TRADING DAY VALIDATION ----------

function isTradingDay(

  date = istDate()

) {

  const day = new Date(

    date + 'T00:00:00Z'

  ).getUTCDay();

  if (!Number.isFinite(day)) {

    return false;

  }

  if (

    SCHEDULER_CONFIG.WEEKEND_PROTECTION &&

    (day === 0 || day === 6)

  ) return false;

  if (

    SCHEDULER_CONFIG.HOLIDAY_PROTECTION &&

    MARKET_HOLIDAYS.has(date)

  ) return false;

  return true;

}

// ---------- SCHEDULER SESSION ----------

function getSchedulerSession() {

  const today = istDate();

  if (!isTradingDay(today)) {

    return 'NON_TRADING_DAY';

  }

  const t = getCandleMarketTime();

  const minutes =

    t.hour * 60 + t.minute;

  const startMinutes =

    CONFIG.MORNING_SCAN_HOUR * 60 +

    CONFIG.MORNING_SCAN_MINUTE;

  if (minutes < startMinutes) {

    return 'PRE_SCAN';

  }

  if (minutes >= 930) {

    return 'MARKET_CLOSED';

  }

  return 'SCAN_HOURS';

}

// ---------- SESSION CHANGE LOG ----------

function updateSchedulerSession(status) {

  if (lastSessionStatus === status) {

    return;

  }

  lastSessionStatus = status;

  console.log(

    '[SCHEDULER SESSION]',

    status,

    istDate()

  );

}

// ---------- DAILY RESET ----------

function resetDailyScheduler() {

  const today = istDate();

  if (schedulerDate === today) {

    return false;

  }

  schedulerDate = today;

  lastIndexScanSlot = '';

  lastStockScanSlot = '';

  lastMasterAttempt = 0;

  lastSessionStatus = '';

  // Keep previous signal history.

  cleanupDuplicateKeys();

  cleanupHistoryAndSignals();

  console.log(

    '[NEW DAY SCHEDULER RESET]',

    today

  );

  return true;

}

// ---------- DAILY INSTRUMENT REFRESH ----------

async function refreshSchedulerMaster() {

  if (

    state.ready &&

    masterDate === istDate() &&

    !masterRefresh

  ) return true;

  if (

    masterRefresh ||

    state.scanLocks.INDEX ||

    state.scanLocks.STOCK ||

    state.scanLocks.ALL

  ) return false;

  const now = Date.now();

  if (

    now - lastMasterAttempt <

    SCHEDULER_CONFIG.MASTER_RETRY_MS

  ) return false;

  lastMasterAttempt = now;

  console.log(

    '[DAILY INSTRUMENT REFRESH START]'

  );

  try {

    if (!state.ready) {

      await loadInstruments();

    } else {

      await ensureDailyMaster();

    }

    const ready = Boolean(

      state.ready &&

      masterDate === istDate() &&

      !masterRefresh

    );

    console.log(

      ready

        ? '[DAILY INSTRUMENT REFRESH SUCCESS]'

        : '[DAILY INSTRUMENT REFRESH WAIT]'

    );

    return ready;

  } catch (error) {

    saveScannerError(

      { symbol: 'MASTER REFRESH' },

      error

    );

    return false;

  }

}

// ---------- COMPLETED CANDLE SLOT ----------

function getCurrentScanSlot() {

  if (!isTradingDay()) return null;

  if (!isScanTime()) return null;

  const t = getCandleMarketTime();

  const minutes =

    t.hour * 60 + t.minute;

  const elapsedSeconds =

    (

      minutes %

      SCHEDULER_CONFIG.SCAN_INTERVAL_MINUTES

    ) * 60 + t.second;

  // Wait for completed candle API update.

  if (

    elapsedSeconds <

    SCHEDULER_CONFIG.CANDLE_DELAY_SECONDS

  ) return null;

  const candleTime =

    expectedCompletedCandle();

  if (!Number.isFinite(candleTime)) {

    return null;

  }

  return [

    istDate(),

    candleTime

  ].join('|');

}

// ---------- AUTOMATIC INDEX SCAN ----------

function launchScheduledIndexScan(slot) {

  if (

    !schedulerEnabled ||

    !isScannerReady() ||

    state.scanLocks.INDEX ||

    state.scanLocks.ALL ||

    lastIndexScanSlot === slot

  ) return false;

  lastIndexScanSlot = slot;

  console.log(

    '[SCHEDULED INDEX SCAN]',

    slot

  );

  scanIndexes()

    .catch(error => {

      saveScannerError(

        { symbol: 'INDEX SCHEDULER' },

        error

      );

    });

  return true;

}

// ---------- AUTOMATIC STOCK SCAN ----------

function launchScheduledStockScan(slot) {

  if (

    !schedulerEnabled ||

    !isScannerReady() ||

    state.scanLocks.STOCK ||

    state.scanLocks.INDEX ||

    state.scanLocks.ALL ||

    lastStockScanSlot === slot

  ) return false;

  lastStockScanSlot = slot;

  console.log(

    '[SCHEDULED STOCK SCAN]',

    slot

  );

  scanStocks()

    .catch(error => {

      saveScannerError(

        { symbol: 'STOCK SCHEDULER' },

        error

      );

    });

  return true;

}

// ---------- MARKET CLOSE HANDLER ----------

function handleSchedulerMarketClose() {

  const today = istDate();

  if (

    state.scanLocks.INDEX ||

    state.scanLocks.STOCK ||

    state.scanLocks.ALL

  ) return;

  if (lastPerformanceLogDate === today) {

    return;

  }

  syncFinalPnLHistory();

  cleanupHistoryAndSignals();

  logDailyPerformance();

  lastPerformanceLogDate = today;

  console.log(

    '[MARKET CLOSED SCANNING STOPPED]'

  );

  console.log(

    '[NEXT TRADING DAY WAITING]'

  );

}

// ---------- MAIN SCHEDULER ----------

async function runAutoScheduler() {

  if (

    !schedulerEnabled ||

    !CONFIG.AUTO_SCAN_ENABLED ||

    schedulerBusy

  ) return;

  schedulerBusy = true;

  try {

    lastSchedulerCheck =

      new Date().toISOString();

    // ---------- NEW DAY RESET ----------

    resetDailyScheduler();

    const session =

      getSchedulerSession();

    updateSchedulerSession(session);

    // ---------- WEEKEND HOLIDAY ----------

    if (session === 'NON_TRADING_DAY') {

      return;

    }

    // ---------- MARKET CLOSE ----------

    if (session === 'MARKET_CLOSED') {

      handleSchedulerMarketClose();

      return;

    }

    // ---------- ACCESS TOKEN ----------

    if (!TOKEN) {

      return;

    }

    // ---------- DAILY MASTER REFRESH ----------

    const t = getCandleMarketTime();

    const minutes =

      t.hour * 60 + t.minute;

    // Refresh instruments from 09:00 AM.

    if (minutes < 540) {

      return;

    }

    const masterReady =

      await refreshSchedulerMaster();

    if (

      !masterReady ||

      !schedulerEnabled

    ) return;

    // ---------- FIRST SCAN 09:20 ----------

    if (session !== 'SCAN_HOURS') {

      return;

    }

    if (!isScannerReady()) {

      return;

    }

    // ---------- COMPLETED CANDLE SLOT ----------

    const slot = getCurrentScanSlot();

    if (!slot) return;

    // ---------- INDEX PRIORITY ----------

    launchScheduledIndexScan(slot);

    // Stock scan waits until index scan finishes.

    launchScheduledStockScan(slot);

  } catch (error) {

    saveScannerError(

      { symbol: 'AUTO SCHEDULER' },

      error

    );

  } finally {

    schedulerBusy = false;

  }

}

// ---------- START AUTO SCANNER ----------

function startAutoScanner() {

  if (

    autoScannerTimer ||

    !CONFIG.AUTO_SCAN_ENABLED

  ) return;

  schedulerEnabled = true;

  console.log(

    '[AUTO SCANNER STARTED]'

  );

  console.log(

    '[FIRST SCAN 09:20 AM IST]'

  );

  console.log(

    '[CANDLE UPDATE DELAY 15 SECONDS]'

  );

  console.log(

    '[INDEX 5 MINUTE AUTO SCAN]'

  );

  console.log(

    '[STOCK 5 MINUTE SCAN SCHEDULE]'

  );

  console.log(

    '[STOCK DAILY EMA ENABLED]'

  );

  autoScannerTimer = setInterval(

    () => {

      runAutoScheduler().catch(error => {

        saveScannerError(

          { symbol: 'SCHEDULER TIMER' },

          error

        );

      });

    },

    SCHEDULER_CONFIG.CHECK_INTERVAL_MS

  );

  autoScannerTimer.unref();

  // Immediate scheduler check.

  runAutoScheduler().catch(error => {

    saveScannerError(

      { symbol: 'SCHEDULER START' },

      error

    );

  });

}

// ---------- STOP AUTO SCANNER ----------

function stopAutoScanner() {

  schedulerEnabled = false;

  if (autoScannerTimer) {

    clearInterval(autoScannerTimer);

    autoScannerTimer = null;

  }

  console.log(

    '[AUTO SCANNER STOPPED]'

  );

}

// ---------- SCHEDULER DASHBOARD STATUS ----------

function getSchedulerStatus() {

  return {

    enabled:

      CONFIG.AUTO_SCAN_ENABLED,

    running:

      Boolean(autoScannerTimer) &&

      schedulerEnabled,

    busy:

      schedulerBusy,

    timezone:

      'Asia/Kolkata',

    tradingDay:

      isTradingDay(),

    session:

      getSchedulerSession(),

    schedulerDate,

    firstScan:

      '09:20 AM IST',

    marketClose:

      '03:30 PM IST',

    scanIntervalMinutes:

      SCHEDULER_CONFIG

        .SCAN_INTERVAL_MINUTES,

    checkIntervalMs:

      SCHEDULER_CONFIG

        .CHECK_INTERVAL_MS,

    candleDelaySeconds:

      SCHEDULER_CONFIG

        .CANDLE_DELAY_SECONDS,

    lastIndexScanSlot,

    lastStockScanSlot,

    lastSchedulerCheck,

    indexScanning:

      state.scanLocks.INDEX,

    stockScanning:

      state.scanLocks.STOCK,

    masterDate,

    masterRefreshing:

      Boolean(masterRefresh),

    holidayCount:

      MARKET_HOLIDAYS.size,

    holidayCalendarConfigured:

      MARKET_HOLIDAYS.size > 0,

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ---------- PART 10B LOGS ----------

console.log('[AUTO SCHEDULER ENGINE READY]');

console.log('[MORNING 09:20 SCAN CONFIG]');

console.log('[5 MINUTE INDEX SCHEDULER READY]');

console.log('[STOCK AUTO SCHEDULER READY]');

console.log('[INDEX PRIORITY SCHEDULER READY]');

console.log('[15 SECOND CANDLE DELAY READY]');

console.log('[5 SECOND SCHEDULER CHECK READY]');

console.log('[DUPLICATE SCAN SLOT PROTECTION]');

console.log('[SCHEDULER OVERLAP PROTECTION]');

console.log('[DAILY INSTRUMENT REFRESH READY]');

console.log('[MASTER RETRY PROTECTION READY]');

console.log('[WEEKEND PROTECTION READY]');

console.log('[CONFIGURABLE HOLIDAY PROTECTION]');

console.log('[MARKET CLOSE PROTECTION READY]');

console.log('[NEXT DAY RESET READY]');

console.log('[DAILY PERFORMANCE LOG READY]');

console.log('[SCHEDULER STATUS API READY]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ========== PART 10C START ==========

// ---------- DASHBOARD CONFIG ----------

const DASHBOARD_CONFIG = {

  CACHE_MS: 1000,

  MAX_HISTORY: 200,

  MAX_CONFIRMATIONS: 220

};

// ---------- DASHBOARD CACHE ----------

let dashboardCache = null;

let dashboardCacheTime = 0;

// ---------- CACHE INVALIDATION ----------

function invalidateDashboardCache() {

  dashboardCache = null;

  dashboardCacheTime = 0;

}

// ---------- RAM STATUS ----------

function getRAMStatus() {

  const memory = process.memoryUsage();

  const rssMB = Math.round(

    memory.rss / 1048576

  );

  return {

    rssMB,

    heapUsedMB: round2(

      memory.heapUsed / 1048576

    ),

    heapTotalMB: round2(

      memory.heapTotal / 1048576

    ),

    externalMB: round2(

      memory.external / 1048576

    ),

    targetMB: CONFIG.RAM_TARGET_MB,

    warningMB: CONFIG.RAM_WARNING_MB,

    status:

      rssMB >= CONFIG.RAM_WARNING_MB

        ? 'WARNING'

        : rssMB >= CONFIG.RAM_TARGET_MB

          ? 'HIGH'

          : 'NORMAL',

    historicalCache:

      state.historicalCache.size,

    dailyCache:

      state.dailyCache.size,

    liveIndexCache:

      state.livePrices.size,

    liveOptionCache:

      state.optionPrices.size,

    signalRecords:

      state.signals.length,

    trackingRecords:

      optionTracking.size

  };

}

// ---------- CONFIRMATION DASHBOARD ----------

function formatDashboardConfirmation(data) {

  if (!data) return null;

  const fresh = Boolean(

    data.dataAvailable &&

    data.candleTime &&

    isFreshCandle({

      time: data.candleTime

    }) &&

    isMarketOpen() &&

    isTradingDay()

  );

  return {

    ...data,

    fresh,

    stale: !fresh,

    signal: fresh

      ? data.signal

      : 'WAIT',

    tradeReady: Boolean(

      fresh && data.tradeReady

    ),

    confirmationStatus: fresh

      ? 'CURRENT'

      : 'STALE_OR_UNAVAILABLE',

    dataSource: 'UPSTOX'

  };

}

// ---------- ALL CONFIRMATIONS ----------

function getDashboardConfirmations() {

  const indexes = INDEX_NAMES.map(

    symbol => {

      const data =

        state.indexConfirmation.get(

          symbol

        );

      return formatDashboardConfirmation(

        data

      ) || {

        symbol,

        marketType: 'INDEX',

        signal: 'WAIT',

        buyCount: null,

        sellCount: null,

        fresh: false,

        tradeReady: false

      };

    }

  );

  const stocks = [

    ...state.stockConfirmation.values()

  ]

    .slice(

      0,

      DASHBOARD_CONFIG.MAX_CONFIRMATIONS

    )

    .map(

      formatDashboardConfirmation

    )

    .filter(Boolean);

  return {

    status: 'OK',

    indexes,

    stocks,

    indexCount: indexes.length,

    stockCount: stocks.length,

    baseConditionsRequired:

      CONFIG.MIN_CONDITIONS,

    advancedConditionsRequired:

      CONFIG.MIN_ADVANCED_CONDITIONS,

    shadowMode:

      CONFIG.V16_SHADOW_MODE,

    protectionEnabled:

      CONFIG.V16_PROTECTION_ENABLED,

    updatedAt:

      new Date().toISOString()

  };

}

// ---------- V16 FEATURE STATUS ----------

function getV16FeatureStatus() {

  return {

    version: CONFIG.VERSION,

    baseConfirmation: '5/5',

    advancedConfirmation: '4/4',

    maximumConfirmation: '9/9',

    shadowMode:

      CONFIG.V16_SHADOW_MODE,

    advancedProtectionEnabled:

      CONFIG.V16_PROTECTION_ENABLED,

    emaGap: {

      enabled:

        CONFIG.EMA_GAP_FILTER_ENABLED,

      minimumPercent:

        CONFIG.MIN_EMA_GAP_PERCENT

    },

    oiStrength: {

      enabled:

        CONFIG.OI_STRENGTH_FILTER_ENABLED,

      minimumPercent:

        CONFIG.MIN_OI_CHANGE_PERCENT

    },

    adx: {

      enabled:

        CONFIG.ADX_FILTER_ENABLED,

      period: CONFIG.ADX_PERIOD,

      minimum: CONFIG.MIN_ADX

    },

    vwap: {

      enabled:

        CONFIG.V16_VWAP_ENABLED

    },

    volumeMultiplier:

      CONFIG.VOLUME_MULTIPLIER,

    continuousMonitoring:

      CONFIG.CONTINUOUS_MONITORING,

    earlyExitWarning:

      CONFIG.EARLY_EXIT_ENABLED,

    stopLossDetection:

      CONFIG.SL_EXIT_ENABLED,

    targetDetection:

      CONFIG.TARGET_EXIT_ENABLED,

    finalPnLLock:

      CONFIG.FINAL_PNL_LOCK_ENABLED,

    duplicateProtection:

      CONFIG.DUPLICATE_SIGNAL_PROTECTION,

    expiryProtection:

      CONFIG.EXPIRY_PROTECTION_ENABLED,

    riskFilterEnabled:

      CONFIG.RISK_FILTER_ENABLED,

    riskPerLotDisplay:

      CONFIG.RISK_PER_LOT_ENABLED,

    rewardPerLotDisplay:

      CONFIG.REWARD_PER_LOT_ENABLED,

    liveRefreshMs:

      CONFIG.LIVE_REFRESH_MS,

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ---------- FULL LIVE DASHBOARD ----------

function getLiveDashboard() {

  const now = Date.now();

  // ---------- CACHE PROTECTION ----------

  if (

    dashboardCache &&

    now - dashboardCacheTime <

      DASHBOARD_CONFIG.CACHE_MS

  ) {

    return dashboardCache;

  }

  // ---------- FINAL PNL SYNC ----------

  syncFinalPnLHistory();

  // ---------- SIGNAL HISTORY ----------

  const history = getSignalHistory()

    .slice(

      0,

      DASHBOARD_CONFIG.MAX_HISTORY

    );

  const today = istDate();

  const alerts = history.filter(

    alert => {

      const time = Date.parse(

        alert.alertTime

      );

      return Number.isFinite(time) &&

        istDate(new Date(time)) === today;

    }

  );

  // ---------- BULLISH SIGNALS ----------

  const bullish = alerts.filter(

    alert =>

      alert.signal === 'VERY_STRONG_BUY'

  );

  // ---------- BEARISH SIGNALS ----------

  const bearish = alerts.filter(

    alert =>

      alert.signal === 'VERY_STRONG_SELL'

  );

  // ---------- INDEX SIGNALS ----------

  const indexSignals = alerts.filter(

    alert =>

      alert.marketType === 'INDEX'

  );

  // ---------- STOCK SIGNALS ----------

  const stockSignals = alerts.filter(

    alert =>

      alert.marketType === 'STOCK'

  );

  // ---------- PERFORMANCE ----------

  const performance =

    calculateSignalPerformance(alerts);

  const feed = getLiveFeedStatus();

  const scanner = getScannerStatus();

  const scheduler = getSchedulerStatus();

  const memory = getRAMStatus();

  // ---------- DASHBOARD RESPONSE ----------

  dashboardCache = {

    status: 'OK',

    version: CONFIG.VERSION,

    ready: state.ready,

    marketOpen:

      isMarketOpen() && isTradingDay(),

    tradingDay: isTradingDay(),

    websocket: feed.status,

    websocketConnected: feed.connected,

    liveRefreshMs:

      CONFIG.LIVE_REFRESH_MS,

    dataSource: 'UPSTOX',

    timezone: 'Asia/Kolkata',

    // ---------- LIVE INDEX PRICES ----------

    indexes: getLiveIndexPrices(),

    // ---------- LIVE OPTION PRICES ----------

    optionPrices: getLiveOptionPrices(),

    // ---------- TECHNICAL CONFIRMATION ----------

    confirmations:

      getDashboardConfirmations(),

    features:

      getV16FeatureStatus(),

    // ---------- SIGNAL DATA ----------

    bullish,

    bearish,

    indexSignals,

    stockSignals,

    alerts,

    history,

    // ---------- SIGNAL COUNTS ----------

    totalSignals:

      performance.totalSignals,

    bullishCount:

      bullish.length,

    bearishCount:

      bearish.length,

    indexSignalCount:

      indexSignals.length,

    stockSignalCount:

      stockSignals.length,

    activeSignals:

      performance.activeSignals,

    closedSignals:

      performance.closedSignals,

    holdCount:

      performance.holdCount,

    waitCount:

      performance.waitCount,

    earlyExitCount:

      performance.earlyExitCount,

    target1Hits:

      performance.target1Hits,

    target2Hits:

      performance.target2Hits,

    stopLossHits:

      performance.stopLossHits,

    // ---------- PROFIT LOSS ----------

    totalProfit:

      performance.totalProfit,

    totalLoss:

      performance.totalLoss,

    closedNetPnL:

      performance.closedNetPnL,

    activeNetPnL:

      performance.activeNetPnL,

    estimatedTotalPnL:

      performance.estimatedTotalPnL,

    winningSignals:

      performance.winningSignals,

    losingSignals:

      performance.losingSignals,

    breakevenSignals:

      performance.breakevenSignals,

    winRate:

      performance.winRate,

    profitFactor:

      performance.profitFactor,

    pnlTrackedSignals:

      performance.pnlTrackedSignals,

    pnlCoveragePercent:

      performance.pnlCoveragePercent,

    pnlComplete:

      performance.pnlComplete,

    performance,

    // ---------- SCANNER STATUS ----------

    lastScan: state.lastScan,

    scanning: Boolean(

      state.scanLocks.INDEX ||

      state.scanLocks.STOCK ||

      state.scanLocks.ALL

    ),

    stockCount: state.stocks.length,

    indexCount: state.indexes.length,

    optionCount: state.options.length,

    scanner,

    scheduler,

    // ---------- WEBSOCKET STATUS ----------

    liveFeed: feed,

    subscribedCount:

      subscribedKeys.size,

    liveIndexCount:

      state.livePrices.size,

    trackedOptions:

      state.optionPrices.size,

    // ---------- MEMORY ----------

    memory,

    ramMB: memory.rssMB,

    historyMemory:

      getHistoryMemoryStatus(),

    // ---------- SAFETY ----------

    pnlEstimated: true,

    pnlQuantityMode:

      'ONE_LOT_PER_SIGNAL',

    actualTradingPnL: false,

    chargesIncluded: false,

    persistentHistory: false,

    riskFilterEnabled:

      CONFIG.RISK_FILTER_ENABLED,

    autoOrder: false,

    manualTradeOnly: true,

    updatedAt:

      new Date(now).toISOString()

  };

  dashboardCacheTime = now;

  return dashboardCache;

}

// ---------- STANDARD API RESPONSE ----------

function createSignalResponse(signals) {

  return {

    status: 'OK',

    version: CONFIG.VERSION,

    count: signals.length,

    signals,

    pnlEstimated: true,

    dataSource: 'UPSTOX',

    updatedAt:

      new Date().toISOString()

  };

}

// ---------- DASHBOARD API ROUTER ----------

// Authentication must be completed
// before calling this function.

function handleLiveDashboardAPI(

  path,

  send,

  query = new URLSearchParams()

) {

  // ---------- FULL DASHBOARD ----------

  if (path === '/api/dashboard') {

    send(200, getLiveDashboard());

    return true;

  }

  // ---------- LIVE INDEX PRICES ----------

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

  // ---------- LIVE OPTION PRICES ----------

  if (path === '/api/option-prices') {

    const options = getLiveOptionPrices();

    send(200, {

      status: 'OK',

      count: options.length,

      options,

      dataSource: 'UPSTOX',

      updatedAt:

        new Date().toISOString()

    });

    return true;

  }

  // ---------- BULLISH SIGNALS ----------

  if (path === '/api/bullish') {

    send(

      200,

      createSignalResponse(

        getBullishSignals()

      )

    );

    return true;

  }

  // ---------- BEARISH SIGNALS ----------

  if (path === '/api/bearish') {

    send(

      200,

      createSignalResponse(

        getBearishSignals()

      )

    );

    return true;

  }

  // ---------- INDEX SIGNALS ----------

  if (

    path === '/api/index-signals' ||

    path === '/api/index-sell-scan'

  ) {

    send(

      200,

      createSignalResponse(

        getIndexSignals()

      )

    );

    return true;

  }

  // ---------- STOCK SIGNALS ----------

  if (path === '/api/stock-signals') {

    send(

      200,

      createSignalResponse(

        getStockSignals()

      )

    );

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

      alerts,

      pnlEstimated: true

    });

    return true;

  }

  // ---------- SIGNAL HISTORY ----------

  if (

    path === '/api/history' ||

    path === '/api/signals'

  ) {

    send(

      200,

      createSignalResponse(

        getSignalHistory()

      )

    );

    return true;

  }

  // ---------- ACTIVE SIGNALS ----------

  if (path === '/api/active-signals') {

    send(

      200,

      createSignalResponse(

        getActiveSignals()

      )

    );

    return true;

  }

  // ---------- CLOSED SIGNALS ----------

  if (path === '/api/closed-signals') {

    send(

      200,

      createSignalResponse(

        getClosedSignals()

      )

    );

    return true;

  }

  // ---------- FINAL PNL HISTORY ----------

  if (path === '/api/final-pnl') {

    const records = getFinalPnLHistory();

    send(200, {

      status: 'OK',

      count: records.length,

      records,

      pnlEstimated: true

    });

    return true;

  }

  // ---------- CONFIRMATIONS ----------

  if (path === '/api/confirmations') {

    send(

      200,

      getDashboardConfirmations()

    );

    return true;

  }

  // ---------- DAILY PERFORMANCE ----------

  if (path === '/api/performance') {

    const date = query.get('date') ||

      istDate();

    const performance =

      getDailyPerformance(date);

    if (!performance) {

      send(400, {

        status: 'ERROR',

        message: 'INVALID DATE'

      });

      return true;

    }

    send(200, performance);

    return true;

  }

  // ---------- INDEX PERFORMANCE ----------

  if (path === '/api/index-performance') {

    send(200, getIndexPerformance());

    return true;

  }

  // ---------- STOCK PERFORMANCE ----------

  if (path === '/api/stock-performance') {

    send(200, getStockPerformance());

    return true;

  }

  // ---------- LIVE FEED STATUS ----------

  if (path === '/api/live-status') {

    send(200, {

      status: 'OK',

      ...getLiveFeedStatus()

    });

    return true;

  }

  // ---------- SCANNER STATUS ----------

  if (path === '/api/scanner-status') {

    send(200, getScannerStatus());

    return true;

  }

  // ---------- SCHEDULER STATUS ----------

  if (path === '/api/scheduler-status') {

    send(200, getSchedulerStatus());

    return true;

  }

  // ---------- FEATURE STATUS ----------

  if (path === '/api/features') {

    send(200, getV16FeatureStatus());

    return true;

  }

  // ---------- RAM STATUS ----------

  if (path === '/api/ram') {

    send(200, getRAMStatus());

    return true;

  }

  // ---------- HISTORY MEMORY ----------

  if (path === '/api/history-status') {

    send(200, getHistoryMemoryStatus());

    return true;

  }

  // ---------- NSE FNO STOCK LIST ----------

  if (path === '/api/fno-stocks') {

    const stocks = getStockScanItems();

    send(200, {

      status: 'OK',

      count: stocks.length,

      stocks

    });

    return true;

  }

  return false;

}

// ---------- PART 10C LOGS ----------

console.log('[LIVE DASHBOARD API READY]');

console.log('[1000 MS DASHBOARD CACHE READY]');

console.log('[LIVE INDEX PRICE API READY]');

console.log('[LIVE OPTION LTP API READY]');

console.log('[5 OF 5 CONFIRMATION API READY]');

console.log('[9 OF 9 CONFIRMATION API READY]');

console.log('[BULLISH BEARISH API READY]');

console.log('[INDEX STOCK SIGNAL API READY]');

console.log('[LIVE ALERT API READY]');

console.log('[SIGNAL HISTORY API READY]');

console.log('[ACTIVE CLOSED SIGNAL API READY]');

console.log('[FINAL PNL API READY]');

console.log('[DAILY PERFORMANCE API READY]');

console.log('[INDEX PERFORMANCE API READY]');

console.log('[STOCK PERFORMANCE API READY]');

console.log('[SCANNER STATUS API READY]');

console.log('[SCHEDULER STATUS API READY]');

console.log('[V16 FEATURE STATUS API READY]');

console.log('[RAM STATUS API READY]');

console.log('[NSE FNO STOCK LIST API READY]');

console.log('[LOW RAM DASHBOARD CACHE READY]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ========== PART 10D START ==========

// ---------- HTTP MODULES ----------

const v16Fs = require('fs');

const v16Path = require('path');

// ---------- SERVER SECURITY CONFIG ----------

const HTTP_CONFIG = {

  REQUEST_TIMEOUT_MS: 30000,

  HEADERS_TIMEOUT_MS: 15000,

  KEEP_ALIVE_TIMEOUT_MS: 5000,

  MAX_HEADER_SIZE: 16384,

  MAX_REQUESTS_PER_SOCKET: 1000,

  API_KEY_REQUIRED: true

};

// ---------- SECURITY HEADERS ----------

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

  res.setHeader(

    'Permissions-Policy',

    'camera=(), microphone=(), geolocation=()'

  );

  res.setHeader(

    'Content-Security-Policy',

    "default-src 'self'; " +

    "script-src 'self' 'unsafe-inline'; " +

    "style-src 'self' 'unsafe-inline'; " +

    "connect-src 'self'; " +

    "img-src 'self' data:; " +

    "object-src 'none'; " +

    "frame-ancestors 'none'; " +

    "base-uri 'none'"

  );

}

// ---------- SECURE API KEY COMPARISON ----------

function isAuthorized(req) {

  if (

    typeof SERVER_API_KEY !== 'string' ||

    !SERVER_API_KEY.trim()

  ) return false;

  let supplied =

    req.headers['x-api-key'];

  if (!supplied) {

    const authorization =

      req.headers.authorization;

    if (

      typeof authorization === 'string' &&

      authorization.startsWith('Bearer ')

    ) {

      supplied = authorization.slice(7);

    }

  }

  if (

    typeof supplied !== 'string' ||

    !supplied ||

    supplied.length > 4096

  ) return false;

  const expectedHash = crypto

    .createHash('sha256')

    .update(SERVER_API_KEY)

    .digest();

  const suppliedHash = crypto

    .createHash('sha256')

    .update(supplied)

    .digest();

  return crypto.timingSafeEqual(

    expectedHash,

    suppliedHash

  );

}

// ---------- SAFE JSON RESPONSE ----------

function sendJSON(res, status, data) {

  if (

    res.writableEnded ||

    res.destroyed

  ) return;

  const body = JSON.stringify(data);

  res.writeHead(status, {

    'Content-Type':

      'application/json; charset=utf-8',

    'Content-Length':

      Buffer.byteLength(body),

    'Cache-Control': 'no-store'

  });

  res.end(body);

}

// ---------- PUBLIC HEALTH CHECK ----------

function getHealthStatus() {

  return {

    status: 'OK',

    version: CONFIG.VERSION,

    ready: state.ready,

    uptimeSeconds:

      Math.floor(process.uptime()),

    timestamp:

      new Date().toISOString()

  };

}

// ---------- SECURE STATIC FILE ----------

function sendStaticFile(

  res,

  filename,

  contentType

) {

  const allowedFiles = [

    'index.html',

    'manifest.json',

    'sw.js',

    'icon-192.png',

    'icon-512.png'

  ];

  if (!allowedFiles.includes(filename)) {

    return sendJSON(res, 403, {

      status: 'ERROR',

      message: 'FILE NOT ALLOWED'

    });

  }

  const filePath = v16Path.join(

    __dirname,

    filename

  );

  v16Fs.stat(filePath, (error, stats) => {

    if (

      res.destroyed ||

      res.writableEnded

    ) return;

    if (error || !stats.isFile()) {

      return sendJSON(res, 404, {

        status: 'ERROR',

        message: 'FILE NOT FOUND'

      });

    }

    res.writeHead(200, {

      'Content-Type': contentType,

      'Content-Length': stats.size,

      'Cache-Control': 'no-store'

    });

    const stream =

      v16Fs.createReadStream(filePath);

    stream.on('error', () => {

      res.destroy();

    });

    res.on('close', () => {

      stream.destroy();

    });

    stream.pipe(res);

  });

}

// ---------- MANUAL SCAN API ----------

function handleManualScan(

  res,

  scanType

) {

  if (

    !['INDEX', 'STOCK', 'ALL']

      .includes(scanType)

  ) {

    return sendJSON(res, 400, {

      status: 'ERROR',

      message: 'INVALID SCAN TYPE'

    });

  }

  // ---------- HOLIDAY PROTECTION ----------

  if (!isTradingDay()) {

    return sendJSON(res, 400, {

      status: 'WAIT',

      message: 'NON TRADING DAY'

    });

  }

  // ---------- SCANNER READINESS ----------

  if (

    !state.ready ||

    masterRefresh ||

    masterDate !== istDate() ||

    !TOKEN

  ) {

    return sendJSON(res, 503, {

      status: 'WAIT',

      message: 'SCANNER INITIALIZING'

    });

  }

  // ---------- MARKET TIME PROTECTION ----------

  if (!isScanTime()) {

    return sendJSON(res, 400, {

      status: 'WAIT',

      message: 'OUTSIDE SCAN HOURS'

    });

  }

  // ---------- CANDLE DELAY PROTECTION ----------

  if (!getCurrentScanSlot()) {

    return sendJSON(res, 409, {

      status: 'WAIT',

      message: 'WAITING FOR COMPLETED CANDLE'

    });

  }

  // ---------- DUPLICATE SCAN PROTECTION ----------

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

  // ---------- SELECT SCANNER ----------

  let task;

  if (scanType === 'INDEX') {

    task = scanIndexes();

  } else if (scanType === 'STOCK') {

    task = scanStocks();

  } else {

    task = scanAll();

  }

  task

    .then(() => {

      invalidateDashboardCache();

    })

    .catch(error => {

      saveScannerError(

        { symbol: 'MANUAL SCAN' },

        error

      );

    });

  console.log(

    '[MANUAL SCAN ACCEPTED]',

    scanType

  );

  return sendJSON(res, 202, {

    status: 'ACCEPTED',

    message: 'SCAN REQUEST ACCEPTED',

    scanType,

    autoOrder: false,

    manualTradeOnly: true

  });

}

// ---------- HTTP SERVER ----------

const server = http.createServer(

  {

    maxHeaderSize:

      HTTP_CONFIG.MAX_HEADER_SIZE

  },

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

        res.setHeader(

          'Allow',

          'GET, POST'

        );

        return sendJSON(res, 405, {

          status: 'ERROR',

          message: 'METHOD NOT ALLOWED'

        });

      }

      // ---------- PUBLIC HEALTH ----------

      if (

        method === 'GET' &&

        route === '/health'

      ) {

        return sendJSON(

          res,

          200,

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

      // ---------- PWA ICONS ----------

      if (

        method === 'GET' &&

        [

          '/icon-192.png',

          '/icon-512.png'

        ].includes(route)

      ) {

        return sendStaticFile(

          res,

          route.slice(1),

          'image/png'

        );

      }

      // ---------- API KEY SECURITY ----------

      if (route.startsWith('/api/')) {

        if (!SERVER_API_KEY) {

          return sendJSON(res, 503, {

            status: 'ERROR',

            message: 'API SECURITY NOT CONFIGURED'

          });

        }

        if (!isAuthorized(req)) {

          return sendJSON(res, 401, {

            status: 'ERROR',

            message: 'UNAUTHORIZED'

          });

        }

      }

      // ---------- LOGIN VALIDATION ----------

      if (

        method === 'POST' &&

        route === '/api/login'

      ) {

        return sendJSON(res, 200, {

          status: 'OK',

          authenticated: true,

          version: CONFIG.VERSION

        });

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

      // ---------- MANUAL SCAN ROUTES ----------

      if (

        method === 'POST' &&

        route === '/api/scan'

      ) {

        const scanType = String(

          url.searchParams.get('type') ||

          'ALL'

        ).toUpperCase();

        return handleManualScan(

          res,

          scanType

        );

      }

      if (

        method === 'POST' &&

        (

          route === '/api/scan/index' ||

          route === '/api/index-sell-scan'

        )

      ) {

        return handleManualScan(

          res,

          'INDEX'

        );

      }

      if (

        method === 'POST' &&

        route === '/api/scan/stock'

      ) {

        return handleManualScan(

          res,

          'STOCK'

        );

      }

      // ---------- SCANNER ERRORS ----------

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

      // ---------- LIVE DASHBOARD API ----------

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

            },

            url.searchParams

          );

        if (handled) return;

      }

      // ---------- UNKNOWN ROUTE ----------

      return sendJSON(res, 404, {

        status: 'ERROR',

        message: 'ROUTE NOT FOUND'

      });

    } catch (error) {

      console.error(

        '[HTTP SERVER ERROR]',

        safeMarketError(error)

      );

      if (!res.headersSent) {

        return sendJSON(res, 500, {

          status: 'ERROR',

          message: 'INTERNAL SERVER ERROR'

        });

      }

      res.destroy();

    }

  }

);

// ---------- HTTP TIMEOUT PROTECTION ----------

server.requestTimeout =

  HTTP_CONFIG.REQUEST_TIMEOUT_MS;

server.headersTimeout =

  HTTP_CONFIG.HEADERS_TIMEOUT_MS;

server.keepAliveTimeout =

  HTTP_CONFIG.KEEP_ALIVE_TIMEOUT_MS;

server.maxRequestsPerSocket =

  HTTP_CONFIG.MAX_REQUESTS_PER_SOCKET;

server.setTimeout(

  HTTP_CONFIG.REQUEST_TIMEOUT_MS,

  socket => {

    socket.destroy();

  }

);

// ---------- INVALID HTTP REQUEST ----------

server.on(

  'clientError',

  (error, socket) => {

    if (socket.writable) {

      socket.end(

        'HTTP/1.1 400 Bad Request\r\n' +

        'Connection: close\r\n' +

        'Content-Length: 0\r\n\r\n'

      );

    } else {

      socket.destroy();

    }

  }

);

// ---------- SERVER ERROR ----------

server.on('error', error => {

  console.error(

    '[SERVER ERROR]',

    safeMarketError(error)

  );

  process.exitCode = 1;

});

// ---------- PART 10D LOGS ----------

console.log('[HTTP SERVER CONFIG READY]');

console.log('[HEALTH CHECK READY]');

console.log('[DASHBOARD ROUTES READY]');

console.log('[API SECURITY READY]');

console.log('[SECURE KEY COMPARISON READY]');

console.log('[LOGIN VALIDATION READY]');

console.log('[UNAUTHORIZED ACCESS PROTECTION]');

console.log('[SECURITY HEADERS READY]');

console.log('[PWA STATIC FILE ROUTES READY]');

console.log('[MANUAL SCAN API READY]');

console.log('[MANUAL SCAN HOLIDAY PROTECTION]');

console.log('[MANUAL SCAN CANDLE PROTECTION]');

console.log('[SERVER TIMEOUT PROTECTION]');

console.log('[INVALID REQUEST PROTECTION]');

console.log('[PORT CONFIG]', CONFIG.PORT);

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ========== PART 11A START ==========

// ---------- STARTUP CONFIGURATION ----------

const STARTUP_CONFIG = {

  FIRST_RETRY_MS: 30000,

  MAX_RETRY_MS: 120000,

  MAX_INITIALIZATION_ATTEMPTS: 10,

  MIN_NODE_VERSION: 22

};

// ---------- STARTUP STATE ----------

let serverStarting = false;

let shuttingDown = false;

let initializationAttempts = 0;

let initializationRetryTimer = null;

let startupCompleted = false;

let startupTime = null;

// ---------- NODE VERSION VALIDATION ----------

function validateNodeVersion() {

  const major = Number(

    process.versions.node.split('.')[0]

  );

  if (

    !Number.isFinite(major) ||

    major < STARTUP_CONFIG.MIN_NODE_VERSION

  ) {

    throw new Error(

      'NODE VERSION 22 OR HIGHER REQUIRED'

    );

  }

  console.log(

    '[NODE VERSION]',

    process.version

  );

}

// ---------- ENVIRONMENT VALIDATION ----------

function validateEnvironment() {

  if (

    typeof TOKEN !== 'string' ||

    !TOKEN.trim()

  ) {

    throw new Error(

      'UPSTOX ACCESS TOKEN MISSING'

    );

  }

  if (

    typeof SERVER_API_KEY !== 'string' ||

    !SERVER_API_KEY.trim()

  ) {

    throw new Error(

      'SCANNER API KEY MISSING'

    );

  }

  if (

    typeof WebSocket !== 'function'

  ) {

    throw new Error(

      'NATIVE WEBSOCKET UNAVAILABLE'

    );

  }

  console.log(

    '[ENVIRONMENT VALIDATION SUCCESS]'

  );

  console.log(

    '[UPSTOX TOKEN CONFIGURED]'

  );

  console.log(

    '[API SECURITY CONFIGURED]'

  );

}

// ---------- INSTRUMENT VALIDATION ----------

function validateLoadedInstruments() {

  const loadedIndexes = new Set(

    getIndexScanItems().map(

      item => item.symbol

    )

  );

  const missingIndexes =

    INDEX_NAMES.filter(

      symbol =>

        !loadedIndexes.has(symbol)

    );

  if (missingIndexes.length) {

    throw new Error(

      'MISSING INDEXES: ' +

      missingIndexes.join(', ')

    );

  }

  if (!getStockScanItems().length) {

    throw new Error(

      'NSE FNO STOCK LOADING FAILED'

    );

  }

  if (!state.options.length) {

    throw new Error(

      'OPTION CONTRACT LOADING FAILED'

    );

  }

  if (masterDate !== istDate()) {

    throw new Error(

      'INSTRUMENT MASTER DATE INVALID'

    );

  }

  console.log(

    '[INSTRUMENT VALIDATION SUCCESS]'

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

}

// ---------- INITIALIZATION RETRY ----------

function scheduleInitializationRetry() {

  if (

    shuttingDown ||

    initializationRetryTimer

  ) return;

  if (

    initializationAttempts >=

    STARTUP_CONFIG.MAX_INITIALIZATION_ATTEMPTS

  ) {

    console.error(

      '[INITIALIZATION RETRY LIMIT REACHED]'

    );

    return;

  }

  const delay = Math.min(

    STARTUP_CONFIG.FIRST_RETRY_MS *

      Math.pow(

        2,

        Math.max(

          0,

          initializationAttempts - 1

        )

      ),

    STARTUP_CONFIG.MAX_RETRY_MS

  );

  console.log(

    '[INITIALIZATION RETRY]',

    delay,

    'ms'

  );

  initializationRetryTimer = setTimeout(

    () => {

      initializationRetryTimer = null;

      initializeScanner();

    },

    delay

  );

  initializationRetryTimer.unref();

}

// ---------- STARTUP FAILURE CLEANUP ----------

function stopStartupEngines() {

  const engines = [

    ['AUTO SCANNER', stopAutoScanner],

    ['OPTION MONITOR', stopOptionMonitor],

    ['HISTORY MONITOR', stopHistoryMonitor],

    ['HISTORY CLEANUP', stopHistoryCleanup],

    ['LIVE MARKET', stopLiveMarketEngine]

  ];

  for (const [name, stop] of engines) {

    try {

      stop();

    } catch (error) {

      console.error(

        '[ENGINE STOP ERROR]',

        name,

        safeMarketError(error)

      );

    }

  }

}

// ---------- MAIN SCANNER INITIALIZATION ----------

async function initializeScanner() {

  if (

    serverStarting ||

    shuttingDown ||

    startupCompleted

  ) return;

  serverStarting = true;

  state.ready = false;

  console.log(

    '[V16 PRO INITIALIZING]'

  );

  try {

    // ---------- NODE VERSION ----------

    validateNodeVersion();

    // ---------- ENVIRONMENT ----------

    validateEnvironment();

    // ---------- LOW RAM INSTRUMENT LOADING ----------

    console.log(

      '[LOW MEMORY INSTRUMENT LOADING]'

    );

    await loadInstruments();

    if (shuttingDown) return;

    // ---------- VALIDATE ALL INSTRUMENTS ----------

    validateLoadedInstruments();

    // ---------- MEMORY CLEANUP ----------

    cleanupMemory();

    // ---------- SCANNER READY ----------

    state.ready = true;

    // ---------- LIVE UPSTOX WEBSOCKET ----------

    await startLiveMarketEngine();

    if (shuttingDown) return;

    // ---------- LIVE OPTION MONITOR ----------

    startOptionMonitor();

    // ---------- FINAL PNL HISTORY ----------

    startHistoryMonitor();

    // ---------- LOW RAM HISTORY CLEANUP ----------

    startHistoryCleanup();

    // ---------- AUTO SCANNER ----------

    startAutoScanner();

    // ---------- STARTUP SUCCESS ----------

    initializationAttempts = 0;

    startupCompleted = true;

    startupTime =

      new Date().toISOString();

    invalidateDashboardCache();

    console.log(

      '[V16 PRO SCANNER READY]'

    );

    console.log(

      '[ALL ENGINE STARTUP COMPLETE]'

    );

    if (

      isTradingDay() &&

      isScanTime()

    ) {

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

    startupCompleted = false;

    initializationAttempts++;

    stopStartupEngines();

    console.error(

      '[INITIALIZATION ERROR]',

      safeMarketError(error)

    );

    if (shuttingDown) return;

    const message = String(

      error?.message || ''

    );

    // ---------- CONFIGURATION ERROR ----------

    const configurationError =

      /TOKEN MISSING|API KEY MISSING|AUTH ERROR|401|403|NODE VERSION|WEBSOCKET UNAVAILABLE/i

        .test(message);

    if (configurationError) {

      console.error(

        '[CHECK RENDER ENVIRONMENT CONFIGURATION]'

      );

      return;

    }

    // ---------- TEMPORARY ERROR RETRY ----------

    scheduleInitializationRetry();

  } finally {

    serverStarting = false;

  }

}

// ---------- STARTUP STATUS ----------

function getStartupStatus() {

  return {

    version: CONFIG.VERSION,

    ready: state.ready,

    starting: serverStarting,

    startupCompleted,

    startupTime,

    shuttingDown,

    initializationAttempts,

    retryPending:

      Boolean(initializationRetryTimer),

    nodeVersion:

      process.version,

    tokenConfigured:

      Boolean(TOKEN),

    apiSecurityConfigured:

      Boolean(SERVER_API_KEY),

    uptimeSeconds:

      Math.floor(process.uptime()),

    dataSource: 'UPSTOX',

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ---------- V16 STARTUP BANNER ----------

function printStartupBanner() {

  console.log(

    '================================'

  );

  console.log(

    CONFIG.VERSION + ' STARTED'

  );

  console.log('[PORT]', CONFIG.PORT);

  console.log('[LIVE UPSTOX DATA ONLY]');

  console.log('[NIFTY ENABLED]');

  console.log('[BANKNIFTY ENABLED]');

  console.log('[FINNIFTY ENABLED]');

  console.log('[SENSEX ENABLED]');

  console.log('[NSE F&O STOCKS ENABLED]');

  console.log('[INDEX EMA 9/15 5 MINUTE]');

  console.log('[INDEX RECENT 3 CANDLE CROSS]');

  console.log('[STOCK DAILY EMA 9/15]');

  console.log('[COMPLETED CANDLE ONLY]');

  console.log('[CANDLE FRESHNESS PROTECTION]');

  console.log('[ALL 5 CONDITIONS REQUIRED]');

  console.log('[OI INCREASE REQUIRED]');

  console.log('[POSITIVE OI CHANGE REQUIRED]');

  console.log('[VOLUME 1.5X REQUIRED]');

  console.log('[PRICE DIRECTION REQUIRED]');

  console.log('[CANDLE DIRECTION REQUIRED]');

  console.log('[V16 EMA GAP 0.02 PERCENT]');

  console.log('[V16 OI STRENGTH 0.20 PERCENT]');

  console.log('[V16 ADX MINIMUM 20]');

  console.log('[V16 FUTURES VWAP ENABLED]');

  console.log(

    '[V16 SHADOW MODE]',

    CONFIG.V16_SHADOW_MODE

  );

  console.log(

    '[ADVANCED ENTRY PROTECTION]',

    CONFIG.V16_PROTECTION_ENABLED

  );

  console.log('[INDEX DELTA 0.30 - 0.40]');

  console.log('[STOCK DELTA 0.50 - 0.80]');

  console.log('[MAX SPREAD 2 PERCENT]');

  console.log('[AUTOMATIC STRIKE SELECTION]');

  console.log('[RISK PER LOT DISPLAY]');

  console.log('[REWARD PER LOT DISPLAY]');

  console.log(

    '[RISK FILTER ENABLED]',

    CONFIG.RISK_FILTER_ENABLED

  );

  console.log('[LIVE INDEX PRICES]');

  console.log('[LIVE OPTION LTP]');

  console.log('[LIVE ESTIMATED PNL]');

  console.log('[CONTINUOUS MONITORING]');

  console.log('[HOLD WAIT STATUS]');

  console.log('[EARLY EXIT WARNING]');

  console.log('[STOP LOSS TRACKING]');

  console.log('[TARGET 1 TRACKING]');

  console.log('[TARGET 2 TRACKING]');

  console.log('[FINAL PNL LOCK]');

  console.log('[SIGNAL HISTORY]');

  console.log('[DAILY PERFORMANCE]');

  console.log('[WIN LOSS COUNT]');

  console.log('[DUPLICATE SIGNAL PROTECTION]');

  console.log('[EXPIRY PROTECTION]');

  console.log('[LIVE DASHBOARD REFRESH 1 SECOND]');

  console.log('[AUTO SCAN 09:20 AM IST]');

  console.log('[RAM TARGET 250 MB]');

  console.log('[RAM WARNING 300 MB]');

  console.log('[AUTO ORDER DISABLED]');

  console.log('[MANUAL TRADE ONLY]');

  console.log(

    '================================'

  );

}

// ---------- HTTP SERVER START FUNCTION ----------

function startHTTPServer() {

  if (

    server.listening ||

    shuttingDown

  ) return;

  const port = Number(CONFIG.PORT);

  if (

    !Number.isInteger(port) ||

    port < 1 ||

    port > 65535

  ) {

    throw new Error(

      'INVALID SERVER PORT'

    );

  }

  server.listen(

    port,

    '0.0.0.0',

    () => {

      printStartupBanner();

      initializeScanner();

    }

  );

}

// ---------- PART 11A LOGS ----------

console.log('[SERVER STARTUP CONFIG READY]');

console.log('[NODE VERSION VALIDATION READY]');

console.log('[ENVIRONMENT VALIDATION READY]');

console.log('[INSTRUMENT VALIDATION READY]');

console.log('[INITIALIZATION RETRY READY]');

console.log('[30 60 120 SECOND RETRY READY]');

console.log('[STARTUP DUPLICATE PROTECTION]');

console.log('[WEBSOCKET STARTUP CONNECTED]');

console.log('[OPTION MONITOR STARTUP CONNECTED]');

console.log('[HISTORY MONITOR STARTUP CONNECTED]');

console.log('[HISTORY CLEANUP STARTUP CONNECTED]');

console.log('[AUTO SCANNER STARTUP CONNECTED]');

console.log('[HTTP SERVER START FUNCTION READY]');

// ========== PART 11B START ==========

// ---------- SERVER PROTECTION CONFIG ----------

const SERVER_PROTECTION = {

  RAM_CHECK_INTERVAL_MS: 30000,

  RAM_TARGET_MB: 250,

  RAM_WARNING_MB: 300,

  RAM_CRITICAL_MB: 420,

  CRITICAL_CHECK_LIMIT: 3,

  SHUTDOWN_TIMEOUT_MS: 10000

};

// ---------- PROTECTION STATE ----------

let dashboardMemoryTimer = null;

let criticalMemoryChecks = 0;

let lastMemoryCleanup = null;

let lastProtectionError = null;

let shutdownReason = null;

let shutdownTimer = null;

// ---------- CURRENT RAM USAGE ----------

function getCurrentRAM() {

  return Math.round(

    process.memoryUsage().rss /

    1048576

  );

}

// ---------- PROTECTED MEMORY CLEANUP ----------

function protectedMemoryCleanup() {

  if (shuttingDown) return;

  // Preserve completed P&L records.

  syncFinalPnLHistory();

  // Preserve active signals.

  cleanupHistoryAndSignals();

  // Clear temporary dashboard cache.

  invalidateDashboardCache();

  // ---------- HISTORICAL CACHE ----------

  trimMap(

    state.historicalCache,

    100

  );

  trimMap(

    state.dailyCache,

    100

  );

  // ---------- LIVE INDEX CACHE ----------

  trimMap(

    state.livePrices,

    4

  );

  // ---------- ACTIVE OPTION CACHE ----------

  cleanupLiveOptionCache();

  // ---------- ERROR HISTORY ----------

  state.errors = state.errors.slice(

    0,

    CONFIG.MAX_ERRORS

  );

  // ---------- DUPLICATE HISTORY ----------

  cleanupDuplicateKeys();

  // ---------- OPTIONAL GARBAGE COLLECTION ----------

  if (typeof global.gc === 'function') {

    global.gc();

  }

  lastMemoryCleanup =

    new Date().toISOString();

  console.log(

    '[PROTECTED MEMORY CLEANUP COMPLETE]',

    getCurrentRAM(),

    'MB'

  );

}

// ---------- CRITICAL MEMORY PROTECTION ----------

function checkServerMemory() {

  if (shuttingDown) return;

  const ram = getCurrentRAM();

  state.ramMB = ram;

  if (

    ram >= SERVER_PROTECTION.RAM_WARNING_MB

  ) {

    console.warn(

      '[HIGH RAM WARNING]',

      ram,

      'MB'

    );

  }

  if (

    ram >= SERVER_PROTECTION.RAM_TARGET_MB

  ) {

    protectedMemoryCleanup();

  }

  const currentRAM = getCurrentRAM();

  if (

    currentRAM >=

    SERVER_PROTECTION.RAM_CRITICAL_MB

  ) {

    criticalMemoryChecks++;

    console.error(

      '[CRITICAL RAM WARNING]',

      currentRAM,

      'MB',

      'CHECK',

      criticalMemoryChecks

    );

    if (

      criticalMemoryChecks >=

      SERVER_PROTECTION.CRITICAL_CHECK_LIMIT

    ) {

      console.error(

        '[CRITICAL RAM SHUTDOWN]'

      );

      safeShutdown(

        'CRITICAL RAM LIMIT',

        1

      );

    }

  } else {

    criticalMemoryChecks = 0;

  }

}

// ---------- START MEMORY PROTECTION ----------

function startDashboardMemoryMonitor() {

  if (

    dashboardMemoryTimer ||

    shuttingDown

  ) return;

  dashboardMemoryTimer = setInterval(

    () => {

      try {

        checkServerMemory();

      } catch (error) {

        lastProtectionError =

          safeMarketError(error);

        console.error(

          '[MEMORY MONITOR ERROR]',

          lastProtectionError

        );

      }

    },

    SERVER_PROTECTION.RAM_CHECK_INTERVAL_MS

  );

  dashboardMemoryTimer.unref();

  console.log(

    '[DASHBOARD RAM MONITOR STARTED]'

  );

}

// ---------- STOP MEMORY PROTECTION ----------

function stopDashboardMemoryMonitor() {

  if (dashboardMemoryTimer) {

    clearInterval(

      dashboardMemoryTimer

    );

    dashboardMemoryTimer = null;

  }

  console.log(

    '[DASHBOARD RAM MONITOR STOPPED]'

  );

}

// ---------- SERVER PROTECTION STATUS ----------

function getServerProtectionStatus() {

  const ram = getCurrentRAM();

  return {

    ramMB: ram,

    ramTargetMB:

      SERVER_PROTECTION.RAM_TARGET_MB,

    ramWarningMB:

      SERVER_PROTECTION.RAM_WARNING_MB,

    ramCriticalMB:

      SERVER_PROTECTION.RAM_CRITICAL_MB,

    criticalMemoryChecks,

    memoryMonitorRunning:

      Boolean(dashboardMemoryTimer),

    lastMemoryCleanup,

    lastProtectionError,

    shuttingDown,

    shutdownReason,

    status:

      shuttingDown

        ? 'SHUTTING_DOWN'

        : ram >=

          SERVER_PROTECTION.RAM_CRITICAL_MB

          ? 'CRITICAL'

          : ram >=

            SERVER_PROTECTION.RAM_WARNING_MB

            ? 'WARNING'

            : ram >=

              SERVER_PROTECTION.RAM_TARGET_MB

              ? 'HIGH'

              : 'NORMAL',

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ---------- SAFE ENGINE STOP ----------

function safeStopEngine(name, stop) {

  try {

    stop();

    console.log(

      '[ENGINE STOPPED]',

      name

    );

  } catch (error) {

    console.error(

      '[ENGINE STOP ERROR]',

      name,

      safeMarketError(error)

    );

  }

}

// ---------- STOP ALL BACKGROUND ENGINES ----------

function stopAllBackgroundEngines() {

  // ---------- INITIALIZATION RETRY ----------

  if (initializationRetryTimer) {

    clearTimeout(

      initializationRetryTimer

    );

    initializationRetryTimer = null;

  }

  // ---------- MAIN RAM TIMER ----------

  clearInterval(memoryTimer);

  // ---------- AUTO SCANNER ----------

  safeStopEngine(

    'AUTO SCANNER',

    stopAutoScanner

  );

  // ---------- OPTION MONITOR ----------

  safeStopEngine(

    'OPTION MONITOR',

    stopOptionMonitor

  );

  // ---------- HISTORY MONITOR ----------

  safeStopEngine(

    'HISTORY MONITOR',

    stopHistoryMonitor

  );

  // ---------- HISTORY CLEANUP ----------

  safeStopEngine(

    'HISTORY CLEANUP',

    stopHistoryCleanup

  );

  // ---------- LIVE WEBSOCKET ----------

  safeStopEngine(

    'LIVE MARKET ENGINE',

    stopLiveMarketEngine

  );

  // ---------- MEMORY MONITOR ----------

  safeStopEngine(

    'RAM MONITOR',

    stopDashboardMemoryMonitor

  );

  // ---------- PENDING SIGNALS ----------

  pendingSignalKeys.clear();

  invalidateDashboardCache();

}

// ---------- RELEASE MEMORY ON EXIT ----------

function releaseShutdownMemory() {

  state.historicalCache.clear();

  state.dailyCache.clear();

  state.livePrices.clear();

  state.optionPrices.clear();

  state.indexConfirmation.clear();

  state.stockConfirmation.clear();

  state.lastIndexOi.clear();

  state.lastAlerts.clear();

  pendingSignalKeys.clear();

  optionTracking.clear();

  finalPnLHistory.clear();

  state.signals.length = 0;

  state.errors.length = 0;

  state.instruments.length = 0;

  state.stocks.length = 0;

  state.indexes.length = 0;

  state.options.length = 0;

  invalidateDashboardCache();

}

// ---------- SAFE SHUTDOWN ----------

function safeShutdown(

  reason,

  exitCode = 0

) {

  if (shuttingDown) return;

  shuttingDown = true;

  state.ready = false;

  startupCompleted = false;

  shutdownReason = reason;

  console.log(

    '[SAFE SHUTDOWN STARTED]',

    reason

  );

  // ---------- FORCE EXIT TIMEOUT ----------

  shutdownTimer = setTimeout(

    () => {

      console.error(

        '[FORCE SHUTDOWN]'

      );

      process.exit(exitCode || 1);

    },

    SERVER_PROTECTION.SHUTDOWN_TIMEOUT_MS

  );

  // ---------- STOP BACKGROUND ENGINES ----------

  stopAllBackgroundEngines();

  // ---------- SHUTDOWN COMPLETE ----------

  function finishShutdown() {

    try {

      releaseShutdownMemory();

    } catch (error) {

      console.error(

        '[SHUTDOWN CLEANUP ERROR]',

        safeMarketError(error)

      );

    }

    if (shutdownTimer) {

      clearTimeout(shutdownTimer);

      shutdownTimer = null;

    }

    console.log(

      '[SAFE SHUTDOWN COMPLETE]'

    );

    process.exit(exitCode);

  }

  // ---------- HTTP SERVER CLOSE ----------

  if (!server.listening) {

    finishShutdown();

    return;

  }

  server.close(error => {

    if (error) {

      console.error(

        '[SERVER CLOSE ERROR]',

        safeMarketError(error)

      );

    }

    finishShutdown();

  });

  // ---------- IDLE CONNECTION CLEANUP ----------

  if (

    typeof server.closeIdleConnections

      === 'function'

  ) {

    server.closeIdleConnections();

  }

}

// ---------- RENDER SIGTERM PROTECTION ----------

process.once('SIGTERM', () => {

  safeShutdown('SIGTERM', 0);

});

// ---------- MANUAL STOP PROTECTION ----------

process.once('SIGINT', () => {

  safeShutdown('SIGINT', 0);

});

// ---------- UNHANDLED PROMISE ERROR ----------

process.on(

  'unhandledRejection',

  error => {

    lastProtectionError =

      safeMarketError(error);

    console.error(

      '[UNHANDLED REJECTION]',

      lastProtectionError

    );

    safeShutdown(

      'UNHANDLED REJECTION',

      1

    );

  }

);

// ---------- UNEXPECTED SERVER ERROR ----------

process.on(

  'uncaughtException',

  error => {

    lastProtectionError =

      safeMarketError(error);

    console.error(

      '[UNCAUGHT EXCEPTION]',

      lastProtectionError

    );

    safeShutdown(

      'UNCAUGHT EXCEPTION',

      1

    );

  }

);

// ---------- HTTP SERVER FATAL ERROR ----------

server.on('error', error => {

  lastProtectionError =

    safeMarketError(error);

  safeShutdown(

    'HTTP SERVER ERROR',

    1

  );

});

// ---------- PART 11B LOGS ----------

console.log('[SAFE SHUTDOWN ENGINE READY]');

console.log('[RENDER SIGTERM PROTECTION]');

console.log('[SIGINT PROTECTION]');

console.log('[UNHANDLED REJECTION PROTECTION]');

console.log('[UNCAUGHT EXCEPTION PROTECTION]');

console.log('[HTTP SERVER ERROR PROTECTION]');

console.log('[WEBSOCKET SAFE DISCONNECT READY]');

console.log('[BACKGROUND TIMER CLEANUP READY]');

console.log('[ACTIVE SIGNAL MEMORY PROTECTION]');

console.log('[RAM TARGET 250 MB]');

console.log('[RAM WARNING 300 MB]');

console.log('[RAM CRITICAL 420 MB]');

console.log('[CRITICAL MEMORY CHECK LIMIT 3]');

console.log('[PROTECTED CACHE CLEANUP READY]');

console.log('[30 SECOND RAM MONITOR READY]');

console.log('[10 SECOND SHUTDOWN TIMEOUT]');

console.log('[SERVER PROTECTION STATUS READY]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ========== PART 11C START ==========

// ---------- FINAL INTEGRATION CONFIG ----------

const FINAL_CONFIG = {

  VERSION: 'SMART_TRADE_INDIA_V16_PRO',

  ACTIVE_SIGNAL_PROTECTION: true,

  HOLIDAY_VALIDATION: true,

  SINGLE_RAM_MONITOR: true,

  STARTUP_VALIDATION: true

};

// ---------- PRESERVE ORIGINAL FUNCTIONS ----------

const originalV16ScanTime = isScanTime;

const originalV16MarketOpen = isMarketOpen;

const originalV16Initialize = initializeScanner;

const originalV16RecordExit = recordMonitoredExit;

const originalV16SaveSignal = saveUniqueSignal;

const originalV16CleanupTracking = cleanupOptionTracking;

// ---------- MARKET HOLIDAY INTEGRATION ----------

isMarketOpen = function () {

  if (shuttingDown) return false;

  if (!isTradingDay()) return false;

  return originalV16MarketOpen();

};

// ---------- SCAN TIME PROTECTION ----------

isScanTime = function () {

  if (shuttingDown) return false;

  if (!isTradingDay()) return false;

  return originalV16ScanTime();

};

// ---------- FINAL PNL IMMEDIATE LOCK ----------

recordMonitoredExit = function (

  alert,

  tracking,

  status,

  ltp,

  pnl,

  quote

) {

  const result = originalV16RecordExit(

    alert,

    tracking,

    status,

    ltp,

    pnl,

    quote

  );

  if (

    tracking?.closed &&

    CONFIG.FINAL_PNL_LOCK_ENABLED

  ) {

    lockFinalPnL(

      alert,

      tracking

    );

  }

  invalidateDashboardCache();

  return result;

};

// ---------- EXPIRED TRACKING CLEANUP ----------

cleanupOptionTracking = function () {

  let removed =

    originalV16CleanupTracking();

  const today = istDate();

  for (const [key, tracking] of optionTracking) {

    const time = Date.parse(

      tracking.alertTime

    );

    if (!Number.isFinite(time)) {

      optionTracking.delete(key);

      removed++;

      continue;

    }

    const signalDate =

      istDate(new Date(time));

    // Previous-day signals are not
    // monitored as new intraday positions.

    if (

      signalDate !== today ||

      (

        tracking.expiry &&

        tracking.expiry < today

      )

    ) {

      optionTracking.delete(key);

      removed++;

    }

  }

  return removed;

};

// ---------- SAFE SIGNAL SAVE INTEGRATION ----------

saveUniqueSignal = function (alert) {

  if (

    shuttingDown ||

    !isTradingDay() ||

    !isScanTime()

  ) return false;

  if (!alert) return false;

  cleanupOptionTracking();

  if (

    optionTracking.size >=

    MONITOR_CONFIG.MAX_RECORDS

  ) {

    for (const [key, tracking] of optionTracking) {

      if (tracking.closed) {

        optionTracking.delete(key);

        break;

      }

    }

  }

  if (

    optionTracking.size >=

    MONITOR_CONFIG.MAX_RECORDS

  ) {

    console.warn(

      '[TRACKING CAPACITY PROTECTION]'

    );

    return false;

  }

  const saved =

    originalV16SaveSignal(alert);

  if (saved) {

    invalidateDashboardCache();

  }

  return saved;

};

// ---------- SINGLE RAM MONITOR ----------

clearInterval(memoryTimer);

// ---------- SAFE MEMORY CLEANUP ----------

cleanupMemory = function () {

  if (shuttingDown) return;

  trimMap(

    state.historicalCache,

    CONFIG.MAX_HISTORY_CACHE

  );

  trimMap(

    state.dailyCache,

    240

  );

  trimMap(

    state.indexConfirmation,

    4

  );

  trimMap(

    state.stockConfirmation,

    250

  );

  trimMap(

    state.lastIndexOi,

    20

  );

  state.errors = state.errors.slice(

    0,

    CONFIG.MAX_ERRORS

  );

  // Preserve active signals and final P&L.

  cleanupHistoryAndSignals();

  state.ramMB = getCurrentRAM();

  console.log(

    '[RAM USAGE MB]',

    state.ramMB

  );

  if (

    state.ramMB >=

    CONFIG.RAM_TARGET_MB

  ) {

    protectedMemoryCleanup();

  }

};

// ---------- STARTUP MEMORY CONNECTION ----------

initializeScanner = async function () {

  await originalV16Initialize();

  if (

    startupCompleted &&

    !shuttingDown

  ) {

    startDashboardMemoryMonitor();

    console.log(

      '[ALL V16 ENGINES CONNECTED]'

    );

  }

};

// ---------- FINAL CONFIGURATION VALIDATION ----------

function validateFinalConfiguration() {

  const errors = [];

  if (CONFIG.AUTO_ORDER !== false) {

    errors.push(

      'AUTO ORDER MUST BE DISABLED'

    );

  }

  if (CONFIG.MANUAL_TRADE_ONLY !== true) {

    errors.push(

      'MANUAL TRADE MODE REQUIRED'

    );

  }

  if (CONFIG.MIN_CONDITIONS !== 5) {

    errors.push(

      'BASE CONFIRMATION MUST BE 5'

    );

  }

  if (CONFIG.TIMEFRAME !== 5) {

    errors.push(

      'INVALID CANDLE TIMEFRAME'

    );

  }

  if (

    CONFIG.EMA_FAST !== 9 ||

    CONFIG.EMA_SLOW !== 15

  ) {

    errors.push(

      'EMA CONFIGURATION INVALID'

    );

  }

  if (

    CONFIG.V16_SHADOW_MODE &&

    CONFIG.V16_PROTECTION_ENABLED

  ) {

    errors.push(

      'SHADOW AND ACTIVE PROTECTION CONFLICT'

    );

  }

  if (

    INDEX_NAMES.length !== 4 ||

    ![

      'NIFTY',

      'BANKNIFTY',

      'FINNIFTY',

      'SENSEX'

    ].every(name =>

      INDEX_NAMES.includes(name)

    )

  ) {

    errors.push(

      'INDEX CONFIGURATION INVALID'

    );

  }

  if (CONFIG.DATA_SOURCE !== 'UPSTOX') {

    errors.push(

      'INVALID DATA SOURCE'

    );

  }

  if (errors.length) {

    throw new Error(

      errors.join(' | ')

    );

  }

  console.log(

    '[FINAL CONFIGURATION VALIDATION SUCCESS]'

  );

}

// ---------- FUNCTION AVAILABILITY CHECK ----------

function validateRequiredFunctions() {

  const required = {

    api: typeof api,

    loadInstruments:

      typeof loadInstruments,

    getCandles:

      typeof getCandles,

    getDailyCandles:

      typeof getDailyCandles,

    getIndexCandles:

      typeof getIndexCandles,

    analyseInstrument:

      typeof analyseInstrument,

    evaluateV16Protection:

      typeof evaluateV16Protection,

    selectStrike:

      typeof selectStrike,

    prepareOptionRisk:

      typeof prepareOptionRisk,

    startLiveMarketEngine:

      typeof startLiveMarketEngine,

    startOptionMonitor:

      typeof startOptionMonitor,

    startHistoryMonitor:

      typeof startHistoryMonitor,

    startHistoryCleanup:

      typeof startHistoryCleanup,

    getLiveDashboard:

      typeof getLiveDashboard,

    getDailyPerformance:

      typeof getDailyPerformance,

    scanIndexes:

      typeof scanIndexes,

    scanStocks:

      typeof scanStocks,

    startAutoScanner:

      typeof startAutoScanner,

    startDashboardMemoryMonitor:

      typeof startDashboardMemoryMonitor,

    safeShutdown:

      typeof safeShutdown,

    startHTTPServer:

      typeof startHTTPServer

  };

  const missing = Object.entries(required)

    .filter(([name, type]) =>

      type !== 'function'

    )

    .map(([name]) => name);

  if (missing.length) {

    throw new Error(

      'MISSING FUNCTIONS: ' +

      missing.join(', ')

    );

  }

  console.log(

    '[REQUIRED FUNCTIONS AVAILABLE]',

    Object.keys(required).length

  );

}

// ---------- FINAL STARTUP ----------

function bootV16Server() {

  try {

    validateFinalConfiguration();

    validateRequiredFunctions();

    console.log(

      '[V16 FINAL STARTUP VALIDATION PASSED]'

    );

    startHTTPServer();

  } catch (error) {

    console.error(

      '[FINAL STARTUP ERROR]',

      safeMarketError(error)

    );

    safeShutdown(

      'FINAL STARTUP ERROR',

      1

    );

  }

}

// ---------- FINAL INTEGRATION LOGS ----------

console.log('[HOLIDAY VALIDATION CONNECTED]');

console.log('[ACTIVE SIGNAL PROTECTION CONNECTED]');

console.log('[IMMEDIATE FINAL PNL LOCK CONNECTED]');

console.log('[EXPIRED TRACKING CLEANUP CONNECTED]');

console.log('[SINGLE RAM MONITOR CONNECTED]');

console.log('[DASHBOARD CACHE INVALIDATION READY]');

console.log('[FINAL CONFIGURATION CHECK READY]');

console.log('[REQUIRED FUNCTION CHECK READY]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ---------- START APPLICATION ----------

bootV16Server();

// ========== PART 11C END ==========

// ========== SERVER.JS END ==========
