
'use strict';

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 1A - MASTER CONFIGURATION
// ==========================================

const http = require('http');
const crypto = require('crypto');
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

const { Readable } = require('stream');
const { StringDecoder } = require('string_decoder');
const { AsyncLocalStorage } = require('async_hooks');

const CONFIG = Object.freeze({

  VERSION: 'SMART_TRADE_INDIA_V17_PRO',

  PORT: Number(process.env.PORT || 10000),

  TIMEZONE: 'Asia/Kolkata',

  DATA_SOURCE: 'UPSTOX',

  // ========================================
  // SCANNER UNIVERSE
  // ========================================

  NIFTY_ENABLED: true,
  BANKNIFTY_ENABLED: true,
  SENSEX_ENABLED: true,
  FINNIFTY_ENABLED: true,

  ALL_NSE_FNO_STOCKS: true,

  NSE_CASH_SCANNER: false,
  BSE_CASH_SCANNER: false,
  MIDCPNIFTY_ENABLED: false,

  DAILY_INSTRUMENT_REFRESH: true,
  AUTO_ADD_NEW_FNO: true,
  AUTO_REMOVE_OLD_FNO: true,
  NEAREST_EXPIRY_ONLY: true,

  // ========================================
  // PRE-MARKET INTELLIGENCE
  // ========================================

  GLOBAL_SCAN_TIME: '08:30',
  NEWS_SCAN_TIME: '08:45',
  PREMARKET_SCAN_TIME: '09:00',
  PREMARKET_WATCH_TIME: '09:10',

  GIFT_NIFTY_ENABLED: true,
  GLOBAL_MARKET_ENABLED: true,
  CRUDE_OIL_ENABLED: true,
  USD_INR_ENABLED: true,
  INDIA_VIX_ENABLED: true,
  FII_DII_ENABLED: true,

  PREMARKET_VOLUME_ENABLED: true,
  PREMARKET_DEMAND_SUPPLY: true,
  PREMARKET_GAP_ENABLED: true,

  // ========================================
  // NEWS AND FUNDAMENTALS
  // ========================================

  CORPORATE_NEWS_ENABLED: true,
  RBI_NEWS_ENABLED: true,
  GOVERNMENT_NEWS_ENABLED: true,
  GLOBAL_NEWS_ENABLED: true,

  FUNDAMENTAL_ANALYSIS: true,
  OFFICIAL_NEWS_ONLY: true,

  NEWS_FRESHNESS_MINUTES: 1440,
  DUPLICATE_NEWS_PROTECTION: true,
  PRICED_IN_NEWS_PROTECTION: true,
  SERIOUS_BAD_NEWS_BLOCK: true,

  INDEX_CONSTITUENT_ANALYSIS: true,
  SECTOR_STRENGTH_ENABLED: true,

  // ========================================
  // TECHNICAL ENGINE
  // ========================================

  INDEX_TIMEFRAME: 5,
  STOCK_TIMEFRAME: 5,

  EMA_FAST: 9,
  EMA_SLOW: 15,

  STOCK_DAILY_TREND: true,

  EMA_CROSS_ENABLED: true,
  EMA_CONTINUATION_ENABLED: true,
  EMA_SLOPE_ENABLED: true,

  MIN_EMA_GAP_PERCENT: 0.02,

  VWAP_ENABLED: true,
  VWAP_RETEST_ENABLED: true,

  RSI_ENABLED: true,
  RSI_PERIOD: 14,
  RSI_BULLISH_MIN: 55,
  RSI_BEARISH_MAX: 45,

  ADX_ENABLED: true,
  ADX_PERIOD: 14,
  MIN_ADX: 20,

  ATR_PERIOD: 14,

  VOLUME_PERIOD: 20,
  VOLUME_MULTIPLIER: 1.5,

  TIME_MATCHED_VOLUME: true,

  MIN_CANDLE_BODY_PERCENT: 50,

  SUPPORT_RESISTANCE_LOOKBACK: 20,

  MOMENTUM_CANDLES: 3,

  FAKE_BREAKOUT_PROTECTION: true,
  ONE_CANDLE_SPIKE_PROTECTION: true,
  CONSOLIDATION_PROTECTION: true,
  OVEREXTENSION_PROTECTION: true,

  INDEPENDENT_STOCK_MOMENTUM: true,

  // ========================================
  // GAP AND REVERSAL ENGINE
  // ========================================

  GAP_ENGINE_ENABLED: true,

  GAP_UP_CONTINUATION: true,
  GAP_UP_REVERSAL: true,
  GAP_DOWN_CONTINUATION: true,
  GAP_DOWN_REVERSAL: true,

  FLAT_OPENING_DETECTION: true,

  OPENING_RANGE_MINUTES: 10,

  GAP_EXHAUSTION_PROTECTION: true,

  // ========================================
  // FUTURES OI ENGINE
  // ========================================

  FUTURES_OI_REQUIRED: true,

  OI_INCREASE_REQUIRED: false,
  POSITIVE_OI_CHANGE_REQUIRED: false,

  LONG_BUILDUP_ENABLED: true,
  SHORT_BUILDUP_ENABLED: true,
  LONG_UNWINDING_ENABLED: true,
  SHORT_COVERING_ENABLED: true,

  MIN_OI_CHANGE_PERCENT: 0.20,

  FUTURES_ROLLOVER_PROTECTION: true,

  // ========================================
  // 100 POINT SIGNAL ENGINE
  // ========================================

  MAX_STRENGTH_SCORE: 100,
  MIN_CANDIDATE_SCORE: 95,

  SEPARATE_BULLISH_SCORE: true,
  SEPARATE_BEARISH_SCORE: true,

  CONFLICTING_DIRECTION_BLOCK: true,
  MISSING_CRITICAL_DATA_BLOCK: true,

  COMPLETED_CANDLE_ONLY: true,
  CANDLE_FRESHNESS_PROTECTION: true,
  OLD_CANDLE_REJECTION: true,
  CANDLE_GAP_PROTECTION: true,

  CANDLE_RETRY_COUNT: 2,
  CANDLE_RETRY_DELAY_MS: 2000,

  SIGNAL_EXPIRY_MS: 300000,
  DUPLICATE_SIGNAL_PROTECTION: true,

  SEPARATE_DIRECTION_ENTRY_ALERTS: true,

  BACKTEST_ENABLED: true,

  // Live activation blocked until validation.
  SHADOW_MODE: true,
  LIVE_ENTRY_ENABLED: false,

  // ========================================
  // SCANNER SCHEDULER
  // ========================================

  FIRST_SCAN_TIME: '09:20',
  CONTINUATION_SCAN_TIME: '09:25',

  INDEX_SCAN_INTERVAL_MS: 300000,
  STOCK_SCAN_INTERVAL_MS: 300000,

  INDEX_PRIORITY: true,

  SCAN_LIMIT: Infinity,
  CONCURRENCY: 2,

  MARKET_OPEN: '09:15',
  MARKET_CLOSE: '15:30',

  MARKET_HOLIDAY_PROTECTION: true,
  MARKET_CLOSED_PROTECTION: true,

  // ========================================
  // OPTION SELECTION
  // ========================================

  AUTO_STRIKE_SELECTION: true,

  INDEX_BULLISH_ACTION: 'PE SELL',
  INDEX_BEARISH_ACTION: 'CE SELL',

  STOCK_BULLISH_ACTION: 'CE BUY',
  STOCK_BEARISH_ACTION: 'PE BUY',

  INDEX_OTM_ONLY: true,

  INDEX_MIN_DELTA: 0.30,
  INDEX_MAX_DELTA: 0.40,

  STOCK_MIN_DELTA: 0.50,
  STOCK_MAX_DELTA: 0.80,

  MAX_SPREAD_PERCENT: 2,

  MIN_OPTION_PREMIUM: 5,
  MAX_OPTION_PREMIUM: 1000,

  OPTION_OI_REQUIRED: true,
  OPTION_VOLUME_REQUIRED: true,

  AUTO_LOT_SIZE: true,

  // ========================================
  // RISK MANAGEMENT
  // ========================================

  CAPITAL: 120000,

  MAX_TRADE_RISK: 1200,
  MAX_DAILY_LOSS: 2400,

  STOP_LOSS_PERCENT: 20,

  TARGET1_PERCENT: 30,
  TARGET2_PERCENT: 50,

  RISK_PER_LOT_DISPLAY: true,

  MANUAL_HEDGE_CALCULATION: true,
  NAKED_SELL_BLOCK: true,

  AUTO_HEDGE_SELECTION: false,
  AUTO_MARGIN_VERIFICATION: false,

  EXPIRY_MARGIN_WARNING: true,
  HEDGE_FIRST_REQUIRED: true,
  CLOSE_SELL_LEG_FIRST: true,

  AUTO_ORDER: false,
  MANUAL_TRADE_ONLY: true,

  // ========================================
  // LIVE MONITORING
  // ========================================

  LIVE_INDEX_TRACKING: true,
  LIVE_OPTION_TRACKING: true,
  LIVE_PNL_ENABLED: true,

  STOP_LOSS_MONITOR: true,
  TARGET_MONITOR: true,

  EMA_REVERSAL_WARNING: true,
  VWAP_REVERSAL_WARNING: true,
  OI_REVERSAL_WARNING: true,
  MOMENTUM_WEAKNESS_WARNING: true,

  EARLY_EXIT_WARNING_LOCK: true,
  DUPLICATE_EXIT_PROTECTION: true,

  QUOTE_MAX_AGE_MS: 10000,
  REST_QUOTE_BACKUP: true,

  PERSISTENT_HISTORY: true,

  PERFORMANCE_WINDOWS: [
    5, 10, 15, 30, 60
  ],

  // ========================================
  // LOW RAM PROTECTION
  // ========================================

  LOW_RAM_MODE: true,

  RAM_TARGET_MB: 250,
  RAM_WARNING_MB: 300,
  RAM_CRITICAL_MB: 420,
  RAM_LIMIT_MB: 512,

  MAX_CANDLES: 250,
  MAX_HISTORY_CACHE: 240,
  MAX_DAILY_CACHE: 250,

  MAX_SIGNALS: 200,
  MAX_ERRORS: 100,
  MAX_NEWS_CACHE: 300,

  CACHE_CLEANUP_MS: 30000,

  // ========================================
  // API AND WEBSOCKET
  // ========================================

  API_TIMEOUT_MS: 20000,
  API_MAX_RETRIES: 3,
  API_REQUEST_INTERVAL_MS: 250,

  RETRY_429: true,
  RETRY_TIMEOUT: true,
  RETRY_FETCH_FAILED: true,

  WS_RECONNECT: true,
  WS_RECONNECT_MS: 5000,
  WS_HEARTBEAT_MS: 30000,

  DUPLICATE_WS_PROTECTION: true,
  TOKEN_ERROR_PROTECTION: true,
  DUPLICATE_SCAN_PROTECTION: true,

  // ========================================
  // DASHBOARD AND SECURITY
  // ========================================

  LIVE_REFRESH_MS: 1000,

  API_KEY_SECURITY: true,
  CORS_PROTECTION: true,

  OLD_DASHBOARD_COMPATIBILITY: true,

  SAFE_SHUTDOWN: true,
  CRASH_LOGGING: true

});

// ==========================================
// END OF PART 1A
// ==========================================
  
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 1B - SERVER STATE AND SECURITY
// ==========================================

const TOKEN = process.env.UPSTOX_ACCESS_TOKEN;

const SERVER_API_KEY =
  process.env.SCANNER_API_KEY || '';

const BASE = 'https://api.upstox.com';

const MASTER_URL =
  'https://assets.upstox.com/market-quote/instruments/exchange/complete.json.gz';

