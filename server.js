'use strict';

const http = require('http');

const CONFIG = {

  VERSION: 'SMART_TRADE_INDIA_V14_PRO',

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

const TOKEN =
  process.env.UPSTOX_ACCESS_TOKEN;

// V14 LIVE MARKET INTEGRATION START

const liveMarket = require('./live-market')({

  token: TOKEN,

  signals: () => state.signals.filter(
    s => s.expiry >= istDate()
  ),

  marketOpen: () => isMarketOpen()

});

// V14 LIVE MARKET INTEGRATION END

const BASE =
  'https://api.upstox.com';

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

// API QUEUE

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

let nextApiTime = 0;

const indexApiQueue = [];
const stockApiQueue = [];

let apiQueueRunning = false;

const { AsyncLocalStorage } =
  require('async_hooks');

const scanContext =
  new AsyncLocalStorage();

async function processApiQueue() {

  if (apiQueueRunning) return;

  apiQueueRunning = true;

  try {

    while (
      indexApiQueue.length ||
      stockApiQueue.length
    ) {

      const wait =
        nextApiTime - Date.now();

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

// API RETRY PROTECTION

async function api(path) {

  if (!TOKEN) {

    throw new Error(
      'UPSTOX_ACCESS_TOKEN missing'
    );

  }

  const backoff = [
    30000,
    60000,
    120000
  ];

  for (
    let attempt = 0;
    attempt < 3;
    attempt++
  ) {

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

      if (attempt === 2) {

        throw new Error(
          `API FETCH FAILED: ${error.message}`
        );

      }

      const delay =
        (attempt + 1) * 2000;

      console.log(
        '[API NETWORK RETRY]',
        delay
      );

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

        throw new Error(
          'API RATE LIMIT RETRY FAILED'
        );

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

      await sleep(
        (attempt + 1) * 2000
      );

      continue;

    }

    if (
      response.status === 401 ||
      response.status === 403
    ) {

      throw new Error(
        `UPSTOX AUTH ERROR ${response.status}`
      );

    }

    const data = await response.json();

    if (
      !response.ok ||
      data.status === 'error'
    ) {

      throw new Error(
        JSON.stringify(data)
      );

    }

    return data;

  }

  throw new Error('API RETRY FAILED');

}

// INDIA DATE AND TIME

const istDateFormatter =
  new Intl.DateTimeFormat('en-CA', {

    timeZone: 'Asia/Kolkata',

    year: 'numeric',

    month: '2-digit',

    day: '2-digit'

  });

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

  // ======================================
  // ALL NSE F&O STOCKS
  // ======================================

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

  // ======================================
  // FOUR INDEXES ONLY
  // ======================================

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

    '[V14 SELECTED INDEXES]',

    state.indexes.map(x => ({

      name: x.trading_symbol,

      segment: x.segment,

      key: x.instrument_key

    }))

  );

  // ======================================
  // LOW RAM FUTURES FILTER
  // ======================================

  const allowedKeys = new Set([

    ...state.stocks.map(
      x => x.underlying_key
    ),

    ...state.indexes.map(
      x => x.instrument_key
    )

  ]);

  state.instruments = records.filter(x =>

    x.instrument_type === 'FUT' &&

    allowedKeys.has(x.underlying_key)

  );

  // ======================================
  // OPTION CONTRACTS
  // ======================================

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

    '[INDEXES]',

    state.indexes.length

  );

  console.log(

    '[RAM USAGE MB]',

    Math.round(
      process.memoryUsage().rss / 1048576
    )

  );

}

// ========================================
// PART 3 - HISTORICAL CANDLES + CACHE
// ========================================

const historyCache = new Map();

const historyPending = new Map();

const HISTORY_CONFIG = {

  MAX_CACHE_KEYS: 500,

  MAX_INDEX_CANDLES: 250,

  MAX_STOCK_CANDLES: 120,

  INDEX_CACHE_MS: 300000,

  STOCK_CACHE_MS: 300000

};

// ========================================
// INDIA MARKET TIME
// ========================================

function istTime(date = new Date()) {

  const parts = new Intl.DateTimeFormat(
    'en-GB', {

      timeZone: 'Asia/Kolkata',

      hour: '2-digit',

      minute: '2-digit',

      second: '2-digit',

      hourCycle: 'h23'

    }
  ).formatToParts(date);

  const get = type => Number(
    parts.find(p => p.type === type)?.value
  );

  return {

    hour: get('hour'),

    minute: get('minute'),

    second: get('second')

  };

}

function isMarketOpen() {

  const day = new Intl.DateTimeFormat(
    'en-US', {

      timeZone: 'Asia/Kolkata',

      weekday: 'short'

    }
  ).format(new Date());

  if (
    day === 'Sat' ||
    day === 'Sun'
  ) return false;

  const t = istTime();

  const minutes =
    t.hour * 60 + t.minute;

  return (

    minutes >= 555 &&

    minutes < 930

  );

}

function daysAgo(days) {

  return istDate(

    new Date(
      Date.now() - days * 86400000
    )

  );

}

// ========================================
// CANDLE NORMALIZATION
// ========================================

function normalizeCandles(raw) {

  if (!Array.isArray(raw)) return [];

  const unique = new Map();

  for (const c of raw) {

    if (
      !Array.isArray(c) ||
      c.length < 6
    ) continue;

    const time = Date.parse(c[0]);

    const open = Number(c[1]);

    const high = Number(c[2]);

    const low = Number(c[3]);

    const close = Number(c[4]);

    const volume =
      c[5] == null ? null : Number(c[5]);

    const oi =
      c[6] == null ? null : Number(c[6]);

    if (

      !Number.isFinite(time) ||

      ![open, high, low, close]
        .every(n => Number.isFinite(n) && n > 0)

    ) continue;

    unique.set(time, {

      timestamp: c[0],

      time,

      open,

      high,

      low,

      close,

      volume,

      oi

    });

  }

  return [...unique.values()]
    .sort((a, b) => a.time - b.time);

}

// ========================================
// COMPLETED CANDLES ONLY
// ========================================

function completedCandles(
  candles,
  timeframe = '5minute'
) {

  const now = Date.now();

  if (timeframe === 'day') {

    const today = istDate();

    const t = istTime();

    const marketClosed =
      t.hour * 60 + t.minute >= 930;

    return candles.filter(c => {

      const date = istDate(
        new Date(c.time)
      );

      return (

        date < today ||

        (
          date === today &&
          marketClosed
        )

      );

    });

  }

  return candles.filter(c =>

    c.time + 300000 <= now

  );

}

// ========================================
// LOW RAM CACHE PROTECTION
// ========================================

function saveHistoryCache(
  key,
  candles,
  ttl
) {

  historyCache.delete(key);

  historyCache.set(key, {

    candles,

    expiresAt: Date.now() + ttl

  });

  while (

    historyCache.size >
    HISTORY_CONFIG.MAX_CACHE_KEYS

  ) {

    const oldest =
      historyCache.keys().next().value;

    historyCache.delete(oldest);

  }

}

function clearExpiredHistory() {

  const now = Date.now();

  for (const [key, value] of historyCache) {

    if (value.expiresAt <= now) {

      historyCache.delete(key);

    }

  }

}

// ========================================
// UPSTOX V3 HISTORICAL CANDLES
// ========================================

