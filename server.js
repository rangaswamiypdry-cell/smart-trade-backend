'use strict';

const http = require('http');

const CONFIG = {
  VERSION: 'SMART_TRADE_INDIA_V12',

  TIMEFRAME: 5,

  EMA_FAST: 9,
  EMA_SLOW: 15,

  VOLUME_PERIOD: 20,
  VOLUME_MULTIPLIER: 1.5,

  MIN_CONDITIONS: 5,

  SCAN_LIMIT: 220,
  CONCURRENCY: 3,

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

function istDate(date = new Date()) {

  return new Intl.DateTimeFormat('en-CA', {

    timeZone: 'Asia/Kolkata',

    year: 'numeric',
    month: '2-digit',
    day: '2-digit'

  }).format(date);
}

function expiryOf(value) {

  if (typeof value === 'number') {

    return istDate(new Date(value));

  }

  return String(value || '').slice(0, 10);
  }

// ---------- INSTRUMENT MASTER ----------

async function loadInstruments() {

  const response = await fetch(MASTER_URL, {
    signal: AbortSignal.timeout(60000)
  });

  if (!response.ok) {
    throw new Error(
      'Instrument master download failed'
    );
  }

  const zlib = require('zlib');

  const buffer = Buffer.from(
    await response.arrayBuffer()
  );

  const records = JSON.parse(
    zlib.gunzipSync(buffer).toString('utf8')
  );

  state.instruments = records;

  console.log(
    '[MASTER INSTRUMENTS]',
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

    expiryOf(x.expiry) >= istDate()

  );

  const nearest = new Map();

  for (const item of futures) {

    const symbol = item.underlying_symbol;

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

  // ---------- INDEX SELECTION ----------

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
    '[V12 SELECTED INDEXES]',

    state.indexes.map(x => ({

      name: x.trading_symbol,

      segment: x.segment,

      key: x.instrument_key

    }))
  );

  // ---------- OPTION CONTRACTS ----------

  state.options = records.filter(x =>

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

  return {

    stockFutures: state.stocks.length,

    indexes: state.indexes.map(x => ({

      symbol: x.trading_symbol,

      key: x.instrument_key

    })),

    options: state.options.length

  };
}

// ---------- INDEX FUTURE KEY ----------

function getIndexFutureKey(item) {

  const futures = state.instruments.filter(x =>

    ['NSE_FO', 'BSE_FO']
      .includes(x.segment) &&

    x.instrument_type === 'FUT' &&

    x.underlying_key === item.underlyingKey &&

    x.instrument_key &&

    expiryOf(x.expiry) >= istDate()

  );

  futures.sort((a, b) =>

    expiryOf(a.expiry).localeCompare(
      expiryOf(b.expiry)
    )

  );
console.log('[FUTURE SELECTED]', {
  symbol: item.name || item.symbol,
  contracts: futures.map(x => ({
    key: x.instrument_key,
    symbol: x.trading_symbol,
    expiry: expiryOf(x.expiry)
  }))
});
  return futures[0]?.instrument_key || null;
}

// ---------- COMPLETED CANDLES ----------

function normalizeCandles(rows) {

  const now = Date.now();
  const unique = new Map();

  for (const c of rows || []) {

    const time = new Date(c[0]).getTime();

    if (!Number.isFinite(time)) continue;

    // Completed 5-minute candles only

    if (time + 300000 > now) continue;

    unique.set(time, {

      time: c[0],

      open: Number(c[1]),
      high: Number(c[2]),
      low: Number(c[3]),
      close: Number(c[4]),

      volume: c[5] == null
        ? null : Number(c[5]),

      oi: c[6] == null
        ? null : Number(c[6])

    });
  }

  return [...unique.values()].sort(
    (a, b) =>
      new Date(a.time) - new Date(b.time)
  );
}

// ---------- 5 MINUTE CANDLES ----------

const historicalCandleCache = new Map();

async function getCandles(instrumentKey) {

  const today = istDate();

  const key = encodeURIComponent(instrumentKey);

  let cached = historicalCandleCache.get(instrumentKey);

  if (!cached || cached.date !== today) {

    const from = istDate(
      new Date(Date.now() - 25 * 86400000)
    );

    const yesterday = istDate(
      new Date(Date.now() - 86400000)
    );

    const history = await api(
      `/v3/historical-candle/${key}/minutes/5/${yesterday}/${from}`
    );

    cached = {
      date: today,
      candles: (history.data?.candles || [])
        .filter(c => istDate(new Date(c[0])) < today)
        .sort((a, b) => new Date(b[0]) - new Date(a[0]))
        .slice(0, 250)
    };

    if (cached.candles.length >= 30) {
      historicalCandleCache.set(instrumentKey, cached);
    }

    console.log(
      '[HISTORY CACHE LOADED]',
      instrumentKey
    );

  } else {

    console.log(
      '[HISTORY CACHE HIT]',
      instrumentKey
    );

  }

  const intraday = await api(
    `/v3/historical-candle/intraday/${key}/minutes/5`
  );

  return normalizeCandles([
    ...cached.candles,
    ...(intraday.data?.candles || [])
  ]).slice(-250);
}

// ---------- STOCK DAILY CANDLES ----------

const dailyCandleCache = new Map();

async function getDailyCandles(instrumentKey) {

  const today = istDate();

  const cached =
    dailyCandleCache.get(instrumentKey);

  if (cached && cached.date === today) {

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

      );

  if (candles.length >= 30) {

    dailyCandleCache.set(instrumentKey, {

      date: today,

      candles

    });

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

    const future =
      futureMap.get(time);

    const validOI =

      future &&

      Number.isFinite(future.oi) &&

      future.oi > 0;

    const validVolume =

      future &&

      Number.isFinite(future.volume) &&

      future.volume >= 0;

    if (c === lastSpot) {

      console.log('[INDEX OI CHECK]', {

        symbol: item.symbol,

        futureKey,

        candleTime: c.time,

        matched: Boolean(future),

        oi: validOI
          ? future.oi : null,

        volume: validVolume
          ? future.volume : null,

        oiAvailable: Boolean(validOI)

      });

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
    
// ---------- EMA ----------

function EMA(values, period) {

  if (values.length < period) return null;

  const k = 2 / (period + 1);

  let result = values
    .slice(0, period)
    .reduce((a, b) => a + b, 0) / period;

  for (let i = period; i < values.length; i++) {

    result =
      values[i] * k +
      result * (1 - k);

  }

  return result;
}

// ---------- AVERAGE ----------

function average(values) {

  return values.length

    ? values.reduce((a, b) => a + b, 0)
      / values.length

    : 0;
}

// ---------- ATR ----------

function ATR(candles, period = 14) {

  const ranges = [];

  for (let i = 1; i < candles.length; i++) {

    const c = candles[i];

    const p = candles[i - 1];

    ranges.push(Math.max(

      c.high - c.low,

      Math.abs(c.high - p.close),

      Math.abs(c.low - p.close)

    ));

  }

  return ranges.length >= period

    ? average(ranges.slice(-period))

    : null;
}

// ---------- EXACT EMA 9/15 CROSS ----------

function detectEMACross(closes) {

  if (closes.length < 30) {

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

function detectRecentIndexCross(candles) {
  const last = candles.at(-1);
  if (!last) return 'NONE';

  const today = istDate(new Date(last.time));
  const closes = candles.map(c => c.close);

  if (!closes.every(Number.isFinite)) return 'NONE';

  for (let offset = 0; offset < 3; offset++) {
    const end = candles.length - 1 - offset;

    if (end < 29) break;

    const candle = candles[end];

    if (istDate(new Date(candle.time)) !== today) break;

    if (new Date(last.time) - new Date(candle.time)
        !== offset * 300000) break;

    const cross = detectEMACross(
      closes.slice(0, end + 1)
    );

    if (cross !== 'NONE') return cross;
  }

  return 'NONE';
}

// ---------- SIGNAL ENGINE ----------

function analyseInstrument(
  item,
  candles,
  dailyCandles = [],
  spotCandles = []
) {

  if (!candles || candles.length < 30) {

    return null;

  }

  const isStock =
    item.marketType === 'STOCK';

  const isIndex =
    item.marketType === 'INDEX';

  const closes =
    candles.map(c => c.close);

  if (!closes.every(Number.isFinite)) {

    return null;

  }

  const last = candles.at(-1);

  const prev = candles.at(-2);

  // ---------- TODAY CANDLE CHECK ----------

const today = istDate();

const lastDate = istDate(new Date(last.time));
const prevDate = istDate(new Date(prev.time));

const firstIndexCandle =
  isIndex &&
  lastDate === today &&
  prevDate < today &&
  last.time.slice(11, 16) === '09:15' &&
  prev.time.slice(11, 16) === '15:25';

if (
  lastDate !== today ||
  (!firstIndexCandle && prevDate !== today)
) {
  return null;
}

const candleEnd =
  new Date(last.time).getTime() + 300000;

const candleAge = Date.now() - candleEnd;

if (
  candleAge < 0 ||
  candleAge >= 300000
) {
  return null;
}

if (
  !firstIndexCandle &&
  new Date(last.time).getTime() -
  new Date(prev.time).getTime() !== 300000
) {
  return null;
}

  // ---------- STOCK DAILY EMA ----------

  if (isStock) {

    if (dailyCandles.length < 30) {

      return null;

    }

    const previousSession = candles

      .filter(c =>

        istDate(new Date(c.time)) < istDate()

      ).at(-1);

    if (

      !previousSession ||

      istDate(new Date(dailyCandles.at(-1).time)) !==

      istDate(new Date(previousSession.time))

    ) {

      return null;

    }

  }

  // ---------- INDEX 5 MIN / STOCK DAILY ----------

  let emaCloses = closes;

  if (isStock) {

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

    emaCloses = [

      ...dailyCandles.map(c => c.close),

      spotLast.close

    ];

  }

  const ema9 =
    EMA(emaCloses, CONFIG.EMA_FAST);

  const ema15 =
    EMA(emaCloses, CONFIG.EMA_SLOW);

  if (

    !Number.isFinite(ema9) ||

    !Number.isFinite(ema15)

  ) {

    return null;

  }

  
const cross = isIndex
  ? detectRecentIndexCross(candles)
  : detectEMACross(emaCloses);
  

  // ---------- ATR ----------

  const atr =
    ATR(candles, CONFIG.ATR_PERIOD);

  if (

    !Number.isFinite(atr) ||

    atr <= 0

  ) {

    return null;

  }

  // ---------- VOLUME CONFIRMATION ----------

  const volumeHistory = candles

    .slice(-(CONFIG.VOLUME_PERIOD + 1), -1)

    .map(c => c.volume);

  if (

    volumeHistory.length !== CONFIG.VOLUME_PERIOD ||

    !volumeHistory.every(
      x => Number.isFinite(x) && x >= 0
    ) ||

    !Number.isFinite(last.volume) ||

    !Number.isFinite(prev.volume) ||

    last.volume <= 0

  ) {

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

  // ---------- REAL OI CONFIRMATION ----------

  if (

    !Number.isFinite(last.oi) ||

    !Number.isFinite(prev.oi) ||

    last.oi <= 0 ||

    prev.oi <= 0

  ) {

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

  // ---------- PRICE CONFIRMATION ----------

  const priceChange =
    last.close - prev.close;

  const priceChangePct =
    prev.close > 0

      ? (priceChange / prev.close) * 100

      : null;

  // ---------- INDEX TREND FILTER ----------

  const bullishTrend =

    ema9 > ema15 &&

    last.close > ema9 &&

    last.close > ema15;

  const bearishTrend =

    ema9 < ema15 &&

    last.close < ema9 &&

    last.close < ema15;

  // ---------- BULLISH CONDITIONS ----------

  const buy = {

    emaCross:
      isIndex
        ? cross === 'UP' && bullishTrend
        : cross === 'UP' && ema9 > ema15,

    priceIncrease:
      priceChange > 0,

    volumeIncrease:
      volumeIncrease,

    oiIncrease:
      oiIncrease,

    bullishCandle:
      last.close > last.open

  };

  // ---------- BEARISH CONDITIONS ----------

  const sell = {

    emaCross:
      isIndex
        ? cross === 'DOWN' && bearishTrend
        : cross === 'DOWN' && ema9 < ema15,

    priceDecrease:
      priceChange < 0,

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

  // ---------- INDEX DEBUG ----------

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

        volumeChange,
        volumeChangePct,
        volumeRatio,
        volumeIncrease,

        oi: last.oi,

        previousOI: prev.oi,

        oiChange,
        oiChangeValue,
        oiIncrease,

        buyConditions: buy,

        sellConditions: sell,

        buyCount,
        sellCount,

        candleTime: last.time

      })

    );

  }

  // ---------- ALL CONDITIONS REQUIRED ----------

  let signal = 'WAIT';

  if (

    isIndex

      ? buyCount === 5 && bullishTrend

      : buyCount === CONFIG.MIN_CONDITIONS

  ) {

    signal = 'VERY_STRONG_BUY';

  } else if (

    isIndex

      ? sellCount === 5 && bearishTrend

      : sellCount === CONFIG.MIN_CONDITIONS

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

  // ---------- DIRECTION ----------

  const isBuy =
    signal === 'VERY_STRONG_BUY';

  const action = isIndex

    ? (isBuy ? 'SELL PE' : 'SELL CE')

    : (isBuy ? 'BUY CE' : 'BUY PE');

  // ---------- ENTRY / SL / TARGET ----------

  const risk =
    atr * CONFIG.SL_ATR;

  const entry =
    last.close;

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

    timeframe: isStock ? '1D' : '5min',

    confirmationTimeframe: '5min',

    dataSource: 'UPSTOX',

    candleClosed: true

  };
    }
        
// ---------- AUTOMATIC OPTION SELECTION ----------

async function selectStrike(signal) {

  const isIndex =
    signal.marketType === 'INDEX';

  const isBuy =
    signal.signal === 'VERY_STRONG_BUY';

  const side = isIndex

    ? (isBuy ? 'PE' : 'CE')

    : (isBuy ? 'CE' : 'PE');

  const contracts = state.options.filter(x =>

    x.underlying_key === signal.underlyingKey &&

    x.instrument_type === side &&

    expiryOf(x.expiry) >= istDate()

  );

  if (!contracts.length) return null;

  const expiry = contracts

    .map(x => expiryOf(x.expiry))

    .sort()[0];

  const response = await api(

    `/v2/option/chain?instrument_key=${
      encodeURIComponent(signal.underlyingKey)
    }&expiry_date=${expiry}`

  );

  const rows = response.data || [];

  const choices = rows.map(row => {

    const option = side === 'CE'

      ? row.call_options

      : row.put_options;

    if (!option) return null;

    const md =
      option.market_data || {};

    const greeks =
      option.option_greeks || {};

    const contract = contracts.find(x =>

      x.instrument_key === option.instrument_key

    );

    if (!contract) return null;

    const ltp = Number(md.ltp || 0);

    const bid = Number(md.bid_price || 0);

    const ask = Number(md.ask_price || 0);

    const delta = Number(greeks.delta || 0);

    const oi = Number(md.oi || 0);

    const volume = Number(md.volume || 0);

    const strike = Number(contract.strike_price);

    const spot = Number(
      row.underlying_spot_price
    );

    if (

      ![ltp, bid, ask, delta, oi, volume, strike]
        .every(Number.isFinite) ||

      ltp <= 0 ||

      bid <= 0 ||

      ask < bid ||

      oi <= 0 ||

      volume <= 0 ||

      strike <= 0

    ) {

      return null;

    }

    // ---------- INDEX OTM ONLY ----------

    if (isIndex) {

      if (

        !Number.isFinite(spot) ||

        spot <= 0

      ) {

        return null;

      }

      const isOTM = side === 'CE'

        ? strike > spot

        : strike < spot;

      if (!isOTM) return null;

    }

    // ---------- BID ASK SPREAD ----------

    const spread =
      ((ask - bid) / bid) * 100;

    // ---------- DELTA FILTER ----------

    const minDelta = isIndex

      ? CONFIG.INDEX_MIN_DELTA

      : 0.50;

    const maxDelta = isIndex

      ? CONFIG.INDEX_MAX_DELTA

      : 0.80;

    const deltaPass = side === 'CE'

      ? delta >= minDelta &&
        delta <= maxDelta

      : delta <= -minDelta &&
        delta >= -maxDelta;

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

      return null;

    }

    return {

      symbol: contract.trading_symbol,

      instrumentKey:
        contract.instrument_key,

      strike,

      expiry,

      side,

      lotSize: contract.lot_size,

      ltp,

      bid,

      ask,

      delta,

      oi,

      volume,

      spread,

      spotPrice: Number.isFinite(spot)
        ? spot : null

    };

  }).filter(Boolean);

  // ---------- OPTION RANKING ----------

  const maxVolume = Math.max(

    ...choices.map(x => x.volume),

    1

  );

  const maxOI = Math.max(

    ...choices.map(x => x.oi),

    1

  );

  choices.sort((a, b) => {

    const score = x =>

      (x.volume / maxVolume) * 40 +

      (x.oi / maxOI) * 30 +

      (1 - Math.min(

        Math.abs(

          Math.abs(x.delta) -

          (isIndex ? 0.35 : 0.65)

        ) / (isIndex ? 0.05 : 0.15),

        1

      )) * 20 +

      (1 - Math.min(

        x.spread / 8,

        1

      )) * 10;

    return score(b) - score(a);

  });

  const selected =
    choices[0] || null;

  if (selected) {

    console.log(

      '[OPTION SELECTED]',

      JSON.stringify({

        symbol: signal.symbol,

        side: selected.side,

        strike: selected.strike,

        premium: selected.ltp,

        delta: selected.delta,

        oi: selected.oi,

        volume: selected.volume,

        spread: selected.spread

      })

    );

  }

  return selected;
}

// ---------- OPTION ENTRY / SL / TARGET ----------

function calculateOptionRisk(option, marketType) {

  if (

    !option ||

    !Number.isFinite(option.ltp) ||

    option.ltp <= 0 ||

    !['INDEX', 'STOCK'].includes(marketType)

  ) {

    return null;

  }

  const isSell =
    marketType === 'INDEX';

  const entry = option.ltp;

  const risk = entry * 0.20;

  const sl = isSell

    ? entry + risk

    : entry - risk;

  const round2 = value =>
    Math.round((value + 1e-9) * 100) / 100;

  return {

    optionEntry: round2(entry),

    optionSL: round2(sl),

    optionTarget1: round2(

      isSell

        ? entry - risk * CONFIG.TARGET1_RR

        : entry + risk * CONFIG.TARGET1_RR

    ),

    optionTarget2: round2(

      isSell

        ? entry - risk * CONFIG.TARGET2_RR

        : entry + risk * CONFIG.TARGET2_RR

    ),

    riskPerUnit: risk,

    riskPerLot:
      risk * Number(option.lotSize || 0)

  };
}

// ---------- DUPLICATE SIGNAL PROTECTION ----------

function getSignalTime(signal) {

  return signal.marketType === 'STOCK'

    ? istDate(new Date(signal.candleTime))

    : new Date(signal.candleTime).toISOString();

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

    console.log('[DUPLICATE SIGNAL BLOCKED]', {

      symbol: signal.symbol,

      signal: signal.signal,

      candleTime: signal.candleTime

    });

    return false;

  }

  state.lastAlerts.set(key, Date.now());

  return true;
}

// ---------- LIVE ALERT ----------

function createLiveAlert(result) {

  const option = result.option;

  const risk = result.optionRisk;

  return {

    title:
      'SMART TRADE INDIA LIVE ALERT',

    symbol: result.symbol,

    marketType: result.marketType,

    signal: result.signal,

    action: result.marketType === 'INDEX'

      ? (option.side === 'CE'
          ? 'SELL CE'
          : 'SELL PE')

      : (option.side === 'CE'
          ? 'BUY CE'
          : 'BUY PE'),

    confirmation: result.confirmation,

    ema9: result.ema9,

    ema15: result.ema15,

    cross: result.cross,

    priceChange: result.priceChange,

    priceChangePct: result.priceChangePct,

    volume: result.volume,

    previousVolume:
      result.previousVolume,

    volumeRatio: result.volumeRatio,

    volumeChange: result.volumeChange,

    volumeChangePct:
      result.volumeChangePct,

    oi: result.oi,

    previousOI: result.previousOI,

    oiChange: result.oiChange,

    oiChangeValue: result.oiChangeValue,

    strike: option.strike,

    optionSymbol: option.symbol,

    optionInstrumentKey:
      option.instrumentKey,

    expiry: option.expiry,

    lotSize: option.lotSize,

    optionSide: option.side,

    optionPremium: option.ltp,

    optionOI: option.oi,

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

    timeframe: result.timeframe,

    confirmationTimeframe: '5min',

    candleTime: result.candleTime,

    alertTime: new Date().toISOString(),

    dataSource: 'UPSTOX'

  };
    }
    
// ---------- MAIN LIVE SCANNER ----------

 async function scanAll(mode = 'INDEX') {
  if (mode === 'ALL') {
    const index = await runScanner('INDEX');
    const stock = await runScanner('STOCK');

    return {
      status: 'ALL_SCAN_FINISHED',
      index,
      stock
    };
  }

  state.scanLocks ??= {
    INDEX: false,
    STOCK: false,
    ALL: false
  };

  const locks = state.scanLocks;

  if (

    locks.ALL ||

    locks[mode] ||

    (mode === 'ALL' &&
      (locks.INDEX || locks.STOCK))

  ) {

    return {
      status: 'SCAN_ALREADY_RUNNING'
    };

  }

  locks[mode] = true;

  state.running = true;

  const scanErrors = [];

  try {

    if (

      !state.stocks.length ||

      !state.indexes.length

    ) {

      await loadInstruments();

    }

    // ---------- INDEX + NSE F&O ----------

    const universe = [

      ...state.indexes.map(x => ({

        symbol: x.trading_symbol,

        marketType: 'INDEX',

        instrumentKey: x.instrument_key,

        underlyingKey: x.instrument_key,

        source: x

      })),

      ...state.stocks.map(x => ({

        symbol: x.underlying_symbol,

        marketType: 'STOCK',

        instrumentKey: x.instrument_key,

        underlyingKey: x.underlying_key,

        source: x

      }))

    ].filter(item =>

      mode === 'ALL' ||

      item.marketType === mode

    );

    const output = [];

    let cursor = 0;

    async function worker() {

      while (cursor < universe.length) {

        const item = universe[cursor++];

        console.log(

          '[SCAN PROGRESS]',

          cursor + '/' + universe.length,

          item.symbol

        );

        try {

          // ---------- LIVE CANDLES ----------

          const candles =

            item.marketType === 'INDEX'

              ? await getIndexCandles(item)

              : await getCandles(
                  item.instrumentKey
                );

          const spotCandles =

            item.marketType === 'STOCK'

              ? await getCandles(
                  item.underlyingKey
                )

              : [];

          // ---------- STOCK DAILY EMA ----------

          const dailyCandles =

            item.marketType === 'STOCK'

              ? await getDailyCandles(
                  item.underlyingKey
                )

              : [];

          // ---------- SIGNAL ANALYSIS ----------

          const result = analyseInstrument(

            item,

            candles,

            dailyCandles,

            spotCandles

          );

          if (!result) {

            if (item.marketType === 'INDEX') {

              const last = candles.at(-1);

              const prev = candles.at(-2);

              console.log(

                '[INDEX DEBUG]',

                JSON.stringify({

                  symbol: item.symbol,

                  futureKey:
                    getIndexFutureKey(item),

                  candleCount: candles.length,

                  emaCross: detectEMACross(
                    candles.map(c => c.close)
                  ),

                  price: last?.close,

                  previousPrice: prev?.close,

                  volume: last?.volume,

                  previousVolume: prev?.volume,

                  oi: last?.oi,

                  previousOI: prev?.oi,

                  candleTime: last?.time

                })

              );

            }

            continue;

          }

          // ---------- DUPLICATE CHECK ----------

          const alertKey = getSignalKey(result);

          if (state.lastAlerts.has(alertKey)) {

            console.log(

              '[DUPLICATE SIGNAL BLOCKED]',

              result.symbol,

              result.signal

            );

            continue;

          }

          // ---------- AUTOMATIC STRIKE ----------

          const option =
            await selectStrike(result);

          if (!option) {

            scanErrors.push({

              symbol: item.symbol,

              message:
                'No liquid option contract found'

            });

            console.log(

              '[OPTION WAIT]',

              item.symbol,

              'NO VALID OPTION'

            );

            continue;

          }

          result.option = option;

          // ---------- ENTRY SL TARGET ----------

          result.optionRisk =
            calculateOptionRisk(

              option,

              result.marketType

            );

          if (!result.optionRisk) {

            continue;

          }

          // ---------- RISK FILTER DISABLED ----------

          // No capital-based signal rejection.
          // Entry, SL, targets and riskPerLot retained.

          console.log(

            '[RISK FILTER DISABLED]',

            JSON.stringify({

              symbol: item.symbol,

              riskPerLot:
                result.optionRisk.riskPerLot,

              riskFilterEnabled: false

            })

          );

          // ---------- SIGNAL FRESHNESS ----------

          const candleEnd =

            new Date(result.candleTime).getTime()

            + 300000;

          const age = Date.now() - candleEnd;

          if (

            !Number.isFinite(age) ||

            age < 0 ||

            age >= 300000

          ) {

            console.log('[SIGNAL EXPIRED]', {

              symbol: result.symbol,

              candleTime: result.candleTime,

              ageSeconds: Math.round(age / 1000),

              reason: 'STALE CANDLE OR API DELAY'

            });

            continue;

          }

          console.log('[SIGNAL FRESHNESS OK]', {

            symbol: result.symbol,

            ageSeconds: Math.round(age / 1000)

          });

          // ---------- LIVE SIGNAL ----------

          if (isNewSignal(result)) {

            result.alert =
              createLiveAlert(result);

            output.push(result);

            console.log(

              '[LIVE SIGNAL]',

              JSON.stringify(result.alert)

            );

          }

        } catch (error) {

          scanErrors.push({

            symbol: item.symbol,

            message: error.message

          });

          console.error(

            '[SCAN ERROR]',

            item.symbol,

            error.message

          );

        }

      }

    }

    // ---------- PARALLEL SCANNER ----------

    await Promise.all(

      Array.from(

        { length: CONFIG.CONCURRENCY },

        () => worker()

      )

    );

    // ---------- SIGNAL HISTORY ----------

    state.signals = [

      ...output,

      ...state.signals

    ].slice(0, 500);

    state.lastScan =
      new Date().toISOString();

    const buy = output.filter(x =>

      x.signal === 'VERY_STRONG_BUY'

    );

    const sell = output.filter(x =>

      x.signal === 'VERY_STRONG_SELL'

    );

    console.log(

      '[SCAN COMPLETE]',

      'Scanned:', universe.length,

      'BUY:', buy.length,

      'SELL:', sell.length,

      'Errors:', scanErrors.length

    );

    return {

      status: 'SUCCESS',

      version: CONFIG.VERSION,

      scanned: universe.length,

      buy,

      sell,

      alerts: output.map(x => x.alert),

      errors: scanErrors.slice(0, 30),

      lastScan: state.lastScan

    };

  } finally {

    state.errors = [

      ...scanErrors,

      ...state.errors

    ].slice(0, 100);

    locks[mode] = false;

    state.running =

      locks.INDEX ||

      locks.STOCK ||

      locks.ALL;

  }

                           }
            
// ---------- MARKET TIME IST ----------

function getMarketTime() {

  const parts = new Intl.DateTimeFormat('en-GB', {

    timeZone: 'Asia/Kolkata',

    weekday: 'short',

    hour: '2-digit',

    minute: '2-digit',

    second: '2-digit',

    hourCycle: 'h23'

  }).formatToParts(new Date());

  const values = Object.fromEntries(

    parts.map(p => [p.type, p.value])

  );

  return {

    day: values.weekday,

    hour: Number(values.hour),

    minute: Number(values.minute),

    second: Number(values.second)

  };
}

function isMarketOpen() {

  const t = getMarketTime();

  if (['Sat', 'Sun'].includes(t.day)) {

    return false;

  }

  const minutes =
    t.hour * 60 + t.minute;

  return minutes >= 555 &&
         minutes < 930;
}

// ---------- LIVE INDEX SPOT PRICE ----------

async function getLiveIndexPrices() {

  if (!state.indexes.length) return [];

  const keys = state.indexes

    .map(x => x.instrument_key)

    .join(',');

  const response = await api(

    `/v3/market-quote/ltp?instrument_key=${
      encodeURIComponent(keys)
    }`

  );

  return Object.entries(response.data || {})

    .map(([symbol, quote]) => ({

      symbol,

      instrumentKey: quote.instrument_token,

      price: Number(quote.last_price),

      updatedAt: new Date().toISOString()

    }))

    .filter(x => Number.isFinite(x.price));

}

// ---------- SCANNER PRIORITY ----------

function runScanner(mode) {

  return scanContext.run(

    mode === 'INDEX' ? 'INDEX' : 'STOCK',

    () => scanAll(mode)

  );
}

// ---------- AUTO 5 MINUTE SCANNER ----------

let lastAutoSlot = '';

let autoScannerTimer = null;

function startAutoScanner() {

  if (autoScannerTimer) return;

  console.log('[AUTO 5-MIN SCANNER STARTED]');

  autoScannerTimer = setInterval(async () => {

    const t = getMarketTime();

    if (!isMarketOpen()) return;

    const minutes =
      t.hour * 60 + t.minute;

    if (minutes < 560) return;

    if (t.minute % 5 !== 0) return;

    if (t.second < 15) return;

    const slot = [

      istDate(),

      t.hour,

      t.minute

    ].join('_');

    if (lastAutoSlot === slot) return;

    lastAutoSlot = slot;

    console.log('[AUTO SCAN START]', slot);

    // Index scanner gets first priority.

    try {

      const result = await runScanner('INDEX');

      console.log(

        '[INDEX AUTO SCAN RESULT]',

        result.status

      );

    } catch (error) {

      console.error(

        '[INDEX AUTO SCAN ERROR]',

        error.message

      );

    }

    // Stock scan runs independently.

    runScanner('STOCK')

      .then(result => {

        console.log(

          '[STOCK AUTO SCAN RESULT]',

          result.status

        );

      })

      .catch(error => {

        console.error(

          '[STOCK AUTO SCAN ERROR]',

          error.message

        );

      });

  }, 5000);

}

// ---------- API KEY SECURITY ----------

const SERVER_API_KEY =
  process.env.SCANNER_API_KEY || '';

const crypto = require('crypto');

function authorized(req) {

  if (!SERVER_API_KEY) return false;

  const supplied = Buffer.from(

    String(req.headers['x-api-key'] || '')

  );

  const expected = Buffer.from(SERVER_API_KEY);

  return supplied.length === expected.length &&

    crypto.timingSafeEqual(supplied, expected);

}

// ---------- DASHBOARD API ----------

const server = http.createServer(async (req, res) => {

  res.setHeader(

    'Access-Control-Allow-Origin',

    process.env.DASHBOARD_ORIGIN || '*'

  );

  res.setHeader(

    'Access-Control-Allow-Methods',

    'GET, POST, OPTIONS'

  );

  res.setHeader(

    'Access-Control-Allow-Headers',

    'Content-Type, X-API-Key'

  );

  res.setHeader(

    'Cache-Control',

    'no-store'

  );

  if (req.method === 'OPTIONS') {

    res.writeHead(204);

    return res.end();

  }

  function send(status, data) {

    res.writeHead(status, {

      'Content-Type':

        'application/json; charset=utf-8'

    });

    res.end(JSON.stringify(data));

  }

  try {

    const url = new URL(

      req.url,

      'http://localhost'

    );

    const path = url.pathname;

    // ---------- SERVER HEALTH ----------

    if (path === '/' || path === '/health') {

      return send(200, {

        status: 'OK',

        version: CONFIG.VERSION,

        tokenConfigured: Boolean(TOKEN),

        running: state.running,

        marketOpen: isMarketOpen(),

        uptime: Math.floor(process.uptime()),

        time: new Date().toISOString()

      });

    }

    // ---------- SCANNER STATUS ----------

    if (path === '/api/status') {

      return send(200, {

        status: 'OK',

        version: CONFIG.VERSION,

        stocks: state.stocks.length,

        indexes: state.indexes.length,

        options: state.options.length,

        totalSignals: state.signals.length,

        running: state.running,

        lastScan: state.lastScan,

        marketOpen: isMarketOpen(),

        riskFilterEnabled: false,

        rsiEnabled: false,

        vwapEnabled: false,

        autoScanner: Boolean(autoScannerTimer)

      });

    }


    // ---------- LIVE INDEX PRICES ----------

    if (path === '/api/index-prices') {

      const prices = await scanContext.run(

        'INDEX',

        () => getLiveIndexPrices()

      );

      return send(200, {

        status: 'OK',

        indexes: prices

      });

    }

    // ---------- INSTRUMENTS ----------

    if (path === '/api/market/instruments') {

      return send(200, {

        stocks: state.stocks.length,

        indexes: state.indexes,

        options: state.options.length

      });

    }

    // ---------- F&O STOCK LIST ----------

    if (path === '/api/fno-stocks') {

      return send(200, {

        count: state.stocks.length,

        stocks: state.stocks.map(x => ({

          symbol: x.underlying_symbol,

          instrumentKey: x.instrument_key

        }))

      });

    }

    // ---------- LIVE SIGNALS ----------

    if (

      path === '/api/signals' ||

      path === '/api/market/signals'

    ) {

      return send(200, {

        status: 'OK',

        count: state.signals.length,

        signals: state.signals

      });

    }

    // ---------- LIVE ALERTS ----------

    if (path === '/api/alerts') {

      return send(200, {

        count: state.signals.length,

        alerts: state.signals

          .map(x => x.alert)

          .filter(Boolean)

      });

    }

    // ---------- BULLISH SIGNALS ----------

    if (path === '/api/bullish') {

      const signals = state.signals.filter(x =>

        x.signal === 'VERY_STRONG_BUY'

      );

      return send(200, {

        count: signals.length,

        signals

      });

    }

    // ---------- BEARISH SIGNALS ----------

    if (path === '/api/bearish') {

      const signals = state.signals.filter(x =>

        x.signal === 'VERY_STRONG_SELL'

      );

      return send(200, {

        count: signals.length,

        signals

      });

    }

    // ---------- MANUAL SCAN ----------

    if (

      path === '/api/scan' ||

      path === '/api/index-sell-scan' ||

      path === '/api/market/scan'

    ) {

      if (!isMarketOpen()) {

        return send(200, {

          status: 'MARKET_CLOSED',

          signals: state.signals

        });

      }

      const mode =

        path === '/api/index-sell-scan'

          ? 'INDEX'

          : String(

              url.searchParams.get('mode') ||

              'INDEX'

            ).toUpperCase();

      if (!['ALL', 'INDEX', 'STOCK'].includes(mode)) {

        return send(400, {

          status: 'INVALID_SCAN_MODE'

        });

      }

      const result = await runScanner(mode);

      return send(200, result);

    }

    // ---------- ERROR LOG ----------

    if (path === '/api/errors') {

      return send(200, {

        errors: state.errors

      });

    }

    return send(404, {

      status: 'NOT_FOUND'

    });

  } catch (error) {

    console.error(

      '[SERVER ERROR]',

      error.message

    );

    return send(500, {

      status: 'ERROR',

      message: 'SERVER REQUEST FAILED'

    });

  }

});

// ---------- SERVER START ----------

server.listen(CONFIG.PORT, '0.0.0.0', async () => {

  console.log('================================');

  console.log(CONFIG.VERSION + ' STARTED');

  console.log('[PORT]', CONFIG.PORT);

  console.log('[EMA 9/15 EXACT CROSS ONLY]');

  console.log('[INDEX 5-MIN EMA]');

  console.log('[STOCK DAILY EMA]');

  console.log('[OI INCREASE REQUIRED]');

  console.log('[POSITIVE CHANGE IN OI REQUIRED]');

  console.log('[VOLUME INCREASE 1.5X]');

  console.log('[ALL 5 CONDITIONS REQUIRED]');

  console.log('[MARKET UP = PE SELL]');

  console.log('[MARKET DOWN = CE SELL]');

  console.log('[INDEX OTM STRIKE ONLY]');

  console.log('[INDEX DELTA 0.30 - 0.40]');

  console.log('[RSI DISABLED]');

  console.log('[VWAP DISABLED]');

  console.log('[1200 RISK FILTER DISABLED]');

  console.log('[RISK PER LOT DISPLAY ENABLED]');

  console.log('[LIVE UPSTOX DATA ONLY]');

  console.log('[NO AUTO ORDER]');

  console.log('================================');

  try {

    const instruments = await loadInstruments();

    console.log('[INSTRUMENTS]', instruments);

    startAutoScanner();

    console.log('[SCANNER READY]');

  } catch (error) {

    console.error(

      '[STARTUP ERROR]',

      error.message

    );

  }

});
    