const ALLOWED_ORIGINS = new Set(
  (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map(x => x.trim())
    .filter(Boolean)
);

const INDEX_NAMES = Object.freeze([
  'NIFTY',
  'BANKNIFTY',
  'SENSEX',
  'FINNIFTY'
]);

const INDEX_KEYS = new Map([
  ['NSE_INDEX|Nifty 50', 'NIFTY'],
  ['NSE_INDEX|Nifty Bank', 'BANKNIFTY'],
  ['BSE_INDEX|SENSEX', 'SENSEX'],
  ['NSE_INDEX|Nifty Fin Service', 'FINNIFTY']
]);

// ==========================================
// CENTRAL SERVER STATE
// ==========================================

const state = {

  version: CONFIG.VERSION,

  ready: false,
  running: false,
  shuttingDown: false,

  instruments: [],
  stocks: [],
  indexes: [],
  options: [],

  signals: [],
  errors: [],

  livePrices: new Map(),
  optionPrices: new Map(),

  historicalCache: new Map(),
  dailyCache: new Map(),

  newsCache: new Map(),
  fundamentalCache: new Map(),

  indexConfirmation: new Map(),
  stockConfirmation: new Map(),

  bullishScores: new Map(),
  bearishScores: new Map(),

  gapPatterns: new Map(),
  oiPatterns: new Map(),
  momentumStatus: new Map(),

  lastAlerts: new Map(),

  globalMarket: {
    status: 'WAIT',
    updatedAt: null,
    data: {}
  },

  preMarket: {
    status: 'WAIT',
    updatedAt: null,
    candidates: []
  },

  news: {
    status: 'WAIT',
    updatedAt: null,
    items: []
  },

  activeTrades: new Map(),
  closedTrades: [],

  dailyPnL: {
    date: null,
    realized: 0,
    unrealized: 0,
    total: 0,
    lossLimitReached: false
  },

  scanLocks: {
    INDEX: false,
    STOCK: false,
    PREMARKET: false,
    NEWS: false,
    ALL: false
  },

  scanProgress: {
    indexCompleted: 0,
    stockCompleted: 0,
    stockTotal: 0
  },

  validation: {
    shadowMode: true,
    liveApproved: false,
    backtestPassed: false,
    liveDataVerified: false
  },

  websocket: {
    connected: false,
    connecting: false,
    lastMessage: null,
    reconnectCount: 0
  },

  ramMB: 0,
  lastScan: null,
  startedAt: Date.now()

};

// ==========================================
// ASYNC CONTEXT
// ==========================================

const scanContext = new AsyncLocalStorage();

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

// ==========================================
// SAFE NUMBER VALIDATION
// ==========================================

function safeNumber(value) {

  if (
    value === null ||
    value === undefined ||
    typeof value === 'boolean' ||
    (
      typeof value === 'string' &&
      value.trim() === ''
    )
  ) return null;

  if (
    typeof value !== 'number' &&
    typeof value !== 'string'
  ) return null;

  const n = Number(value);

  return Number.isFinite(n) ? n : null;

}

// ==========================================
// SAFE PERCENTAGE CALCULATION
// ==========================================

function percentChange(current, previous) {

  const a = safeNumber(current);
  const b = safeNumber(previous);

  if (a === null || b === null || b === 0) {

    return null;

  }

  return ((a - b) / b) * 100;

}

// ==========================================
// SECURE API KEY COMPARISON
// ==========================================

function secureCompare(a, b) {

  if (!a || !b) return false;

  const first = crypto
    .createHash('sha256')
    .update(String(a))
    .digest();

  const second = crypto
    .createHash('sha256')
    .update(String(b))
    .digest();

  return crypto.timingSafeEqual(first, second);

}

// ==========================================
// SAFE ERROR LOGGER
// ==========================================

function logError(engine, error) {

  let message = String(
    error?.message || error || 'UNKNOWN ERROR'
  );

  for (const secret of [TOKEN, SERVER_API_KEY]) {

    if (secret) {

      message = message
        .split(secret)
        .join('[REDACTED]');

    }

  }

  const item = {

    engine,
    message: message.slice(0, 500),
    time: new Date().toISOString()

  };

  state.errors.unshift(item);

  state.errors.length = Math.min(
    state.errors.length,
    CONFIG.MAX_ERRORS
  );

  console.error(
    '[V17 ERROR]',
    JSON.stringify(item)
  );

}

// ==========================================
// ENVIRONMENT VALIDATION
// ==========================================

function validateEnvironment() {

  if (!TOKEN) {

    throw new Error(
      'UPSTOX_ACCESS_TOKEN MISSING'
    );

  }

  if (SERVER_API_KEY.length < 16) {

    throw new Error(
      'SCANNER_API_KEY MUST BE AT LEAST 16 CHARACTERS'
    );

  }

  if (
    !Number.isInteger(CONFIG.PORT) ||
    CONFIG.PORT < 1 ||
    CONFIG.PORT > 65535
  ) {

    throw new Error('INVALID PORT');

  }

  if (
    CONFIG.AUTO_ORDER ||
    CONFIG.AUTO_HEDGE_SELECTION ||
    CONFIG.AUTO_MARGIN_VERIFICATION
  ) {

    throw new Error(
      'UNAUTHORIZED AUTOMATION CONFIGURATION'
    );

  }

  if (
    !CONFIG.MANUAL_TRADE_ONLY ||
    !CONFIG.NAKED_SELL_BLOCK
  ) {

    throw new Error(
      'MANDATORY RISK PROTECTION MISSING'
    );

  }

  return true;

}

// ==========================================
// END OF PART 1B
// ==========================================
  
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 2A - ADVANCED UPSTOX API ENGINE
// ==========================================

const API_ENGINE = {

  running: false,

  activeRequests: 0,

  maxConcurrent: 2,

  nextRequestAt: 0,

  blockedUntil: 0,

  authFailed: false,

  indexQueue: [],

  stockQueue: [],

  backgroundQueue: [],

  pending: new Map(),

  maxQueueSize: 500,

  stats: {

    total: 0,
    success: 0,
    failed: 0,
    retries: 0,
    rateLimited: 0,
    timeouts: 0,
    authErrors: 0,
    deduplicated: 0

  }

};

// ==========================================
// API PRIORITY DETECTION
// ==========================================

function getApiPriority() {

  const context = scanContext.getStore();

  if (context === 'INDEX') return 'INDEX';

  if (context === 'STOCK') return 'STOCK';

  return 'BACKGROUND';

}

// ==========================================
// API QUEUE SIZE
// ==========================================

function apiQueueSize() {

  return (

    API_ENGINE.indexQueue.length +

    API_ENGINE.stockQueue.length +

    API_ENGINE.backgroundQueue.length

  );

}

// ==========================================
// API QUEUE SELECTION
// ==========================================

function getPriorityQueue(priority) {

  if (priority === 'INDEX') {

    return API_ENGINE.indexQueue;

  }

  if (priority === 'STOCK') {

    return API_ENGINE.stockQueue;

  }

  return API_ENGINE.backgroundQueue;

}

// ==========================================
// NEXT PRIORITY REQUEST
// ==========================================

function getNextApiJob() {

  return (

    API_ENGINE.indexQueue.shift() ||

    API_ENGINE.stockQueue.shift() ||

    API_ENGINE.backgroundQueue.shift()

  );

}

// ==========================================
// API QUEUE PROCESSOR
// ==========================================

async function processApiQueue() {

  if (API_ENGINE.running) return;

  API_ENGINE.running = true;

  try {

    while (

      apiQueueSize() > 0 &&

      !state.shuttingDown

    ) {

      if (API_ENGINE.authFailed) {

        rejectPendingApiJobs(
          'UPSTOX AUTHENTICATION FAILED'
        );

        break;

      }

      if (

        API_ENGINE.activeRequests >=

        API_ENGINE.maxConcurrent

      ) {

        break;

      }

      const waitUntil = Math.max(

        API_ENGINE.nextRequestAt,

        API_ENGINE.blockedUntil

      );

      const delay = waitUntil - Date.now();

      if (delay > 0) {

        await sleep(Math.min(delay, 1000));

        continue;

      }

      const job = getNextApiJob();

      if (!job) break;

      API_ENGINE.activeRequests++;

      API_ENGINE.nextRequestAt =

        Date.now() +

        CONFIG.API_REQUEST_INTERVAL_MS;

      Promise.resolve()

        .then(job.execute)

        .then(job.resolve, job.reject)

        .finally(() => {

          API_ENGINE.activeRequests--;

          processApiQueue().catch(error => {

            logError('API_QUEUE', error);

          });

        });

    }

  } finally {

    API_ENGINE.running = false;

  }

}

// ==========================================
// QUEUE REJECTION
// ==========================================

function rejectPendingApiJobs(reason) {

  const queues = [

    API_ENGINE.indexQueue,

    API_ENGINE.stockQueue,

    API_ENGINE.backgroundQueue

  ];

  for (const queue of queues) {

    while (queue.length) {

      const job = queue.shift();

      job.reject(new Error(reason));

    }

  }

}

// ==========================================
// PRIORITY API REQUEST
// ==========================================

function enqueueApiRequest(execute, priority) {

  return new Promise((resolve, reject) => {

    if (state.shuttingDown) {

      reject(new Error('SERVER SHUTTING DOWN'));

      return;

    }

    if (API_ENGINE.authFailed) {

      reject(new Error('UPSTOX TOKEN INVALID'));

      return;

    }

    if (

      apiQueueSize() >=

      API_ENGINE.maxQueueSize

    ) {

      reject(new Error('API QUEUE FULL'));

      return;

    }

    getPriorityQueue(priority).push({

      execute,
      resolve,
      reject

    });

    processApiQueue().catch(error => {

      logError('API_QUEUE', error);

      rejectPendingApiJobs(
        'API QUEUE PROCESSING FAILED'
      );

    });

  });

}

// ==========================================
// RETRY AFTER HEADER
// ==========================================

function getRetryAfter(response) {

  const value =

    response.headers.get('retry-after');

  if (!value) return 0;

  const seconds = Number(value);

  if (Number.isFinite(seconds)) {

    return Math.max(0, seconds * 1000);

  }

  const date = Date.parse(value);

  return Number.isFinite(date)

    ? Math.max(0, date - Date.now())

    : 0;

}

// ==========================================
// API ERROR CLASS
// ==========================================

class UpstoxApiError extends Error {

  constructor(message, status, retryable) {

    super(message);

    this.name = 'UpstoxApiError';

    this.status = status;

    this.retryable = retryable;

  }

}

// ==========================================
// SINGLE UPSTOX REQUEST
// ==========================================

async function executeUpstoxRequest(apiPath) {

  API_ENGINE.stats.total++;

  let response;

  try {

    response = await fetch(BASE + apiPath, {

      method: 'GET',

      headers: {

        Authorization: `Bearer ${TOKEN}`,

        Accept: 'application/json'

      },

      redirect: 'error',

      signal: AbortSignal.timeout(

        CONFIG.API_TIMEOUT_MS

      )

    });

  } catch (error) {

    if (

      error.name === 'TimeoutError' ||

      error.name === 'AbortError' ||

      error.cause?.code === 'ETIMEDOUT'

    ) {

      API_ENGINE.stats.timeouts++;

    }

    throw new UpstoxApiError(

      'UPSTOX NETWORK REQUEST FAILED',

      0,

      true

    );

  }

  // ========================================
  // TOKEN AND AUTH PROTECTION
  // ========================================

  if (response.status === 401) {

    await response.body?.cancel();

    API_ENGINE.authFailed = true;

    API_ENGINE.stats.authErrors++;

    rejectPendingApiJobs(

      'UPSTOX ACCESS TOKEN INVALID'

    );

    throw new UpstoxApiError(

      'UPSTOX TOKEN EXPIRED OR INVALID',

      401,

      false

    );

  }

  if (response.status === 403) {

    await response.body?.cancel();

    API_ENGINE.stats.authErrors++;

    throw new UpstoxApiError(

      'UPSTOX ENDPOINT ACCESS DENIED',

      403,

      false

    );

  }

  // ========================================
  // HTTP 429 RATE LIMIT PROTECTION
  // ========================================

  if (response.status === 429) {

    API_ENGINE.stats.rateLimited++;

    const delay = Math.max(

      30000,

      getRetryAfter(response)

    );

    API_ENGINE.blockedUntil = Math.max(

      API_ENGINE.blockedUntil,

      Date.now() + delay

    );

    await response.body?.cancel();

    console.warn(

      '[V17 API RATE LIMIT]',

      delay / 1000,

      'SECONDS'

    );

    throw new UpstoxApiError(

      'UPSTOX RATE LIMIT',

      429,

      true

    );

  }

  // ========================================
  // SERVER ERROR PROTECTION
  // ========================================

  if (response.status >= 500) {

    await response.body?.cancel();

    throw new UpstoxApiError(

      `UPSTOX SERVER ERROR ${response.status}`,

      response.status,

      true

    );

  }

  if (!response.ok) {

    await response.body?.cancel();

    throw new UpstoxApiError(

      `UPSTOX HTTP ERROR ${response.status}`,

      response.status,

      false

    );

  }

  // ========================================
  // JSON RESPONSE VALIDATION
  // ========================================

  let result;

  try {

    result = await response.json();

  } catch {

    throw new UpstoxApiError(

      'INVALID UPSTOX JSON RESPONSE',

      response.status,

      true

    );

  }

  if (

    !result ||

    typeof result !== 'object' ||

    Array.isArray(result)

  ) {

    throw new UpstoxApiError(

      'INVALID UPSTOX RESPONSE',

      response.status,

      true

    );

  }

  if (result.status === 'error') {

    throw new UpstoxApiError(

      'UPSTOX API REJECTED REQUEST',

      response.status,

      false

    );

  }

  if (

    result.status !== 'success' ||

    result.data === undefined ||

    result.data === null

  ) {

    throw new UpstoxApiError(

      'UPSTOX DATA MISSING',

      response.status,

      true

    );

  }

  API_ENGINE.stats.success++;

  return result;

}

// ==========================================
// ADVANCED RETRY ENGINE
// ==========================================

async function requestWithRetry(

  apiPath,

  priority

) {

  for (

    let attempt = 0;

    attempt <= CONFIG.API_MAX_RETRIES;

    attempt++

  ) {

    try {

      return await enqueueApiRequest(

        () => executeUpstoxRequest(apiPath),

        priority

      );

    } catch (error) {

      const finalAttempt =

        attempt >= CONFIG.API_MAX_RETRIES;

      if (

        finalAttempt ||

        !error.retryable ||

        state.shuttingDown

      ) {

        API_ENGINE.stats.failed++;

        throw error;

      }

      API_ENGINE.stats.retries++;

      const delay = error.status === 429

        ? Math.max(

            30000 * Math.pow(2, attempt),

            API_ENGINE.blockedUntil - Date.now()

          )

        : Math.min(

            30000,

            2000 * Math.pow(2, attempt)

          );

      if (error.status === 429) {

        API_ENGINE.blockedUntil = Math.max(

          API_ENGINE.blockedUntil,

          Date.now() + delay

        );

      }

      console.warn(

        '[V17 API RETRY]',

        attempt + 1,

        error.message,

        delay / 1000,

        'SECONDS'

      );

      await sleep(delay);

    }

  }

  throw new Error('UPSTOX RETRY FAILED');

}

// ==========================================
// MAIN UPSTOX API FUNCTION
// ==========================================

async function api(

  apiPath,

  priority = getApiPriority()

) {

  if (!TOKEN) {

    throw new Error(

      'UPSTOX_ACCESS_TOKEN MISSING'

    );

  }

  if (

    typeof apiPath !== 'string' ||

    !/^\/v[23]\//.test(apiPath) ||

    /[\\\r\n]/.test(apiPath)

  ) {

    throw new Error('INVALID UPSTOX API PATH');

  }

  const url = new URL(apiPath, BASE);

  if (

    url.origin !== new URL(BASE).origin

  ) {

    throw new Error('UNAUTHORIZED API HOST');

  }

  // Duplicate request protection.

  const existing =

    API_ENGINE.pending.get(apiPath);

  if (existing) {

    API_ENGINE.stats.deduplicated++;

    return existing;

  }

  if (

    API_ENGINE.pending.size >=

    API_ENGINE.maxQueueSize

  ) {

    throw new Error('API PENDING LIMIT');

  }

  const request = requestWithRetry(

    apiPath,

    priority

  );

  API_ENGINE.pending.set(

    apiPath,

    request

  );

  try {

    return await request;

  } finally {

    API_ENGINE.pending.delete(apiPath);

  }

}

// ==========================================
// BATCH ARRAY HELPER
// ==========================================

function chunkArray(items, size = 50) {

  if (!Array.isArray(items)) {

    throw new Error('INVALID BATCH ARRAY');

  }

  if (

    !Number.isInteger(size) ||

    size < 1 ||

    size > 100

  ) {

    throw new Error('INVALID BATCH SIZE');

  }

  const chunks = [];

  for (let i = 0; i < items.length; i += size) {

    chunks.push(items.slice(i, i + size));

  }

  return chunks;

}

// ==========================================
// BATCH LIVE MARKET QUOTES
// ==========================================

async function getBatchMarketQuotes(

  instrumentKeys,

  priority = getApiPriority()

) {

  if (!Array.isArray(instrumentKeys)) {

    throw new Error('INVALID INSTRUMENT KEYS');

  }

  const keys = [...new Set(

    instrumentKeys.filter(key =>

      typeof key === 'string' &&

      key.includes('|') &&

      !key.includes(',')

    )

  )];

  const quotes = new Map();

  const missing = [];

  const errors = [];

  const chunks = chunkArray(keys, 50);

  for (const batch of chunks) {

    if (state.shuttingDown) {

      missing.push(...batch);

      continue;

    }

    try {

      const query = encodeURIComponent(

        batch.join(',')

      );

      const result = await api(

        `/v2/market-quote/quotes?instrument_key=${query}`,

        priority

      );

      for (const quote of Object.values(

        result.data || {}

      )) {

        if (

          !quote ||

          typeof quote !== 'object'

        ) continue;

        const key = quote.instrument_token;

        const ltp = safeNumber(quote.last_price);

        if (

          !batch.includes(key) ||

          ltp === null ||

          ltp <= 0

        ) continue;

        quotes.set(key, quote);

      }

      for (const key of batch) {

        if (!quotes.has(key)) {

          missing.push(key);

        }

      }

    } catch (error) {

      errors.push(error.message);

      missing.push(...batch);

      logError('BATCH_MARKET_QUOTES', error);

    }

  }

  return {

    source: 'UPSTOX',

    status: missing.length ? 'PARTIAL' : 'OK',

    requested: keys.length,

    received: quotes.size,

    quotes,

    missing,

    errors,

    fetchedAt: Date.now()

  };

}

// ==========================================
// API ENGINE STATUS
// ==========================================

function getApiEngineStatus() {

  return {

    source: 'UPSTOX',

    authFailed: API_ENGINE.authFailed,

    activeRequests: API_ENGINE.activeRequests,

    pendingRequests: API_ENGINE.pending.size,

    indexQueue: API_ENGINE.indexQueue.length,

    stockQueue: API_ENGINE.stockQueue.length,

    backgroundQueue:

      API_ENGINE.backgroundQueue.length,

    rateLimitWaitMs: Math.max(

      0,

      API_ENGINE.blockedUntil - Date.now()

    ),

    ...API_ENGINE.stats

  };

}

// ==========================================
// END OF PART 2A
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 2B - ADVANCED LOW RAM ENGINE
// ==========================================

const MEMORY_ENGINE = {

  timer: null,

  pressure: 'NORMAL',

  peakRAM: 0,

  lastCleanup: null,

  cleanupCount: 0,

  scannerPaused: false,

  lastGC: 0,

  criticalCount: 0,

  stats: {

    rssMB: 0,

    heapUsedMB: 0,

    heapTotalMB: 0,

    externalMB: 0,

    arrayBuffersMB: 0

  }

};

// ==========================================
// CACHE SIZE PROTECTION
// ==========================================

function trimMap(map, limit) {

  if (!(map instanceof Map)) return;

  while (map.size > limit) {

    const firstKey = map.keys().next().value;

    map.delete(firstKey);

  }

}

// ==========================================
// LIMITED ARRAY STORAGE
// ==========================================

function trimArray(array, limit) {

  if (!Array.isArray(array)) return;

  if (array.length > limit) {

    array.length = limit;

  }

}

// ==========================================
// CACHE INSERT WITH SIZE LIMIT
// ==========================================

function setLimitedCache(

  map,

  key,

  value,

  limit

) {

  if (!(map instanceof Map)) {

    throw new Error('INVALID CACHE MAP');

  }

  map.delete(key);

  map.set(key, value);

  trimMap(map, limit);

  return value;

}

// ==========================================
// LRU CACHE READ
// ==========================================

function getLimitedCache(map, key) {

  if (!(map instanceof Map)) return undefined;

  if (!map.has(key)) return undefined;

  const value = map.get(key);

  map.delete(key);

  map.set(key, value);

  return value;

}

// ==========================================
// MEMORY USAGE MONITOR
// ==========================================

function readMemoryUsage() {

  const memory = process.memoryUsage();

  const mb = value =>

    Math.round(value / 1048576);

  MEMORY_ENGINE.stats = {

    rssMB: mb(memory.rss),

    heapUsedMB: mb(memory.heapUsed),

    heapTotalMB: mb(memory.heapTotal),

    externalMB: mb(memory.external),

    arrayBuffersMB: mb(memory.arrayBuffers || 0)

  };

  state.ramMB = MEMORY_ENGINE.stats.rssMB;

  MEMORY_ENGINE.peakRAM = Math.max(

    MEMORY_ENGINE.peakRAM,

    state.ramMB

  );

  return MEMORY_ENGINE.stats;

}

// ==========================================
// EXPIRED ALERT CLEANUP
// ==========================================

function cleanupExpiredAlerts() {

  const now = Date.now();

  for (const [key, value] of state.lastAlerts) {

    const time = typeof value === 'number'

      ? value

      : value?.time;

    const timestamp = typeof time === 'string'

      ? Date.parse(time)

      : time;

    if (

      !Number.isFinite(timestamp) ||

      now - timestamp > 86400000

    ) {

      state.lastAlerts.delete(key);

    }

  }

}

// ==========================================
// AUTOMATIC CACHE CLEANUP
// ==========================================

function cleanupMemory() {

  trimMap(

    state.historicalCache,

    CONFIG.MAX_HISTORY_CACHE

  );

  trimMap(

    state.dailyCache,

    CONFIG.MAX_DAILY_CACHE

  );

  trimMap(

    state.newsCache,

    CONFIG.MAX_NEWS_CACHE

  );

  trimMap(state.fundamentalCache, 250);

  trimMap(state.indexConfirmation, 4);

  trimMap(state.stockConfirmation, 500);

  trimMap(state.bullishScores, 500);

  trimMap(state.bearishScores, 500);

  trimMap(state.gapPatterns, 500);

  trimMap(state.oiPatterns, 500);

  trimMap(state.momentumStatus, 500);

  trimArray(

    state.signals,

    CONFIG.MAX_SIGNALS

  );

  trimArray(

    state.errors,

    CONFIG.MAX_ERRORS

  );

  trimArray(

    state.news.items,

    CONFIG.MAX_NEWS_CACHE

  );

  trimArray(

    state.preMarket.candidates,

    500

  );

  cleanupExpiredAlerts();

  MEMORY_ENGINE.lastCleanup = Date.now();

  MEMORY_ENGINE.cleanupCount++;

  return readMemoryUsage();

}

// ==========================================
// AGGRESSIVE CACHE CLEANUP
// ==========================================

function aggressiveMemoryCleanup() {

  trimMap(state.historicalCache, 80);

  trimMap(state.dailyCache, 100);

  trimMap(state.newsCache, 100);

  trimMap(state.fundamentalCache, 100);

  trimArray(state.news.items, 100);

  trimArray(state.errors, 50);

  // Active trades and live option quotes
  // must not be deleted by memory cleanup.

  const now = Date.now();

  if (

    typeof global.gc === 'function' &&

    now - MEMORY_ENGINE.lastGC >= 60000

  ) {

    MEMORY_ENGINE.lastGC = now;

    global.gc();

  }

  return readMemoryUsage();

}

// ==========================================
// MEMORY PRESSURE ENGINE
// ==========================================

function evaluateMemoryPressure() {

  cleanupMemory();

  const previous = MEMORY_ENGINE.pressure;

  if (

    state.ramMB >= CONFIG.RAM_TARGET_MB

  ) {

    aggressiveMemoryCleanup();

  }

  if (

    state.ramMB >= CONFIG.RAM_CRITICAL_MB

  ) {

    MEMORY_ENGINE.pressure = 'CRITICAL';

    MEMORY_ENGINE.scannerPaused = true;

    MEMORY_ENGINE.criticalCount++;

    API_ENGINE.maxConcurrent = 1;

    console.error(

      '[V17 CRITICAL MEMORY]',

      state.ramMB,

      'MB'

    );

    console.warn(

      '[NEW SCANS PAUSED]'

    );

  } else if (

    state.ramMB >= CONFIG.RAM_WARNING_MB

  ) {

    MEMORY_ENGINE.pressure = 'WARNING';

    MEMORY_ENGINE.scannerPaused = false;

    API_ENGINE.maxConcurrent = 1;

    MEMORY_ENGINE.criticalCount = 0;

  } else if (

    state.ramMB >= CONFIG.RAM_TARGET_MB

  ) {

    MEMORY_ENGINE.pressure = 'ELEVATED';

    MEMORY_ENGINE.scannerPaused = false;

    API_ENGINE.maxConcurrent = 1;

    MEMORY_ENGINE.criticalCount = 0;

  } else {

    MEMORY_ENGINE.pressure = 'NORMAL';

    MEMORY_ENGINE.scannerPaused = false;

    MEMORY_ENGINE.criticalCount = 0;

    API_ENGINE.maxConcurrent = 2;

  }

  if (previous !== MEMORY_ENGINE.pressure) {

    console.warn(

      '[V17 MEMORY PRESSURE]',

      previous,

      '->',

      MEMORY_ENGINE.pressure

    );

  }

  console.log(

    '[RAM USAGE MB]',

    state.ramMB,

    'HEAP:',

    MEMORY_ENGINE.stats.heapUsedMB,

    'STATUS:',

    MEMORY_ENGINE.pressure

  );

  return MEMORY_ENGINE.pressure;

}

// ==========================================
// SCANNER MEMORY PERMISSION
// ==========================================

function canStartNewScan() {

  if (state.shuttingDown) {

    return {

      allowed: false,

      reason: 'SERVER SHUTTING DOWN'

    };

  }

  if (API_ENGINE.authFailed) {

    return {

      allowed: false,

      reason: 'UPSTOX TOKEN INVALID'

    };

  }

  if (!state.ready) {

    return {

      allowed: false,

      reason: 'INSTRUMENT ENGINE NOT READY'

    };

  }

  readMemoryUsage();

  if (

    MEMORY_ENGINE.scannerPaused ||

    state.ramMB >= CONFIG.RAM_CRITICAL_MB

  ) {

    return {

      allowed: false,

      reason: 'CRITICAL MEMORY PROTECTION'

    };

  }

  return {

    allowed: true,

    reason: 'READY'

  };

}

// ==========================================
// START MEMORY MONITOR
// ==========================================

function startMemoryMonitor() {

  if (MEMORY_ENGINE.timer) return;

  evaluateMemoryPressure();

  MEMORY_ENGINE.timer = setInterval(() => {

    try {

      evaluateMemoryPressure();

    } catch (error) {

      logError('MEMORY_MONITOR', error);

    }

  }, CONFIG.CACHE_CLEANUP_MS);

  MEMORY_ENGINE.timer.unref();

  console.log(

    '[V17 MEMORY MONITOR STARTED]'

  );

}

// ==========================================
// STOP MEMORY MONITOR
// ==========================================

function stopMemoryMonitor() {

  if (!MEMORY_ENGINE.timer) return;

  clearInterval(MEMORY_ENGINE.timer);

  MEMORY_ENGINE.timer = null;

  console.log(

    '[V17 MEMORY MONITOR STOPPED]'

  );

}

// ==========================================
// MEMORY DASHBOARD STATUS
// ==========================================

function getMemoryStatus() {

  readMemoryUsage();

  return {

    ...MEMORY_ENGINE.stats,

    targetMB: CONFIG.RAM_TARGET_MB,

    warningMB: CONFIG.RAM_WARNING_MB,

    criticalMB: CONFIG.RAM_CRITICAL_MB,

    limitMB: CONFIG.RAM_LIMIT_MB,

    peakMB: MEMORY_ENGINE.peakRAM,

    pressure: MEMORY_ENGINE.pressure,

    scannerPaused: MEMORY_ENGINE.scannerPaused,

    cleanupCount: MEMORY_ENGINE.cleanupCount,

    lastCleanup: MEMORY_ENGINE.lastCleanup,

    historyCache:

      state.historicalCache.size,

    dailyCache:

      state.dailyCache.size,

    newsCache:

      state.newsCache.size,

    activeTrades:

      state.activeTrades.size,

    pendingApiRequests:

      API_ENGINE.pending.size

  };

}

// ==========================================
// CRASH REASON LOGGING
// ==========================================

function installCrashLogging() {

  process.on(

    'uncaughtExceptionMonitor',

    (error, origin) => {

      logError(

        `FATAL_${origin}`,

        error

      );

      console.error(

        '[V17 CRASH MEMORY]',

        JSON.stringify(readMemoryUsage())

      );

    }

  );

  process.on('warning', warning => {

    logError(

      'NODE_WARNING',

      warning

    );

  });

}

// ==========================================
// PART 2 CONFIGURATION LOGS
// ==========================================

console.log('================================');

console.log('[V17 UPSTOX API ENGINE LOADED]');

console.log('[INDEX PRIORITY QUEUE READY]');

console.log('[STOCK API QUEUE READY]');

console.log('[BACKGROUND API QUEUE READY]');

console.log('[BATCH QUOTE ENGINE READY]');

console.log('[DUPLICATE REQUEST PROTECTION]');

console.log('[HTTP 429 RETRY CONFIGURED]');

console.log('[NETWORK RETRY CONFIGURED]');

console.log('[API TIMEOUT PROTECTION]');

console.log('[TOKEN ERROR PROTECTION]');

console.log('[JSON VALIDATION READY]');

console.log('[LOW RAM ENGINE LOADED]');

console.log('[RAM TARGET 250 MB]');

console.log('[RAM WARNING 300 MB]');

console.log('[RAM CRITICAL 420 MB]');

console.log('[RENDER MEMORY LIMIT 512 MB]');

console.log('[AUTOMATIC CACHE CLEANUP READY]');

console.log('[MEMORY PRESSURE ENGINE READY]');

console.log('[CRASH LOGGING READY]');

console.log('[NO FAKE MARKET DATA]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

console.log('================================');

// ==========================================
// END OF PART 2B
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 3A - LOW RAM INSTRUMENT MASTER
// ==========================================

const MASTER_ENGINE = {

  loading: false,

  refreshPromise: null,

  masterDate: null,

  lastRefresh: null,

  nextRetryAt: 0,

  recordsProcessed: 0,

  rejectedRecords: 0,

  generation: 0,

  stockCount: 0,

  indexCount: 0,

  optionCount: 0,

  addedStocks: [],

  removedStocks: [],

  futuresByUnderlying: new Map(),

  optionsByUnderlying: new Map(),

  instrumentByKey: new Map()

};

// ==========================================
// IST DATE FORMATTER
// ==========================================

const istFormatter = new Intl.DateTimeFormat(

  'en-CA',

  {

    timeZone: CONFIG.TIMEZONE,

    year: 'numeric',

    month: '2-digit',

    day: '2-digit'

  }

);

// ==========================================
// IST DATE
// ==========================================

function istDate(date = new Date()) {

  const parts = Object.fromEntries(

    istFormatter.formatToParts(date)

      .map(x => [x.type, x.value])

  );

  return `${parts.year}-${parts.month}-${parts.day}`;

}

// ==========================================
// IST MARKET CLOCK
// ==========================================

function getISTClock(date = new Date()) {

  const formatter = new Intl.DateTimeFormat(

    'en-GB',

    {

      timeZone: CONFIG.TIMEZONE,

      hour: '2-digit',

      minute: '2-digit',

      second: '2-digit',

      hourCycle: 'h23',

      weekday: 'short'

    }

  );

  const parts = Object.fromEntries(

    formatter.formatToParts(date)

      .map(x => [x.type, x.value])

  );

  return {

    date: istDate(date),

    hour: Number(parts.hour),

    minute: Number(parts.minute),

    second: Number(parts.second),

    weekday: parts.weekday,

    time: `${parts.hour}:${parts.minute}`,

    totalMinutes:

      Number(parts.hour) * 60 +

      Number(parts.minute)

  };

}

// ==========================================
// EXPIRY DATE NORMALIZATION
// ==========================================

function expiryOf(value) {

  if (value === null || value === undefined) {

    return null;

  }

  let dateString;

  if (

    typeof value === 'number' ||

    /^\d{13}$/.test(String(value))

  ) {

    const date = new Date(Number(value));

    if (!Number.isFinite(date.getTime())) {

      return null;

    }

    dateString = istDate(date);

  } else {

    dateString = String(value).slice(0, 10);

  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {

    return null;

  }

  const parsed = new Date(

    `${dateString}T00:00:00Z`

  );

  if (!Number.isFinite(parsed.getTime())) {

    return null;

  }

  if (

    parsed.toISOString().slice(0, 10) !==

    dateString

  ) {

    return null;

  }

  return dateString;

}

// ==========================================
// EXPIRY VALIDATION
// ==========================================

function isValidExpiry(

  expiry,

  today = istDate()

) {

  if (!expiry || expiry < today) {

    return false;

  }

  const clock = getISTClock();

  if (

    expiry === today &&

    clock.totalMinutes >= 930

  ) {

    return false;

  }

  return true;

}

// ==========================================
// FOUR INDEX DETECTION
// ==========================================

function isAllowedIndex(key) {

  return INDEX_KEYS.has(key);

}

// ==========================================
// ALLOWED DERIVATIVE UNIVERSE
// ==========================================

function isAllowedDerivative(record) {

  if (!record || typeof record !== 'object') {

    return false;

  }

  const segment = record.segment;

  const underlying = record.underlying_key;

  if (

    !record.instrument_key ||

    !underlying

  ) {

    return false;

  }

  if (

    segment !== 'NSE_FO' &&

    segment !== 'BSE_FO'

  ) {

    return false;

  }

  // Only four selected indexes.

  if (isAllowedIndex(underlying)) {

    if (underlying === 'BSE_INDEX|SENSEX') {

      return segment === 'BSE_FO';

    }

    return segment === 'NSE_FO';

  }

  // NSE equity derivatives only.
  // No standalone cash stock scanning.

  return (

    segment === 'NSE_FO' &&

    record.underlying_type === 'EQUITY' &&

    underlying.startsWith('NSE_EQ|')

  );

}

// ==========================================
// COMPACT INSTRUMENT STORAGE
// ==========================================

function compactInstrument(record, expiry) {

  const lotSize = safeNumber(record.lot_size);

  const strike = safeNumber(record.strike_price);

  const tickSize = safeNumber(record.tick_size);

  return {

    instrument_key: record.instrument_key,

    segment: record.segment,

    instrument_type: record.instrument_type,

    trading_symbol: record.trading_symbol,

    underlying_key: record.underlying_key,

    underlying_symbol:

      record.underlying_symbol || null,

    underlying_type:

      record.underlying_type || null,

    expiry,

    lot_size: lotSize,

    strike_price: strike,

    tick_size: tickSize

  };

}

// ==========================================
// MASTER RECORD VALIDATION
// ==========================================

function validateDerivative(record) {

  if (!isAllowedDerivative(record)) {

    return null;

  }

  if (

    !['FUT', 'CE', 'PE'].includes(

      record.instrument_type

    )

  ) {

    return null;

  }

  const expiry = expiryOf(record.expiry);

  if (!isValidExpiry(expiry)) {

    return null;

  }

  const instrument = compactInstrument(

    record,

    expiry

  );

  if (

    !Number.isInteger(instrument.lot_size) ||

    instrument.lot_size <= 0

  ) {

    return null;

  }

  if (

    instrument.instrument_type !== 'FUT' &&

    (

      instrument.strike_price === null ||

      instrument.strike_price <= 0

    )

  ) {

    return null;

  }

  return instrument;

}

// ==========================================
// STREAMING JSON MASTER ENGINE
// ==========================================

async function streamInstrumentMaster(onRecord) {

  if (typeof onRecord !== 'function') {

    throw new Error('INVALID MASTER CALLBACK');

  }

  const response = await fetch(MASTER_URL, {

    redirect: 'error',

    signal: AbortSignal.timeout(120000)

  });

  if (!response.ok || !response.body) {

    await response.body?.cancel();

    throw new Error(

      `MASTER DOWNLOAD FAILED ${response.status}`

    );

  }

  const source = Readable.fromWeb(response.body);

  const gunzip = zlib.createGunzip();

  const decoder = new StringDecoder('utf8');

  let record = '';

  let depth = 0;

  let inString = false;

  let escaped = false;

  let arrayStarted = false;

  let arrayEnded = false;

  let expectValue = true;

  let recordCount = 0;

  let decodedBytes = 0;

  const MAX_RECORD_SIZE = 1048576;

  const MAX_MASTER_BYTES = 268435456;

  source.on('error', error => {

    gunzip.destroy(error);

  });

  source.pipe(gunzip);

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

        if (char === ']') {

          if (expectValue && recordCount > 0) {

            throw new Error('INVALID TRAILING COMMA');

          }

          arrayEnded = true;

          continue;

        }

        if (char === ',') {

          if (expectValue) {

            throw new Error('INVALID MASTER COMMA');

          }

          expectValue = true;

          continue;

        }

        if (char !== '{' || !expectValue) {

          throw new Error('INVALID MASTER RECORD');

        }

        record = '{';

        depth = 1;

        continue;

      }

      record += char;

      if (record.length > MAX_RECORD_SIZE) {

        throw new Error('MASTER RECORD TOO LARGE');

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

          const parsed = JSON.parse(record);

          onRecord(parsed);

          recordCount++;

          record = '';

          expectValue = false;

        }

      }

    }

  }

  try {

    for await (const chunk of gunzip) {

      if (state.shuttingDown) {

        throw new Error('SERVER SHUTTING DOWN');

      }

      decodedBytes += chunk.length;

      if (decodedBytes > MAX_MASTER_BYTES) {

        throw new Error('MASTER SIZE LIMIT');

      }

      if (

        process.memoryUsage().rss / 1048576 >=

        CONFIG.RAM_CRITICAL_MB

      ) {

        throw new Error('MASTER RAM LIMIT');

      }

      consume(decoder.write(chunk));

    }

    consume(decoder.end());

    if (

      !arrayStarted ||

      !arrayEnded ||

      depth !== 0 ||

      inString ||

      recordCount === 0

    ) {

      throw new Error('INCOMPLETE MASTER DATA');

    }

    return recordCount;

  } finally {

    source.destroy();

    gunzip.destroy();

  }

}