async function getHistoricalCandles(

  instrumentKey,

  timeframe = '5minute'

) {

  const daily = timeframe === 'day';

  const unit = daily
    ? 'days'
    : 'minutes';

  const interval = daily
    ? 1
    : 5;

  const limit = daily

    ? HISTORY_CONFIG.MAX_STOCK_CANDLES

    : HISTORY_CONFIG.MAX_INDEX_CANDLES;

  const ttl = daily

    ? HISTORY_CONFIG.STOCK_CACHE_MS

    : HISTORY_CONFIG.INDEX_CACHE_MS;

  const cacheKey =
    instrumentKey + ':' + timeframe;

  const cached =
    historyCache.get(cacheKey);

  if (

    cached &&

    cached.expiresAt > Date.now()

  ) {

    console.log(

      '[HISTORY CACHE HIT]',

      instrumentKey

    );

    return completedCandles(

      cached.candles,

      timeframe

    );

  }

  if (historyPending.has(cacheKey)) {

    return historyPending.get(cacheKey);

  }

  const job = (async () => {

    const key =
      encodeURIComponent(instrumentKey);

    const from = daysAgo(
      daily ? 240 : 14
    );

    const to = istDate();

    const path =

      `/v3/historical-candle/${key}` +

      `/${unit}/${interval}/${to}/${from}`;

    const history = await api(path);

    const intraday = await api(

      `/v3/historical-candle/intraday/` +

      `${key}/${unit}/${interval}`

    );

    const raw = [

      ...(history.data?.candles || []),

      ...(intraday.data?.candles || [])

    ];

    const candles =
      normalizeCandles(raw).slice(-limit);

    if (!candles.length) {

      throw new Error(

        'NO CANDLE DATA: ' +

        instrumentKey

      );

    }

    saveHistoryCache(

      cacheKey,

      candles,

      ttl

    );

    console.log(

      '[HISTORY CACHE LOADED]',

      instrumentKey

    );

    return completedCandles(

      candles,

      timeframe

    );

  })();

  historyPending.set(cacheKey, job);

  try {

    return await job;

  } finally {

    historyPending.delete(cacheKey);

  }

}

// ========================================
// NEAREST EXPIRY FUTURES
// ========================================

function getNearestFuture(
  underlyingKey
) {

  const today = istDate();

  let selected = null;

  for (const x of state.instruments) {

    if (

      x.underlying_key !== underlyingKey ||

      x.instrument_type !== 'FUT' ||

      expiryOf(x.expiry) < today

    ) continue;

    if (

      !selected ||

      expiryOf(x.expiry) <
      expiryOf(selected.expiry)

    ) {

      selected = x;

    }

  }

  return selected;

}

// ========================================
// INDEX SYMBOL NORMALIZATION
// ========================================

function getIndexSymbol(instrument) {

  const key = instrument.instrument_key;

  const names = {

    'NSE_INDEX|Nifty 50': 'NIFTY',

    'NSE_INDEX|Nifty Bank': 'BANKNIFTY',

    'NSE_INDEX|Nifty Fin Service': 'FINNIFTY',

    'BSE_INDEX|SENSEX': 'SENSEX'

  };

  return names[key] ||

    instrument.trading_symbol ||

    instrument.name;

}

// ========================================
// INDEX SPOT PRICE + FUTURES OI + VOLUME
// ========================================

async function getIndexCandles(index) {

  const future = getNearestFuture(

    index.instrument_key

  );

  if (!future) {

    console.log(

      '[INDEX FUTURE NOT FOUND]',

      getIndexSymbol(index)

    );

    return [];

  }

  const [spot, futures] = await Promise.all([

    getHistoricalCandles(

      index.instrument_key,

      '5minute'

    ),

    getHistoricalCandles(

      future.instrument_key,

      '5minute'

    )

  ]);

  const futureMap = new Map(

    futures.map(c => [c.time, c])

  );

  const candles = spot.map(c => {

    const f = futureMap.get(c.time);

    return {

      ...c,

      volume: f?.volume ?? null,

      oi: f?.oi ?? null,

      oiAvailable: Boolean(

        f &&

        Number.isFinite(f.oi) &&

        f.oi > 0

      ),

      futureKey: future.instrument_key

    };

  });

  const last =
    candles[candles.length - 1];

  console.log('[INDEX OI CHECK]', {

    symbol: getIndexSymbol(index),

    futureKey: future.instrument_key,

    candleTime: last?.timestamp,

    matched: Boolean(

      last && futureMap.has(last.time)

    ),

    oi: last?.oi,

    volume: last?.volume,

    oiAvailable: last?.oiAvailable

  });

  return candles;

}

// ========================================
// STOCK DAILY CANDLES + FUTURES OI
// ========================================

async function getStockCandles(stock) {

  const [spot, futures] = await Promise.all([

    getHistoricalCandles(

      stock.underlying_key,

      'day'

    ),

    getHistoricalCandles(

      stock.instrument_key,

      'day'

    )

  ]);

  const futureMap = new Map(

    futures.map(c => [

      istDate(new Date(c.time)),

      c

    ])

  );

  return spot.map(c => {

    const date =
      istDate(new Date(c.time));

    const f = futureMap.get(date);

    return {

      ...c,

      oi: f?.oi ?? null,

      futuresVolume: f?.volume ?? null,

      oiAvailable: Boolean(

        f &&

        Number.isFinite(f.oi) &&

        f.oi > 0

      ),

      futureKey: stock.instrument_key

    };

  });

}

// ========================================
// RAM MONITOR
// ========================================

let ramMonitorTimer = null;