// ==========================================
// MASTER DOWNLOAD RETRY ENGINE
// ==========================================

async function downloadMasterWithRetry(

  createCollector

) {

  for (let attempt = 0; attempt < 3; attempt++) {

    if (state.shuttingDown) {

      throw new Error('SERVER SHUTTING DOWN');

    }

    // Every retry uses a fresh collector.
    // Prevents partial master contamination.

    const collector = createCollector();

    try {

      const records = await streamInstrumentMaster(

        collector.onRecord

      );

      return {

        ...collector,

        records

      };

    } catch (error) {

      logError('MASTER_DOWNLOAD', error);

      if (

        attempt === 2 ||

        state.shuttingDown ||

        error.message === 'MASTER RAM LIMIT'

      ) {

        throw error;

      }

      const delay = 5000 * Math.pow(2, attempt);

      console.warn(

        '[MASTER DOWNLOAD RETRY]',

        attempt + 1,

        delay / 1000,

        'SECONDS'

      );

      await sleep(delay);

    }

  }

  throw new Error('MASTER DOWNLOAD FAILED');

}

// ==========================================
// PART 3A CONFIGURATION LOGS
// ==========================================

console.log('[V17 STREAMING MASTER ENGINE LOADED]');

console.log('[LOW RAM JSON STREAMING READY]');

console.log('[GZIP STREAM PROCESSING READY]');

console.log('[MASTER RECORD VALIDATION READY]');

console.log('[MASTER DOWNLOAD RETRY READY]');

console.log('[EXPIRED CONTRACT REJECTION READY]');

console.log('[MASTER MEMORY LIMIT READY]');

console.log('[FOUR INDEX UNIVERSE CONFIGURED]');

console.log('[CASH STOCK SCANNER DISABLED]');

console.log('[MIDCPNIFTY DISABLED]');

// ==========================================
// END OF PART 3A
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 3B - INTELLIGENT F&O UNIVERSE
// ==========================================

// ==========================================
// NEAREST FUTURES SELECTION
// ==========================================

function selectNearestFuture(map, instrument) {

  const key = instrument.underlying_key;

  const previous = map.get(key);

  if (

    !previous ||

    instrument.expiry < previous.expiry

  ) {

    map.set(key, instrument);

  }

}

// ==========================================
// NEAREST OPTION EXPIRY SELECTION
// ==========================================

function collectNearestOption(map, instrument) {

  const key = instrument.underlying_key;

  let group = map.get(key);

  if (

    !group ||

    instrument.expiry < group.expiry

  ) {

    group = {

      expiry: instrument.expiry,

      contracts: new Map()

    };

    map.set(key, group);

  }

  if (instrument.expiry === group.expiry) {

    group.contracts.set(

      instrument.instrument_key,

      instrument

    );

  }

}

// ==========================================
// MASTER DATA COLLECTOR
// ==========================================

function createMasterCollector() {

  const indexes = new Map();

  const stockFutures = new Map();

  const indexFutures = new Map();

  const optionGroups = new Map();

  let rejected = 0;

  function onRecord(record) {

    if (

      !record ||

      !record.instrument_key

    ) {

      rejected++;

      return;

    }

    const key = record.instrument_key;

    // ======================================
    // FOUR SPOT INDEXES
    // ======================================

    if (isAllowedIndex(key)) {

      const symbol = INDEX_KEYS.get(key);

      indexes.set(key, {

        instrument_key: key,

        instrument_type: 'INDEX',

        trading_symbol: symbol,

        symbol,

        name: symbol,

        segment: record.segment,

        marketType: 'INDEX'

      });

      return;

    }

    // ======================================
    // DERIVATIVE VALIDATION
    // ======================================

    const instrument = validateDerivative(record);

    if (!instrument) {

      rejected++;

      return;

    }

    const isIndex = isAllowedIndex(

      instrument.underlying_key

    );

    // ======================================
    // FUTURES ENGINE
    // ======================================

    if (instrument.instrument_type === 'FUT') {

      const target = isIndex

        ? indexFutures

        : stockFutures;

      selectNearestFuture(target, instrument);

      return;

    }

    // ======================================
    // CE / PE ENGINE
    // ======================================

    collectNearestOption(

      optionGroups,

      instrument

    );

  }

  return {

    indexes,

    stockFutures,

    indexFutures,

    optionGroups,

    onRecord,

    getRejectedCount: () => rejected

  };

}

// ==========================================
// BUILD OPTIMIZED INSTRUMENT LOOKUPS
// ==========================================

function buildInstrumentUniverse(collector) {

  const {

    indexes,

    stockFutures,

    indexFutures,

    optionGroups

  } = collector;

  // ========================================
  // REQUIRED INDEX VALIDATION
  // ========================================

  for (const key of INDEX_KEYS.keys()) {

    if (!indexes.has(key)) {

      throw new Error(

        `REQUIRED INDEX MISSING ${key}`

      );

    }

    if (!indexFutures.has(key)) {

      throw new Error(

        `REQUIRED INDEX FUTURE MISSING ${key}`

      );

    }

  }

  if (stockFutures.size === 0) {

    throw new Error('NSE F&O STOCKS MISSING');

  }

  const futuresByUnderlying = new Map([

    ...indexFutures,

    ...stockFutures

  ]);

  const optionsByUnderlying = new Map();

  const instrumentByKey = new Map();

  const allOptions = [];

  // ========================================
  // INDEX FUTURES MAPPING
  // ========================================

  const finalIndexes = INDEX_NAMES.map(symbol => {

    const index = [...indexes.values()]

      .find(item => item.symbol === symbol);

    const future = indexFutures.get(

      index.instrument_key

    );

    return {

      ...index,

      underlying_key: index.instrument_key,

      futureKey: future.instrument_key,

      futureExpiry: future.expiry,

      lot_size: future.lot_size

    };

  });

  // ========================================
  // STOCK FUTURES MAPPING
  // ========================================

  const finalStocks = [...stockFutures.values()]

    .map(future => ({

      ...future,

      symbol:

        future.underlying_symbol ||

        future.trading_symbol,

      marketType: 'STOCK',

      futureKey: future.instrument_key,

      spotKey: future.underlying_key

    }))

    .sort((a, b) =>

      a.symbol.localeCompare(b.symbol)

    );

  // ========================================
  // NEAREST EXPIRY OPTION GROUPS
  // ========================================

  for (const [underlying, group] of optionGroups) {

    if (!futuresByUnderlying.has(underlying)) {

      continue;

    }

    const calls = [];

    const puts = [];

    for (const option of group.contracts.values()) {

      if (option.instrument_type === 'CE') {

        calls.push(option);

      } else if (option.instrument_type === 'PE') {

        puts.push(option);

      }

    }

    if (!calls.length || !puts.length) {

      console.warn(

        '[INCOMPLETE OPTION CHAIN]',

        underlying

      );

      continue;

    }

    calls.sort(

      (a, b) => a.strike_price - b.strike_price

    );

    puts.sort(

      (a, b) => a.strike_price - b.strike_price

    );

    optionsByUnderlying.set(underlying, {

      expiry: group.expiry,

      calls,

      puts

    });

    for (const option of calls) {

      allOptions.push(option);

      instrumentByKey.set(

        option.instrument_key,

        option

      );

    }

    for (const option of puts) {

      allOptions.push(option);

      instrumentByKey.set(

        option.instrument_key,

        option

      );

    }

  }

  // ========================================
  // REQUIRED INDEX OPTION VALIDATION
  // ========================================

  for (const key of INDEX_KEYS.keys()) {

    if (!optionsByUnderlying.has(key)) {

      throw new Error(

        `REQUIRED INDEX OPTIONS MISSING ${key}`

      );

    }

  }

  // ========================================
  // FAST INSTRUMENT KEY LOOKUP
  // ========================================

  for (const index of finalIndexes) {

    instrumentByKey.set(

      index.instrument_key,

      index

    );

  }

  for (const future of indexFutures.values()) {

    instrumentByKey.set(

      future.instrument_key,

      future

    );

  }

  for (const stock of finalStocks) {

    instrumentByKey.set(

      stock.instrument_key,

      stock

    );

  }

  return {

    indexes: finalIndexes,

    stocks: finalStocks,

    instruments: [

      ...indexFutures.values(),

      ...finalStocks

    ],

    options: allOptions,

    futuresByUnderlying,

    optionsByUnderlying,

    instrumentByKey

  };

}

// ==========================================
// NEW AND REMOVED F&O STOCK DETECTION
// ==========================================

function detectUniverseChanges(newStocks) {

  const previous = new Map(

    state.stocks.map(stock => [

      stock.underlying_key,

      stock.symbol || stock.underlying_symbol

    ])

  );

  const current = new Map(

    newStocks.map(stock => [

      stock.underlying_key,

      stock.symbol

    ])

  );

  const added = [];

  const removed = [];

  for (const [key, symbol] of current) {

    if (!previous.has(key)) {

      added.push(symbol);

    }

  }

  for (const [key, symbol] of previous) {

    if (!current.has(key)) {

      removed.push(symbol);

    }

  }

  return {

    added,

    removed

  };

}

// ==========================================
// FUTURES ROLLOVER DETECTION
// ==========================================

function detectFuturesRollover(newFutures) {

  const changed = [];

  for (const [key, future] of newFutures) {

    const previous =

      MASTER_ENGINE.futuresByUnderlying.get(key);

    if (

      previous &&

      previous.instrument_key !==

      future.instrument_key

    ) {

      changed.push({

        underlyingKey: key,

        previousKey: previous.instrument_key,

        newKey: future.instrument_key,

        previousExpiry: previous.expiry,

        newExpiry: future.expiry

      });

    }

  }

  return changed;

}

// ==========================================
// ROLLOVER CACHE INVALIDATION
// ==========================================

function clearRolloverCache(changes) {

  for (const item of changes) {

    state.historicalCache.delete(

      item.previousKey

    );

    state.historicalCache.delete(

      item.newKey

    );

    state.dailyCache.delete(

      item.previousKey

    );

    state.oiPatterns.delete(

      item.underlyingKey

    );

    console.log(

      '[FUTURES ROLLOVER DETECTED]',

      JSON.stringify(item)

    );

  }

}

// ==========================================
// MASTER ENGINE INTERNAL LOADER
// ==========================================

async function loadMasterInternal() {

  console.log(

    '[V17 LOW RAM MASTER LOADING]'

  );

  const startedAt = Date.now();

  const loadDate = istDate();

  const collector = await downloadMasterWithRetry(

    createMasterCollector

  );

  const universe = buildInstrumentUniverse(

    collector

  );

  // Reject a master crossing an IST date boundary.

  if (loadDate !== istDate()) {

    throw new Error('MASTER DATE CHANGED');

  }

  if (state.shuttingDown) {

    throw new Error('SERVER SHUTTING DOWN');

  }

  if (

    process.memoryUsage().rss / 1048576 >=

    CONFIG.RAM_CRITICAL_MB

  ) {

    throw new Error('MASTER MEMORY LIMIT');

  }

  // ========================================
  // STOCK UNIVERSE CHANGES
  // ========================================

  const changes = detectUniverseChanges(

    universe.stocks

  );

  const rollover = detectFuturesRollover(

    universe.futuresByUnderlying

  );

  // ========================================
  // ATOMIC UNIVERSE REPLACEMENT
  // ========================================

  state.indexes = universe.indexes;

  state.stocks = universe.stocks;

  state.instruments = universe.instruments;

  state.options = universe.options;

  MASTER_ENGINE.futuresByUnderlying =

    universe.futuresByUnderlying;

  MASTER_ENGINE.optionsByUnderlying =

    universe.optionsByUnderlying;

  MASTER_ENGINE.instrumentByKey =

    universe.instrumentByKey;

  MASTER_ENGINE.masterDate = loadDate;

  MASTER_ENGINE.lastRefresh = Date.now();

  MASTER_ENGINE.recordsProcessed =

    collector.records;

  MASTER_ENGINE.rejectedRecords =

    collector.getRejectedCount();

  MASTER_ENGINE.stockCount = state.stocks.length;

  MASTER_ENGINE.indexCount = state.indexes.length;

  MASTER_ENGINE.optionCount = state.options.length;

  MASTER_ENGINE.addedStocks = changes.added;

  MASTER_ENGINE.removedStocks = changes.removed;

  MASTER_ENGINE.generation++;

  MASTER_ENGINE.nextRetryAt = 0;

  state.scanProgress.stockTotal =

    state.stocks.length;

  clearRolloverCache(rollover);

  // Reset confirmations after master replacement.

  state.indexConfirmation.clear();

  state.stockConfirmation.clear();

  state.bullishScores.clear();

  state.bearishScores.clear();

  state.gapPatterns.clear();

  state.oiPatterns.clear();

  state.momentumStatus.clear();

  // Release temporary collection structures.

  collector.indexes.clear();

  collector.stockFutures.clear();

  collector.indexFutures.clear();

  collector.optionGroups.clear();

  state.ready = true;

  cleanupMemory();

  console.log('================================');

  console.log(

    '[MASTER RECORDS PROCESSED]',

    MASTER_ENGINE.recordsProcessed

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

    '[NEAREST EXPIRY OPTIONS]',

    state.options.length

  );

  console.log(

    '[NEW F&O STOCKS]',

    changes.added.length

  );

  console.log(

    '[REMOVED F&O STOCKS]',

    changes.removed.length

  );

  console.log(

    '[FUTURES ROLLOVER COUNT]',

    rollover.length

  );

  console.log(

    '[MASTER GENERATION]',

    MASTER_ENGINE.generation

  );

  console.log(

    '[MASTER LOAD TIME MS]',

    Date.now() - startedAt

  );

  console.log('[CASH STOCK SCANNER DISABLED]');

  console.log('[MIDCPNIFTY DISABLED]');

  console.log('[INSTRUMENT LOADING SUCCESS]');

  console.log('================================');

  return getInstrumentStatus();

}

// ==========================================
// SAFE MASTER LOADING
// ==========================================

async function loadInstruments() {

  if (MASTER_ENGINE.refreshPromise) {

    return MASTER_ENGINE.refreshPromise;

  }

  if (state.shuttingDown) {

    throw new Error('SERVER SHUTTING DOWN');

  }

  if (

    state.scanLocks.INDEX ||

    state.scanLocks.STOCK ||

    state.scanLocks.ALL ||

    state.scanLocks.PREMARKET

  ) {

    throw new Error('SCAN IN PROGRESS');

  }

  if (Date.now() < MASTER_ENGINE.nextRetryAt) {

    throw new Error('MASTER RETRY COOLDOWN');

  }

  MASTER_ENGINE.loading = true;

  MASTER_ENGINE.refreshPromise =

    loadMasterInternal();

  try {

    return await MASTER_ENGINE.refreshPromise;

  } catch (error) {

    MASTER_ENGINE.nextRetryAt =

      Date.now() + 60000;

    logError('INSTRUMENT_MASTER', error);

    throw error;

  } finally {

    MASTER_ENGINE.loading = false;

    MASTER_ENGINE.refreshPromise = null;

  }

}

// ==========================================
// FAST FUTURES LOOKUP
// ==========================================

function getFutureByUnderlying(underlyingKey) {

  const future =

    MASTER_ENGINE.futuresByUnderlying.get(

      underlyingKey

    );

  if (

    !future ||

    !isValidExpiry(future.expiry)

  ) {

    return null;

  }

  return future;

}

// ==========================================
// INDEX FUTURES KEY LOOKUP
// ==========================================

function getIndexFutureKey(item) {

  const key =

    item?.underlying_key ||

    item?.instrument_key ||

    item?.underlyingKey ||

    item?.instrumentKey;

  if (!isAllowedIndex(key)) {

    return null;

  }

  return getFutureByUnderlying(key)

    ?.instrument_key || null;

}

// ==========================================
// FAST OPTION CHAIN LOOKUP
// ==========================================

function getNearestOptionChain(underlyingKey) {

  const group =

    MASTER_ENGINE.optionsByUnderlying.get(

      underlyingKey

    );

  if (

    !group ||

    !isValidExpiry(group.expiry)

  ) {

    return null;

  }

  return group;

}

// ==========================================
// OPTION TYPE FILTER
// ==========================================

function getOptionContracts(

  underlyingKey,

  optionType

) {

  const chain = getNearestOptionChain(

    underlyingKey

  );

  if (!chain) return [];

  if (optionType === 'CE') {

    return chain.calls;

  }

  if (optionType === 'PE') {

    return chain.puts;

  }

  return [];

}

// ==========================================
// INSTRUMENT KEY LOOKUP
// ==========================================

function getInstrumentByKey(key) {

  return (

    MASTER_ENGINE.instrumentByKey.get(key) ||

    null

  );

}

// ==========================================
// MASTER STATUS VALIDATION
// ==========================================

function isInstrumentMasterReady() {

  return (

    state.ready &&

    !MASTER_ENGINE.loading &&

    MASTER_ENGINE.masterDate === istDate() &&

    state.indexes.length === 4 &&

    state.stocks.length > 0 &&

    state.options.length > 0

  );

}

// ==========================================
// INSTRUMENT DASHBOARD STATUS
// ==========================================

function getInstrumentStatus() {

  return {

    version: CONFIG.VERSION,

    source: 'UPSTOX',

    ready: isInstrumentMasterReady(),

    loading: MASTER_ENGINE.loading,

    masterDate: MASTER_ENGINE.masterDate,

    lastRefresh: MASTER_ENGINE.lastRefresh,

    generation: MASTER_ENGINE.generation,

    recordsProcessed:

      MASTER_ENGINE.recordsProcessed,

    rejectedRecords:

      MASTER_ENGINE.rejectedRecords,

    indexCount: state.indexes.length,

    stockCount: state.stocks.length,

    optionCount: state.options.length,

    futuresCount: state.instruments.length,

    indexes: state.indexes.map(index => ({

      symbol: index.symbol,

      instrumentKey: index.instrument_key,

      futureKey: index.futureKey,

      futureExpiry: index.futureExpiry,

      optionExpiry:

        getNearestOptionChain(

          index.instrument_key

        )?.expiry || null

    })),

    stocksWithoutOptions:

      state.stocks.filter(stock =>

        !getNearestOptionChain(

          stock.underlying_key

        )

      ).length,

    addedStocks: MASTER_ENGINE.addedStocks,

    removedStocks: MASTER_ENGINE.removedStocks,

    cashStockScanner: false,

    midcapNiftyScanner: false,

    ramMB: state.ramMB

  };

}

// ==========================================
// PART 3B CONFIGURATION LOGS
// ==========================================

console.log('[V17 INSTRUMENT UNIVERSE LOADED]');

console.log('[NIFTY ENGINE CONFIGURED]');

console.log('[BANKNIFTY ENGINE CONFIGURED]');

console.log('[SENSEX ENGINE CONFIGURED]');

console.log('[FINNIFTY ENGINE CONFIGURED]');

console.log('[ALL NSE F&O STOCKS CONFIGURED]');

console.log('[NEW F&O STOCK DETECTION READY]');

console.log('[REMOVED F&O STOCK DETECTION READY]');

console.log('[NEAREST FUTURES ENGINE READY]');

console.log('[NEAREST OPTION EXPIRY ENGINE READY]');

console.log('[FUTURES ROLLOVER DETECTION READY]');

console.log('[FAST INSTRUMENT LOOKUP READY]');

console.log('[DUPLICATE MASTER LOAD PROTECTION]');

console.log('[NSE CASH SCANNER DISABLED]');

console.log('[BSE CASH SCANNER DISABLED]');