function startRAMMonitor() {

  if (ramMonitorTimer) return;

  ramMonitorTimer = setInterval(() => {

    clearExpiredHistory();

    const mem = process.memoryUsage();

    const rss = Math.round(

      mem.rss / 1048576

    );

    const heap = Math.round(

      mem.heapUsed / 1048576

    );

    console.log(

      '[RAM USAGE MB]',

      rss,

      'HEAP:', heap,

      'CACHE:', historyCache.size

    );

    if (rss > 400) {

      historyCache.clear();

      console.log(

        '[RAM PROTECTION CACHE CLEARED]'

      );

    }
// ========================================
// PART 4 - EMA + 5/5 CONFIRMATION
// ========================================

const indexConfirmations = new Map();

// ========================================
// EMA CALCULATION
// ========================================

function calculateEMA(values, period) {

  const result = new Array(
    values.length
  ).fill(null);

  if (values.length < period) {

    return result;

  }

  const multiplier =
    2 / (period + 1);

  let ema = values
    .slice(0, period)
    .reduce((a, b) => a + b, 0)
    / period;

  result[period - 1] = ema;

  for (
    let i = period;
    i < values.length;
    i++
  ) {

    ema =

      values[i] * multiplier +

      ema * (1 - multiplier);

    result[i] = ema;

  }

  return result;

}

// ========================================
// ATR CALCULATION
// ========================================

function calculateATR(
  candles,
  period = CONFIG.ATR_PERIOD
) {

  if (
    candles.length < period + 1
  ) return null;

  const ranges = [];

  for (
    let i = 1;
    i < candles.length;
    i++
  ) {

    const c = candles[i];

    const previous =
      candles[i - 1].close;

    ranges.push(Math.max(

      c.high - c.low,

      Math.abs(c.high - previous),

      Math.abs(c.low - previous)

    ));

  }

  let atr = ranges
    .slice(0, period)
    .reduce((a, b) => a + b, 0)
    / period;

  for (
    let i = period;
    i < ranges.length;
    i++
  ) {

    atr = (

      atr * (period - 1) +

      ranges[i]

    ) / period;

  }

  return atr;

}

// ========================================
// EXACT EMA CROSS
// ========================================

function detectExactCross(
  fast,
  slow,
  i
) {

  if (i < 1) return 'NONE';

  const values = [

    fast[i - 1],

    slow[i - 1],

    fast[i],

    slow[i]

  ];

  if (
    !values.every(Number.isFinite)
  ) return 'NONE';

  if (

    fast[i - 1] <= slow[i - 1] &&

    fast[i] > slow[i]

  ) {

    return 'UP';

  }

  if (

    fast[i - 1] >= slow[i - 1] &&

    fast[i] < slow[i]

  ) {

    return 'DOWN';

  }

  return 'NONE';

}

// ========================================
// INDEX RECENT 3 CANDLE CROSS
// ========================================

function detectRecentIndexCross(

  candles,

  fast,

  slow

) {

  const last = candles.length - 1;

  const today = istDate();

  for (

    let i = last;

    i >= Math.max(1, last - 2);

    i--

  ) {

    const currentDate = istDate(

      new Date(candles[i].time)

    );

    if (currentDate !== today) {

      break;

    }

    const previousDate = istDate(

      new Date(candles[i - 1].time)

    );

    const t = istTime(

      new Date(candles[i].time)

    );

    const firstCandle =

      t.hour === 9 &&

      t.minute === 15;

    if (previousDate === today) {

      if (

        candles[i].time -

        candles[i - 1].time !== 300000

      ) break;

    } else if (!firstCandle) {

      break;

    }

    const cross = detectExactCross(

      fast,

      slow,

      i

    );

    if (cross !== 'NONE') {

      return cross;

    }

  }

  return 'NONE';

}

// ========================================
// MAIN 5/5 CONFIRMATION ENGINE
// ========================================

function analyseInstrument(

  instrument,

  candles,

  marketType = 'INDEX'

) {

  const isIndex =
    marketType === 'INDEX';

  const symbol = isIndex

    ? getIndexSymbol(instrument)

    : instrument.underlying_symbol;

  if (

    candles.length <

    CONFIG.VOLUME_PERIOD + 2

  ) {

    console.log(

      '[INSUFFICIENT CANDLES]',

      symbol

    );

    return null;

  }

  const last =
    candles[candles.length - 1];

  const prev =
    candles[candles.length - 2];

  // ======================================
  // INDEX SIGNAL FRESHNESS
  // ======================================

  if (isIndex) {

    const candleDate = istDate(

      new Date(last.time)

    );

    const age =

      Date.now() -

      (last.time + 300000);

    if (

      candleDate !== istDate() ||

      age < 0 ||

      age >= 300000

    ) {

      console.log(

        '[STALE INDEX CANDLE]',

        symbol,

        last.timestamp

      );

      indexConfirmations.set(symbol, {

        symbol,

        status: 'WAIT',

        reason: 'STALE CANDLE',

        updatedAt: Date.now()

      });

      return null;

    }

    const t = istTime(
      new Date(last.time)
    );

    const firstCandle =

      t.hour === 9 &&

      t.minute === 15;

    if (

      !firstCandle &&

      last.time - prev.time !== 300000

    ) {

      return null;

    }

  }

  // ======================================
  // EMA 9 / 15
  // ======================================

  const closes = candles.map(

    c => c.close

  );

  const fast = calculateEMA(

    closes,

    CONFIG.EMA_FAST

  );

  const slow = calculateEMA(

    closes,

    CONFIG.EMA_SLOW

  );

  const i = candles.length - 1;

  const ema9 = fast[i];

  const ema15 = slow[i];

  const cross = isIndex

    ? detectRecentIndexCross(

        candles,

        fast,

        slow

      )

    : detectExactCross(

        fast,

        slow,

        i

      );

  // ======================================
  // PRICE DIRECTION
  // ======================================

  const priceChange =

    last.close - prev.close;

  const priceChangePct =

    prev.close > 0

      ? priceChange /

        prev.close * 100

      : 0;

  const priceUp = priceChange > 0;

  const priceDown = priceChange < 0;

  // ======================================
  // VOLUME 1.5X CONFIRMATION
  // ======================================

  const previousVolumes = candles

    .slice(

      -(CONFIG.VOLUME_PERIOD + 1),

      -1

    )

    .map(c => c.volume);

  const validVolumes =

    previousVolumes.length ===

      CONFIG.VOLUME_PERIOD &&

    previousVolumes.every(v =>

      Number.isFinite(v) && v > 0

    );

  const averageVolume = validVolumes

    ? previousVolumes.reduce(

        (a, b) => a + b, 0

      ) / CONFIG.VOLUME_PERIOD

    : null;

  const volumeRatio =

    averageVolume > 0 &&

    Number.isFinite(last.volume)

      ? last.volume / averageVolume

      : null;

  const volumeIncrease =

    Number.isFinite(last.volume) &&

    Number.isFinite(prev.volume) &&

    prev.volume > 0 &&

    last.volume > prev.volume &&

    volumeRatio !== null &&

    volumeRatio >=

      CONFIG.VOLUME_MULTIPLIER;

  // ======================================
  // FUTURES OI CONFIRMATION
  // ======================================

  const oiValid =

    Number.isFinite(last.oi) &&

    Number.isFinite(prev.oi) &&

    last.oi > 0 &&

    prev.oi > 0;

  const oiChange = oiValid

    ? last.oi - prev.oi

    : null;

  const oiIncrease =

    oiValid && oiChange > 0;

  const oiChangePct = oiValid

    ? oiChange / prev.oi * 100

    : null;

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
  // CANDLE DIRECTION
  // ======================================

  const bullishCandle =

    last.close > last.open;

  const bearishCandle =

    last.close < last.open;

  // ======================================
  // BUY 5 CONDITIONS
  // ======================================

  const buyConditions = {

    emaCross:

      cross === 'UP' &&

      bullishTrend,

    priceIncrease: priceUp,

    volumeIncrease,

    oiIncrease,

    bullishCandle

  };

  // ======================================
  // SELL 5 CONDITIONS
  // ======================================

  const sellConditions = {

    emaCross:

      cross === 'DOWN' &&

      bearishTrend,

    priceDecrease: priceDown,

    volumeIncrease,

    oiIncrease,

    bearishCandle

  };

  const buyCount = Object.values(

    buyConditions

  ).filter(Boolean).length;

  const sellCount = Object.values(

    sellConditions

  ).filter(Boolean).length;

  // ======================================
  // ATR PROTECTION
  // ======================================

  const atr = calculateATR(candles);

  let direction = 'WAIT';

  let action = 'WAIT';

  if (

    Number.isFinite(atr) &&

    atr > 0

  ) {

    if (

      buyCount === CONFIG.MIN_CONDITIONS

    ) {

      direction = 'BUY';

      action = isIndex

        ? 'PE SELL'

        : 'CE BUY';

    } else if (

      sellCount === CONFIG.MIN_CONDITIONS

    ) {

      direction = 'SELL';

      action = isIndex

        ? 'CE SELL'

        : 'PE BUY';

    }

  }

  // ======================================
  // LIVE CONFIRMATION DATA
  // ======================================

  const confirmation = {

    symbol,

    marketType,

    instrumentKey: isIndex

      ? instrument.instrument_key

      : instrument.underlying_key,

    futureKey: last.futureKey,

    price: last.close,

    previousPrice: prev.close,

    priceChange,

    priceChangePct,

    ema9,

    ema15,

    cross,

    atr,

    volume: last.volume,

    previousVolume: prev.volume,

    averageVolume,

    volumeRatio,

    volumeIncrease,

    oi: last.oi,

    previousOI: prev.oi,

    oiChange,

    oiChangePct,

    oiIncrease,

    bullishTrend,

    bearishTrend,

    buyConditions,

    sellConditions,

    buyCount,

    sellCount,

    direction,

    action,

    status: direction === 'WAIT'

      ? 'WAIT'

      : 'TECHNICAL_CONFIRMED',

    candleTime: last.timestamp,

    updatedAt: Date.now()

  };

  // ======================================
  // INDEX DASHBOARD WAIT / CONFIRMATION
  // ======================================

  if (isIndex) {

    indexConfirmations.set(

      symbol,

      confirmation

    );

    console.log(

      '[INDEX CONFIRMATION]',

      JSON.stringify(confirmation)

    );

  } else {

    console.log(

      '[STOCK CONFIRMATION]',

      symbol,

      'BUY:', buyCount + '/5',

      'SELL:', sellCount + '/5'

    );

  }

  if (direction === 'WAIT') {

    return null;

  }

  console.log(

    '[5/5 TECHNICAL CONFIRMED]',

    symbol,

    action

  );

  return confirmation;

}

// ========================================
// INDEX CONFIRMATION DASHBOARD DATA
// ========================================

function getIndexConfirmations() {

  return [...indexConfirmations.values()];

}
  }, 30000);

  ramMonitorTimer.unref();

  console.log('[RAM MONITOR STARTED]');

}

// ========================================
// PART 5 - AUTOMATIC OPTION SELECTION
// ========================================

const OPTION_CONFIG = {

  MIN_DELTA: 0.30,

  MAX_DELTA: 0.40,

  MAX_SPREAD: 2,

  MIN_PREMIUM: 5,

  MAX_PREMIUM: 1000,

  CAPITAL: 120000,

  MAX_RISK: 1200,

  STOP_LOSS_PERCENT: 20,

  TARGET1_PERCENT: 30,

  TARGET2_PERCENT: 50,

  RISK_FILTER_ENABLED: false

};

function roundPrice(value) {

  return Math.round(value * 100) / 100;

}

// ========================================
// NEAREST OPTION EXPIRY
// ========================================

function getNearestOptionExpiry(
  underlyingKey
) {

  const today = istDate();

  let nearest = null;

  for (const option of state.options) {

    if (

      option.underlying_key !==

      underlyingKey

    ) continue;

    const expiry = expiryOf(

      option.expiry

    );

    if (expiry < today) continue;

    if (!nearest || expiry < nearest) {

      nearest = expiry;

    }

  }

  return nearest;

}

// ========================================
// UPSTOX LIVE OPTION CHAIN
// ========================================

async function getOptionChain(

  instrumentKey,

  expiry

) {

  const params = new URLSearchParams({

    instrument_key: instrumentKey,

    expiry_date: expiry

  });

  const response = await api(

    '/v2/option/chain?' +

    params.toString()

  );

  if (!Array.isArray(response.data)) {

    console.log(

      '[OPTION CHAIN INVALID]',

      instrumentKey

    );

    return [];

  }

  return response.data;

}

// ========================================
// OPTION REJECTION LOG
// ========================================

function rejectOption(

  symbol,

  strike,

  side,

  reason

) {

  console.log(

    '[OPTION REJECT]',

    JSON.stringify({

      symbol,

      strike,

      side,

      reason

    })

  );

}

// ========================================
// AUTOMATIC STRIKE SELECTION
// ========================================

async function selectOption(
  confirmation
) {

  const symbol =
    confirmation.symbol;

  const underlyingKey =
    confirmation.instrumentKey;

  const isIndex =

    confirmation.marketType === 'INDEX';

  const action =
    confirmation.action;

  const side = action.startsWith('CE')

    ? 'CE'

    : 'PE';

  const isSell =
    action.endsWith('SELL');

  const expiry = getNearestOptionExpiry(

    underlyingKey

  );

  if (!expiry) {

    console.log(

      '[OPTION EXPIRY NOT FOUND]',

      symbol

    );

    return null;

  }

  const chain = await getOptionChain(

    underlyingKey,

    expiry

  );

  const candidates = [];

  for (const row of chain) {

    const strike = Number(

      row.strike_price

    );

    const spot = Number(

      row.underlying_spot_price

    );

    if (

      !Number.isFinite(strike) ||

      !Number.isFinite(spot) ||

      strike <= 0 ||

      spot <= 0

    ) continue;

    // OTM STRIKE ONLY

    const isOTM = side === 'CE'

      ? strike > spot

      : strike < spot;

    if (!isOTM) continue;

    const option = side === 'CE'

      ? row.call_options

      : row.put_options;

    if (!option) continue;

    const market =

      option.market_data || {};

    const greeks =

      option.option_greeks || {};

    const ltp = Number(market.ltp);

    const bid = Number(market.bid_price);

    const ask = Number(market.ask_price);

    const oi = Number(market.oi);

    const volume = Number(market.volume);

    const delta = Math.abs(

      Number(greeks.delta)

    );

    // ====================================
    // PREMIUM FILTER
    // ====================================

    if (

      !Number.isFinite(ltp) ||

      ltp < OPTION_CONFIG.MIN_PREMIUM ||

      ltp > OPTION_CONFIG.MAX_PREMIUM

    ) {

      rejectOption(

        symbol,

        strike,

        side,

        'PREMIUM FILTER FAILED'

      );

      continue;

    }

    // ====================================
    // DELTA FILTER
    // ====================================

    if (

      !Number.isFinite(delta) ||

      delta < OPTION_CONFIG.MIN_DELTA ||

      delta > OPTION_CONFIG.MAX_DELTA

    ) {

      rejectOption(

        symbol,

        strike,

        side,

        'DELTA FILTER FAILED'

      );

      continue;

    }

    // ====================================
    // BID ASK PROTECTION
    // ====================================

    if (

      !Number.isFinite(bid) ||

      !Number.isFinite(ask) ||

      bid <= 0 ||

      ask <= 0 ||

      ask < bid

    ) {

      rejectOption(

        symbol,

        strike,

        side,

        'INVALID BID ASK'

      );

      continue;

    }

    const midPrice = (bid + ask) / 2;

    const spread =

      (ask - bid) /

      midPrice * 100;

    if (

      spread > OPTION_CONFIG.MAX_SPREAD

    ) {

      rejectOption(

        symbol,

        strike,

        side,

        'SPREAD FILTER FAILED'

      );

      continue;

    }

    // ====================================
    // OPTION OI AND VOLUME
    // ====================================

    if (

      !Number.isFinite(oi) ||

      !Number.isFinite(volume) ||

      oi <= 0 ||

      volume <= 0

    ) {

      rejectOption(

        symbol,

        strike,

        side,

        'LOW OPTION LIQUIDITY'

      );

      continue;

    }

    const optionKey =

      option.instrument_key;

    if (!optionKey) continue;

    // ====================================
    // LOT SIZE FROM INSTRUMENT MASTER
    // ====================================

    const contract = state.options.find(

      x => x.instrument_key === optionKey

    );

    const lotSize = Number(

      contract?.lot_size

    );

    if (

      !Number.isInteger(lotSize) ||

      lotSize <= 0

    ) {

      rejectOption(

        symbol,

        strike,

        side,

        'INVALID LOT SIZE'

      );

      continue;

    }

    // SELL ENTRY = BID
    // BUY ENTRY = ASK

    const entry = isSell

      ? bid

      : ask;

    if (

      entry < OPTION_CONFIG.MIN_PREMIUM ||

      entry > OPTION_CONFIG.MAX_PREMIUM

    ) continue;

    candidates.push({

      symbol,

      action,

      marketType:

        confirmation.marketType,

      expiry,

      strike,

      side,

      spotPrice: spot,

      optionInstrumentKey: optionKey,

      premium: ltp,

      optionEntry: entry,

      bid,

      ask,

      delta,

      spread: roundPrice(spread),

      oi,

      volume,

      lotSize,

      distance:

        Math.abs(strike - spot)

    });

  }

  // ======================================
  // NEAREST VALID OTM STRIKE
  // ======================================

  candidates.sort((a, b) =>

    a.distance - b.distance ||

    a.spread - b.spread ||

    b.volume - a.volume

  );

  const selected = candidates[0];

  if (!selected) {

    console.log(

      '[NO VALID OPTION FOUND]',

      symbol,

      action

    );

    return null;

  }

  console.log(

    '[OPTION SELECTED]',

    JSON.stringify(selected)

  );

  return selected;

}