console.log('[MIDCPNIFTY DISABLED]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ==========================================
// END OF PART 3B
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 3C - AUTOMATIC INSTRUMENT REFRESH
// ==========================================

const REFRESH_ENGINE = {

  timer: null,

  running: false,

  lastCheck: null,

  lastSuccess: null,

  lastFailure: null,

  lastExpiryRefresh: null,

  refreshCount: 0,

  failureCount: 0,

  pendingReason: null,

  intervalMs: 30000

};

// ==========================================
// ACTIVE SCAN DETECTION
// ==========================================

function hasActiveScan() {

  return Object.values(state.scanLocks)

    .some(value => value === true);

}

// ==========================================
// EXPIRED INSTRUMENT DETECTION
// ==========================================

function hasExpiredInstruments() {

  for (const future of

    MASTER_ENGINE.futuresByUnderlying.values()

  ) {

    if (!isValidExpiry(future.expiry)) {

      return true;

    }

  }

  for (const group of

    MASTER_ENGINE.optionsByUnderlying.values()

  ) {

    if (!isValidExpiry(group.expiry)) {

      return true;

    }

  }

  return false;

}

// ==========================================
// MASTER REFRESH REQUIREMENT
// ==========================================

function getMasterRefreshReason() {

  if (!state.ready) {

    return 'INITIAL_MASTER_LOAD';

  }

  if (

    MASTER_ENGINE.masterDate !== istDate()

  ) {

    return 'DAILY_INSTRUMENT_REFRESH';

  }

  if (hasExpiredInstruments()) {

    return 'EXPIRY_AUTO_UPDATE';

  }

  return null;

}

// ==========================================
// SCANNER MASTER VALIDATION
// ==========================================

function validateMasterForScan() {

  if (state.shuttingDown) {

    return {

      allowed: false,

      reason: 'SERVER_SHUTTING_DOWN'

    };

  }

  if (

    MASTER_ENGINE.loading ||

    REFRESH_ENGINE.running

  ) {

    return {

      allowed: false,

      reason: 'MASTER_REFRESH_RUNNING'

    };

  }

  if (!isInstrumentMasterReady()) {

    return {

      allowed: false,

      reason: 'MASTER_NOT_READY'

    };

  }

  if (hasExpiredInstruments()) {

    return {

      allowed: false,

      reason: 'EXPIRED_INSTRUMENT_FOUND'

    };

  }

  return {

    allowed: true,

    reason: 'MASTER_READY',

    generation: MASTER_ENGINE.generation

  };

}

// ==========================================
// REMOVED INSTRUMENT CACHE CLEANUP
// ==========================================

function cleanupRemovedInstrumentCache() {

  const validKeys = new Set(

    MASTER_ENGINE.instrumentByKey.keys()

  );

  // F&O underlying equity keys are allowed
  // for daily trend analysis only.

  for (const stock of state.stocks) {

    validKeys.add(stock.underlying_key);

  }

  for (const cache of [

    state.historicalCache,

    state.dailyCache

  ]) {

    for (const key of cache.keys()) {

      if (!validKeys.has(key)) {

        cache.delete(key);

      }

    }

  }

  // Do not remove active manual trades
  // or their live quote subscriptions.

}

// ==========================================
// AUTOMATIC MASTER REFRESH
// ==========================================

async function refreshInstrumentMaster(

  reason = getMasterRefreshReason()

) {

  if (!reason) return true;

  if (state.shuttingDown) return false;

  if (

    REFRESH_ENGINE.running ||

    MASTER_ENGINE.loading ||

    hasActiveScan()

  ) {

    REFRESH_ENGINE.pendingReason = reason;

    return false;

  }

  if (

    Date.now() < MASTER_ENGINE.nextRetryAt

  ) {

    return false;

  }

  readMemoryUsage();

  if (

    state.ramMB >= CONFIG.RAM_CRITICAL_MB

  ) {

    REFRESH_ENGINE.pendingReason = reason;

    return false;

  }

  REFRESH_ENGINE.running = true;

  REFRESH_ENGINE.pendingReason = reason;

  const previousGeneration =

    MASTER_ENGINE.generation;

  try {

    console.log(

      '[V17 MASTER REFRESH STARTED]',

      reason

    );

    await loadInstruments();

    if (

      MASTER_ENGINE.generation <=

      previousGeneration

    ) {

      throw new Error(

        'MASTER GENERATION NOT UPDATED'

      );

    }

    cleanupRemovedInstrumentCache();

    if (hasExpiredInstruments()) {

      throw new Error(

        'REFRESHED MASTER CONTAINS EXPIRED CONTRACTS'

      );

    }

    REFRESH_ENGINE.lastSuccess = Date.now();

    REFRESH_ENGINE.refreshCount++;

    REFRESH_ENGINE.pendingReason = null;

    if (reason === 'EXPIRY_AUTO_UPDATE') {

      REFRESH_ENGINE.lastExpiryRefresh =

        Date.now();

    }

    console.log(

      '[V17 MASTER REFRESH SUCCESS]',

      JSON.stringify({

        reason,

        generation: MASTER_ENGINE.generation,

        stocks: state.stocks.length,

        indexes: state.indexes.length,

        options: state.options.length

      })

    );

    return true;

  } catch (error) {

    REFRESH_ENGINE.failureCount++;

    REFRESH_ENGINE.lastFailure = Date.now();

    MASTER_ENGINE.nextRetryAt =

      Date.now() + 60000;

    logError('MASTER_REFRESH', error);

    return false;

  } finally {

    REFRESH_ENGINE.running = false;

  }

}

// ==========================================
// DAILY MASTER CHECK
// ==========================================

async function ensureDailyMaster() {

  REFRESH_ENGINE.lastCheck = Date.now();

  if (state.shuttingDown) return false;

  if (

    MASTER_ENGINE.loading ||

    REFRESH_ENGINE.running

  ) {

    return false;

  }

  const reason = getMasterRefreshReason();

  if (!reason) {

    return isInstrumentMasterReady();

  }

  return refreshInstrumentMaster(reason);

}

// ==========================================
// AUTOMATIC REFRESH MONITOR
// ==========================================

function startInstrumentRefreshMonitor() {

  if (REFRESH_ENGINE.timer) return;

  REFRESH_ENGINE.timer = setInterval(

    async () => {

      try {

        await ensureDailyMaster();

      } catch (error) {

        logError(

          'MASTER_REFRESH_MONITOR',

          error

        );

      }

    },

    REFRESH_ENGINE.intervalMs

  );

  REFRESH_ENGINE.timer.unref();

  console.log(

    '[DAILY INSTRUMENT REFRESH MONITOR STARTED]'

  );

}

// ==========================================
// STOP REFRESH MONITOR
// ==========================================

function stopInstrumentRefreshMonitor() {

  if (!REFRESH_ENGINE.timer) return;

  clearInterval(REFRESH_ENGINE.timer);

  REFRESH_ENGINE.timer = null;

  console.log(

    '[MASTER REFRESH MONITOR STOPPED]'

  );

}

// ==========================================
// MASTER GENERATION PROTECTION
// ==========================================

function validateMasterGeneration(generation) {

  return (

    Number.isInteger(generation) &&

    generation === MASTER_ENGINE.generation &&

    !MASTER_ENGINE.loading &&

    !REFRESH_ENGINE.running &&

    isInstrumentMasterReady()

  );

}

// ==========================================
// REFRESH DASHBOARD STATUS
// ==========================================

function getInstrumentRefreshStatus() {

  return {

    running: REFRESH_ENGINE.running,

    lastCheck: REFRESH_ENGINE.lastCheck,

    lastSuccess: REFRESH_ENGINE.lastSuccess,

    lastFailure: REFRESH_ENGINE.lastFailure,

    refreshCount: REFRESH_ENGINE.refreshCount,

    failureCount: REFRESH_ENGINE.failureCount,

    pendingReason: REFRESH_ENGINE.pendingReason,

    lastExpiryRefresh:

      REFRESH_ENGINE.lastExpiryRefresh,

    masterDate: MASTER_ENGINE.masterDate,

    generation: MASTER_ENGINE.generation,

    expiredInstruments: hasExpiredInstruments(),

    nextRetryAt: MASTER_ENGINE.nextRetryAt,

    ready: isInstrumentMasterReady()

  };

}

// ==========================================
// PART 3C CONFIGURATION LOGS
// ==========================================

console.log('[V17 DAILY MASTER REFRESH READY]');

console.log('[AUTOMATIC EXPIRY UPDATE READY]');

console.log('[MASTER GENERATION PROTECTION READY]');

console.log('[ACTIVE SCAN REFRESH PROTECTION]');

console.log('[REMOVED INSTRUMENT CACHE CLEANUP]');

console.log('[EXPIRED INSTRUMENT SIGNAL BLOCK]');

console.log('[MASTER REFRESH RETRY READY]');

// ==========================================
// END OF PART 3C
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 3D-1 - ADVANCED CANDLE ENGINE
// ==========================================

const CANDLE_MS = 5 * 60 * 1000;

const CANDLE_ENGINE = {

  pending: new Map(),

  stats: {

    requests: 0,

    cacheHits: 0,

    retries: 0,

    invalidCandles: 0,

    staleCandles: 0,

    missingCandles: 0,

    futureMismatches: 0

  }

};

// ==========================================
// EXPECTED COMPLETED CANDLE
// ==========================================

function expectedCompletedCandle(

  now = Date.now()

) {

  const clock = getISTClock(new Date(now));

  if (

    clock.weekday === 'Sat' ||

    clock.weekday === 'Sun'

  ) {

    return null;

  }

  const marketOpen = Date.parse(

    `${clock.date}T09:15:00+05:30`

  );

  const marketClose = Date.parse(

    `${clock.date}T15:30:00+05:30`

  );

  if (now < marketOpen + CANDLE_MS) {

    return null;

  }

  const effectiveTime = Math.min(

    now,

    marketClose

  );

  return (

    Math.floor(effectiveTime / CANDLE_MS) *

    CANDLE_MS -

    CANDLE_MS

  );

}

// ==========================================
// NORMAL MARKET SESSION VALIDATION
// ==========================================

function isRegularSessionCandle(time) {

  const clock = getISTClock(new Date(time));

  return (

    clock.weekday !== 'Sat' &&

    clock.weekday !== 'Sun' &&

    clock.totalMinutes >= 555 &&

    clock.totalMinutes < 930

  );

}

// ==========================================
// SINGLE CANDLE VALIDATION
// ==========================================

function normalizeSingleCandle(

  row,

  now = Date.now()

) {

  if (!Array.isArray(row)) return null;

  const time = Date.parse(row[0]);

  if (

    !Number.isFinite(time) ||

    time % CANDLE_MS !== 0 ||

    time + CANDLE_MS > now ||

    !isRegularSessionCandle(time)

  ) {

    return null;

  }

  const open = safeNumber(row[1]);

  const high = safeNumber(row[2]);

  const low = safeNumber(row[3]);

  const close = safeNumber(row[4]);

  const volume = safeNumber(row[5]);

  const oi = safeNumber(row[6]);

  if (

    ![open, high, low, close]

      .every(Number.isFinite)

  ) {

    return null;

  }

  if (

    open <= 0 ||

    high <= 0 ||

    low <= 0 ||

    close <= 0 ||

    high < low ||

    high < open ||

    high < close ||

    low > open ||

    low > close

  ) {

    return null;

  }

  return {

    time: new Date(time).toISOString(),

    timestamp: time,

    open,

    high,

    low,

    close,

    volume:

      volume !== null && volume >= 0

        ? volume

        : null,

    oi:

      oi !== null && oi >= 0

        ? oi

        : null,

    completed: true,

    source: 'UPSTOX'

  };

}

// ==========================================
// NORMALIZE AND DEDUPLICATE CANDLES
// ==========================================

function normalizeCandles(

  rows,

  now = Date.now()

) {

  if (!Array.isArray(rows)) {

    return [];

  }

  const unique = new Map();

  for (const row of rows) {

    const candle = normalizeSingleCandle(

      row,

      now

    );

    if (!candle) {

      CANDLE_ENGINE.stats.invalidCandles++;

      continue;

    }

    unique.set(

      candle.timestamp,

      candle

    );

  }

  return [...unique.values()]

    .sort((a, b) =>

      a.timestamp - b.timestamp

    )

    .slice(-CONFIG.MAX_CANDLES);

}

// ==========================================
// HISTORICAL DATE HELPER
// ==========================================

function previousDate(days = 1) {

  return istDate(

    new Date(

      Date.now() - days * 86400000

    )

  );

}

// ==========================================
// HISTORICAL 5 MINUTE CACHE
// ==========================================

async function getHistoricalCandles(

  instrumentKey

) {

  if (

    typeof instrumentKey !== 'string' ||

    !instrumentKey.includes('|')

  ) {

    throw new Error('INVALID INSTRUMENT KEY');

  }

  const today = istDate();

  const cached = getLimitedCache(

    state.historicalCache,

    instrumentKey

  );

  if (

    cached?.date === today &&

    cached.generation ===

      MASTER_ENGINE.generation

  ) {

    CANDLE_ENGINE.stats.cacheHits++;

    return cached.candles;

  }

  const key = encodeURIComponent(

    instrumentKey

  );

  const generation = MASTER_ENGINE.generation;

  const from = previousDate(25);

  const to = previousDate(1);

  const response = await api(

    `/v3/historical-candle/${key}/minutes/5/${to}/${from}`

  );

  if (

    !Array.isArray(response.data?.candles)

  ) {

    throw new Error(

      'HISTORICAL CANDLE DATA MISSING'

    );

  }

  const candles = normalizeCandles(

    response.data.candles.filter(row =>

      Array.isArray(row) &&

      Number.isFinite(Date.parse(row[0])) &&

      istDate(new Date(row[0])) < today

    )

  );

  if (candles.length < 30) {

    throw new Error(

      'INSUFFICIENT HISTORICAL CANDLES'

    );

  }

  if (

    generation !== MASTER_ENGINE.generation ||

    today !== istDate()

  ) {

    throw new Error(

      'MASTER OR SESSION CHANGED'

    );

  }

  setLimitedCache(

    state.historicalCache,

    instrumentKey,

    {

      date: today,

      generation,

      candles

    },

    CONFIG.MAX_HISTORY_CACHE

  );

  return candles;

}

// ==========================================
// MERGE HISTORICAL AND LIVE CANDLES
// ==========================================

function mergeCandles(historical, intraday) {

  const unique = new Map();

  for (const candle of historical) {

    unique.set(

      candle.timestamp,

      candle

    );

  }

  for (const candle of intraday) {

    unique.set(

      candle.timestamp,

      candle

    );

  }

  return [...unique.values()]

    .sort((a, b) =>

      a.timestamp - b.timestamp

    )

    .slice(-CONFIG.MAX_CANDLES);

}

// ==========================================
// LIVE INTRADAY CANDLE RETRY
// ==========================================

async function getIntradayWithRetry(

  instrumentKey,

  historical = [],

  expected = expectedCompletedCandle()

) {

  if (expected === null) {

    throw new Error(

      'COMPLETED MARKET CANDLE NOT AVAILABLE'

    );

  }

  const key = encodeURIComponent(

    instrumentKey

  );

  for (

    let attempt = 0;

    attempt <= CONFIG.CANDLE_RETRY_COUNT;

    attempt++

  ) {

    if (state.shuttingDown) {

      throw new Error('SERVER_SHUTTING_DOWN');

    }

    if (

      expected !== expectedCompletedCandle()

    ) {

      throw new Error('CANDLE_WINDOW_CHANGED');

    }

    const response = await api(

      `/v3/historical-candle/intraday/${key}/minutes/5`

    );

    if (

      !Array.isArray(response.data?.candles)

    ) {

      throw new Error(

        'INVALID INTRADAY CANDLE DATA'

      );

    }

    const intraday = normalizeCandles(

      response.data.candles

    );

    const merged = mergeCandles(

      historical,

      intraday

    ).filter(candle =>

      candle.timestamp <= expected

    );

    const latest = merged.at(-1);

    if (

      latest &&

      latest.timestamp === expected &&

      expected === expectedCompletedCandle()

    ) {

      return merged;

    }

    if (

      attempt < CONFIG.CANDLE_RETRY_COUNT

    ) {

      CANDLE_ENGINE.stats.retries++;

      console.warn(

        '[V17 CANDLE DELAY RETRY]',

        instrumentKey,

        attempt + 1

      );

      await sleep(

        CONFIG.CANDLE_RETRY_DELAY_MS *

        (attempt + 1)

      );

    }

  }

  CANDLE_ENGINE.stats.staleCandles++;

  throw new Error(

    'LATEST COMPLETED CANDLE MISSING'

  );

}

// ==========================================
// MAIN 5 MINUTE CANDLE FUNCTION
// ==========================================

async function getCandles(

  instrumentKey,

  expected = expectedCompletedCandle()

) {

  if (expected === null) {

    throw new Error('NO COMPLETED CANDLE');

  }

  const generation = MASTER_ENGINE.generation;

  const requestKey =

    `${instrumentKey}:${expected}:${generation}`;

  const existing =

    CANDLE_ENGINE.pending.get(requestKey);

  if (existing) return existing;

  if (CANDLE_ENGINE.pending.size >= 100) {

    throw new Error('CANDLE REQUEST LIMIT');

  }

  const request = (async () => {

    CANDLE_ENGINE.stats.requests++;

    const historical =

      await getHistoricalCandles(instrumentKey);

    const candles = await getIntradayWithRetry(

      instrumentKey,

      historical,

      expected

    );

    if (!validateMasterGeneration(generation)) {

      throw new Error('MASTER GENERATION CHANGED');

    }

    return candles;

  })();

  CANDLE_ENGINE.pending.set(

    requestKey,

    request

  );

  try {

    return await request;

  } finally {

    CANDLE_ENGINE.pending.delete(requestKey);

  }

}

// ==========================================
// COMPLETED CANDLE FRESHNESS
// ==========================================

function isFreshCandle(

  candle,

  now = Date.now()

) {

  if (!candle?.completed) return false;

  const timestamp = candle.timestamp;

  const expected = expectedCompletedCandle(now);

  const age = now - (

    timestamp + CANDLE_MS

  );

  return (

    expected !== null &&

    Number.isFinite(timestamp) &&

    timestamp === expected &&

    istDate(new Date(timestamp)) ===

      istDate(new Date(now)) &&

    age >= 0 &&

    age < CANDLE_MS

  );

}

// ==========================================
// PART 3D-1 CONFIGURATION LOGS
// ==========================================

console.log('[V17 5 MINUTE CANDLE ENGINE READY]');

console.log('[HISTORICAL CANDLE CACHE READY]');

console.log('[COMPLETED CANDLE ONLY]');

console.log('[RUNNING CANDLE REJECTION READY]');

console.log('[OHLC VALIDATION READY]');

console.log('[CANDLE DELAY RETRY READY]');

console.log('[CANDLE REQUEST DEDUPLICATION]');

console.log('[STALE CANDLE REJECTION READY]');

// ==========================================
// END OF PART 3D-1
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 3D-2 - FUTURES AND DAILY TREND ENGINE
// ==========================================

// ==========================================
// INDEX SPOT + FUTURES CANDLE MATCHING
// ==========================================

async function getIndexCandles(

  item,

  expected = expectedCompletedCandle()

) {

  const spotKey =

    item.instrument_key ||

    item.instrumentKey;

  const futureKey = getIndexFutureKey(item);

  if (!spotKey || !futureKey) {

    throw new Error(

      'INDEX SPOT OR FUTURE KEY MISSING'

    );

  }

  if (!isAllowedIndex(spotKey)) {

    throw new Error('INDEX NOT ALLOWED');

  }

  const [spotCandles, futureCandles] =

    await scanContext.run(

      'INDEX',

      () => Promise.all([

        getCandles(spotKey, expected),

        getCandles(futureKey, expected)

      ])

    );

  const futureMap = new Map(

    futureCandles.map(candle => [

      candle.timestamp,

      candle

    ])

  );

  const merged = spotCandles.map(spot => {

    const future = futureMap.get(

      spot.timestamp

    );

    return {

      ...spot,

      volume: future?.volume ?? null,

      oi: future?.oi ?? null,

      futureOpen: future?.open ?? null,

      futureHigh: future?.high ?? null,

      futureLow: future?.low ?? null,

      futureClose: future?.close ?? null,

      futureVolume: future?.volume ?? null,

      futureOI: future?.oi ?? null,

      futureMatched: Boolean(future),

      futureKey,

      marketType: 'INDEX'

    };

  });

  const latest = merged.at(-1);

  if (

    !latest ||

    !latest.futureMatched

  ) {

    CANDLE_ENGINE.stats.futureMismatches++;

    throw new Error(

      'INDEX FUTURES CANDLE MISMATCH'

    );

  }

  return merged;

}

// ==========================================
// NSE F&O STOCK FUTURES CANDLES
// ==========================================

async function getStockCandles(

  item,

  expected = expectedCompletedCandle()

) {

  if (

    item.segment !== 'NSE_FO' ||

    item.underlying_type !== 'EQUITY'

  ) {

    throw new Error(

      'STOCK OUTSIDE NSE F&O UNIVERSE'

    );

  }

  const future = getFutureByUnderlying(

    item.underlying_key

  );

  if (!future) {

    throw new Error(

      'STOCK FUTURE NOT AVAILABLE'

    );

  }

  const candles = await scanContext.run(

    'STOCK',

    () => getCandles(

      future.instrument_key,

      expected

    )

  );

  return candles.map(candle => ({

    ...candle,

    futureOpen: candle.open,

    futureHigh: candle.high,

    futureLow: candle.low,

    futureClose: candle.close,

    futureVolume: candle.volume,

    futureOI: candle.oi,

    futureMatched: true,

    futureKey: future.instrument_key,

    marketType: 'STOCK'

  }));

}

// ==========================================
// STOCK DAILY CANDLE VALIDATION
// ==========================================

function normalizeDailyCandles(rows) {

  const unique = new Map();

  const today = istDate();

  for (const row of rows || []) {

    if (!Array.isArray(row)) continue;

    const timestamp = Date.parse(row[0]);

    if (!Number.isFinite(timestamp)) {

      continue;

    }

    const date = istDate(

      new Date(timestamp)

    );

    if (date >= today) continue;

    const open = safeNumber(row[1]);

    const high = safeNumber(row[2]);

    const low = safeNumber(row[3]);

    const close = safeNumber(row[4]);

    const volume = safeNumber(row[5]);

    if (

      ![open, high, low, close]

        .every(Number.isFinite) ||

      low <= 0 ||

      open <= 0 ||

      close <= 0 ||

      high < Math.max(open, close, low) ||

      low > Math.min(open, close)

    ) {

      continue;

    }

    unique.set(date, {

      date,

      time: row[0],

      timestamp,

      open,

      high,

      low,

      close,

      volume:

        volume !== null && volume >= 0

          ? volume

          : null,

      completed: true,

      source: 'UPSTOX'

    });

  }

  return [...unique.values()]

    .sort((a, b) =>

      a.timestamp - b.timestamp

    )

    .slice(-150);

}

// ==========================================
// STOCK DAILY TREND DATA
// ==========================================

async function getDailyCandles(instrumentKey) {

  // Only underlying keys belonging to
  // the current NSE F&O stock universe.

  const allowed = state.stocks.some(

    stock =>

      stock.underlying_key === instrumentKey

  );

  if (!allowed) {

    throw new Error(

      'DAILY TREND INSTRUMENT NOT ALLOWED'

    );

  }

  const today = istDate();

  const generation = MASTER_ENGINE.generation;

  const cached = getLimitedCache(

    state.dailyCache,

    instrumentKey

  );

  if (

    cached?.date === today &&

    cached.generation === generation

  ) {

    return cached.candles;

  }

  const key = encodeURIComponent(

    instrumentKey

  );

  const from = previousDate(150);

  const to = previousDate(1);

  const response = await api(

    `/v3/historical-candle/${key}/days/1/${to}/${from}`,

    'STOCK'

  );

  if (

    !Array.isArray(response.data?.candles)

  ) {

    throw new Error(

      'STOCK DAILY DATA MISSING'

    );

  }

  const candles = normalizeDailyCandles(

    response.data.candles

  );

  if (candles.length < 30) {

    throw new Error(

      'INSUFFICIENT DAILY TREND DATA'

    );

  }

  if (

    generation !== MASTER_ENGINE.generation ||

    today !== istDate()

  ) {

    throw new Error(

      'DAILY TREND SESSION CHANGED'

    );

  }

  setLimitedCache(

    state.dailyCache,

    instrumentKey,

    {

      date: today,

      generation,

      candles

    },

    CONFIG.MAX_DAILY_CACHE

  );

  return candles;

}

// ==========================================
// FUTURES DATA VALIDATION
// ==========================================

function hasValidFuturesData(candle) {

  return Boolean(

    candle &&

    candle.futureMatched &&

    Number.isFinite(candle.futureClose) &&

    candle.futureClose > 0 &&

    Number.isFinite(candle.oi) &&

    candle.oi > 0 &&

    Number.isFinite(candle.volume) &&

    candle.volume >= 0

  );

}

// ==========================================
// CANDLE SEQUENCE VALIDATION
// ==========================================

function validateCandleSequence(

  candles,

  isIndex = false

) {

  const reject = reason => ({

    valid: false,

    reason

  });

  if (

    !Array.isArray(candles) ||

    candles.length < 30

  ) {

    return reject('INSUFFICIENT_CANDLES');

  }

  const latest = candles.at(-1);

  const previous = candles.at(-2);

  if (!isFreshCandle(latest)) {

    return reject('STALE_CANDLE');

  }

  const today = istDate();

  const previousDay = istDate(

    new Date(previous.timestamp)

  );

  const firstCandle =

    latest.timestamp === Date.parse(

      `${today}T09:15:00+05:30`

    );

  if (firstCandle) {

    const previousSessionClose =

      Date.parse(

        `${previousDay}T15:25:00+05:30`

      );

    if (

      previousDay >= today ||

      previous.timestamp !==

        previousSessionClose

    ) {

      return reject(

        'PREVIOUS_SESSION_CLOSE_MISSING'

      );

    }

  } else {

    if (

      previousDay !== today ||

      latest.timestamp -

        previous.timestamp !== CANDLE_MS

    ) {

      CANDLE_ENGINE.stats.missingCandles++;

      return reject('CANDLE_GAP');

    }

  }

  // Validate all available candles from
  // today's opening candle to latest candle.

  const sessionCandles = candles.filter(c =>

    istDate(new Date(c.timestamp)) === today

  );

  const openingTime = Date.parse(

    `${today}T09:15:00+05:30`

  );

  if (

    sessionCandles[0]?.timestamp !==

    openingTime

  ) {

    return reject('OPENING_CANDLE_MISSING');

  }

  for (

    let i = 1;

    i < sessionCandles.length;

    i++

  ) {

    if (

      sessionCandles[i].timestamp -

      sessionCandles[i - 1].timestamp !==

      CANDLE_MS

    ) {

      return reject('SESSION_CANDLE_GAP');

    }

  }

  if (

    !hasValidFuturesData(latest) ||

    !hasValidFuturesData(previous)

  ) {

    return reject(

      'FUTURES_OI_VOLUME_PRICE_MISSING'

    );

  }

  if (

    latest.futureKey !== previous.futureKey

  ) {

    return reject('FUTURES_ROLLOVER_MISMATCH');

  }

  if (latest.volume <= 0) {

    return reject('NO_FUTURES_VOLUME');

  }

  return {

    valid: true,

    reason: 'CANDLE_DATA_VALID',

    firstCandle,

    marketType: isIndex ? 'INDEX' : 'STOCK',

    candleTime: latest.time,

    futuresKey: latest.futureKey,

    price: latest.close,

    futuresPrice: latest.futureClose,

    volume: latest.volume,

    oi: latest.oi

  };

}

// ==========================================
// FUTURES OI PATTERN ENGINE
// ==========================================

function calculateFuturesOIPattern(candles) {

  const latest = candles?.at(-1);

  const previous = candles?.at(-2);

  if (

    !hasValidFuturesData(latest) ||

    !hasValidFuturesData(previous) ||

    latest.futureKey !== previous.futureKey

  ) {

    return {

      valid: false,

      pattern: 'WAIT',

      reason: 'FUTURES_DATA_MISSING'

    };

  }

  const priceChange =

    latest.futureClose -

    previous.futureClose;

  const oiChange =

    latest.oi - previous.oi;

  const priceChangePercent = percentChange(

    latest.futureClose,

    previous.futureClose

  );

  const oiChangePercent = percentChange(

    latest.oi,

    previous.oi

  );

  let pattern = 'NEUTRAL';

  let direction = 'WAIT';

  if (priceChange > 0 && oiChange > 0) {

    pattern = 'LONG_BUILDUP';

    direction = 'BULLISH';

  } else if (

    priceChange < 0 && oiChange > 0

  ) {

    pattern = 'SHORT_BUILDUP';

    direction = 'BEARISH';

  } else if (

    priceChange < 0 && oiChange < 0

  ) {

    pattern = 'LONG_UNWINDING';

    direction = 'BEARISH';

  } else if (

    priceChange > 0 && oiChange < 0

  ) {

    pattern = 'SHORT_COVERING';

    direction = 'BULLISH';

  }

  return {

    valid: true,

    pattern,

    direction,

    futuresPrice: latest.futureClose,

    previousFuturesPrice:

      previous.futureClose,

    oi: latest.oi,

    previousOI: previous.oi,

    oiChange,

    oiChangePercent,

    priceChange,

    priceChangePercent,

    oiIncrease: oiChange > 0,

    oiDecrease: oiChange < 0,

    strongOI:

      Math.abs(oiChangePercent) >=

      CONFIG.MIN_OI_CHANGE_PERCENT,

    candleTime: latest.time,

    source: 'UPSTOX'

  };

}

// ==========================================
// RELATIVE VOLUME ENGINE
// ==========================================

function calculateRelativeVolume(candles) {

  if (

    !Array.isArray(candles) ||

    candles.length < CONFIG.VOLUME_PERIOD + 1

  ) {

    return {

      valid: false,

      reason: 'VOLUME_HISTORY_MISSING'

    };

  }

  const latest = candles.at(-1);

  const history = candles.slice(

    -(CONFIG.VOLUME_PERIOD + 1),

    -1

  );

  const volumes = history.map(c => c.volume);

  if (

    !volumes.every(v =>

      Number.isFinite(v) && v >= 0

    ) ||

    !Number.isFinite(latest.volume) ||

    latest.volume <= 0

  ) {

    return {

      valid: false,

      reason: 'INVALID_VOLUME_DATA'

    };

  }

  const averageVolume = volumes.reduce(

    (sum, value) => sum + value,

    0

  ) / volumes.length;

  if (averageVolume <= 0) {

    return {

      valid: false,

      reason: 'AVERAGE_VOLUME_ZERO'

    };

  }

  const ratio = latest.volume / averageVolume;

  return {

    valid: true,

    currentVolume: latest.volume,

    averageVolume,

    ratio,

    passed:

      ratio >= CONFIG.VOLUME_MULTIPLIER,

    requiredRatio: CONFIG.VOLUME_MULTIPLIER,

    source: 'UPSTOX'

  };

}

// ==========================================
// UNIFIED SCANNER DATA ENGINE
// ==========================================

async function getScannerMarketData(

  item,

  marketType

) {

  if (

    marketType !== 'INDEX' &&

    marketType !== 'STOCK'

  ) {

    return {

      valid: false,

      signal: 'WAIT',

      reason: 'INVALID_MARKET_TYPE'

    };

  }

  const permission = validateMasterForScan();

  if (!permission.allowed) {

    return {

      valid: false,

      signal: 'WAIT',

      reason: permission.reason

    };

  }

  const generation = permission.generation;

  const expected = expectedCompletedCandle();

  if (expected === null) {

    return {

      valid: false,

      signal: 'WAIT',

      reason: 'COMPLETED_CANDLE_NOT_AVAILABLE'

    };

  }

  const isIndex = marketType === 'INDEX';

  try {

    const candles = isIndex

      ? await getIndexCandles(item, expected)

      : await getStockCandles(item, expected);

    const validation = validateCandleSequence(

      candles,

      isIndex

    );

    if (!validation.valid) {

      return {

        valid: false,

        signal: 'WAIT',

        reason: validation.reason

      };

    }

    const oiPattern =

      calculateFuturesOIPattern(candles);

    const relativeVolume =

      calculateRelativeVolume(candles);

    if (

      !oiPattern.valid ||

      !relativeVolume.valid

    ) {

      return {

        valid: false,

        signal: 'WAIT',

        reason:

          oiPattern.reason ||

          relativeVolume.reason

      };

    }

    const dailyCandles = isIndex

      ? null

      : await getDailyCandles(

          item.underlying_key

        );

    if (

      !validateMasterGeneration(generation) ||

      expected !== expectedCompletedCandle() ||

      !isFreshCandle(candles.at(-1))

    ) {

      return {

        valid: false,

        signal: 'WAIT',

        reason: 'DATA_CHANGED_DURING_SCAN'

      };

    }

    return {

      valid: true,

      source: 'UPSTOX',

      marketType,

      symbol:

        item.symbol ||

        item.underlying_symbol ||

        item.trading_symbol,

      candles,

      dailyCandles,

      oiPattern,

      relativeVolume,

      validation,

      generation,

      candleTime: candles.at(-1).time,

      fetchedAt: Date.now()

    };

  } catch (error) {

    logError('SCANNER_MARKET_DATA', error);

    return {

      valid: false,

      signal: 'WAIT',

      reason: error.message

    };

  }

}

// ==========================================
// CANDLE DASHBOARD STATUS
// ==========================================

function getCandleEngineStatus() {

  const expected = expectedCompletedCandle();

  return {

    source: 'UPSTOX',

    timeframe: '5 MINUTE',

    completedCandleOnly: true,

    expectedCandleTime:

      expected === null

        ? null

        : new Date(expected).toISOString(),

    pendingRequests:

      CANDLE_ENGINE.pending.size,

    historicalCache:

      state.historicalCache.size,

    dailyCache:

      state.dailyCache.size,

    ...CANDLE_ENGINE.stats

  };

}

// ==========================================
// PART 3D-2 CONFIGURATION LOGS
// ==========================================

console.log('[V17 INDEX SPOT FUTURES MATCHING]');

console.log('[NSE F&O 5 MINUTE CANDLES READY]');

console.log('[STOCK DAILY TREND DATA READY]');

console.log('[FUTURES OI VALIDATION READY]');

console.log('[FUTURES VOLUME VALIDATION READY]');

console.log('[LONG BUILDUP DETECTION READY]');

console.log('[SHORT BUILDUP DETECTION READY]');

console.log('[LONG UNWINDING DETECTION READY]');

console.log('[SHORT COVERING DETECTION READY]');

console.log('[OI INCREASE NOT MANDATORY]');

console.log('[RELATIVE VOLUME ENGINE READY]');

console.log('[VOLUME 1.5X CONFIRMATION READY]');

console.log('[OPENING CANDLE VALIDATION READY]');

console.log('[CANDLE GAP PROTECTION READY]');

console.log('[FUTURES ROLLOVER PROTECTION READY]');

console.log('[MISSING CRITICAL DATA = WAIT]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[NO FAKE SIGNALS]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ==========================================
// END OF PART 3D-2
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 4A - GLOBAL MARKET INTELLIGENCE
// ==========================================

const GLOBAL_ENGINE = {

  running: false,

  lastScan: null,

  scanCount: 0,

  availableCount: 0,

  unavailableCount: 0,

  instruments: new Map(),

  data: new Map(),

  fiiDii: null

};

// ==========================================
// GLOBAL MARKET CONFIGURATION
// ==========================================

const GLOBAL_MARKETS = Object.freeze([

  {
    symbol: 'GIFT_NIFTY',
    name: 'GIFT NIFTY',
    group: 'GLOBAL',
    env: 'GIFT_NIFTY_KEY'
  },

  {
    symbol: 'DOW_JONES',
    name: 'Dow Jones',
    group: 'US',
    env: 'DOW_JONES_KEY'
  },

  {
    symbol: 'NASDAQ',
    name: 'NASDAQ',
    group: 'US',
    env: 'NASDAQ_KEY'
  },

  {
    symbol: 'SP500',
    name: 'S&P 500',
    group: 'US',
    env: 'SP500_KEY'
  },

  {
    symbol: 'NIKKEI',
    name: 'Nikkei 225',
    group: 'ASIA',
    env: 'NIKKEI_KEY'
  },

  {
    symbol: 'HANG_SENG',
    name: 'Hang Seng',
    group: 'ASIA',
    env: 'HANG_SENG_KEY'
  },

  {
    symbol: 'KOSPI',
    name: 'KOSPI',
    group: 'ASIA',
    env: 'KOSPI_KEY'
  },

  {
    symbol: 'SHANGHAI',
    name: 'Shanghai Composite',
    group: 'ASIA',
    env: 'SHANGHAI_KEY'
  },

  {
    symbol: 'FTSE',
    name: 'FTSE 100',
    group: 'EUROPE',
    env: 'FTSE_KEY'
  },

  {
    symbol: 'DAX',
    name: 'DAX',
    group: 'EUROPE',
    env: 'DAX_KEY'
  },

  {
    symbol: 'CAC40',
    name: 'CAC 40',
    group: 'EUROPE',
    env: 'CAC40_KEY'
  },

  {
    symbol: 'CRUDE_OIL',
    name: 'Crude Oil',
    group: 'COMMODITY',
    env: 'CRUDE_OIL_KEY'
  },

  {
    symbol: 'USD_INR',
    name: 'USD INR',
    group: 'CURRENCY',
    env: 'USD_INR_KEY'
  },

  {
    symbol: 'INDIA_VIX',
    name: 'India VIX',
    group: 'VOLATILITY',
    env: 'INDIA_VIX_KEY'
  }

]);

// ==========================================
// GLOBAL MARKET KEY VALIDATION
// ==========================================

function initializeGlobalInstruments() {

  GLOBAL_ENGINE.instruments.clear();

  for (const item of GLOBAL_MARKETS) {

    const key = process.env[item.env]?.trim();

    if (

      !key ||

      !/^[A-Z_]+\|[^,|\r\n]+$/.test(key)

    ) {

      continue;

    }

    GLOBAL_ENGINE.instruments.set(

      item.symbol,

      key

    );

  }

  console.log(

    '[GLOBAL MARKET KEYS CONFIGURED]',

    GLOBAL_ENGINE.instruments.size

  );

}

// ==========================================
// UNAVAILABLE DATA OBJECT
// ==========================================

function unavailableGlobalData(item, reason) {

  return {

    symbol: item.symbol,

    name: item.name,

    group: item.group,

    status: 'DATA_UNAVAILABLE',

    price: null,

    previousClose: null,

    change: null,

    changePercent: null,

    direction: 'UNKNOWN',

    reason,

    source: null,

    updatedAt: null

  };

}

// ==========================================
// MARKET TIMESTAMP VALIDATION
// ==========================================

function parseMarketTimestamp(value) {

  if (value === null || value === undefined) {

    return null;

  }

  let timestamp;

  if (

    typeof value === 'number' ||

    /^\d{10,13}$/.test(String(value))

  ) {

    timestamp = Number(value);

    if (timestamp < 1000000000000) {

      timestamp *= 1000;

    }

  } else {

    timestamp = Date.parse(value);

  }

  if (

    !Number.isFinite(timestamp) ||

    timestamp <= 0 ||

    timestamp > Date.now() + 5000

  ) {

    return null;

  }

  return timestamp;

}

// ==========================================
// GLOBAL MARKET QUOTE NORMALIZATION
// ==========================================

function normalizeGlobalQuote(item, quote) {

  if (!quote) {

    return unavailableGlobalData(

      item,

      'UPSTOX_QUOTE_NOT_AVAILABLE'

    );

  }

  const price = safeNumber(quote.last_price);

  const previousClose = safeNumber(

    quote.ohlc?.close

  );

  const timestamp = parseMarketTimestamp(

    quote.timestamp

  );

  const lastTradeTime = parseMarketTimestamp(

    quote.last_trade_time

  );

  if (

    price === null ||

    price <= 0 ||

    previousClose === null ||

    previousClose <= 0

  ) {

    return unavailableGlobalData(

      item,

      'PRICE_OR_PREVIOUS_CLOSE_MISSING'

    );

  }

  const change = price - previousClose;

  const changePercent = percentChange(

    price,

    previousClose

  );

  const age = timestamp === null

    ? null

    : Date.now() - timestamp;

  let status = 'REFERENCE_QUOTE';

  if (timestamp === null) {

    status = 'TIMESTAMP_UNVERIFIED';

  } else if (

    age >= 0 &&

    age <= CONFIG.QUOTE_MAX_AGE_MS

  ) {

    status = 'RECENT_QUOTE';

  } else if (age > 86400000) {

    status = 'STALE_QUOTE';

  }

  return {

    symbol: item.symbol,

    name: item.name,

    group: item.group,

    status,

    price,

    previousClose,

    change,

    changePercent,

    direction:

      change > 0

        ? 'UP'

        : change < 0

          ? 'DOWN'

          : 'FLAT',

    source: 'UPSTOX',

    updatedAt: timestamp,

    lastTradeTime,

    ageMs: age,

    fetchedAt: Date.now()

  };

}

// ==========================================
// GLOBAL MARKET SCANNER
// ==========================================

async function scanGlobalMarkets() {

  if (

    GLOBAL_ENGINE.running ||

    state.shuttingDown

  ) {

    return false;

  }

  GLOBAL_ENGINE.running = true;

  try {

    initializeGlobalInstruments();

    const keys = [

      ...GLOBAL_ENGINE.instruments.values()

    ];

    const result = keys.length

      ? await getBatchMarketQuotes(

          keys,

          'BACKGROUND'

        )

      : { quotes: new Map() };

    const nextData = new Map();

    let available = 0;

    let unavailable = 0;

    for (const item of GLOBAL_MARKETS) {

      const key = GLOBAL_ENGINE.instruments.get(

        item.symbol

      );

      const data = key

        ? normalizeGlobalQuote(

            item,

            result.quotes.get(key)

          )

        : unavailableGlobalData(

            item,

            'VERIFIED_INSTRUMENT_KEY_REQUIRED'

          );

      nextData.set(item.symbol, data);

      if (data.status === 'DATA_UNAVAILABLE') {

        unavailable++;

      } else {

        available++;

      }

    }

    GLOBAL_ENGINE.data = nextData;

    GLOBAL_ENGINE.availableCount = available;

    GLOBAL_ENGINE.unavailableCount = unavailable;

    GLOBAL_ENGINE.lastScan = Date.now();

    GLOBAL_ENGINE.scanCount++;

    state.globalMarket = {

      status:

        available === 0

          ? 'DATA_UNAVAILABLE'

          : unavailable > 0

            ? 'PARTIAL'

            : 'QUOTES_AVAILABLE',

      updatedAt: Date.now(),

      data: Object.fromEntries(nextData)

    };

    console.log(

      '[V17 GLOBAL MARKET SCAN]',

      JSON.stringify({

        available,

        unavailable,

        status: state.globalMarket.status

      })

    );

    return available > 0;

  } catch (error) {

    logError('GLOBAL_MARKET_SCAN', error);

    GLOBAL_ENGINE.data.clear();

    GLOBAL_ENGINE.availableCount = 0;

    GLOBAL_ENGINE.unavailableCount =

      GLOBAL_MARKETS.length;

    state.globalMarket = {

      status: 'DATA_UNAVAILABLE',

      updatedAt: Date.now(),

      data: {},

      reason: error.message

    };

    return false;

  } finally {

    GLOBAL_ENGINE.running = false;

  }

}

// ==========================================
// GLOBAL MARKET GROUP SUMMARY
// ==========================================

function getGlobalGroupSummary(group) {

  const markets = [

    ...GLOBAL_ENGINE.data.values()

  ].filter(item => item.group === group);

  const usable = markets.filter(item =>

    item.status === 'RECENT_QUOTE' &&

    Number.isFinite(item.updatedAt) &&

    Date.now() - item.updatedAt >= 0 &&

    Date.now() - item.updatedAt <=

      CONFIG.QUOTE_MAX_AGE_MS &&

    Number.isFinite(item.changePercent)

  );

  if (!usable.length) {

    return {

      group,

      status: 'DATA_UNAVAILABLE',

      direction: 'UNKNOWN',

      averageChange: null,

      coverage: 0

    };

  }

  const averageChange = usable.reduce(

    (sum, item) => sum + item.changePercent,

    0

  ) / usable.length;

  return {

    group,

    status:

      usable.length === markets.length

        ? 'COMPLETE'

        : 'PARTIAL',

    direction:

      averageChange > 0.25

        ? 'UP'

        : averageChange < -0.25

          ? 'DOWN'

          : 'MIXED',

    averageChange,

    coverage:

      usable.length / markets.length,

    available: usable.length,

    required: markets.length

  };

}

// ==========================================
// INDIA VIX ANALYSIS
// ==========================================

function getIndiaVixAnalysis() {

  const vix = GLOBAL_ENGINE.data.get(

    'INDIA_VIX'

  );

  if (

    !vix ||

    !Number.isFinite(vix.price) ||

    vix.status !== 'RECENT_QUOTE' ||

    Date.now() - vix.updatedAt >

      CONFIG.QUOTE_MAX_AGE_MS

  ) {

    return {

      status: 'DATA_UNAVAILABLE',

      volatility: 'UNKNOWN',

      value: null

    };

  }

  return {

    status: 'AVAILABLE',

    value: vix.price,

    changePercent: vix.changePercent,

    volatility:

      vix.price >= 25

        ? 'HIGH'

        : vix.price >= 18

          ? 'ELEVATED'

          : 'LOWER',

    direction: vix.direction,

    source: 'UPSTOX'

  };

}

// ==========================================
// FII DII DATA PROTECTION
// ==========================================

function getFiiDiiStatus() {

  // No verified Upstox FII/DII endpoint
  // has been integrated in this version.
  // Never generate synthetic institutional flows.

  return {

    status: 'DATA_UNAVAILABLE',

    fiiBuy: null,

    fiiSell: null,

    fiiNet: null,

    diiBuy: null,

    diiSell: null,

    diiNet: null,

    sessionDate: null,

    source: null,

    reason: 'VERIFIED_DATA_SOURCE_REQUIRED'

  };

}

// ==========================================
// GLOBAL INTELLIGENCE DASHBOARD
// ==========================================

function getGlobalMarketStatus() {

  return {

    ...state.globalMarket,

    running: GLOBAL_ENGINE.running,

    scanCount: GLOBAL_ENGINE.scanCount,

    available: GLOBAL_ENGINE.availableCount,

    unavailable:

      GLOBAL_ENGINE.unavailableCount,

    usMarket: getGlobalGroupSummary('US'),

    asianMarket: getGlobalGroupSummary('ASIA'),

    europeanMarket:

      getGlobalGroupSummary('EUROPE'),

    indiaVix: getIndiaVixAnalysis(),

    fiiDii: getFiiDiiStatus()

  };

}

// ==========================================
// PART 4A CONFIGURATION LOGS
// ==========================================

console.log('[V17 GLOBAL MARKET ENGINE LOADED]');

console.log('[GIFT NIFTY CONFIGURATION READY]');

console.log('[US MARKET CONFIGURATION READY]');

console.log('[ASIAN MARKET CONFIGURATION READY]');

console.log('[EUROPE MARKET CONFIGURATION READY]');

console.log('[CRUDE OIL CONFIGURATION READY]');

console.log('[USD INR CONFIGURATION READY]');

console.log('[INDIA VIX ANALYSIS READY]');

console.log('[GLOBAL QUOTE VALIDATION READY]');

console.log('[FII DII SOURCE VALIDATION REQUIRED]');

console.log('[NO SYNTHETIC MARKET DATA]');

// ==========================================
// END OF PART 4A
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 4B-1 - PRE-MARKET INTELLIGENCE
// ==========================================

const PREMARKET_CONFIG = Object.freeze({

  START_TIME: '09:00',

  END_TIME: '09:15',

  MIN_GAP_PERCENT: 0.50,

  STRONG_GAP_PERCENT: 1.00,

  MIN_DEMAND_SUPPLY_RATIO: 1.50,

  MIN_INDICATIVE_VOLUME: 1,

  MAX_DATA_AGE_MS: 30000,

  MAX_CANDIDATES: 50

});

const PREMARKET_ENGINE = {

  running: false,

  lastScan: null,

  scanCount: 0,

  results: [],

  provider: null,

  availableCount: 0,

  unavailableCount: 0

};

// ==========================================
// PRE-MARKET SESSION VALIDATION
// ==========================================

function isPreMarketSession() {

  const clock = getISTClock();

  return (

    clock.weekday !== 'Sat' &&

    clock.weekday !== 'Sun' &&

    clock.totalMinutes >= 540 &&

    clock.totalMinutes < 555

  );

}

// ==========================================
// VERIFIED PRE-MARKET ADAPTER
// ==========================================

function registerPreMarketProvider(provider) {

  if (typeof provider !== 'function') {

    throw new Error(

      'INVALID PREMARKET PROVIDER'

    );

  }

  PREMARKET_ENGINE.provider = provider;

}

// ==========================================
// PRE-MARKET INSTRUMENT UNIVERSE
// ==========================================

function getPreMarketUniverse() {

  const indexes = state.indexes.map(item => ({

    symbol: item.symbol,

    instrumentKey: item.instrument_key,

    marketType: 'INDEX'

  }));

  const stocks = state.stocks.map(item => ({

    symbol: item.symbol,

    instrumentKey: item.underlying_key,

    marketType: 'STOCK'

  }));

  return [

    ...indexes,

    ...stocks

  ];

}

// ==========================================
// PRE-MARKET UNAVAILABLE DATA
// ==========================================

function unavailablePreMarket(item, reason) {

  return {

    symbol: item.symbol,

    instrumentKey: item.instrumentKey,

    marketType: item.marketType,

    status: 'DATA_UNAVAILABLE',

    signal: 'WAIT',

    indicativePrice: null,

    previousClose: null,

    gapPercent: null,

    gapDirection: 'UNKNOWN',

    demand: null,

    supply: null,

    demandSupplyRatio: null,

    indicativeVolume: null,

    direction: 'UNKNOWN',

    reason,

    source: null

  };

}

// ==========================================
// PRE-MARKET DATA VALIDATION
// ==========================================

function normalizePreMarketData(item, data) {

  if (

    !data ||

    data.source !== 'UPSTOX' ||

    data.instrumentKey !== item.instrumentKey ||

    data.sessionType !== 'PRE_OPEN'

  ) {

    return unavailablePreMarket(

      item,

      'VERIFIED_PREOPEN_DATA_MISSING'

    );

  }

  const timestamp = parseMarketTimestamp(

    data.timestamp

  );

  const age = timestamp === null

    ? null

    : Date.now() - timestamp;

  if (

    timestamp === null ||

    age < 0 ||

    age > PREMARKET_CONFIG.MAX_DATA_AGE_MS ||

    istDate(new Date(timestamp)) !== istDate()

  ) {

    return unavailablePreMarket(

      item,

      'STALE_PREMARKET_DATA'

    );

  }

  const indicativePrice = safeNumber(

    data.indicativePrice

  );

  const previousClose = safeNumber(

    data.previousClose

  );

  const demand = safeNumber(

    data.totalBuyQuantity

  );

  const supply = safeNumber(

    data.totalSellQuantity

  );

  const indicativeVolume = safeNumber(

    data.indicativeMatchedVolume

  );

  if (

    indicativePrice === null ||

    indicativePrice <= 0 ||

    previousClose === null ||

    previousClose <= 0

  ) {

    return unavailablePreMarket(

      item,

      'INDICATIVE_PRICE_MISSING'

    );

  }

  const gapPercent = percentChange(

    indicativePrice,

    previousClose

  );

  const demandSupplyRatio =

    demand !== null &&

    demand >= 0 &&

    supply !== null &&

    supply > 0

      ? demand / supply

      : null;

  return {

    symbol: item.symbol,

    instrumentKey: item.instrumentKey,

    marketType: item.marketType,

    status: 'AVAILABLE',

    indicativePrice,

    previousClose,

    gapPercent,

    demand:

      demand !== null && demand >= 0

        ? demand

        : null,

    supply:

      supply !== null && supply >= 0

        ? supply

        : null,

    demandSupplyRatio,

    indicativeVolume:

      indicativeVolume !== null &&

      indicativeVolume >= 0

        ? indicativeVolume

        : null,

    timestamp,

    source: 'UPSTOX'

  };

}

// ==========================================
// PRE-MARKET GAP CLASSIFICATION
// ==========================================

function classifyPreMarketGap(gapPercent) {

  if (!Number.isFinite(gapPercent)) {

    return 'UNKNOWN';

  }

  if (

    gapPercent >=

    PREMARKET_CONFIG.STRONG_GAP_PERCENT

  ) {

    return 'STRONG_GAP_UP';

  }

  if (

    gapPercent >=

    PREMARKET_CONFIG.MIN_GAP_PERCENT

  ) {

    return 'GAP_UP';

  }

  if (

    gapPercent <=

    -PREMARKET_CONFIG.STRONG_GAP_PERCENT

  ) {

    return 'STRONG_GAP_DOWN';

  }

  if (

    gapPercent <=

    -PREMARKET_CONFIG.MIN_GAP_PERCENT

  ) {

    return 'GAP_DOWN';

  }

  return 'FLAT_OPENING_INDICATION';

}

// ==========================================
// DEMAND SUPPLY ANALYSIS
// ==========================================

function analyzePreMarketDemandSupply(data) {

  const demand = data.demand;

  const supply = data.supply;

  if (

    !Number.isFinite(demand) ||

    !Number.isFinite(supply) ||

    demand <= 0 ||

    supply <= 0

  ) {

    return {

      status: 'DATA_UNAVAILABLE',

      direction: 'UNKNOWN',

      buyRatio: null,

      sellRatio: null

    };

  }

  const buyRatio = demand / supply;

  const sellRatio = supply / demand;

  const required =

    PREMARKET_CONFIG.MIN_DEMAND_SUPPLY_RATIO;

  return {

    status: 'AVAILABLE',

    direction:

      buyRatio >= required

        ? 'BUY_PRESSURE'

        : sellRatio >= required

          ? 'SELL_PRESSURE'

          : 'BALANCED',

    buyRatio,

    sellRatio

  };

}

// ==========================================
// PRE-MARKET VOLUME VALIDATION
// ==========================================

function analyzePreMarketVolume(data) {

  const volume = data.indicativeVolume;

  if (!Number.isFinite(volume)) {

    return {

      status: 'DATA_UNAVAILABLE',

      volume: null,

      passed: false

    };

  }

  return {

    status: 'AVAILABLE',

    volume,

    passed:

      volume >=

      PREMARKET_CONFIG.MIN_INDICATIVE_VOLUME

  };

}

// ==========================================
// PRE-MARKET WATCH CLASSIFICATION
// ==========================================

function evaluatePreMarketCandidate(data) {

  if (data.status !== 'AVAILABLE') {

    return data;

  }

  const gapDirection = classifyPreMarketGap(

    data.gapPercent

  );

  const pressure = analyzePreMarketDemandSupply(

    data

  );

  const volume = analyzePreMarketVolume(data);

  let direction = 'WAIT';

  let reason = 'CONDITIONS_NOT_ALIGNED';

  if (

    pressure.status !== 'AVAILABLE' ||

    volume.status !== 'AVAILABLE'

  ) {

    reason = 'CRITICAL_PREMARKET_DATA_MISSING';

  } else if (

    data.gapPercent >=

      PREMARKET_CONFIG.MIN_GAP_PERCENT &&

    pressure.direction === 'BUY_PRESSURE' &&

    volume.passed

  ) {

    direction = 'BULLISH_WATCH';

    reason = 'GAP_UP_AND_BUY_PRESSURE';

  } else if (

    data.gapPercent <=

      -PREMARKET_CONFIG.MIN_GAP_PERCENT &&

    pressure.direction === 'SELL_PRESSURE' &&

    volume.passed

  ) {

    direction = 'BEARISH_WATCH';

    reason = 'GAP_DOWN_AND_SELL_PRESSURE';

  }

  return {

    ...data,

    gapDirection,

    pressure,

    volume,

    direction,

    reason,

    signal: 'WAIT',

    tradeEntryAllowed: false,

    requiresOpeningConfirmation: true

  };

}

// ==========================================
// PRE-MARKET CANDIDATE RANKING
// ==========================================

function rankPreMarketCandidates(results) {

  return results.filter(item =>

    item.direction === 'BULLISH_WATCH' ||

    item.direction === 'BEARISH_WATCH'

  ).sort((a, b) =>

    Math.abs(b.gapPercent) -

    Math.abs(a.gapPercent)

  ).slice(

    0,

    PREMARKET_CONFIG.MAX_CANDIDATES

  );

}

// ==========================================
// MAIN PRE-MARKET SCANNER
// ==========================================

async function scanPreMarket() {

  if (

    PREMARKET_ENGINE.running ||

    state.shuttingDown ||

    !isPreMarketSession()

  ) {

    return false;

  }

  const permission = validateMasterForScan();

  if (!permission.allowed) {

    state.preMarket = {

      status: 'WAIT',

      reason: permission.reason,

      candidates: [],

      updatedAt: Date.now()

    };

    return false;

  }

  PREMARKET_ENGINE.running = true;

  state.scanLocks.PREMARKET = true;

  try {

    const universe = getPreMarketUniverse();

    const results = [];

    if (!PREMARKET_ENGINE.provider) {

      PREMARKET_ENGINE.results = [];

      PREMARKET_ENGINE.availableCount = 0;

      PREMARKET_ENGINE.unavailableCount =

        universe.length;

      state.preMarket = {

        status: 'DATA_UNAVAILABLE',

        reason: 'VERIFIED_PREOPEN_ADAPTER_REQUIRED',

        candidates: [],

        total: universe.length,

        available: 0,

        unavailable: universe.length,

        updatedAt: Date.now()

      };

      return false;

    }

    const batches = chunkArray(universe, 50);

    for (const batch of batches) {

      if (

        state.shuttingDown ||

        !isPreMarketSession() ||

        !validateMasterGeneration(

          permission.generation

        )

      ) {

        throw new Error(

          'PREMARKET_SCAN_INTERRUPTED'

        );

      }

      let rawData;

      try {

        rawData = await PREMARKET_ENGINE.provider(

          batch.map(item => item.instrumentKey)

        );

      } catch (error) {

        logError('PREMARKET_PROVIDER', error);

        rawData = new Map();

      }

      if (!(rawData instanceof Map)) {

        rawData = new Map();

      }

      for (const item of batch) {

        const data = normalizePreMarketData(

          item,

          rawData.get(item.instrumentKey)

        );

        results.push(

          evaluatePreMarketCandidate(data)

        );

      }

    }

    if (

      !isPreMarketSession() ||

      !validateMasterGeneration(

        permission.generation

      )

    ) {

      throw new Error(

        'PREMARKET_SESSION_CHANGED'

      );

    }

    const candidates = rankPreMarketCandidates(

      results

    );

    const available = results.filter(item =>

      item.status === 'AVAILABLE'

    ).length;

    PREMARKET_ENGINE.results = results;

    PREMARKET_ENGINE.availableCount = available;

    PREMARKET_ENGINE.unavailableCount =

      results.length - available;

    PREMARKET_ENGINE.lastScan = Date.now();

    PREMARKET_ENGINE.scanCount++;

    state.preMarket = {

      status:

        available === 0

          ? 'DATA_UNAVAILABLE'

          : available < results.length

            ? 'PARTIAL_WATCH'

            : 'WATCH_READY',

      total: results.length,

      available,

      unavailable: results.length - available,

      bullishCount: candidates.filter(item =>

        item.direction === 'BULLISH_WATCH'

      ).length,

      bearishCount: candidates.filter(item =>

        item.direction === 'BEARISH_WATCH'

      ).length,

      candidates,

      updatedAt: Date.now(),

      tradeEntryAllowed: false

    };

    console.log(

      '[V17 PREMARKET SCAN COMPLETE]',

      JSON.stringify({

        total: results.length,

        available,

        candidates: candidates.length

      })

    );

    return available > 0;

  } catch (error) {

    logError('PREMARKET_SCAN', error);

    PREMARKET_ENGINE.results = [];

    state.preMarket = {

      status: 'WAIT',

      reason: error.message,

      candidates: [],

      updatedAt: Date.now()

    };

    return false;

  } finally {

    PREMARKET_ENGINE.running = false;

    state.scanLocks.PREMARKET = false;

  }

}

// ==========================================
// PRE-MARKET DASHBOARD STATUS
// ==========================================

function getPreMarketStatus() {

  const now = Date.now();

  const candidates = (

    state.preMarket.candidates || []

  ).map(item => ({

    ...item,

    status:

      isPreMarketSession() &&

      now - item.timestamp <=

        PREMARKET_CONFIG.MAX_DATA_AGE_MS

        ? 'AVAILABLE'

        : 'REFERENCE_ONLY',

    tradeEntryAllowed: false

  }));

  return {

    ...state.preMarket,

    candidates,

    running: PREMARKET_ENGINE.running,

    scanCount: PREMARKET_ENGINE.scanCount,

    providerConfigured:

      Boolean(PREMARKET_ENGINE.provider),

    tradeEntryAllowed: false,

    source: 'UPSTOX'

  };

}

// ==========================================
// PART 4B-1 CONFIGURATION LOGS
// ==========================================

console.log('[V17 PREMARKET ENGINE LOADED]');

console.log('[INDICATIVE PRICE VALIDATION READY]');

console.log('[PREMARKET GAP DETECTION READY]');

console.log('[DEMAND SUPPLY ANALYSIS READY]');

console.log('[INDICATIVE VOLUME VALIDATION READY]');

console.log('[BULLISH WATCH CLASSIFICATION READY]');

console.log('[BEARISH WATCH CLASSIFICATION READY]');

console.log('[PREMARKET ENTRY BLOCK ENABLED]');

console.log('[MISSING DATA = WAIT]');

// ==========================================
// END OF PART 4B-1
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 4B-2 - AUTOMATIC MORNING SCHEDULER
// ==========================================

const MORNING_ENGINE = {

  timer: null,

  running: false,

  sessionDate: null,

  completedJobs: new Set(),

  jobStatus: new Map(),

  newsHandler: null,

  calendarProvider: null,

  lastTick: null,

  lastError: null

};

// ==========================================
// OFFICIAL NEWS ENGINE REGISTRATION
// ==========================================

function registerMorningNewsHandler(handler) {

  if (typeof handler !== 'function') {

    throw new Error('INVALID NEWS HANDLER');

  }

  MORNING_ENGINE.newsHandler = handler;

}

// ==========================================
// EXCHANGE CALENDAR REGISTRATION
// ==========================================

function registerTradingCalendar(provider) {

  if (typeof provider !== 'function') {

    throw new Error('INVALID TRADING CALENDAR');

  }

  MORNING_ENGINE.calendarProvider = provider;

}

// ==========================================
// MORNING SESSION VALIDATION
// ==========================================

async function getMorningSessionStatus() {

  const clock = getISTClock();

  if (

    clock.weekday === 'Sat' ||

    clock.weekday === 'Sun'

  ) {

    return 'CLOSED';

  }

  if (!MORNING_ENGINE.calendarProvider) {

    return 'CALENDAR_UNVERIFIED';

  }

  const session =

    await MORNING_ENGINE.calendarProvider(

      clock.date

    );

  if (session === true) return 'OPEN';

  if (session === false) return 'CLOSED';

  return 'CALENDAR_UNVERIFIED';

}

// ==========================================
// DAILY SCHEDULER RESET
// ==========================================

function resetMorningScheduler() {

  const today = istDate();

  if (MORNING_ENGINE.sessionDate === today) {

    return;

  }

  MORNING_ENGINE.sessionDate = today;

  MORNING_ENGINE.completedJobs.clear();

  MORNING_ENGINE.jobStatus.clear();

  PREMARKET_ENGINE.results = [];

  state.preMarket = {

    status: 'WAIT',

    candidates: [],

    updatedAt: null

  };

  console.log(

    '[V17 MORNING SCHEDULER RESET]',

    today

  );

}

// ==========================================
// SCHEDULE TIME CONVERSION
// ==========================================

function scheduleTimeToMinutes(value) {

  const [hour, minute] =

    String(value).split(':').map(Number);

  if (

    !Number.isInteger(hour) ||

    !Number.isInteger(minute) ||

    hour < 0 ||

    hour > 23 ||

    minute < 0 ||

    minute > 59

  ) {

    throw new Error('INVALID SCHEDULE TIME');

  }

  return hour * 60 + minute;

}

// ==========================================
// SCHEDULE JOB STATUS
// ==========================================

function setMorningJobStatus(

  name,

  status,

  reason = null

) {

  MORNING_ENGINE.jobStatus.set(name, {

    name,

    status,

    reason,

    updatedAt: Date.now()

  });

}

// ==========================================
// RUN SCHEDULED JOB ONCE
// ==========================================

async function runMorningJob(name, handler) {

  if (

    MORNING_ENGINE.completedJobs.has(name) ||

    state.shuttingDown

  ) {

    return false;

  }

  // Once per process per IST day.
  // Persistent job history is added later.

  MORNING_ENGINE.completedJobs.add(name);

  setMorningJobStatus(name, 'RUNNING');

  console.log(

    '[V17 MORNING JOB STARTED]',

    name

  );

  try {

    const success = await handler();

    setMorningJobStatus(

      name,

      success === true

        ? 'COMPLETE'

        : 'WAIT',

      success === true

        ? null

        : 'DATA_OR_DEPENDENCY_UNAVAILABLE'

    );

    return success === true;

  } catch (error) {

    setMorningJobStatus(

      name,

      'FAILED',

      error.message

    );

    logError(`MORNING_${name}`, error);

    return false;

  }

}

// ==========================================
// OFFICIAL NEWS SCHEDULER
// ==========================================

async function runMorningNewsScan() {

  if (!MORNING_ENGINE.newsHandler) {

    state.news = {

      status: 'DATA_UNAVAILABLE',

      reason: 'NEWS_ENGINE_NOT_REGISTERED',

      updatedAt: Date.now(),

      items: []

    };

    return false;

  }

  return MORNING_ENGINE.newsHandler();

}

// ==========================================
// PRE-MARKET WATCH UPDATE
// ==========================================

async function updatePreMarketWatch() {

  if (!isPreMarketSession()) {

    return false;

  }

  return scanPreMarket();

}

// ==========================================
// MORNING JOB DEFINITIONS
// ==========================================

function getMorningJobs() {

  return [

    {

      name: 'GLOBAL_MARKET_SCAN',

      start: CONFIG.GLOBAL_SCAN_TIME,

      end: '08:45',

      handler: scanGlobalMarkets

    },

    {

      name: 'OFFICIAL_NEWS_SCAN',

      start: CONFIG.NEWS_SCAN_TIME,

      end: '09:00',

      handler: runMorningNewsScan

    },

    {

      name: 'PREMARKET_SCAN',

      start: CONFIG.PREMARKET_SCAN_TIME,

      end: '09:10',

      handler: scanPreMarket

    },

    {

      name: 'PREMARKET_WATCH',

      start: CONFIG.PREMARKET_WATCH_TIME,

      end: '09:15',

      handler: updatePreMarketWatch

    }

  ];

}

// ==========================================
// AUTOMATIC MORNING SCHEDULER TICK
// ==========================================

async function morningSchedulerTick() {

  if (

    MORNING_ENGINE.running ||

    state.shuttingDown

  ) {

    return;

  }

  MORNING_ENGINE.running = true;

  try {

    resetMorningScheduler();

    MORNING_ENGINE.lastTick = Date.now();

    const session =

      await getMorningSessionStatus();

    if (session !== 'OPEN') {

      setMorningJobStatus(

        'SESSION',

        'WAIT',

        session

      );

      return;

    }

    for (const job of getMorningJobs()) {

      const clock = getISTClock();

      const start = scheduleTimeToMinutes(

        job.start

      );

      const end = scheduleTimeToMinutes(

        job.end

      );

      if (

        MORNING_ENGINE.completedJobs.has(

          job.name

        )

      ) {

        continue;

      }

      if (clock.totalMinutes >= end) {

        MORNING_ENGINE.completedJobs.add(

          job.name

        );

        setMorningJobStatus(

          job.name,

          'MISSED',

          'SCHEDULE_WINDOW_EXPIRED'

        );

        continue;

      }

      if (

        clock.totalMinutes < start ||

        state.shuttingDown

      ) {

        continue;

      }

      if (

        job.name === 'PREMARKET_SCAN' ||

        job.name === 'PREMARKET_WATCH'

      ) {

        const ready = await ensureDailyMaster();

        if (!ready) {

          setMorningJobStatus(

            job.name,

            'WAIT',

            'MASTER_NOT_READY'

          );

          continue;

        }

        if (

          getISTClock().totalMinutes >= end

        ) {

          continue;

        }

      }

      await runMorningJob(

        job.name,

        job.handler

      );

    }

  } catch (error) {

    MORNING_ENGINE.lastError = error.message;

    logError('MORNING_SCHEDULER', error);

  } finally {

    MORNING_ENGINE.running = false;

  }

}

// ==========================================
// START AUTOMATIC MORNING SCHEDULER
// ==========================================

function startMorningScheduler() {

  if (MORNING_ENGINE.timer) return;

  MORNING_ENGINE.timer = setInterval(

    () => {

      morningSchedulerTick().catch(error => {

        logError(

          'MORNING_SCHEDULER_TICK',

          error

        );

      });

    },

    15000

  );

  MORNING_ENGINE.timer.unref();

  morningSchedulerTick().catch(error => {

    logError('MORNING_STARTUP', error);

  });

  console.log(

    '[V17 MORNING SCHEDULER STARTED]'

  );

}

// ==========================================
// STOP AUTOMATIC MORNING SCHEDULER
// ==========================================

function stopMorningScheduler() {

  if (!MORNING_ENGINE.timer) return;

  clearInterval(MORNING_ENGINE.timer);

  MORNING_ENGINE.timer = null;

  console.log(

    '[V17 MORNING SCHEDULER STOPPED]'

  );

}

// ==========================================
// MORNING DASHBOARD STATUS
// ==========================================

function getMorningSchedulerStatus() {

  return {

    running: MORNING_ENGINE.running,

    enabled: Boolean(MORNING_ENGINE.timer),

    sessionDate: MORNING_ENGINE.sessionDate,

    lastTick: MORNING_ENGINE.lastTick,

    lastError: MORNING_ENGINE.lastError,

    calendarConfigured:

      Boolean(MORNING_ENGINE.calendarProvider),

    newsEngineConfigured:

      Boolean(MORNING_ENGINE.newsHandler),

    preMarketProviderConfigured:

      Boolean(PREMARKET_ENGINE.provider),

    jobs: getMorningJobs().map(job => ({

      name: job.name,

      start: job.start,

      end: job.end,

      status:

        MORNING_ENGINE.jobStatus.get(

          job.name

        )?.status || 'PENDING',

      reason:

        MORNING_ENGINE.jobStatus.get(

          job.name

        )?.reason || null

    }))

  };

}

// ==========================================
// PART 4 FINAL CONFIGURATION LOGS
// ==========================================

console.log('================================');

console.log('[V17 GLOBAL INTELLIGENCE LOADED]');

console.log('[08:30 GLOBAL SCAN CONFIGURED]');

console.log('[08:45 NEWS SCAN CONFIGURED]');

console.log('[09:00 PREMARKET SCAN CONFIGURED]');

console.log('[09:10 PREMARKET WATCH CONFIGURED]');

console.log('[IST SCHEDULER READY]');

console.log('[DUPLICATE JOB PROTECTION READY]');

console.log('[EXCHANGE CALENDAR VALIDATION READY]');

console.log('[PREMARKET GAP ANALYSIS READY]');

console.log('[DEMAND SUPPLY ANALYSIS READY]');

console.log('[MISSING DATA = WAIT]');

console.log('[PREMARKET WATCH ONLY]');

console.log('[NO FAKE MARKET DATA]');

console.log('[AUTO HEDGE DISABLED]');

console.log('[AUTO MARGIN VERIFICATION DISABLED]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

console.log('================================');

// ==========================================
// END OF PART 4B-2
// ==========================================
  
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 5A - OFFICIAL NEWS INTELLIGENCE
// ==========================================

const NEWS_ENGINE = {

  running: false,

  lastScan: null,

  scanCount: 0,

  providers: new Map(),

  seen: new Map(),

  seriousEvents: new Map(),

  sourceStatus: new Map(),

  stats: {

    received: 0,

    accepted: 0,

    duplicate: 0,

    stale: 0,

    rejected: 0

  }

};

const NEWS_CONFIG = Object.freeze({

  MAX_FEED_BYTES: 2097152,

  MAX_ITEMS_PER_SOURCE: 100,

  MAX_HEADLINE_LENGTH: 500,

  MAX_DESCRIPTION_LENGTH: 3000,

  MAX_SEEN_ITEMS: 1000,

  REQUEST_TIMEOUT_MS: 15000,

  DUPLICATE_TTL_MS: 604800000,

  SERIOUS_EVENT_TTL_MS: 86400000

});

// ==========================================
// OFFICIAL SOURCE CONFIGURATION
// ==========================================

const OFFICIAL_NEWS_SOURCES = [

  {
    id: 'RBI',
    category: 'RBI',
    domains: ['rbi.org.in'],
    url: 'https://rbi.org.in/pressreleases_rss.xml'
  },

  {
    id: 'GOVERNMENT',
    category: 'GOVERNMENT',
    domains: ['pib.gov.in', 'pib.nic.in'],
    url: process.env.PIB_RSS_URL || null
  },

  {
    id: 'NSE_CORPORATE',
    category: 'CORPORATE',
    domains: ['nseindia.com', 'nseindia.in'],
    url: process.env.NSE_CORPORATE_RSS_URL || null
  },

  {
    id: 'BSE_CORPORATE',
    category: 'CORPORATE',
    domains: ['bseindia.com'],
    url: process.env.BSE_CORPORATE_RSS_URL || null
  },

  {
    id: 'SEBI',
    category: 'REGULATORY',
    domains: ['sebi.gov.in'],
    url: 'https://www.sebi.gov.in/sebirss.xml'
  },

  {
    id: 'FEDERAL_RESERVE',
    category: 'GLOBAL',
    domains: ['federalreserve.gov'],
    url: process.env.FED_RSS_URL || null
  },

  {
    id: 'ECB',
    category: 'GLOBAL',
    domains: ['ecb.europa.eu'],
    url: process.env.ECB_RSS_URL || null
  }

];

// ==========================================
// OFFICIAL URL VALIDATION
// ==========================================

function isOfficialNewsURL(value, domains) {

  try {

    const url = new URL(value);

    if (

      url.protocol !== 'https:' ||

      url.username ||

      url.password ||

      (url.port && url.port !== '443')

    ) {

      return false;

    }

    return domains.some(domain =>

      url.hostname === domain ||

      url.hostname.endsWith('.' + domain)

    );

  } catch {

    return false;

  }

}

// ==========================================
// LIMITED RESPONSE DOWNLOAD
// ==========================================

async function fetchOfficialNewsFeed(source) {

  if (

    !source.url ||

    !isOfficialNewsURL(

      source.url,

      source.domains

    )

  ) {

    throw new Error('OFFICIAL_FEED_NOT_CONFIGURED');

  }

  const response = await fetch(source.url, {

    redirect: 'error',

    signal: AbortSignal.timeout(

      NEWS_CONFIG.REQUEST_TIMEOUT_MS

    ),

    headers: {

      Accept: 'application/rss+xml, application/xml, text/xml'

    }

  });

  if (!response.ok || !response.body) {

    await response.body?.cancel();

    throw new Error(

      `NEWS_HTTP_${response.status}`

    );

  }

  const reader = response.body.getReader();

  const decoder = new TextDecoder();

  let text = '';

  let bytes = 0;

  try {

    while (true) {

      const { done, value } =

        await reader.read();

      if (done) break;

      bytes += value.byteLength;

      if (

        bytes > NEWS_CONFIG.MAX_FEED_BYTES

      ) {

        throw new Error('NEWS_FEED_SIZE_LIMIT');

      }

      text += decoder.decode(value, {

        stream: true

      });

    }

    text += decoder.decode();

    return text;

  } finally {

    await reader.cancel().catch(() => {});

    reader.releaseLock();

  }

}

// ==========================================
// BASIC RSS TEXT CLEANUP
// ==========================================

function cleanNewsText(value, limit = 3000) {

  return String(value || '')

    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')

    .replace(/<[^>]*>/g, ' ')

    .replace(/&amp;/g, '&')

    .replace(/&quot;/g, '"')

    .replace(/&apos;/g, "'")

    .replace(/&lt;/g, '<')

    .replace(/&gt;/g, '>')

    .replace(/\s+/g, ' ')

    .trim()

    .slice(0, limit);

}

// ==========================================
// RSS FIELD EXTRACTION
// ==========================================

function readRSSField(xml, field) {

  const pattern = new RegExp(

    `<${field}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${field}>`,

    'i'

  );

  return xml.match(pattern)?.[1] || '';

}

// ==========================================
// BASIC RSS PARSER
// ==========================================

function parseOfficialRSS(xml) {

  if (

    typeof xml !== 'string' ||

    !/<rss(?:\s|>)/i.test(xml) ||

    /<!DOCTYPE|<!ENTITY/i.test(xml)

  ) {

    throw new Error('UNSUPPORTED_RSS_FORMAT');

  }

  const items = [];

  const pattern =

    /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi;

  for (const match of xml.matchAll(pattern)) {

    const item = match[1];

    items.push({

      title: cleanNewsText(

        readRSSField(item, 'title'),

        NEWS_CONFIG.MAX_HEADLINE_LENGTH

      ),

      description: cleanNewsText(

        readRSSField(item, 'description'),

        NEWS_CONFIG.MAX_DESCRIPTION_LENGTH

      ),

      url: cleanNewsText(

        readRSSField(item, 'link'),

        2000

      ),

      publishedAt: cleanNewsText(

        readRSSField(item, 'pubDate'),

        100

      ),

      guid: cleanNewsText(

        readRSSField(item, 'guid'),

        500

      )

    });

    if (

      items.length >=

      NEWS_CONFIG.MAX_ITEMS_PER_SOURCE

    ) {

      break;

    }

  }

  return items;

}

// ==========================================
// STRUCTURED NEWS PROVIDER REGISTRATION
// ==========================================

function registerOfficialNewsProvider(

  sourceId,

  provider

) {

  const allowed = OFFICIAL_NEWS_SOURCES.some(

    source => source.id === sourceId

  );

  if (!allowed || typeof provider !== 'function') {

    throw new Error('INVALID_NEWS_PROVIDER');

  }

  NEWS_ENGINE.providers.set(

    sourceId,

    provider

  );

}

// ==========================================
// COMPANY IDENTIFICATION
// ==========================================

function identifyNewsCompany(raw) {

  // Do not guess company names from
  // short ticker words in headlines.

  if (typeof raw.instrumentKey !== 'string') {

    return null;

  }

  const stock = state.stocks.find(item =>

    item.underlying_key === raw.instrumentKey

  );

  if (!stock) return null;

  return {

    symbol: stock.symbol,

    instrumentKey: stock.underlying_key

  };

}

// ==========================================
// NEWS TOPIC DETECTION
// ==========================================

function detectNewsTopics(text) {

  const topics = [];

  const rules = [

    ['RBI_POLICY', /\brepo rate\b|\bmonetary policy\b/i],

    ['INFLATION', /\binflation\b|\bconsumer price index\b/i],

    ['GDP', /\bgdp\b|\bgross domestic product\b/i],

    ['QUARTERLY_RESULTS', /\bquarterly results\b|\bfinancial results\b/i],

    ['ORDER_WIN', /\border win\b|\bcontract awarded\b|\border received\b/i],

    ['EXPANSION', /\bcapacity expansion\b|\bnew plant\b/i],

    ['EXPORT', /\bexport order\b|\bexport contract\b/i],

    ['DEBT', /\bdebt\b|\bborrowings\b/i],

    ['PROMOTER', /\bpromoter\b|\bshareholding\b/i],

    ['CREDIT_RATING', /\bcredit rating\b|\brating downgrade\b/i],

    ['BULK_DEAL', /\bbulk deal\b/i],

    ['BLOCK_DEAL', /\bblock deal\b/i],

    ['REGULATORY', /\bregulatory action\b|\bpenalty\b/i]

  ];

  for (const [topic, pattern] of rules) {

    if (pattern.test(text)) {

      topics.push(topic);

    }

  }

  return topics;

}

// ==========================================
// HEADLINE SENTIMENT ENGINE
// ==========================================

function classifyOfficialNews(title, description) {

  const text = `${title} ${description}`;

  const positiveRules = [

    ['ORDER_WIN', /\bwon (?:a |an )?(?:new )?(?:order|contract)\b/i],

    ['PROFIT_GROWTH', /\bnet profit (?:rose|increased|grew)\b/i],

    ['REVENUE_GROWTH', /\brevenue (?:rose|increased|grew)\b/i],

    ['DEBT_REDUCTION', /\bdebt reduction\b|\breduced debt\b/i],

    ['RATING_UPGRADE', /\bcredit rating upgraded\b/i]

  ];

  const negativeRules = [

    ['PROFIT_DECLINE', /\bnet profit (?:fell|declined|decreased)\b/i],

    ['REVENUE_DECLINE', /\brevenue (?:fell|declined|decreased)\b/i],

    ['ORDER_CANCELLATION', /\border cancelled\b|\bcontract terminated\b/i],

    ['RATING_DOWNGRADE', /\bcredit rating downgraded\b/i],

    ['PAYMENT_DEFAULT', /\bdefaulted on payment\b/i]

  ];

  const positive = positiveRules

    .filter(([, rule]) => rule.test(text))

    .map(([name]) => name);

  const negative = negativeRules

    .filter(([, rule]) => rule.test(text))

    .map(([name]) => name);

  const ambiguous =

    /\bnot\b|\bdenied\b|\brumou?r\b|\bproposed\b|\bexpected\b|\bmay\b|\balleged\b/i

      .test(text);

  let sentiment = 'UNCLASSIFIED';

  if (!ambiguous) {

    if (positive.length && negative.length) {

      sentiment = 'MIXED';

    } else if (positive.length) {

      sentiment = 'GOOD';

    } else if (negative.length) {

      sentiment = 'BAD';

    } else if (

      /\bboard meeting\b|\bmeeting notice\b/i.test(text)

    ) {

      sentiment = 'NEUTRAL';

    }

  }

  return {

    sentiment,

    positiveFactors: positive,

    negativeFactors: negative,

    classificationType: 'KEYWORD_HEURISTIC',

    requiresVerification: true,

    tradeEntryAllowed: false

  };

}

// ==========================================
// NEWS FRESHNESS VALIDATION
// ==========================================

function normalizeOfficialNews(source, raw) {

  if (!raw || typeof raw !== 'object') {

    return null;

  }

  if (

    !isOfficialNewsURL(

      raw.url,

      source.domains

    )

  ) {

    return null;

  }

  const timestamp = parseMarketTimestamp(

    raw.publishedAt

  );

  if (timestamp === null) return null;

  const age = Date.now() - timestamp;

  if (

    age < 0 ||

    age >

      CONFIG.NEWS_FRESHNESS_MINUTES * 60000

  ) {

    NEWS_ENGINE.stats.stale++;

    return null;

  }

  const title = cleanNewsText(

    raw.title,

    NEWS_CONFIG.MAX_HEADLINE_LENGTH

  );

  const description = cleanNewsText(

    raw.description,

    NEWS_CONFIG.MAX_DESCRIPTION_LENGTH

  );

  if (!title) return null;

  const company = identifyNewsCompany(raw);

  const sentiment = classifyOfficialNews(

    title,

    description

  );

  const id = crypto.createHash('sha256')

    .update(JSON.stringify([

      source.id,

      raw.guid || raw.url,

      title,

      timestamp

    ]))

    .digest('hex');

  return {

    id,

    source: source.id,

    category: source.category,

    officialSource: true,

    title,

    description,

    url: raw.url,

    publishedAt: timestamp,

    symbol: company?.symbol || null,

    instrumentKey:

      company?.instrumentKey || null,

    topics: detectNewsTopics(

      `${title} ${description}`

    ),

    ...sentiment

  };

}

// ==========================================
// DUPLICATE NEWS PROTECTION
// ==========================================

function acceptUniqueNews(item) {

  const now = Date.now();

  const duplicate = NEWS_ENGINE.seen.has(

    item.id

  );

  if (duplicate) {

    NEWS_ENGINE.stats.duplicate++;

    return false;

  }

  setLimitedCache(

    NEWS_ENGINE.seen,

    item.id,

    now,

    NEWS_CONFIG.MAX_SEEN_ITEMS

  );

  setLimitedCache(

    state.newsCache,

    item.id,

    item,

    CONFIG.MAX_NEWS_CACHE

  );

  NEWS_ENGINE.stats.accepted++;

  return true;

}

// ==========================================
// NEWS CACHE CLEANUP
// ==========================================

function cleanupNewsCache() {

  const now = Date.now();

  for (const [id, time] of NEWS_ENGINE.seen) {

    if (

      now - time >

      NEWS_CONFIG.DUPLICATE_TTL_MS

    ) {

      NEWS_ENGINE.seen.delete(id);

    }

  }

  for (const [id, item] of state.newsCache) {

    if (

      now - item.publishedAt >

      CONFIG.NEWS_FRESHNESS_MINUTES * 60000

    ) {

      state.newsCache.delete(id);

    }

  }

}

// ==========================================
// OFFICIAL NEWS SOURCE SCAN
// ==========================================

async function scanOfficialNewsSource(source) {

  const provider = NEWS_ENGINE.providers.get(

    source.id

  );

  const rows = provider

    ? await provider()

    : parseOfficialRSS(

        await fetchOfficialNewsFeed(source)

      );

  if (!Array.isArray(rows)) {

    throw new Error('INVALID_NEWS_RESPONSE');

  }

  let accepted = 0;

  for (const raw of rows.slice(

    0,

    NEWS_CONFIG.MAX_ITEMS_PER_SOURCE

  )) {

    NEWS_ENGINE.stats.received++;

    const item = normalizeOfficialNews(

      source,

      raw

    );

    if (!item) {

      NEWS_ENGINE.stats.rejected++;

      continue;

    }

    if (acceptUniqueNews(item)) {

      accepted++;

    }

  }

  return accepted;

}

// ==========================================
// MAIN OFFICIAL NEWS SCANNER
// ==========================================

async function scanOfficialNews() {

  if (

    NEWS_ENGINE.running ||

    state.shuttingDown

  ) {

    return false;

  }

  NEWS_ENGINE.running = true;

  state.scanLocks.NEWS = true;

  let successfulSources = 0;

  try {

    cleanupNewsCache();

    for (const source of OFFICIAL_NEWS_SOURCES) {

      if (state.shuttingDown) break;

      try {

        const accepted =

          await scanOfficialNewsSource(source);

        successfulSources++;

        NEWS_ENGINE.sourceStatus.set(

          source.id,

          {

            status: 'AVAILABLE',

            accepted,

            checkedAt: Date.now()

          }

        );

      } catch (error) {

        NEWS_ENGINE.sourceStatus.set(

          source.id,

          {

            status: 'DATA_UNAVAILABLE',

            reason: error.message,

            checkedAt: Date.now()

          }

        );

        logError('NEWS_' + source.id, error);

      }

    }

    cleanupNewsCache();

    const items = [...state.newsCache.values()]

      .sort((a, b) =>

        b.publishedAt - a.publishedAt

      )

      .slice(0, CONFIG.MAX_NEWS_CACHE);

    state.news = {

      status:

        successfulSources === 0

          ? 'DATA_UNAVAILABLE'

          : successfulSources <

              OFFICIAL_NEWS_SOURCES.length

            ? 'PARTIAL'

            : 'AVAILABLE',

      updatedAt: Date.now(),

      items,

      good: items.filter(

        x => x.sentiment === 'GOOD'

      ).length,

      bad: items.filter(

        x => x.sentiment === 'BAD'

      ).length,

      mixed: items.filter(

        x => x.sentiment === 'MIXED'

      ).length

    };

    NEWS_ENGINE.lastScan = Date.now();

    NEWS_ENGINE.scanCount++;

    console.log(

      '[V17 OFFICIAL NEWS SCAN]',

      JSON.stringify({

        status: state.news.status,

        sources: successfulSources,

        items: items.length

      })

    );

    return successfulSources > 0;

  } finally {

    NEWS_ENGINE.running = false;

    state.scanLocks.NEWS = false;

  }

}

// ==========================================
// COMPANY NEWS LOOKUP
// ==========================================

function getCompanyNews(instrumentKey) {

  const now = Date.now();

  return [...state.newsCache.values()]

    .filter(item =>

      item.instrumentKey === instrumentKey &&

      now - item.publishedAt <=

        CONFIG.NEWS_FRESHNESS_MINUTES * 60000

    )

    .sort((a, b) =>

      b.publishedAt - a.publishedAt

    );

}

// ==========================================
// VERIFIED SERIOUS EVENT REGISTRATION
// ==========================================

function registerVerifiedSeriousEvent(event) {

  const source = OFFICIAL_NEWS_SOURCES.find(

    item => item.id === event?.source

  );

  const allowedTypes = [

    'CONFIRMED_FRAUD',

    'PAYMENT_DEFAULT',

    'INSOLVENCY_ADMISSION',

    'TRADING_SUSPENSION',

    'MATERIAL_REGULATORY_ACTION'

  ];

  if (

    !source ||

    !allowedTypes.includes(event.type) ||

    !identifyNewsCompany(event) ||

    !isOfficialNewsURL(

      event.url,

      source.domains

    ) ||

    event.reviewed !== true

  ) {

    return false;

  }

  const publishedAt = parseMarketTimestamp(

    event.publishedAt

  );

  if (

    publishedAt === null ||

    Date.now() - publishedAt >

      NEWS_CONFIG.SERIOUS_EVENT_TTL_MS

  ) {

    return false;

  }

  setLimitedCache(

    NEWS_ENGINE.seriousEvents,

    event.instrumentKey,

    {

      type: event.type,

      source: event.source,

      url: event.url,

      publishedAt,

      expiresAt:

        publishedAt +

        NEWS_CONFIG.SERIOUS_EVENT_TTL_MS

    },

    500

  );

  return true;

}

// ==========================================
// SERIOUS BAD NEWS ENTRY BLOCK
// ==========================================

function getNewsEntryProtection(instrumentKey) {

  const event = NEWS_ENGINE.seriousEvents.get(

    instrumentKey

  );

  if (event && event.expiresAt > Date.now()) {

    return {

      blocked: true,

      reason: 'SERIOUS_OFFICIAL_EVENT',

      event

    };

  }

  if (event) {

    NEWS_ENGINE.seriousEvents.delete(

      instrumentKey

    );

  }

  return {

    blocked: false,

    reason: 'NO_REGISTERED_ACTIVE_EVENT',

    newsClearanceVerified: false

  };

}

// ==========================================
// NEWS DASHBOARD STATUS
// ==========================================

function getOfficialNewsStatus() {

  return {

    ...state.news,

    running: NEWS_ENGINE.running,

    scanCount: NEWS_ENGINE.scanCount,

    sources: Object.fromEntries(

      NEWS_ENGINE.sourceStatus

    ),

    stats: { ...NEWS_ENGINE.stats }

  };

}

// ==========================================
// CONNECT PART 4 MORNING SCHEDULER
// ==========================================

registerMorningNewsHandler(scanOfficialNews);

console.log('[V17 OFFICIAL NEWS ENGINE LOADED]');

console.log('[RBI RSS CONFIGURED]');

console.log('[SEBI RSS CONFIGURED]');

console.log('[CORPORATE NEWS ADAPTER READY]');

console.log('[NEWS FRESHNESS PROTECTION READY]');

console.log('[NEWS DUPLICATE PROTECTION READY]');

console.log('[SERIOUS EVENT BLOCK READY]');

console.log('[08:45 NEWS HANDLER REGISTERED]');

// ==========================================
// END OF PART 5A
// ==========================================
       
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 5B-1 - COMPANY FUNDAMENTALS
// ==========================================

const FUNDAMENTAL_ENGINE = {

  provider: null,

  running: false,

  lastScan: null,

  pending: new Map(),

  deals: new Map()

};

const FUNDAMENTAL_CONFIG = Object.freeze({

  CACHE_TTL_MS: 21600000,

  MAX_REPORT_AGE_DAYS: 180,

  STRONG_REVENUE_GROWTH: 15,

  STRONG_PROFIT_GROWTH: 20,

  MATERIAL_ORDER_PERCENT: 10,

  MAX_DEALS: 300

});

// ==========================================
// FUNDAMENTAL PROVIDER REGISTRATION
// ==========================================

function registerFundamentalProvider(provider) {

  if (typeof provider !== 'function') {

    throw new Error(

      'INVALID_FUNDAMENTAL_PROVIDER'

    );

  }

  FUNDAMENTAL_ENGINE.provider = provider;

}

// ==========================================
// FUNDAMENTAL SOURCE VALIDATION
// ==========================================

function isOfficialFilingURL(url) {

  return isOfficialNewsURL(url, [

    'nseindia.com',

    'nseindia.in',

    'bseindia.com'

  ]);

}

// ==========================================
// SAFE YEAR ON YEAR GROWTH
// ==========================================

function calculateYoYGrowth(current, previous) {

  const a = safeNumber(current);

  const b = safeNumber(previous);

  if (

    a === null ||

    b === null ||

    b <= 0

  ) {

    return null;

  }

  return ((a - b) / b) * 100;

}

// ==========================================
// PROFIT TRANSITION DETECTION
// ==========================================

function detectProfitTransition(current, previous) {

  const a = safeNumber(current);

  const b = safeNumber(previous);

  if (a === null || b === null) {

    return 'DATA_UNAVAILABLE';

  }

  if (a > 0 && b < 0) {

    return 'LOSS_TO_PROFIT';

  }

  if (a < 0 && b > 0) {

    return 'PROFIT_TO_LOSS';

  }

  if (a < 0 && b < 0) {

    return a > b

      ? 'LOSS_REDUCED'

      : a < b

        ? 'LOSS_INCREASED'

        : 'UNCHANGED';

  }

  return a > b

    ? 'IMPROVED'

    : a < b

      ? 'DETERIORATED'

      : 'UNCHANGED';

}

// ==========================================
// ORDER VALUE MATERIALITY
// ==========================================

function calculateOrderMateriality(

  orderValue,

  annualRevenue

) {

  const order = safeNumber(orderValue);

  const revenue = safeNumber(annualRevenue);

  if (

    order === null ||

    order < 0 ||

    revenue === null ||

    revenue <= 0

  ) {

    return null;

  }

  return (order / revenue) * 100;

}

// ==========================================
// OFFICIAL FUNDAMENTAL ANALYSIS
// ==========================================

function analyzeCompanyFundamentals(raw) {

  if (

    !raw ||

    !isOfficialFilingURL(raw.url) ||

    raw.currency !== 'INR' ||

    raw.amountUnit !== 'CRORE' ||

    raw.comparablePeriods !== true ||

    !['CONSOLIDATED', 'STANDALONE']

      .includes(raw.reportingBasis)

  ) {

    return {

      status: 'DATA_UNAVAILABLE',

      reason: 'VERIFIED_COMPARABLE_FILING_REQUIRED'

    };

  }

  const timestamp = parseMarketTimestamp(

    raw.publishedAt

  );

  if (

    timestamp === null ||

    Date.now() - timestamp >

      FUNDAMENTAL_CONFIG.MAX_REPORT_AGE_DAYS *

      86400000

  ) {

    return {

      status: 'DATA_UNAVAILABLE',

      reason: 'STALE_FUNDAMENTAL_REPORT'

    };

  }

  const revenueGrowth = calculateYoYGrowth(

    raw.revenueCurrent,

    raw.revenuePreviousYear

  );

  const profitGrowth = calculateYoYGrowth(

    raw.netProfitCurrent,

    raw.netProfitPreviousYear

  );

  const profitTransition = detectProfitTransition(

    raw.netProfitCurrent,

    raw.netProfitPreviousYear

  );

  const orderMateriality =

    raw.orderValueVerified === true

      ? calculateOrderMateriality(

          raw.orderValue,

          raw.annualRevenue

        )

      : null;

  const debtCurrent = safeNumber(

    raw.debtCurrent

  );

  const debtPrevious = safeNumber(

    raw.debtPrevious

  );

  const debtChange =

    debtCurrent !== null &&

    debtPrevious !== null &&

    debtCurrent >= 0 &&

    debtPrevious > 0

      ? percentChange(

          debtCurrent,

          debtPrevious

        )

      : null;

  const promoterCurrent = safeNumber(

    raw.promoterHoldingCurrent

  );

  const promoterPrevious = safeNumber(

    raw.promoterHoldingPrevious

  );

  const promoterChange =

    promoterCurrent !== null &&

    promoterPrevious !== null &&

    promoterCurrent >= 0 &&

    promoterCurrent <= 100 &&

    promoterPrevious >= 0 &&

    promoterPrevious <= 100

      ? promoterCurrent - promoterPrevious

      : null;

  const positive = [];

  const negative = [];

  if (

    revenueGrowth !== null &&

    revenueGrowth >=

      FUNDAMENTAL_CONFIG.STRONG_REVENUE_GROWTH

  ) {

    positive.push('STRONG_REVENUE_GROWTH');

  }

  if (

    profitGrowth !== null &&

    profitGrowth >=

      FUNDAMENTAL_CONFIG.STRONG_PROFIT_GROWTH

  ) {

    positive.push('STRONG_PROFIT_GROWTH');

  }

  if (profitTransition === 'LOSS_TO_PROFIT') {

    positive.push('LOSS_TO_PROFIT');

  }

  if (profitTransition === 'PROFIT_TO_LOSS') {

    negative.push('PROFIT_TO_LOSS');

  }

  if (

    revenueGrowth !== null &&

    revenueGrowth < 0

  ) {

    negative.push('REVENUE_DECLINE');

  }

  if (

    profitGrowth !== null &&

    profitGrowth < 0

  ) {

    negative.push('PROFIT_DECLINE');

  }

  if (

    orderMateriality !== null &&

    orderMateriality >=

      FUNDAMENTAL_CONFIG.MATERIAL_ORDER_PERCENT

  ) {

    positive.push('MATERIAL_ORDER_WIN');

  }

  if (raw.creditRatingAction === 'DOWNGRADE') {

    negative.push('CREDIT_RATING_DOWNGRADE');

  }

  if (raw.creditRatingAction === 'UPGRADE') {

    positive.push('CREDIT_RATING_UPGRADE');

  }

  let sentiment = 'UNCLASSIFIED';

  if (positive.length && negative.length) {

    sentiment = 'MIXED';

  } else if (positive.length) {

    sentiment = 'GOOD';

  } else if (negative.length) {

    sentiment = 'BAD';

  } else if (

    revenueGrowth !== null &&

    profitGrowth !== null

  ) {

    sentiment = 'NEUTRAL';

  }

  return {

    status:

      revenueGrowth === null ||

      profitGrowth === null

        ? 'PARTIAL'

        : 'AVAILABLE',

    instrumentKey: raw.instrumentKey,

    reportingBasis: raw.reportingBasis,

    periodEnd: raw.periodEnd || null,

    revenueGrowth,

    profitGrowth,

    profitTransition,

    orderMateriality,

    debtChangePercent: debtChange,

    promoterChangePercentagePoints:

      promoterChange,

    creditRatingAction:

      raw.creditRatingAction || null,

    sentiment,

    positiveFactors: positive,

    negativeFactors: negative,

    sourceURL: raw.url,

    publishedAt: timestamp,

    tradeEntryAllowed: false,

    fetchedAt: Date.now()

  };

}

// ==========================================
// FUNDAMENTAL CACHE AND LOOKUP
// ==========================================

async function getCompanyFundamentals(

  instrumentKey

) {

  const allowed = state.stocks.some(stock =>

    stock.underlying_key === instrumentKey

  );

  if (!allowed) {

    return {

      status: 'DATA_UNAVAILABLE',

      reason: 'OUTSIDE_FNO_UNIVERSE'

    };

  }

  const cached = getLimitedCache(

    state.fundamentalCache,

    instrumentKey

  );

  if (

    cached &&

    Date.now() - cached.fetchedAt <

      FUNDAMENTAL_CONFIG.CACHE_TTL_MS

  ) {

    return cached;

  }

  if (!FUNDAMENTAL_ENGINE.provider) {

    return {

      status: 'DATA_UNAVAILABLE',

      reason: 'FUNDAMENTAL_PROVIDER_REQUIRED'

    };

  }

  const existing =

    FUNDAMENTAL_ENGINE.pending.get(

      instrumentKey

    );

  if (existing) return existing;

  if (FUNDAMENTAL_ENGINE.pending.size >= 2) {

    return {

      status: 'WAIT',

      reason: 'FUNDAMENTAL_CONCURRENCY_LIMIT'

    };

  }

  const request = (async () => {

    try {

      const raw =

        await FUNDAMENTAL_ENGINE.provider(

          instrumentKey

        );

      if (raw?.instrumentKey !== instrumentKey) {

        throw new Error(

          'FUNDAMENTAL_COMPANY_MISMATCH'

        );

      }

      const result = analyzeCompanyFundamentals(

        raw

      );

      if (

        result.status === 'AVAILABLE' ||

        result.status === 'PARTIAL'

      ) {

        setLimitedCache(

          state.fundamentalCache,

          instrumentKey,

          result,

          250

        );

      }

      return result;

    } catch (error) {

      logError('COMPANY_FUNDAMENTALS', error);

      return {

        status: 'DATA_UNAVAILABLE',

        reason: error.message

      };

    }

  })();

  FUNDAMENTAL_ENGINE.pending.set(

    instrumentKey,

    request

  );

  try {

    return await request;

  } finally {

    FUNDAMENTAL_ENGINE.pending.delete(

      instrumentKey

    );

  }

}

// ==========================================
// BULK AND BLOCK DEAL VALIDATION
// ==========================================

function registerOfficialDeal(raw) {

  if (

    !raw ||

    !isOfficialFilingURL(raw.url) ||

    !['BULK', 'BLOCK'].includes(raw.type) ||

    !['BUY', 'SELL'].includes(raw.side) ||

    !identifyNewsCompany(raw)

  ) {

    return false;

  }

  const timestamp = parseMarketTimestamp(

    raw.publishedAt

  );

  const quantity = safeNumber(raw.quantity);

  const price = safeNumber(raw.price);

  if (

    timestamp === null ||

    Date.now() - timestamp > 86400000 ||

    !Number.isInteger(quantity) ||

    quantity <= 0 ||

    price === null ||

    price <= 0 ||

    !raw.clientName

  ) {

    return false;

  }

  const id = crypto.createHash('sha256')

    .update(JSON.stringify([

      raw.instrumentKey,

      raw.type,

      raw.side,

      raw.clientName,

      quantity,

      price,

      raw.dealId || timestamp

    ]))

    .digest('hex');

  setLimitedCache(

    FUNDAMENTAL_ENGINE.deals,

    id,

    {

      id,

      instrumentKey: raw.instrumentKey,

      type: raw.type,

      side: raw.side,

      clientName: raw.clientName,

      quantity,

      price,

      valueCrore:

        quantity * price / 10000000,

      publishedAt: timestamp,

      sourceURL: raw.url

    },

    FUNDAMENTAL_CONFIG.MAX_DEALS

  );

  return true;

}

// ==========================================
// COMPANY DEAL SUMMARY
// ==========================================

function getCompanyDealSummary(instrumentKey) {

  const deals = [

    ...FUNDAMENTAL_ENGINE.deals.values()

  ].filter(item =>

    item.instrumentKey === instrumentKey &&

    Date.now() - item.publishedAt <= 86400000

  );

  return {

    status: deals.length

      ? 'AVAILABLE'

      : 'DATA_UNAVAILABLE',

    deals,

    directionalSignal: 'WAIT',

    reason:

      'DEAL_SIDE_ALONE_DOES_NOT_PROVE_MOMENTUM'

  };

}

console.log('[V17 FUNDAMENTAL ENGINE LOADED]');

console.log('[REVENUE YOY ANALYSIS READY]');

console.log('[NET PROFIT YOY ANALYSIS READY]');

console.log('[ORDER MATERIALITY ANALYSIS READY]');

console.log('[DEBT CHANGE ANALYSIS READY]');

console.log('[PROMOTER HOLDING ANALYSIS READY]');

console.log('[CREDIT RATING ANALYSIS READY]');

console.log('[BULK BLOCK DEAL VALIDATION READY]');

// ==========================================
// END OF PART 5B-1
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 5B-2 - INDEX AND SECTOR STRENGTH
// ==========================================

const STRENGTH_ENGINE = {

  indexWeights: new Map(),

  sectorMembers: new Map(),

  indexResults: new Map(),

  sectorResults: new Map(),

  running: false,

  lastScan: null

};

const STRENGTH_CONFIG = Object.freeze({

  MIN_WEIGHT_COVERAGE: 0.90,

  MIN_SECTOR_COVERAGE: 0.80,

  MIN_DIRECTIONAL_BREADTH: 60,

  MAX_WEIGHT_AGE_DAYS: 45,

  MAX_SECTORS: 30,

  MAX_CONSTITUENTS: 500

});

// ==========================================
// OFFICIAL INDEX SOURCE VALIDATION
// ==========================================

function isOfficialIndexSource(url) {

  return isOfficialNewsURL(url, [

    'niftyindices.com',

    'nseindia.com',

    'nseindia.in',

    'bseindia.com',

    'bseindices.com',

    'spglobal.com'

  ]);

}

// ==========================================
// OFFICIAL INDEX WEIGHT REGISTRATION
// ==========================================

function registerIndexConstituents(

  indexSymbol,

  rows,

  metadata

) {

  if (

    !INDEX_NAMES.includes(indexSymbol) ||

    !Array.isArray(rows) ||

    !rows.length ||

    rows.length >

      STRENGTH_CONFIG.MAX_CONSTITUENTS ||

    !isOfficialIndexSource(metadata?.url)

  ) {

    throw new Error(

      'INVALID_INDEX_CONSTITUENT_DATA'

    );

  }

  const asOf = parseMarketTimestamp(

    metadata.asOf

  );

  if (

    asOf === null ||

    Date.now() - asOf >

      STRENGTH_CONFIG.MAX_WEIGHT_AGE_DAYS *

      86400000

  ) {

    throw new Error('INDEX_WEIGHTS_STALE');

  }

  const unique = new Map();

  for (const row of rows) {

    const weight = safeNumber(row.weight);

    if (

      typeof row.instrumentKey !== 'string' ||

      !/^(NSE_EQ|BSE_EQ)\|[^,|]+$/

        .test(row.instrumentKey) ||

      weight === null ||

      weight <= 0 ||

      weight > 100 ||

      unique.has(row.instrumentKey)

    ) {

      throw new Error(

        'INVALID_CONSTITUENT_WEIGHT'

      );

    }

    unique.set(row.instrumentKey, {

      instrumentKey: row.instrumentKey,

      symbol: row.symbol || null,

      weight

    });

  }

  const constituents = [...unique.values()];

  const totalWeight = constituents.reduce(

    (sum, item) => sum + item.weight,

    0

  );

  if (Math.abs(totalWeight - 100) > 1) {

    throw new Error(

      'INDEX_WEIGHT_TOTAL_NOT_100'

    );

  }

  STRENGTH_ENGINE.indexWeights.set(

    indexSymbol,

    {

      constituents,

      totalWeight,

      asOf,

      sourceURL: metadata.url

    }

  );

}

// ==========================================
// SECTOR MEMBERSHIP REGISTRATION
// ==========================================

function registerSectorMembers(

  sector,

  instrumentKeys,

  metadata

) {

  if (

    typeof sector !== 'string' ||

    !sector.trim() ||

    !Array.isArray(instrumentKeys) ||

    !isOfficialIndexSource(metadata?.url)

  ) {

    throw new Error('INVALID_SECTOR_DATA');

  }

  const asOf = parseMarketTimestamp(

    metadata.asOf

  );

  if (

    asOf === null ||

    Date.now() - asOf >

      STRENGTH_CONFIG.MAX_WEIGHT_AGE_DAYS *

      86400000

  ) {

    throw new Error('SECTOR_MEMBERSHIP_STALE');

  }

  const allowed = new Set(

    state.stocks.map(stock =>

      stock.underlying_key

    )

  );

  const keys = [...new Set(instrumentKeys)]

    .filter(key => allowed.has(key));

  if (!keys.length) {

    throw new Error('SECTOR_FNO_MEMBERS_MISSING');

  }

  setLimitedCache(

    STRENGTH_ENGINE.sectorMembers,

    sector,

    {

      keys,

      asOf,

      sourceURL: metadata.url

    },

    STRENGTH_CONFIG.MAX_SECTORS

  );

}

// ==========================================
// LIVE CONSTITUENT QUOTE VALIDATION
// ==========================================

function getFreshConstituentChange(quote) {

  if (!quote) return null;

  const timestamp = parseMarketTimestamp(

    quote.timestamp

  );

  if (

    timestamp === null ||

    Date.now() - timestamp < 0 ||

    Date.now() - timestamp >

      CONFIG.QUOTE_MAX_AGE_MS

  ) {

    return null;

  }

  const price = safeNumber(

    quote.last_price

  );

  const previousClose = safeNumber(

    quote.ohlc?.close

  );

  if (

    price === null ||

    previousClose === null ||

    price <= 0 ||

    previousClose <= 0

  ) {

    return null;

  }

  return percentChange(

    price,

    previousClose

  );

}

// ==========================================
// WEIGHTED INDEX STRENGTH
// ==========================================

function calculateWeightedIndexStrength(

  indexSymbol,

  quotes

) {

  const group =

    STRENGTH_ENGINE.indexWeights.get(

      indexSymbol

    );

  if (

    !group ||

    Date.now() - group.asOf >

      STRENGTH_CONFIG.MAX_WEIGHT_AGE_DAYS *

      86400000

  ) {

    return {

      index: indexSymbol,

      status: 'DATA_UNAVAILABLE',

      direction: 'WAIT',

      reason: 'VERIFIED_INDEX_WEIGHTS_REQUIRED'

    };

  }

  let availableWeight = 0;

  let bullishWeight = 0;

  let bearishWeight = 0;

  let flatWeight = 0;

  let weightedChange = 0;

  const contributions = [];

  for (const item of group.constituents) {

    const change = getFreshConstituentChange(

      quotes.get(item.instrumentKey)

    );

    if (change === null) continue;

    availableWeight += item.weight;

    const contribution =

      item.weight * change / group.totalWeight;

    weightedChange += contribution;

    if (change > 0) {

      bullishWeight += item.weight;

    } else if (change < 0) {

      bearishWeight += item.weight;

    } else {

      flatWeight += item.weight;

    }

    contributions.push({

      symbol: item.symbol,

      weight: item.weight,

      changePercent: change,

      contribution

    });

  }

  const coverage =

    availableWeight / group.totalWeight;

  if (

    coverage <

    STRENGTH_CONFIG.MIN_WEIGHT_COVERAGE

  ) {

    return {

      index: indexSymbol,

      status: 'PARTIAL',

      direction: 'WAIT',

      coverage,

      reason: 'INSUFFICIENT_WEIGHT_COVERAGE'

    };

  }

  const bullishBreadth =

    bullishWeight / availableWeight * 100;

  const bearishBreadth =

    bearishWeight / availableWeight * 100;

  let direction = 'MIXED';

  if (

    bullishBreadth >=

      STRENGTH_CONFIG.MIN_DIRECTIONAL_BREADTH &&

    weightedChange > 0

  ) {

    direction = 'BULLISH';

  } else if (

    bearishBreadth >=

      STRENGTH_CONFIG.MIN_DIRECTIONAL_BREADTH &&

    weightedChange < 0

  ) {

    direction = 'BEARISH';

  }

  return {

    index: indexSymbol,

    status: 'AVAILABLE',

    direction,

    coverage,

    bullishWeight,

    bearishWeight,

    flatWeight,

    bullishBreadth,

    bearishBreadth,

    weightedChange,

    calculationType:

      'WEIGHTED_CONSTITUENT_ESTIMATE',

    topPositive: contributions

      .filter(x => x.contribution > 0)

      .sort((a, b) =>

        b.contribution - a.contribution

      )

      .slice(0, 5),

    topNegative: contributions

      .filter(x => x.contribution < 0)

      .sort((a, b) =>

        a.contribution - b.contribution

      )

      .slice(0, 5),

    source: 'UPSTOX',

    weightSource: group.sourceURL,

    fetchedAt: Date.now()

  };

}

// ==========================================
// SECTOR STRENGTH CALCULATION
// ==========================================

function calculateSectorStrength(

  sector,

  quotes

) {

  const group =

    STRENGTH_ENGINE.sectorMembers.get(sector);

  if (

    !group ||

    Date.now() - group.asOf >

      STRENGTH_CONFIG.MAX_WEIGHT_AGE_DAYS *

      86400000

  ) {

    return {

      sector,

      status: 'DATA_UNAVAILABLE',

      direction: 'WAIT'

    };

  }

  const changes = [];

  for (const key of group.keys) {

    const change = getFreshConstituentChange(

      quotes.get(key)

    );

    if (change !== null) {

      changes.push(change);

    }

  }

  const coverage =

    changes.length / group.keys.length;

  if (

    coverage <

    STRENGTH_CONFIG.MIN_SECTOR_COVERAGE

  ) {

    return {

      sector,

      status: 'PARTIAL',

      direction: 'WAIT',

      coverage

    };

  }

  const advancing = changes.filter(

    value => value > 0

  ).length;

  const declining = changes.filter(

    value => value < 0

  ).length;

  const averageChange = changes.reduce(

    (sum, value) => sum + value,

    0

  ) / changes.length;

  const bullishBreadth =

    advancing / changes.length * 100;

  const bearishBreadth =

    declining / changes.length * 100;

  return {

    sector,

    status: 'AVAILABLE',

    direction:

      bullishBreadth >= 60 && averageChange > 0

        ? 'BULLISH'

        : bearishBreadth >= 60 && averageChange < 0

          ? 'BEARISH'

          : 'MIXED',

    advancing,

    declining,

    unchanged:

      changes.length - advancing - declining,

    averageChange,

    bullishBreadth,

    bearishBreadth,

    coverage,

    calculationType: 'FNO_EQUAL_WEIGHT_BREADTH',

    source: 'UPSTOX',

    fetchedAt: Date.now()

  };

}

// ==========================================
// LIVE INDEX AND SECTOR SCANNER
// ==========================================

async function scanIndexSectorStrength() {

  if (

    STRENGTH_ENGINE.running ||

    state.shuttingDown

  ) {

    return false;

  }

  const permission = validateMasterForScan();

  if (!permission.allowed) return false;

  STRENGTH_ENGINE.running = true;

  try {

    const keys = new Set();

    for (const group of

      STRENGTH_ENGINE.indexWeights.values()

    ) {

      for (const item of group.constituents) {

        keys.add(item.instrumentKey);

      }

    }

    for (const group of

      STRENGTH_ENGINE.sectorMembers.values()

    ) {

      for (const key of group.keys) {

        keys.add(key);

      }

    }

    const response = keys.size

      ? await getBatchMarketQuotes(

          [...keys],

          'INDEX'

        )

      : { quotes: new Map() };

    if (

      !validateMasterGeneration(

        permission.generation

      )

    ) {

      throw new Error('MASTER_CHANGED');

    }

    const indexResults = new Map();

    const sectorResults = new Map();

    for (const symbol of INDEX_NAMES) {

      indexResults.set(

        symbol,

        calculateWeightedIndexStrength(

          symbol,

          response.quotes

        )

      );

    }

    for (const sector of

      STRENGTH_ENGINE.sectorMembers.keys()

    ) {

      sectorResults.set(

        sector,

        calculateSectorStrength(

          sector,

          response.quotes

        )

      );

    }

    STRENGTH_ENGINE.indexResults = indexResults;

    STRENGTH_ENGINE.sectorResults = sectorResults;

    STRENGTH_ENGINE.lastScan = Date.now();

    return [...indexResults.values()]

      .some(item => item.status === 'AVAILABLE') ||

      [...sectorResults.values()]

        .some(item => item.status === 'AVAILABLE');

  } catch (error) {

    logError('INDEX_SECTOR_STRENGTH', error);

    STRENGTH_ENGINE.indexResults.clear();

    STRENGTH_ENGINE.sectorResults.clear();

    return false;

  } finally {

    STRENGTH_ENGINE.running = false;

  }

}

// ==========================================
// PRICED-IN NEWS MOVEMENT WARNING
// ==========================================

function evaluatePricedInNews(

  news,

  priceBeforeNews,

  currentPrice

) {

  const before = safeNumber(priceBeforeNews);

  const current = safeNumber(currentPrice);

  if (

    !news ||

    before === null ||

    current === null ||

    before <= 0 ||

    current <= 0

  ) {

    return {

      status: 'DATA_UNAVAILABLE',

      pricedIn: null

    };

  }

  const move = percentChange(

    current,

    before

  );

  return {

    status: 'AVAILABLE',

    priceMovePercent: move,

    pricedIn: null,

    warning:

      Math.abs(move) >= 2

        ? 'LARGE_MOVE_AFTER_NEWS_REVIEW_REQUIRED'

        : 'NO_LARGE_MOVE_DETECTED',

    requiresTechnicalConfirmation: true

  };

}

// ==========================================
// FRESH STRENGTH DASHBOARD RESULTS
// ==========================================

function getFreshStrengthResult(result) {

  if (!result) {

    return {

      status: 'DATA_UNAVAILABLE',

      direction: 'WAIT'

    };

  }

  if (

    result.status === 'AVAILABLE' &&

    Date.now() - result.fetchedAt >

      CONFIG.QUOTE_MAX_AGE_MS

  ) {

    return {

      ...result,

      status: 'STALE',

      direction: 'WAIT'

    };

  }

  return result;

}

// ==========================================
// INDEX SECTOR DASHBOARD STATUS
// ==========================================

function getIndexSectorStrengthStatus() {

  return {

    running: STRENGTH_ENGINE.running,

    lastScan: STRENGTH_ENGINE.lastScan,

    indexes: INDEX_NAMES.map(symbol => ({

      index: symbol,

      ...getFreshStrengthResult(

        STRENGTH_ENGINE.indexResults.get(

          symbol

        )

      )

    })),

    sectors: [

      ...STRENGTH_ENGINE.sectorResults.values()

    ].map(getFreshStrengthResult),

    configuredIndexWeights:

      STRENGTH_ENGINE.indexWeights.size,

    configuredSectors:

      STRENGTH_ENGINE.sectorMembers.size

  };

}

// ==========================================
// PART 5 FINAL CONFIGURATION LOGS
// ==========================================

console.log('================================');

console.log('[V17 NEWS INTELLIGENCE LOADED]');

console.log('[GOOD BAD MIXED NEWS CLASSIFIER]');

console.log('[OFFICIAL SOURCE VALIDATION]');

console.log('[NEWS FRESHNESS PROTECTION]');

console.log('[DUPLICATE NEWS PROTECTION]');

console.log('[COMPANY FUNDAMENTAL ENGINE]');

console.log('[QUARTERLY RESULT ANALYSIS]');

console.log('[BULK BLOCK DEAL ENGINE]');

console.log('[WEIGHTED INDEX STRENGTH ENGINE]');

console.log('[SECTOR STRENGTH ENGINE]');

console.log('[PRICED-IN NEWS WARNING ENGINE]');

console.log('[SERIOUS NEWS ENTRY BLOCK]');

console.log('[MISSING DATA = WAIT]');

console.log('[NO FAKE DATA]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

console.log('================================');

// ==========================================
// END OF PART 5B-2
// ==========================================
      