// ========================================
// ENTRY + STOP LOSS + TARGET
// ========================================

function calculateTradeLevels(option) {

  const entry =

    Number(option.optionEntry);

  const lotSize =

    Number(option.lotSize);

  const isSell =

    option.action.endsWith('SELL');

  if (

    !Number.isFinite(entry) ||

    entry <= 0 ||

    !Number.isInteger(lotSize) ||

    lotSize <= 0

  ) return null;

  const slDistance =

    entry *

    OPTION_CONFIG.STOP_LOSS_PERCENT /

    100;

  const target1Distance =

    entry *

    OPTION_CONFIG.TARGET1_PERCENT /

    100;

  const target2Distance =

    entry *

    OPTION_CONFIG.TARGET2_PERCENT /

    100;

  const stopLoss = roundPrice(

    isSell

      ? entry + slDistance

      : entry - slDistance

  );

  const target1 = roundPrice(

    isSell

      ? entry - target1Distance

      : entry + target1Distance

  );

  const target2 = roundPrice(

    isSell

      ? entry - target2Distance

      : entry + target2Distance

  );

  // ======================================
  // ESTIMATED STOP LOSS RISK PER LOT
  // ======================================

  const riskPerLot = roundPrice(

    Math.abs(entry - stopLoss) *

    lotSize

  );

  const profitTarget1 = roundPrice(

    Math.abs(target1 - entry) *

    lotSize

  );

  const profitTarget2 = roundPrice(

    Math.abs(target2 - entry) *

    lotSize

  );

  const riskExceeded =

    riskPerLot > OPTION_CONFIG.MAX_RISK;

  const suggestedLots = riskPerLot > 0

    ? Math.floor(

        OPTION_CONFIG.MAX_RISK /

        riskPerLot

      )

    : 0;

  if (riskExceeded) {

    console.log(

      '[RISK WARNING]',

      JSON.stringify({

        symbol: option.symbol,

        riskPerLot,

        maxRisk:

          OPTION_CONFIG.MAX_RISK

      })

    );

    if (

      OPTION_CONFIG.RISK_FILTER_ENABLED

    ) {

      console.log(

        '[RISK REJECT]',

        option.symbol

      );

      return null;

    }

  }

  return {

    entry,

    stopLoss,

    sl: stopLoss,

    target1,

    target2,

    riskPerLot,

    profitTarget1,

    profitTarget2,

    suggestedLots,

    riskExceeded,

    riskStatus: riskExceeded

      ? 'HIGH RISK'

      : 'WITHIN PLANNED SL RISK',

    capital: OPTION_CONFIG.CAPITAL,

    maxRisk: OPTION_CONFIG.MAX_RISK,

    autoOrder: false,

    tradeMode: 'MANUAL'

  };

}

// ========================================
// FINAL SIGNAL BUILDER
// ========================================

async function buildTradeSignal(
  confirmation
) {

  if (!confirmation) return null;

  const option = await selectOption(

    confirmation

  );

  if (!option) return null;

  const levels = calculateTradeLevels(

    option

  );

  if (!levels) return null;

  const signal = {

    ...confirmation,

    ...option,

    ...levels,

    id: require('crypto').randomUUID(),

    signalType: 'VERY_STRONG',

    status: 'CONFIRMED',

    confirmation: '5/5',

    createdAt: Date.now(),

    signalTime:

      new Date().toISOString(),

    liveLtp: null,

    livePnL: null

  };

    console.log('[LIVE SIGNAL]', JSON.stringify(signal));

  return signal;

}
// ========================================
// PART 6 - AUTOMATIC SCANNER
// ========================================

const SCANNER_CONFIG = {

  INDEX_CONCURRENCY: 4,

  STOCK_CONCURRENCY: 2,

  MAX_SIGNAL_HISTORY: 200,

  MAX_ERROR_HISTORY: 50,

  SCAN_INTERVAL_MS: 5000,

  STOCK_SCAN_INTERVAL_MS: 300000,

  AUTO_ORDER: false

};

let indexScanRunning = false;

let stockScanRunning = false;

let scannerTimer = null;

let shuttingDown = false;

let lastIndexSlot = null;

let lastStockScanAt = 0;

const scannerStats = {

  indexScanned: 0,

  stockScanned: 0,

  indexSignals: 0,

  stockSignals: 0,

  errors: 0,

  lastIndexScan: null,

  lastStockScan: null

};

// ========================================
// SIGNAL FRESHNESS PROTECTION
// ========================================

function isSignalFresh(signal) {

  if (!signal) return false;

  const time = Date.parse(

    signal.candleTime

  );

  if (!Number.isFinite(time)) {

    return false;

  }

  if (signal.marketType === 'INDEX') {

    const age = Date.now() -

      (time + 300000);

    return (

      isMarketOpen() &&

      istDate(new Date(time)) ===

        istDate() &&

      age >= 0 &&

      age < 300000

    );

  }

  // Stock signals use completed daily candles.

  return (

    istDate(new Date(time)) <= istDate() &&

    Date.now() - time < 7 * 86400000

  );

}

// ========================================
// DUPLICATE SIGNAL PROTECTION
// ========================================

function getSignalKey(signal) {

  const candle =

    signal.marketType === 'INDEX'

      ? signal.candleTime

      : istDate(

          new Date(signal.candleTime)

        );

  return [

    signal.marketType,

    signal.symbol,

    signal.action,

    candle

  ].join('|');

}

function isDuplicateSignal(signal) {

  const key = getSignalKey(signal);

  return state.lastAlerts.has(key);

}

// ========================================
// CLEAN OLD SIGNAL KEYS
// ========================================

function cleanDuplicateKeys() {

  const now = Date.now();

  for (const [key, time] of state.lastAlerts) {

    if (

      now - time >

      7 * 86400000

    ) {

      state.lastAlerts.delete(key);

    }

  }

  while (state.lastAlerts.size > 5000) {

    const oldest =

      state.lastAlerts.keys().next().value;

    state.lastAlerts.delete(oldest);

  }

}

// ========================================
// SAVE LIVE SIGNAL
// ========================================

function saveLiveSignal(signal) {

  if (!signal) return false;

  if (!isSignalFresh(signal)) {

    console.log(

      '[SIGNAL STALE REJECTED]',

      signal.symbol

    );

    return false;

  }

  if (isDuplicateSignal(signal)) {

    console.log(

      '[DUPLICATE SIGNAL BLOCKED]',

      signal.symbol

    );

    return false;

  }

  const key = getSignalKey(signal);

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

  if (signal.marketType === 'INDEX') {

    scannerStats.indexSignals++;

    const old =

      indexConfirmations.get(signal.symbol);

    indexConfirmations.set(

      signal.symbol,

      {

        ...old,

        status: 'CONFIRMED',

        action: signal.action,

        strike: signal.strike,

        expiry: signal.expiry,

        signalId: signal.id,

        optionInstrumentKey:

          signal.optionInstrumentKey,

        updatedAt: Date.now()

      }

    );

  } else {

    scannerStats.stockSignals++;

  }

  // Live Market module automatically reads
  // state.signals every 1000 milliseconds.

  console.log(

    '[SIGNAL SAVED]',

    JSON.stringify({

      symbol: signal.symbol,

      action: signal.action,

      strike: signal.strike,

      entry: signal.entry,

      sl: signal.stopLoss,

      target1: signal.target1,

      target2: signal.target2,

      riskPerLot: signal.riskPerLot

    })

  );

  return true;

}

// ========================================
// SCANNER ERROR HISTORY
// ========================================

function saveScannerError(

  symbol,

  error

) {

  scannerStats.errors++;

  state.errors.unshift({

    symbol,

    message: error.message,

    time: new Date().toISOString()

  });

  if (

    state.errors.length >

    SCANNER_CONFIG.MAX_ERROR_HISTORY

  ) {

    state.errors.length =

      SCANNER_CONFIG.MAX_ERROR_HISTORY;

  }

  console.error(

    '[SCAN ERROR]',

    symbol,

    error.message

  );

}

// ========================================
// SINGLE INSTRUMENT SCANNER
// ========================================

async function scanInstrument(

  instrument,

  marketType

) {

  const isIndex =

    marketType === 'INDEX';

  const symbol = isIndex

    ? getIndexSymbol(instrument)

    : instrument.underlying_symbol;

  try {

    if (shuttingDown) return null;

    const candles = isIndex

      ? await getIndexCandles(instrument)

      : await getStockCandles(instrument);

    if (!candles.length) {

      if (isIndex) {

        indexConfirmations.set(symbol, {

          symbol,

          status: 'WAIT',

          reason: 'NO CANDLE DATA',

          updatedAt: Date.now()

        });

      }

      return null;

    }

    const confirmation = analyseInstrument(

      instrument,

      candles,

      marketType

    );

    if (!confirmation) return null;

    if (isDuplicateSignal(confirmation)) {

      console.log(

        '[DUPLICATE TECHNICAL SIGNAL]',

        symbol

      );

      return null;

    }

    if (!isSignalFresh(confirmation)) {

      return null;

    }

    const signal = await buildTradeSignal(

      confirmation

    );

    if (!signal) {

      if (isIndex) {

        indexConfirmations.set(symbol, {

          ...confirmation,

          status: 'WAIT',

          reason: 'NO VALID OPTION',

          updatedAt: Date.now()

        });

      }

      return null;

    }

    // Recheck after option chain request.

    if (!isSignalFresh(signal)) {

      console.log(

        '[FINAL FRESHNESS FAILED]',

        symbol

      );

      return null;

    }

    const saved = saveLiveSignal(signal);

    return saved ? signal : null;

  } catch (error) {

    saveScannerError(symbol, error);

    if (isIndex) {

      indexConfirmations.set(symbol, {

        symbol,

        status: 'WAIT',

        reason: error.message,

        updatedAt: Date.now()

      });

    }

    return null;

  }

}

// ========================================
// LOW RAM CONCURRENT WORKERS
// ========================================

async function runWorkers(

  instruments,

  concurrency,

  marketType

) {

  let position = 0;

  let scanned = 0;

  let buy = 0;

  let sell = 0;

  const worker = async () => {

    while (

      position < instruments.length &&

      !shuttingDown &&

      isMarketOpen()

    ) {

      const current = position++;

      const instrument =

        instruments[current];

      const symbol =

        marketType === 'INDEX'

          ? getIndexSymbol(instrument)

          : instrument.underlying_symbol;

      console.log(

        '[SCAN PROGRESS]',

        `${current + 1}/${instruments.length}`,

        symbol

      );

      const signal = await scanInstrument(

        instrument,

        marketType

      );

      scanned++;

      if (signal?.direction === 'BUY') {

        buy++;

      }

      if (signal?.direction === 'SELL') {

        sell++;

      }

    }

  };

  const count = Math.min(

    concurrency,

    instruments.length

  );

  await Promise.all(

    Array.from(

      { length: count },

      () => worker()

    )

  );

  return {

    scanned,

    buy,

    sell

  };

}

// ========================================
// FOUR INDEX AUTO SCANNER
// ========================================

async function scanIndexes() {

  if (

    indexScanRunning ||

    shuttingDown ||

    !isMarketOpen()

  ) return null;

  indexScanRunning = true;

  const started = Date.now();

  try {

    console.log(

      '[INDEX AUTO SCAN START]'

    );

    const result = await scanContext.run(

      'INDEX',

      () => runWorkers(

        state.indexes,

        SCANNER_CONFIG.INDEX_CONCURRENCY,

        'INDEX'

      )

    );

    scannerStats.indexScanned =

      result.scanned;

    scannerStats.lastIndexScan =

      new Date().toISOString();

    console.log(

      '[INDEX SCAN COMPLETE]',

      JSON.stringify({

        ...result,

        seconds:

          (Date.now() - started) / 1000

      })

    );

    return result;

  } catch (error) {

    saveScannerError('INDEX SCAN', error);

    return null;

  } finally {

    indexScanRunning = false;

  }

}

// ========================================
// ALL NSE F&O STOCK SCANNER
// ========================================

async function scanStocks() {

  if (

    stockScanRunning ||

    shuttingDown ||

    !isMarketOpen()

  ) return null;

  stockScanRunning = true;

  const started = Date.now();

  try {

    console.log(

      '[STOCK AUTO SCAN START]',

      state.stocks.length

    );

    const result = await scanContext.run(

      'STOCK',

      () => runWorkers(

        state.stocks,

        SCANNER_CONFIG.STOCK_CONCURRENCY,

        'STOCK'

      )

    );

    scannerStats.stockScanned =

      result.scanned;

    scannerStats.lastStockScan =

      new Date().toISOString();

    console.log(

      '[STOCK SCAN COMPLETE]',

      JSON.stringify({

        ...result,

        seconds:

          (Date.now() - started) / 1000

      })

    );

    return result;

  } catch (error) {

    saveScannerError('STOCK SCAN', error);

    return null;

  } finally {

    stockScanRunning = false;

  }

}

// ========================================
// AUTOMATIC 5 MINUTE SCHEDULER
// ========================================

function startAutoScanner() {

  if (scannerTimer) return;

  scannerTimer = setInterval(() => {

    if (shuttingDown) return;

    if (!isMarketOpen()) return;

    const t = istTime();

    const minutes =

      t.hour * 60 + t.minute;

    // First completed candle at 09:20.

    if (minutes < 560) return;

    const slot =

      istDate() + ':' +

      Math.floor(minutes / 5);

    // Allow Upstox candle publication time.

    if (

      minutes % 5 === 0 &&

      t.second < 15

    ) return;

    // INDEX SCAN EVERY 5 MINUTES

    if (

      slot !== lastIndexSlot &&

      !indexScanRunning

    ) {

      lastIndexSlot = slot;

      scanIndexes().catch(error => {

        saveScannerError(

          'INDEX AUTO',

          error

        );

      });

    }

    // STOCK SCAN EVERY 5 MINUTES

    if (

      !stockScanRunning &&

      !indexScanRunning &&

      Date.now() - lastStockScanAt >=

        SCANNER_CONFIG.STOCK_SCAN_INTERVAL_MS

    ) {

      lastStockScanAt = Date.now();

      scanStocks().catch(error => {

        saveScannerError(

          'STOCK AUTO',

          error

        );

      });

    }

    cleanDuplicateKeys();

  }, SCANNER_CONFIG.SCAN_INTERVAL_MS);

  console.log(

    '[AUTO SCANNER STARTED]'

  );

  console.log(

    '[FIRST INDEX SCAN 09:20 IST]'

  );

  console.log(

    '[INDEX SCAN EVERY 5 MINUTES]'

  );

  console.log(

    '[STOCK DAILY EMA SCANNER]'

  );

  console.log(

    '[AUTO ORDER DISABLED]'

  );

  console.log(

    '[MANUAL TRADE ONLY]'

  );

}

// ========================================
// ACTIVE INDEX SIGNALS
// ========================================

function getActiveIndexSignals() {

  return state.signals.filter(signal =>

    signal.marketType === 'INDEX' &&

    isSignalFresh(signal)

  );

}

// ========================================
// ACTIVE STOCK SIGNALS
// ========================================

function getActiveStockSignals() {

  return state.signals.filter(signal =>

    signal.marketType === 'STOCK' &&

    signal.expiry >= istDate() &&

    isSignalFresh(signal)

  );

}

// ========================================
// COMPLETE SIGNAL HISTORY
// ========================================

function getSignalHistory() {

  return state.signals.slice(

    0,

    SCANNER_CONFIG.MAX_SIGNAL_HISTORY

  );

}

// ========================================
// SCANNER STATUS
// ========================================

function getScannerStatus() {

  return {

    version: CONFIG.VERSION,

    marketOpen: isMarketOpen(),

    indexScanRunning,

    stockScanRunning,

    stocks: state.stocks.length,

    indexes: state.indexes.length,

    options: state.options.length,

    totalSignals: state.signals.length,

    ...scannerStats,

    ramMB: Math.round(

      process.memoryUsage().rss / 1048576

    ),

    heapMB: Math.round(

      process.memoryUsage().heapUsed /

      1048576

    ),

    historyCache: historyCache.size,

    autoOrder: false,

    tradeMode: 'MANUAL'

  };

}
    JSON.stringify(signal)

  );

  return signal;

}

// ========================================
// PART 7 - SERVER + LIVE API + SECURITY
// ========================================

const fs = require('fs');

const path = require('path');

const crypto = require('crypto');

const API_KEY = process.env.API_KEY || '';

let scannerReady = false;

let startupError = null;

const serverStartedAt = Date.now();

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
// API KEY SECURITY
// ========================================

function authorized(req) {

  if (!API_KEY) return false;

  const supplied = String(

    req.headers['x-api-key'] ||

    req.headers.authorization
      ?.replace(/^Bearer\s+/i, '') ||

    ''

  );

  const a = Buffer.from(supplied);

  const b = Buffer.from(API_KEY);

  return (

    a.length === b.length &&

    crypto.timingSafeEqual(a, b)

  );

}

// ========================================
// LIVE MARKET DASHBOARD DATA
// ========================================

function getLiveMarketData() {

  const live = liveMarket.data();

  return {

    ...live,

    version: CONFIG.VERSION,

    marketOpen: isMarketOpen(),

    scannerReady,

    refreshMs: 1000,

    confirmations:

      getIndexConfirmations(),

    activeIndexSignals:

      getActiveIndexSignals(),

    activeStockSignals:

      getActiveStockSignals(),

    serverTime:

      new Date().toISOString()

  };

}

// ========================================
// DASHBOARD STATUS
// ========================================

function getDashboardData() {

  return {

    status: 'SUCCESS',

    ready: scannerReady,

    ...getScannerStatus(),

    liveMarket: liveMarket.data(),

    confirmations:

      getIndexConfirmations(),

    indexSignals:

      getActiveIndexSignals(),

    stockSignals:

      getActiveStockSignals(),

    signals:

      getSignalHistory(),

    errors:

      state.errors.slice(0, 10),

    serverTime:

      new Date().toISOString()

  };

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

      if (req.method !== 'GET') {

        return sendJSON(res, {

          status: 'ERROR',

          message: 'Method not allowed'

        }, 405);

      }

      // ==================================
      // PUBLIC HEALTH CHECK
      // ==================================

      if (route === '/health') {

        return sendJSON(res, {

          status: scannerReady

            ? 'OK'

            : 'INITIALIZING',

          version: CONFIG.VERSION,

          ready: scannerReady,

          uptime: Math.floor(

            process.uptime()

          )

        });

      }

      // ==================================
      // DASHBOARD HTML
      // ==================================

      if (

        route === '/' ||

        route === '/index.html'

      ) {

        const file = path.join(

          __dirname,

          'index.html'

        );

        if (!fs.existsSync(file)) {

          return sendJSON(res, {

            status: 'ERROR',

            message: 'index.html missing'

          }, 404);

        }

        res.writeHead(200, {

          'Content-Type':

            'text/html; charset=utf-8',

          'Cache-Control': 'no-store',

          'X-Content-Type-Options':

            'nosniff',

          'X-Frame-Options': 'DENY',

          'Referrer-Policy':

            'no-referrer'

        });

        const stream =

          fs.createReadStream(file);

        stream.on('error', () => {

          res.destroy();

        });

        stream.pipe(res);

        return;

      }

      // ==================================
      // API SECURITY
      // ==================================

      if (route.startsWith('/api/')) {

        if (!API_KEY) {

          return sendJSON(res, {

            status: 'ERROR',

            message:

              'API_KEY not configured'

          }, 503);

        }

        if (!authorized(req)) {

          return sendJSON(res, {

            status: 'ERROR',

            message: 'Unauthorized'

          }, 401);

        }

      }

      // ==================================
      // LOGIN KEY VALIDATION
      // ==================================

      if (route === '/api/login') {

        return sendJSON(res, {

          status: 'SUCCESS',

          authenticated: true

        });

      }

      // ==================================
      // LIVE MARKET API - HTTP 404 FIX
      // ==================================

      if (

        route === '/api/live-market' ||

        route === '/api/live-prices'

      ) {

        return sendJSON(

          res,

          getLiveMarketData()

        );

      }

      // ==================================
      // LIVE INDEX CONFIRMATION
      // ==================================

      if (

        route === '/api/index-confirmations'

      ) {

        return sendJSON(res, {

          status: 'SUCCESS',

          data:

            getIndexConfirmations()

        });

      }

      // ==================================
      // SERVER STATUS
      // ==================================

      if (route === '/api/status') {

        return sendJSON(res, {

          status: 'SUCCESS',

          ready: scannerReady,

          startupError,

          ...getScannerStatus(),

          websocketConnected:

            liveMarket.data().connected,

          uptime:

            Math.floor(process.uptime())

        });

      }

      // ==================================
      // DASHBOARD API
      // ==================================

      if (route === '/api/dashboard') {

        return sendJSON(

          res,

          getDashboardData()

        );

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

            saveScannerError(

              'MANUAL INDEX SCAN',

              error

            );

          });

        }

        const signals =

          getActiveIndexSignals();

        return sendJSON(res, {

          status: 'SUCCESS',

          count: signals.length,

          signals,

          data: signals,

          confirmations:

            getIndexConfirmations(),

          running: indexScanRunning

        });

      }

      // ==================================
      // ALL STOCK SCAN SIGNALS
      // ==================================

      if (route === '/api/scan') {

        if (

          url.searchParams.get('refresh')

            === 'true' &&

          scannerReady &&

          isMarketOpen() &&

          !stockScanRunning

        ) {

          scanStocks().catch(error => {

            saveScannerError(

              'MANUAL STOCK SCAN',

              error

            );

          });

        }

        const signals =

          getActiveStockSignals();

        return sendJSON(res, {

          status: 'SUCCESS',

          count: signals.length,

          signals,

          data: signals,

          running: stockScanRunning

        });

      }

      // ==================================
      // BULLISH STOCK SIGNALS
      // ==================================

      if (route === '/api/bullish') {

        const signals =

          getActiveStockSignals()

            .filter(s =>

              s.direction === 'BUY'

            );

        return sendJSON(res, {

          status: 'SUCCESS',

          count: signals.length,

          signals,

          data: signals

        });

      }

      // ==================================
      // BEARISH STOCK SIGNALS
      // ==================================

      if (route === '/api/bearish') {

        const signals =

          getActiveStockSignals()

            .filter(s =>

              s.direction === 'SELL'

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

      if (

        route === '/api/alerts' ||

        route === '/api/signals' ||

        route === '/api/history'

      ) {

        const signals =

          getSignalHistory();

        return sendJSON(res, {

          status: 'SUCCESS',

          count: signals.length,

          signals,

          data: signals

        });

      }

      // ==================================
      // ALL NSE F&O STOCKS
      // ==================================

      if (route === '/api/fno-stocks') {

        const stocks = state.stocks.map(

          s => ({

            symbol: s.underlying_symbol,

            instrumentKey:

              s.underlying_key,

            futureKey:

              s.instrument_key,

            expiry:

              expiryOf(s.expiry)

          })

        );

        return sendJSON(res, {

          status: 'SUCCESS',

          count: stocks.length,

          stocks,

          data: stocks

        });

      }

      // ==================================
      // UNKNOWN ROUTE
      // ==================================

      return sendJSON(res, {

        status: 'ERROR',

        message: 'Route not found'

      }, 404);

    } catch (error) {

      console.error(

        '[SERVER ERROR]',

        error.message

      );

      if (!res.headersSent) {

        return sendJSON(res, {

          status: 'ERROR',

          message: 'Internal server error'

        }, 500);

      }

      res.end();

    }

  }

);

// ========================================
// SERVER CONNECTION PROTECTION
// ========================================

server.requestTimeout = 30000;

server.headersTimeout = 15000;

server.keepAliveTimeout = 5000;

server.maxHeadersCount = 100;

// ========================================
// INITIALIZE SCANNER
// ========================================

async function initializeScanner() {

  console.log(

    '[V14 SCANNER INITIALIZING]'

  );

  try {

    if (!TOKEN) {

      throw new Error(

        'UPSTOX_ACCESS_TOKEN missing'

      );

    }

    await loadInstruments();

    if (state.indexes.length !== 4) {

      throw new Error(

        'Expected four indexes, loaded: ' +

        state.indexes.length

      );

    }

    if (!state.stocks.length) {

      throw new Error(

        'NSE F&O stocks not loaded'

      );

    }

    if (!state.options.length) {

      throw new Error(

        'Option contracts not loaded'

      );

    }

    scannerReady = true;

    startupError = null;

    startAutoScanner();

    console.log(

      '[V14 SCANNER READY]'

    );

  } catch (error) {

    scannerReady = false;

    startupError = error.message;

    console.error(

      '[INITIALIZATION ERROR]',

      startupError

    );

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

    console.log(CONFIG.VERSION);

    console.log(

      '[PORT]',

      CONFIG.PORT

    );

    console.log(

      '[NIFTY BANKNIFTY FINNIFTY SENSEX]'

    );

    console.log(

      '[LIVE UPSTOX DATA ONLY]'

    );

    console.log(

      '[LIVE DASHBOARD 1000 MS]'

    );

    console.log(

      '[EMA 9/15 RECENT INDEX CROSS]'

    );

    console.log(

      '[INDEX 5 MINUTE EMA]'

    );

    console.log(

      '[STOCK DAILY EXACT EMA CROSS]'

    );

    console.log(

      '[FUTURES OI INCREASE REQUIRED]'

    );

    console.log(

      '[POSITIVE CHANGE IN OI REQUIRED]'

    );

    console.log(

      '[VOLUME INCREASE 1.5X]'

    );

    console.log(

      '[ALL 5 CONDITIONS REQUIRED]'

    );

    console.log(

      '[MARKET UP = PE SELL]'

    );

    console.log(

      '[MARKET DOWN = CE SELL]'

    );

    console.log(

      '[INDEX OTM STRIKE ONLY]'

    );

    console.log(

      '[DELTA 0.30 - 0.40]'

    );

    console.log(

      '[MAX SPREAD 2 PERCENT]'

    );

    console.log(

      '[RSI DISABLED]'

    );

    console.log(

      '[VWAP DISABLED]'

    );

    console.log(

      '[1200 RISK FILTER DISABLED]'

    );

    console.log(

      '[RISK PER LOT DISPLAY ENABLED]'

    );

    console.log(

      '[ALL NSE F&O STOCKS]'

    );

    console.log(

      '[AUTO ORDER DISABLED]'

    );

    console.log(

      '[MANUAL TRADE ONLY]'

    );

    console.log(

      '[API SECURITY]',

      API_KEY ? 'ENABLED' : 'KEY MISSING'

    );

    console.log(

      '================================'

    );

    startRAMMonitor();

    if (TOKEN) {

      liveMarket.start();

      console.log(

        '[V14 LIVE MARKET STARTED]'

      );

    }

    initializeScanner();

  }

);

// ========================================
// SAFE SHUTDOWN
// ========================================

function safeShutdown(signal) {

  if (shuttingDown) return;

  shuttingDown = true;

  scannerReady = false;

  console.log(

    '[V14 SAFE SHUTDOWN]',

    signal

  );

  clearInterval(scannerTimer);

  clearInterval(ramMonitorTimer);

  liveMarket.stop();

  historyCache.clear();

  indexConfirmations.clear();

  const forceExit = setTimeout(() => {

    process.exit(0);

  }, 10000);

  forceExit.unref();

  server.close(() => {

    clearTimeout(forceExit);

    process.exit(0);

  });

}

process.on('SIGTERM', () => {

  safeShutdown('SIGTERM');

});

process.on('SIGINT', () => {

  safeShutdown('SIGINT');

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

