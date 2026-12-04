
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
      

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 6A-1 - TECHNICAL INDICATORS
// ==========================================

const TECH_CONFIG = Object.freeze({

  MIN_EMA_SLOPE_PERCENT: 0.01,

  MAX_EMA_GAP_PERCENT: 1.00,

  VWAP_RETEST_LOOKBACK: 4,

  VWAP_TOUCH_ATR: 0.15,

  MIN_CLOSE_LOCATION: 0.65,

  MAX_REJECTION_WICK_PERCENT: 35,

  MIN_TIME_MATCHED_SESSIONS: 3,

  STRUCTURE_LOOKBACK: 3,

  BREAKOUT_BUFFER_ATR: 0.10,

  CONSOLIDATION_ATR_RATIO: 2.0,

  MAX_CANDLE_ATR_RATIO: 2.5,

  MAX_VWAP_DISTANCE_ATR: 2.0

});

// ==========================================
// VALID NUMBER SERIES
// ==========================================

function techValidSeries(values, minimum) {

  return (

    Array.isArray(values) &&

    values.length >= minimum &&

    values.every(Number.isFinite)

  );

}

// ==========================================
// EMA SERIES
// ==========================================

function calculateEMASeries(values, period) {

  if (

    !Number.isInteger(period) ||

    period < 1 ||

    !techValidSeries(values, period)

  ) {

    return [];

  }

  const output = new Array(

    values.length

  ).fill(null);

  const multiplier = 2 / (period + 1);

  let ema = values.slice(0, period)

    .reduce((sum, value) => sum + value, 0)

    / period;

  output[period - 1] = ema;

  for (

    let i = period;

    i < values.length;

    i++

  ) {

    ema =

      values[i] * multiplier +

      ema * (1 - multiplier);

    output[i] = ema;

  }

  return output;

}

// ==========================================
// EMA 9/15 ADVANCED ANALYSIS
// ==========================================

function analyzeEMATrend(candles) {

  const closes = candles.map(c => c.close);

  const fast = calculateEMASeries(

    closes,

    CONFIG.EMA_FAST

  );

  const slow = calculateEMASeries(

    closes,

    CONFIG.EMA_SLOW

  );

  const fastNow = fast.at(-1);

  const fastPrevious = fast.at(-2);

  const slowNow = slow.at(-1);

  const slowPrevious = slow.at(-2);

  if (

    ![

      fastNow,

      fastPrevious,

      slowNow,

      slowPrevious

    ].every(Number.isFinite) ||

    slowNow <= 0

  ) {

    return {

      valid: false,

      reason: 'EMA_DATA_MISSING'

    };

  }

  const crossUp =

    fastPrevious <= slowPrevious &&

    fastNow > slowNow;

  const crossDown =

    fastPrevious >= slowPrevious &&

    fastNow < slowNow;

  const fastSlope = percentChange(

    fastNow,

    fastPrevious

  );

  const slowSlope = percentChange(

    slowNow,

    slowPrevious

  );

  const emaGapPercent =

    Math.abs(fastNow - slowNow) /

    slowNow * 100;

  const gapPassed =

    emaGapPercent >=

      CONFIG.MIN_EMA_GAP_PERCENT &&

    emaGapPercent <=

      TECH_CONFIG.MAX_EMA_GAP_PERCENT;

  const bullishSlope =

    fastSlope >=

      TECH_CONFIG.MIN_EMA_SLOPE_PERCENT &&

    slowSlope > 0;

  const bearishSlope =

    fastSlope <=

      -TECH_CONFIG.MIN_EMA_SLOPE_PERCENT &&

    slowSlope < 0;

  const close = closes.at(-1);

  const bullishContinuation =

    !crossUp &&

    fastNow > slowNow &&

    fastPrevious > slowPrevious &&

    close > fastNow &&

    bullishSlope &&

    gapPassed;

  const bearishContinuation =

    !crossDown &&

    fastNow < slowNow &&

    fastPrevious < slowPrevious &&

    close < fastNow &&

    bearishSlope &&

    gapPassed;

  return {

    valid: true,

    ema9: fastNow,

    ema15: slowNow,

    previousEMA9: fastPrevious,

    previousEMA15: slowPrevious,

    crossUp,

    crossDown,

    exactCross:

      crossUp

        ? 'UP'

        : crossDown

          ? 'DOWN'

          : 'NONE',

    trend:

      fastNow > slowNow

        ? 'BULLISH'

        : fastNow < slowNow

          ? 'BEARISH'

          : 'FLAT',

    fastSlope,

    slowSlope,

    emaGapPercent,

    gapPassed,

    bullishSlope,

    bearishSlope,

    bullishContinuation,

    bearishContinuation,

    overextended:

      emaGapPercent >

      TECH_CONFIG.MAX_EMA_GAP_PERCENT

  };

}

// ==========================================
// WILDER RSI
// ==========================================

function calculateRSI(

  candles,

  period = CONFIG.RSI_PERIOD

) {

  const closes = candles.map(c => c.close);

  if (!techValidSeries(closes, period + 1)) {

    return null;

  }

  let gain = 0;

  let loss = 0;

  for (let i = 1; i <= period; i++) {

    const change = closes[i] - closes[i - 1];

    gain += Math.max(change, 0);

    loss += Math.max(-change, 0);

  }

  let averageGain = gain / period;

  let averageLoss = loss / period;

  for (

    let i = period + 1;

    i < closes.length;

    i++

  ) {

    const change = closes[i] - closes[i - 1];

    averageGain = (

      averageGain * (period - 1) +

      Math.max(change, 0)

    ) / period;

    averageLoss = (

      averageLoss * (period - 1) +

      Math.max(-change, 0)

    ) / period;

  }

  if (

    averageGain === 0 &&

    averageLoss === 0

  ) return 50;

  if (averageLoss === 0) return 100;

  if (averageGain === 0) return 0;

  const rs = averageGain / averageLoss;

  return 100 - 100 / (1 + rs);

}

// ==========================================
// TRUE RANGE
// ==========================================

function calculateTrueRange(current, previous) {

  return Math.max(

    current.high - current.low,

    Math.abs(current.high - previous.close),

    Math.abs(current.low - previous.close)

  );

}

// ==========================================
// WILDER SMOOTHING
// ==========================================

function calculateWilderSeries(values, period) {

  if (!techValidSeries(values, period)) {

    return [];

  }

  const output = new Array(

    values.length

  ).fill(null);

  let average = values.slice(0, period)

    .reduce((sum, value) => sum + value, 0)

    / period;

  output[period - 1] = average;

  for (

    let i = period;

    i < values.length;

    i++

  ) {

    average = (

      average * (period - 1) +

      values[i]

    ) / period;

    output[i] = average;

  }

  return output;

}

// ==========================================
// ATR VOLATILITY ENGINE
// ==========================================

function calculateATR(

  candles,

  period = CONFIG.ATR_PERIOD

) {

  if (candles.length < period + 1) {

    return null;

  }

  const ranges = [];

  for (let i = 1; i < candles.length; i++) {

    ranges.push(

      calculateTrueRange(

        candles[i],

        candles[i - 1]

      )

    );

  }

  return calculateWilderSeries(

    ranges,

    period

  ).at(-1) ?? null;

}

// ==========================================
// ADVANCED ADX + DI ENGINE
// ==========================================

function calculateADX(

  candles,

  period = CONFIG.ADX_PERIOD

) {

  if (candles.length < period * 2 + 1) {

    return {

      valid: false,

      reason: 'ADX_HISTORY_MISSING'

    };

  }

  const tr = [];

  const positiveDM = [];

  const negativeDM = [];

  for (let i = 1; i < candles.length; i++) {

    const current = candles[i];

    const previous = candles[i - 1];

    const upMove =

      current.high - previous.high;

    const downMove =

      previous.low - current.low;

    tr.push(

      calculateTrueRange(current, previous)

    );

    positiveDM.push(

      upMove > downMove && upMove > 0

        ? upMove

        : 0

    );

    negativeDM.push(

      downMove > upMove && downMove > 0

        ? downMove

        : 0

    );

  }

  const smoothTR = calculateWilderSeries(

    tr,

    period

  );

  const smoothPositive = calculateWilderSeries(

    positiveDM,

    period

  );

  const smoothNegative = calculateWilderSeries(

    negativeDM,

    period

  );

  const dx = [];

  let plusDI = null;

  let minusDI = null;

  for (

    let i = period - 1;

    i < smoothTR.length;

    i++

  ) {

    if (

      !Number.isFinite(smoothTR[i]) ||

      smoothTR[i] <= 0

    ) {

      return {

        valid: false,

        reason: 'ADX_TRUE_RANGE_INVALID'

      };

    }

    plusDI =

      100 * smoothPositive[i] / smoothTR[i];

    minusDI =

      100 * smoothNegative[i] / smoothTR[i];

    const total = plusDI + minusDI;

    dx.push(

      total === 0

        ? 0

        : 100 *

          Math.abs(plusDI - minusDI) /

          total

    );

  }

  const adxSeries = calculateWilderSeries(

    dx,

    period

  );

  const adx = adxSeries.at(-1);

  const previousADX = adxSeries.at(-2);

  if (!Number.isFinite(adx)) {

    return {

      valid: false,

      reason: 'ADX_CALCULATION_FAILED'

    };

  }

  return {

    valid: true,

    adx,

    plusDI,

    minusDI,

    rising:

      Number.isFinite(previousADX) &&

      adx > previousADX,

    strength:

      adx >= 40

        ? 'VERY_STRONG'

        : adx >= 25

          ? 'STRONG'

          : adx >= CONFIG.MIN_ADX

            ? 'DEVELOPING'

            : 'WEAK',

    passed: adx >= CONFIG.MIN_ADX,

    bullish: plusDI > minusDI,

    bearish: minusDI > plusDI

  };

}

console.log('[V17 EMA 9/15 ENGINE LOADED]');

console.log('[EMA EXACT CROSS READY]');

console.log('[EMA CONTINUATION READY]');

console.log('[EMA SLOPE GAP PROTECTION READY]');

console.log('[WILDER RSI READY]');

console.log('[WILDER ATR READY]');

console.log('[ADX PLUS DI MINUS DI READY]');

// ==========================================
// END OF PART 6A-1
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 6A-2 - VWAP AND VOLUME ENGINE
// ==========================================

// ==========================================
// FUTURES OHLC SERIES
// ==========================================

function getTechnicalFuturesCandles(candles) {

  return candles.map(candle => ({

    ...candle,

    open: candle.futureOpen,

    high: candle.futureHigh,

    low: candle.futureLow,

    close: candle.futureClose,

    volume: candle.futureVolume

  }));

}

// ==========================================
// CURRENT SESSION CANDLES
// ==========================================

function getTechnicalSessionCandles(candles) {

  const today = istDate();

  return candles.filter(candle =>

    istDate(new Date(candle.timestamp)) === today

  );

}

// ==========================================
// SESSION FUTURES VWAP
// ==========================================

function calculateFuturesVWAP(candles) {

  const session = getTechnicalSessionCandles(

    getTechnicalFuturesCandles(candles)

  );

  if (!session.length) {

    return {

      valid: false,

      reason: 'VWAP_SESSION_MISSING'

    };

  }

  let cumulativePV = 0;

  let cumulativeVolume = 0;

  const series = [];

  for (const candle of session) {

    if (

      ![

        candle.high,

        candle.low,

        candle.close,

        candle.volume

      ].every(Number.isFinite) ||

      candle.low <= 0 ||

      candle.volume < 0

    ) {

      return {

        valid: false,

        reason: 'VWAP_FUTURES_DATA_MISSING'

      };

    }

    const typicalPrice = (

      candle.high +

      candle.low +

      candle.close

    ) / 3;

    cumulativePV +=

      typicalPrice * candle.volume;

    cumulativeVolume += candle.volume;

    if (cumulativeVolume <= 0) {

      return {

        valid: false,

        reason: 'VWAP_VOLUME_ZERO'

      };

    }

    series.push({

      ...candle,

      vwap:

        cumulativePV / cumulativeVolume

    });

  }

  const latest = series.at(-1);

  const previous = series.at(-2);

  return {

    valid: true,

    vwap: latest.vwap,

    futurePrice: latest.close,

    aboveVWAP: latest.close > latest.vwap,

    belowVWAP: latest.close < latest.vwap,

    crossUp: Boolean(

      previous &&

      previous.close <= previous.vwap &&

      latest.close > latest.vwap

    ),

    crossDown: Boolean(

      previous &&

      previous.close >= previous.vwap &&

      latest.close < latest.vwap

    ),

    distancePercent: percentChange(

      latest.close,

      latest.vwap

    ),

    calculationType:

      'FUTURES_CANDLE_VWAP_ESTIMATE',

    series

  };

}

// ==========================================
// VWAP RETEST DETECTION
// ==========================================

function analyzeVWAPRetest(vwapData, atr) {

  if (

    !vwapData.valid ||

    !Number.isFinite(atr) ||

    atr <= 0

  ) {

    return {

      valid: false,

      reason: 'VWAP_RETEST_DATA_MISSING'

    };

  }

  const series = vwapData.series;

  const latest = series.at(-1);

  const previous = series.at(-2);

  const tolerance =

    atr * TECH_CONFIG.VWAP_TOUCH_ATR;

  let bullishCrossFound = false;

  let bearishCrossFound = false;

  const start = Math.max(

    1,

    series.length -

      TECH_CONFIG.VWAP_RETEST_LOOKBACK - 1

  );

  for (

    let i = start;

    i < series.length - 1;

    i++

  ) {

    const a = series[i - 1];

    const b = series[i];

    if (

      a.close <= a.vwap &&

      b.close > b.vwap

    ) {

      bullishCrossFound = true;

      bearishCrossFound = false;

    }

    if (

      a.close >= a.vwap &&

      b.close < b.vwap

    ) {

      bearishCrossFound = true;

      bullishCrossFound = false;

    }

  }

  const touchedVWAP =

    latest.low <= latest.vwap + tolerance &&

    latest.high >= latest.vwap - tolerance;

  const bullishRetest = Boolean(

    previous &&

    bullishCrossFound &&

    touchedVWAP &&

    previous.close > previous.vwap &&

    latest.close > latest.vwap &&

    latest.close > latest.open

  );

  const bearishRetest = Boolean(

    previous &&

    bearishCrossFound &&

    touchedVWAP &&

    previous.close < previous.vwap &&

    latest.close < latest.vwap &&

    latest.close < latest.open

  );

  return {

    valid: true,

    bullishCrossFound,

    bearishCrossFound,

    touchedVWAP,

    bullishRetest,

    bearishRetest,

    status:

      bullishRetest

        ? 'BULLISH_RETEST'

        : bearishRetest

          ? 'BEARISH_RETEST'

          : 'WAIT',

    distanceATR:

      Math.abs(latest.close - latest.vwap) / atr

  };

}

// ==========================================
// TIME MATCHED RELATIVE VOLUME
// ==========================================

function calculateTimeMatchedVolume(candles) {

  const latest = candles.at(-1);

  if (

    !latest ||

    !Number.isFinite(latest.futureVolume) ||

    latest.futureVolume <= 0

  ) {

    return {

      valid: false,

      reason: 'CURRENT_VOLUME_MISSING'

    };

  }

  const latestClock = getISTClock(

    new Date(latest.timestamp)

  );

  const previousSessions = new Map();

  for (const candle of candles.slice(0, -1)) {

    const clock = getISTClock(

      new Date(candle.timestamp)

    );

    if (

      clock.date >= latestClock.date ||

      clock.time !== latestClock.time ||

      candle.futureKey !== latest.futureKey ||

      !Number.isFinite(candle.futureVolume) ||

      candle.futureVolume < 0

    ) {

      continue;

    }

    previousSessions.set(

      clock.date,

      candle.futureVolume

    );

  }

  const samples = [

    ...previousSessions.entries()

  ].sort((a, b) =>

    b[0].localeCompare(a[0])

  ).slice(0, 10);

  if (

    samples.length <

      TECH_CONFIG.MIN_TIME_MATCHED_SESSIONS

  ) {

    return {

      valid: false,

      reason: 'TIME_MATCHED_HISTORY_MISSING',

      samples: samples.length

    };

  }

  const averageVolume = samples.reduce(

    (sum, [, volume]) => sum + volume,

    0

  ) / samples.length;

  if (averageVolume <= 0) {

    return {

      valid: false,

      reason: 'TIME_MATCHED_VOLUME_ZERO'

    };

  }

  const ratio =

    latest.futureVolume / averageVolume;

  return {

    valid: true,

    candleTime: latestClock.time,

    currentVolume: latest.futureVolume,

    averageVolume,

    ratio,

    samples: samples.length,

    passed:

      ratio >= CONFIG.VOLUME_MULTIPLIER,

    requiredRatio: CONFIG.VOLUME_MULTIPLIER,

    source: 'UPSTOX'

  };

}

// ==========================================
// COMBINED VOLUME CONFIRMATION
// ==========================================

function analyzeAdvancedVolume(candles) {

  const rolling = calculateRelativeVolume(

    candles

  );

  const timeMatched = calculateTimeMatchedVolume(

    candles

  );

  const valid =

    rolling.valid &&

    (

      !CONFIG.TIME_MATCHED_VOLUME ||

      timeMatched.valid

    );

  return {

    valid,

    rolling,

    timeMatched,

    passed:

      valid &&

      rolling.passed &&

      (

        !CONFIG.TIME_MATCHED_VOLUME ||

        timeMatched.passed

      ),

    reason:

      !valid

        ? 'VOLUME_CONFIRMATION_DATA_MISSING'

        : null

  };

}

// ==========================================
// STOCK DAILY TREND
// ==========================================

function analyzeStockDailyTrend(dailyCandles) {

  if (

    !Array.isArray(dailyCandles) ||

    dailyCandles.length < 30 ||

    !dailyCandles.every(c =>

      c.completed === true &&

      c.date < istDate()

    )

  ) {

    return {

      valid: false,

      reason: 'DAILY_TREND_DATA_MISSING'

    };

  }

  const ema = analyzeEMATrend(dailyCandles);

  const rsi = calculateRSI(dailyCandles);

  const close = dailyCandles.at(-1).close;

  if (

    !ema.valid ||

    !Number.isFinite(rsi)

  ) {

    return {

      valid: false,

      reason: 'DAILY_INDICATOR_INVALID'

    };

  }

  return {

    valid: true,

    ema9: ema.ema9,

    ema15: ema.ema15,

    rsi,

    close,

    bullish:

      ema.ema9 > ema.ema15 &&

      close > ema.ema9 &&

      rsi >= CONFIG.RSI_BULLISH_MIN,

    bearish:

      ema.ema9 < ema.ema15 &&

      close < ema.ema9 &&

      rsi <= CONFIG.RSI_BEARISH_MAX,

    candleDate: dailyCandles.at(-1).date,

    completedDailyOnly: true

  };

}

console.log('[V17 FUTURES VWAP ENGINE READY]');

console.log('[VWAP RETEST DETECTION READY]');

console.log('[TIME MATCHED VOLUME READY]');

console.log('[ROLLING VOLUME 1.5X READY]');

console.log('[STOCK DAILY EMA TREND READY]');

// ==========================================
// END OF PART 6A-2
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 6B-1 - PRICE ACTION ENGINE
// ==========================================

// ==========================================
// CANDLE BODY AND WICK STRENGTH
// ==========================================

function analyzeCandleStrength(candle) {

  if (

    !candle ||

    ![

      candle.open,

      candle.high,

      candle.low,

      candle.close

    ].every(Number.isFinite)

  ) {

    return {

      valid: false,

      reason: 'CANDLE_OHLC_MISSING'

    };

  }

  const range = candle.high - candle.low;

  if (range <= 0) {

    return {

      valid: false,

      reason: 'ZERO_CANDLE_RANGE'

    };

  }

  const body = Math.abs(

    candle.close - candle.open

  );

  const upperWick = candle.high -

    Math.max(candle.open, candle.close);

  const lowerWick =

    Math.min(candle.open, candle.close) -

    candle.low;

  if (upperWick < 0 || lowerWick < 0) {

    return {

      valid: false,

      reason: 'INVALID_CANDLE_WICK'

    };

  }

  const bodyPercent = body / range * 100;

  const upperWickPercent =

    upperWick / range * 100;

  const lowerWickPercent =

    lowerWick / range * 100;

  const closeLocation =

    (candle.close - candle.low) / range;

  const bullish = candle.close > candle.open;

  const bearish = candle.close < candle.open;

  return {

    valid: true,

    bullish,

    bearish,

    body,

    range,

    bodyPercent,

    upperWickPercent,

    lowerWickPercent,

    closeLocation,

    strongBullish:

      bullish &&

      bodyPercent >=

        CONFIG.MIN_CANDLE_BODY_PERCENT &&

      closeLocation >=

        TECH_CONFIG.MIN_CLOSE_LOCATION &&

      upperWickPercent <=

        TECH_CONFIG.MAX_REJECTION_WICK_PERCENT,

    strongBearish:

      bearish &&

      bodyPercent >=

        CONFIG.MIN_CANDLE_BODY_PERCENT &&

      closeLocation <=

        1 - TECH_CONFIG.MIN_CLOSE_LOCATION &&

      lowerWickPercent <=

        TECH_CONFIG.MAX_REJECTION_WICK_PERCENT,

    indecision:

      bodyPercent < 25

  };

}

// ==========================================
// CONFIRMED SWING HIGH AND LOW
// ==========================================

function detectConfirmedSwings(

  candles,

  lookback = TECH_CONFIG.STRUCTURE_LOOKBACK

) {

  const highs = [];

  const lows = [];

  for (

    let i = lookback;

    i < candles.length - lookback;

    i++

  ) {

    const current = candles[i];

    const left = candles.slice(

      i - lookback,

      i

    );

    const right = candles.slice(

      i + 1,

      i + lookback + 1

    );

    const neighbours = [...left, ...right];

    if (

      neighbours.every(c =>

        current.high > c.high

      )

    ) {

      highs.push({

        price: current.high,

        timestamp: current.timestamp,

        confirmedAt:

          candles[i + lookback].timestamp

      });

    }

    if (

      neighbours.every(c =>

        current.low < c.low

      )

    ) {

      lows.push({

        price: current.low,

        timestamp: current.timestamp,

        confirmedAt:

          candles[i + lookback].timestamp

      });

    }

  }

  return {

    highs: highs.slice(-10),

    lows: lows.slice(-10)

  };

}

// ==========================================
// HH HL LH LL MARKET STRUCTURE
// ==========================================

function analyzeMarketStructure(candles) {

  const swings = detectConfirmedSwings(

    candles.slice(-100)

  );

  const highNow = swings.highs.at(-1);

  const highPrevious = swings.highs.at(-2);

  const lowNow = swings.lows.at(-1);

  const lowPrevious = swings.lows.at(-2);

  if (

    !highNow ||

    !highPrevious ||

    !lowNow ||

    !lowPrevious

  ) {

    return {

      valid: false,

      reason: 'CONFIRMED_SWINGS_MISSING'

    };

  }

  const higherHigh =

    highNow.price > highPrevious.price;

  const higherLow =

    lowNow.price > lowPrevious.price;

  const lowerHigh =

    highNow.price < highPrevious.price;

  const lowerLow =

    lowNow.price < lowPrevious.price;

  return {

    valid: true,

    higherHigh,

    higherLow,

    lowerHigh,

    lowerLow,

    bullishStructure:

      higherHigh && higherLow,

    bearishStructure:

      lowerHigh && lowerLow,

    structure:

      higherHigh && higherLow

        ? 'HH_HL'

        : lowerHigh && lowerLow

          ? 'LH_LL'

          : 'MIXED_STRUCTURE',

    latestSwingHigh: highNow.price,

    latestSwingLow: lowNow.price,

    previousSwingHigh: highPrevious.price,

    previousSwingLow: lowPrevious.price

  };

}

// ==========================================
// SUPPORT RESISTANCE ENGINE
// ==========================================

function calculateSupportResistance(candles) {

  const period =

    CONFIG.SUPPORT_RESISTANCE_LOOKBACK;

  if (candles.length < period + 1) {

    return {

      valid: false,

      reason: 'SUPPORT_RESISTANCE_HISTORY_MISSING'

    };

  }

  // Exclude latest candle to prevent
  // self-referencing breakout levels.

  const history = candles.slice(

    -(period + 1),

    -1

  );

  const support = Math.min(

    ...history.map(c => c.low)

  );

  const resistance = Math.max(

    ...history.map(c => c.high)

  );

  const latest = candles.at(-1);

  return {

    valid: true,

    support,

    resistance,

    range: resistance - support,

    resistanceBreakout:

      latest.close > resistance,

    supportBreakdown:

      latest.close < support,

    upperWickBreakout:

      latest.high > resistance &&

      latest.close <= resistance,

    lowerWickBreakdown:

      latest.low < support &&

      latest.close >= support

  };

}

// ==========================================
// PREVIOUS SESSION PIVOT POINTS
// ==========================================

function calculatePivotPoints(candles) {

  const today = istDate();

  const groups = new Map();

  for (const candle of candles) {

    const date = istDate(

      new Date(candle.timestamp)

    );

    if (date >= today) continue;

    if (!groups.has(date)) {

      groups.set(date, []);

    }

    groups.get(date).push(candle);

  }

  const previousDate = [

    ...groups.keys()

  ].sort().at(-1);

  const previous = groups.get(previousDate);

  if (

    !previous ||

    previous.length !== 75

  ) {

    return {

      valid: false,

      reason: 'COMPLETE_PREVIOUS_SESSION_REQUIRED'

    };

  }

  const expectedOpen = Date.parse(

    `${previousDate}T09:15:00+05:30`

  );

  for (let i = 0; i < previous.length; i++) {

    if (

      previous[i].timestamp !==

      expectedOpen + i * CANDLE_MS

    ) {

      return {

        valid: false,

        reason: 'PIVOT_SESSION_GAP'

      };

    }

  }

  const high = Math.max(

    ...previous.map(c => c.high)

  );

  const low = Math.min(

    ...previous.map(c => c.low)

  );

  const close = previous.at(-1).close;

  const pivot = (high + low + close) / 3;

  return {

    valid: true,

    sessionDate: previousDate,

    previousHigh: high,

    previousLow: low,

    previousClose: close,

    pivot,

    R1: 2 * pivot - low,

    S1: 2 * pivot - high,

    R2: pivot + high - low,

    S2: pivot - high + low,

    R3: high + 2 * (pivot - low),

    S3: low - 2 * (high - pivot),

    BC: (high + low) / 2,

    TC: 2 * pivot - (high + low) / 2

  };

}

console.log('[V17 CANDLE BODY STRENGTH READY]');

console.log('[UPPER LOWER WICK ANALYSIS READY]');

console.log('[HIGHER HIGH HIGHER LOW READY]');

console.log('[LOWER HIGH LOWER LOW READY]');

console.log('[CONFIRMED SWING ENGINE READY]');

console.log('[SUPPORT RESISTANCE READY]');

console.log('[PREVIOUS SESSION PIVOT READY]');

// ==========================================
// END OF PART 6B-1
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 6B-2 - ADVANCED PROTECTION ENGINE
// ==========================================

// ==========================================
// CONSOLIDATION DETECTION
// ==========================================

function analyzeConsolidation(

  candles,

  ema,

  adx,

  atr

) {

  if (

    candles.length < 10 ||

    !ema.valid ||

    !adx.valid ||

    !Number.isFinite(atr) ||

    atr <= 0

  ) {

    return {

      valid: false,

      reason: 'CONSOLIDATION_DATA_MISSING'

    };

  }

  const recent = candles.slice(-10);

  const high = Math.max(

    ...recent.map(c => c.high)

  );

  const low = Math.min(

    ...recent.map(c => c.low)

  );

  const range = high - low;

  const rangeATR = range / atr;

  const narrowRange =

    rangeATR <=

    TECH_CONFIG.CONSOLIDATION_ATR_RATIO;

  const weakADX =

    adx.adx < CONFIG.MIN_ADX;

  const compressedEMA =

    ema.emaGapPercent <

    CONFIG.MIN_EMA_GAP_PERCENT;

  const consolidating =

    (narrowRange && weakADX) ||

    (compressedEMA && weakADX);

  return {

    valid: true,

    consolidating,

    narrowRange,

    weakADX,

    compressedEMA,

    range,

    rangeATR,

    status:

      consolidating

        ? 'CONSOLIDATION_BLOCK'

        : 'TREND_ALLOWED'

  };

}

// ==========================================
// CONTINUOUS MOMENTUM DETECTION
// ==========================================

function analyzeContinuousMomentum(candles) {

  const count = CONFIG.MOMENTUM_CANDLES;

  if (candles.length < count + 1) {

    return {

      valid: false,

      reason: 'MOMENTUM_HISTORY_MISSING'

    };

  }

  const recent = candles.slice(-(count + 1));

  let bullishSteps = 0;

  let bearishSteps = 0;

  let bullishBodies = 0;

  let bearishBodies = 0;

  for (let i = 1; i < recent.length; i++) {

    const current = recent[i];

    const previous = recent[i - 1];

    if (

      current.timestamp - previous.timestamp !==

      CANDLE_MS

    ) {

      return {

        valid: false,

        reason: 'MOMENTUM_CANDLE_GAP'

      };

    }

    if (current.close > previous.close) {

      bullishSteps++;

    }

    if (current.close < previous.close) {

      bearishSteps++;

    }

    const strength = analyzeCandleStrength(

      current

    );

    if (strength.strongBullish) {

      bullishBodies++;

    }

    if (strength.strongBearish) {

      bearishBodies++;

    }

  }

  return {

    valid: true,

    bullishSteps,

    bearishSteps,

    bullishBodies,

    bearishBodies,

    continuousBullish:

      bullishSteps === count &&

      bullishBodies >= Math.ceil(count / 2),

    continuousBearish:

      bearishSteps === count &&

      bearishBodies >= Math.ceil(count / 2)

  };

}

// ==========================================
// ONE CANDLE SPIKE PROTECTION
// ==========================================

function analyzeCandleSpike(candles) {

  const latest = candles.at(-1);

  // Use ATR before the latest candle
  // so the spike cannot inflate its baseline.

  const previousATR = calculateATR(

    candles.slice(0, -1)

  );

  if (

    !latest ||

    !Number.isFinite(previousATR) ||

    previousATR <= 0

  ) {

    return {

      valid: false,

      reason: 'SPIKE_BASELINE_MISSING'

    };

  }

  const range = latest.high - latest.low;

  const rangeATR = range / previousATR;

  return {

    valid: true,

    range,

    previousATR,

    rangeATR,

    spikeDetected:

      rangeATR >

      TECH_CONFIG.MAX_CANDLE_ATR_RATIO

  };

}

// ==========================================
// FAKE BREAKOUT PROTECTION
// ==========================================

function analyzeBreakoutProtection(

  candles,

  levels,

  strength,

  volume,

  atr

) {

  if (

    !levels.valid ||

    !strength.valid ||

    !volume.valid ||

    !Number.isFinite(atr) ||

    atr <= 0

  ) {

    return {

      valid: false,

      reason: 'BREAKOUT_DATA_MISSING'

    };

  }

  const latest = candles.at(-1);

  const buffer =

    atr * TECH_CONFIG.BREAKOUT_BUFFER_ATR;

  const confirmedBullishBreakout =

    latest.close > levels.resistance + buffer &&

    strength.strongBullish &&

    volume.passed;

  const confirmedBearishBreakdown =

    latest.close < levels.support - buffer &&

    strength.strongBearish &&

    volume.passed;

  const fakeBullishBreakout =

    latest.high > levels.resistance &&

    (

      latest.close <= levels.resistance ||

      !strength.strongBullish ||

      !volume.passed

    );

  const fakeBearishBreakdown =

    latest.low < levels.support &&

    (

      latest.close >= levels.support ||

      !strength.strongBearish ||

      !volume.passed

    );

  return {

    valid: true,

    confirmedBullishBreakout,

    confirmedBearishBreakdown,

    fakeBullishBreakout,

    fakeBearishBreakdown,

    breakoutBuffer: buffer,

    requiresFollowThrough: true

  };

}

// ==========================================
// OVEREXTENSION PROTECTION
// ==========================================

function analyzeOverextension(

  ema,

  vwapRetest

) {

  if (

    !ema.valid ||

    !vwapRetest.valid ||

    !Number.isFinite(vwapRetest.distanceATR)

  ) {

    return {

      valid: false,

      reason: 'OVEREXTENSION_DATA_MISSING'

    };

  }

  const excessiveEMAGap = ema.overextended;

  const excessiveVWAPDistance =

    vwapRetest.distanceATR >

    TECH_CONFIG.MAX_VWAP_DISTANCE_ATR;

  return {

    valid: true,

    excessiveEMAGap,

    excessiveVWAPDistance,

    blocked:

      excessiveEMAGap ||

      excessiveVWAPDistance

  };

}

// ==========================================
// TECHNICAL WAIT RESPONSE
// ==========================================

function technicalWait(reason, extra = {}) {

  return {

    valid: false,

    signal: 'WAIT',

    direction: 'WAIT',

    tradeEntryAllowed: false,

    reason,

    ...extra

  };

}

// ==========================================
// UNIFIED V17 TECHNICAL ANALYSIS
// ==========================================

function analyzeAdvancedTechnicals(marketData) {

  if (

    !marketData?.valid ||

    marketData.source !== 'UPSTOX'

  ) {

    return technicalWait(

      'VERIFIED_UPSTOX_DATA_REQUIRED'

    );

  }

  const candles = marketData.candles;

  if (

    !Array.isArray(candles) ||

    candles.length < 50 ||

    !candles.every(c =>

      c.completed === true &&

      c.source === 'UPSTOX'

    ) ||

    !isFreshCandle(candles.at(-1))

  ) {

    return technicalWait(

      'COMPLETED_FRESH_CANDLES_REQUIRED'

    );

  }

  const futuresCandles =

    getTechnicalFuturesCandles(candles);

  const validFutures = futuresCandles.every(c =>

    [

      c.open,

      c.high,

      c.low,

      c.close,

      c.volume

    ].every(Number.isFinite) &&

    c.low > 0 &&

    c.volume >= 0

  );

  if (!validFutures) {

    return technicalWait(

      'FUTURES_TECHNICAL_DATA_MISSING'

    );

  }

  const ema = analyzeEMATrend(candles);

  const rsi = calculateRSI(candles);

  const atr = calculateATR(candles);

  const futuresATR = calculateATR(

    futuresCandles

  );

  const adx = calculateADX(candles);

  const vwap = calculateFuturesVWAP(candles);

  const vwapRetest = analyzeVWAPRetest(

    vwap,

    futuresATR

  );

  const volume = analyzeAdvancedVolume(

    candles

  );

  const strength = analyzeCandleStrength(

    candles.at(-1)

  );

  const structure = analyzeMarketStructure(

    candles

  );

  const levels = calculateSupportResistance(

    candles

  );

  const pivots = calculatePivotPoints(

    candles

  );

  const consolidation = analyzeConsolidation(

    candles,

    ema,

    adx,

    atr

  );

  const momentum = analyzeContinuousMomentum(

    candles

  );

  const spike = analyzeCandleSpike(candles);

  const breakout = analyzeBreakoutProtection(

    candles,

    levels,

    strength,

    volume,

    atr

  );

  const overextension = analyzeOverextension(

    ema,

    vwapRetest

  );

  const isStock =

    marketData.marketType === 'STOCK';

  const dailyTrend = isStock

    ? analyzeStockDailyTrend(

        marketData.dailyCandles

      )

    : null;

  const oi = marketData.oiPattern;

  // Remove full VWAP series from output
  // to reduce dashboard RAM consumption.

  const {

    series: ignoredSeries,

    ...vwapSummary

  } = vwap;

  const indicators = {

    ema,

    rsi,

    atr,

    futuresATR,

    adx,

    vwap: vwapSummary,

    vwapRetest,

    volume,

    strength,

    structure,

    levels,

    pivots,

    consolidation,

    momentum,

    spike,

    breakout,

    overextension,

    dailyTrend,

    oi

  };

  // ========================================
  // CRITICAL DATA VALIDATION
  // ========================================

  const criticalChecks = {

    EMA: ema.valid,

    RSI: Number.isFinite(rsi),

    ATR: Number.isFinite(atr) && atr > 0,

    ADX: adx.valid,

    VWAP: vwap.valid,

    VWAP_RETEST: vwapRetest.valid,

    VOLUME: volume.valid,

    CANDLE_STRENGTH: strength.valid,

    MARKET_STRUCTURE: structure.valid,

    SUPPORT_RESISTANCE: levels.valid,

    PIVOT: pivots.valid,

    CONSOLIDATION: consolidation.valid,

    MOMENTUM: momentum.valid,

    SPIKE: spike.valid,

    BREAKOUT: breakout.valid,

    OVEREXTENSION: overextension.valid,

    FUTURES_OI: oi?.valid === true,

    DAILY_TREND:

      !isStock ||

      dailyTrend?.valid === true

  };

  const missing = Object.entries(

    criticalChecks

  ).filter(([, passed]) =>

    !passed

  ).map(([name]) => name);

  if (missing.length) {

    return technicalWait(

      'CRITICAL_TECHNICAL_DATA_MISSING',

      {

        missing,

        indicators

      }

    );

  }

  // ========================================
  // BULLISH TECHNICAL CONDITIONS
  // ========================================

  const bullishConditions = {

    emaDirection:

      ema.trend === 'BULLISH',

    emaCrossOrContinuation:

      ema.crossUp ||

      ema.bullishContinuation,

    emaSlope: ema.bullishSlope,

    emaGap: ema.gapPassed,

    rsi:

      rsi >= CONFIG.RSI_BULLISH_MIN,

    adx:

      adx.passed && adx.bullish,

    vwap: vwap.aboveVWAP,

    vwapRetest:

      vwapRetest.bullishRetest,

    volume: volume.passed,

    candleStrength: strength.strongBullish,

    marketStructure:

      structure.bullishStructure,

    breakout:

      breakout.confirmedBullishBreakout,

    momentum:

      momentum.continuousBullish,

    futuresOI:

      oi.direction === 'BULLISH'

  };

  // ========================================
  // BEARISH TECHNICAL CONDITIONS
  // ========================================

  const bearishConditions = {

    emaDirection:

      ema.trend === 'BEARISH',

    emaCrossOrContinuation:

      ema.crossDown ||

      ema.bearishContinuation,

    emaSlope: ema.bearishSlope,

    emaGap: ema.gapPassed,

    rsi:

      rsi <= CONFIG.RSI_BEARISH_MAX,

    adx:

      adx.passed && adx.bearish,

    vwap: vwap.belowVWAP,

    vwapRetest:

      vwapRetest.bearishRetest,

    volume: volume.passed,

    candleStrength: strength.strongBearish,

    marketStructure:

      structure.bearishStructure,

    breakout:

      breakout.confirmedBearishBreakdown,

    momentum:

      momentum.continuousBearish,

    futuresOI:

      oi.direction === 'BEARISH'

  };

  if (isStock) {

    bullishConditions.dailyTrend =

      dailyTrend.bullish;

    bearishConditions.dailyTrend =

      dailyTrend.bearish;

  }

  // ========================================
  // COMMON PROTECTION FILTERS
  // ========================================

  const commonBlocks = [];

  if (consolidation.consolidating) {

    commonBlocks.push('CONSOLIDATION');

  }

  if (spike.spikeDetected) {

    commonBlocks.push('ONE_CANDLE_SPIKE');

  }

  if (overextension.blocked) {

    commonBlocks.push('OVEREXTENDED_PRICE');

  }

  if (!adx.passed) {

    commonBlocks.push('WEAK_ADX');

  }

  if (!volume.passed) {

    commonBlocks.push('LOW_RELATIVE_VOLUME');

  }

  const bullishBlocks = [...commonBlocks];

  const bearishBlocks = [...commonBlocks];

  if (breakout.fakeBullishBreakout) {

    bullishBlocks.push('FAKE_BULLISH_BREAKOUT');

  }

  if (breakout.fakeBearishBreakdown) {

    bearishBlocks.push('FAKE_BEARISH_BREAKDOWN');

  }

  if (isStock && !dailyTrend.bullish) {

    bullishBlocks.push('DAILY_TREND_NOT_BULLISH');

  }

  if (isStock && !dailyTrend.bearish) {

    bearishBlocks.push('DAILY_TREND_NOT_BEARISH');

  }

  const bullishPassed = Object.values(

    bullishConditions

  ).filter(Boolean).length;

  const bearishPassed = Object.values(

    bearishConditions

  ).filter(Boolean).length;

  return {

    valid: true,

    symbol: marketData.symbol,

    marketType: marketData.marketType,

    source: 'UPSTOX',

    candleTime: marketData.candleTime,

    generation: marketData.generation,

    indicators,

    bullishConditions,

    bearishConditions,

    bullishPassed,

    bearishPassed,

    totalConditions:

      Object.keys(bullishConditions).length,

    bullishBlocked:

      bullishBlocks.length > 0,

    bearishBlocked:

      bearishBlocks.length > 0,

    bullishBlocks,

    bearishBlocks,

    independentStockAnalysis: isStock,

    signal: 'WAIT',

    tradeEntryAllowed: false,

    reason: 'FINAL_SCORING_ENGINE_REQUIRED'

  };

}

// ==========================================
// MAIN TECHNICAL SCANNER
// ==========================================

async function scanAdvancedTechnicals(

  item,

  marketType

) {

  try {

    const data = await getScannerMarketData(

      item,

      marketType

    );

    const result = analyzeAdvancedTechnicals(

      data

    );

    console.log(

      '[V17 ADVANCED TECHNICALS]',

      JSON.stringify({

        symbol: item.symbol,

        marketType,

        valid: result.valid,

        bullish:

          result.bullishPassed ?? null,

        bearish:

          result.bearishPassed ?? null,

        total:

          result.totalConditions ?? null,

        ema9:

          result.indicators?.ema?.ema9 ?? null,

        ema15:

          result.indicators?.ema?.ema15 ?? null,

        rsi:

          result.indicators?.rsi ?? null,

        adx:

          result.indicators?.adx?.adx ?? null,

        volumeRatio:

          result.indicators?.volume?.rolling?.ratio

          ?? null,

        bullishBlocks:

          result.bullishBlocks || [],

        bearishBlocks:

          result.bearishBlocks || [],

        signal: 'WAIT',

        reason: result.reason

      })

    );

    return result;

  } catch (error) {

    logError('V17_TECHNICAL_SCAN', error);

    return technicalWait(error.message);

  }

}

// ==========================================
// PART 6 FINAL CONFIGURATION LOGS
// ==========================================

console.log('================================');

console.log('[V17 ADVANCED TECHNICAL ENGINE LOADED]');

console.log('[EMA 9/15 EXACT CROSS READY]');

console.log('[EMA CONTINUATION READY]');

console.log('[EMA SLOPE GAP PROTECTION READY]');

console.log('[FUTURES VWAP RETEST READY]');

console.log('[RSI ADX ATR READY]');

console.log('[RELATIVE VOLUME 1.5X READY]');

console.log('[TIME MATCHED VOLUME READY]');

console.log('[HH HL LH LL READY]');

console.log('[SUPPORT RESISTANCE PIVOT READY]');

console.log('[CANDLE BODY WICK ANALYSIS READY]');

console.log('[STOCK DAILY TREND READY]');

console.log('[FAKE BREAKOUT PROTECTION READY]');

console.log('[CONSOLIDATION PROTECTION READY]');

console.log('[ONE CANDLE SPIKE PROTECTION READY]');

console.log('[OVEREXTENSION PROTECTION READY]');

console.log('[CONTINUOUS MOMENTUM READY]');

console.log('[INDEPENDENT FNO STOCK ANALYSIS]');

console.log('[COMPLETED CANDLE ONLY]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[MISSING CRITICAL DATA = WAIT]');

console.log('[CASH STOCK SCANNER DISABLED]');

console.log('[MIDCPNIFTY DISABLED]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

console.log('================================');

// ==========================================
// END OF PART 6B-2
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 7A-1 - ADVANCED GAP ENGINE
// ==========================================

const GAP_CONFIG = Object.freeze({

  INDEX_MIN_GAP_PERCENT: 0.25,

  STOCK_MIN_GAP_PERCENT: 0.50,

  INDEX_LARGE_GAP_PERCENT: 1.00,

  STOCK_LARGE_GAP_PERCENT: 2.00,

  OPENING_RANGE_CANDLES: 2,

  REVERSAL_RETRACEMENT: 0.50,

  EXHAUSTION_ATR: 2.50,

  BREAKOUT_BUFFER_ATR: 0.10,

  MIN_MOMENTUM_VOLUME: 1.50,

  BIG_MOMENTUM_VOLUME: 2.00,

  BIG_MOMENTUM_ATR: 1.20,

  MIN_DEPTH_RATIO: 1.50,

  MAX_FUTURES_SPREAD_PERCENT: 0.20,

  MAX_OPENING_CONFIRMATIONS: 500

});

const GAP_ENGINE = {

  openingConfirmations: new Map(),

  results: new Map(),

  lastCleanup: null

};

// ==========================================
// GAP ENGINE WAIT RESPONSE
// ==========================================

function gapWait(reason, extra = {}) {

  return {

    valid: false,

    pattern: 'WAIT',

    direction: 'WAIT',

    signal: 'WAIT',

    tradeEntryAllowed: false,

    reason,

    ...extra

  };

}

// ==========================================
// VERIFIED OPENING SESSION
// ==========================================

function getVerifiedOpeningSession(candles) {

  if (!Array.isArray(candles)) {

    return gapWait('CANDLES_MISSING');

  }

  const session = getTechnicalSessionCandles(

    candles

  );

  if (!session.length) {

    return gapWait('OPENING_SESSION_MISSING');

  }

  const openingTime = Date.parse(

    `${istDate()}T09:15:00+05:30`

  );

  const now = Date.now();

  for (let i = 0; i < session.length; i++) {

    const candle = session[i];

    if (

      candle.source !== 'UPSTOX' ||

      candle.completed !== true ||

      candle.timestamp !==

        openingTime + i * CANDLE_MS ||

      candle.timestamp + CANDLE_MS > now ||

      ![

        candle.open,

        candle.high,

        candle.low,

        candle.close

      ].every(Number.isFinite) ||

      candle.low <= 0 ||

      candle.high < Math.max(

        candle.open,

        candle.close

      ) ||

      candle.low > Math.min(

        candle.open,

        candle.close

      )

    ) {

      return gapWait(

        'OPENING_CANDLE_VALIDATION_FAILED'

      );

    }

  }

  return {

    valid: true,

    session,

    first: session[0],

    latest: session.at(-1),

    openingTime,

    completedCandles: session.length

  };

}

// ==========================================
// PREVIOUS COMPLETED SESSION CLOSE
// ==========================================

function getVerifiedPreviousClose(candles) {

  const today = istDate();

  const previous = candles.filter(c =>

    c.completed === true &&

    c.source === 'UPSTOX' &&

    istDate(new Date(c.timestamp)) < today

  ).at(-1);

  if (

    !previous ||

    !Number.isFinite(previous.close) ||

    previous.close <= 0

  ) {

    return null;

  }

  const date = istDate(

    new Date(previous.timestamp)

  );

  const expected = Date.parse(

    `${date}T15:25:00+05:30`

  );

  if (previous.timestamp !== expected) {

    return null;

  }

  return {

    close: previous.close,

    date,

    timestamp: previous.timestamp

  };

}

// ==========================================
// GAP UP DOWN FLAT DETECTION
// ==========================================

function detectOpeningGap(marketData) {

  if (

    !marketData?.valid ||

    marketData.source !== 'UPSTOX'

  ) {

    return gapWait('UPSTOX_DATA_REQUIRED');

  }

  const candles = marketData.candles;

  const opening = getVerifiedOpeningSession(

    candles

  );

  if (!opening.valid) return opening;

  const previous = getVerifiedPreviousClose(

    candles

  );

  if (!previous) {

    return gapWait('PREVIOUS_CLOSE_MISSING');

  }

  const isStock =

    marketData.marketType === 'STOCK';

  const minimumGap = isStock

    ? GAP_CONFIG.STOCK_MIN_GAP_PERCENT

    : GAP_CONFIG.INDEX_MIN_GAP_PERCENT;

  const largeGap = isStock

    ? GAP_CONFIG.STOCK_LARGE_GAP_PERCENT

    : GAP_CONFIG.INDEX_LARGE_GAP_PERCENT;

  const gapPercent = percentChange(

    opening.first.open,

    previous.close

  );

  if (!Number.isFinite(gapPercent)) {

    return gapWait('GAP_CALCULATION_FAILED');

  }

  const gapType =

    gapPercent >= minimumGap

      ? 'GAP_UP'

      : gapPercent <= -minimumGap

        ? 'GAP_DOWN'

        : 'FLAT_OPENING';

  return {

    valid: true,

    gapType,

    gapPercent,

    gapPoints:

      opening.first.open - previous.close,

    previousClose: previous.close,

    previousSessionDate: previous.date,

    openingPrice: opening.first.open,

    currentPrice: opening.latest.close,

    largeGap:

      Math.abs(gapPercent) >= largeGap,

    source: 'UPSTOX'

  };

}

// ==========================================
// 09:15 - 09:25 OPENING RANGE
// ==========================================

function calculateOpeningRange(candles) {

  const opening = getVerifiedOpeningSession(

    candles

  );

  if (!opening.valid) return opening;

  if (

    opening.session.length <

      GAP_CONFIG.OPENING_RANGE_CANDLES

  ) {

    return gapWait(

      'OPENING_RANGE_FORMING'

    );

  }

  const rangeCandles = opening.session.slice(

    0,

    GAP_CONFIG.OPENING_RANGE_CANDLES

  );

  const high = Math.max(

    ...rangeCandles.map(c => c.high)

  );

  const low = Math.min(

    ...rangeCandles.map(c => c.low)

  );

  return {

    valid: true,

    high,

    low,

    midpoint: (high + low) / 2,

    range: high - low,

    openingPrice: rangeCandles[0].open,

    completedAt:

      rangeCandles.at(-1).timestamp +

      CANDLE_MS,

    breakoutReady:

      opening.session.length >

        GAP_CONFIG.OPENING_RANGE_CANDLES

  };

}

// ==========================================
// OPENING RANGE BREAKOUT BREAKDOWN
// ==========================================

function analyzeOpeningRangeBreakout(

  candles,

  technical

) {

  const range = calculateOpeningRange(

    candles

  );

  if (!range.valid) return range;

  if (!range.breakoutReady) {

    return {

      ...range,

      valid: true,

      direction: 'WAIT',

      bullishBreakout: false,

      bearishBreakdown: false,

      reason: 'WAIT_FOR_POST_RANGE_CANDLE'

    };

  }

  const latest = candles.at(-1);

  const atr = calculateATR(

    candles.slice(0, -1)

  );

  const strength = analyzeCandleStrength(

    latest

  );

  const volume = technical?.indicators?.volume;

  if (

    !strength.valid ||

    !volume?.valid ||

    !Number.isFinite(atr) ||

    atr <= 0

  ) {

    return gapWait('ORB_DATA_MISSING');

  }

  const buffer =

    atr * GAP_CONFIG.BREAKOUT_BUFFER_ATR;

  const bullishBreakout =

    latest.close > range.high + buffer &&

    strength.strongBullish &&

    volume.passed;

  const bearishBreakdown =

    latest.close < range.low - buffer &&

    strength.strongBearish &&

    volume.passed;

  return {

    ...range,

    valid: true,

    bullishBreakout,

    bearishBreakdown,

    fakeBullishBreakout:

      latest.high > range.high &&

      latest.close <= range.high,

    fakeBearishBreakdown:

      latest.low < range.low &&

      latest.close >= range.low,

    direction:

      bullishBreakout

        ? 'BULLISH'

        : bearishBreakdown

          ? 'BEARISH'

          : 'WAIT',

    buffer,

    source: 'UPSTOX'

  };

}

console.log('[V17 GAP DETECTION LOADED]');

console.log('[GAP UP DOWN FLAT READY]');

console.log('[OPENING RANGE 09:15-09:25 READY]');

console.log('[OPENING RANGE BREAKOUT READY]');

// ==========================================
// END OF PART 7A-1
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 7A-2 - GAP PATTERN INTELLIGENCE
// ==========================================

function analyzeGapPatterns(

  marketData,

  technical

) {

  const gap = detectOpeningGap(

    marketData

  );

  if (!gap.valid) return gap;

  const candles = marketData.candles;

  const opening = getVerifiedOpeningSession(

    candles

  );

  if (!opening.valid) return opening;

  const latest = opening.latest;

  const strength = analyzeCandleStrength(

    latest

  );

  const vwap = technical?.indicators?.vwap;

  const volume = technical?.indicators?.volume;

  if (

    !strength.valid ||

    !vwap?.valid ||

    !volume?.valid

  ) {

    return gapWait(

      'GAP_CONFIRMATION_DATA_MISSING',

      { gap }

    );

  }

  const priceAboveOpen =

    latest.close > gap.openingPrice;

  const priceBelowOpen =

    latest.close < gap.openingPrice;

  const gapSize = Math.abs(gap.gapPoints);

  let retracement = null;

  if (gapSize > 0) {

    retracement =

      gap.gapType === 'GAP_UP'

        ? (

            gap.openingPrice -

            latest.close

          ) / gapSize

        : gap.gapType === 'GAP_DOWN'

          ? (

              latest.close -

              gap.openingPrice

            ) / gapSize

          : null;

  }

  const bullishConfirmation =

    strength.strongBullish &&

    vwap.aboveVWAP &&

    volume.passed;

  const bearishConfirmation =

    strength.strongBearish &&

    vwap.belowVWAP &&

    volume.passed;

  let pattern = 'WAIT';

  let direction = 'WAIT';

  // ========================================
  // GAP UP CONTINUATION
  // ========================================

  if (

    gap.gapType === 'GAP_UP' &&

    priceAboveOpen &&

    bullishConfirmation

  ) {

    pattern = 'GAP_UP_CONTINUATION';

    direction = 'BULLISH';

  }

  // ========================================
  // GAP UP REVERSAL
  // ========================================

  else if (

    gap.gapType === 'GAP_UP' &&

    priceBelowOpen &&

    retracement >=

      GAP_CONFIG.REVERSAL_RETRACEMENT &&

    bearishConfirmation

  ) {

    pattern = 'GAP_UP_REVERSAL';

    direction = 'BEARISH';

  }

  // ========================================
  // GAP DOWN CONTINUATION
  // ========================================

  else if (

    gap.gapType === 'GAP_DOWN' &&

    priceBelowOpen &&

    bearishConfirmation

  ) {

    pattern = 'GAP_DOWN_CONTINUATION';

    direction = 'BEARISH';

  }

  // ========================================
  // GAP DOWN REVERSAL
  // ========================================

  else if (

    gap.gapType === 'GAP_DOWN' &&

    priceAboveOpen &&

    retracement >=

      GAP_CONFIG.REVERSAL_RETRACEMENT &&

    bullishConfirmation

  ) {

    pattern = 'GAP_DOWN_REVERSAL';

    direction = 'BULLISH';

  }

  // ========================================
  // FLAT OPENING
  // ========================================

  else if (

    gap.gapType === 'FLAT_OPENING'

  ) {

    pattern = 'FLAT_OPENING';

    direction = 'WAIT';

  }

  return {

    valid: true,

    ...gap,

    pattern,

    direction,

    retracementPercent:

      retracement === null

        ? null

        : retracement * 100,

    gapFilled:

      gap.gapType === 'GAP_UP'

        ? opening.session.some(c =>

            c.low <= gap.previousClose

          )

        : gap.gapType === 'GAP_DOWN'

          ? opening.session.some(c =>

              c.high >= gap.previousClose

            )

          : null,

    bullishConfirmation,

    bearishConfirmation,

    priceAboveOpen,

    priceBelowOpen,

    tradeEntryAllowed: false,

    signal: 'WAIT',

    source: 'UPSTOX'

  };

}

// ==========================================
// GAP EXHAUSTION PROTECTION
// ==========================================

function analyzeGapExhaustion(

  marketData,

  gapPattern

) {

  if (!gapPattern?.valid) {

    return gapWait('GAP_PATTERN_MISSING');

  }

  const candles = marketData.candles;

  const opening = getVerifiedOpeningSession(

    candles

  );

  if (!opening.valid) return opening;

  const previousCandles = candles.filter(c =>

    c.timestamp < opening.openingTime

  );

  const previousATR = calculateATR(

    previousCandles

  );

  if (

    !Number.isFinite(previousATR) ||

    previousATR <= 0

  ) {

    return gapWait('PRE_OPEN_ATR_MISSING');

  }

  const latest = opening.latest;

  const strength = analyzeCandleStrength(

    latest

  );

  if (!strength.valid) {

    return gapWait('CANDLE_STRENGTH_MISSING');

  }

  const gapATR =

    Math.abs(gapPattern.gapPoints) /

    previousATR;

  const largeGapATR =

    gapATR >= GAP_CONFIG.EXHAUSTION_ATR;

  const bullishExhaustion =

    gapPattern.gapType === 'GAP_UP' &&

    largeGapATR &&

    (

      strength.upperWickPercent >= 40 ||

      strength.strongBearish ||

      latest.close < gapPattern.openingPrice

    );

  const bearishExhaustion =

    gapPattern.gapType === 'GAP_DOWN' &&

    largeGapATR &&

    (

      strength.lowerWickPercent >= 40 ||

      strength.strongBullish ||

      latest.close > gapPattern.openingPrice

    );

  return {

    valid: true,

    gapATR,

    previousATR,

    largeGapATR,

    bullishExhaustion,

    bearishExhaustion,

    blockBullishContinuation:

      bullishExhaustion,

    blockBearishContinuation:

      bearishExhaustion,

    status:

      bullishExhaustion

        ? 'GAP_UP_EXHAUSTION'

        : bearishExhaustion

          ? 'GAP_DOWN_EXHAUSTION'

          : 'NO_EXHAUSTION_DETECTED'

  };

}

// ==========================================
// EARLY REVERSAL WARNING
// ==========================================

function analyzeEarlyReversal(

  marketData,

  technical

) {

  const candles = marketData.candles;

  if (

    !Array.isArray(candles) ||

    candles.length < 3

  ) {

    return gapWait('REVERSAL_HISTORY_MISSING');

  }

  const latest = candles.at(-1);

  const previous = candles.at(-2);

  if (

    latest.timestamp - previous.timestamp !==

    CANDLE_MS

  ) {

    return gapWait('REVERSAL_CANDLE_GAP');

  }

  const strength = analyzeCandleStrength(

    latest

  );

  const ema = technical?.indicators?.ema;

  const vwap = technical?.indicators?.vwap;

  const volume = technical?.indicators?.volume;

  if (

    !strength.valid ||

    !ema?.valid ||

    !vwap?.valid ||

    !volume?.valid

  ) {

    return gapWait('REVERSAL_DATA_MISSING');

  }

  const bullishReversal =

    strength.strongBullish &&

    latest.close > previous.high &&

    vwap.crossUp &&

    volume.passed;

  const bearishReversal =

    strength.strongBearish &&

    latest.close < previous.low &&

    vwap.crossDown &&

    volume.passed;

  return {

    valid: true,

    bullishReversal,

    bearishReversal,

    emaCrossUp: ema.crossUp,

    emaCrossDown: ema.crossDown,

    warning:

      bullishReversal

        ? 'EARLY_BULLISH_REVERSAL'

        : bearishReversal

          ? 'EARLY_BEARISH_REVERSAL'

          : 'NONE',

    requiresFurtherConfirmation: true,

    tradeEntryAllowed: false

  };

}

console.log('[ALL FOUR GAP PATTERNS READY]');

console.log('[FLAT OPENING DETECTION READY]');

console.log('[GAP EXHAUSTION PROTECTION READY]');

console.log('[EARLY REVERSAL WARNING READY]');

// ==========================================
// END OF PART 7A-2
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 7B-1 - MARKET DEPTH INTELLIGENCE
// ==========================================

const DEPTH_ENGINE = {

  quotes: new Map(),

  maxQuotes: 250

};

// ==========================================
// VALIDATE UPSTOX FUTURES QUOTE
// ==========================================

function analyzeFuturesMarketDepth(

  quote,

  expectedKey

) {

  if (

    !quote ||

    !expectedKey ||

    quote.instrument_token !== expectedKey ||

    !/^(NSE_FO|BSE_FO)\|/.test(expectedKey)

  ) {

    return gapWait('FUTURES_QUOTE_MISMATCH');

  }

  const timestamp = parseMarketTimestamp(

    quote.timestamp

  );

  const age = timestamp === null

    ? Infinity

    : Date.now() - timestamp;

  if (

    age < 0 ||

    age > CONFIG.QUOTE_MAX_AGE_MS

  ) {

    return gapWait('MARKET_DEPTH_STALE');

  }

  const buyDepth = quote.depth?.buy;

  const sellDepth = quote.depth?.sell;

  if (

    !Array.isArray(buyDepth) ||

    !Array.isArray(sellDepth) ||

    !buyDepth.length ||

    !sellDepth.length

  ) {

    return gapWait('MARKET_DEPTH_MISSING');

  }

  const normalize = rows =>

    rows.slice(0, 5).map(row => ({

      price: safeNumber(row.price),

      quantity: safeNumber(row.quantity)

    })).filter(row =>

      row.price !== null &&

      row.quantity !== null &&

      row.price > 0 &&

      row.quantity > 0

    );

  const bids = normalize(buyDepth)

    .sort((a, b) => b.price - a.price);

  const asks = normalize(sellDepth)

    .sort((a, b) => a.price - b.price);

  if (!bids.length || !asks.length) {

    return gapWait('VALID_DEPTH_LEVELS_MISSING');

  }

  const bestBid = bids[0].price;

  const bestAsk = asks[0].price;

  if (bestAsk <= bestBid) {

    return gapWait('INVALID_BID_ASK_SPREAD');

  }

  const bidQuantity = bids.reduce(

    (sum, row) => sum + row.quantity,

    0

  );

  const askQuantity = asks.reduce(

    (sum, row) => sum + row.quantity,

    0

  );

  const midpoint = (bestBid + bestAsk) / 2;

  const spreadPercent =

    (bestAsk - bestBid) / midpoint * 100;

  const buyingRatio =

    bidQuantity / askQuantity;

  const sellingRatio =

    askQuantity / bidQuantity;

  const imbalancePercent =

    (

      bidQuantity - askQuantity

    ) /

    (

      bidQuantity + askQuantity

    ) * 100;

  const liquidityPassed =

    spreadPercent <=

      GAP_CONFIG.MAX_FUTURES_SPREAD_PERCENT;

  return {

    valid: true,

    instrumentKey: expectedKey,

    source: 'UPSTOX',

    timestamp,

    bestBid,

    bestAsk,

    bidQuantity,

    askQuantity,

    buyingRatio,

    sellingRatio,

    imbalancePercent,

    spreadPercent,

    liquidityPassed,

    buyingPressure:

      liquidityPassed &&

      buyingRatio >=

        GAP_CONFIG.MIN_DEPTH_RATIO,

    sellingPressure:

      liquidityPassed &&

      sellingRatio >=

        GAP_CONFIG.MIN_DEPTH_RATIO,

    calculationType:

      'VISIBLE_ORDER_BOOK_IMBALANCE',

    actualExecutedBuySellVolume: null,

    tradeEntryAllowed: false

  };

}

// ==========================================
// LIVE UPSTOX DEPTH REQUEST
// ==========================================

async function getLiveFuturesDepth(

  futureKey,

  marketType

) {

  if (

    typeof futureKey !== 'string' ||

    !/^(NSE_FO|BSE_FO)\|/.test(futureKey)

  ) {

    return gapWait('INVALID_FUTURES_KEY');

  }

  const cached = getLimitedCache(

    DEPTH_ENGINE.quotes,

    futureKey

  );

  if (

    cached &&

    Date.now() - cached.timestamp >= 0 &&

    Date.now() - cached.timestamp <= 3000

  ) {

    return cached;

  }

  try {

    const response = await getBatchMarketQuotes(

      [futureKey],

      marketType === 'INDEX'

        ? 'INDEX'

        : 'STOCK'

    );

    const quote = response.quotes.get(

      futureKey

    );

    const result = analyzeFuturesMarketDepth(

      quote,

      futureKey

    );

    if (result.valid) {

      setLimitedCache(

        DEPTH_ENGINE.quotes,

        futureKey,

        result,

        DEPTH_ENGINE.maxQuotes

      );

    }

    return result;

  } catch (error) {

    logError('V17_MARKET_DEPTH', error);

    return gapWait('MARKET_DEPTH_API_FAILED');

  }

}

// ==========================================
// BIG MOMENTUM DETECTION
// ==========================================

function analyzeBigMomentum(

  marketData,

  technical,

  depth

) {

  const candles = marketData.candles;

  if (

    !Array.isArray(candles) ||

    candles.length < 30

  ) {

    return gapWait('MOMENTUM_HISTORY_MISSING');

  }

  const latest = candles.at(-1);

  const previous = candles.at(-2);

  const atr = calculateATR(

    candles.slice(0, -1)

  );

  const strength = analyzeCandleStrength(

    latest

  );

  const volume = technical?.indicators?.volume;

  const adx = technical?.indicators?.adx;

  const vwap = technical?.indicators?.vwap;

  if (

    !strength.valid ||

    !volume?.valid ||

    !adx?.valid ||

    !vwap?.valid ||

    !depth?.valid ||

    !Number.isFinite(atr) ||

    atr <= 0

  ) {

    return gapWait('BIG_MOMENTUM_DATA_MISSING');

  }

  const priceChange =

    latest.close - previous.close;

  const bodyATR = strength.body / atr;

  const volumeRatio = volume.rolling?.ratio;

  if (!Number.isFinite(volumeRatio)) {

    return gapWait('VOLUME_RATIO_MISSING');

  }

  const highVolume =

    volume.passed &&

    volumeRatio >=

      GAP_CONFIG.BIG_MOMENTUM_VOLUME;

  const strongMovement =

    bodyATR >=

      GAP_CONFIG.BIG_MOMENTUM_ATR;

  const spikeBlocked =

    technical.indicators.spike?.valid !== true ||

    technical.indicators.spike.spikeDetected;

  const bullishMomentum =

    priceChange > 0 &&

    strength.strongBullish &&

    highVolume &&

    strongMovement &&

    adx.passed &&

    adx.bullish &&

    vwap.aboveVWAP &&

    depth.buyingPressure &&

    depth.liquidityPassed &&

    !spikeBlocked;

  const bearishMomentum =

    priceChange < 0 &&

    strength.strongBearish &&

    highVolume &&

    strongMovement &&

    adx.passed &&

    adx.bearish &&

    vwap.belowVWAP &&

    depth.sellingPressure &&

    depth.liquidityPassed &&

    !spikeBlocked;

  return {

    valid: true,

    bullishMomentum,

    bearishMomentum,

    priceChange,

    bodyATR,

    volumeRatio,

    highVolume,

    strongMovement,

    spikeBlocked,

    direction:

      bullishMomentum

        ? 'BULLISH'

        : bearishMomentum

          ? 'BEARISH'

          : 'WAIT',

    signal: 'WAIT',

    tradeEntryAllowed: false

  };

}

// ==========================================
// CONTINUOUS BULLISH BEARISH MOMENTUM
// ==========================================

function analyzeSustainedMomentum(

  marketData,

  technical,

  depth

) {

  const momentum = analyzeContinuousMomentum(

    marketData.candles

  );

  const ema = technical?.indicators?.ema;

  const volume = technical?.indicators?.volume;

  const adx = technical?.indicators?.adx;

  const vwap = technical?.indicators?.vwap;

  if (

    !momentum.valid ||

    !ema?.valid ||

    !volume?.valid ||

    !adx?.valid ||

    !vwap?.valid ||

    !depth?.valid

  ) {

    return gapWait(

      'SUSTAINED_MOMENTUM_DATA_MISSING'

    );

  }

  return {

    valid: true,

    bullish:

      momentum.continuousBullish &&

      ema.bullishSlope &&

      ema.trend === 'BULLISH' &&

      volume.passed &&

      adx.passed &&

      adx.bullish &&

      vwap.aboveVWAP &&

      depth.buyingPressure &&

      depth.liquidityPassed,

    bearish:

      momentum.continuousBearish &&

      ema.bearishSlope &&

      ema.trend === 'BEARISH' &&

      volume.passed &&

      adx.passed &&

      adx.bearish &&

      vwap.belowVWAP &&

      depth.sellingPressure &&

      depth.liquidityPassed,

    candles: CONFIG.MOMENTUM_CANDLES,

    bullishSteps: momentum.bullishSteps,

    bearishSteps: momentum.bearishSteps,

    source: 'UPSTOX'

  };

}

console.log('[V17 BIG MOMENTUM ENGINE READY]');

console.log('[CONTINUOUS BULLISH MOMENTUM READY]');

console.log('[CONTINUOUS BEARISH MOMENTUM READY]');

console.log('[LIVE FUTURES MARKET DEPTH READY]');

console.log('[BUYING SELLING PRESSURE READY]');

console.log('[BID ASK LIQUIDITY PROTECTION READY]');

// ==========================================
// END OF PART 7B-1
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 7B-2 - OPENING CONFIRMATION ENGINE
// ==========================================

function analyzeOpeningConfirmation(

  marketData,

  technical

) {

  const opening = getVerifiedOpeningSession(

    marketData.candles

  );

  if (!opening.valid) return opening;

  const first = opening.session[0];

  const second = opening.session[1];

  const firstStrength =

    analyzeCandleStrength(first);

  if (!firstStrength.valid) {

    return gapWait('FIRST_CANDLE_INVALID');

  }

  const firstDirection =

    firstStrength.strongBullish

      ? 'BULLISH'

      : firstStrength.strongBearish

        ? 'BEARISH'

        : 'NEUTRAL';

  const result = {

    valid: true,

    symbol: marketData.symbol,

    marketType: marketData.marketType,

    date: istDate(),

    firstConfirmation: {

      time: '09:20',

      direction: firstDirection,

      open: first.open,

      close: first.close,

      high: first.high,

      low: first.low,

      bodyPercent: firstStrength.bodyPercent,

      candleTime: first.timestamp,

      completed: true

    },

    secondConfirmation: null,

    direction: 'WAIT',

    pattern: 'FIRST_CANDLE_WATCH',

    signal: 'WAIT',

    tradeEntryAllowed: false

  };

  if (!second) return result;

  const secondStrength =

    analyzeCandleStrength(second);

  if (!secondStrength.valid) {

    return gapWait('SECOND_CANDLE_INVALID');

  }

  const secondDirection =

    secondStrength.strongBullish

      ? 'BULLISH'

      : secondStrength.strongBearish

        ? 'BEARISH'

        : 'NEUTRAL';

  result.secondConfirmation = {

    time: '09:25',

    direction: secondDirection,

    open: second.open,

    close: second.close,

    high: second.high,

    low: second.low,

    bodyPercent: secondStrength.bodyPercent,

    candleTime: second.timestamp,

    completed: true

  };

  const bullishContinuation =

    firstDirection === 'BULLISH' &&

    secondDirection === 'BULLISH' &&

    second.close > first.high;

  const bearishContinuation =

    firstDirection === 'BEARISH' &&

    secondDirection === 'BEARISH' &&

    second.close < first.low;

  const bullishReversal =

    firstDirection === 'BEARISH' &&

    secondDirection === 'BULLISH' &&

    second.close > first.high;

  const bearishReversal =

    firstDirection === 'BULLISH' &&

    secondDirection === 'BEARISH' &&

    second.close < first.low;

  if (bullishContinuation) {

    result.pattern = 'BULLISH_CONTINUATION';

    result.direction = 'BULLISH';

  } else if (bearishContinuation) {

    result.pattern = 'BEARISH_CONTINUATION';

    result.direction = 'BEARISH';

  } else if (bullishReversal) {

    result.pattern = 'BULLISH_REVERSAL';

    result.direction = 'BULLISH';

  } else if (bearishReversal) {

    result.pattern = 'BEARISH_REVERSAL';

    result.direction = 'BEARISH';

  } else {

    result.pattern = 'OPENING_CONFLICT_WAIT';

  }

  return result;

}

// ==========================================
// OPENING CONFIRMATION CACHE
// ==========================================

function saveOpeningConfirmation(result) {

  if (!result?.valid || !result.symbol) {

    return false;

  }

  const key = [

    result.date,

    result.marketType,

    result.symbol

  ].join(':');

  setLimitedCache(

    GAP_ENGINE.openingConfirmations,

    key,

    result,

    GAP_CONFIG.MAX_OPENING_CONFIRMATIONS

  );

  return true;

}

// ==========================================
// OPENING CACHE CLEANUP
// ==========================================

function cleanupOpeningConfirmations() {

  const today = istDate();

  for (const [key, value] of

    GAP_ENGINE.openingConfirmations

  ) {

    if (value.date !== today) {

      GAP_ENGINE.openingConfirmations.delete(

        key

      );

    }

  }

  for (const [key, value] of

    DEPTH_ENGINE.quotes

  ) {

    if (

      Date.now() - value.timestamp >

        CONFIG.QUOTE_MAX_AGE_MS

    ) {

      DEPTH_ENGINE.quotes.delete(key);

    }

  }

  GAP_ENGINE.lastCleanup = Date.now();

}

// ==========================================
// SCANNER UNIVERSE VALIDATION
// ==========================================

function isV17MomentumUniverse(

  marketData

) {

  if (!marketData?.symbol) return false;

  if (marketData.marketType === 'INDEX') {

    return INDEX_NAMES.includes(

      marketData.symbol

    );

  }

  if (marketData.marketType === 'STOCK') {

    return state.stocks.some(stock =>

      stock.symbol === marketData.symbol

    );

  }

  return false;

}

// ==========================================
// UNIFIED GAP AND MOMENTUM ENGINE
// ==========================================

async function analyzeAdvancedGapMomentum(

  marketData,

  technical

) {

  if (

    !marketData?.valid ||

    marketData.source !== 'UPSTOX' ||

    !isV17MomentumUniverse(marketData)

  ) {

    return gapWait('INVALID_SCANNER_UNIVERSE');

  }

  if (

    !validateMasterGeneration(

      marketData.generation

    )

  ) {

    return gapWait('INSTRUMENT_MASTER_CHANGED');

  }

  const candles = marketData.candles;

  if (

    !Array.isArray(candles) ||

    !candles.length ||

    !isFreshCandle(candles.at(-1))

  ) {

    return gapWait('FRESH_CANDLE_REQUIRED');

  }

  cleanupOpeningConfirmations();

  const opening = analyzeOpeningConfirmation(

    marketData,

    technical

  );

  saveOpeningConfirmation(opening);

  const gap = analyzeGapPatterns(

    marketData,

    technical

  );

  const exhaustion = analyzeGapExhaustion(

    marketData,

    gap

  );

  const openingRange =

    analyzeOpeningRangeBreakout(

      candles,

      technical

    );

  const reversal = analyzeEarlyReversal(

    marketData,

    technical

  );

  const futureKey =

    candles.at(-1).futureKey;

  const volume = technical?.indicators?.volume;

  const strength = technical?.indicators?.strength;

  // Avoid additional REST depth requests
  // for weak candidates.

  const depthCandidate =

    volume?.valid === true &&

    volume.passed === true &&

    (

      strength?.strongBullish ||

      strength?.strongBearish

    );

  const depth = depthCandidate

    ? await getLiveFuturesDepth(

        futureKey,

        marketData.marketType

      )

    : gapWait('DEPTH_CANDIDATE_NOT_QUALIFIED');

  const bigMomentum = analyzeBigMomentum(

    marketData,

    technical,

    depth

  );

  const sustainedMomentum =

    analyzeSustainedMomentum(

      marketData,

      technical,

      depth

    );

  if (

    !validateMasterGeneration(

      marketData.generation

    ) ||

    !isFreshCandle(candles.at(-1))

  ) {

    return gapWait('SCAN_DATA_EXPIRED');

  }

  const bullishBlocks = [

    ...(technical?.bullishBlocks || [])

  ];

  const bearishBlocks = [

    ...(technical?.bearishBlocks || [])

  ];

  const commonBlocks = [];

  if (!technical?.valid) {

    commonBlocks.push(

      'TECHNICAL_VALIDATION_INCOMPLETE'

    );

  }

  if (!gap.valid) {

    commonBlocks.push('GAP_DATA_MISSING');

  }

  if (!exhaustion.valid) {

    commonBlocks.push(

      'EXHAUSTION_DATA_MISSING'

    );

  }

  if (!depth.valid) {

    commonBlocks.push('MARKET_DEPTH_MISSING');

  }

  if (

    depth.valid &&

    !depth.liquidityPassed

  ) {

    commonBlocks.push('LOW_LIQUIDITY');

  }

  if (!opening.secondConfirmation) {

    commonBlocks.push(

      'SECOND_OPENING_CONFIRMATION_PENDING'

    );

  }

  if (exhaustion.blockBullishContinuation) {

    bullishBlocks.push('GAP_UP_EXHAUSTION');

  }

  if (exhaustion.blockBearishContinuation) {

    bearishBlocks.push('GAP_DOWN_EXHAUSTION');

  }

  if (openingRange.fakeBullishBreakout) {

    bullishBlocks.push(

      'FAKE_OPENING_RANGE_BREAKOUT'

    );

  }

  if (openingRange.fakeBearishBreakdown) {

    bearishBlocks.push(

      'FAKE_OPENING_RANGE_BREAKDOWN'

    );

  }

  bullishBlocks.push(...commonBlocks);

  bearishBlocks.push(...commonBlocks);

  const bullishConditions = {

    gapContinuation:

      gap.pattern === 'GAP_UP_CONTINUATION',

    gapReversal:

      gap.pattern === 'GAP_DOWN_REVERSAL',

    openingRangeBreakout:

      openingRange.bullishBreakout === true,

    bigMomentum:

      bigMomentum.bullishMomentum === true,

    sustainedMomentum:

      sustainedMomentum.bullish === true,

    buyingPressure:

      depth.buyingPressure === true,

    liquidity:

      depth.liquidityPassed === true,

    earlyReversal:

      reversal.bullishReversal === true,

    openingConfirmation:

      opening.direction === 'BULLISH'

  };

  const bearishConditions = {

    gapContinuation:

      gap.pattern === 'GAP_DOWN_CONTINUATION',

    gapReversal:

      gap.pattern === 'GAP_UP_REVERSAL',

    openingRangeBreakdown:

      openingRange.bearishBreakdown === true,

    bigMomentum:

      bigMomentum.bearishMomentum === true,

    sustainedMomentum:

      sustainedMomentum.bearish === true,

    sellingPressure:

      depth.sellingPressure === true,

    liquidity:

      depth.liquidityPassed === true,

    earlyReversal:

      reversal.bearishReversal === true,

    openingConfirmation:

      opening.direction === 'BEARISH'

  };

  const bullishSetup =

    bullishConditions.gapContinuation ||

    bullishConditions.gapReversal ||

    bullishConditions.openingRangeBreakout ||

    bullishConditions.bigMomentum ||

    bullishConditions.sustainedMomentum;

  const bearishSetup =

    bearishConditions.gapContinuation ||

    bearishConditions.gapReversal ||

    bearishConditions.openingRangeBreakdown ||

    bearishConditions.bigMomentum ||

    bearishConditions.sustainedMomentum;

  const conflict = bullishSetup && bearishSetup;

  if (conflict) {

    bullishBlocks.push('DIRECTION_CONFLICT');

    bearishBlocks.push('DIRECTION_CONFLICT');

  }

  const result = {

    valid: commonBlocks.length === 0,

    symbol: marketData.symbol,

    marketType: marketData.marketType,

    source: 'UPSTOX',

    generation: marketData.generation,

    candleTime: candles.at(-1).timestamp,

    gap,

    exhaustion,

    opening,

    openingRange,

    reversal,

    depth,

    bigMomentum,

    sustainedMomentum,

    bullishConditions,

    bearishConditions,

    bullishBlocks: [...new Set(bullishBlocks)],

    bearishBlocks: [...new Set(bearishBlocks)],

    bullishCandidate:

      bullishSetup &&

      !conflict &&

      bullishBlocks.length === 0,

    bearishCandidate:

      bearishSetup &&

      !conflict &&

      bearishBlocks.length === 0,

    independentStockMomentum:

      marketData.marketType === 'STOCK',

    signal: 'WAIT',

    tradeEntryAllowed: false,

    reason: 'FINAL_100_POINT_SCORING_REQUIRED',

    updatedAt: Date.now()

  };

  const cacheKey =

    `${marketData.marketType}:${marketData.symbol}`;

  setLimitedCache(

    GAP_ENGINE.results,

    cacheKey,

    result,

    250

  );

  console.log(

    '[V17 GAP MOMENTUM]',

    JSON.stringify({

      symbol: result.symbol,

      marketType: result.marketType,

      gapPercent: gap.gapPercent ?? null,

      gapPattern: gap.pattern,

      openingPattern: opening.pattern,

      bigMomentum: bigMomentum.direction,

      buyingPressure: depth.buyingPressure ?? null,

      sellingPressure: depth.sellingPressure ?? null,

      bullishCandidate: result.bullishCandidate,

      bearishCandidate: result.bearishCandidate,

      bullishBlocks: result.bullishBlocks,

      bearishBlocks: result.bearishBlocks,

      signal: 'WAIT'

    })

  );

  return result;

}

// ==========================================
// GAP MOMENTUM DASHBOARD STATUS
// ==========================================

function getGapMomentumStatus() {

  const now = Date.now();

  return {

    source: 'UPSTOX',

    openingConfirmations: [

      ...GAP_ENGINE.openingConfirmations.values()

    ].filter(item =>

      item.date === istDate()

    ),

    results: [

      ...GAP_ENGINE.results.values()

    ].filter(item =>

      now - item.updatedAt <=

        CONFIG.SIGNAL_EXPIRY_MS &&

      item.generation ===

        item.generation &&

      validateMasterGeneration(

        item.generation

      )

    ),

    depthCacheSize:

      DEPTH_ENGINE.quotes.size,

    lastCleanup: GAP_ENGINE.lastCleanup,

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ==========================================
// PART 7 FINAL CONFIGURATION LOGS
// ==========================================

console.log('================================');

console.log('[V17 GAP MOMENTUM ENGINE LOADED]');

console.log('[GAP UP CONTINUATION READY]');

console.log('[GAP UP REVERSAL READY]');

console.log('[GAP DOWN CONTINUATION READY]');

console.log('[GAP DOWN REVERSAL READY]');

console.log('[FLAT OPENING DETECTION READY]');

console.log('[OPENING RANGE BREAKOUT READY]');

console.log('[OPENING RANGE BREAKDOWN READY]');

console.log('[GAP EXHAUSTION PROTECTION READY]');

console.log('[BIG MOMENTUM DETECTION READY]');

console.log('[CONTINUOUS MOMENTUM READY]');

console.log('[BUYING SELLING PRESSURE READY]');

console.log('[MARKET DEPTH LIQUIDITY READY]');

console.log('[EARLY REVERSAL WARNING READY]');

console.log('[09:20 FIRST CONFIRMATION READY]');

console.log('[09:25 SECOND CONFIRMATION READY]');

console.log('[INDEPENDENT NSE FNO MOMENTUM READY]');

console.log('[INDEX PRIORITY ENABLED]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[NO FAKE SIGNALS]');

console.log('[MISSING DATA = WAIT]');

console.log('[CASH STOCK SCANNER DISABLED]');

console.log('[MIDCPNIFTY DISABLED]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

console.log('================================');

// ==========================================
// END OF PART 7B-2
// ==========================================
    

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 8A-1 - FUTURES OI INTELLIGENCE
// ==========================================

const V17_OI_CONFIG = Object.freeze({

  MIN_PRICE_CHANGE_PERCENT: 0.05,

  MIN_OI_CHANGE_PERCENT: 0.20,

  STRONG_OI_CHANGE_PERCENT: 0.50,

  VERY_STRONG_OI_CHANGE_PERCENT: 1.00,

  MAX_CACHE_SIZE: 250,

  LIVE_QUOTE_MAX_AGE_MS: 10000

});

const V17_OI_ENGINE = {

  patterns: new Map(),

  liveSnapshots: new Map(),

  generation: null,

  lastCleanup: null

};

// ==========================================
// OI WAIT RESPONSE
// ==========================================

function v17OIWait(reason, extra = {}) {

  return {

    valid: false,

    pattern: 'WAIT',

    direction: 'WAIT',

    strength: 'WAIT',

    source: 'UPSTOX',

    signal: 'WAIT',

    tradeEntryAllowed: false,

    reason,

    ...extra

  };

}

// ==========================================
// VALIDATE FUTURES CONTRACT
// ==========================================

function v17ValidateFuture(

  futureKey,

  generation

) {

  if (

    !isInstrumentMasterReady() ||

    generation !== MASTER_ENGINE.generation

  ) {

    return false;

  }

  const instrument = getInstrumentByKey(

    futureKey

  );

  return Boolean(

    instrument &&

    instrument.instrument_type === 'FUT' &&

    isValidExpiry(instrument.expiry) &&

    MASTER_ENGINE.futuresByUnderlying.get(

      instrument.underlying_key

    )?.instrument_key === futureKey

  );

}

// ==========================================
// CLASSIFY FUTURES OI PATTERN
// ==========================================

function v17ClassifyOI(

  currentPrice,

  previousPrice,

  currentOI,

  previousOI

) {

  const values = [

    currentPrice,

    previousPrice,

    currentOI,

    previousOI

  ].map(safeNumber);

  if (values.some(v => v === null || v <= 0)) {

    return v17OIWait('INVALID_FUTURES_OI_DATA');

  }

  const [price, oldPrice, oi, oldOI] = values;

  const priceChange = price - oldPrice;

  const oiChange = oi - oldOI;

  const priceChangePercent =

    percentChange(price, oldPrice);

  const oiChangePercent =

    percentChange(oi, oldOI);

  const priceUp =

    priceChangePercent >=

      V17_OI_CONFIG.MIN_PRICE_CHANGE_PERCENT;

  const priceDown =

    priceChangePercent <=

      -V17_OI_CONFIG.MIN_PRICE_CHANGE_PERCENT;

  const oiUp =

    oiChangePercent >=

      V17_OI_CONFIG.MIN_OI_CHANGE_PERCENT;

  const oiDown =

    oiChangePercent <=

      -V17_OI_CONFIG.MIN_OI_CHANGE_PERCENT;

  let pattern = 'NEUTRAL_OI';

  let direction = 'WAIT';

  if (priceUp && oiUp) {

    pattern = 'LONG_BUILDUP';

    direction = 'BULLISH';

  } else if (priceDown && oiUp) {

    pattern = 'SHORT_BUILDUP';

    direction = 'BEARISH';

  } else if (priceDown && oiDown) {

    pattern = 'LONG_UNWINDING';

    direction = 'BEARISH';

  } else if (priceUp && oiDown) {

    pattern = 'SHORT_COVERING';

    direction = 'BULLISH';

  }

  const absoluteOIChange =

    Math.abs(oiChangePercent);

  const strength =

    direction === 'WAIT'

      ? 'NEUTRAL'

      : absoluteOIChange >=

          V17_OI_CONFIG.VERY_STRONG_OI_CHANGE_PERCENT

        ? 'VERY_STRONG'

        : absoluteOIChange >=

            V17_OI_CONFIG.STRONG_OI_CHANGE_PERCENT

          ? 'STRONG'

          : 'MODERATE';

  return {

    valid: true,

    pattern,

    direction,

    strength,

    currentPrice: price,

    previousPrice: oldPrice,

    currentOI: oi,

    previousOI: oldOI,

    priceChange,

    priceChangePercent,

    oiChange,

    oiChangePercent,

    oiIncreasing: oiChange > 0,

    oiDecreasing: oiChange < 0,

    bullish: direction === 'BULLISH',

    bearish: direction === 'BEARISH',

    source: 'UPSTOX',

    signal: 'WAIT',

    tradeEntryAllowed: false

  };

}

// ==========================================
// COMPLETED 5 MIN FUTURES OI
// ==========================================

function v17AnalyzeCompletedOI(marketData) {

  if (

    !marketData?.valid ||

    marketData.source !== 'UPSTOX' ||

    !Array.isArray(marketData.candles) ||

    marketData.candles.length < 2

  ) {

    return v17OIWait('FUTURES_HISTORY_MISSING');

  }

  const current = marketData.candles.at(-1);

  const previous = marketData.candles.at(-2);

  if (

    current.completed !== true ||

    previous.completed !== true ||

    current.source !== 'UPSTOX' ||

    previous.source !== 'UPSTOX' ||

    !isFreshCandle(current)

  ) {

    return v17OIWait('COMPLETED_FRESH_OI_REQUIRED');

  }

  if (

    current.futureKey !== previous.futureKey ||

    !v17ValidateFuture(

      current.futureKey,

      marketData.generation

    )

  ) {

    return v17OIWait('FUTURES_ROLLOVER_BLOCK');

  }

  if (

    current.timestamp - previous.timestamp !==

      CANDLE_MS

  ) {

    return v17OIWait('OI_CANDLE_GAP');

  }

  const result = v17ClassifyOI(

    current.futureClose,

    previous.futureClose,

    current.futureOI,

    previous.futureOI

  );

  if (!result.valid) return result;

  const output = {

    ...result,

    symbol: marketData.symbol,

    marketType: marketData.marketType,

    futureKey: current.futureKey,

    futureExpiry:

      getInstrumentByKey(current.futureKey).expiry,

    candleTime: current.timestamp,

    generation: marketData.generation,

    comparisonType: 'COMPLETED_5_MIN',

    updatedAt: Date.now()

  };

  setLimitedCache(

    V17_OI_ENGINE.patterns,

    current.futureKey,

    output,

    V17_OI_CONFIG.MAX_CACHE_SIZE

  );

  return output;

}

// ==========================================
// FUTURES ROLLOVER CACHE PROTECTION
// ==========================================

function v17CleanupOICache() {

  if (

    V17_OI_ENGINE.generation !==

      MASTER_ENGINE.generation

  ) {

    V17_OI_ENGINE.patterns.clear();

    V17_OI_ENGINE.liveSnapshots.clear();

    V17_OI_ENGINE.generation =

      MASTER_ENGINE.generation;

    console.log('[V17 OI ROLLOVER CACHE RESET]');

  }

  for (const [key, item] of

    V17_OI_ENGINE.patterns

  ) {

    if (

      !v17ValidateFuture(key, item.generation) ||

      Date.now() - item.updatedAt >

        CONFIG.SIGNAL_EXPIRY_MS

    ) {

      V17_OI_ENGINE.patterns.delete(key);

    }

  }

  for (const [key, item] of

    V17_OI_ENGINE.liveSnapshots

  ) {

    if (

      !v17ValidateFuture(key, item.generation) ||

      Date.now() - item.timestamp >

        V17_OI_CONFIG.LIVE_QUOTE_MAX_AGE_MS

    ) {

      V17_OI_ENGINE.liveSnapshots.delete(key);

    }

  }

  V17_OI_ENGINE.lastCleanup = Date.now();

}

console.log('[V17 LONG BUILDUP READY]');

console.log('[V17 SHORT BUILDUP READY]');

console.log('[V17 LONG UNWINDING READY]');

console.log('[V17 SHORT COVERING READY]');

console.log('[FUTURES ROLLOVER PROTECTION LOADED]');

console.log('[OI INCREASE NOT MANDATORY]');

// ==========================================
// END OF PART 8A-1
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 8A-2 - LIVE FUTURES OI ENGINE
// ==========================================

function v17AnalyzeLiveOI(

  quote,

  completedCandle,

  generation

) {

  if (

    !quote ||

    !completedCandle ||

    completedCandle.completed !== true ||

    completedCandle.source !== 'UPSTOX' ||

    !isFreshCandle(completedCandle)

  ) {

    return v17OIWait('LIVE_OI_BASELINE_MISSING');

  }

  const futureKey = completedCandle.futureKey;

  if (

    quote.instrument_token !== futureKey ||

    !v17ValidateFuture(futureKey, generation)

  ) {

    return v17OIWait('LIVE_OI_CONTRACT_MISMATCH');

  }

  const timestamp = parseMarketTimestamp(

    quote.timestamp

  );

  const age = Date.now() - timestamp;

  if (

    !Number.isFinite(timestamp) ||

    age < 0 ||

    age > V17_OI_CONFIG.LIVE_QUOTE_MAX_AGE_MS ||

    timestamp <

      completedCandle.timestamp + CANDLE_MS

  ) {

    return v17OIWait('LIVE_OI_QUOTE_STALE');

  }

  const result = v17ClassifyOI(

    quote.last_price,

    completedCandle.futureClose,

    quote.oi,

    completedCandle.futureOI

  );

  if (!result.valid) return result;

  const output = {

    ...result,

    futureKey,

    generation,

    timestamp,

    liveVolume: safeNumber(quote.volume),

    baselineTime: completedCandle.timestamp,

    comparisonType: 'LIVE_VS_COMPLETED_CANDLE',

    monitoringOnly: true,

    tradeEntryAllowed: false

  };

  setLimitedCache(

    V17_OI_ENGINE.liveSnapshots,

    futureKey,

    output,

    V17_OI_CONFIG.MAX_CACHE_SIZE

  );

  return output;

}

// ==========================================
// LIVE OI REST BACKUP
// ==========================================

async function v17FetchLiveOI(marketData) {

  if (

    !marketData?.valid ||

    marketData.source !== 'UPSTOX' ||

    !Array.isArray(marketData.candles)

  ) {

    return v17OIWait('MARKET_DATA_MISSING');

  }

  const candle = marketData.candles.at(-1);

  if (

    !candle ||

    !v17ValidateFuture(

      candle.futureKey,

      marketData.generation

    )

  ) {

    return v17OIWait('INVALID_FUTURES_CONTRACT');

  }

  v17CleanupOICache();

  const cached = getLimitedCache(

    V17_OI_ENGINE.liveSnapshots,

    candle.futureKey

  );

  if (

    cached &&

    cached.baselineTime === candle.timestamp &&

    Date.now() - cached.timestamp >= 0 &&

    Date.now() - cached.timestamp <= 3000

  ) {

    return cached;

  }

  try {

    const response = await getBatchMarketQuotes(

      [candle.futureKey],

      marketData.marketType === 'INDEX'

        ? 'INDEX'

        : 'STOCK'

    );

    const quote = response.quotes.get(

      candle.futureKey

    );

    return v17AnalyzeLiveOI(

      quote,

      candle,

      marketData.generation

    );

  } catch (error) {

    logError('V17_LIVE_OI', error);

    return v17OIWait('LIVE_OI_API_FAILED');

  }

}

// ==========================================
// FUTURES OI DASHBOARD STATUS
// ==========================================

function getV17OIStatus() {

  v17CleanupOICache();

  const patterns = [

    ...V17_OI_ENGINE.patterns.values()

  ];

  const sortByStrength = (a, b) =>

    Math.abs(b.oiChangePercent) -

    Math.abs(a.oiChangePercent);

  return {

    source: 'UPSTOX',

    bullish: patterns.filter(

      item => item.direction === 'BULLISH'

    ).sort(sortByStrength),

    bearish: patterns.filter(

      item => item.direction === 'BEARISH'

    ).sort(sortByStrength),

    neutral: patterns.filter(

      item => item.direction === 'WAIT'

    ),

    liveOI: [

      ...V17_OI_ENGINE.liveSnapshots.values()

    ],

    total: patterns.length,

    generation: MASTER_ENGINE.generation,

    updatedAt: Date.now()

  };

}

console.log('[V17 LIVE FUTURES OI ENGINE LOADED]');

console.log('[LIVE OI CHANGE PERCENTAGE READY]');

console.log('[COMPLETED OI SCORING READY]');

console.log('[OI STRENGTH RANKING READY]');

console.log('[LIVE OI MONITORING ONLY]');

console.log('[MISSING OI DATA = WAIT]');

// ==========================================
// END OF PART 8A-2
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 8A-2 - LIVE FUTURES OI ENGINE
// ==========================================

function v17AnalyzeLiveOI(

  quote,

  completedCandle,

  generation

) {

  if (

    !quote ||

    !completedCandle ||

    completedCandle.completed !== true ||

    completedCandle.source !== 'UPSTOX' ||

    !isFreshCandle(completedCandle)

  ) {

    return v17OIWait('LIVE_OI_BASELINE_MISSING');

  }

  const futureKey = completedCandle.futureKey;

  if (

    quote.instrument_token !== futureKey ||

    !v17ValidateFuture(futureKey, generation)

  ) {

    return v17OIWait('LIVE_OI_CONTRACT_MISMATCH');

  }

  const timestamp = parseMarketTimestamp(

    quote.timestamp

  );

  const age = Date.now() - timestamp;

  if (

    !Number.isFinite(timestamp) ||

    age < 0 ||

    age > V17_OI_CONFIG.LIVE_QUOTE_MAX_AGE_MS ||

    timestamp <

      completedCandle.timestamp + CANDLE_MS

  ) {

    return v17OIWait('LIVE_OI_QUOTE_STALE');

  }

  const result = v17ClassifyOI(

    quote.last_price,

    completedCandle.futureClose,

    quote.oi,

    completedCandle.futureOI

  );

  if (!result.valid) return result;

  const output = {

    ...result,

    futureKey,

    generation,

    timestamp,

    liveVolume: safeNumber(quote.volume),

    baselineTime: completedCandle.timestamp,

    comparisonType: 'LIVE_VS_COMPLETED_CANDLE',

    monitoringOnly: true,

    tradeEntryAllowed: false

  };

  setLimitedCache(

    V17_OI_ENGINE.liveSnapshots,

    futureKey,

    output,

    V17_OI_CONFIG.MAX_CACHE_SIZE

  );

  return output;

}

// ==========================================
// LIVE OI REST BACKUP
// ==========================================

async function v17FetchLiveOI(marketData) {

  if (

    !marketData?.valid ||

    marketData.source !== 'UPSTOX' ||

    !Array.isArray(marketData.candles)

  ) {

    return v17OIWait('MARKET_DATA_MISSING');

  }

  const candle = marketData.candles.at(-1);

  if (

    !candle ||

    !v17ValidateFuture(

      candle.futureKey,

      marketData.generation

    )

  ) {

    return v17OIWait('INVALID_FUTURES_CONTRACT');

  }

  v17CleanupOICache();

  const cached = getLimitedCache(

    V17_OI_ENGINE.liveSnapshots,

    candle.futureKey

  );

  if (

    cached &&

    cached.baselineTime === candle.timestamp &&

    Date.now() - cached.timestamp >= 0 &&

    Date.now() - cached.timestamp <= 3000

  ) {

    return cached;

  }

  try {

    const response = await getBatchMarketQuotes(

      [candle.futureKey],

      marketData.marketType === 'INDEX'

        ? 'INDEX'

        : 'STOCK'

    );

    const quote = response.quotes.get(

      candle.futureKey

    );

    return v17AnalyzeLiveOI(

      quote,

      candle,

      marketData.generation

    );

  } catch (error) {

    logError('V17_LIVE_OI', error);

    return v17OIWait('LIVE_OI_API_FAILED');

  }

}

// ==========================================
// FUTURES OI DASHBOARD STATUS
// ==========================================

function getV17OIStatus() {

  v17CleanupOICache();

  const patterns = [

    ...V17_OI_ENGINE.patterns.values()

  ];

  const sortByStrength = (a, b) =>

    Math.abs(b.oiChangePercent) -

    Math.abs(a.oiChangePercent);

  return {

    source: 'UPSTOX',

    bullish: patterns.filter(

      item => item.direction === 'BULLISH'

    ).sort(sortByStrength),

    bearish: patterns.filter(

      item => item.direction === 'BEARISH'

    ).sort(sortByStrength),

    neutral: patterns.filter(

      item => item.direction === 'WAIT'

    ),

    liveOI: [

      ...V17_OI_ENGINE.liveSnapshots.values()

    ],

    total: patterns.length,

    generation: MASTER_ENGINE.generation,

    updatedAt: Date.now()

  };

}

console.log('[V17 LIVE FUTURES OI ENGINE LOADED]');

console.log('[LIVE OI CHANGE PERCENTAGE READY]');

console.log('[COMPLETED OI SCORING READY]');

console.log('[OI STRENGTH RANKING READY]');

console.log('[LIVE OI MONITORING ONLY]');

console.log('[MISSING OI DATA = WAIT]');

// ==========================================
// END OF PART 8A-2
// ==========================================
  
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 8B-1 - 100 POINT STRENGTH ENGINE
// ==========================================

const V17_SCORE_CONFIG = Object.freeze({

  MIN_CANDIDATE_SCORE: 95,

  MAX_SCORE: 100,

  MIN_DIRECTION_DIFFERENCE: 20,

  OPPOSITE_DIRECTION_BLOCK: 70,

  MAX_RESULTS: 250,

  MAX_SHADOW_RECORDS: 200

});

const V17_SCORE_ENGINE = {

  results: new Map(),

  shadowRecords: [],

  lastDirectionAlerts: new Map(),

  validation: {

    backtestPassed: false,

    liveDataVerified: false,

    liveApproved: false,

    shadowMode: true,

    report: null

  }

};

// ==========================================
// SCORE QUALITY
// ==========================================

function v17ScoreQuality(score) {

  if (score >= 95) return 'VERY_VERY_STRONG';

  if (score >= 85) return 'VERY_STRONG';

  if (score >= 70) return 'STRONG';

  if (score >= 50) return 'MODERATE';

  return 'WEAK';

}

// ==========================================
// WEIGHTED SCORE COMPONENT
// ==========================================

function v17ScoreComponent(name, checks) {

  const conditions = checks.map(check => ({

    name: check[0],

    passed: check[1] === true,

    points: check[2]

  }));

  return {

    name,

    score: conditions.reduce(

      (sum, item) =>

        sum + (item.passed ? item.points : 0),

      0

    ),

    maximum: conditions.reduce(

      (sum, item) => sum + item.points,

      0

    ),

    conditions

  };

}

// ==========================================
// DIRECTIONAL SCORE CALCULATION
// ==========================================

function v17CalculateDirectionScore(

  direction,

  technical,

  momentum,

  oi,

  intelligence

) {

  const bullish = direction === 'BULLISH';

  const t = technical.indicators;

  const g = momentum;

  const isStock = technical.marketType === 'STOCK';

  const c = bullish

    ? technical.bullishConditions

    : technical.bearishConditions;

  const m = bullish

    ? g.bullishConditions

    : g.bearishConditions;

  const oiAligned = oi.direction === direction;

  const setup =

    m.gapContinuation ||

    m.gapReversal ||

    m.openingRangeBreakout ||

    m.openingRangeBreakdown ||

    m.bigMomentum ||

    m.sustainedMomentum;

  const components = [

    // ======================================
    // EMA AND TREND - 15 POINTS
    // ======================================

    v17ScoreComponent('EMA_TREND', [

      ['EMA_DIRECTION', c.emaDirection, 4],

      ['CROSS_CONTINUATION',

        c.emaCrossOrContinuation, 4],

      ['EMA_SLOPE', c.emaSlope, 3],

      ['EMA_GAP', c.emaGap, 2],

      ['TREND_ALIGNMENT',

        isStock

          ? c.dailyTrend

          : c.emaDirection && c.emaSlope,

        2]

    ]),

    // ======================================
    // FUTURES OI - 15 POINTS
    // ======================================

    v17ScoreComponent('FUTURES_OI', [

      ['OI_DIRECTION', oiAligned, 8],

      ['OI_PRICE_ALIGNMENT',

        oiAligned &&

        (bullish

          ? oi.priceChange > 0

          : oi.priceChange < 0),

        4],

      ['OI_STRENGTH',

        oiAligned &&

        Math.abs(oi.oiChangePercent) >= 0.50,

        3]

    ]),

    // ======================================
    // RELATIVE VOLUME - 15 POINTS
    // ======================================

    v17ScoreComponent('RELATIVE_VOLUME', [

      ['ROLLING_VOLUME_1_5X',

        t.volume.rolling?.passed, 6],

      ['TIME_MATCHED_VOLUME_1_5X',

        t.volume.timeMatched?.passed, 6],

      ['COMBINED_VOLUME',

        t.volume.passed, 3]

    ]),

    // ======================================
    // GAP AND MOMENTUM - 15 POINTS
    // ======================================

    v17ScoreComponent('GAP_MOMENTUM', [

      ['QUALIFIED_SETUP', setup, 6],

      ['MOMENTUM_OR_REVERSAL',

        m.bigMomentum ||

        m.sustainedMomentum ||

        m.earlyReversal ||

        m.gapReversal,

        5],

      ['OPENING_OR_CURRENT_CONFIRMATION',

        m.openingConfirmation ||

        m.openingRangeBreakout ||

        m.openingRangeBreakdown ||

        m.sustainedMomentum,

        4]

    ]),

    // ======================================
    // VWAP - 10 POINTS
    // ======================================

    v17ScoreComponent('VWAP', [

      ['VWAP_DIRECTION', c.vwap, 6],

      ['VWAP_RETEST_OR_CONTINUATION',

        c.vwapRetest ||

        (

          c.vwap &&

          c.momentum &&

          !t.overextension.blocked

        ),

        4]

    ]),

    // ======================================
    // RSI ADX - 10 POINTS
    // ======================================

    v17ScoreComponent('RSI_ADX', [

      ['RSI_DIRECTION', c.rsi, 4],

      ['ADX_DIRECTION', c.adx, 4],

      ['ADX_STRENGTH',

        c.adx && t.adx.adx >= 25, 2]

    ]),

    // ======================================
    // PRICE ACTION - 10 POINTS
    // ======================================

    v17ScoreComponent('PRICE_ACTION', [

      ['CANDLE_STRENGTH',

        c.candleStrength, 4],

      ['MARKET_STRUCTURE',

        c.marketStructure, 3],

      ['BREAKOUT_OR_MOMENTUM',

        c.breakout || c.momentum, 3]

    ]),

    // ======================================
    // NEWS INTELLIGENCE - 5 POINTS
    // ======================================

    v17ScoreComponent('INTELLIGENCE', [

      ['VERIFIED_NEWS_ALIGNMENT',

        intelligence.valid === true &&

        intelligence.newsDirection === direction,

        3],

      ['MARKET_OR_SECTOR_ALIGNMENT',

        intelligence.valid === true &&

        intelligence.contextDirection === direction,

        2]

    ]),

    // ======================================
    // DEPTH LIQUIDITY - 5 POINTS
    // ======================================

    v17ScoreComponent('DEPTH_LIQUIDITY', [

      ['LIQUIDITY', m.liquidity, 2],

      ['ORDER_BOOK_PRESSURE',

        bullish

          ? m.buyingPressure

          : m.sellingPressure,

        3]

    ])

  ];

  const score = components.reduce(

    (sum, item) => sum + item.score,

    0

  );

  const maximum = components.reduce(

    (sum, item) => sum + item.maximum,

    0

  );

  if (

    maximum !== V17_SCORE_CONFIG.MAX_SCORE ||

    score < 0 ||

    score > maximum

  ) {

    throw new Error('INVALID_SCORE_ALLOCATION');

  }

  return {

    direction,

    score,

    maximum,

    quality: v17ScoreQuality(score),

    components,

    qualifiedSetup: Boolean(setup)

  };

}

// ==========================================
// SCORING WAIT RESPONSE
// ==========================================

function v17ScoreWait(reason, extra = {}) {

  return {

    valid: false,

    direction: 'WAIT',

    signal: 'WAIT',

    bullishScore: null,

    bearishScore: null,

    tradeEntryAllowed: false,

    reason,

    ...extra

  };

}

// ==========================================
// CRITICAL DATA VALIDATION
// ==========================================

function v17ValidateScoringData(

  marketData,

  technical,

  momentum,

  oi,

  intelligence

) {

  const t = technical?.indicators;

  const latest = marketData?.candles?.at(-1);

  const generation = MASTER_ENGINE.generation;

  const checks = {

    UPSTOX:

      marketData?.valid === true &&

      marketData.source === 'UPSTOX',

    UNIVERSE:

      isV17MomentumUniverse(marketData),

    MASTER_GENERATION:

      marketData?.generation === generation &&

      technical?.generation === generation &&

      momentum?.generation === generation &&

      oi?.generation === generation,

    CANDLE:

      latest?.completed === true &&

      latest.source === 'UPSTOX' &&

      isFreshCandle(latest),

    SAME_CANDLE:

      momentum?.candleTime === latest?.timestamp &&

      oi?.candleTime === latest?.timestamp &&

      technical?.candleTime === marketData?.candleTime,

    FUTURES_CONTRACT:

      Boolean(latest) &&

      oi?.futureKey === latest.futureKey &&

      v17ValidateFuture(

        latest.futureKey,

        generation

      ),

    TECHNICAL: technical?.valid === true,

    MOMENTUM: momentum?.valid === true,

    OI:

      oi?.valid === true &&

      oi.comparisonType === 'COMPLETED_5_MIN',

    EMA: t?.ema?.valid === true,

    RSI: Number.isFinite(t?.rsi),

    ADX: t?.adx?.valid === true,

    VWAP: t?.vwap?.valid === true,

    VOLUME: t?.volume?.valid === true,

    TIME_MATCHED_VOLUME:

      t?.volume?.timeMatched?.valid === true,

    STRUCTURE: t?.structure?.valid === true,

    DEPTH:

      momentum?.depth?.valid === true &&

      momentum.depth.instrumentKey === latest?.futureKey &&

      Date.now() - momentum.depth.timestamp >= 0 &&

      Date.now() - momentum.depth.timestamp <=

        CONFIG.QUOTE_MAX_AGE_MS,

    NEWS_INTELLIGENCE:

      intelligence?.valid === true &&

      intelligence.symbol === marketData?.symbol &&

      Number.isFinite(intelligence.updatedAt) &&

      Date.now() - intelligence.updatedAt >= 0 &&

      Date.now() - intelligence.updatedAt <=

        CONFIG.NEWS_FRESHNESS_MINUTES * 60000

  };

  const missing = Object.entries(checks)

    .filter(([, passed]) => !passed)

    .map(([name]) => name);

  return {

    valid: missing.length === 0,

    missing,

    checks

  };

}

// ==========================================
// FINAL DIRECTION CANDIDATE ENGINE
// ==========================================

function v17RankStrength(

  marketData,

  technical,

  momentum,

  oi,

  intelligence

) {

  const validation = v17ValidateScoringData(

    marketData,

    technical,

    momentum,

    oi,

    intelligence

  );

  if (!validation.valid) {

    return v17ScoreWait(

      'CRITICAL_DATA_MISSING',

      {

        symbol: marketData?.symbol,

        missing: validation.missing,

        checks: validation.checks

      }

    );

  }

  const bullish = v17CalculateDirectionScore(

    'BULLISH',

    technical,

    momentum,

    oi,

    intelligence

  );

  const bearish = v17CalculateDirectionScore(

    'BEARISH',

    technical,

    momentum,

    oi,

    intelligence

  );

  const difference = Math.abs(

    bullish.score - bearish.score

  );

  const winner =

    bullish.score > bearish.score

      ? bullish

      : bearish;

  const opposite =

    winner.direction === 'BULLISH'

      ? bearish

      : bullish;

  const blocks = [];

  if (

    difference <

      V17_SCORE_CONFIG.MIN_DIRECTION_DIFFERENCE ||

    opposite.score >=

      V17_SCORE_CONFIG.OPPOSITE_DIRECTION_BLOCK

  ) {

    blocks.push('DIRECTION_CONFLICT');

  }

  if (

    winner.score <

      V17_SCORE_CONFIG.MIN_CANDIDATE_SCORE

  ) {

    blocks.push('SCORE_BELOW_95');

  }

  if (!winner.qualifiedSetup) {

    blocks.push('QUALIFIED_SETUP_MISSING');

  }

  if (oi.direction !== winner.direction) {

    blocks.push('FUTURES_OI_DIRECTION_CONFLICT');

  }

  if (!technical.indicators.volume.passed) {

    blocks.push('RELATIVE_VOLUME_FAILED');

  }

  if (intelligence.seriousBadNews === true) {

    blocks.push('SERIOUS_BAD_NEWS_BLOCK');

  }

  const directionalBlocks =

    winner.direction === 'BULLISH'

      ? momentum.bullishBlocks

      : momentum.bearishBlocks;

  blocks.push(...(directionalBlocks || []));

  const momentumCandidate =

    winner.direction === 'BULLISH'

      ? momentum.bullishCandidate

      : momentum.bearishCandidate;

  if (!momentumCandidate) {

    blocks.push('MOMENTUM_CANDIDATE_FAILED');

  }

  const candidate = blocks.length === 0;

  const result = {

    valid: true,

    source: 'UPSTOX',

    symbol: marketData.symbol,

    marketType: marketData.marketType,

    futureKey: oi.futureKey,

    generation: marketData.generation,

    candleTime: oi.candleTime,

    bullishScore: bullish.score,

    bearishScore: bearish.score,

    scoreDifference: difference,

    maximumScore: 100,

    bullish,

    bearish,

    strengthScore: winner.score,

    quality: winner.quality,

    direction:

      candidate ? winner.direction : 'WAIT',

    directionAlert:

      !candidate

        ? 'WAIT'

        : winner.direction === 'BULLISH'

          ? 'VERY_VERY_STRONG_BUY_CANDIDATE'

          : 'VERY_VERY_STRONG_SELL_CANDIDATE',

    candidate,

    blocks: [...new Set(blocks)],

    signal: 'WAIT',

    tradeEntryAllowed: false,

    entryStatus: 'ENTRY_VALIDATION_PENDING',

    updatedAt: Date.now()

  };

  setLimitedCache(

    V17_SCORE_ENGINE.results,

    `${result.marketType}:${result.symbol}`,

    result,

    V17_SCORE_CONFIG.MAX_RESULTS

  );

  return result;

}

console.log('[V17 100 POINT SCORE ENGINE LOADED]');

console.log('[SEPARATE BULLISH BEARISH SCORE READY]');

console.log('[95-100 CANDIDATE FILTER READY]');

console.log('[DIRECTION CONFLICT PROTECTION READY]');

console.log('[MISSING CRITICAL DATA = WAIT]');

// ==========================================
// END OF PART 8B-1
// ==========================================
       
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 8B-2 - SHADOW AND VALIDATION ENGINE
// ==========================================

const V17_VALIDATION_CONFIG = Object.freeze({

  MIN_BACKTEST_TRADES: 100,

  MIN_OUT_OF_SAMPLE_TRADES: 50,

  MIN_PROFIT_FACTOR: 1.30,

  MAX_DRAWDOWN_PERCENT: 10,

  MIN_SHADOW_SESSIONS: 20,

  MIN_SHADOW_CANDIDATES: 50

});

// ==========================================
// VALIDATION REPORT INSPECTION
// ==========================================

function v17InspectBacktestReport(report) {

  if (!report || typeof report !== 'object') {

    return {

      valid: false,

      passed: false,

      reason: 'BACKTEST_REPORT_MISSING'

    };

  }

  const checks = {

    VERSION:

      report.version === CONFIG.VERSION,

    DATA_SOURCE:

      report.source === 'UPSTOX',

    HISTORICAL_DATA:

      report.historicalDataVerified === true,

    OUT_OF_SAMPLE:

      report.outOfSample === true,

    NO_LOOKAHEAD:

      report.lookaheadBiasChecked === true,

    NO_SURVIVORSHIP_BIAS:

      report.survivorshipBiasChecked === true,

    COSTS:

      report.transactionCostsIncluded === true,

    SLIPPAGE:

      report.slippageIncluded === true,

    REALISTIC_EXECUTION:

      report.executionModelVerified === true,

    OPTION_HISTORY:

      report.historicalOptionDataVerified === true,

    TOTAL_TRADES:

      Number.isInteger(report.totalTrades) &&

      report.totalTrades >=

        V17_VALIDATION_CONFIG.MIN_BACKTEST_TRADES,

    OUT_OF_SAMPLE_TRADES:

      Number.isInteger(report.outOfSampleTrades) &&

      report.outOfSampleTrades >=

        V17_VALIDATION_CONFIG.MIN_OUT_OF_SAMPLE_TRADES &&

      report.outOfSampleTrades <= report.totalTrades,

    PROFIT_FACTOR:

      Number.isFinite(report.outOfSampleProfitFactor) &&

      report.outOfSampleProfitFactor >=

        V17_VALIDATION_CONFIG.MIN_PROFIT_FACTOR,

    DRAWDOWN:

      Number.isFinite(report.maxDrawdownPercent) &&

      report.maxDrawdownPercent >= 0 &&

      report.maxDrawdownPercent <=

        V17_VALIDATION_CONFIG.MAX_DRAWDOWN_PERCENT,

    NET_PROFIT:

      Number.isFinite(report.outOfSampleNetProfit) &&

      report.outOfSampleNetProfit > 0

  };

  const failed = Object.entries(checks)

    .filter(([, passed]) => !passed)

    .map(([name]) => name);

  return {

    valid: true,

    passed: failed.length === 0,

    checks,

    failed,

    approvalGranted: false,

    independentVerificationRequired: true

  };

}

// ==========================================
// BACKTEST REPORT REVIEW
// ==========================================

function v17ReviewBacktestReport(report) {

  const inspection = v17InspectBacktestReport(

    report

  );

  V17_SCORE_ENGINE.validation.report = {

    ...inspection,

    reviewedAt: Date.now()

  };

  // Report inspection alone cannot
  // authorize real trade signals.

  V17_SCORE_ENGINE.validation.backtestPassed = false;

  V17_SCORE_ENGINE.validation.liveApproved = false;

  V17_SCORE_ENGINE.validation.shadowMode = true;

  state.validation.backtestPassed = false;

  state.validation.liveApproved = false;

  state.validation.shadowMode = true;

  return inspection;

}

// ==========================================
// SHADOW CANDIDATE RECORDING
// ==========================================

function v17RecordShadowCandidate(result) {

  if (

    !result?.valid ||

    !result.candidate ||

    result.source !== 'UPSTOX' ||

    result.generation !== MASTER_ENGINE.generation

  ) {

    return false;

  }

  const id = [

    result.marketType,

    result.symbol,

    result.futureKey,

    result.candleTime,

    result.direction

  ].join(':');

  const exists =

    V17_SCORE_ENGINE.shadowRecords.some(

      item => item.id === id

    );

  if (exists) return false;

  V17_SCORE_ENGINE.shadowRecords.unshift({

    id,

    symbol: result.symbol,

    marketType: result.marketType,

    futureKey: result.futureKey,

    direction: result.direction,

    bullishScore: result.bullishScore,

    bearishScore: result.bearishScore,

    strengthScore: result.strengthScore,

    candleTime: result.candleTime,

    generation: result.generation,

    source: 'UPSTOX',

    date: istDate(),

    recordedAt: Date.now(),

    executionStatus: 'NOT_EXECUTED',

    outcome: 'NOT_EVALUATED',

    realizedProfit: null,

    simulatedProfit: null,

    shadowMode: true,

    tradeEntryAllowed: false

  });

  trimArray(

    V17_SCORE_ENGINE.shadowRecords,

    V17_SCORE_CONFIG.MAX_SHADOW_RECORDS

  );

  return true;

}

// ==========================================
// DIRECTION ALERT DUPLICATE PROTECTION
// ==========================================

function v17RegisterDirectionAlert(result) {

  if (!result?.candidate) return false;

  const key = [

    result.marketType,

    result.symbol,

    result.futureKey,

    result.candleTime,

    result.direction

  ].join(':');

  if (

    V17_SCORE_ENGINE.lastDirectionAlerts.has(key)

  ) {

    return false;

  }

  setLimitedCache(

    V17_SCORE_ENGINE.lastDirectionAlerts,

    key,

    Date.now(),

    1000

  );

  return true;

}

// ==========================================
// DIRECTION AND ENTRY SEPARATION
// ==========================================

function v17BuildEntryStatus(result) {

  const blocks = [];

  if (!result?.candidate) {

    blocks.push('DIRECTION_NOT_QUALIFIED');

  }

  if (

    result?.generation !==

      MASTER_ENGINE.generation

  ) {

    blocks.push('INSTRUMENT_MASTER_CHANGED');

  }

  const candleAge =

    Date.now() -

    (result?.candleTime + CANDLE_MS);

  if (

    !Number.isFinite(candleAge) ||

    candleAge < 0 ||

    candleAge > CONFIG.SIGNAL_EXPIRY_MS

  ) {

    blocks.push('DIRECTION_SIGNAL_EXPIRED');

  }

  if (

    CONFIG.SHADOW_MODE ||

    V17_SCORE_ENGINE.validation.shadowMode

  ) {

    blocks.push('SHADOW_MODE_ACTIVE');

  }

  if (

    !V17_SCORE_ENGINE.validation.backtestPassed

  ) {

    blocks.push('BACKTEST_NOT_APPROVED');

  }

  if (

    !V17_SCORE_ENGINE.validation.liveDataVerified

  ) {

    blocks.push('LIVE_DATA_NOT_VERIFIED');

  }

  if (

    !V17_SCORE_ENGINE.validation.liveApproved ||

    !CONFIG.LIVE_ENTRY_ENABLED

  ) {

    blocks.push('LIVE_ENTRY_DISABLED');

  }

  if (

    state.dailyPnL?.lossLimitReached === true

  ) {

    blocks.push('DAILY_LOSS_LIMIT_REACHED');

  }

  // Mandatory protection until
  // Parts 9 and 10 are integrated.

  blocks.push('OPTION_STRIKE_VALIDATION_PENDING');

  blocks.push('RISK_VALIDATION_PENDING');

  if (result?.marketType === 'INDEX') {

    blocks.push('MANUAL_HEDGE_VALIDATION_PENDING');

  }

  return {

    directionAlert:

      result?.directionAlert || 'WAIT',

    signal: 'WAIT',

    entryStatus: 'BLOCKED',

    entryBlocks: [...new Set(blocks)],

    tradeEntryAllowed: false,

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ==========================================
// UNIFIED V17 SCORING SCANNER
// ==========================================

async function scanV17Strength(

  item,

  marketType,

  intelligence

) {

  try {

    v17CleanupOICache();

    const marketData = await getScannerMarketData(

      item,

      marketType

    );

    if (!marketData?.valid) {

      return v17ScoreWait(

        marketData?.reason ||

        'MARKET_DATA_UNAVAILABLE'

      );

    }

    const oi = v17AnalyzeCompletedOI(

      marketData

    );

    if (!oi.valid) {

      return v17ScoreWait(

        oi.reason,

        { symbol: item.symbol }

      );

    }

    const technical = analyzeAdvancedTechnicals({

      ...marketData,

      oiPattern: oi

    });

    const momentum =

      await analyzeAdvancedGapMomentum(

        marketData,

        technical

      );

    const result = v17RankStrength(

      marketData,

      technical,

      momentum,

      oi,

      intelligence

    );

    if (!result.valid) {

      return result;

    }

    const entry = v17BuildEntryStatus(

      result

    );

    const output = {

      ...result,

      ...entry,

      oi,

      shadowMode:

        V17_SCORE_ENGINE.validation.shadowMode,

      newDirectionAlert:

        v17RegisterDirectionAlert(result)

    };

    if (output.candidate) {

      v17RecordShadowCandidate(output);

    }

    setLimitedCache(

      V17_SCORE_ENGINE.results,

      `${marketType}:${item.symbol}`,

      output,

      V17_SCORE_CONFIG.MAX_RESULTS

    );

    console.log(

      '[V17 STRENGTH RANKING]',

      JSON.stringify({

        symbol: output.symbol,

        marketType,

        bullishScore: output.bullishScore,

        bearishScore: output.bearishScore,

        quality: output.quality,

        oiPattern: oi.pattern,

        oiChangePercent: oi.oiChangePercent,

        direction: output.direction,

        directionAlert: output.directionAlert,

        candidate: output.candidate,

        entryStatus: output.entryStatus,

        signal: output.signal,

        shadowMode: output.shadowMode,

        blocks: output.blocks,

        entryBlocks: output.entryBlocks

      })

    );

    return output;

  } catch (error) {

    logError('V17_STRENGTH_SCAN', error);

    return v17ScoreWait(

      'STRENGTH_ENGINE_ERROR',

      { symbol: item?.symbol }

    );

  }

}

// ==========================================
// DASHBOARD STRENGTH RANKING
// ==========================================

function getV17StrengthStatus() {

  const now = Date.now();

  const results = [

    ...V17_SCORE_ENGINE.results.values()

  ].filter(item =>

    item.generation === MASTER_ENGINE.generation &&

    now - (item.candleTime + CANDLE_MS) >= 0 &&

    now - (item.candleTime + CANDLE_MS) <=

      CONFIG.SIGNAL_EXPIRY_MS

  );

  const bullish = results.filter(item =>

    item.candidate &&

    item.direction === 'BULLISH'

  ).sort((a, b) =>

    b.bullishScore - a.bullishScore

  );

  const bearish = results.filter(item =>

    item.candidate &&

    item.direction === 'BEARISH'

  ).sort((a, b) =>

    b.bearishScore - a.bearishScore

  );

  return {

    version: CONFIG.VERSION,

    source: 'UPSTOX',

    maximumScore: 100,

    minimumCandidateScore: 95,

    totalRanked: results.length,

    bullish,

    bearish,

    results,

    shadowRecords:

      V17_SCORE_ENGINE.shadowRecords.length,

    validation: {

      ...V17_SCORE_ENGINE.validation

    },

    liveEntryEnabled: false,

    autoOrder: false,

    manualTradeOnly: true,

    updatedAt: now

  };

}

// ==========================================
// PART 8 FINAL CONFIGURATION LOGS
// ==========================================

console.log('================================');

console.log('[V17 FUTURES OI ENGINE LOADED]');

console.log('[ALL FOUR OI PATTERNS READY]');

console.log('[LIVE OI CHANGE PERCENTAGE READY]');

console.log('[FUTURES ROLLOVER PROTECTION READY]');

console.log('[100 POINT STRENGTH RANKING READY]');

console.log('[BULLISH BEARISH SEPARATE SCORE READY]');

console.log('[95-100 VERY VERY STRONG FILTER READY]');

console.log('[DIRECTION CONFLICT BLOCK READY]');

console.log('[MISSING CRITICAL DATA = WAIT]');

console.log('[DIRECTION ENTRY SEPARATION READY]');

console.log('[SHADOW CANDIDATE RECORDING READY]');

console.log('[BACKTEST REPORT VALIDATOR READY]');

console.log('[BACKTEST APPROVAL PENDING]');

console.log('[LIVE DATA VALIDATION PENDING]');

console.log('[LIVE ENTRY DISABLED]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[NO SYNTHETIC MARKET DATA]');

console.log('[AUTO HEDGE SELECTION DISABLED]');

console.log('[AUTO MARGIN VERIFICATION DISABLED]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

console.log('================================');

// ==========================================
// END OF PART 8B-2
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 9A-1 - OPTION SELECTION ENGINE
// ==========================================

const V17_OPTION_CONFIG = Object.freeze({

  INDEX_MIN_DELTA: 0.30,
  INDEX_MAX_DELTA: 0.40,

  STOCK_MIN_DELTA: 0.50,
  STOCK_MAX_DELTA: 0.80,

  MIN_PREMIUM: 5,
  MAX_PREMIUM: 1000,

  MAX_SPREAD_PERCENT: 2,

  STOP_LOSS_PERCENT: 20,
  TARGET1_PERCENT: 30,
  TARGET2_PERCENT: 50,

  MAX_QUOTE_AGE_MS: 10000,
  MAX_CHAIN_AGE_MS: 10000,

  MAX_SHORTLIST: 12,
  MAX_CACHE_SIZE: 250,

  INDEX_OTM_ONLY: true,

  AUTO_STRIKE_SELECTION: true,
  AUTO_HEDGE_SELECTION: false,
  AUTO_MARGIN_VERIFICATION: false,

  NAKED_SELL_BLOCK: true,

  AUTO_ORDER: false,
  MANUAL_TRADE_ONLY: true

});

const V17_OPTION_ENGINE = {

  pending: new Map(),

  selections: new Map(),

  chainCache: new Map(),

  liveQuotes: new Map(),

  generation: null,

  stats: {

    requests: 0,
    selected: 0,
    rejected: 0,
    staleQuotes: 0,
    invalidContracts: 0,
    liquidityRejected: 0

  }

};

// ==========================================
// OPTION WAIT RESPONSE
// ==========================================

function v17OptionWait(reason, extra = {}) {

  return {

    valid: false,
    source: 'UPSTOX',

    signal: 'WAIT',

    optionSelected: false,

    tradeEntryAllowed: false,

    autoOrder: false,

    manualTradeOnly: true,

    reason,

    ...extra

  };

}

// ==========================================
// DIRECTION TO OPTION ACTION
// ==========================================

function v17GetOptionAction(

  marketType,

  direction

) {

  if (

    !['BULLISH', 'BEARISH'].includes(direction)

  ) {

    return null;

  }

  if (marketType === 'INDEX') {

    return direction === 'BULLISH'

      ? { type: 'PE', side: 'SELL' }

      : { type: 'CE', side: 'SELL' };

  }

  if (marketType === 'STOCK') {

    return direction === 'BULLISH'

      ? { type: 'CE', side: 'BUY' }

      : { type: 'PE', side: 'BUY' };

  }

  return null;

}

// ==========================================
// TIMESTAMP VALIDATION
// ==========================================

function v17OptionTimestamp(value) {

  if (value === null || value === undefined) {

    return null;

  }

  const numeric = safeNumber(value);

  if (numeric !== null) {

    if (numeric >= 1e12) return numeric;

    if (numeric >= 1e9) return numeric * 1000;

    return null;

  }

  const timestamp = Date.parse(value);

  return Number.isFinite(timestamp)

    ? timestamp

    : null;

}

// ==========================================
// LIVE QUOTE FRESHNESS
// ==========================================

function v17IsFreshOptionTimestamp(

  timestamp,

  maxAge = V17_OPTION_CONFIG.MAX_QUOTE_AGE_MS

) {

  if (!Number.isFinite(timestamp)) {

    return false;

  }

  const age = Date.now() - timestamp;

  return age >= 0 && age <= maxAge;

}

// ==========================================
// REGULAR MARKET WINDOW
// ==========================================

function v17OptionMarketWindow() {

  const clock = getISTClock();

  return (

    !['Sat', 'Sun'].includes(clock.weekday) &&

    clock.totalMinutes >= 555 &&

    clock.totalMinutes < 930

  );

}

// ==========================================
// DIRECTION CANDIDATE VALIDATION
// ==========================================

function v17ValidateOptionCandidate(candidate) {

  if (

    !candidate?.valid ||

    candidate.candidate !== true ||

    candidate.source !== 'UPSTOX' ||

    !Number.isFinite(candidate.strengthScore) ||

    candidate.strengthScore < 95 ||

    candidate.strengthScore > 100 ||

    !['BULLISH', 'BEARISH'].includes(

      candidate.direction

    )

  ) {

    return false;

  }

  if (

    !validateMasterGeneration(

      candidate.generation

    )

  ) {

    return false;

  }

  if (

    candidate.candleTime !==

      expectedCompletedCandle()

  ) {

    return false;

  }

  const age = Date.now() -

    (candidate.candleTime + CANDLE_MS);

  if (

    !Number.isFinite(age) ||

    age < 0 ||

    age >= CONFIG.SIGNAL_EXPIRY_MS

  ) {

    return false;

  }

  const universe =

    candidate.marketType === 'INDEX'

      ? state.indexes

      : candidate.marketType === 'STOCK'

        ? state.stocks

        : [];

  const instrument = universe.find(item =>

    item.symbol === candidate.symbol &&

    item.futureKey === candidate.futureKey

  );

  return Boolean(

    instrument &&

    v17ValidateFuture(

      candidate.futureKey,

      candidate.generation

    )

  );

}

// ==========================================
// OPTION UNDERLYING KEY
// ==========================================

function v17GetOptionUnderlying(candidate) {

  const future = getInstrumentByKey(

    candidate.futureKey

  );

  if (!future) return null;

  return future.underlying_key || null;

}

// ==========================================
// OPTION CONTRACT VALIDATION
// ==========================================

function v17ValidateOptionContract(

  contract,

  underlyingKey,

  optionType,

  expiry

) {

  if (!contract) return false;

  return (

    contract.underlying_key === underlyingKey &&

    contract.instrument_type === optionType &&

    contract.expiry === expiry &&

    isValidExpiry(contract.expiry) &&

    Number.isFinite(contract.strike_price) &&

    contract.strike_price > 0 &&

    Number.isInteger(contract.lot_size) &&

    contract.lot_size > 0 &&

    Number.isFinite(contract.tick_size) &&

    contract.tick_size > 0 &&

    (

      contract.segment === 'NSE_FO' ||

      contract.segment === 'BSE_FO'

    )

  );

}

// ==========================================
// OTM STRIKE VALIDATION
// ==========================================

function v17IsOTMStrike(

  optionType,

  strike,

  spot

) {

  if (

    !Number.isFinite(strike) ||

    !Number.isFinite(spot) ||

    spot <= 0

  ) {

    return false;

  }

  if (optionType === 'CE') {

    return strike > spot;

  }

  if (optionType === 'PE') {

    return strike < spot;

  }

  return false;

}

// ==========================================
// DELTA RANGE VALIDATION
// ==========================================

function v17ValidateOptionDelta(

  delta,

  marketType,

  optionType

) {

  if (

    !Number.isFinite(delta) ||

    Math.abs(delta) > 1

  ) {

    return false;

  }

  if (

    optionType === 'CE' && delta <= 0

  ) {

    return false;

  }

  if (

    optionType === 'PE' && delta >= 0

  ) {

    return false;

  }

  const absoluteDelta = Math.abs(delta);

  const min = marketType === 'INDEX'

    ? V17_OPTION_CONFIG.INDEX_MIN_DELTA

    : V17_OPTION_CONFIG.STOCK_MIN_DELTA;

  const max = marketType === 'INDEX'

    ? V17_OPTION_CONFIG.INDEX_MAX_DELTA

    : V17_OPTION_CONFIG.STOCK_MAX_DELTA;

  return (

    absoluteDelta >= min &&

    absoluteDelta <= max

  );

}

console.log('[V17 OPTION CONTRACT ENGINE LOADED]');
console.log('[AUTOMATIC STRIKE SELECTION READY]');
console.log('[NEAREST EXPIRY VALIDATION READY]');
console.log('[INDEX OTM ONLY]');
console.log('[INDEX DELTA 0.30-0.40]');
console.log('[STOCK DELTA 0.50-0.80]');

// ==========================================
// END OF PART 9A-1
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 9A-2 - LIVE OPTION CHAIN ENGINE
// ==========================================

async function v17FetchOptionChain(

  underlyingKey,

  expiry,

  marketType

) {

  if (

    !underlyingKey ||

    !isValidExpiry(expiry) ||

    state.shuttingDown

  ) {

    throw new Error('INVALID_OPTION_CHAIN_REQUEST');

  }

  const generation = MASTER_ENGINE.generation;

  const cacheKey =

    `${generation}:${underlyingKey}:${expiry}`;

  const cached = getLimitedCache(

    V17_OPTION_ENGINE.chainCache,

    cacheKey

  );

  if (

    cached &&

    Date.now() - cached.requestedAt <= 3000

  ) {

    return cached;

  }

  const requestedAt = Date.now();

  const params = new URLSearchParams({

    instrument_key: underlyingKey,

    expiry_date: expiry

  });

  const response = await api(

    `/v2/option/chain?${params.toString()}`,

    marketType === 'INDEX'

      ? 'INDEX'

      : 'STOCK'

  );

  if (

    !Array.isArray(response.data) ||

    response.data.length === 0

  ) {

    throw new Error('OPTION_CHAIN_EMPTY');

  }

  if (

    !validateMasterGeneration(generation)

  ) {

    throw new Error('OPTION_MASTER_CHANGED');

  }

  if (

    Date.now() - requestedAt >

      V17_OPTION_CONFIG.MAX_CHAIN_AGE_MS

  ) {

    throw new Error('OPTION_CHAIN_REQUEST_EXPIRED');

  }

  const result = {

    source: 'UPSTOX',

    generation,

    underlyingKey,

    expiry,

    requestedAt,

    fetchedAt: Date.now(),

    rows: response.data

  };

  // Small cache to reduce Render RAM.

  setLimitedCache(

    V17_OPTION_ENGINE.chainCache,

    cacheKey,

    result,

    4

  );

  return result;

}

// ==========================================
// OPTION SPREAD CALCULATION
// ==========================================

function v17OptionSpread(bid, ask) {

  if (

    !Number.isFinite(bid) ||

    !Number.isFinite(ask) ||

    bid <= 0 ||

    ask < bid

  ) {

    return null;

  }

  return (

    (ask - bid) /

    ((ask + bid) / 2)

  ) * 100;

}

// ==========================================
// NORMALIZE UPSTOX OPTION CHAIN ROW
// ==========================================

function v17NormalizeOptionRow(

  row,

  action,

  candidate,

  underlyingKey,

  expiry

) {

  if (

    row.underlying_key !== underlyingKey ||

    row.expiry !== expiry

  ) {

    return null;

  }

  const leg = action.type === 'CE'

    ? row.call_options

    : row.put_options;

  if (!leg?.instrument_key) return null;

  const contract = getInstrumentByKey(

    leg.instrument_key

  );

  if (

    !v17ValidateOptionContract(

      contract,

      underlyingKey,

      action.type,

      expiry

    )

  ) {

    V17_OPTION_ENGINE.stats.invalidContracts++;

    return null;

  }

  const market = leg.market_data;

  const greeks = leg.option_greeks;

  if (!market || !greeks) return null;

  const spot = safeNumber(

    row.underlying_spot_price

  );

  const strike = safeNumber(

    row.strike_price

  );

  const ltp = safeNumber(market.ltp);

  const bid = safeNumber(market.bid_price);

  const ask = safeNumber(market.ask_price);

  const bidQty = safeNumber(market.bid_qty);

  const askQty = safeNumber(market.ask_qty);

  const oi = safeNumber(market.oi);

  const volume = safeNumber(market.volume);

  const delta = safeNumber(greeks.delta);

  if (

    [

      spot, strike, ltp, bid, ask,

      bidQty, askQty, oi, volume, delta

    ].some(value => value === null)

  ) {

    return null;

  }

  if (

    spot <= 0 ||

    strike !== contract.strike_price ||

    ltp < V17_OPTION_CONFIG.MIN_PREMIUM ||

    ltp > V17_OPTION_CONFIG.MAX_PREMIUM ||

    oi <= 0 ||

    volume <= 0 ||

    bidQty <= 0 ||

    askQty <= 0

  ) {

    return null;

  }

  if (

    !v17ValidateOptionDelta(

      delta,

      candidate.marketType,

      action.type

    )

  ) {

    return null;

  }

  const otm = v17IsOTMStrike(

    action.type,

    strike,

    spot

  );

  if (

    candidate.marketType === 'INDEX' &&

    V17_OPTION_CONFIG.INDEX_OTM_ONLY &&

    !otm

  ) {

    return null;

  }

  const spreadPercent = v17OptionSpread(

    bid,

    ask

  );

  if (

    spreadPercent === null ||

    spreadPercent >

      V17_OPTION_CONFIG.MAX_SPREAD_PERCENT

  ) {

    return null;

  }

  const entryReference = action.side === 'BUY'

    ? ask

    : bid;

  if (

    entryReference < V17_OPTION_CONFIG.MIN_PREMIUM ||

    entryReference > V17_OPTION_CONFIG.MAX_PREMIUM

  ) {

    return null;

  }

  return {

    source: 'UPSTOX',

    instrumentKey: contract.instrument_key,

    tradingSymbol: contract.trading_symbol,

    underlyingKey,

    marketType: candidate.marketType,

    optionType: action.type,

    side: action.side,

    expiry,

    strike,

    spot,

    otm,

    ltp,

    bid,

    ask,

    bidQty,

    askQty,

    oi,

    volume,

    delta,

    absoluteDelta: Math.abs(delta),

    gamma: safeNumber(greeks.gamma),

    theta: safeNumber(greeks.theta),

    vega: safeNumber(greeks.vega),

    iv: safeNumber(greeks.iv),

    lotSize: contract.lot_size,

    rawTickSize: contract.tick_size,

    spreadPercent,

    entryReference,

    chainTimestampVerified: false

  };

}

// ==========================================
// AUTOMATIC OPTION SHORTLIST
// ==========================================

function v17BuildOptionShortlist(

  chain,

  candidate,

  action

) {

  const results = [];

  for (const row of chain.rows) {

    const option = v17NormalizeOptionRow(

      row,

      action,

      candidate,

      chain.underlyingKey,

      chain.expiry

    );

    if (option) {

      results.push({

        ...option,

        chainRequestedAt: chain.requestedAt,

        chainFetchedAt: chain.fetchedAt

      });

    }

  }

  const targetDelta =

    candidate.marketType === 'INDEX'

      ? 0.35

      : 0.65;

  results.sort((a, b) =>

    a.spreadPercent - b.spreadPercent ||

    Math.abs(a.absoluteDelta - targetDelta) -

      Math.abs(b.absoluteDelta - targetDelta) ||

    b.volume - a.volume ||

    b.oi - a.oi

  );

  return results.slice(

    0,

    V17_OPTION_CONFIG.MAX_SHORTLIST

  );

}

console.log('[LIVE UPSTOX OPTION CHAIN READY]');
console.log('[OPTION GREEKS VALIDATION READY]');
console.log('[OPTION OI VOLUME FILTER READY]');
console.log('[PREMIUM 5-1000 FILTER READY]');
console.log('[MAXIMUM SPREAD 2 PERCENT]');
console.log('[LOW RAM OPTION SHORTLIST READY]');

// ==========================================
// END OF PART 9A-2
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 9A-3 - LIVE OPTION QUOTE VALIDATION
// ==========================================

function v17NormalizeLiveOptionQuote(

  quote,

  expectedKey

) {

  if (

    !quote ||

    quote.instrument_token !== expectedKey

  ) {

    return null;

  }

  const timestamp = v17OptionTimestamp(

    quote.timestamp

  );

  const lastTradeTime = v17OptionTimestamp(

    quote.last_trade_time

  );

  if (

    !v17IsFreshOptionTimestamp(timestamp) ||

    !v17IsFreshOptionTimestamp(lastTradeTime)

  ) {

    V17_OPTION_ENGINE.stats.staleQuotes++;

    return null;

  }

  const ltp = safeNumber(quote.last_price);

  const oi = safeNumber(quote.oi);

  const volume = safeNumber(quote.volume);

  const normalizeDepth = rows =>

    (Array.isArray(rows) ? rows : [])

      .map(row => ({

        price: safeNumber(row.price),

        quantity: safeNumber(row.quantity)

      }))

      .filter(row =>

        row.price !== null &&

        row.quantity !== null &&

        row.price > 0 &&

        row.quantity > 0

      );

  const bids = normalizeDepth(

    quote.depth?.buy

  ).sort((a, b) => b.price - a.price);

  const asks = normalizeDepth(

    quote.depth?.sell

  ).sort((a, b) => a.price - b.price);

  if (

    ltp === null ||

    oi === null ||

    volume === null ||

    ltp <= 0 ||

    oi <= 0 ||

    volume <= 0 ||

    !bids.length ||

    !asks.length

  ) {

    return null;

  }

  const bid = bids[0].price;

  const ask = asks[0].price;

  const spreadPercent = v17OptionSpread(

    bid,

    ask

  );

  if (

    spreadPercent === null ||

    spreadPercent >

      V17_OPTION_CONFIG.MAX_SPREAD_PERCENT

  ) {

    V17_OPTION_ENGINE.stats.liquidityRejected++;

    return null;

  }

  return {

    valid: true,

    source: 'UPSTOX',

    instrumentKey: expectedKey,

    timestamp,

    lastTradeTime,

    ltp,

    oi,

    volume,

    bid,

    ask,

    bidQty: bids[0].quantity,

    askQty: asks[0].quantity,

    spreadPercent,

    totalBuyQuantity:

      safeNumber(quote.total_buy_quantity),

    totalSellQuantity:

      safeNumber(quote.total_sell_quantity)

  };

}

// ==========================================
// VERIFY LIVE SPOT PRICE
// ==========================================

function v17GetVerifiedSpot(

  quote,

  underlyingKey

) {

  if (

    !quote ||

    quote.instrument_token !== underlyingKey

  ) {

    return null;

  }

  const timestamp = v17OptionTimestamp(

    quote.timestamp

  );

  const price = safeNumber(

    quote.last_price

  );

  if (

    !v17IsFreshOptionTimestamp(timestamp) ||

    price === null ||

    price <= 0

  ) {

    return null;

  }

  return {

    price,

    timestamp,

    source: 'UPSTOX'

  };

}

// ==========================================
// BATCH LIVE OPTION VERIFICATION
// ==========================================

async function v17VerifyOptionShortlist(

  shortlist,

  candidate,

  underlyingKey

) {

  if (!shortlist.length) return [];

  const keys = [

    underlyingKey,

    ...shortlist.map(item =>

      item.instrumentKey

    )

  ];

  const response = await getBatchMarketQuotes(

    keys,

    candidate.marketType === 'INDEX'

      ? 'INDEX'

      : 'STOCK'

  );

  const spot = v17GetVerifiedSpot(

    response.quotes.get(underlyingKey),

    underlyingKey

  );

  if (!spot) return [];

  const results = [];

  for (const option of shortlist) {

    if (

      Date.now() - option.chainRequestedAt >

        V17_OPTION_CONFIG.MAX_CHAIN_AGE_MS

    ) {

      continue;

    }

    const quote = v17NormalizeLiveOptionQuote(

      response.quotes.get(option.instrumentKey),

      option.instrumentKey

    );

    if (!quote) continue;

    const otm = v17IsOTMStrike(

      option.optionType,

      option.strike,

      spot.price

    );

    if (

      candidate.marketType === 'INDEX' &&

      !otm

    ) {

      continue;

    }

    const entry = option.side === 'BUY'

      ? quote.ask

      : quote.bid;

    const availableQty = option.side === 'BUY'

      ? quote.askQty

      : quote.bidQty;

    if (

      entry < V17_OPTION_CONFIG.MIN_PREMIUM ||

      entry > V17_OPTION_CONFIG.MAX_PREMIUM ||

      quote.ltp < V17_OPTION_CONFIG.MIN_PREMIUM ||

      quote.ltp > V17_OPTION_CONFIG.MAX_PREMIUM ||

      availableQty < option.lotSize

    ) {

      continue;

    }

    const verified = {

      ...option,

      ...quote,

      spot: spot.price,

      spotTimestamp: spot.timestamp,

      otm,

      entryReference: entry,

      generation: candidate.generation,

      quoteFreshnessVerified: true,

      // REST option-chain Greeks have no

      // individual exchange timestamp.

      greekTimestampVerified: false,

      entryQuoteType: option.side === 'BUY'

        ? 'BEST_ASK'

        : 'BEST_BID'

    };

    setLimitedCache(

      V17_OPTION_ENGINE.liveQuotes,

      option.instrumentKey,

      verified,

      V17_OPTION_CONFIG.MAX_CACHE_SIZE

    );

    results.push(verified);

  }

  results.sort((a, b) =>

    a.spreadPercent - b.spreadPercent ||

    b.volume - a.volume ||

    b.oi - a.oi

  );

  return results;

}

console.log('[LIVE OPTION LTP READY]');
console.log('[EXCHANGE TIMESTAMP VALIDATION READY]');
console.log('[STALE OPTION QUOTE REJECTION READY]');
console.log('[LIVE SPOT OTM REVALIDATION READY]');
console.log('[BID ASK QUANTITY VALIDATION READY]');

// ==========================================
// END OF PART 9A-3
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 9B-1 - OPTION RISK CALCULATOR
// ==========================================

// Explicitly configure tick size units
// after verifying the instrument master.
//
// OPTION_TICK_UNIT=PAISE
// or
// OPTION_TICK_UNIT=RUPEES

function v17GetOptionTickSize(rawTickSize) {

  const raw = safeNumber(rawTickSize);

  if (raw === null || raw <= 0) {

    return null;

  }

  const unit = process.env.OPTION_TICK_UNIT;

  if (unit === 'PAISE') {

    return raw / 100;

  }

  if (unit === 'RUPEES') {

    return raw;

  }

  return null;

}

// ==========================================
// PRICE TICK ROUNDING
// ==========================================

function v17RoundOptionTick(

  price,

  tick,

  mode = 'NEAREST'

) {

  if (

    !Number.isFinite(price) ||

    !Number.isFinite(tick) ||

    price <= 0 ||

    tick <= 0

  ) {

    return null;

  }

  const units = price / tick;

  let rounded;

  if (mode === 'UP') {

    rounded = Math.ceil(units - 1e-9);

  } else if (mode === 'DOWN') {

    rounded = Math.floor(units + 1e-9);

  } else {

    rounded = Math.round(units);

  }

  const result = Number(

    (rounded * tick).toFixed(8)

  );

  return result > 0 ? result : null;

}

// ==========================================
// OPTION STOP LOSS AND TARGETS
// ==========================================

function v17CalculateOptionLevels(option) {

  const entry = safeNumber(

    option.entryReference

  );

  const tick = v17GetOptionTickSize(

    option.rawTickSize

  );

  const lotSize = option.lotSize;

  if (

    entry === null ||

    entry <= 0 ||

    tick === null ||

    !Number.isInteger(lotSize) ||

    lotSize <= 0 ||

    !['BUY', 'SELL'].includes(option.side)

  ) {

    return v17OptionWait(

      'OPTION_PRICE_TICK_OR_LOT_INVALID'

    );

  }

  const slPercent =

    V17_OPTION_CONFIG.STOP_LOSS_PERCENT / 100;

  const t1Percent =

    V17_OPTION_CONFIG.TARGET1_PERCENT / 100;

  const t2Percent =

    V17_OPTION_CONFIG.TARGET2_PERCENT / 100;

  const buy = option.side === 'BUY';

  const roundedEntry = v17RoundOptionTick(

    entry,

    tick,

    buy ? 'UP' : 'DOWN'

  );

  if (roundedEntry === null) {

    return v17OptionWait('ENTRY_ROUNDING_FAILED');

  }

  const stopLoss = v17RoundOptionTick(

    roundedEntry *

      (buy ? 1 - slPercent : 1 + slPercent),

    tick,

    buy ? 'DOWN' : 'UP'

  );

  const target1 = v17RoundOptionTick(

    roundedEntry *

      (buy ? 1 + t1Percent : 1 - t1Percent),

    tick,

    buy ? 'DOWN' : 'UP'

  );

  const target2 = v17RoundOptionTick(

    roundedEntry *

      (buy ? 1 + t2Percent : 1 - t2Percent),

    tick,

    buy ? 'DOWN' : 'UP'

  );

  if (

    [stopLoss, target1, target2].some(

      value => value === null

    )

  ) {

    return v17OptionWait(

      'INVALID_OPTION_SL_TARGET'

    );

  }

  const levelsValid = buy

    ? stopLoss < roundedEntry &&

      roundedEntry < target1 &&

      target1 < target2

    : stopLoss > roundedEntry &&

      roundedEntry > target1 &&

      target1 > target2;

  if (!levelsValid) {

    return v17OptionWait(

      'OPTION_LEVEL_DIRECTION_INVALID'

    );

  }

  const riskPoints = Math.abs(

    roundedEntry - stopLoss

  );

  const reward1Points = Math.abs(

    target1 - roundedEntry

  );

  const reward2Points = Math.abs(

    target2 - roundedEntry

  );

  const riskPerLot = Number(

    (riskPoints * lotSize).toFixed(2)

  );

  const reward1PerLot = Number(

    (reward1Points * lotSize).toFixed(2)

  );

  const reward2PerLot = Number(

    (reward2Points * lotSize).toFixed(2)

  );

  return {

    valid: true,

    entry: roundedEntry,

    stopLoss,

    target1,

    target2,

    tickSize: tick,

    lotSize,

    riskPoints,

    reward1Points,

    reward2Points,

    riskPerLot,

    reward1PerLot,

    reward2PerLot,

    rewardRisk1:

      reward1PerLot / riskPerLot,

    rewardRisk2:

      reward2PerLot / riskPerLot,

    premiumValuePerLot:

      roundedEntry * lotSize,

    maximumLossBeforeCharges:

      buy

        ? roundedEntry * lotSize

        : null,

    maximumLossStatus:

      buy

        ? 'FULL_PREMIUM_AT_RISK'

        : 'MANUAL_HEDGE_REQUIRED',

    plannedStopRiskOnly: true,

    chargesIncluded: false,

    slippageIncluded: false

  };

}

// ==========================================
// CAPITAL RISK PRECHECK
// ==========================================

function v17OptionRiskPrecheck(

  option,

  levels

) {

  if (!levels?.valid) {

    return v17OptionWait('RISK_LEVELS_MISSING');

  }

  const capital = CONFIG.CAPITAL;

  const maxTradeRisk = CONFIG.MAX_TRADE_RISK;

  const maxDailyLoss = CONFIG.MAX_DAILY_LOSS;

  const blocks = [];

  if (

    !Number.isFinite(capital) ||

    !Number.isFinite(maxTradeRisk) ||

    !Number.isFinite(maxDailyLoss) ||

    capital <= 0 ||

    maxTradeRisk <= 0 ||

    maxDailyLoss <= 0

  ) {

    blocks.push('INVALID_CAPITAL_CONFIGURATION');

  }

  if (levels.riskPerLot > maxTradeRisk) {

    blocks.push('RISK_PER_LOT_EXCEEDS_LIMIT');

  }

  if (state.dailyPnL?.lossLimitReached) {

    blocks.push('DAILY_LOSS_LIMIT_REACHED');

  }

  if (

    option.side === 'BUY' &&

    levels.premiumValuePerLot > capital

  ) {

    blocks.push('INSUFFICIENT_CONFIGURED_CAPITAL');

  }

  const dailyLedgerReady =

    state.dailyPnL?.date === istDate() &&

    Number.isFinite(state.dailyPnL?.realized) &&

    Number.isFinite(state.dailyPnL?.unrealized);

  const dailyLoss = dailyLedgerReady

    ? Math.max(0, -state.dailyPnL.realized) +

      Math.max(0, -state.dailyPnL.unrealized)

    : null;

  const remainingDailyRisk = dailyLedgerReady

    ? Math.max(0, maxDailyLoss - dailyLoss)

    : null;

  if (!dailyLedgerReady) {

    blocks.push('DAILY_RISK_LEDGER_NOT_READY');

  }

  if (

    remainingDailyRisk !== null &&

    levels.riskPerLot > remainingDailyRisk

  ) {

    blocks.push('REMAINING_DAILY_RISK_INSUFFICIENT');

  }

  const plannedRiskBudget =

    remainingDailyRisk === null

      ? 0

      : Math.min(

          maxTradeRisk,

          remainingDailyRisk

        );

  const estimatedLots =

    levels.riskPerLot > 0

      ? Math.floor(

          plannedRiskBudget / levels.riskPerLot

        )

      : 0;

  return {

    valid: true,

    preliminaryRiskPassed: blocks.length === 0,

    capital,

    maxTradeRisk,

    maxDailyLoss,

    dailyLoss,

    remainingDailyRisk,

    plannedRiskPerLot: levels.riskPerLot,

    estimatedLotsByStopRisk: estimatedLots,

    approvedLots: 0,

    activeTradeRiskVerified: false,

    chargesVerified: false,

    finalRiskApproved: false,

    blocks,

    tradeEntryAllowed: false

  };

}

console.log('[OPTION SL 20 PERCENT READY]');
console.log('[OPTION TARGET1 30 PERCENT READY]');
console.log('[OPTION TARGET2 50 PERCENT READY]');
console.log('[RISK PER LOT DISPLAY READY]');
console.log('[REWARD PER LOT DISPLAY READY]');
console.log('[TICK SIZE ROUNDING READY]');
console.log('[CAPITAL RISK PRECHECK READY]');

// ==========================================
// END OF PART 9B-1
// ==========================================
     
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 9B-2 - OPTION ENTRY PROTECTION
// ==========================================

function v17OptionEntryProtection(

  candidate,

  option,

  levels,

  risk

) {

  const blocks = [];

  if (

    !v17ValidateOptionCandidate(candidate)

  ) {

    blocks.push('DIRECTION_CANDIDATE_EXPIRED');

  }

  if (!v17OptionMarketWindow()) {

    blocks.push('MARKET_WINDOW_CLOSED');

  }

  if (

    !v17IsFreshOptionTimestamp(option.timestamp) ||

    !v17IsFreshOptionTimestamp(option.lastTradeTime)

  ) {

    blocks.push('OPTION_QUOTE_STALE');

  }

  if (!option.greekTimestampVerified) {

    blocks.push('LIVE_GREEKS_VERIFICATION_PENDING');

  }

  if (!levels.valid) {

    blocks.push('OPTION_LEVELS_INVALID');

  }

  if (!risk.preliminaryRiskPassed) {

    blocks.push(...(risk.blocks || []));

  }

  if (

    CONFIG.SHADOW_MODE ||

    V17_SCORE_ENGINE.validation.shadowMode

  ) {

    blocks.push('SHADOW_MODE_ACTIVE');

  }

  if (

    !V17_SCORE_ENGINE.validation.backtestPassed

  ) {

    blocks.push('BACKTEST_APPROVAL_PENDING');

  }

  if (

    !V17_SCORE_ENGINE.validation.liveDataVerified

  ) {

    blocks.push('LIVE_DATA_VERIFICATION_PENDING');

  }

  if (

    !CONFIG.LIVE_ENTRY_ENABLED ||

    !V17_SCORE_ENGINE.validation.liveApproved

  ) {

    blocks.push('LIVE_ENTRY_DISABLED');

  }

  // Never approve naked short options.

  if (option.side === 'SELL') {

    blocks.push('NAKED_OPTION_SELL_BLOCKED');

    blocks.push('MANUAL_HEDGE_REQUIRED');

    blocks.push('HEDGE_FIRST_CONFIRMATION_REQUIRED');

    blocks.push('MAXIMUM_SPREAD_LOSS_PENDING');

    blocks.push('MANUAL_MARGIN_CHECK_REQUIRED');

  }

  if (option.expiry === istDate()) {

    blocks.push('EXPIRY_DAY_RISK_REVIEW_REQUIRED');

  }

  // Mandatory until Part 10 integration.

  blocks.push('FINAL_RISK_ENGINE_PENDING');

  blocks.push('EXCHANGE_SESSION_VALIDATION_PENDING');

  return {

    signal: 'WAIT',

    entryStatus: 'BLOCKED',

    tradeEntryAllowed: false,

    approvedLots: 0,

    entryBlocks: [...new Set(blocks)],

    hedgeRequired: option.side === 'SELL',

    nakedSellBlocked: option.side === 'SELL',

    autoHedgeSelection: false,

    autoMarginVerification: false,

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ==========================================
// OPTION CACHE CLEANUP
// ==========================================

function v17CleanupOptionCache() {

  if (

    V17_OPTION_ENGINE.generation !==

      MASTER_ENGINE.generation

  ) {

    V17_OPTION_ENGINE.chainCache.clear();

    V17_OPTION_ENGINE.selections.clear();

    V17_OPTION_ENGINE.liveQuotes.clear();

    V17_OPTION_ENGINE.generation =

      MASTER_ENGINE.generation;

  }

  for (const [key, value] of

    V17_OPTION_ENGINE.chainCache

  ) {

    if (

      Date.now() - value.requestedAt >

        V17_OPTION_CONFIG.MAX_CHAIN_AGE_MS

    ) {

      V17_OPTION_ENGINE.chainCache.delete(key);

    }

  }

  for (const [key, value] of

    V17_OPTION_ENGINE.liveQuotes

  ) {

    if (

      !v17IsFreshOptionTimestamp(value.timestamp)

    ) {

      V17_OPTION_ENGINE.liveQuotes.delete(key);

    }

  }

  for (const [key, value] of

    V17_OPTION_ENGINE.selections

  ) {

    if (

      !v17IsFreshOptionTimestamp(

        value.option?.timestamp

      )

    ) {

      V17_OPTION_ENGINE.selections.delete(key);

    }

  }

}

// ==========================================
// INTERNAL AUTOMATIC STRIKE SELECTION
// ==========================================

async function v17SelectOptionInternal(candidate) {

  if (

    state.shuttingDown ||

    !v17OptionMarketWindow() ||

    !v17ValidateOptionCandidate(candidate)

  ) {

    return v17OptionWait(

      'INVALID_OR_EXPIRED_DIRECTION'

    );

  }

  v17CleanupOptionCache();

  const action = v17GetOptionAction(

    candidate.marketType,

    candidate.direction

  );

  if (!action) {

    return v17OptionWait('OPTION_ACTION_INVALID');

  }

  const underlyingKey = v17GetOptionUnderlying(

    candidate

  );

  if (!underlyingKey) {

    return v17OptionWait('UNDERLYING_KEY_MISSING');

  }

  const nearest = getNearestOptionChain(

    underlyingKey

  );

  if (

    !nearest ||

    !isValidExpiry(nearest.expiry)

  ) {

    return v17OptionWait(

      'NEAREST_EXPIRY_UNAVAILABLE'

    );

  }

  const chain = await v17FetchOptionChain(

    underlyingKey,

    nearest.expiry,

    candidate.marketType

  );

  const shortlist = v17BuildOptionShortlist(

    chain,

    candidate,

    action

  );

  if (!shortlist.length) {

    return v17OptionWait(

      'NO_OPTION_PASSED_CHAIN_FILTERS'

    );

  }

  const verified = await v17VerifyOptionShortlist(

    shortlist,

    candidate,

    underlyingKey

  );

  if (!verified.length) {

    return v17OptionWait(

      'NO_FRESH_LIQUID_OPTION_AVAILABLE'

    );

  }

  if (

    !v17ValidateOptionCandidate(candidate)

  ) {

    return v17OptionWait(

      'DIRECTION_EXPIRED_DURING_SELECTION'

    );

  }

  const eligible = [];

  const rejected = [];

  for (const option of verified) {

    const levels = v17CalculateOptionLevels(

      option

    );

    if (!levels.valid) {

      rejected.push({

        instrumentKey: option.instrumentKey,

        reason: levels.reason

      });

      continue;

    }

    const risk = v17OptionRiskPrecheck(

      option,

      levels

    );

    if (!risk.preliminaryRiskPassed) {

      rejected.push({

        instrumentKey: option.instrumentKey,

        riskPerLot: levels.riskPerLot,

        blocks: risk.blocks

      });

      continue;

    }

    eligible.push({

      option,

      levels,

      risk

    });

  }

  if (!eligible.length) {

    return v17OptionWait(

      'NO_OPTION_PASSED_RISK_PRECHECK',

      { rejected }

    );

  }

  const selected = eligible[0];

  const protection = v17OptionEntryProtection(

    candidate,

    selected.option,

    selected.levels,

    selected.risk

  );

  const result = {

    valid: true,

    source: 'UPSTOX',

    symbol: candidate.symbol,

    marketType: candidate.marketType,

    direction: candidate.direction,

    directionAlert: candidate.directionAlert,

    bullishScore: candidate.bullishScore,

    bearishScore: candidate.bearishScore,

    strengthScore: candidate.strengthScore,

    generation: candidate.generation,

    candleTime: candidate.candleTime,

    optionSelected: true,

    optionAction:

      `${action.type} ${action.side}`,

    option: selected.option,

    levels: selected.levels,

    risk: selected.risk,

    alternatives: eligible.length - 1,

    ...protection,

    selectedAt: Date.now()

  };

  setLimitedCache(

    V17_OPTION_ENGINE.selections,

    `${candidate.marketType}:${candidate.symbol}`,

    result,

    V17_OPTION_CONFIG.MAX_CACHE_SIZE

  );

  return result;

}

// ==========================================
// DUPLICATE OPTION REQUEST PROTECTION
// ==========================================

async function v17SelectOption(candidate) {

  if (!v17ValidateOptionCandidate(candidate)) {

    return v17OptionWait(

      'INVALID_DIRECTION_CANDIDATE'

    );

  }

  const key = [

    candidate.generation,

    candidate.marketType,

    candidate.symbol,

    candidate.candleTime,

    candidate.direction

  ].join(':');

  if (V17_OPTION_ENGINE.pending.has(key)) {

    return V17_OPTION_ENGINE.pending.get(key);

  }

  if (V17_OPTION_ENGINE.pending.size >= 10) {

    return v17OptionWait('OPTION_ENGINE_BUSY');

  }

  V17_OPTION_ENGINE.stats.requests++;

  const task = (async () => {

    try {

      const result = await

        v17SelectOptionInternal(candidate);

      if (result.valid) {

        V17_OPTION_ENGINE.stats.selected++;

      } else {

        V17_OPTION_ENGINE.stats.rejected++;

      }

      console.log(

        '[V17 OPTION SELECTION]',

        JSON.stringify({

          symbol: candidate.symbol,

          action: result.optionAction ?? null,

          strike: result.option?.strike ?? null,

          expiry: result.option?.expiry ?? null,

          delta: result.option?.delta ?? null,

          ltp: result.option?.ltp ?? null,

          entry: result.levels?.entry ?? null,

          stopLoss: result.levels?.stopLoss ?? null,

          target1: result.levels?.target1 ?? null,

          target2: result.levels?.target2 ?? null,

          riskPerLot:

            result.levels?.riskPerLot ?? null,

          signal: 'WAIT',

          reason: result.reason ?? null,

          entryBlocks: result.entryBlocks ?? []

        })

      );

      return result;

    } catch (error) {

      V17_OPTION_ENGINE.stats.rejected++;

      logError('V17_OPTION_SELECTION', error);

      return v17OptionWait(

        'OPTION_SELECTION_FAILED'

      );

    }

  })();

  V17_OPTION_ENGINE.pending.set(key, task);

  try {

    return await task;

  } finally {

    V17_OPTION_ENGINE.pending.delete(key);

  }

}

// ==========================================
// OPTION DASHBOARD STATUS
// ==========================================

function getV17OptionStatus() {

  v17CleanupOptionCache();

  return {

    version: CONFIG.VERSION,

    source: 'UPSTOX',

    selections: [

      ...V17_OPTION_ENGINE.selections.values()

    ],

    liveQuotes: [

      ...V17_OPTION_ENGINE.liveQuotes.values()

    ],

    pendingRequests:

      V17_OPTION_ENGINE.pending.size,

    chainCacheSize:

      V17_OPTION_ENGINE.chainCache.size,

    stats: {

      ...V17_OPTION_ENGINE.stats

    },

    nakedSellBlock: true,

    autoHedgeSelection: false,

    autoMarginVerification: false,

    autoOrder: false,

    manualTradeOnly: true,

    updatedAt: Date.now()

  };

}

// ==========================================
// PART 9 FINAL CONFIGURATION LOGS
// ==========================================

console.log('================================');

console.log('[V17 OPTION SELECTION ENGINE LOADED]');

console.log('[AUTOMATIC STRIKE SELECTION READY]');
console.log('[NEAREST EXPIRY READY]');

console.log('[INDEX BULLISH = PE SELL]');
console.log('[INDEX BEARISH = CE SELL]');

console.log('[STOCK BULLISH = CE BUY]');
console.log('[STOCK BEARISH = PE BUY]');

console.log('[INDEX OTM ONLY]');
console.log('[INDEX DELTA 0.30-0.40]');
console.log('[STOCK DELTA 0.50-0.80]');

console.log('[PREMIUM 5-1000]');
console.log('[MAXIMUM SPREAD 2 PERCENT]');

console.log('[OPTION OI VOLUME REQUIRED]');
console.log('[AUTOMATIC LOT SIZE READY]');
console.log('[LIVE OPTION LTP READY]');

console.log('[SL 20 PERCENT]');
console.log('[TARGET1 30 PERCENT]');
console.log('[TARGET2 50 PERCENT]');

console.log('[RISK PER LOT DISPLAY READY]');
console.log('[REWARD PER LOT DISPLAY READY]');

console.log('[STALE QUOTE PROTECTION READY]');
console.log('[DUPLICATE REQUEST PROTECTION READY]');

console.log('[NAKED SELL BLOCK ENABLED]');
console.log('[MANUAL HEDGE REQUIRED]');

console.log('[AUTO HEDGE SELECTION DISABLED]');
console.log('[AUTO MARGIN VERIFICATION DISABLED]');
console.log('[AUTO ORDER DISABLED]');

console.log('[LIVE UPSTOX DATA ONLY]');
console.log('[NO FAKE SIGNALS]');
console.log('[MANUAL TRADE ONLY]');

console.log('[FINAL RISK VALIDATION PENDING]');
console.log('[LIVE ENTRY DISABLED]');

console.log('================================');

// ==========================================
// END OF PART 9B-2
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 10A-1 - CAPITAL PROTECTION ENGINE
// ==========================================

const V17_RISK_CONFIG = Object.freeze({

  CAPITAL: 120000,

  MAX_TRADE_RISK: 1200,

  MAX_DAILY_LOSS: 2400,

  MAX_ACTIVE_RISK: 2400,

  EXPIRY_DAY_ENTRY_BLOCK: true,

  REQUIRE_MANUAL_MARGIN_CHECK: true,

  REQUIRE_ACTUAL_FILL_CONFIRMATION: true,

  REQUIRE_CHARGES_ESTIMATE: true,

  REQUIRE_SLIPPAGE_ESTIMATE: true,

  MANUAL_HEDGE_ONLY: true,

  HEDGE_FIRST_REQUIRED: true,

  SHORT_EXIT_FIRST_REQUIRED: true,

  NAKED_SELL_BLOCK: true,

  AUTO_HEDGE_SELECTION: false,

  AUTO_MARGIN_VERIFICATION: false,

  AUTO_ORDER: false,

  MANUAL_TRADE_ONLY: true

});

const V17_RISK_ENGINE = {

  date: null,

  initialized: false,

  reconciled: false,

  capitalLocked: true,

  lockReason: 'LEDGER_NOT_INITIALIZED',

  realizedPnL: null,

  unrealizedPnL: null,

  pnlUpdatedAt: null,

  availableFunds: null,

  reservations: new Map(),

  manualTrades: new Map(),

  closedTrades: [],

  processedEvents: new Set(),

  stats: {

    riskChecks: 0,

    approved: 0,

    rejected: 0,

    hedgeChecks: 0,

    capitalLocks: 0

  }

};

// ==========================================
// RISK REJECTION RESPONSE
// ==========================================

function v17RiskWait(reason, extra = {}) {

  return {

    valid: false,

    signal: 'WAIT',

    riskApproved: false,

    tradeEntryAllowed: false,

    autoOrder: false,

    manualTradeOnly: true,

    reason,

    ...extra

  };

}

// ==========================================
// CAPITAL PROTECTION LOCK
// ==========================================

function v17LockCapital(reason) {

  V17_RISK_ENGINE.capitalLocked = true;

  V17_RISK_ENGINE.lockReason = reason;

  V17_RISK_ENGINE.stats.capitalLocks++;

  console.warn(

    '[V17 CAPITAL PROTECTION LOCK]',

    reason

  );

  return v17RiskWait(reason);

}

// ==========================================
// MONEY ROUNDING
// ==========================================

function v17RiskMoney(value) {

  return Number.isFinite(value)

    ? Math.round(value * 100) / 100

    : null;

}

// ==========================================
// CHARGES AND SLIPPAGE VALIDATION
// ==========================================

function v17ValidateTradeCosts(input) {

  const charges = safeNumber(

    input?.estimatedRoundTripCharges

  );

  const slippage = safeNumber(

    input?.estimatedRoundTripSlippage

  );

  if (

    charges === null ||

    slippage === null ||

    charges <= 0 ||

    slippage < 0 ||

    input?.costsConfirmed !== true

  ) {

    return v17RiskWait(

      'TRADE_COST_ESTIMATE_REQUIRED'

    );

  }

  return {

    valid: true,

    charges,

    slippage,

    totalCosts: charges + slippage,

    estimated: true

  };

}

console.log('[V17 CAPITAL 120000]');

console.log('[MAX TRADE RISK 1200]');

console.log('[MAX DAILY LOSS 2400]');

console.log('[CAPITAL PROTECTION LOCK LOADED]');

console.log('[MANUAL HEDGE ONLY]');

// ==========================================
// END OF PART 10A-1
// ==========================================

// ==========================================
// PART 10A-2 - MANUAL HEDGE VALIDATION
// ==========================================

async function v17ValidateManualHedge(

  selection,

  input

) {

  V17_RISK_ENGINE.stats.hedgeChecks++;

  if (

    !selection?.valid ||

    selection.optionSelected !== true ||

    selection.option?.side !== 'SELL' ||

    selection.source !== 'UPSTOX'

  ) {

    return v17RiskWait(

      'VALID_SHORT_OPTION_REQUIRED'

    );

  }

  const short = getInstrumentByKey(

    selection.option.instrumentKey

  );

  const hedge = getInstrumentByKey(

    input?.hedgeInstrumentKey

  );

  if (!short || !hedge) {

    return v17RiskWait(

      'MANUAL_HEDGE_CONTRACT_MISSING'

    );

  }

  if (

    !validateMasterGeneration(

      selection.generation

    )

  ) {

    return v17RiskWait(

      'INSTRUMENT_MASTER_CHANGED'

    );

  }

  const sameContractGroup =

    short.instrument_key !==

      hedge.instrument_key &&

    short.underlying_key ===

      hedge.underlying_key &&

    short.instrument_type ===

      hedge.instrument_type &&

    short.expiry === hedge.expiry &&

    short.segment === hedge.segment &&

    short.lot_size === hedge.lot_size;

  if (!sameContractGroup) {

    return v17RiskWait(

      'HEDGE_CONTRACT_MISMATCH'

    );

  }

  if (

    !['CE', 'PE'].includes(

      short.instrument_type

    ) ||

    !isValidExpiry(short.expiry)

  ) {

    return v17RiskWait(

      'INVALID_HEDGE_EXPIRY_OR_TYPE'

    );

  }

  // Bull put spread:
  // Sell higher strike PE.
  // Buy lower strike PE.
  //
  // Bear call spread:
  // Sell lower strike CE.
  // Buy higher strike CE.

  const strikeValid =

    short.instrument_type === 'PE'

      ? hedge.strike_price < short.strike_price

      : hedge.strike_price > short.strike_price;

  if (!strikeValid) {

    return v17RiskWait(

      'INVALID_PROTECTIVE_HEDGE_STRIKE'

    );

  }

  const lots = safeNumber(input.lots);

  if (

    !Number.isInteger(lots) ||

    lots <= 0

  ) {

    return v17RiskWait('INVALID_LOT_QUANTITY');

  }

  const quantity = lots * short.lot_size;

  const hedgeFill = safeNumber(

    input.hedgeFillPremium

  );

  const hedgeFilledQuantity = safeNumber(

    input.hedgeFilledQuantity

  );

  if (

    hedgeFill === null ||

    hedgeFill <= 0 ||

    hedgeFilledQuantity !== quantity ||

    input.hedgeBuyExecuted !== true ||

    !String(input.hedgeFillReference || '').trim()

  ) {

    return v17RiskWait(

      'HEDGE_BUY_FIRST_CONFIRMATION_REQUIRED'

    );

  }

  const response = await getBatchMarketQuotes(

    [

      short.instrument_key,

      hedge.instrument_key

    ],

    selection.marketType === 'INDEX'

      ? 'INDEX'

      : 'STOCK'

  );

  const shortQuote = v17NormalizeLiveOptionQuote(

    response.quotes.get(short.instrument_key),

    short.instrument_key

  );

  const hedgeQuote = v17NormalizeLiveOptionQuote(

    response.quotes.get(hedge.instrument_key),

    hedge.instrument_key

  );

  if (!shortQuote || !hedgeQuote) {

    return v17RiskWait(

      'FRESH_HEDGE_AND_SHORT_QUOTES_REQUIRED'

    );

  }

  if (shortQuote.bidQty < quantity) {

    return v17RiskWait(

      'SHORT_OPTION_LIQUIDITY_INSUFFICIENT'

    );

  }

  if (

    !validateMasterGeneration(

      selection.generation

    )

  ) {

    return v17RiskWait(

      'MASTER_CHANGED_DURING_HEDGE_CHECK'

    );

  }

  return {

    valid: true,

    source: 'UPSTOX',

    symbol: selection.symbol,

    shortKey: short.instrument_key,

    hedgeKey: hedge.instrument_key,

    shortStrike: short.strike_price,

    hedgeStrike: hedge.strike_price,

    optionType: short.instrument_type,

    expiry: short.expiry,

    shortEntryReference: shortQuote.bid,

    hedgeFillPremium: hedgeFill,

    hedgeLiveLTP: hedgeQuote.ltp,

    hedgeExitReference: hedgeQuote.bid,

    shortLiveLTP: shortQuote.ltp,

    shortQuoteTime: shortQuote.timestamp,

    hedgeQuoteTime: hedgeQuote.timestamp,

    lotSize: short.lot_size,

    lots,

    quantity,

    generation: selection.generation,

    hedgeFillReference:

      String(input.hedgeFillReference),

    hedgeBuyConfirmed: true,

    executionVerification:

      'USER_ATTESTED_NOT_BROKER_VERIFIED',

    autoHedgeSelection: false,

    autoOrder: false

  };

}

console.log('[MANUAL HEDGE STRIKE VALIDATION READY]');

console.log('[SAME EXPIRY HEDGE PROTECTION READY]');

console.log('[HEDGE QUANTITY MATCH READY]');

console.log('[HEDGE BUY FIRST REQUIRED]');

console.log('[LIVE HEDGE QUOTE VALIDATION READY]');

// ==========================================
// END OF PART 10A-2
// ==========================================
    
// ==========================================
// PART 10A-3 - SPREAD PAYOFF ENGINE
// ==========================================

function v17CalculateManualSpreadRisk(

  hedge,

  input

) {

  if (!hedge?.valid) {

    return v17RiskWait(

      'VALID_MANUAL_HEDGE_REQUIRED'

    );

  }

  const costs = v17ValidateTradeCosts(input);

  if (!costs.valid) return costs;

  const width = Math.abs(

    hedge.shortStrike - hedge.hedgeStrike

  );

  const netCredit =

    hedge.shortEntryReference -

    hedge.hedgeFillPremium;

  if (

    !Number.isFinite(width) ||

    !Number.isFinite(netCredit) ||

    width <= 0 ||

    netCredit <= 0 ||

    netCredit >= width

  ) {

    return v17RiskWait(

      'INVALID_CREDIT_SPREAD'

    );

  }

  const quantity = hedge.quantity;

  const grossCredit = netCredit * quantity;

  const grossMaxLoss =

    (width - netCredit) * quantity;

  const grossMaxProfit = grossCredit;

  const maximumLoss =

    grossMaxLoss + costs.totalCosts;

  const maximumProfit =

    grossMaxProfit - costs.totalCosts;

  const breakEven =

    hedge.optionType === 'PE'

      ? hedge.shortStrike - netCredit

      : hedge.shortStrike + netCredit;

  if (

    !Number.isFinite(maximumLoss) ||

    maximumLoss <= 0 ||

    maximumProfit <= 0

  ) {

    return v17RiskWait(

      'INVALID_NET_SPREAD_PAYOFF'

    );

  }

  return {

    valid: true,

    riskType: 'DEFINED_RISK_CREDIT_SPREAD',

    source: 'UPSTOX',

    shortKey: hedge.shortKey,

    hedgeKey: hedge.hedgeKey,

    hedgeFillReference: hedge.hedgeFillReference,

    expiry: hedge.expiry,

    strikeWidth: width,

    netCreditPerUnit: v17RiskMoney(netCredit),

    netCreditTotal: v17RiskMoney(grossCredit),

    maximumLossBeforeCosts:

      v17RiskMoney(grossMaxLoss),

    maximumLoss:

      v17RiskMoney(maximumLoss),

    maximumProfit:

      v17RiskMoney(maximumProfit),

    riskPerLot:

      v17RiskMoney(maximumLoss / hedge.lots),

    rewardPerLot:

      v17RiskMoney(maximumProfit / hedge.lots),

    rewardRiskRatio:

      maximumProfit / maximumLoss,

    breakEvenBeforeCosts:

      v17RiskMoney(breakEven),

    charges: costs.charges,

    slippage: costs.slippage,

    quantity,

    lots: hedge.lots,

    riskWithinLimit:

      maximumLoss <= V17_RISK_CONFIG.MAX_TRADE_RISK,

    hedgeBuyConfirmed: true,

    maximumLossEstimated: true,

    tradeEntryAllowed: false

  };

}

// ==========================================
// LONG OPTION FULL PREMIUM RISK
// ==========================================

function v17CalculateLongOptionRisk(

  selection,

  input

) {

  if (

    !selection?.valid ||

    selection.option?.side !== 'BUY' ||

    selection.source !== 'UPSTOX' ||

    !v17IsFreshOptionTimestamp(

      selection.option.timestamp

    )

  ) {

    return v17RiskWait(

      'VALID_FRESH_LONG_OPTION_REQUIRED'

    );

  }

  const lots = safeNumber(input.lots);

  const lotSize = selection.option.lotSize;

  const entry = selection.levels?.entry;

  if (

    !Number.isInteger(lots) ||

    lots <= 0 ||

    !Number.isInteger(lotSize) ||

    lotSize <= 0 ||

    !Number.isFinite(entry) ||

    entry <= 0

  ) {

    return v17RiskWait(

      'INVALID_LONG_OPTION_QUANTITY'

    );

  }

  const costs = v17ValidateTradeCosts(input);

  if (!costs.valid) return costs;

  const quantity = lots * lotSize;

  const premiumRisk = entry * quantity;

  const maximumLoss =

    premiumRisk + costs.totalCosts;

  return {

    valid: true,

    source: 'UPSTOX',

    riskType: 'LONG_OPTION_FULL_PREMIUM',

    instrumentKey: selection.option.instrumentKey,

    expiry: selection.option.expiry,

    quantity,

    lots,

    premiumRisk,

    plannedStopRisk:

      selection.levels.riskPerLot * lots,

    maximumLoss: v17RiskMoney(maximumLoss),

    riskPerLot:

      v17RiskMoney(maximumLoss / lots),

    maximumProfit: null,

    target1Reward:

      v17RiskMoney(

        selection.levels.reward1PerLot *

        lots - costs.totalCosts

      ),

    target2Reward:

      v17RiskMoney(

        selection.levels.reward2PerLot *

        lots - costs.totalCosts

      ),

    charges: costs.charges,

    slippage: costs.slippage,

    riskWithinLimit:

      maximumLoss <= V17_RISK_CONFIG.MAX_TRADE_RISK,

    tradeEntryAllowed: false

  };

}

console.log('[NET CREDIT CALCULATION READY]');

console.log('[MAXIMUM SPREAD LOSS READY]');

console.log('[MAXIMUM SPREAD PROFIT READY]');

console.log('[FULL PREMIUM RISK VALIDATION READY]');

console.log('[CHARGES SLIPPAGE CALCULATION READY]');

// ==========================================
// END OF PART 10A-3
// ==========================================
  
// ==========================================
// PART 10B-1 - DAILY RISK LEDGER
// ==========================================

function v17InitializeDailyRiskLedger(input) {

  if (

    V17_RISK_ENGINE.initialized &&

    V17_RISK_ENGINE.date === istDate()

  ) {

    return v17RiskWait(

      'DAILY_LEDGER_ALREADY_INITIALIZED'

    );

  }

  if (

    V17_RISK_ENGINE.manualTrades.size > 0 ||

    V17_RISK_ENGINE.reservations.size > 0

  ) {

    return v17LockCapital(

      'EXISTING_POSITION_RECONCILIATION_REQUIRED'

    );

  }

  const realized = safeNumber(

    input?.realizedPnL

  );

  const unrealized = safeNumber(

    input?.unrealizedPnL

  );

  const funds = safeNumber(

    input?.availableFunds

  );

  if (

    input?.date !== istDate() ||

    input?.positionsReconciled !== true ||

    input?.noOpenPositions !== true ||

    realized === null ||

    unrealized !== 0 ||

    funds === null ||

    funds < 0

  ) {

    return v17LockCapital(

      'MANUAL_ACCOUNT_RECONCILIATION_REQUIRED'

    );

  }

  V17_RISK_ENGINE.date = istDate();

  V17_RISK_ENGINE.initialized = true;

  V17_RISK_ENGINE.reconciled = true;

  V17_RISK_ENGINE.realizedPnL = realized;

  V17_RISK_ENGINE.unrealizedPnL = unrealized;

  V17_RISK_ENGINE.availableFunds = funds;

  V17_RISK_ENGINE.pnlUpdatedAt = Date.now();

  V17_RISK_ENGINE.capitalLocked = false;

  V17_RISK_ENGINE.lockReason = null;

  v17EvaluateCapitalProtection();

  return getV17RiskStatus();

}

// ==========================================
// RESERVED AND ACTIVE TRADE RISK
// ==========================================

function v17GetReservedRisk() {

  let total = 0;

  for (const reservation of

    V17_RISK_ENGINE.reservations.values()

  ) {

    total += reservation.maximumLoss;

  }

  return total;

}

function v17GetActiveTradeRisk() {

  let total = 0;

  for (const trade of

    V17_RISK_ENGINE.manualTrades.values()

  ) {

    total += trade.maximumLoss;

  }

  return total;

}

// ==========================================
// DAILY CAPITAL PROTECTION
// ==========================================

function v17EvaluateCapitalProtection() {

  const engine = V17_RISK_ENGINE;

  if (

    !engine.initialized ||

    !engine.reconciled ||

    engine.date !== istDate()

  ) {

    return v17LockCapital(

      'DAILY_LEDGER_NOT_RECONCILED'

    );

  }

  if (

    !Number.isFinite(engine.realizedPnL) ||

    !Number.isFinite(engine.unrealizedPnL)

  ) {

    return v17LockCapital(

      'ACTUAL_PNL_UNAVAILABLE'

    );

  }

  const dailyLoss =

    Math.max(0, -engine.realizedPnL) +

    Math.max(0, -engine.unrealizedPnL);

  const reservedRisk = v17GetReservedRisk();

  const activeRisk = v17GetActiveTradeRisk();

  const totalExposure =

    dailyLoss + reservedRisk + activeRisk;

  const remainingRisk = Math.max(

    0,

    V17_RISK_CONFIG.MAX_DAILY_LOSS -

      totalExposure

  );

  state.dailyPnL.date = engine.date;

  state.dailyPnL.realized = engine.realizedPnL;

  state.dailyPnL.unrealized = engine.unrealizedPnL;

  state.dailyPnL.total =

    engine.realizedPnL + engine.unrealizedPnL;

  state.dailyPnL.lossLimitReached =

    dailyLoss >= V17_RISK_CONFIG.MAX_DAILY_LOSS;

  if (state.dailyPnL.lossLimitReached) {

    return v17LockCapital(

      'DAILY_MAXIMUM_LOSS_REACHED'

    );

  }

  if (

    totalExposure >

      V17_RISK_CONFIG.MAX_DAILY_LOSS

  ) {

    return v17LockCapital(

      'TOTAL_RISK_BUDGET_EXCEEDED'

    );

  }

  return {

    valid: true,

    capitalLocked: engine.capitalLocked,

    dailyLoss,

    reservedRisk,

    activeRisk,

    totalExposure,

    remainingRisk

  };

}

// ==========================================
// ACTUAL MANUAL PNL UPDATE
// ==========================================

function v17UpdateActualDailyPnL(input) {

  if (

    !V17_RISK_ENGINE.initialized ||

    V17_RISK_ENGINE.date !== istDate() ||

    input?.reconciled !== true

  ) {

    return v17LockCapital(

      'PNL_RECONCILIATION_REQUIRED'

    );

  }

  const realized = safeNumber(

    input.realizedPnL

  );

  const unrealized = safeNumber(

    input.unrealizedPnL

  );

  if (realized === null || unrealized === null) {

    return v17LockCapital(

      'INVALID_ACTUAL_PNL'

    );

  }

  V17_RISK_ENGINE.realizedPnL = realized;

  V17_RISK_ENGINE.unrealizedPnL = unrealized;

  V17_RISK_ENGINE.pnlUpdatedAt = Date.now();

  return v17EvaluateCapitalProtection();

}

console.log('[DAILY RISK LEDGER LOADED]');

console.log('[ACTIVE TRADE RISK RESERVATION READY]');

console.log('[DAILY LOSS LOCK READY]');

// ==========================================
// END OF PART 10B-1
// ==========================================
  
// ==========================================
// PART 10B-2 - MANUAL ENTRY VALIDATION
// ==========================================

async function v17PrepareManualEntry(

  selection,

  input

) {

  V17_RISK_ENGINE.stats.riskChecks++;

  const reject = (reason, extra = {}) => {

    V17_RISK_ENGINE.stats.rejected++;

    return v17RiskWait(reason, extra);

  };

  if (

    !selection?.valid ||

    selection.optionSelected !== true ||

    selection.source !== 'UPSTOX' ||

    !['BUY', 'SELL'].includes(

      selection.option?.side

    )

  ) {

    return reject('INVALID_OPTION_SELECTION');

  }

  if (

    !validateMasterGeneration(

      selection.generation

    ) ||

    selection.candleTime !==

      expectedCompletedCandle()

  ) {

    return reject('OPTION_SELECTION_EXPIRED');

  }

  if (

    state.shuttingDown ||

    !v17OptionMarketWindow()

  ) {

    return reject('MARKET_WINDOW_CLOSED');

  }

  if (

    await getMorningSessionStatus() !== 'OPEN'

  ) {

    return reject('EXCHANGE_SESSION_UNVERIFIED');

  }

  if (

    !isValidExpiry(selection.option.expiry) ||

    (

      V17_RISK_CONFIG.EXPIRY_DAY_ENTRY_BLOCK &&

      selection.option.expiry === istDate()

    )

  ) {

    return reject('EXPIRY_DAY_ENTRY_BLOCKED');

  }

  if (

    input?.manualMarginChecked !== true ||

    input?.manualFundsChecked !== true

  ) {

    return reject(

      'MANUAL_MARGIN_AND_FUNDS_CHECK_REQUIRED'

    );

  }

  if (

    CONFIG.SHADOW_MODE ||

    !CONFIG.LIVE_ENTRY_ENABLED ||

    !V17_SCORE_ENGINE.validation.backtestPassed ||

    !V17_SCORE_ENGINE.validation.liveDataVerified ||

    !V17_SCORE_ENGINE.validation.liveApproved ||

    V17_SCORE_ENGINE.validation.shadowMode

  ) {

    return reject('LIVE_ENTRY_NOT_APPROVED');

  }

  if (

    !selection.option.greekTimestampVerified

  ) {

    return reject('LIVE_GREEKS_NOT_VERIFIED');

  }

  const ledger = v17EvaluateCapitalProtection();

  if (

    !ledger.valid ||

    V17_RISK_ENGINE.capitalLocked

  ) {

    return reject('CAPITAL_PROTECTION_LOCKED');

  }

  let risk;

  let hedge = null;

  if (selection.option.side === 'SELL') {

    hedge = await v17ValidateManualHedge(

      selection,

      input

    );

    if (!hedge.valid) {

      return reject(

        'NAKED_SELL_BLOCKED',

        { hedgeReason: hedge.reason }

      );

    }

    risk = v17CalculateManualSpreadRisk(

      hedge,

      input

    );

  } else {

    risk = v17CalculateLongOptionRisk(

      selection,

      input

    );

  }

  if (!risk.valid) return risk;

  // Recheck after asynchronous quote requests.

  if (

    state.shuttingDown ||

    !v17OptionMarketWindow() ||

    !validateMasterGeneration(

      selection.generation

    ) ||

    selection.candleTime !==

      expectedCompletedCandle()

  ) {

    return reject('ENTRY_EXPIRED_DURING_CHECK');

  }

  const currentLedger =

    v17EvaluateCapitalProtection();

  if (

    !currentLedger.valid ||

    V17_RISK_ENGINE.capitalLocked

  ) {

    return reject('CAPITAL_PROTECTION_LOCKED');

  }

  const pnlAge =

    Date.now() - V17_RISK_ENGINE.pnlUpdatedAt;

  if (

    !Number.isFinite(pnlAge) ||

    pnlAge < 0 ||

    pnlAge > CONFIG.QUOTE_MAX_AGE_MS

  ) {

    return reject('DAILY_PNL_STALE');

  }

  if (

    risk.maximumLoss >

      V17_RISK_CONFIG.MAX_TRADE_RISK

  ) {

    return reject(

      'MAXIMUM_TRADE_RISK_EXCEEDED',

      { risk }

    );

  }

  if (

    risk.maximumLoss >

      currentLedger.remainingRisk ||

    risk.maximumLoss +

      currentLedger.activeRisk +

      currentLedger.reservedRisk >

        V17_RISK_CONFIG.MAX_ACTIVE_RISK

  ) {

    return reject(

      'DAILY_RISK_BUDGET_INSUFFICIENT',

      { risk }

    );

  }

  const requiredFunds = safeNumber(

    input.manualRequiredFunds

  );

  if (

    requiredFunds === null ||

    requiredFunds <= 0 ||

    requiredFunds >

      V17_RISK_ENGINE.availableFunds ||

    requiredFunds >

      V17_RISK_CONFIG.CAPITAL ||

    (

      selection.option.side === 'BUY' &&

      requiredFunds < risk.maximumLoss

    )

  ) {

    return reject('MANUAL_FUNDS_CHECK_FAILED');

  }

  let reservedFunds = 0;

  for (const r of

    V17_RISK_ENGINE.reservations.values()

  ) {

    reservedFunds += r.requiredFunds;

  }

  if (

    reservedFunds + requiredFunds >

      V17_RISK_ENGINE.availableFunds

  ) {

    return reject('AVAILABLE_FUNDS_RESERVED');

  }

  const optionKey = selection.option.instrumentKey;

  const hedgeKey = hedge?.hedgeKey || null;

  const fillReference =

    hedge?.hedgeFillReference || null;

  const used = [

    ...V17_RISK_ENGINE.reservations.values(),

    ...V17_RISK_ENGINE.manualTrades.values()

  ].some(item =>

    item.optionKey === optionKey ||

    (

      hedgeKey &&

      (

        item.hedgeKey === hedgeKey ||

        item.optionKey === hedgeKey ||

        item.hedgeFillReference === fillReference

      )

    ) ||

    item.hedgeKey === optionKey

  );

  if (used) {

    return reject(

      'DUPLICATE_TRADE_OR_HEDGE_ALLOCATION'

    );

  }

  const id = crypto.randomUUID();

  const reservation = {

    id,

    symbol: selection.symbol,

    optionKey,

    hedgeKey,

    hedgeFillReference: fillReference,

    side: selection.option.side,

    expiry: selection.option.expiry,

    quantity: risk.quantity,

    lots: risk.lots,

    maximumLoss: risk.maximumLoss,

    requiredFunds,

    risk,

    hedge,

    createdAt: Date.now(),

    expiresAt: Date.now() + 10000,

    status: 'RESERVED',

    source: 'UPSTOX'

  };

  V17_RISK_ENGINE.reservations.set(

    id,

    reservation

  );

  V17_RISK_ENGINE.stats.approved++;

  return {

    valid: true,

    reservationId: id,

    riskApproved: true,

    risk,

    hedge,

    expiresAt: reservation.expiresAt,

    signal: 'WAIT',

    entryStatus: 'RISK_RESERVED',

    tradeEntryAllowed: false,

    reason: 'FINAL_EXECUTION_INTEGRATION_PENDING',

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ==========================================
// RESERVATION EXPIRY PROTECTION
// ==========================================

function v17CheckExpiredReservations() {

  for (const item of

    V17_RISK_ENGINE.reservations.values()

  ) {

    if (

      item.status === 'RESERVED' &&

      Date.now() > item.expiresAt

    ) {

      item.status = 'RECONCILIATION_REQUIRED';

      // Do not silently release risk.
      // A manual fill may have occurred.

      v17LockCapital(

        'EXPIRED_RESERVATION_RECONCILE'

      );

    }

  }

}

console.log('[MANUAL ENTRY RISK VALIDATION READY]');

console.log('[NAKED SELL BLOCK READY]');

console.log('[EXPIRY DAY ENTRY BLOCK READY]');

console.log('[DUPLICATE HEDGE ALLOCATION BLOCK READY]');

console.log('[RISK RESERVATION READY]');

// ==========================================
// END OF PART 10B-2
// ==========================================
    
// ==========================================
// PART 10B-3 - MANUAL FILL AND EXIT ENGINE
// ==========================================

function v17RegisterActualManualFill(input) {

  const reservation =

    V17_RISK_ENGINE.reservations.get(

      input?.reservationId

    );

  const fillReference =

    String(input?.fillReference || '').trim();

  if (

    !reservation ||

    !fillReference ||

    input?.actualFillConfirmed !== true ||

    input.instrumentKey !== reservation.optionKey ||

    input.side !== reservation.side

  ) {

    return v17LockCapital(

      'UNRECONCILED_MANUAL_FILL'

    );

  }

  if (

    V17_RISK_ENGINE.processedEvents.has(

      fillReference

    )

  ) {

    return v17RiskWait('DUPLICATE_FILL_EVENT');

  }

  const fillPrice = safeNumber(input.fillPrice);

  const quantity = safeNumber(input.quantity);

  if (

    fillPrice === null ||

    fillPrice <= 0 ||

    quantity !== reservation.quantity

  ) {

    return v17LockCapital(

      'PARTIAL_OR_INVALID_FILL_RECONCILE'

    );

  }

  let maximumLoss;

  if (reservation.side === 'SELL') {

    if (!reservation.hedge?.hedgeBuyConfirmed) {

      return v17LockCapital(

        'NAKED_SHORT_POSITION_RECONCILE'

      );

    }

    const actualCredit =

      fillPrice -

      reservation.hedge.hedgeFillPremium;

    maximumLoss = Math.max(

      0,

      (

        reservation.risk.strikeWidth -

        actualCredit

      ) * quantity

    ) +

      reservation.risk.charges +

      reservation.risk.slippage;

  } else {

    maximumLoss =

      fillPrice * quantity +

      reservation.risk.charges +

      reservation.risk.slippage;

  }

  const trade = {

    ...reservation,

    tradeId: reservation.id,

    fillReference,

    actualEntryPrice: fillPrice,

    actualQuantity: quantity,

    maximumLoss: v17RiskMoney(maximumLoss),

    shortClosedQuantity: 0,

    hedgeClosedQuantity: 0,

    shortExitValue: 0,

    hedgeExitValue: 0,

    status: 'ACTIVE',

    openedAt: Date.now(),

    executionVerification: 'USER_ATTESTED',

    autoOrder: false

  };

  // Record actual exposure even when
  // the manual fill violates a risk limit.

  V17_RISK_ENGINE.manualTrades.set(

    trade.tradeId,

    trade

  );

  V17_RISK_ENGINE.reservations.delete(

    reservation.id

  );

  V17_RISK_ENGINE.processedEvents.add(

    fillReference

  );

  if (

    Date.now() > reservation.expiresAt ||

    maximumLoss > V17_RISK_CONFIG.MAX_TRADE_RISK

  ) {

    v17LockCapital(

      'ACTUAL_FILL_RISK_OR_EXPIRY_VIOLATION'

    );

  }

  v17EvaluateCapitalProtection();

  return {

    valid: true,

    tradeRecorded: true,

    trade,

    capitalLocked: V17_RISK_ENGINE.capitalLocked

  };

}

// ==========================================
// MANUAL EXIT SEQUENCE VALIDATION
// ==========================================

function v17ValidateManualExit(

  tradeId,

  leg

) {

  const trade =

    V17_RISK_ENGINE.manualTrades.get(tradeId);

  if (!trade) {

    return v17RiskWait('TRADE_NOT_FOUND');

  }

  if (

    trade.side === 'SELL' &&

    leg === 'HEDGE' &&

    trade.shortClosedQuantity <

      trade.actualQuantity

  ) {

    return v17RiskWait(

      'CLOSE_SHORT_OPTION_FIRST'

    );

  }

  if (

    leg !== 'PRIMARY' &&

    leg !== 'HEDGE'

  ) {

    return v17RiskWait('INVALID_EXIT_LEG');

  }

  if (leg === 'HEDGE' && !trade.hedgeKey) {

    return v17RiskWait('NO_HEDGE_POSITION');

  }

  return {

    valid: true,

    tradeId,

    leg,

    manualExitSequencePassed: true,

    autoOrder: false

  };

}

// ==========================================
// RECORD ACTUAL MANUAL EXIT FILL
// ==========================================

function v17RecordManualExitFill(input) {

  const trade =

    V17_RISK_ENGINE.manualTrades.get(

      input?.tradeId

    );

  const reference =

    String(input?.fillReference || '').trim();

  const price = safeNumber(input?.fillPrice);

  const quantity = safeNumber(input?.quantity);

  if (

    !trade ||

    !reference ||

    input.actualFillConfirmed !== true ||

    price === null ||

    price <= 0 ||

    !Number.isInteger(quantity) ||

    quantity <= 0

  ) {

    return v17LockCapital(

      'EXIT_FILL_RECONCILIATION_REQUIRED'

    );

  }

  if (

    V17_RISK_ENGINE.processedEvents.has(reference)

  ) {

    return v17RiskWait('DUPLICATE_EXIT_FILL');

  }

  const hedgeExit = input.leg === 'HEDGE';

  const expectedKey = hedgeExit

    ? trade.hedgeKey

    : trade.optionKey;

  const expectedSide = hedgeExit

    ? 'SELL'

    : trade.side === 'SELL'

      ? 'BUY'

      : 'SELL';

  if (

    !['PRIMARY', 'HEDGE'].includes(input.leg) ||

    !expectedKey ||

    input.instrumentKey !== expectedKey ||

    input.side !== expectedSide

  ) {

    return v17LockCapital('EXIT_CONTRACT_MISMATCH');

  }

  const field = hedgeExit

    ? 'hedgeClosedQuantity'

    : 'shortClosedQuantity';

  const valueField = hedgeExit

    ? 'hedgeExitValue'

    : 'shortExitValue';

  if (

    trade[field] + quantity >

      trade.actualQuantity

  ) {

    return v17LockCapital(

      'EXIT_QUANTITY_MISMATCH'

    );

  }

  const sequence = v17ValidateManualExit(

    trade.tradeId,

    input.leg

  );

  // Actual fills must be recorded even if
  // the user executed them out of sequence.

  trade[field] += quantity;

  trade[valueField] += price * quantity;

  V17_RISK_ENGINE.processedEvents.add(reference);

  if (!sequence.valid) {

    trade.status = 'EXPOSURE_RECONCILIATION';

    v17LockCapital('HEDGE_EXIT_SEQUENCE_VIOLATION');

  }

  const primaryClosed =

    trade.shortClosedQuantity ===

      trade.actualQuantity;

  const hedgeClosed =

    !trade.hedgeKey ||

    trade.hedgeClosedQuantity ===

      trade.actualQuantity;

  if (primaryClosed && hedgeClosed) {

    trade.status = 'CLOSED_PENDING_RECONCILIATION';

    trade.closedAt = Date.now();

    // Keep risk reserved until actual
    // net P&L and charges are reconciled.

    V17_RISK_ENGINE.reconciled = false;

    v17LockCapital('CLOSED_TRADE_PNL_RECONCILE');

  }

  return {

    valid: true,

    tradeId: trade.tradeId,

    status: trade.status,

    primaryClosed,

    hedgeClosed,

    capitalLocked: V17_RISK_ENGINE.capitalLocked,

    autoOrder: false

  };

}

console.log('[ACTUAL MANUAL FILL RECORDING READY]');

console.log('[SHORT OPTION EXIT FIRST READY]');

console.log('[PARTIAL EXIT TRACKING READY]');

console.log('[DUPLICATE EXIT PROTECTION READY]');

// ==========================================
// END OF PART 10B-3
// ==========================================

// ==========================================
// PART 10B-4 - RISK DASHBOARD STATUS
// ==========================================

function getV17RiskStatus() {

  v17CheckExpiredReservations();

  const engine = V17_RISK_ENGINE;

  const reservedRisk = v17GetReservedRisk();

  const activeRisk = v17GetActiveTradeRisk();

  const dailyLoss =

    Number.isFinite(engine.realizedPnL) &&

    Number.isFinite(engine.unrealizedPnL)

      ? Math.max(0, -engine.realizedPnL) +

        Math.max(0, -engine.unrealizedPnL)

      : null;

  return {

    version: CONFIG.VERSION,

    capital: V17_RISK_CONFIG.CAPITAL,

    maximumTradeRisk:

      V17_RISK_CONFIG.MAX_TRADE_RISK,

    maximumDailyLoss:

      V17_RISK_CONFIG.MAX_DAILY_LOSS,

    date: engine.date,

    initialized: engine.initialized,

    reconciled: engine.reconciled,

    realizedPnL: engine.realizedPnL,

    unrealizedPnL: engine.unrealizedPnL,

    pnlUpdatedAt: engine.pnlUpdatedAt,

    availableFunds: engine.availableFunds,

    dailyLoss,

    reservedRisk,

    activeRisk,

    remainingDailyRisk:

      dailyLoss === null

        ? null

        : Math.max(

            0,

            V17_RISK_CONFIG.MAX_DAILY_LOSS -

              dailyLoss -

              reservedRisk -

              activeRisk

          ),

    capitalLocked: engine.capitalLocked,

    lockReason: engine.lockReason,

    activeTrades: [

      ...engine.manualTrades.values()

    ],

    reservations: [

      ...engine.reservations.values()

    ],

    stats: { ...engine.stats },

    nakedSellBlocked: true,

    expiryDayEntryBlocked: true,

    manualHedgeOnly: true,

    hedgeBuyFirst: true,

    shortExitFirst: true,

    autoHedgeSelection: false,

    autoMarginVerification: false,

    autoOrder: false,

    manualTradeOnly: true,

    liveEntryEnabled: false,

    updatedAt: Date.now()

  };

}

// ==========================================
// PART 10 FINAL CONFIGURATION LOGS
// ==========================================

console.log('================================');

console.log('[V17 MANUAL RISK ENGINE LOADED]');

console.log('[CAPITAL 120000]');

console.log('[PER TRADE MAXIMUM RISK 1200]');

console.log('[DAILY MAXIMUM LOSS 2400]');

console.log('[MANUAL HEDGE VALIDATION READY]');

console.log('[NET CREDIT CALCULATION READY]');

console.log('[MAXIMUM SPREAD LOSS READY]');

console.log('[MAXIMUM SPREAD PROFIT READY]');

console.log('[CHARGES SLIPPAGE REQUIRED]');

console.log('[ACTIVE RISK RESERVATION READY]');

console.log('[DAILY RISK LEDGER READY]');

console.log('[CAPITAL PROTECTION LOCK ENABLED]');

console.log('[EXPIRY DAY ENTRY BLOCK ENABLED]');

console.log('[HEDGE BUY FIRST REQUIRED]');

console.log('[SHORT OPTION EXIT FIRST REQUIRED]');

console.log('[NAKED SELL BLOCK ENABLED]');

console.log('[AUTO HEDGE SELECTION DISABLED]');

console.log('[AUTO MARGIN VERIFICATION DISABLED]');

console.log('[AUTO ORDER DISABLED]');

console.log('[LIVE UPSTOX MARKET DATA ONLY]');

console.log('[MANUAL TRADE ONLY]');

console.log('[PERSISTENT LEDGER INTEGRATION PENDING]');

console.log('[LIVE ENTRY DISABLED]');

console.log('================================');

// ==========================================
// END OF PART 10B-4
// ==========================================
    

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 11A-1 - LIVE MARKET CONFIGURATION
// ==========================================

const V17WebSocket = require('ws');
const V17Protobuf = require('protobufjs');

const V17_LIVE_CONFIG = Object.freeze({

  REFRESH_MS: 1000,

  HEARTBEAT_MS: 30000,

  CONNECTION_TIMEOUT_MS: 15000,

  MAX_QUOTE_AGE_MS: 10000,

  MAX_HEARTBEAT_AGE_MS: 90000,

  RECONNECT_MIN_MS: 5000,

  RECONNECT_MAX_MS: 120000,

  REST_BACKUP_INTERVAL_MS: 15000,

  SUBSCRIPTION_INTERVAL_MS: 5000,

  MAX_SUBSCRIPTIONS: 100,

  MAX_MESSAGE_BYTES: 2 * 1024 * 1024,

  MAX_ALERTS: 200,

  RAM_TARGET_MB: 250,

  RAM_WARNING_MB: 300,

  RAM_CRITICAL_MB: 420,

  AUTO_ORDER: false,

  MANUAL_TRADE_ONLY: true

});

const V17_LIVE_ENGINE = {

  socket: null,

  decoder: null,

  running: false,

  connecting: false,

  connected: false,

  authBlocked: false,

  reconnectTimer: null,

  heartbeatTimer: null,

  subscriptionTimer: null,

  monitorTimer: null,

  restTimer: null,

  reconnectAttempts: 0,

  connectionGeneration: 0,

  lastHeartbeat: null,

  lastMessage: null,

  lastConnected: null,

  lastError: null,

  restRunning: false,

  subscriptions: new Set(),

  quotes: new Map(),

  segmentStatus: {},

  tradeMarks: new Map(),

  tradePlans: new Map(),

  reversalChecks: new Map(),

  exitAlerts: [],

  alertKeys: new Set(),

  stats: {

    messages: 0,

    decoded: 0,

    decodeErrors: 0,

    reconnects: 0,

    staleQuotes: 0,

    restRequests: 0,

    droppedQuotes: 0

  }

};

// ==========================================
// PROTOBUF DECODER
// ==========================================

async function v17LoadMarketProto() {

  const protoPath = path.join(

    __dirname,

    'MarketDataFeedV3.proto'

  );

  if (!fs.existsSync(protoPath)) {

    throw new Error('UPSTOX_V3_PROTO_FILE_MISSING');

  }

  const root = await V17Protobuf.load(protoPath);

  V17_LIVE_ENGINE.decoder = root.lookupType(

    'com.upstox.marketdatafeederv3udapi.rpc.proto.FeedResponse'

  );

  console.log('[V17 PROTOBUF DECODER LOADED]');

}

// ==========================================
// PRIORITY SUBSCRIPTION UNIVERSE
// ==========================================

function v17GetLiveSubscriptionKeys() {

  const required = new Set();

  const optional = new Set();

  const add = (set, key) => {

    if (typeof key === 'string' && key.includes('|')) {

      set.add(key);

    }

  };

  // Priority 1: actual manual trades.

  for (const trade of

    V17_RISK_ENGINE.manualTrades.values()

  ) {

    add(required, trade.optionKey);

    add(required, trade.hedgeKey);

  }

  // Priority 2: pending risk reservations.

  for (const item of

    V17_RISK_ENGINE.reservations.values()

  ) {

    add(required, item.optionKey);

    add(required, item.hedgeKey);

  }

  // Priority 3: all four indexes and futures.

  for (const item of state.indexes) {

    add(required, item.instrument_key);

    add(required, item.futureKey);

  }

  // Priority 4: selected option candidates.

  for (const selection of

    V17_OPTION_ENGINE.selections.values()

  ) {

    if (

      selection.candleTime ===

        expectedCompletedCandle()

    ) {

      add(optional, selection.option?.instrumentKey);

    }

  }

  if (

    required.size >

      V17_LIVE_CONFIG.MAX_SUBSCRIPTIONS

  ) {

    v17LockCapital('LIVE_SUBSCRIPTION_CAPACITY_EXCEEDED');

    // Existing trade monitoring has priority.

    return [...required];

  }

  const result = [...required];

  if (state.ramMB < V17_LIVE_CONFIG.RAM_TARGET_MB) {

    for (const key of optional) {

      if (result.length >=

        V17_LIVE_CONFIG.MAX_SUBSCRIPTIONS) break;

      if (!required.has(key)) result.push(key);

    }

  }

  return result;

}

console.log('[V17 LIVE CONFIGURATION LOADED]');
console.log('[PRIORITY SUBSCRIPTION READY]');
console.log('[LOW RAM LIVE ENGINE READY]');

// ==========================================
// END OF PART 11A-1
// ==========================================
  
// ==========================================
// PART 11A-2 - UPSTOX V3 CONNECTION ENGINE
// ==========================================

async function v17GetAuthorizedWebSocketURL() {

  const response = await api(

    '/v3/feed/market-data-feed/authorize',

    'INDEX'

  );

  const uri = response.data?.authorized_redirect_uri;

  if (!uri) {

    throw new Error('WEBSOCKET_AUTH_URL_MISSING');

  }

  const url = new URL(uri);

  if (

    url.protocol !== 'wss:' ||

    !url.hostname.endsWith('.upstox.com') ||

    url.username ||

    url.password

  ) {

    throw new Error('INVALID_WEBSOCKET_AUTH_URL');

  }

  return uri;

}

// ==========================================
// SEND BINARY SUBSCRIPTION
// ==========================================

function v17SendSubscription(method, keys) {

  const socket = V17_LIVE_ENGINE.socket;

  if (

    !socket ||

    socket.readyState !== V17WebSocket.OPEN ||

    !keys.length

  ) {

    return false;

  }

  const payload = {

    guid: crypto.randomUUID(),

    method,

    data: {

      mode: 'full',

      instrumentKeys: keys

    }

  };

  socket.send(

    Buffer.from(JSON.stringify(payload)),

    { binary: true },

    error => {

      if (error && socket === V17_LIVE_ENGINE.socket) {

        socket.terminate();

      }

    }

  );

  return true;

}

// ==========================================
// SUBSCRIPTION SYNCHRONIZATION
// ==========================================

function v17SyncSubscriptions() {

  const engine = V17_LIVE_ENGINE;

  if (!engine.connected) return;

  const desired = new Set(

    v17GetLiveSubscriptionKeys()

  );

  const remove = [...engine.subscriptions]

    .filter(key => !desired.has(key));

  const add = [...desired]

    .filter(key => !engine.subscriptions.has(key));

  if (remove.length) {

    if (v17SendSubscription('unsub', remove)) {

      for (const key of remove) {

        engine.subscriptions.delete(key);

        engine.quotes.delete(key);

      }

    }

  }

  if (add.length) {

    if (v17SendSubscription('sub', add)) {

      for (const key of add) {

        engine.subscriptions.add(key);

      }

    }

  }

}

// ==========================================
// RECONNECT BACKOFF
// ==========================================

function v17ScheduleReconnect() {

  const engine = V17_LIVE_ENGINE;

  if (

    !engine.running ||

    state.shuttingDown ||

    engine.authBlocked ||

    API_ENGINE.authFailed ||

    engine.reconnectTimer

  ) {

    return;

  }

  const delay = Math.min(

    V17_LIVE_CONFIG.RECONNECT_MAX_MS,

    V17_LIVE_CONFIG.RECONNECT_MIN_MS *

      2 ** Math.min(engine.reconnectAttempts, 5)

  );

  engine.reconnectAttempts++;

  engine.reconnectTimer = setTimeout(() => {

    engine.reconnectTimer = null;

    void v17ConnectMarketWebSocket();

  }, delay);

  engine.reconnectTimer.unref?.();

  console.log('[V17 WS RECONNECT SCHEDULED]', delay);

}

// ==========================================
// MAIN WEBSOCKET CONNECTION
// ==========================================

async function v17ConnectMarketWebSocket() {

  const engine = V17_LIVE_ENGINE;

  if (

    !engine.running ||

    engine.connecting ||

    engine.socket ||

    engine.authBlocked ||

    API_ENGINE.authFailed ||

    state.shuttingDown

  ) {

    return false;

  }

  engine.connecting = true;

  const generation = ++engine.connectionGeneration;

  try {

    const url = await v17GetAuthorizedWebSocketURL();

    if (

      !engine.running ||

      state.shuttingDown ||

      generation !== engine.connectionGeneration

    ) {

      return false;

    }

    const socket = new V17WebSocket(url, {

      handshakeTimeout:

        V17_LIVE_CONFIG.CONNECTION_TIMEOUT_MS,

      maxPayload:

        V17_LIVE_CONFIG.MAX_MESSAGE_BYTES,

      perMessageDeflate: false,

      followRedirects: false

    });

    engine.socket = socket;

    const current = () =>

      engine.socket === socket &&

      generation === engine.connectionGeneration;

    socket.on('open', () => {

      if (!current()) return;

      engine.connecting = false;

      engine.connected = true;

      engine.lastConnected = Date.now();

      engine.lastHeartbeat = Date.now();

      engine.subscriptions.clear();

      engine.stats.reconnects++;

      state.websocket.connected = true;

      state.websocket.connecting = false;

      v17SyncSubscriptions();

      console.log('[V17 UPSTOX WS CONNECTED]');

    });

    socket.on('message', (buffer, isBinary) => {

      if (!current() || !isBinary) return;

      engine.lastHeartbeat = Date.now();

      engine.lastMessage = Date.now();

      state.websocket.lastMessage = Date.now();

      engine.stats.messages++;

      try {

        const decoded = engine.decoder.decode(buffer);

        const data = engine.decoder.toObject(decoded, {

          longs: String,

          enums: String,

          defaults: false

        });

        v17ProcessMarketFeed(data);

        engine.stats.decoded++;

        engine.reconnectAttempts = 0;

      } catch {

        engine.stats.decodeErrors++;

      }

    });

    socket.on('ping', () => {

      if (current()) {

        engine.lastHeartbeat = Date.now();

      }

    });

    socket.on('pong', () => {

      if (current()) {

        engine.lastHeartbeat = Date.now();

      }

    });

    socket.on('unexpected-response', (request, response) => {

      if (!current()) return;

      if ([401, 403].includes(response.statusCode)) {

        engine.authBlocked = true;

        v17LockCapital('WEBSOCKET_AUTHORIZATION_FAILED');

      }

      response.resume();

      socket.terminate();

    });

    socket.on('error', () => {

      if (!current()) return;

      // Do not log the signed authorization URL.

      engine.lastError = 'WEBSOCKET_CONNECTION_ERROR';

      socket.terminate();

    });

    socket.on('close', () => {

      if (!current()) return;

      engine.socket = null;

      engine.connected = false;

      engine.connecting = false;

      engine.subscriptions.clear();

      engine.segmentStatus = {};

      state.websocket.connected = false;

      state.websocket.connecting = false;

      console.warn('[V17 UPSTOX WS DISCONNECTED]');

      v17ScheduleReconnect();

    });

    return true;

  } catch (error) {

    if (generation !== engine.connectionGeneration) {

      return false;

    }

    engine.connecting = false;

    engine.lastError = 'WEBSOCKET_AUTH_REQUEST_FAILED';

    if (

      API_ENGINE.authFailed ||

      [401, 403].includes(error.status)

    ) {

      engine.authBlocked = true;

      v17LockCapital('UPSTOX_TOKEN_OR_ACCESS_ERROR');

    } else {

      v17ScheduleReconnect();

    }

    return false;

  } finally {

    if (!engine.socket) {

      engine.connecting = false;

    }

  }

}

// ==========================================
// HEARTBEAT MONITOR
// ==========================================

function v17CheckWebSocketHeartbeat() {

  const engine = V17_LIVE_ENGINE;

  if (!engine.connected || !engine.socket) return;

  const age = Date.now() - engine.lastHeartbeat;

  if (

    age > V17_LIVE_CONFIG.MAX_HEARTBEAT_AGE_MS

  ) {

    console.warn('[V17 WS HEARTBEAT TIMEOUT]');

    engine.socket.terminate();

    return;

  }

  if (

    engine.socket.readyState === V17WebSocket.OPEN

  ) {

    engine.socket.ping();

  }

}

console.log('[V17 WEBSOCKET CONNECTION ENGINE LOADED]');
console.log('[RECONNECT BACKOFF READY]');
console.log('[DUPLICATE CONNECTION PROTECTION READY]');
console.log('[HEARTBEAT PROTECTION READY]');
console.log('[TOKEN ERROR PROTECTION READY]');

// ==========================================
// END OF PART 11A-2
// ==========================================
    
// ==========================================
// PART 11A-3 - LIVE MARKET DATA DECODER
// ==========================================

function v17StoreLiveQuote(key, quote) {

  const engine = V17_LIVE_ENGINE;

  const previous = engine.quotes.get(key);

  if (

    previous &&

    previous.timestamp > quote.timestamp

  ) {

    return false;

  }

  engine.quotes.set(key, quote);

  return true;

}

// ==========================================
// NORMALIZE V3 MARKET FEED
// ==========================================

function v17ProcessMarketFeed(data) {

  const engine = V17_LIVE_ENGINE;

  if (data.marketInfo?.segmentStatus) {

    engine.segmentStatus = {

      ...data.marketInfo.segmentStatus

    };

  }

  const timestamp = v17OptionTimestamp(

    data.currentTs

  );

  if (

    !v17IsFreshOptionTimestamp(timestamp)

  ) {

    engine.stats.staleQuotes++;

    return;

  }

  for (const [key, feed] of

    Object.entries(data.feeds || {})

  ) {

    if (!engine.subscriptions.has(key)) {

      engine.stats.droppedQuotes++;

      continue;

    }

    const market = feed.fullFeed?.marketFF;

    const index = feed.fullFeed?.indexFF;

    const first = feed.firstLevelWithGreeks;

    const ltpc =

      market?.ltpc ||

      index?.ltpc ||

      first?.ltpc ||

      feed.ltpc;

    if (!ltpc) continue;

    const ltp = safeNumber(ltpc.ltp);

    const previousClose = safeNumber(ltpc.cp);

    const lastTradeTime = v17OptionTimestamp(

      ltpc.ltt

    );

    if (ltp === null || ltp <= 0) continue;

    const greeks =

      market?.optionGreeks ||

      first?.optionGreeks;

    const depthRows =

      market?.marketLevel?.bidAskQuote ||

      (first?.firstDepth ? [first.firstDepth] : []);

    const depth = depthRows.slice(0, 5)

      .map(row => ({

        bid: safeNumber(row.bidP),

        ask: safeNumber(row.askP),

        bidQty: safeNumber(row.bidQ),

        askQty: safeNumber(row.askQ)

      }));

    const best = depth[0] || {};

    const oi = safeNumber(

      market?.oi ?? first?.oi

    );

    const volume = safeNumber(

      market?.vtt ?? first?.vtt

    );

    const quote = {

      source: 'UPSTOX',

      transport: 'WEBSOCKET_V3',

      instrumentKey: key,

      timestamp,

      lastTradeTime,

      receivedAt: Date.now(),

      ltp,

      previousClose,

      changePoints:

        previousClose !== null && previousClose > 0

          ? ltp - previousClose

          : null,

      changePercent:

        percentChange(ltp, previousClose),

      oi,

      volume,

      bid: best.bid ?? null,

      ask: best.ask ?? null,

      bidQty: best.bidQty ?? null,

      askQty: best.askQty ?? null,

      spreadPercent: v17OptionSpread(

        best.bid,

        best.ask

      ),

      totalBuyQuantity: safeNumber(market?.tbq),

      totalSellQuantity: safeNumber(market?.tsq),

      depth,

      delta: safeNumber(greeks?.delta),

      gamma: safeNumber(greeks?.gamma),

      theta: safeNumber(greeks?.theta),

      vega: safeNumber(greeks?.vega),

      iv: safeNumber(market?.iv ?? first?.iv ?? greeks?.iv),

      greekFeedTimestamp:

        greeks ? timestamp : null,

      greekTimestampVerified: false

    };

    v17StoreLiveQuote(key, quote);

  }

}

// ==========================================
// FRESH LIVE QUOTE ACCESS
// ==========================================

function v17GetFreshLiveQuote(key) {

  const quote = V17_LIVE_ENGINE.quotes.get(key);

  if (

    !quote ||

    !v17IsFreshOptionTimestamp(quote.timestamp)

  ) {

    return null;

  }

  return quote;

}

// ==========================================
// LIVE INDEX DASHBOARD CARDS
// ==========================================

function getV17LiveIndexPrices() {

  return INDEX_NAMES.map(symbol => {

    const item = state.indexes.find(

      row => row.symbol === symbol

    );

    const spot = v17GetFreshLiveQuote(

      item?.instrument_key

    );

    const future = v17GetFreshLiveQuote(

      item?.futureKey

    );

    return {

      symbol,

      source: 'UPSTOX',

      status: spot ? 'QUOTE_AVAILABLE' : 'WAIT',

      price: spot?.ltp ?? null,

      changePoints: spot?.changePoints ?? null,

      changePercent: spot?.changePercent ?? null,

      futurePrice: future?.ltp ?? null,

      futuresOI: future?.oi ?? null,

      futuresVolume: future?.volume ?? null,

      buyingQuantity:

        future?.totalBuyQuantity ?? null,

      sellingQuantity:

        future?.totalSellQuantity ?? null,

      updatedAt: spot?.timestamp ?? null,

      lastTradeTime: spot?.lastTradeTime ?? null

    };

  });

}

console.log('[NIFTY LIVE TRACKING READY]');
console.log('[BANKNIFTY LIVE TRACKING READY]');
console.log('[SENSEX LIVE TRACKING READY]');
console.log('[FINNIFTY LIVE TRACKING READY]');
console.log('[FUTURES OI VOLUME TRACKING READY]');
console.log('[OPTION GREEKS TRACKING READY]');
console.log('[5 LEVEL MARKET DEPTH READY]');
console.log('[LIVE CHANGE POINTS PERCENTAGE READY]');

// ==========================================
// END OF PART 11A-3
// ==========================================
     
// ==========================================
// PART 11A-4 - REST BACKUP ENGINE
// ==========================================

async function v17RestQuoteBackup() {

  const engine = V17_LIVE_ENGINE;

  if (

    !engine.running ||

    engine.restRunning ||

    state.shuttingDown ||

    API_ENGINE.authFailed ||

    !v17OptionMarketWindow()

  ) {

    return;

  }

  const keys = v17GetLiveSubscriptionKeys()

    .filter(key => !v17GetFreshLiveQuote(key));

  if (!keys.length) return;

  engine.restRunning = true;

  try {

    engine.stats.restRequests++;

    const response = await getBatchMarketQuotes(

      keys,

      'INDEX'

    );

    if (!engine.running || state.shuttingDown) return;

    for (const key of keys) {

      const raw = response.quotes.get(key);

      if (!raw) continue;

      const timestamp = v17OptionTimestamp(

        raw.timestamp

      );

      const ltp = safeNumber(raw.last_price);

      if (

        !v17IsFreshOptionTimestamp(timestamp) ||

        ltp === null ||

        ltp <= 0

      ) {

        continue;

      }

      const previousClose = safeNumber(

        raw.ohlc?.close

      );

      const bid = raw.depth?.buy?.[0];

      const ask = raw.depth?.sell?.[0];

      v17StoreLiveQuote(key, {

        source: 'UPSTOX',

        transport: 'REST_BACKUP',

        instrumentKey: key,

        timestamp,

        lastTradeTime: v17OptionTimestamp(

          raw.last_trade_time

        ),

        receivedAt: Date.now(),

        ltp,

        previousClose,

        changePoints:

          previousClose !== null && previousClose > 0

            ? ltp - previousClose

            : null,

        changePercent:

          percentChange(ltp, previousClose),

        oi: safeNumber(raw.oi),

        volume: safeNumber(raw.volume),

        bid: safeNumber(bid?.price),

        ask: safeNumber(ask?.price),

        bidQty: safeNumber(bid?.quantity),

        askQty: safeNumber(ask?.quantity),

        totalBuyQuantity:

          safeNumber(raw.total_buy_quantity),

        totalSellQuantity:

          safeNumber(raw.total_sell_quantity),

        delta: null,

        gamma: null,

        theta: null,

        vega: null,

        iv: null,

        greekTimestampVerified: false

      });

    }

  } catch (error) {

    logError('V17_REST_BACKUP', error);

  } finally {

    engine.restRunning = false;

  }

}

// ==========================================
// LIVE CACHE MEMORY PROTECTION
// ==========================================

function v17CleanupLiveMemory() {

  const engine = V17_LIVE_ENGINE;

  const desired = new Set(

    v17GetLiveSubscriptionKeys()

  );

  for (const key of engine.quotes.keys()) {

    if (!desired.has(key)) {

      engine.quotes.delete(key);

    }

  }

  for (const id of engine.tradeMarks.keys()) {

    if (!V17_RISK_ENGINE.manualTrades.has(id)) {

      engine.tradeMarks.delete(id);

      engine.tradePlans.delete(id);

      engine.reversalChecks.delete(id);

    }

  }

  trimArray(

    engine.exitAlerts,

    V17_LIVE_CONFIG.MAX_ALERTS

  );

  if (

    state.ramMB >=

      V17_LIVE_CONFIG.RAM_CRITICAL_MB

  ) {

    v17LockCapital('CRITICAL_RAM_PRESSURE');

  }

  // Active trade quotes must not be deleted

  // solely to reduce RAM usage.

}

console.log('[REST LIVE QUOTE BACKUP READY]');
console.log('[STALE DATA PROTECTION READY]');
console.log('[LOW RAM CACHE CLEANUP READY]');

// ==========================================
// END OF PART 11A-4
// ==========================================

// ==========================================
// PART 11B-1 - ACTUAL MANUAL TRADE PNL
// ==========================================

function v17CalculateActualTradePnL(trade) {

  if (

    !trade ||

    !Number.isFinite(trade.actualEntryPrice) ||

    !Number.isInteger(trade.actualQuantity) ||

    trade.actualQuantity <= 0

  ) {

    return {

      valid: false,

      reason: 'ACTUAL_FILL_DATA_MISSING'

    };

  }

  const quantity = trade.actualQuantity;

  const primaryClosed = trade.shortClosedQuantity;

  const hedgeClosed = trade.hedgeClosedQuantity;

  const primaryRemaining = quantity - primaryClosed;

  const hedgeRemaining = trade.hedgeKey

    ? quantity - hedgeClosed

    : 0;

  if (

    primaryRemaining < 0 ||

    hedgeRemaining < 0

  ) {

    return {

      valid: false,

      reason: 'TRADE_QUANTITY_INVALID'

    };

  }

  const primaryQuote = v17GetFreshLiveQuote(

    trade.optionKey

  );

  const hedgeQuote = trade.hedgeKey

    ? v17GetFreshLiveQuote(trade.hedgeKey)

    : null;

  const isShort = trade.side === 'SELL';

  // Mark to executable exit side,

  // rather than optimistic last trade price.

  const primaryMark = isShort

    ? primaryQuote?.ask

    : primaryQuote?.bid;

  const hedgeMark = hedgeQuote?.bid;

  if (

    primaryRemaining > 0 &&

    (

      !Number.isFinite(primaryMark) ||

      primaryMark <= 0 ||

      (isShort

        ? primaryQuote?.askQty

        : primaryQuote?.bidQty) < primaryRemaining ||

      !Number.isFinite(isShort

        ? primaryQuote?.askQty

        : primaryQuote?.bidQty)

    )

  ) {

    return {

      valid: false,

      reason: 'FRESH_PRIMARY_EXIT_QUOTE_REQUIRED'

    };

  }

  if (

    hedgeRemaining > 0 &&

    (

      !Number.isFinite(hedgeMark) ||

      hedgeMark <= 0 ||

      !Number.isFinite(hedgeQuote?.bidQty) ||

      hedgeQuote.bidQty < hedgeRemaining

    )

  ) {

    return {

      valid: false,

      reason: 'FRESH_HEDGE_EXIT_QUOTE_REQUIRED'

    };

  }

  const primaryEntryValue =

    trade.actualEntryPrice * quantity;

  const primaryExitValue =

    trade.shortExitValue +

    (primaryRemaining > 0

      ? primaryMark * primaryRemaining

      : 0);

  const primaryPnL = isShort

    ? primaryEntryValue - primaryExitValue

    : primaryExitValue - primaryEntryValue;

  let hedgePnL = 0;

  if (trade.hedgeKey) {

    const hedgeEntry = trade.hedge?.hedgeFillPremium;

    if (!Number.isFinite(hedgeEntry)) {

      return {

        valid: false,

        reason: 'ACTUAL_HEDGE_FILL_MISSING'

      };

    }

    hedgePnL =

      trade.hedgeExitValue +

      (hedgeRemaining > 0

        ? hedgeMark * hedgeRemaining

        : 0) -

      hedgeEntry * quantity;

  }

  const grossPnL = primaryPnL + hedgePnL;

  const estimatedCharges = safeNumber(

    trade.risk?.charges

  );

  const estimatedSlippage = safeNumber(

    trade.risk?.slippage

  );

  const actualCharges = safeNumber(

    trade.actualCharges

  );

  const netPnL = actualCharges !== null

    ? grossPnL - actualCharges

    : null;

  const estimatedNetPnL =

    estimatedCharges !== null

      ? grossPnL - estimatedCharges

      : null;

  return {

    valid: true,

    tradeId: trade.tradeId,

    symbol: trade.symbol,

    source: 'UPSTOX',

    executionSource: 'USER_ATTESTED_ACTUAL_FILL',

    actualEntryPrice: trade.actualEntryPrice,

    actualQuantity: quantity,

    primaryRemaining,

    hedgeRemaining,

    liveLTP: primaryQuote?.ltp ?? null,

    hedgeLTP: hedgeQuote?.ltp ?? null,

    primaryExitMark: primaryMark ?? null,

    hedgeExitMark: hedgeMark ?? null,

    primaryPnL: v17RiskMoney(primaryPnL),

    hedgePnL: v17RiskMoney(hedgePnL),

    grossPnL: v17RiskMoney(grossPnL),

    actualCharges,

    estimatedCharges,

    estimatedSlippage,

    netPnL: v17RiskMoney(netPnL),

    estimatedNetPnL:

      v17RiskMoney(estimatedNetPnL),

    conservativePnL:

      estimatedNetPnL !== null &&

      estimatedSlippage !== null

        ? v17RiskMoney(

            estimatedNetPnL - estimatedSlippage

          )

        : null,

    markType: 'BID_ASK_EXIT_ESTIMATE',

    fullyClosed:

      primaryRemaining === 0 && hedgeRemaining === 0,

    updatedAt: Date.now()

  };

}

console.log('[ACTUAL MANUAL TRADE PNL ENGINE LOADED]');
console.log('[LIVE HEDGE PNL READY]');
console.log('[GROSS PNL READY]');
console.log('[ESTIMATED NET PNL READY]');
console.log('[NO SYNTHETIC PNL]');

// ==========================================
// END OF PART 11B-1
// ==========================================

// ==========================================
// PART 11B-2 - SL TARGET MONITOR
// ==========================================

function v17GetActualTradePlan(trade) {

  const engine = V17_LIVE_ENGINE;

  const existing = engine.tradePlans.get(

    trade.tradeId

  );

  if (existing) return existing;

  const contract = getInstrumentByKey(

    trade.optionKey

  );

  if (!contract) return null;

  const levels = v17CalculateOptionLevels({

    entryReference: trade.actualEntryPrice,

    rawTickSize: contract.tick_size,

    lotSize: contract.lot_size,

    side: trade.side

  });

  if (!levels.valid) return null;

  const plan = {

    ...levels,

    tradeId: trade.tradeId,

    actualEntryPrice: trade.actualEntryPrice,

    stopLossHit: false,

    target1Hit: false,

    target2Hit: false,

    exitWarningLocked: false

  };

  engine.tradePlans.set(trade.tradeId, plan);

  return plan;

}

// ==========================================
// DUPLICATE EXIT ALERT PROTECTION
// ==========================================

function v17EmitExitAlert(trade, type, details = {}) {

  const engine = V17_LIVE_ENGINE;

  const key = `${trade.tradeId}:${type}`;

  if (engine.alertKeys.has(key)) {

    return false;

  }

  engine.alertKeys.add(key);

  const alert = {

    id: crypto.randomUUID(),

    tradeId: trade.tradeId,

    symbol: trade.symbol,

    type,

    details,

    timestamp: Date.now(),

    action: 'MANUAL_REVIEW_REQUIRED',

    autoOrder: false,

    manualTradeOnly: true

  };

  engine.exitAlerts.unshift(alert);

  trimArray(

    engine.exitAlerts,

    V17_LIVE_CONFIG.MAX_ALERTS

  );

  console.warn(

    '[V17 MANUAL EXIT ALERT]',

    trade.symbol,

    type

  );

  return true;

}

// ==========================================
// LIVE SL TARGET EVALUATION
// ==========================================

function v17MonitorTradeLevels(trade, pnl) {

  if (

    !pnl?.valid ||

    pnl.primaryRemaining <= 0

  ) {

    return;

  }

  const plan = v17GetActualTradePlan(trade);

  if (!plan) return;

  const price = pnl.primaryExitMark;

  const buy = trade.side === 'BUY';

  const slHit = buy

    ? price <= plan.stopLoss

    : price >= plan.stopLoss;

  const target1Hit = buy

    ? price >= plan.target1

    : price <= plan.target1;

  const target2Hit = buy

    ? price >= plan.target2

    : price <= plan.target2;

  const riskPoints = Math.abs(

    trade.actualEntryPrice - plan.stopLoss

  );

  const adverseMove = buy

    ? trade.actualEntryPrice - price

    : price - trade.actualEntryPrice;

  // Early warning at 75% of planned SL distance.

  if (

    adverseMove >= riskPoints * 0.75 &&

    !slHit

  ) {

    v17EmitExitAlert(trade, 'SL_APPROACHING', {

      price,

      stopLoss: plan.stopLoss,

      grossPnL: pnl.grossPnL

    });

  }

  if (slHit) {

    plan.stopLossHit = true;

    plan.exitWarningLocked = true;

    v17EmitExitAlert(trade, 'STOP_LOSS_HIT', {

      price,

      stopLoss: plan.stopLoss,

      grossPnL: pnl.grossPnL,

      closeShortFirst: trade.side === 'SELL'

    });

    return;

  }

  if (target1Hit && !plan.target1Hit) {

    plan.target1Hit = true;

    v17EmitExitAlert(trade, 'TARGET_1_HIT', {

      price,

      target: plan.target1,

      grossPnL: pnl.grossPnL

    });

  }

  if (target2Hit && !plan.target2Hit) {

    plan.target2Hit = true;

    v17EmitExitAlert(trade, 'TARGET_2_HIT', {

      price,

      target: plan.target2,

      grossPnL: pnl.grossPnL

    });

  }

}

console.log('[ACTUAL FILL SL TARGET READY]');
console.log('[SL APPROACH WARNING READY]');
console.log('[TARGET1 MONITOR READY]');
console.log('[TARGET2 MONITOR READY]');
console.log('[DUPLICATE EXIT ALERT BLOCK READY]');

// ==========================================
// END OF PART 11B-2
// ==========================================

// ==========================================
// PART 11B-3 - EARLY EXIT INTELLIGENCE
// ==========================================

function v17MonitorEMA(values, period) {

  if (

    values.length < period ||

    values.some(value => !Number.isFinite(value))

  ) {

    return null;

  }

  let ema = values.slice(0, period)

    .reduce((sum, value) => sum + value, 0) / period;

  const multiplier = 2 / (period + 1);

  for (let i = period; i < values.length; i++) {

    ema = values[i] * multiplier +

      ema * (1 - multiplier);

  }

  return ema;

}

// ==========================================
// COMPLETED CANDLE FUTURES VWAP
// ==========================================

function v17MonitorSessionVWAP(candles) {

  let totalPV = 0;

  let totalVolume = 0;

  const today = istDate();

  const session = candles.filter(candle =>

    candle.completed &&

    istDate(new Date(candle.timestamp)) === today

  );

  if (!session.length) return null;

  for (const candle of session) {

    const values = [

      candle.futureHigh,

      candle.futureLow,

      candle.futureClose,

      candle.futureVolume

    ];

    if (

      values.some(value => !Number.isFinite(value)) ||

      candle.futureVolume < 0

    ) {

      return null;

    }

    const typicalPrice = (

      candle.futureHigh +

      candle.futureLow +

      candle.futureClose

    ) / 3;

    totalPV += typicalPrice * candle.futureVolume;

    totalVolume += candle.futureVolume;

  }

  return totalVolume > 0

    ? totalPV / totalVolume

    : null;

}

// ==========================================
// REVERSAL CHECK FROM SCANNER MARKET DATA
// ==========================================

function v17UpdateTradeReversal(trade, marketData) {

  if (

    !marketData?.valid ||

    marketData.source !== 'UPSTOX' ||

    marketData.symbol !== trade.symbol ||

    !validateMasterGeneration(marketData.generation)

  ) {

    return { valid: false, reason: 'MARKET_DATA_WAIT' };

  }

  const candles = marketData.candles;

  if (!Array.isArray(candles) || candles.length < 30) {

    return { valid: false, reason: 'CANDLES_MISSING' };

  }

  const latest = candles.at(-1);

  const previous = candles.at(-2);

  if (!isFreshCandle(latest)) {

    return { valid: false, reason: 'STALE_CANDLE' };

  }

  const engine = V17_LIVE_ENGINE;

  const existing = engine.reversalChecks.get(

    trade.tradeId

  );

  if (existing?.candleTime === latest.timestamp) {

    return existing;

  }

  const contract = getInstrumentByKey(

    trade.optionKey

  );

  if (!contract) {

    return { valid: false, reason: 'CONTRACT_MISSING' };

  }

  if (

    !['CE', 'PE'].includes(contract.instrument_type) ||

    !['BUY', 'SELL'].includes(trade.side)

  ) {

    return { valid: false, reason: 'DIRECTION_INVALID' };

  }

  const bullish =

    (trade.side === 'BUY' &&

      contract.instrument_type === 'CE') ||

    (trade.side === 'SELL' &&

      contract.instrument_type === 'PE');

  const closes = candles.map(candle => candle.close);

  const ema9 = v17MonitorEMA(closes, 9);

  const ema15 = v17MonitorEMA(closes, 15);

  const vwap = v17MonitorSessionVWAP(candles);

  const oi = calculateFuturesOIPattern(candles);

  const emaReversal =

    ema9 !== null && ema15 !== null

      ? bullish ? ema9 < ema15 : ema9 > ema15

      : null;

  const vwapReversal =

    vwap !== null &&

    Number.isFinite(latest.futureClose)

      ? bullish

        ? latest.futureClose < vwap

        : latest.futureClose > vwap

      : null;

  const oiReversal = oi.valid

    ? bullish

      ? oi.direction === 'BEARISH'

      : oi.direction === 'BULLISH'

    : null;

  const momentumWeakness = bullish

    ? latest.close < previous.close &&

      latest.close < latest.open

    : latest.close > previous.close &&

      latest.close > latest.open;

  const conditions = {

    emaReversal,

    vwapReversal,

    oiReversal,

    momentumWeakness

  };

  const values = Object.values(conditions);

  const complete = values.every(

    value => typeof value === 'boolean'

  );

  const adverseCount = values.filter(

    value => value === true

  ).length;

  const result = {

    valid: complete,

    source: 'UPSTOX',

    candleTime: latest.timestamp,

    direction: bullish ? 'BULLISH' : 'BEARISH',

    ema9,

    ema15,

    vwap,

    oiPattern: oi.pattern ?? null,

    conditions,

    adverseCount,

    totalConditions: 4,

    earlyExitWarning:

      complete && adverseCount >= 2,

    updatedAt: Date.now()

  };

  engine.reversalChecks.set(

    trade.tradeId,

    result

  );

  if (result.earlyExitWarning) {

    const plan = v17GetActualTradePlan(trade);

    if (plan) {

      plan.exitWarningLocked = true;

    }

    v17EmitExitAlert(trade, 'EARLY_REVERSAL_WARNING', {

      adverseCount,

      conditions,

      candleTime: latest.timestamp

    });

  }

  return result;

}

// ==========================================
// SCANNER INTEGRATION HOOK
// ==========================================

function v17ProcessActiveTradeReversals(marketData) {

  for (const trade of

    V17_RISK_ENGINE.manualTrades.values()

  ) {

    if (

      trade.symbol === marketData?.symbol &&

      trade.shortClosedQuantity < trade.actualQuantity

    ) {

      v17UpdateTradeReversal(trade, marketData);

    }

  }

}

console.log('[EMA REVERSAL WARNING READY]');
console.log('[VWAP REVERSAL WARNING READY]');
console.log('[OI REVERSAL WARNING READY]');
console.log('[MOMENTUM WEAKNESS WARNING READY]');
console.log('[EARLY EXIT WARNING LOCK READY]');

// ==========================================
// END OF PART 11B-3
// ==========================================

// ==========================================
// PART 11B-4 - ONE SECOND TRADE MONITOR
// ==========================================

function v17MonitorActualTrades() {

  const engine = V17_LIVE_ENGINE;

  if (!engine.running || state.shuttingDown) return;

  v17CheckExpiredReservations();

  let totalGrossPnL = 0;

  let totalEstimatedNetPnL = 0;

  let complete = true;

  let netComplete = true;

  for (const trade of

    V17_RISK_ENGINE.manualTrades.values()

  ) {

    const pnl = v17CalculateActualTradePnL(trade);

    engine.tradeMarks.set(trade.tradeId, pnl);

    if (!pnl.valid) {

      complete = false;

      v17EmitExitAlert(trade, 'TRADE_DATA_UNAVAILABLE', {

        reason: pnl.reason

      });

      continue;

    }

    totalGrossPnL += pnl.grossPnL;

    if (Number.isFinite(pnl.estimatedNetPnL)) {

      totalEstimatedNetPnL += pnl.estimatedNetPnL;

    } else {

      netComplete = false;

    }

    v17MonitorTradeLevels(trade, pnl);

    if (

      Number.isFinite(pnl.conservativePnL) &&

      pnl.conservativePnL <=

        -V17_RISK_CONFIG.MAX_TRADE_RISK

    ) {

      v17LockCapital('ACTIVE_TRADE_RISK_LIMIT_REACHED');

      v17EmitExitAlert(trade, 'TRADE_RISK_LIMIT_REACHED', {

        estimatedPnL: pnl.conservativePnL

      });

    }

    if (trade.expiry === istDate()) {

      v17EmitExitAlert(trade, 'EXPIRY_RISK_WARNING', {

        expiry: trade.expiry

      });

    }

  }

  engine.pnlSummary = {

    valid: complete,

    activeTrades: V17_RISK_ENGINE.manualTrades.size,

    grossPnL: complete

      ? v17RiskMoney(totalGrossPnL)

      : null,

    estimatedNetPnL: complete && netComplete

      ? v17RiskMoney(totalEstimatedNetPnL)

      : null,

    actualAccountPnLVerified: false,

    updatedAt: Date.now()

  };

  if (!complete || !netComplete) {

    v17LockCapital('LIVE_TRADE_PNL_UNAVAILABLE');

    return;

  }

  // Keep broker/account reconciled P&L separate.

  // Never overwrite actual daily realized P&L

  // with an estimated market mark.

  const realized = V17_RISK_ENGINE.realizedPnL;

  if (Number.isFinite(realized)) {

    const estimatedDailyLoss =

      Math.max(0, -realized) +

      Math.max(0, -totalEstimatedNetPnL);

    if (

      estimatedDailyLoss >=

        V17_RISK_CONFIG.MAX_DAILY_LOSS

    ) {

      v17LockCapital('ESTIMATED_DAILY_LOSS_LIMIT');

    }

  }

}

// ==========================================
// LIVE ENGINE STATUS
// ==========================================

function getV17LiveStatus() {

  const engine = V17_LIVE_ENGINE;

  return {

    version: CONFIG.VERSION,

    source: 'UPSTOX',

    running: engine.running,

    connected: engine.connected,

    connecting: engine.connecting,

    authBlocked: engine.authBlocked,

    lastMessage: engine.lastMessage,

    lastHeartbeat: engine.lastHeartbeat,

    lastError: engine.lastError,

    reconnectAttempts: engine.reconnectAttempts,

    subscriptionCount: engine.subscriptions.size,

    quoteCount: engine.quotes.size,

    segmentStatus: engine.segmentStatus,

    ramMB: state.ramMB,

    ramTargetMB: V17_LIVE_CONFIG.RAM_TARGET_MB,

    refreshMs: V17_LIVE_CONFIG.REFRESH_MS,

    indexes: getV17LiveIndexPrices(),

    quotes: [...engine.quotes.values()].map(quote => ({

      ...quote,

      stale: !v17IsFreshOptionTimestamp(

        quote.timestamp

      )

    })),

    pnl: engine.pnlSummary ?? null,

    tradeMarks: [...engine.tradeMarks.entries()],

    tradePlans: [...engine.tradePlans.values()],

    reversalChecks:

      [...engine.reversalChecks.entries()],

    exitAlerts: engine.exitAlerts,

    capitalLocked: V17_RISK_ENGINE.capitalLocked,

    stats: { ...engine.stats },

    autoOrder: false,

    manualTradeOnly: true,

    updatedAt: Date.now()

  };

}

console.log('[ONE SECOND PNL MONITOR READY]');
console.log('[DAILY LOSS MONITOR READY]');
console.log('[LIVE CAPITAL PROTECTION READY]');
console.log('[LIVE DASHBOARD DATA READY]');

// ==========================================
// END OF PART 11B-4
// ==========================================
          
// ==========================================
// PART 11B-5 - LIVE ENGINE LIFECYCLE
// ==========================================

async function startV17LiveEngine() {

  const engine = V17_LIVE_ENGINE;

  if (

    engine.running ||

    state.shuttingDown

  ) {

    return false;

  }

  engine.running = true;

  try {

    await v17LoadMarketProto();

    if (!engine.running || state.shuttingDown) {

      return false;

    }

    engine.heartbeatTimer = setInterval(

      v17CheckWebSocketHeartbeat,

      V17_LIVE_CONFIG.HEARTBEAT_MS

    );

    engine.subscriptionTimer = setInterval(() => {

      v17CleanupLiveMemory();

      v17SyncSubscriptions();

    }, V17_LIVE_CONFIG.SUBSCRIPTION_INTERVAL_MS);

    engine.monitorTimer = setInterval(() => {

      try {

        v17MonitorActualTrades();

      } catch (error) {

        logError('V17_TRADE_MONITOR', error);

        v17LockCapital('TRADE_MONITOR_FAILURE');

      }

    }, V17_LIVE_CONFIG.REFRESH_MS);

    engine.restTimer = setInterval(() => {

      void v17RestQuoteBackup();

    }, V17_LIVE_CONFIG.REST_BACKUP_INTERVAL_MS);

    for (const timer of [

      engine.heartbeatTimer,

      engine.subscriptionTimer,

      engine.monitorTimer,

      engine.restTimer

    ]) {

      timer.unref?.();

    }

    await v17ConnectMarketWebSocket();

    console.log('[V17 LIVE ENGINE STARTED]');

    return true;

  } catch (error) {

    stopV17LiveEngine();

    logError('V17_LIVE_STARTUP', error);

    v17LockCapital('LIVE_ENGINE_STARTUP_FAILED');

    return false;

  }

}

// ==========================================
// SAFE SHUTDOWN
// ==========================================

function stopV17LiveEngine() {

  const engine = V17_LIVE_ENGINE;

  engine.running = false;

  engine.connectionGeneration++;

  for (const name of [

    'heartbeatTimer',

    'subscriptionTimer',

    'monitorTimer',

    'restTimer',

    'reconnectTimer'

  ]) {

    clearTimeout(engine[name]);

    clearInterval(engine[name]);

    engine[name] = null;

  }

  const socket = engine.socket;

  engine.socket = null;

  engine.connected = false;

  engine.connecting = false;

  engine.subscriptions.clear();

  engine.segmentStatus = {};

  state.websocket.connected = false;

  state.websocket.connecting = false;

  if (socket) {

    socket.terminate();

  }

  console.log('[V17 LIVE ENGINE STOPPED]');

}

// ==========================================
// PART 11 FINAL CONFIGURATION LOGS
// ==========================================

console.log('================================');

console.log('[V17 LIVE MARKET ENGINE LOADED]');

console.log('[UPSTOX V3 WEBSOCKET READY]');

console.log('[NIFTY LIVE PRICE READY]');
console.log('[BANKNIFTY LIVE PRICE READY]');
console.log('[SENSEX LIVE PRICE READY]');
console.log('[FINNIFTY LIVE PRICE READY]');

console.log('[LIVE CHANGE POINTS READY]');
console.log('[LIVE CHANGE PERCENTAGE READY]');

console.log('[LIVE FUTURES OI READY]');
console.log('[LIVE FUTURES VOLUME READY]');

console.log('[LIVE OPTION LTP READY]');
console.log('[LIVE HEDGE LTP READY]');

console.log('[LIVE DELTA GAMMA THETA VEGA IV READY]');
console.log('[MARKET DEPTH READY]');

console.log('[ACTUAL MANUAL TRADE TRACKING READY]');
console.log('[GROSS NET PNL ENGINE READY]');

console.log('[STOP LOSS MONITOR READY]');
console.log('[TARGET1 TARGET2 MONITOR READY]');

console.log('[EMA REVERSAL WARNING READY]');
console.log('[VWAP REVERSAL WARNING READY]');
console.log('[OI REVERSAL WARNING READY]');
console.log('[MOMENTUM WEAKNESS WARNING READY]');

console.log('[EARLY EXIT WARNING READY]');
console.log('[DUPLICATE EXIT PROTECTION READY]');

console.log('[WEBSOCKET RECONNECT READY]');
console.log('[HEARTBEAT PROTECTION READY]');
console.log('[TOKEN ERROR PROTECTION READY]');
console.log('[REST QUOTE BACKUP READY]');

console.log('[ONE SECOND MONITOR READY]');
console.log('[RAM TARGET 250 MB]');

console.log('[LIVE UPSTOX DATA ONLY]');
console.log('[NO FAKE MARKET DATA]');
console.log('[AUTO ORDER DISABLED]');
console.log('[MANUAL TRADE ONLY]');

console.log('[SERVER STARTUP INTEGRATION PENDING]');

console.log('================================');

// ==========================================
// END OF PART 11B-5
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 12A-1 - MASTER SCANNER CONFIG
// ==========================================

const V17_SCAN_CONFIG = Object.freeze({

  INSTRUMENT_REFRESH_TIME: '06:30',

  GLOBAL_SCAN_TIME: '08:30',

  NEWS_SCAN_TIME: '08:45',

  PREMARKET_SCAN_TIME: '09:00',

  WATCH_ALERT_TIME: '09:10',

  FIRST_CONFIRMATION_TIME: '09:20',

  CONTINUATION_TIME: '09:25',

  MARKET_OPEN: '09:15',

  MARKET_CLOSE: '15:30',

  SCAN_INTERVAL_MS: 300000,

  SCHEDULER_TICK_MS: 1000,

  CANDLE_SETTLEMENT_DELAY_MS: 3000,

  INDEX_CONCURRENCY: 2,

  STOCK_CONCURRENCY: 2,

  MIN_STRENGTH_SCORE: 95,

  MAX_STRENGTH_SCORE: 100,

  MAX_RANKING_RECORDS: 250,

  MAX_OPTION_CANDIDATES: 10,

  SIGNAL_EXPIRY_MS: 300000,

  MAX_CALENDAR_DAYS: 400,

  RAM_TARGET_MB: 250,

  RAM_WARNING_MB: 300,

  RAM_CRITICAL_MB: 420,

  INDEX_PRIORITY: true,

  HOLIDAY_PROTECTION: true,

  DUPLICATE_SCAN_PROTECTION: true,

  COMPLETED_CANDLE_ONLY: true,

  AUTO_OPTION_SELECTION: true,

  MANUAL_SCAN_ENABLED: true,

  AUTO_ORDER: false,

  MANUAL_TRADE_ONLY: true

});

const V17_SCAN_ENGINE = {

  running: false,

  schedulerTimer: null,

  schedulerBusy: false,

  indexRunning: false,

  stockRunning: false,

  currentDate: null,

  lastIndexCandle: null,

  lastStockCandle: null,

  lastIndexAttempt: null,

  lastStockAttempt: null,

  lastManualScan: null,

  lastCompletedScan: null,

  calendar: new Map(),

  dailyJobs: new Map(),

  processedCandles: new Map(),

  indexResults: new Map(),

  stockResults: new Map(),

  candidates: new Map(),

  activeScanTasks: new Set(),

  adapters: {

    momentum: null,

    scoring: null,

    optionSelection: null

  },

  progress: {

    indexTotal: 0,

    indexCompleted: 0,

    stockTotal: 0,

    stockCompleted: 0

  },

  stats: {

    indexScans: 0,

    stockScans: 0,

    manualScans: 0,

    duplicateBlocked: 0,

    staleBlocked: 0,

    missingData: 0,

    candidates: 0,

    errors: 0

  }

};

// ==========================================
// STANDARD SCANNER WAIT RESPONSE
// ==========================================

function v17ScannerWait(reason, extra = {}) {

  return {

    valid: false,

    signal: 'WAIT',

    direction: 'WAIT',

    tradeEntryAllowed: false,

    source: 'UPSTOX',

    autoOrder: false,

    manualTradeOnly: true,

    reason,

    ...extra

  };

}

console.log('[V17 MASTER SCANNER CONFIG LOADED]');

console.log('[INDEX PRIORITY ENABLED]');

console.log('[EVERY 5 MINUTE SCANNER READY]');

console.log('[COMPLETED CANDLE ONLY]');

// ==========================================
// END OF PART 12A-1
// ==========================================

// ==========================================
// PART 12A-2 - EXCHANGE CALENDAR ENGINE
// ==========================================

function v17RegisterExchangeCalendar(input) {

  if (

    !input ||

    !['NSE', 'BSE'].includes(input.exchange) ||

    !Array.isArray(input.sessions) ||

    input.sessions.length === 0 ||

    input.sessions.length >

      V17_SCAN_CONFIG.MAX_CALENDAR_DAYS ||

    input.officialSourceConfirmed !== true

  ) {

    return v17ScannerWait(

      'OFFICIAL_CALENDAR_REQUIRED'

    );

  }

  let source;

  try {

    source = new URL(input.sourceURL);

  } catch {

    return v17ScannerWait(

      'INVALID_CALENDAR_SOURCE'

    );

  }

  const domains = input.exchange === 'NSE'

    ? ['nseindia.com']

    : ['bseindia.com'];

  const allowed = domains.some(domain =>

    source.hostname === domain ||

    source.hostname.endsWith('.' + domain)

  );

  if (

    source.protocol !== 'https:' ||

    !allowed

  ) {

    return v17ScannerWait(

      'UNVERIFIED_CALENDAR_DOMAIN'

    );

  }

  const nextCalendar = new Map();

  for (const row of input.sessions) {

    if (

      !/^\d{4}-\d{2}-\d{2}$/.test(row.date) ||

      !['OPEN', 'CLOSED', 'SPECIAL']

        .includes(row.status)

    ) {

      return v17ScannerWait(

        'INVALID_CALENDAR_SESSION'

      );

    }

    if (nextCalendar.has(row.date)) {

      return v17ScannerWait(

        'DUPLICATE_CALENDAR_DATE'

      );

    }

    const parsed = new Date(

      row.date + 'T00:00:00+05:30'

    );

    if (

      !Number.isFinite(parsed.getTime()) ||

      istDate(parsed) !== row.date

    ) {

      return v17ScannerWait(

        'INVALID_CALENDAR_DATE'

      );

    }

    nextCalendar.set(row.date, {

      date: row.date,

      status: row.status,

      sourceURL: source.href,

      exchange: input.exchange,

      verification:

        'USER_CONFIRMED_OFFICIAL_CALENDAR'

    });

  }

  V17_SCAN_ENGINE.calendar.set(

    input.exchange,

    nextCalendar

  );

  return {

    valid: true,

    exchange: input.exchange,

    registeredDays: nextCalendar.size

  };

}

// ==========================================
// GET VERIFIED TRADING SESSION
// ==========================================

function v17GetExchangeSession(

  exchange,

  date = istDate()

) {

  const calendar =

    V17_SCAN_ENGINE.calendar.get(exchange);

  const session = calendar?.get(date);

  if (!session) {

    return {

      valid: false,

      status: 'WAIT',

      reason: 'CALENDAR_DATA_MISSING',

      exchange,

      date

    };

  }

  if (session.status === 'SPECIAL') {

    return {

      valid: false,

      status: 'WAIT',

      reason: 'SPECIAL_SESSION_NOT_CONFIGURED',

      exchange,

      date

    };

  }

  return {

    valid: true,

    ...session

  };

}

// ==========================================
// MARKET SESSION PROTECTION
// ==========================================

function v17GetScannerSession(

  exchange,

  now = new Date()

) {

  const clock = getISTClock(now);

  const session = v17GetExchangeSession(

    exchange,

    clock.date

  );

  if (!session.valid) return session;

  if (session.status !== 'OPEN') {

    return {

      valid: false,

      status: 'CLOSED',

      reason: 'EXCHANGE_HOLIDAY'

    };

  }

  if (

    clock.time < V17_SCAN_CONFIG.MARKET_OPEN ||

    clock.time >= V17_SCAN_CONFIG.MARKET_CLOSE

  ) {

    return {

      valid: false,

      status: 'CLOSED',

      reason: 'OUTSIDE_MARKET_HOURS'

    };

  }

  return {

    valid: true,

    status: 'OPEN',

    exchange,

    date: clock.date

  };

}

function v17ScannerExchange(item) {

  if (

    item.symbol === 'SENSEX' ||

    String(item.instrument_key || '')

      .startsWith('BSE_')

  ) {

    return 'BSE';

  }

  return 'NSE';

}

console.log('[NSE CALENDAR VALIDATOR READY]');

console.log('[BSE CALENDAR VALIDATOR READY]');

console.log('[HOLIDAY PROTECTION READY]');

console.log('[SPECIAL SESSION PROTECTION READY]');

console.log('[MISSING CALENDAR = WAIT]');

// ==========================================
// END OF PART 12A-2
// ==========================================
      
// ==========================================
// PART 12A-3 - SCANNER SAFETY ENGINE
// ==========================================

function v17ScannerSafetyCheck(

  item,

  expected

) {

  if (state.shuttingDown) {

    return v17ScannerWait('SERVER_SHUTTING_DOWN');

  }

  if (!state.ready) {

    return v17ScannerWait('SERVER_NOT_READY');

  }

  if (API_ENGINE.authFailed) {

    return v17ScannerWait('UPSTOX_AUTH_FAILED');

  }

  if (

    Number.isFinite(API_ENGINE.blockedUntil) &&

    Date.now() < API_ENGINE.blockedUntil

  ) {

    return v17ScannerWait('API_RATE_LIMIT_BACKOFF');

  }

  const ram =

    process.memoryUsage().rss / 1024 / 1024;

  if (ram >= V17_SCAN_CONFIG.RAM_CRITICAL_MB) {

    return v17ScannerWait('CRITICAL_RAM_PRESSURE');

  }

  const memory = canStartNewScan();

  if (!memory.allowed) {

    return v17ScannerWait(

      memory.reason || 'MEMORY_SCAN_BLOCKED'

    );

  }

  const master = validateMasterForScan();

  if (!master.allowed) {

    return v17ScannerWait(

      master.reason || 'MASTER_NOT_READY'

    );

  }

  const session = v17GetScannerSession(

    v17ScannerExchange(item)

  );

  if (!session.valid) {

    return v17ScannerWait(session.reason);

  }

  if (

    !Number.isFinite(expected) ||

    expected !== expectedCompletedCandle()

  ) {

    return v17ScannerWait(

      'COMPLETED_CANDLE_EXPIRED'

    );

  }

  return {

    valid: true,

    generation: master.generation,

    ramMB: ram

  };

}

// ==========================================
// UNIQUE CANDLE SCAN KEY
// ==========================================

function v17ScannerKey(item, marketType) {

  return [

    marketType,

    item.instrument_key,

    item.futureKey || ''

  ].join(':');

}

// ==========================================
// SCAN RESULT STORAGE
// ==========================================

function v17StoreScannerResult(

  item,

  marketType,

  result

) {

  const engine = V17_SCAN_ENGINE;

  const cache = marketType === 'INDEX'

    ? engine.indexResults

    : engine.stockResults;

  const key = v17ScannerKey(

    item,

    marketType

  );

  setLimitedCache(

    cache,

    key,

    result,

    V17_SCAN_CONFIG.MAX_RANKING_RECORDS

  );

  return result;

}

// ==========================================
// SCAN ADAPTER REGISTRATION
// ==========================================

function v17RegisterScannerAdapters(input) {

  for (const name of [

    'momentum',

    'scoring',

    'optionSelection'

  ]) {

    if (typeof input?.[name] !== 'function') {

      return v17ScannerWait(

        'MISSING_SCANNER_ADAPTER',

        { adapter: name }

      );

    }

  }

  V17_SCAN_ENGINE.adapters = {

    momentum: input.momentum,

    scoring: input.scoring,

    optionSelection: input.optionSelection

  };

  return {

    valid: true,

    adaptersRegistered: true

  };

}

// ==========================================
// SCANNER INTEGRATION STATUS
// ==========================================

function v17ScannerAdaptersReady() {

  return Object.values(

    V17_SCAN_ENGINE.adapters

  ).every(handler =>

    typeof handler === 'function'

  );

}

console.log('[API RATE LIMIT PROTECTION READY]');

console.log('[LOW RAM SCANNER CONTROL READY]');

console.log('[DUPLICATE CANDLE PROTECTION READY]');

console.log('[SCANNER ADAPTER VALIDATION READY]');

// ==========================================
// END OF PART 12A-3
// ==========================================

// ==========================================
// PART 12B-1 - INDIVIDUAL SYMBOL SCANNER
// ==========================================

async function v17ScanSingleSymbol(

  item,

  marketType,

  expected

) {

  const engine = V17_SCAN_ENGINE;

  const key = v17ScannerKey(item, marketType);

  const save = result =>

    v17StoreScannerResult(

      item,

      marketType,

      {

        ...result,

        symbol: item.symbol,

        marketType,

        candleTime: expected,

        updatedAt: Date.now()

      }

    );

  const safety = v17ScannerSafetyCheck(

    item,

    expected

  );

  if (!safety.valid) return save(safety);

  if (

    engine.activeScanTasks.has(key) ||

    engine.processedCandles.get(key) === expected

  ) {

    engine.stats.duplicateBlocked++;

    return v17ScannerWait(

      'DUPLICATE_SYMBOL_SCAN'

    );

  }

  engine.activeScanTasks.add(key);

  try {

    return await scanContext.run(

      marketType,

      async () => {

        const marketData =

          await getScannerMarketData(

            item,

            marketType

          );

        if (

          !marketData?.valid ||

          marketData.source !== 'UPSTOX' ||

          !Array.isArray(marketData.candles)

        ) {

          engine.stats.missingData++;

          return save(v17ScannerWait(

            marketData?.reason ||

            'UPSTOX_MARKET_DATA_MISSING'

          ));

        }

        const latest = marketData.candles.at(-1);

        if (

          !latest ||

          latest.timestamp !== expected ||

          !isFreshCandle(latest) ||

          !validateMasterGeneration(

            safety.generation

          )

        ) {

          engine.stats.staleBlocked++;

          return save(v17ScannerWait(

            'STALE_OR_CHANGED_MARKET_DATA'

          ));

        }

        // Existing manual trade monitoring

        // runs independently of new entry approval.

        v17ProcessActiveTradeReversals(

          marketData

        );

        if (!v17ScannerAdaptersReady()) {

          return save(v17ScannerWait(

            'SCANNER_ADAPTERS_NOT_CONNECTED'

          ));

        }

        const technical =

          analyzeAdvancedTechnicals(marketData);

        const momentum =

          await engine.adapters.momentum({

            item,

            marketType,

            marketData,

            technical

          });

        if (

          !technical?.valid ||

          !momentum?.valid

        ) {

          engine.stats.missingData++;

          return save(v17ScannerWait(

            'CRITICAL_CONFIRMATION_MISSING',

            {

              technicalReason:

                technical?.reason ?? null,

              momentumReason:

                momentum?.reason ?? null

            }

          ));

        }

        const score =

          await engine.adapters.scoring({

            item,

            marketType,

            marketData,

            technical,

            momentum

          });

        if (

          !score?.valid ||

          score.source !== 'UPSTOX'

        ) {

          return save(v17ScannerWait(

            'STRENGTH_SCORE_UNAVAILABLE'

          ));

        }

        const bullish = safeNumber(

          score.bullishScore

        );

        const bearish = safeNumber(

          score.bearishScore

        );

        if (

          bullish === null ||

          bearish === null ||

          bullish < 0 ||

          bearish < 0 ||

          bullish > 100 ||

          bearish > 100

        ) {

          return save(v17ScannerWait(

            'INVALID_STRENGTH_SCORE'

          ));

        }

        const bullPassed = bullish >=

          V17_SCAN_CONFIG.MIN_STRENGTH_SCORE;

        const bearPassed = bearish >=

          V17_SCAN_CONFIG.MIN_STRENGTH_SCORE;

        const direction =

          bullPassed && !bearPassed

            ? 'BULLISH'

            : bearPassed && !bullPassed

              ? 'BEARISH'

              : 'WAIT';

        const blocked =

          score.directionConflict !== false ||

          score.criticalDataComplete !== true ||

          score.directionConfirmed !== true ||

          direction !== score.direction ||

          (

            direction === 'BULLISH' &&

            technical.bullishBlocked !== false

          ) ||

          (

            direction === 'BEARISH' &&

            technical.bearishBlocked !== false

          );

        const finalSafety =

          v17ScannerSafetyCheck(item, expected);

        if (

          !finalSafety.valid ||

          !validateMasterGeneration(

            safety.generation

          )

        ) {

          return save(v17ScannerWait(

            'SCAN_EXPIRED_BEFORE_CONFIRMATION'

          ));

        }

        const candidate =

          direction !== 'WAIT' && !blocked;

        const result = {

          valid: true,

          source: 'UPSTOX',

          symbol: item.symbol,

          marketType,

          instrumentKey: item.instrument_key,

          futureKey: item.futureKey,

          generation: safety.generation,

          bullishScore: bullish,

          bearishScore: bearish,

          strength: Math.max(bullish, bearish),

          direction: candidate

            ? direction

            : 'WAIT',

          quality: candidate

            ? direction === 'BULLISH'

              ? 'VERY_VERY_STRONG_BUY_CANDIDATE'

              : 'VERY_VERY_STRONG_SELL_CANDIDATE'

            : 'WAIT',

          candidate,

          entryConfirmed:

            score.entryConfirmed === true,

          directionConflict:

            score.directionConflict !== false,

          technicalBlocked: blocked,

          signal: 'WAIT',

          tradeEntryAllowed: false,

          candleTime: expected,

          expiresAt:

            expected + 2 * CANDLE_MS,

          updatedAt: Date.now(),

          autoOrder: false,

          manualTradeOnly: true

        };

        engine.processedCandles.set(

          key,

          expected

        );

        trimMap(

          engine.processedCandles,

          V17_SCAN_CONFIG.MAX_RANKING_RECORDS

        );

        if (candidate) {

          setLimitedCache(

            engine.candidates,

            key,

            result,

            V17_SCAN_CONFIG.MAX_RANKING_RECORDS

          );

          engine.stats.candidates++;

        } else {

          engine.candidates.delete(key);

        }

        console.log(

          '[V17 SCANNER]',

          item.symbol,

          'BUY:', bullish + '/100',

          'SELL:', bearish + '/100',

          result.quality

        );

        return save(result);

      }

    );

  } catch (error) {

    engine.stats.errors++;

    logError('V17_SYMBOL_SCANNER', error);

    return save(v17ScannerWait(

      'SYMBOL_SCAN_FAILED'

    ));

  } finally {

    engine.activeScanTasks.delete(key);

  }

}

console.log('[INDIVIDUAL INDEX SCANNER READY]');

console.log('[INDEPENDENT NSE FNO SCANNER READY]');

console.log('[100 POINT SCORE INTEGRATION READY]');

console.log('[ACTIVE TRADE REVERSAL HOOK READY]');

console.log('[MISSING CRITICAL DATA = WAIT]');

// ==========================================
// END OF PART 12B-1
// ==========================================
          
// ==========================================
// PART 12B-2 - PRIORITY BATCH SCANNER
// ==========================================

function v17GetScannerConcurrency(

  marketType

) {

  const ram =

    process.memoryUsage().rss / 1024 / 1024;

  if (

    ram >= V17_SCAN_CONFIG.RAM_TARGET_MB ||

    marketType === 'STOCK'

  ) {

    return 1;

  }

  return V17_SCAN_CONFIG.INDEX_CONCURRENCY;

}

// ==========================================
// INDEX SCANNER
// ==========================================

async function v17RunIndexScan(expected) {

  const engine = V17_SCAN_ENGINE;

  if (engine.indexRunning) {

    engine.stats.duplicateBlocked++;

    return v17ScannerWait('INDEX_SCAN_RUNNING');

  }

  engine.indexRunning = true;

  engine.lastIndexAttempt = expected;

  state.scanLocks.INDEX = true;

  try {

    const indexes = INDEX_NAMES

      .map(symbol =>

        state.indexes.find(

          item => item.symbol === symbol

        )

      )

      .filter(Boolean);

    engine.progress.indexTotal = indexes.length;

    engine.progress.indexCompleted = 0;

    if (indexes.length !== INDEX_NAMES.length) {

      return v17ScannerWait(

        'INDEX_UNIVERSE_INCOMPLETE'

      );

    }

    let cursor = 0;

    async function worker() {

      while (cursor < indexes.length) {

        if (

          state.shuttingDown ||

          expected !== expectedCompletedCandle()

        ) break;

        const item = indexes[cursor++];

        await v17ScanSingleSymbol(

          item,

          'INDEX',

          expected

        );

        engine.progress.indexCompleted++;

      }

    }

    await Promise.all(

      Array.from(

        {

          length:

            v17GetScannerConcurrency('INDEX')

        },

        () => worker()

      )

    );

    engine.stats.indexScans++;

    if (

      engine.progress.indexCompleted ===

        indexes.length

    ) {

      engine.lastIndexCandle = expected;

    }

    console.log(

      '[V17 INDEX SCAN FINISHED]',

      engine.progress.indexCompleted,

      '/',

      indexes.length

    );

    return {

      valid: true,

      completed: engine.progress.indexCompleted,

      total: indexes.length

    };

  } finally {

    engine.indexRunning = false;

    state.scanLocks.INDEX = false;

  }

}

// ==========================================
// NSE FNO STOCK SCANNER
// ==========================================

async function v17RunStockScan(expected) {

  const engine = V17_SCAN_ENGINE;

  if (

    engine.stockRunning ||

    engine.indexRunning ||

    engine.lastIndexCandle !== expected

  ) {

    return v17ScannerWait(

      'INDEX_PRIORITY_OR_DUPLICATE_BLOCK'

    );

  }

  engine.stockRunning = true;

  engine.lastStockAttempt = expected;

  state.scanLocks.STOCK = true;

  try {

    const stocks = state.stocks.filter(item =>

      item.segment === 'NSE_FO' &&

      item.instrument_type === 'FUT'

    );

    engine.progress.stockTotal = stocks.length;

    engine.progress.stockCompleted = 0;

    for (const item of stocks) {

      if (

        state.shuttingDown ||

        engine.indexRunning ||

        expected !== expectedCompletedCandle() ||

        API_ENGINE.authFailed ||

        Date.now() < API_ENGINE.blockedUntil ||

        !canStartNewScan().allowed

      ) {

        console.warn(

          '[V17 STOCK SCAN PAUSED]'

        );

        break;

      }

      await v17ScanSingleSymbol(

        item,

        'STOCK',

        expected

      );

      engine.progress.stockCompleted++;

      console.log(

        '[V17 STOCK SCAN PROGRESS]',

        engine.progress.stockCompleted +

          '/' + stocks.length,

        item.symbol

      );

    }

    engine.stats.stockScans++;

    if (

      engine.progress.stockCompleted ===

        stocks.length

    ) {

      engine.lastStockCandle = expected;

    }

    engine.lastCompletedScan = Date.now();

    return {

      valid: true,

      completed: engine.progress.stockCompleted,

      total: stocks.length,

      partial:

        engine.progress.stockCompleted !==

          stocks.length

    };

  } finally {

    engine.stockRunning = false;

    state.scanLocks.STOCK = false;

  }

}

console.log('[FOUR INDEX PRIORITY SCANNER READY]');

console.log('[NSE FNO STOCK BATCH SCANNER READY]');

console.log('[CASH STOCK SCANNER DISABLED]');

console.log('[MIDCPNIFTY DISABLED]');

console.log('[LOW RAM SEQUENTIAL STOCK SCAN READY]');

// ==========================================
// END OF PART 12B-2
// ==========================================

// ==========================================
// PART 12B-3 - RANKING AND OPTION INTEGRATION
// ==========================================

function v17ExpireScannerCandidates() {

  const engine = V17_SCAN_ENGINE;

  const now = Date.now();

  const expected = expectedCompletedCandle();

  for (const [key, item] of engine.candidates) {

    if (

      now >= item.expiresAt ||

      item.candleTime !== expected ||

      !validateMasterGeneration(item.generation)

    ) {

      engine.candidates.delete(key);

    }

  }

}

// ==========================================
// SEPARATE BUY SELL STRENGTH RANKING
// ==========================================

function getV17ScannerRankings() {

  v17ExpireScannerCandidates();

  const candidates = [

    ...V17_SCAN_ENGINE.candidates.values()

  ];

  const rank = direction =>

    candidates

      .filter(item => item.direction === direction)

      .sort((a, b) =>

        b.strength - a.strength ||

        a.symbol.localeCompare(b.symbol)

      )

      .map((item, index) => ({

        ...item,

        rank: index + 1

      }));

  return {

    source: 'UPSTOX',

    bullish: rank('BULLISH'),

    bearish: rank('BEARISH'),

    updatedAt: Date.now()

  };

}

// ==========================================
// AUTOMATIC OPTION CANDIDATE SELECTION
// ==========================================

async function v17SelectRankedOptions(

  marketType,

  expected

) {

  const engine = V17_SCAN_ENGINE;

  if (!v17ScannerAdaptersReady()) {

    return v17ScannerWait(

      'OPTION_ADAPTER_NOT_CONNECTED'

    );

  }

  const rankings = getV17ScannerRankings();

  const candidates = [

    ...rankings.bullish,

    ...rankings.bearish

  ]

    .filter(item =>

      item.marketType === marketType &&

      item.candleTime === expected &&

      item.entryConfirmed === true &&

      item.directionConflict === false

    )

    .sort((a, b) => b.strength - a.strength)

    .slice(

      0,

      V17_SCAN_CONFIG.MAX_OPTION_CANDIDATES

    );

  const results = [];

  for (const candidate of candidates) {

    if (

      state.shuttingDown ||

      expected !== expectedCompletedCandle() ||

      API_ENGINE.authFailed ||

      Date.now() < API_ENGINE.blockedUntil ||

      !canStartNewScan().allowed

    ) break;

    const universe = marketType === 'INDEX'

      ? state.indexes

      : state.stocks;

    const item = universe.find(row =>

      row.instrument_key ===

        candidate.instrumentKey &&

      row.futureKey === candidate.futureKey

    );

    if (!item) continue;

    const safety = v17ScannerSafetyCheck(

      item,

      expected

    );

    if (!safety.valid) continue;

    const action = marketType === 'INDEX'

      ? candidate.direction === 'BULLISH'

        ? 'PE SELL'

        : 'CE SELL'

      : candidate.direction === 'BULLISH'

        ? 'CE BUY'

        : 'PE BUY';

    try {

      const selection = await scanContext.run(

        marketType,

        () => engine.adapters.optionSelection({

          item,

          candidate,

          action,

          marketType,

          candleTime: expected

        })

      );

      if (

        !selection?.valid ||

        selection.source !== 'UPSTOX' ||

        selection.optionSelected !== true ||

        selection.candleTime !== expected ||

        selection.generation !==

          candidate.generation ||

        expected !== expectedCompletedCandle() ||

        !validateMasterGeneration(

          candidate.generation

        )

      ) {

        continue;

      }

      const contract = getInstrumentByKey(

        selection.option?.instrumentKey

      );

      const [optionType, side] = action.split(' ');

      if (

        !contract ||

        contract.instrument_type !== optionType ||

        selection.option.side !== side ||

        !v17IsFreshOptionTimestamp(

          selection.option.timestamp

        )

      ) {

        continue;

      }

      const result = {

        ...selection,

        candidateAction: action,

        strength: candidate.strength,

        direction: candidate.direction,

        signal: 'WAIT',

        status: 'OPTION_CANDIDATE_READY',

        riskApprovalRequired: true,

        manualHedgeRequired: side === 'SELL',

        tradeEntryAllowed: false,

        autoOrder: false,

        manualTradeOnly: true

      };

      results.push(result);

      console.log(

        '[V17 OPTION CANDIDATE]',

        candidate.symbol,

        action,

        candidate.strength + '/100'

      );

    } catch (error) {

      logError('V17_RANKED_OPTION', error);

    }

  }

  return {

    valid: true,

    source: 'UPSTOX',

    candidates: results,

    tradeEntryAllowed: false

  };

}

console.log('[SEPARATE BULLISH RANKING READY]');

console.log('[SEPARATE BEARISH RANKING READY]');

console.log('[95-100 CANDIDATE FILTER READY]');

console.log('[SIGNAL EXPIRY PROTECTION READY]');

console.log('[AUTOMATIC OPTION SELECTION HOOK READY]');

console.log('[MANUAL RISK APPROVAL REQUIRED]');

// ==========================================
// END OF PART 12B-3
// ==========================================
      
// ==========================================
// PART 12B-4 - MORNING SCHEDULER
// ==========================================

function v17ResetScannerSession() {

  const engine = V17_SCAN_ENGINE;

  const today = istDate();

  if (engine.currentDate === today) return;

  if (engine.indexRunning || engine.stockRunning) {

    return;

  }

  engine.currentDate = today;

  engine.lastIndexCandle = null;

  engine.lastStockCandle = null;

  engine.lastIndexAttempt = null;

  engine.lastStockAttempt = null;

  engine.dailyJobs.clear();

  engine.processedCandles.clear();

  engine.indexResults.clear();

  engine.stockResults.clear();

  engine.candidates.clear();

  // Never clear active trades or risk ledger here.

  console.log('[V17 NEW SCANNER SESSION]', today);

}

// ==========================================
// MORNING JOB PROTECTION
// ==========================================

async function v17RunDailyScannerJob(

  name,

  handler

) {

  const engine = V17_SCAN_ENGINE;

  if (engine.dailyJobs.has(name)) return;

  engine.dailyJobs.set(name, {

    status: 'RUNNING',

    startedAt: Date.now()

  });

  try {

    const result = await handler();

    engine.dailyJobs.set(name, {

      status:

        result?.valid === false ||

        result?.status === 'WAIT' ||

        result?.status === 'FAILED' ||

        result === false

          ? 'WAIT'

          : 'FINISHED',

      finishedAt: Date.now()

    });

  } catch (error) {

    engine.dailyJobs.set(name, {

      status: 'FAILED',

      finishedAt: Date.now()

    });

    logError('V17_DAILY_JOB_' + name, error);

  }

}

// ==========================================
// AUTOMATIC MORNING TASKS
// ==========================================

async function v17RunMorningScannerJobs() {

  const clock = getISTClock();

  const time = clock.time;

  if (

    time >= '06:30' &&

    time < '08:30'

  ) {

    await v17RunDailyScannerJob(

      'INSTRUMENT_REFRESH',

      () => ensureDailyMaster()

    );

  }

  const nse = v17GetExchangeSession('NSE');

  const bse = v17GetExchangeSession('BSE');

  const tradingDay =

    nse.status === 'OPEN' ||

    bse.status === 'OPEN';

  if (!tradingDay) return;

  if (

    time >= '08:30' &&

    time < '08:45'

  ) {

    await v17RunDailyScannerJob(

      'GLOBAL_MARKET',

      () => scanGlobalMarkets()

    );

  }

  if (

    time >= '08:45' &&

    time < '09:00'

  ) {

    await v17RunDailyScannerJob(

      'OFFICIAL_NEWS',

      () => scanOfficialNews()

    );

  }

  if (

    time >= '09:00' &&

    time < '09:10'

  ) {

    await v17RunDailyScannerJob(

      'PREMARKET',

      () => scanPreMarket()

    );

  }

  if (

    time >= '09:10' &&

    time < '09:15'

  ) {

    await v17RunDailyScannerJob(

      'PREMARKET_WATCH',

      () => updatePreMarketWatch()

    );

  }

}

console.log('[06:30 INSTRUMENT REFRESH READY]');

console.log('[08:30 GLOBAL SCAN READY]');

console.log('[08:45 NEWS SCAN READY]');

console.log('[09:00 PREMARKET SCAN READY]');

console.log('[09:10 WATCH ALERT READY]');

// ==========================================
// END OF PART 12B-4
// ==========================================
    
// ==========================================
// PART 12B-5 - AUTOMATIC SCANNER SCHEDULER
// ==========================================

function v17GetScannerPhase(expected) {

  if (!Number.isFinite(expected)) {

    return 'WAIT';

  }

  const clock = getISTClock(

    new Date(expected + CANDLE_MS)

  );

  if (clock.time === '09:20') {

    return 'FIRST_CONFIRMATION';

  }

  if (clock.time === '09:25') {

    return 'CONTINUATION_CONFIRMATION';

  }

  return 'REGULAR_5_MINUTE_SCAN';

}

// ==========================================
// SAFE BACKGROUND TASK
// ==========================================

function v17LaunchScannerTask(task, name) {

  Promise.resolve()

    .then(task)

    .catch(error => {

      V17_SCAN_ENGINE.stats.errors++;

      logError(name, error);

    });

}

// ==========================================
// INDEX SCAN AND OPTION PIPELINE
// ==========================================

async function v17RunIndexPipeline(expected) {

  const result = await v17RunIndexScan(expected);

  if (

    result.valid &&

    expected === expectedCompletedCandle()

  ) {

    await v17SelectRankedOptions(

      'INDEX',

      expected

    );

  }

  return result;

}

// ==========================================
// STOCK SCAN AND OPTION PIPELINE
// ==========================================

async function v17RunStockPipeline(expected) {

  const result = await v17RunStockScan(expected);

  if (

    result.valid &&

    expected === expectedCompletedCandle() &&

    !V17_SCAN_ENGINE.indexRunning

  ) {

    await v17SelectRankedOptions(

      'STOCK',

      expected

    );

  }

  return result;

}

// ==========================================
// MAIN SCHEDULER TICK
// ==========================================

async function v17ScannerSchedulerTick() {

  const engine = V17_SCAN_ENGINE;

  if (

    !engine.running ||

    engine.schedulerBusy ||

    state.shuttingDown

  ) return;

  engine.schedulerBusy = true;

  try {

    v17ResetScannerSession();

    v17ExpireScannerCandidates();

    await v17RunMorningScannerJobs();

    const nse = v17GetScannerSession('NSE');

    const bse = v17GetScannerSession('BSE');

    if (!nse.valid && !bse.valid) return;

    if (

      !state.ready ||

      API_ENGINE.authFailed ||

      Date.now() < API_ENGINE.blockedUntil ||

      !canStartNewScan().allowed

    ) return;

    const expected = expectedCompletedCandle();

    if (!Number.isFinite(expected)) return;

    const completedAt = expected + CANDLE_MS;

    if (

      Date.now() < completedAt +

        V17_SCAN_CONFIG.CANDLE_SETTLEMENT_DELAY_MS

    ) return;

    // First priority: indexes.

    if (

      !engine.indexRunning &&

      engine.lastIndexAttempt !== expected

    ) {

      engine.lastIndexAttempt = expected;

      console.log(

        '[V17 AUTO SCAN PHASE]',

        v17GetScannerPhase(expected)

      );

      v17LaunchScannerTask(

        () => v17RunIndexPipeline(expected),

        'V17_AUTO_INDEX_SCAN'

      );

      return;

    }

    // Second priority: NSE F&O stocks.

    if (

      nse.valid &&

      !engine.indexRunning &&

      !engine.stockRunning &&

      engine.lastIndexCandle === expected &&

      engine.lastStockAttempt !== expected

    ) {

      engine.lastStockAttempt = expected;

      v17LaunchScannerTask(

        () => v17RunStockPipeline(expected),

        'V17_AUTO_STOCK_SCAN'

      );

    }

  } finally {

    engine.schedulerBusy = false;

  }

}

// ==========================================
// MANUAL SCAN REQUEST
// ==========================================

async function v17RequestManualScan(

  marketType = 'ALL'

) {

  const engine = V17_SCAN_ENGINE;

  if (

    !['INDEX', 'STOCK', 'ALL']

      .includes(marketType)

  ) {

    return v17ScannerWait(

      'INVALID_MANUAL_SCAN_TYPE'

    );

  }

  if (

    state.shuttingDown ||

    !state.ready ||

    engine.indexRunning ||

    engine.stockRunning ||

    engine.schedulerBusy

  ) {

    return v17ScannerWait(

      'SCANNER_BUSY_OR_NOT_READY'

    );

  }

  const nse = v17GetScannerSession('NSE');

  const bse = v17GetScannerSession('BSE');

  if (!nse.valid && !bse.valid) {

    return v17ScannerWait(

      'MARKET_CLOSED_OR_UNVERIFIED'

    );

  }

  if (marketType === 'STOCK' && !nse.valid) {

    return v17ScannerWait('NSE_SESSION_CLOSED');

  }

  if (

    API_ENGINE.authFailed ||

    Date.now() < API_ENGINE.blockedUntil ||

    !canStartNewScan().allowed

  ) {

    return v17ScannerWait(

      'SCANNER_SAFETY_BLOCK'

    );

  }

  const expected = expectedCompletedCandle();

  if (!Number.isFinite(expected)) {

    return v17ScannerWait(

      'COMPLETED_CANDLE_NOT_AVAILABLE'

    );

  }

  if (

    Date.now() < expected + CANDLE_MS +

      V17_SCAN_CONFIG.CANDLE_SETTLEMENT_DELAY_MS

  ) {

    return v17ScannerWait(

      'CANDLE_SETTLEMENT_PENDING'

    );

  }

  engine.lastManualScan = Date.now();

  engine.stats.manualScans++;

  const results = {};

  if (

    marketType === 'INDEX' ||

    marketType === 'ALL' ||

    engine.lastIndexCandle !== expected

  ) {

    results.index =

      await v17RunIndexPipeline(expected);

  }

  if (

    nse.valid &&

    ['STOCK', 'ALL'].includes(marketType) &&

    expected === expectedCompletedCandle()

  ) {

    results.stock =

      await v17RunStockPipeline(expected);

  }

  return {

    valid: true,

    source: 'UPSTOX',

    manualScan: true,

    marketType,

    results,

    autoOrder: false

  };

}

console.log('[09:20 FIRST CONFIRMATION READY]');

console.log('[09:25 CONTINUATION READY]');

console.log('[5 MINUTE AUTOMATIC SCAN READY]');

console.log('[MANUAL SCAN READY]');

console.log('[DUPLICATE SCAN BLOCK READY]');

// ==========================================
// END OF PART 12B-5
// ==========================================
    
// ==========================================
// PART 12B-6 - SCANNER LIFECYCLE
// ==========================================

function getV17ScannerStatus() {

  const engine = V17_SCAN_ENGINE;

  const expected = expectedCompletedCandle();

  const rankings = getV17ScannerRankings();

  const format = result => ({

    ...result,

    stale:

      result.candleTime !== expected ||

      (

        result.generation !== undefined &&

        !validateMasterGeneration(

          result.generation

        )

      )

  });

  return {

    version: CONFIG.VERSION,

    source: 'UPSTOX',

    date: istDate(),

    running: engine.running,

    adaptersReady: v17ScannerAdaptersReady(),

    indexRunning: engine.indexRunning,

    stockRunning: engine.stockRunning,

    phase: v17GetScannerPhase(expected),

    expectedCandle: expected,

    lastIndexCandle: engine.lastIndexCandle,

    lastStockCandle: engine.lastStockCandle,

    lastManualScan: engine.lastManualScan,

    lastCompletedScan: engine.lastCompletedScan,

    nseSession: v17GetScannerSession('NSE'),

    bseSession: v17GetScannerSession('BSE'),

    progress: { ...engine.progress },

    dailyJobs: Object.fromEntries(

      engine.dailyJobs

    ),

    indexes: [

      ...engine.indexResults.values()

    ].map(format),

    stocks: [

      ...engine.stockResults.values()

    ].map(format),

    bullishRanking: rankings.bullish,

    bearishRanking: rankings.bearish,

    stats: { ...engine.stats },

    ramMB: Math.round(

      process.memoryUsage().rss / 1024 / 1024

    ),

    ramTargetMB: 250,

    autoOrder: false,

    manualTradeOnly: true,

    updatedAt: Date.now()

  };

}

// ==========================================
// START AUTOMATIC SCANNER
// ==========================================

function startV17ScannerScheduler() {

  const engine = V17_SCAN_ENGINE;

  if (

    engine.running ||

    state.shuttingDown

  ) return false;

  // Avoid running two morning schedulers.

  stopMorningScheduler();

  engine.running = true;

  engine.schedulerTimer = setInterval(() => {

    void v17ScannerSchedulerTick()

      .catch(error => {

        logError(

          'V17_SCHEDULER_TICK',

          error

        );

      });

  }, V17_SCAN_CONFIG.SCHEDULER_TICK_MS);

  engine.schedulerTimer.unref?.();

  console.log('[V17 SCANNER SCHEDULER STARTED]');

  if (!v17ScannerAdaptersReady()) {

    console.warn(

      '[V17 SCANNER ADAPTERS PENDING]'

    );

  }

  return true;

}

// ==========================================
// STOP AUTOMATIC SCANNER
// ==========================================

function stopV17ScannerScheduler() {

  const engine = V17_SCAN_ENGINE;

  engine.running = false;

  clearInterval(engine.schedulerTimer);

  engine.schedulerTimer = null;

  console.log('[V17 SCANNER SCHEDULER STOPPED]');

}

// ==========================================
// PART 12 FINAL CONFIGURATION LOGS
// ==========================================

console.log('================================');

console.log('[V17 AUTOMATIC SCANNER LOADED]');

console.log('[06:30 INSTRUMENT REFRESH READY]');

console.log('[08:30 GLOBAL MARKET READY]');

console.log('[08:45 OFFICIAL NEWS READY]');

console.log('[09:00 PREMARKET READY]');

console.log('[09:10 BUY SELL WATCH READY]');

console.log('[09:20 FIRST CONFIRMATION READY]');

console.log('[09:25 CONTINUATION READY]');

console.log('[EVERY 5 MINUTE SCANNER READY]');

console.log('[NIFTY SCANNER READY]');

console.log('[BANKNIFTY SCANNER READY]');

console.log('[SENSEX SCANNER READY]');

console.log('[FINNIFTY SCANNER READY]');

console.log('[ALL NSE FNO SCANNER READY]');

console.log('[INDEX PRIORITY ENABLED]');

console.log('[MARKET HOLIDAY VALIDATOR READY]');

console.log('[MARKET CLOSED PROTECTION READY]');

console.log('[DUPLICATE SCAN PROTECTION READY]');

console.log('[API RATE LIMIT PROTECTION READY]');

console.log('[LOW RAM SCANNER READY]');

console.log('[MANUAL SCAN READY]');

console.log('[SIGNAL EXPIRY PROTECTION READY]');

console.log('[100 POINT RANKING READY]');

console.log('[ACTIVE TRADE REVERSAL HOOK READY]');

console.log('[OPTION SELECTION HOOK READY]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[MISSING DATA = WAIT]');

console.log('[CASH STOCK SCANNER DISABLED]');

console.log('[MIDCPNIFTY DISABLED]');

console.log('[AUTO HEDGE SELECTION DISABLED]');

console.log('[AUTO MARGIN VERIFICATION DISABLED]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

console.log('[SCANNER ADAPTER INTEGRATION PENDING]');

console.log('[OFFICIAL CALENDAR DATA PENDING]');

console.log('[SERVER STARTUP INTEGRATION PENDING]');

console.log('================================');

// ==========================================
// END OF PART 12B-6
// ==========================================
              

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 13A-1 - PERSISTENT STORAGE
// ==========================================

const V17_HISTORY_CONFIG = Object.freeze({

  DATA_DIR: process.env.V17_DATA_DIR ||

    path.join(__dirname, 'v17-data'),

  MAX_FILE_BYTES: 8 * 1024 * 1024,

  MAX_CLOSED_TRADES: 2000,

  MAX_SHADOW_RECORDS: 1000,

  MAX_BACKTEST_RECORDS: 1000,

  MAX_AUDIT_RECORDS: 2000,

  MAX_ACTIVE_TRADES: 100,

  CAPITAL: 120000,

  MAX_TRADE_RISK: 1200,

  MAX_DAILY_LOSS: 2400,

  PERFORMANCE_WINDOWS: [5, 10, 15, 30, 60],

  RAM_TARGET_MB: 250,

  RAM_WARNING_MB: 300,

  MIN_BACKTEST_TRADES: 100,

  MIN_SHADOW_TRADES: 30,

  MIN_PROFIT_FACTOR: 1.30,

  MAX_DRAWDOWN_PERCENT: 5,

  AUTO_ORDER: false,

  MANUAL_TRADE_ONLY: true

});

const V17_HISTORY_ENGINE = {

  ready: false,

  durableStorageVerified: false,

  recoveryRequired: true,

  reconciliationRequired: true,

  storageError: null,

  lastSavedAt: null,

  revision: 0,

  writing: false,

  adapters: null,

  data: {

    activeTrades: [],

    closedTrades: [],

    reservations: [],

    orphanHedges: [],

    shadowRecords: [],

    backtestReports: [],

    auditRecords: [],

    riskLedger: null,

    capitalLocked: true,

    liveApproval: null

  }

};

function v17HistoryFile() {

  return path.join(

    V17_HISTORY_CONFIG.DATA_DIR,

    'history-v17.json'

  );

}

function v17HistoryChecksum(value) {

  return crypto

    .createHash('sha256')

    .update(JSON.stringify(value))

    .digest('hex');

}

function v17HistoryLock(reason) {

  const engine = V17_HISTORY_ENGINE;

  engine.data.capitalLocked = true;

  engine.data.liveApproval = null;

  state.validation.liveApproved = false;

  if (typeof v17LockCapital === 'function') {

    v17LockCapital(reason);

  }

  console.warn('[V17 HISTORY LOCK]', reason);

}

// ==========================================
// ATOMIC STORAGE WRITE
// ==========================================

function v17WriteHistorySnapshot() {

  const engine = V17_HISTORY_ENGINE;

  if (!engine.ready || engine.writing) {

    return false;

  }

  engine.writing = true;

  const file = v17HistoryFile();

  const temp = file + '.' +

    crypto.randomUUID() + '.tmp';

  let fd = null;

  try {

    const payload = {

      schemaVersion: 1,

      revision: engine.revision + 1,

      savedAt: Date.now(),

      data: engine.data

    };

    const content = JSON.stringify({

      payload,

      checksum: v17HistoryChecksum(payload)

    });

    if (

      Buffer.byteLength(content) >

      V17_HISTORY_CONFIG.MAX_FILE_BYTES

    ) {

      throw new Error('HISTORY_FILE_LIMIT');

    }

    fd = fs.openSync(temp, 'wx', 0o600);

    fs.writeFileSync(fd, content, 'utf8');

    fs.fsyncSync(fd);

    fs.closeSync(fd);

    fd = null;

    fs.renameSync(temp, file);

    const directory = fs.openSync(

      V17_HISTORY_CONFIG.DATA_DIR, 'r'

    );

    try {

      fs.fsyncSync(directory);

    } finally {

      fs.closeSync(directory);

    }

    engine.revision = payload.revision;

    engine.lastSavedAt = payload.savedAt;

    engine.storageError = null;

    return true;

  } catch (error) {

    engine.storageError = error.message;

    v17HistoryLock('PERSISTENT_WRITE_FAILED');

    logError('V17_HISTORY_WRITE', error);

    return false;

  } finally {

    if (fd !== null) {

      try { fs.closeSync(fd); } catch {}

    }

    try {

      if (fs.existsSync(temp)) {

        fs.unlinkSync(temp);

      }

    } catch {}

    engine.writing = false;

  }

}

console.log('[V17 PERSISTENT STORAGE LOADED]');
console.log('[ATOMIC FILE WRITE READY]');
console.log('[CHECKSUM PROTECTION READY]');
console.log('[STORAGE FAILURE LOCK READY]');

// ==========================================
// END OF PART 13A-1
// ==========================================
    
// ==========================================
// PART 13A-2 - RESTART RECOVERY
// ==========================================

function v17ValidateHistoryData(data) {

  if (!data || typeof data !== 'object') {

    return false;

  }

  const limits = {

    activeTrades: 100,

    closedTrades: 2000,

    reservations: 100,

    orphanHedges: 100,

    shadowRecords: 1000,

    backtestReports: 1000,

    auditRecords: 2000

  };

  for (const [key, limit] of

    Object.entries(limits)

  ) {

    if (

      !Array.isArray(data[key]) ||

      data[key].length > limit ||

      data[key].some(row =>

        !row || typeof row !== 'object'

      )

    ) {

      return false;

    }

  }

  const tradeIds = new Set();

  for (const trade of [

    ...data.activeTrades,

    ...data.closedTrades

  ]) {

    if (

      typeof trade.tradeId !== 'string' ||

      !trade.tradeId ||

      tradeIds.has(trade.tradeId)

    ) {

      return false;

    }

    tradeIds.add(trade.tradeId);

  }

  return true;

}

function v17LoadPersistentHistory() {

  const engine = V17_HISTORY_ENGINE;

  engine.ready = false;

  engine.recoveryRequired = true;

  engine.reconciliationRequired = true;

  v17HistoryLock('RESTART_RECONCILIATION_REQUIRED');

  try {

    fs.mkdirSync(

      V17_HISTORY_CONFIG.DATA_DIR,

      { recursive: true, mode: 0o700 }

    );

    const file = v17HistoryFile();

    if (!fs.existsSync(file)) {

      engine.ready = true;

      engine.recoveryRequired = false;

      if (!v17WriteHistorySnapshot()) {

        throw new Error('INITIAL_STORAGE_FAILED');

      }

      return {

        valid: true,

        status: 'NEW_STORAGE_RECONCILIATION_REQUIRED'

      };

    }

    const info = fs.statSync(file);

    if (

      !info.isFile() ||

      info.size >

        V17_HISTORY_CONFIG.MAX_FILE_BYTES

    ) {

      throw new Error('INVALID_HISTORY_FILE');

    }

    const raw = JSON.parse(

      fs.readFileSync(file, 'utf8')

    );

    if (

      !raw.payload ||

      raw.payload.schemaVersion !== 1 ||

      !Number.isSafeInteger(raw.payload.revision) ||

      raw.checksum !==

        v17HistoryChecksum(raw.payload) ||

      !v17ValidateHistoryData(raw.payload.data)

    ) {

      throw new Error('HISTORY_CHECKSUM_OR_SCHEMA_FAILED');

    }

    engine.data = raw.payload.data;

    engine.revision = raw.payload.revision;

    engine.lastSavedAt = raw.payload.savedAt;

    engine.ready = true;

    engine.recoveryRequired = false;

    // Never restore old live-entry approval.

    engine.data.liveApproval = null;

    engine.data.capitalLocked = true;

    engine.reconciliationRequired = true;

    console.log(

      '[V17 HISTORY RECOVERED]',

      engine.data.activeTrades.length,

      'ACTIVE TRADES'

    );

    return {

      valid: true,

      activeTrades: engine.data.activeTrades.length,

      closedTrades: engine.data.closedTrades.length,

      reservations: engine.data.reservations.length,

      orphanHedges: engine.data.orphanHedges.length,

      reconciliationRequired: true

    };

  } catch (error) {

    engine.ready = false;

    engine.storageError = error.message;

    v17HistoryLock('HISTORY_RECOVERY_FAILED');

    logError('V17_HISTORY_RECOVERY', error);

    return {

      valid: false,

      reason: 'HISTORY_RECOVERY_FAILED'

    };

  }

}

console.log('[RESTART RECOVERY READY]');
console.log('[CORRUPTED HISTORY PROTECTION READY]');
console.log('[RESTART CAPITAL LOCK READY]');

// ==========================================
// END OF PART 13A-2
// ==========================================
      
// ==========================================
// PART 13A-3 - PERSISTENT RISK LEDGER
// ==========================================

function v17RegisterHistoryAdapters(adapters) {

  const required = [

    'captureRiskState',

    'restoreRiskState',

    'validateRiskSnapshot',

    'verifyReconciliation',

    'verifyDurableStorage',

    'verifyLiveData',

    'verifyCapitalUnlock'

  ];

  if (required.some(name =>

    typeof adapters?.[name] !== 'function'

  )) {

    return {

      valid: false,

      reason: 'HISTORY_ADAPTERS_MISSING'

    };

  }

  V17_HISTORY_ENGINE.adapters = adapters;

  return { valid: true };

}

function v17AppendAuditRecord(type, details = {}) {

  const records =

    V17_HISTORY_ENGINE.data.auditRecords;

  if (

    records.length >=

    V17_HISTORY_CONFIG.MAX_AUDIT_RECORDS

  ) {

    v17HistoryLock('AUDIT_ARCHIVE_REQUIRED');

    return false;

  }

  records.push({

    id: crypto.randomUUID(),

    type,

    details,

    date: istDate(),

    timestamp: Date.now()

  });

  return true;

}

// ==========================================
// CAPTURE ACTUAL RISK ENGINE STATE
// ==========================================

function v17PersistRiskLedger(reason) {

  const engine = V17_HISTORY_ENGINE;

  if (!engine.ready || !engine.adapters) {

    v17HistoryLock('RISK_PERSISTENCE_UNAVAILABLE');

    return false;

  }

  try {

    const snapshot =

      engine.adapters.captureRiskState();

    if (

      !snapshot ||

      engine.adapters.validateRiskSnapshot(

        snapshot

      ) !== true

    ) {

      throw new Error('INVALID_RISK_SNAPSHOT');

    }

    const next = {

      ...engine.data,

      activeTrades: snapshot.activeTrades,

      closedTrades: snapshot.closedTrades,

      reservations: snapshot.reservations,

      orphanHedges: snapshot.orphanHedges,

      riskLedger: snapshot.riskLedger,

      capitalLocked:

        snapshot.capitalLocked !== false ||

        engine.data.capitalLocked

    };

    if (!v17ValidateHistoryData(next)) {

      throw new Error('RISK_HISTORY_SCHEMA_FAILED');

    }

    engine.data = structuredClone(next);

    if (!v17AppendAuditRecord(

      'RISK_STATE_SAVED',

      { reason }

    )) return false;

    return v17WriteHistorySnapshot();

  } catch (error) {

    v17HistoryLock('RISK_LEDGER_SAVE_FAILED');

    logError('V17_RISK_PERSISTENCE', error);

    return false;

  }

}

// ==========================================
// RESTORE PART 10 RISK ENGINE
// ==========================================

async function v17RestorePersistentRiskState() {

  const engine = V17_HISTORY_ENGINE;

  if (

    !engine.ready ||

    engine.recoveryRequired ||

    !engine.adapters

  ) {

    return false;

  }

  try {

    if (

      engine.adapters.validateRiskSnapshot(

        engine.data

      ) !== true

    ) {

      throw new Error('RECOVERED_RISK_STATE_INVALID');

    }

    const restored =

      await engine.adapters.restoreRiskState({

        ...structuredClone(engine.data),

        capitalLocked: true,

        liveApproval: null

      });

    if (restored !== true) {

      throw new Error('RISK_RESTORE_FAILED');

    }

    engine.reconciliationRequired = true;

    return true;

  } catch (error) {

    v17HistoryLock('RISK_RESTORE_FAILED');

    logError('V17_RISK_RESTORE', error);

    return false;

  }

}

console.log('[PERSISTENT RISK LEDGER READY]');
console.log('[ACTUAL MANUAL TRADE HISTORY READY]');
console.log('[RISK STATE RECOVERY HOOK READY]');

// ==========================================
// END OF PART 13A-3
// ==========================================
       
// ==========================================
// PART 13A-4 - RESERVATION SAFETY
// ==========================================

function v17EvaluateReservationCancellation(

  reservation,

  evidence

) {

  if (

    !reservation ||

    !evidence ||

    evidence.reservationId !==

      reservation.reservationId ||

    evidence.reconciled !== true ||

    evidence.pendingOrders !== 0

  ) {

    return {

      valid: false,

      releaseRisk: false,

      reason: 'RECONCILIATION_REQUIRED'

    };

  }

  const shortQuantity = safeNumber(

    evidence.openShortQuantity

  );

  const hedgeQuantity = safeNumber(

    evidence.openHedgeQuantity

  );

  const longQuantity = safeNumber(

    evidence.openLongQuantity

  );

  if (

    [shortQuantity, hedgeQuantity, longQuantity]

      .some(value =>

        !Number.isInteger(value) || value < 0

      )

  ) {

    return {

      valid: false,

      releaseRisk: false,

      reason: 'INVALID_POSITION_QUANTITY'

    };

  }

  if (shortQuantity > 0 || longQuantity > 0) {

    v17HistoryLock('ACTIVE_POSITION_DETECTED');

    return {

      valid: false,

      releaseRisk: false,

      reason: 'ACTIVE_POSITION_MUST_BE_RECONCILED'

    };

  }

  if (hedgeQuantity > 0) {

    v17HistoryLock('ORPHAN_HEDGE_DETECTED');

    return {

      valid: false,

      releaseRisk: false,

      orphanHedgeRequired: true,

      hedgeQuantity,

      reason: 'HEDGE_POSITION_STILL_OPEN'

    };

  }

  if (

    evidence.actualChargesReconciled !== true ||

    evidence.allFillsReconciled !== true

  ) {

    return {

      valid: false,

      releaseRisk: false,

      reason: 'FILL_OR_CHARGES_RECONCILIATION_PENDING'

    };

  }

  return {

    valid: true,

    releaseRisk: true,

    reason: 'NO_OPEN_POSITION_VERIFIED',

    manualTradeOnly: true

  };

}

// ==========================================
// ORPHAN HEDGE RECORD
// ==========================================

function v17RecordOrphanHedge(input) {

  const engine = V17_HISTORY_ENGINE;

  const premium = safeNumber(input?.fillPremium);

  const quantity = safeNumber(input?.quantity);

  if (

    !engine.ready ||

    typeof input?.reservationId !== 'string' ||

    typeof input?.hedgeKey !== 'string' ||

    !Number.isFinite(premium) ||

    premium <= 0 ||

    !Number.isInteger(quantity) ||

    quantity <= 0 ||

    input.actualFillConfirmed !== true

  ) {

    return {

      valid: false,

      reason: 'ACTUAL_HEDGE_FILL_REQUIRED'

    };

  }

  const contract = getInstrumentByKey(

    input.hedgeKey

  );

  if (

    !contract ||

    !['CE', 'PE'].includes(contract.instrument_type)

  ) {

    return {

      valid: false,

      reason: 'HEDGE_CONTRACT_UNVERIFIED'

    };

  }

  const existing = engine.data.orphanHedges.find(

    row =>

      row.reservationId === input.reservationId &&

      row.status === 'OPEN'

  );

  if (existing) {

    return {

      valid: false,

      reason: 'DUPLICATE_ORPHAN_HEDGE'

    };

  }

  if (engine.data.orphanHedges.length >= 100) {

    v17HistoryLock('ORPHAN_HEDGE_LIMIT');

    return { valid: false };

  }

  const record = {

    id: crypto.randomUUID(),

    reservationId: input.reservationId,

    hedgeKey: input.hedgeKey,

    quantity,

    fillPremium: premium,

    premiumExposure: premium * quantity,

    expiry: contract.expiry,

    status: 'OPEN',

    executionSource: 'USER_ATTESTED_ACTUAL_FILL',

    createdAt: Date.now(),

    autoOrder: false

  };

  engine.data.orphanHedges.push(record);

  v17HistoryLock('ORPHAN_HEDGE_REVIEW_REQUIRED');

  const saved = v17WriteHistorySnapshot();

  return {

    valid: saved,

    record,

    capitalLocked: true

  };

}

console.log('[RESERVATION CANCELLATION VALIDATOR READY]');
console.log('[ORPHAN HEDGE TRACKING READY]');
console.log('[OPEN POSITION RISK RELEASE BLOCK READY]');

// ==========================================
// END OF PART 13A-4
// ==========================================
    
// ==========================================
// PART 13A-5 - CLOSED TRADE RECONCILIATION
// ==========================================

function v17CalculateReconciledTrade(input) {

  if (

    !input ||

    typeof input.tradeId !== 'string' ||

    !Array.isArray(input.legs) ||

    input.legs.length < 1 ||

    input.legs.length > 2 ||

    input.allFillsReconciled !== true ||

    input.actualChargesReconciled !== true

  ) {

    return {

      valid: false,

      reason: 'ACTUAL_CLOSED_FILLS_REQUIRED'

    };

  }

  const charges = safeNumber(input.actualCharges);

  if (charges === null || charges < 0) {

    return {

      valid: false,

      reason: 'ACTUAL_CHARGES_REQUIRED'

    };

  }

  let grossPnL = 0;

  for (const leg of input.legs) {

    const entry = safeNumber(leg.entryPrice);

    const exit = safeNumber(leg.exitPrice);

    const quantity = safeNumber(leg.quantity);

    if (

      !['BUY', 'SELL'].includes(leg.side) ||

      entry === null || entry <= 0 ||

      exit === null || exit < 0 ||

      !Number.isInteger(quantity) ||

      quantity <= 0 ||

      leg.closedQuantity !== quantity

    ) {

      return {

        valid: false,

        reason: 'LEG_RECONCILIATION_FAILED'

      };

    }

    grossPnL += leg.side === 'BUY'

      ? (exit - entry) * quantity

      : (entry - exit) * quantity;

  }

  const closedAt = safeNumber(input.closedAt);

  if (

    closedAt === null ||

    closedAt <= 0 ||

    closedAt > Date.now()

  ) {

    return {

      valid: false,

      reason: 'INVALID_CLOSE_TIMESTAMP'

    };

  }

  return {

    valid: true,

    tradeId: input.tradeId,

    symbol: input.symbol,

    grossPnL: Math.round(grossPnL * 100) / 100,

    actualCharges: charges,

    netPnL:

      Math.round((grossPnL - charges) * 100) / 100,

    closedAt,

    date: istDate(new Date(closedAt)),

    reconciled: true,

    executionSource: 'USER_RECONCILED_ACTUAL_FILLS',

    autoOrder: false

  };

}

// ==========================================
// ACTUAL TRADE PERFORMANCE STATISTICS
// ==========================================

function v17CalculatePerformance(records) {

  if (

    !Array.isArray(records) ||

    records.some(row =>

      row.reconciled !== true ||

      !Number.isFinite(row.netPnL) ||

      !Number.isFinite(row.closedAt)

    )

  ) {

    return {

      valid: false,

      reason: 'UNRECONCILED_HISTORY'

    };

  }

  const trades = [...records].sort(

    (a, b) => a.closedAt - b.closedAt

  );

  let equity = V17_HISTORY_CONFIG.CAPITAL;

  let peak = equity;

  let maxDrawdown = 0;

  let maxDrawdownPercent = 0;

  let grossProfit = 0;

  let grossLoss = 0;

  let wins = 0;

  let losses = 0;

  let breakeven = 0;

  const daily = {};

  for (const trade of trades) {

    const pnl = trade.netPnL;

    if (pnl > 0) {

      wins++;

      grossProfit += pnl;

    } else if (pnl < 0) {

      losses++;

      grossLoss += Math.abs(pnl);

    } else {

      breakeven++;

    }

    equity += pnl;

    peak = Math.max(peak, equity);

    const drawdown = peak - equity;

    maxDrawdown = Math.max(

      maxDrawdown, drawdown

    );

    maxDrawdownPercent = Math.max(

      maxDrawdownPercent,

      peak > 0 ? drawdown / peak * 100 : 0

    );

    const date = istDate(

      new Date(trade.closedAt)

    );

    daily[date] = (daily[date] || 0) + pnl;

  }

  return {

    valid: true,

    totalTrades: trades.length,

    wins,

    losses,

    breakeven,

    winRate: trades.length

      ? wins / trades.length * 100

      : null,

    grossProfit,

    grossLoss,

    netProfit: grossProfit - grossLoss,

    profitFactor: grossLoss > 0

      ? grossProfit / grossLoss

      : null,

    maxDrawdown,

    maxDrawdownPercent,

    startingCapital:

      V17_HISTORY_CONFIG.CAPITAL,

    endingModelEquity: equity,

    dailyPnL: daily,

    todayPnL: daily[istDate()] ?? null,

    accountBalanceVerified: false,

    drawdownType: 'CLOSED_TRADE_EQUITY'

  };

}

console.log('[CLOSED TRADE RECONCILIATION READY]');
console.log('[ACTUAL DAILY PNL READY]');
console.log('[WIN RATE CALCULATION READY]');
console.log('[PROFIT FACTOR READY]');
console.log('[MAXIMUM DRAWDOWN READY]');

// ==========================================
// END OF PART 13A-5
// ==========================================
    
// ==========================================
// PART 13B-1 - TRADE PERFORMANCE TRACKER
// ==========================================

const V17_EXCURSION_ENGINE = {

  records: new Map(),

  maxRecords: 100,

  maxObservationGapMs: 10000

};

function v17TrackTradeExcursion(trade, pnl) {

  if (

    !trade ||

    !pnl?.valid ||

    pnl.source !== 'UPSTOX' ||

    !Number.isFinite(pnl.grossPnL) ||

    !Number.isFinite(trade.actualEntryTime)

  ) {

    return {

      valid: false,

      reason: 'VERIFIED_TRADE_MARK_REQUIRED'

    };

  }

  const engine = V17_EXCURSION_ENGINE;

  const now = Date.now();

  const elapsed = now - trade.actualEntryTime;

  if (elapsed < 0) return { valid: false };

  let record = engine.records.get(trade.tradeId);

  if (!record) {

    if (engine.records.size >= engine.maxRecords) {

      return {

        valid: false,

        reason: 'EXCURSION_CAPACITY_REACHED'

      };

    }

    record = {

      tradeId: trade.tradeId,

      entryTime: trade.actualEntryTime,

      mfe: Math.max(0, pnl.grossPnL),

      mae: Math.min(0, pnl.grossPnL),

      observations: 0,

      coverageIncomplete: elapsed > 10000,

      windows: {},

      lastObservedAt: null

    };

    engine.records.set(trade.tradeId, record);

  }

  if (

    record.lastObservedAt !== null &&

    now - record.lastObservedAt >

      engine.maxObservationGapMs

  ) {

    record.coverageIncomplete = true;

  }

  record.mfe = Math.max(

    record.mfe, pnl.grossPnL

  );

  record.mae = Math.min(

    record.mae, pnl.grossPnL

  );

  record.observations++;

  record.lastObservedAt = now;

  for (const minutes of

    V17_HISTORY_CONFIG.PERFORMANCE_WINDOWS

  ) {

    const target = minutes * 60000;

    if (

      elapsed >= target &&

      !Object.hasOwn(record.windows, minutes)

    ) {

      record.windows[minutes] =

        elapsed - target <= 5000

          ? {

              grossPnL: pnl.grossPnL,

              estimatedNetPnL:

                pnl.estimatedNetPnL ?? null,

              observedAt: now,

              delayMs: elapsed - target

            }

          : {

              status: 'MISSED_OBSERVATION',

              grossPnL: null

            };

    }

  }

  return {

    valid: true,

    ...structuredClone(record),

    measurementType: 'OBSERVED_BID_ASK_MARKS'

  };

}

function v17FinalizeTradeExcursion(tradeId) {

  const engine = V17_EXCURSION_ENGINE;

  const record = engine.records.get(tradeId);

  if (!record) return null;

  engine.records.delete(tradeId);

  return structuredClone(record);

}

console.log('[MFE TRACKER READY]');
console.log('[MAE TRACKER READY]');
console.log('[5 MINUTE PERFORMANCE READY]');
console.log('[10 MINUTE PERFORMANCE READY]');
console.log('[15 MINUTE PERFORMANCE READY]');
console.log('[30 MINUTE PERFORMANCE READY]');
console.log('[60 MINUTE PERFORMANCE READY]');
console.log('[MISSED OBSERVATION PROTECTION READY]');

// ==========================================
// END OF PART 13B-1
// ==========================================
    
// ==========================================
// PART 13B-2 - HISTORICAL DATA ENGINE
// ==========================================

const V17_BACKTEST_ENGINE = {

  running: false,

  strategy: null,

  lastReport: null,

  maxCandles: 3000,

  maxTrades: 1000,

  warmupCandles: 100

};

function v17RegisterBacktestStrategy(handler) {

  if (typeof handler !== 'function') {

    return false;

  }

  V17_BACKTEST_ENGINE.strategy = handler;

  return true;

}

async function v17FetchBacktestCandles(

  instrumentKey,

  fromDate,

  toDate

) {

  if (

    typeof instrumentKey !== 'string' ||

    !instrumentKey.includes('|') ||

    !/^\d{4}-\d{2}-\d{2}$/.test(fromDate) ||

    !/^\d{4}-\d{2}-\d{2}$/.test(toDate) ||

    fromDate > toDate ||

    toDate >= istDate()

  ) {

    throw new Error('INVALID_BACKTEST_DATE_RANGE');

  }

  const from = Date.parse(fromDate);

  const to = Date.parse(toDate);

  if (

    !Number.isFinite(from) ||

    !Number.isFinite(to) ||

    to - from > 30 * 86400000

  ) {

    throw new Error('BACKTEST_RANGE_LIMIT_30_DAYS');

  }

  const response = await api(

    '/v3/historical-candle/' +

    encodeURIComponent(instrumentKey) +

    '/minutes/5/' + toDate + '/' + fromDate,

    'BACKGROUND'

  );

  const rows = response.data?.candles;

  if (

    !Array.isArray(rows) ||

    !rows.length ||

    rows.length > V17_BACKTEST_ENGINE.maxCandles

  ) {

    throw new Error('HISTORICAL_DATA_UNAVAILABLE');

  }

  const result = new Map();

  for (const row of rows) {

    const candle = normalizeSingleCandle(

      row, Date.now()

    );

    if (!candle) {

      throw new Error('INVALID_HISTORICAL_CANDLE');

    }

    const date = istDate(

      new Date(candle.timestamp)

    );

    if (

      date < fromDate ||

      date > toDate ||

      result.has(candle.timestamp)

    ) {

      throw new Error('HISTORICAL_CANDLE_CONFLICT');

    }

    result.set(candle.timestamp, {

      ...candle,

      instrumentKey,

      source: 'UPSTOX'

    });

  }

  return [...result.values()].sort(

    (a, b) => a.timestamp - b.timestamp

  );

}

// ==========================================
// AS-OF STRATEGY INPUT
// ==========================================

function v17CreateBacktestContext(

  candles,

  index

) {

  const current = candles[index];

  if (!current) return null;

  const asOf = current.timestamp + CANDLE_MS;

  const visible = candles

    .slice(Math.max(0, index - 249), index + 1)

    .map(candle => Object.freeze({ ...candle }));

  return Object.freeze({

    source: 'UPSTOX',

    mode: 'HISTORICAL_BACKTEST',

    asOf,

    candleTime: current.timestamp,

    candles: Object.freeze(visible),

    liveStateAllowed: false,

    futureDataAllowed: false,

    autoOrder: false

  });

}

console.log('[UPSTOX HISTORICAL DATA ENGINE READY]');
console.log('[AS OF CANDLE CONTEXT READY]');
console.log('[FUTURE CANDLE EXCLUSION READY]');
console.log('[BACKTEST DATA SIZE LIMIT READY]');

// ==========================================
// END OF PART 13B-2
// ==========================================
      
// ==========================================
// PART 13B-3 - HISTORICAL EXECUTION MODEL
// ==========================================

function v17BacktestOptionExecution(input) {

  if (

    !input ||

    input.source !== 'UPSTOX' ||

    !['BUY', 'SELL'].includes(input.side) ||

    !Number.isFinite(input.signalAsOf) ||

    !input.entryCandle ||

    !input.exitCandle

  ) {

    return {

      valid: false,

      reason: 'HISTORICAL_EXECUTION_DATA_REQUIRED'

    };

  }

  const entry = input.entryCandle;

  const exit = input.exitCandle;

  const quantity = safeNumber(input.quantity);

  const charges = safeNumber(input.charges);

  const slippage = safeNumber(

    input.slippagePerUnit

  );

  if (

    entry.source !== 'UPSTOX' ||

    exit.source !== 'UPSTOX' ||

    entry.instrumentKey !== input.instrumentKey ||

    exit.instrumentKey !== input.instrumentKey ||

    entry.timestamp < input.signalAsOf ||

    exit.timestamp <= entry.timestamp ||

    !Number.isFinite(entry.open) ||

    !Number.isFinite(exit.open) ||

    entry.open <= 0 ||

    exit.open <= 0 ||

    !Number.isInteger(quantity) ||

    quantity <= 0 ||

    charges === null || charges < 0 ||

    slippage === null || slippage < 0

  ) {

    return {

      valid: false,

      reason: 'INVALID_EXECUTION_MODEL'

    };

  }

  // Standalone naked short simulation is blocked.

  if (input.side === 'SELL') {

    return {

      valid: false,

      reason: 'HEDGED_SPREAD_REPLAY_REQUIRED'

    };

  }

  const entryPrice = entry.open + slippage;

  const exitPrice = exit.open - slippage;

  if (exitPrice < 0) {

    return {

      valid: false,

      reason: 'INVALID_SLIPPAGE_MODEL'

    };

  }

  const grossPnL =

    (exitPrice - entryPrice) * quantity;

  return {

    valid: true,

    mode: 'HISTORICAL_SIMULATION',

    source: 'UPSTOX',

    instrumentKey: input.instrumentKey,

    side: input.side,

    entryPrice,

    exitPrice,

    quantity,

    entryAt: entry.timestamp,

    closedAt: exit.timestamp,

    grossPnL,

    charges,

    slippageCost: slippage * quantity * 2,

    netPnL: grossPnL - charges,

    actualTrade: false,

    fillModel: 'NEXT_AVAILABLE_BAR_OPEN',

    autoOrder: false

  };

}

// ==========================================
// CONSERVATIVE INTRABAR SL TARGET CHECK
// ==========================================

function v17EvaluateHistoricalExit(

  candle,

  side,

  stopLoss,

  target

) {

  if (

    candle?.source !== 'UPSTOX' ||

    !['BUY', 'SELL'].includes(side) ||

    ![candle.open, candle.high, candle.low,

      stopLoss, target].every(Number.isFinite)

  ) {

    return {

      valid: false,

      reason: 'HISTORICAL_EXIT_DATA_MISSING'

    };

  }

  const stopHit = side === 'BUY'

    ? candle.low <= stopLoss

    : candle.high >= stopLoss;

  const targetHit = side === 'BUY'

    ? candle.high >= target

    : candle.low <= target;

  if (stopHit) {

    return {

      valid: true,

      exitRequired: true,

      reason: 'STOP_LOSS',

      ambiguousBar: targetHit,

      modeledPrice: side === 'BUY'

        ? Math.min(candle.open, stopLoss)

        : Math.max(candle.open, stopLoss)

    };

  }

  if (targetHit) {

    return {

      valid: true,

      exitRequired: true,

      reason: 'TARGET',

      modeledPrice: target,

      ambiguousBar: false

    };

  }

  return {

    valid: true,

    exitRequired: false

  };

}

console.log('[HISTORICAL EXECUTION MODEL READY]');
console.log('[CHARGES AND SLIPPAGE MODEL READY]');
console.log('[AMBIGUOUS CANDLE SL FIRST PROTECTION]');
console.log('[NAKED SELL BACKTEST BLOCK READY]');

// ==========================================
// END OF PART 13B-3
// ==========================================
      
// ==========================================
// PART 13B-4 - WALK FORWARD SIGNAL REPLAY
// ==========================================

async function v17RunHistoricalSignalReplay(input) {

  const engine = V17_BACKTEST_ENGINE;

  if (

    engine.running ||

    typeof engine.strategy !== 'function' ||

    state.shuttingDown

  ) {

    return {

      valid: false,

      reason: 'BACKTEST_BUSY_OR_NOT_CONFIGURED'

    };

  }

  if (

    V17_SCAN_ENGINE.indexRunning ||

    V17_SCAN_ENGINE.stockRunning ||

    process.memoryUsage().rss / 1048576 >= 250

  ) {

    return {

      valid: false,

      reason: 'LIVE_SCANNER_PRIORITY'

    };

  }

  engine.running = true;

  try {

    const candles = await v17FetchBacktestCandles(

      input.instrumentKey,

      input.fromDate,

      input.toDate

    );

    if (

      candles.length <=

        engine.warmupCandles + 1

    ) {

      return {

        valid: false,

        reason: 'INSUFFICIENT_HISTORICAL_DATA'

      };

    }

    const candidates = [];

    let evaluated = 0;

    let waits = 0;

    let interrupted = false;

    for (

      let i = engine.warmupCandles;

      i < candles.length - 1;

      i++

    ) {

      if (

        state.shuttingDown ||

        V17_SCAN_ENGINE.indexRunning ||

        V17_SCAN_ENGINE.stockRunning ||

        process.memoryUsage().rss / 1048576 >= 300

      ) {

        interrupted = true;

        break;

      }

      const context =

        v17CreateBacktestContext(candles, i);

      const decision =

        await engine.strategy(context);

      evaluated++;

      if (

        decision?.valid !== true ||

        decision.criticalDataComplete !== true ||

        decision.directionConflict !== false ||

        decision.asOf !== context.asOf ||

        !['BULLISH', 'BEARISH']

          .includes(decision.direction) ||

        !Number.isFinite(decision.score) ||

        decision.score < 95 ||

        decision.score > 100

      ) {

        waits++;

        continue;

      }

      candidates.push({

        instrumentKey: input.instrumentKey,

        candleTime: context.candleTime,

        signalAsOf: context.asOf,

        direction: decision.direction,

        score: decision.score,

        actualTrade: false,

        mode: 'HISTORICAL_CANDIDATE'

      });

      if (

        candidates.length >= engine.maxTrades

      ) {

        interrupted = true;

        break;

      }

      if (i % 25 === 0) {

        await new Promise(resolve =>

          setImmediate(resolve)

        );

      }

    }

    const report = {

      valid: !interrupted,

      source: 'UPSTOX',

      mode: 'HISTORICAL_SIGNAL_REPLAY',

      instrumentKey: input.instrumentKey,

      fromDate: input.fromDate,

      toDate: input.toDate,

      evaluated,

      waits,

      candidateCount: candidates.length,

      candidates,

      interrupted,

      executionBacktestComplete: false,

      lookaheadAuditPassed: false,

      liveEntryApproved: false,

      completedAt: Date.now()

    };

    engine.lastReport = report;

    return report;

  } catch (error) {

    logError('V17_HISTORICAL_REPLAY', error);

    return {

      valid: false,

      reason: 'HISTORICAL_REPLAY_FAILED'

    };

  } finally {

    engine.running = false;

  }

}

console.log('[WALK FORWARD SIGNAL REPLAY READY]');
console.log('[LIVE SCANNER PRIORITY READY]');
console.log('[BACKTEST RAM PROTECTION READY]');
console.log('[HISTORICAL SIGNAL SEPARATION READY]');

// ==========================================
// END OF PART 13B-4
// ==========================================
        
// ==========================================
// PART 13B-5 - VALIDATION AND APPROVAL
// ==========================================

function v17RecordShadowObservation(input) {

  const engine = V17_HISTORY_ENGINE;

  if (

    !engine.ready ||

    input?.source !== 'UPSTOX' ||

    input.actualTrade !== false ||

    !Number.isFinite(input.candleTime) ||

    input.candleTime !== expectedCompletedCandle() ||

    !Number.isFinite(input.score) ||

    input.score < 95 ||

    input.score > 100 ||

    input.criticalDataComplete !== true ||

    !['BULLISH', 'BEARISH']

      .includes(input.direction)

  ) {

    return { valid: false };

  }

  const id = [

    input.instrumentKey,

    input.candleTime,

    input.direction

  ].join(':');

  if (engine.data.shadowRecords.some(

    row => row.id === id

  )) {

    return {

      valid: false,

      reason: 'DUPLICATE_SHADOW_OBSERVATION'

    };

  }

  if (

    engine.data.shadowRecords.length >=

      V17_HISTORY_CONFIG.MAX_SHADOW_RECORDS

  ) {

    return {

      valid: false,

      reason: 'SHADOW_ARCHIVE_REQUIRED'

    };

  }

  engine.data.shadowRecords.push({

    id,

    instrumentKey: input.instrumentKey,

    candleTime: input.candleTime,

    direction: input.direction,

    score: input.score,

    source: 'UPSTOX',

    status: 'OBSERVATION_PENDING',

    actualTrade: false,

    createdAt: Date.now()

  });

  return {

    valid: v17WriteHistorySnapshot(),

    liveEntryApproved: false

  };

}

// ==========================================
// BACKTEST VALIDATION CHECKLIST
// ==========================================

function v17ValidateHistoricalReport(report) {

  const checks = {

    source:

      report?.source === 'UPSTOX',

    tradeCount:

      Number.isInteger(report?.totalTrades) &&

      report.totalTrades >=

        V17_HISTORY_CONFIG.MIN_BACKTEST_TRADES,

    profitFactor:

      Number.isFinite(report?.profitFactor) &&

      report.profitFactor >=

        V17_HISTORY_CONFIG.MIN_PROFIT_FACTOR,

    drawdown:

      Number.isFinite(report?.maxDrawdownPercent) &&

      report.maxDrawdownPercent >= 0 &&

      report.maxDrawdownPercent <=

        V17_HISTORY_CONFIG.MAX_DRAWDOWN_PERCENT,

    charges:

      report?.chargesIncluded === true,

    slippage:

      report?.slippageIncluded === true,

    historicalOptions:

      report?.historicalOptionsVerified === true,

    execution:

      report?.executionBacktestComplete === true,

    lookahead:

      report?.lookaheadAuditPassed === true,

    outOfSample:

      report?.outOfSamplePassed === true,

    risk:

      report?.riskLimitsVerified === true

  };

  return {

    valid: Object.values(checks).every(Boolean),

    checks,

    failed: Object.keys(checks).filter(

      key => !checks[key]

    ),

    liveEntryApproved: false

  };

}

// ==========================================
// LIVE ENTRY SAFETY GATE
// ==========================================

function v17GetLiveEntryGate() {

  const engine = V17_HISTORY_ENGINE;

  const approval = engine.data.liveApproval;

  const checks = {

    storageReady: engine.ready,

    durableStorage:

      engine.durableStorageVerified === true,

    noStorageError: !engine.storageError,

    recovered: !engine.recoveryRequired,

    reconciled: !engine.reconciliationRequired,

    noOrphanHedges:

      !engine.data.orphanHedges.some(

        row => row.status === 'OPEN'

      ),

    capitalUnlocked:

      engine.data.capitalLocked === false &&

      V17_RISK_ENGINE.capitalLocked === false,

    backtestPassed:

      state.validation.backtestPassed === true,

    liveDataVerified:

      state.validation.liveDataVerified === true,

    approval:

      approval?.verified === true &&

      approval.date === istDate(),

    liveApproval:

      state.validation.liveApproved === true,

    shadowDisabled:

      state.validation.shadowMode === false,

    configLiveEntry:

      CONFIG.LIVE_ENTRY_ENABLED === true,

    manualOnly:

      CONFIG.MANUAL_TRADE_ONLY === true &&

      CONFIG.AUTO_ORDER === false,

    apiHealthy: !API_ENGINE.authFailed,

    memoryHealthy:

      process.memoryUsage().rss / 1048576 < 300

  };

  const failed = Object.keys(checks).filter(

    key => !checks[key]

  );

  return {

    valid: failed.length === 0,

    tradeEntryAllowed: failed.length === 0,

    failed,

    checks,

    autoOrder: false,

    manualTradeOnly: true

  };

}

console.log('[SHADOW OBSERVATION RECORDING READY]');
console.log('[BACKTEST VALIDATION CHECKLIST READY]');
console.log('[LIVE ENTRY SAFETY GATE READY]');
console.log('[LIVE ENTRY DISABLED UNTIL VALIDATED]');

// ==========================================
// END OF PART 13B-5
// ==========================================
  
// ==========================================
// PART 13B-6 - CAPITAL PROTECTION
// ==========================================

async function v17CheckCapitalUnlockEligibility(

  evidence

) {

  const engine = V17_HISTORY_ENGINE;

  if (

    !engine.ready ||

    !engine.adapters ||

    engine.recoveryRequired ||

    engine.storageError ||

    evidence?.manualReviewConfirmed !== true

  ) {

    return {

      valid: false,

      reason: 'MANUAL_RECONCILIATION_REQUIRED'

    };

  }

  try {

    const durable =

      await engine.adapters.verifyDurableStorage();

    const reconciled =

      await engine.adapters.verifyReconciliation(

        evidence

      );

    const risk =

      await engine.adapters.verifyCapitalUnlock(

        evidence

      );

    const live =

      await engine.adapters.verifyLiveData();

    engine.durableStorageVerified =

      durable === true;

    if (

      durable !== true ||

      reconciled !== true ||

      live !== true ||

      risk?.valid !== true ||

      risk.date !== istDate() ||

      risk.dailyLossLimitReached !== false ||

      risk.openPositionsReconciled !== true ||

      risk.reservationsReconciled !== true ||

      !Number.isFinite(risk.dailyLoss) ||

      risk.dailyLoss < 0 ||

      risk.dailyLoss >=

        V17_HISTORY_CONFIG.MAX_DAILY_LOSS ||

      !Number.isFinite(risk.reservedRisk) ||

      risk.reservedRisk < 0 ||

      risk.dailyLoss + risk.reservedRisk >=

        V17_HISTORY_CONFIG.MAX_DAILY_LOSS ||

      engine.data.orphanHedges.some(

        row => row.status === 'OPEN'

      )

    ) {

      v17HistoryLock('CAPITAL_UNLOCK_REJECTED');

      return {

        valid: false,

        reason: 'RISK_OR_RECONCILIATION_BLOCK'

      };

    }

    // Eligibility only. Never bypass Part 10 lock.

    return {

      valid: true,

      eligibleForManualUnlockReview: true,

      capitalUnlocked: false,

      liveEntryApproved: false

    };

  } catch (error) {

    v17HistoryLock('CAPITAL_REVIEW_FAILED');

    logError('V17_CAPITAL_REVIEW', error);

    return {

      valid: false,

      reason: 'CAPITAL_REVIEW_FAILED'

    };

  }

}

// ==========================================
// HISTORY DASHBOARD STATUS
// ==========================================

function getV17HistoryStatus() {

  const engine = V17_HISTORY_ENGINE;

  return {

    version: CONFIG.VERSION,

    storageReady: engine.ready,

    durableStorageVerified:

      engine.durableStorageVerified,

    recoveryRequired: engine.recoveryRequired,

    reconciliationRequired:

      engine.reconciliationRequired,

    storageError: engine.storageError,

    revision: engine.revision,

    lastSavedAt: engine.lastSavedAt,

    activeTrades: engine.data.activeTrades.length,

    closedTrades: engine.data.closedTrades.length,

    reservations: engine.data.reservations.length,

    orphanHedges: engine.data.orphanHedges

      .filter(row => row.status === 'OPEN').length,

    shadowObservations:

      engine.data.shadowRecords.length,

    backtestReports:

      engine.data.backtestReports.length,

    performance: v17CalculatePerformance(

      engine.data.closedTrades

    ),

    capitalLocked: engine.data.capitalLocked,

    liveEntryGate: v17GetLiveEntryGate(),

    backtestRunning:

      V17_BACKTEST_ENGINE.running,

    ramMB: Math.round(

      process.memoryUsage().rss / 1048576

    ),

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ==========================================
// SAFE HISTORY STARTUP
// ==========================================

async function startV17HistoryEngine() {

  const result = v17LoadPersistentHistory();

  if (!result.valid) return false;

  if (!V17_HISTORY_ENGINE.adapters) {

    v17HistoryLock('HISTORY_ADAPTERS_PENDING');

    return false;

  }

  const restored =

    await v17RestorePersistentRiskState();

  if (!restored) return false;

  console.log('[V17 HISTORY ENGINE STARTED]');

  return true;

}

function stopV17HistoryEngine() {

  if (!V17_HISTORY_ENGINE.ready) return false;

  const saved = v17PersistRiskLedger(

    'SAFE_SHUTDOWN'

  );

  console.log(

    '[V17 HISTORY SHUTDOWN]',

    saved ? 'SAVED' : 'SAVE_FAILED'

  );

  return saved;

}

// ==========================================
// PART 13 FINAL CONFIGURATION LOGS
// ==========================================

console.log('================================');

console.log('[V17 PERSISTENT HISTORY LOADED]');
console.log('[ACTUAL MANUAL TRADE HISTORY READY]');
console.log('[RESTART RECOVERY READY]');
console.log('[PERSISTENT RISK LEDGER READY]');
console.log('[CLOSED TRADE RECONCILIATION READY]');
console.log('[RESERVATION VALIDATION READY]');
console.log('[ORPHAN HEDGE TRACKING READY]');
console.log('[CAPITAL UNLOCK VALIDATOR READY]');

console.log('[DAILY PROFIT LOSS READY]');
console.log('[WIN RATE READY]');
console.log('[PROFIT FACTOR READY]');
console.log('[MAXIMUM DRAWDOWN READY]');

console.log('[MFE MAE TRACKING READY]');
console.log('[5 MIN PERFORMANCE READY]');
console.log('[10 MIN PERFORMANCE READY]');
console.log('[15 MIN PERFORMANCE READY]');
console.log('[30 MIN PERFORMANCE READY]');
console.log('[60 MIN PERFORMANCE READY]');

console.log('[HISTORICAL SIGNAL REPLAY READY]');
console.log('[AS OF CANDLE PROTECTION READY]');
console.log('[CHARGES SLIPPAGE MODEL READY]');
console.log('[SHADOW VALIDATION HOOK READY]');
console.log('[LIVE ENTRY SAFETY GATE READY]');

console.log('[CAPITAL 120000]');
console.log('[PER TRADE RISK 1200]');
console.log('[DAILY MAX LOSS 2400]');
console.log('[RAM TARGET 250 MB]');

console.log('[LIVE UPSTOX DATA ONLY]');
console.log('[NO SYNTHETIC MARKET DATA]');
console.log('[AUTO HEDGE SELECTION DISABLED]');
console.log('[AUTO MARGIN VERIFICATION DISABLED]');
console.log('[AUTO ORDER DISABLED]');
console.log('[MANUAL TRADE ONLY]');

console.log('[DURABLE STORAGE VERIFICATION PENDING]');
console.log('[RISK ADAPTER INTEGRATION PENDING]');
console.log('[FULL BACKTEST VALIDATION PENDING]');
console.log('[LIVE ENTRY DISABLED]');
console.log('[SERVER STARTUP INTEGRATION PENDING]');

console.log('================================');

// ==========================================
// END OF PART 13B-6
// ==========================================
      
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 14A-1 - HTTP SERVER CONFIGURATION
// ==========================================

const V17_HTTP_CONFIG = Object.freeze({

  PORT: CONFIG.PORT,

  HOST: '0.0.0.0',

  MAX_BODY_BYTES: 16384,

  MAX_RESPONSE_BYTES: 2097152,

  REQUEST_TIMEOUT_MS: 15000,

  HEADERS_TIMEOUT_MS: 10000,

  KEEP_ALIVE_TIMEOUT_MS: 5000,

  MAX_CONNECTIONS: 100,

  RATE_LIMIT_WINDOW_MS: 60000,

  READ_REQUEST_LIMIT: 180,

  WRITE_REQUEST_LIMIT: 15,

  MAX_RATE_LIMIT_CLIENTS: 1000,

  DASHBOARD_REFRESH_MS: 1000,

  DASHBOARD_CACHE_MS: 1000,

  API_SECURITY: true,

  CORS_PROTECTION: true,

  OLD_DASHBOARD_COMPATIBILITY: true,

  AUTO_ORDER: false,

  MANUAL_TRADE_ONLY: true

});

const V17_HTTP_ENGINE = {

  server: null,

  running: false,

  startedAt: null,

  requests: 0,

  rejectedRequests: 0,

  errors: 0,

  rateLimits: new Map(),

  dashboardCache: null,

  dashboardCacheTime: 0,

  dashboardPending: null,

  mutationRunning: false,

  adapters: {

    indexPrices: null,

    optionDetails: null,

    conditions: null,

    riskLedger: null,

    activeTrades: null,

    manualHedge: null,

    manualEntry: null,

    manualExit: null

  }

};

function v17RegisterHTTPAdapters(adapters) {

  const names = Object.keys(

    V17_HTTP_ENGINE.adapters

  );

  if (names.some(name =>

    typeof adapters?.[name] !== 'function'

  )) {

    return {

      valid: false,

      reason: 'HTTP_ADAPTERS_MISSING'

    };

  }

  V17_HTTP_ENGINE.adapters = {

    ...adapters

  };

  return { valid: true };

}

function v17HTTPAdaptersReady() {

  return Object.values(

    V17_HTTP_ENGINE.adapters

  ).every(handler =>

    typeof handler === 'function'

  );

}

console.log('[V17 HTTP CONFIG LOADED]');
console.log('[API SECURITY READY]');
console.log('[CORS PROTECTION READY]');
console.log('[ONE SECOND DASHBOARD READY]');
console.log('[AUTO ORDER DISABLED]');

// ==========================================
// END OF PART 14A-1
// ==========================================
                 
// ==========================================
// PART 14A-2 - API SECURITY ENGINE
// ==========================================

function v17SetSecurityHeaders(res) {

  res.setHeader(

    'X-Content-Type-Options', 'nosniff'

  );

  res.setHeader(

    'X-Frame-Options', 'DENY'

  );

  res.setHeader(

    'Referrer-Policy', 'no-referrer'

  );

  res.setHeader(

    'Cache-Control', 'no-store'

  );

  res.setHeader(

    'Permissions-Policy',

    'camera=(), microphone=(), geolocation=()'

  );

  res.setHeader(

    'Content-Security-Policy',

    "default-src 'self'; " +

    "script-src 'self'; " +

    "style-src 'self' 'unsafe-inline'; " +

    "connect-src 'self'; " +

    "frame-ancestors 'none'; " +

    "object-src 'none'; base-uri 'none'"

  );

}

function v17ValidateAPIKey(req) {

  if (

    typeof SERVER_API_KEY !== 'string' ||

    SERVER_API_KEY.length < 16

  ) return false;

  const key = req.headers['x-api-key'];

  if (

    typeof key !== 'string' ||

    key.length > 512

  ) return false;

  return secureCompare(

    key,

    SERVER_API_KEY

  );

}

// ==========================================
// CORS VALIDATION
// ==========================================

function v17ApplyCORS(req, res) {

  const origin = req.headers.origin;

  if (!origin) return true;

  const publicOrigin =

    process.env.PUBLIC_ORIGIN ||

    process.env.RENDER_EXTERNAL_URL ||

    '';

  if (

    origin !== publicOrigin &&

    !ALLOWED_ORIGINS.has(origin)

  ) {

    return false;

  }

  res.setHeader(

    'Access-Control-Allow-Origin',

    origin

  );

  res.setHeader('Vary', 'Origin');

  res.setHeader(

    'Access-Control-Allow-Methods',

    'GET, POST, OPTIONS'

  );

  res.setHeader(

    'Access-Control-Allow-Headers',

    'Content-Type, X-API-Key'

  );

  res.setHeader(

    'Access-Control-Max-Age', '600'

  );

  return true;

}

// ==========================================
// BOUNDED RATE LIMIT CACHE
// ==========================================

function v17CheckHTTPRateLimit(req) {

  const engine = V17_HTTP_ENGINE;

  const now = Date.now();

  const method = req.method;

  const category = method === 'GET'

    ? 'READ'

    : 'WRITE';

  const address =

    req.socket.remoteAddress || 'UNKNOWN';

  const key = address + ':' + category;

  const limit = category === 'READ'

    ? V17_HTTP_CONFIG.READ_REQUEST_LIMIT

    : V17_HTTP_CONFIG.WRITE_REQUEST_LIMIT;

  for (const [id, record] of

    engine.rateLimits

  ) {

    if (now >= record.expiresAt) {

      engine.rateLimits.delete(id);

    }

  }

  let record = engine.rateLimits.get(key);

  if (!record) {

    if (

      engine.rateLimits.size >=

      V17_HTTP_CONFIG.MAX_RATE_LIMIT_CLIENTS

    ) return false;

    record = {

      count: 0,

      expiresAt: now +

        V17_HTTP_CONFIG.RATE_LIMIT_WINDOW_MS

    };

    engine.rateLimits.set(key, record);

  }

  record.count++;

  return record.count <= limit;

}

console.log('[API KEY VALIDATION READY]');
console.log('[STRICT CORS READY]');
console.log('[HTTP RATE LIMIT READY]');
console.log('[SECURITY HEADERS READY]');

// ==========================================
// END OF PART 14A-2
// ==========================================

// ==========================================
// PART 14A-3 - SAFE HTTP DATA ENGINE
// ==========================================

function v17HTTPError(status, message) {

  const error = new Error(message);

  error.httpStatus = status;

  return error;

}

function v17SendJSON(res, status, data) {

  if (

    res.writableEnded ||

    res.destroyed

  ) return;

  let content;

  try {

    content = JSON.stringify(data);

    if (

      Buffer.byteLength(content) >

      V17_HTTP_CONFIG.MAX_RESPONSE_BYTES

    ) {

      status = 503;

      content = JSON.stringify({

        valid: false,

        reason: 'RESPONSE_SIZE_LIMIT'

      });

    }

  } catch {

    status = 500;

    content = JSON.stringify({

      valid: false,

      reason: 'JSON_SERIALIZATION_FAILED'

    });

  }

  res.writeHead(status, {

    'Content-Type':

      'application/json; charset=utf-8',

    'Content-Length':

      Buffer.byteLength(content)

  });

  res.end(content);

}

// ==========================================
// REQUEST BODY VALIDATION
// ==========================================

async function v17ReadJSONBody(req) {

  const contentType = String(

    req.headers['content-type'] || ''

  ).split(';')[0].trim().toLowerCase();

  if (contentType !== 'application/json') {

    throw v17HTTPError(

      415, 'JSON_CONTENT_TYPE_REQUIRED'

    );

  }

  const declared = Number(

    req.headers['content-length'] || 0

  );

  if (

    declared >

    V17_HTTP_CONFIG.MAX_BODY_BYTES

  ) {

    throw v17HTTPError(

      413, 'REQUEST_BODY_TOO_LARGE'

    );

  }

  const chunks = [];

  let bytes = 0;

  for await (const chunk of req) {

    bytes += chunk.length;

    if (

      bytes >

      V17_HTTP_CONFIG.MAX_BODY_BYTES

    ) {

      throw v17HTTPError(

        413, 'REQUEST_BODY_TOO_LARGE'

      );

    }

    chunks.push(chunk);

  }

  let body;

  try {

    body = JSON.parse(

      Buffer.concat(chunks).toString('utf8')

    );

  } catch {

    throw v17HTTPError(

      400, 'INVALID_JSON_BODY'

    );

  }

  if (

    !body ||

    typeof body !== 'object' ||

    Array.isArray(body)

  ) {

    throw v17HTTPError(

      400, 'INVALID_REQUEST_OBJECT'

    );

  }

  return body;

}

function v17HTTPWait(reason) {

  return {

    valid: false,

    status: 'WAIT',

    signal: 'WAIT',

    reason,

    tradeEntryAllowed: false,

    autoOrder: false,

    manualTradeOnly: true

  };

}

console.log('[SAFE JSON REQUEST READY]');
console.log('[REQUEST SIZE PROTECTION READY]');
console.log('[RESPONSE SIZE PROTECTION READY]');

// ==========================================
// END OF PART 14A-3
// ==========================================

// ==========================================
// PART 14A-4 - LIVE DASHBOARD ENGINE
// ==========================================

async function v17ReadHTTPAdapter(name, input) {

  const handler =

    V17_HTTP_ENGINE.adapters[name];

  if (typeof handler !== 'function') {

    return v17HTTPWait(

      'ADAPTER_NOT_CONNECTED_' + name

    );

  }

  return await handler(input);

}

function v17NormalizeDashboardIndex(

  symbol,

  quote

) {

  const timestamp = safeNumber(

    quote?.timestamp

  );

  const price = safeNumber(

    quote?.ltp

  );

  const previousClose = safeNumber(

    quote?.previousClose

  );

  const now = Date.now();

  const fresh =

    quote?.source === 'UPSTOX' &&

    quote?.symbol === symbol &&

    timestamp !== null &&

    timestamp <= now &&

    now - timestamp <=

      CONFIG.QUOTE_MAX_AGE_MS &&

    price !== null && price > 0;

  const change =

    fresh &&

    previousClose !== null &&

    previousClose > 0

      ? price - previousClose

      : null;

  return {

    symbol,

    source: 'UPSTOX',

    status: fresh ? 'LIVE' : 'WAIT',

    ltp: fresh ? price : null,

    changePoints: change,

    changePercent: change !== null

      ? change / previousClose * 100

      : null,

    timestamp,

    stale: !fresh

  };

}

// ==========================================
// COMPLETE DASHBOARD SNAPSHOT
// ==========================================

async function v17BuildDashboardSnapshot() {

  const scanner = getV17ScannerStatus();

  const history = getV17HistoryStatus();

  const quotes = await v17ReadHTTPAdapter(

    'indexPrices'

  );

  const indexes = INDEX_NAMES.map(symbol => {

    const quote = Array.isArray(quotes)

      ? quotes.find(row =>

          row.symbol === symbol

        )

      : null;

    const price =

      v17NormalizeDashboardIndex(

        symbol, quote

      );

    const result = scanner.indexes.find(

      row => row.symbol === symbol

    );

    const validScore =

      result?.valid === true &&

      result.stale === false;

    return {

      ...price,

      bullishScore: validScore

        ? result.bullishScore

        : null,

      bearishScore: validScore

        ? result.bearishScore

        : null,

      quality: validScore

        ? result.quality

        : 'WAIT',

      direction: validScore

        ? result.direction

        : 'WAIT',

      signal: 'WAIT',

      tradeEntryAllowed: false

    };

  });

  return {

    valid: true,

    version: CONFIG.VERSION,

    source: 'UPSTOX',

    indexes,

    stockRanking: {

      bullish: scanner.bullishRanking,

      bearish: scanner.bearishRanking

    },

    scanner: {

      running: scanner.running,

      phase: scanner.phase,

      progress: scanner.progress,

      dailyJobs: scanner.dailyJobs,

      lastCompletedScan:

        scanner.lastCompletedScan

    },

    risk: await v17ReadHTTPAdapter(

      'riskLedger'

    ),

    activeTrades: await v17ReadHTTPAdapter(

      'activeTrades'

    ),

    history,

    ramMB: Math.round(

      process.memoryUsage().rss / 1048576

    ),

    ramTargetMB: 250,

    websocketConnected:

      state.websocket.connected === true,

    refreshMs: 1000,

    autoOrder: false,

    manualTradeOnly: true,

    updatedAt: Date.now()

  };

}

// ==========================================
// ONE SECOND SHARED DASHBOARD CACHE
// ==========================================

async function getV17DashboardSnapshot() {

  const engine = V17_HTTP_ENGINE;

  if (

    engine.dashboardCache &&

    Date.now() - engine.dashboardCacheTime <

      V17_HTTP_CONFIG.DASHBOARD_CACHE_MS

  ) {

    return engine.dashboardCache;

  }

  if (engine.dashboardPending) {

    return engine.dashboardPending;

  }

  engine.dashboardPending =

    v17BuildDashboardSnapshot()

      .then(snapshot => {

        engine.dashboardCache = snapshot;

        engine.dashboardCacheTime = Date.now();

        return snapshot;

      })

      .finally(() => {

        engine.dashboardPending = null;

      });

  return engine.dashboardPending;

}

function v17InvalidateDashboardCache() {

  V17_HTTP_ENGINE.dashboardCache = null;

  V17_HTTP_ENGINE.dashboardCacheTime = 0;

}

console.log('[FOUR INDEX DASHBOARD READY]');
console.log('[100 POINT SCORE DISPLAY READY]');
console.log('[FNO RANKING DISPLAY READY]');
console.log('[SHARED DASHBOARD CACHE READY]');

// ==========================================
// END OF PART 14A-4
// ==========================================

// ==========================================
// PART 14B-1 - READ API ROUTES
// ==========================================

async function v17HandleReadAPI(

  pathname,

  url

) {

  switch (pathname) {

    case '/api/dashboard':

      return await getV17DashboardSnapshot();

    case '/api/index-prices':

      return {

        source: 'UPSTOX',

        indexes: (

          await getV17DashboardSnapshot()

        ).indexes

      };

    case '/api/status':

      return getV17ScannerStatus();

    case '/api/bullish':

      return {

        source: 'UPSTOX',

        candidates:

          getV17ScannerRankings().bullish

      };

    case '/api/bearish':

      return {

        source: 'UPSTOX',

        candidates:

          getV17ScannerRankings().bearish

      };

    case '/api/conditions': {

      const symbol = String(

        url.searchParams.get('symbol') || ''

      ).toUpperCase();

      if (

        !/^[A-Z0-9&._-]{1,40}$/.test(symbol)

      ) {

        throw v17HTTPError(

          400, 'INVALID_SYMBOL'

        );

      }

      return await v17ReadHTTPAdapter(

        'conditions',

        { symbol }

      );

    }

    case '/api/options': {

      const symbol = String(

        url.searchParams.get('symbol') || ''

      ).toUpperCase();

      if (

        !/^[A-Z0-9&._-]{1,40}$/.test(symbol)

      ) {

        throw v17HTTPError(

          400, 'INVALID_SYMBOL'

        );

      }

      return await v17ReadHTTPAdapter(

        'optionDetails',

        { symbol }

      );

    }

    case '/api/risk':

      return await v17ReadHTTPAdapter(

        'riskLedger'

      );

    case '/api/trades':

      return await v17ReadHTTPAdapter(

        'activeTrades'

      );

    case '/api/history':

      return {

        status: getV17HistoryStatus(),

        closedTrades:

          V17_HISTORY_ENGINE.data.closedTrades

            .slice(-100)

      };

    case '/api/backtest': {

      const report =

        V17_BACKTEST_ENGINE.lastReport;

      return {

        running: V17_BACKTEST_ENGINE.running,

        lastReport: report

          ? {

              valid: report.valid,

              mode: report.mode,

              evaluated: report.evaluated,

              candidateCount:

                report.candidateCount,

              executionBacktestComplete:

                report.executionBacktestComplete,

              completedAt: report.completedAt

            }

          : null,

        liveEntryGate: v17GetLiveEntryGate()

      };

    }

    case '/api/errors':

      return {

        errors: state.errors.slice(0, 50)

          .map(row => ({

            engine: String(row.engine || '')

              .slice(0, 100),

            timestamp: row.timestamp || null,

            status: 'ERROR_RECORDED'

          }))

      };

    case '/api/signals':

      return {

        ...getV17ScannerRankings(),

        tradeEntryAllowed: false,

        candidateOnly: true

      };

    default:

      throw v17HTTPError(

        404, 'API_ROUTE_NOT_FOUND'

      );

  }

}

console.log('[DASHBOARD READ API READY]');
console.log('[OPTION DETAILS API READY]');
console.log('[RISK LEDGER API READY]');
console.log('[HISTORY API READY]');
console.log('[BACKTEST STATUS API READY]');

// ==========================================
// END OF PART 14B-1
// ==========================================
      
// ==========================================
// PART 14B-2 - MANUAL TRADE WRITE API
// ==========================================

async function v17HandleWriteAPI(

  pathname,

  body

) {

  const engine = V17_HTTP_ENGINE;

  if (engine.mutationRunning) {

    throw v17HTTPError(

      409, 'MANUAL_REQUEST_ALREADY_RUNNING'

    );

  }

  if (state.shuttingDown) {

    throw v17HTTPError(

      503, 'SERVER_SHUTTING_DOWN'

    );

  }

  if (

    CONFIG.AUTO_ORDER !== false ||

    CONFIG.MANUAL_TRADE_ONLY !== true

  ) {

    throw v17HTTPError(

      503, 'MANUAL_MODE_REQUIRED'

    );

  }

  engine.mutationRunning = true;

  try {

    switch (pathname) {

      case '/api/scan':

        return await v17RequestManualScan(

          body.marketType || 'ALL'

        );

      case '/api/manual/hedge':

        return await v17ReadHTTPAdapter(

          'manualHedge',

          body

        );

      case '/api/manual/entry': {

        // This route records an actual fill.

        // It must never place a broker order.

        if (

          body.actualFillConfirmed !== true ||

          typeof body.executionId !== 'string' ||

          !body.executionId.trim()

        ) {

          throw v17HTTPError(

            400, 'ACTUAL_FILL_DETAILS_REQUIRED'

          );

        }

        const result =

          await v17ReadHTTPAdapter(

            'manualEntry',

            body

          );

        if (result?.valid !== true) {

          v17HistoryLock(

            'ACTUAL_ENTRY_RECONCILIATION_REQUIRED'

          );

          return result;

        }

        if (!v17PersistRiskLedger(

          'ACTUAL_MANUAL_ENTRY'

        )) {

          return {

            valid: false,

            reason: 'ENTRY_PERSISTENCE_FAILED',

            reconciliationRequired: true,

            capitalLocked: true

          };

        }

        return result;

      }

      case '/api/manual/exit': {

        if (

          body.actualFillConfirmed !== true ||

          typeof body.tradeId !== 'string' ||

          typeof body.executionId !== 'string' ||

          !body.executionId.trim()

        ) {

          throw v17HTTPError(

            400, 'ACTUAL_EXIT_DETAILS_REQUIRED'

          );

        }

        const result =

          await v17ReadHTTPAdapter(

            'manualExit',

            body

          );

        if (result?.valid !== true) {

          v17HistoryLock(

            'ACTUAL_EXIT_RECONCILIATION_REQUIRED'

          );

          return result;

        }

        if (!v17PersistRiskLedger(

          'ACTUAL_MANUAL_EXIT'

        )) {

          return {

            valid: false,

            reason: 'EXIT_PERSISTENCE_FAILED',

            reconciliationRequired: true,

            capitalLocked: true

          };

        }

        return result;

      }

      default:

        throw v17HTTPError(

          404, 'WRITE_ROUTE_NOT_FOUND'

        );

    }

  } finally {

    engine.mutationRunning = false;

    v17InvalidateDashboardCache();

  }

}

console.log('[MANUAL HEDGE API READY]');
console.log('[ACTUAL ENTRY RECORDING API READY]');
console.log('[ACTUAL EXIT RECORDING API READY]');
console.log('[PERSISTENT RISK SAVE HOOK READY]');
console.log('[NO BROKER ORDER EXECUTION]');

// ==========================================
// END OF PART 14B-2
// ==========================================
       
// ==========================================
// PART 14B-3 - MAIN HTTP ROUTER
// ==========================================

async function v17HTTPRequestHandler(req, res) {

  const engine = V17_HTTP_ENGINE;

  engine.requests++;

  v17SetSecurityHeaders(res);

  try {

    const url = new URL(

      req.url,

      'http://localhost'

    );

    const pathname = url.pathname;

    if (!v17ApplyCORS(req, res)) {

      engine.rejectedRequests++;

      return v17SendJSON(res, 403, {

        valid: false,

        reason: 'ORIGIN_NOT_ALLOWED'

      });

    }

    // Public health check.

    if (

      req.method === 'GET' &&

      pathname === '/health'

    ) {

      return v17SendJSON(

        res,

        state.shuttingDown ? 503 : 200,

        {

          status: state.shuttingDown

            ? 'STOPPING'

            : 'ALIVE',

          ready: state.ready === true,

          version: CONFIG.VERSION

        }

      );

    }

    if (req.method === 'OPTIONS') {

      res.writeHead(204);

      return res.end();

    }

    if (

      req.method === 'GET' &&

      ['/', '/index.html', '/v17-dashboard.js']

        .includes(pathname)

    ) {

      return v17ServeDashboardFile(

        pathname, res

      );

    }

    if (!pathname.startsWith('/api/')) {

      return v17SendJSON(res, 404, {

        valid: false,

        reason: 'NOT_FOUND'

      });

    }

    if (!v17CheckHTTPRateLimit(req)) {

      res.setHeader('Retry-After', '60');

      return v17SendJSON(res, 429, {

        valid: false,

        reason: 'HTTP_RATE_LIMIT'

      });

    }

    if (!v17ValidateAPIKey(req)) {

      engine.rejectedRequests++;

      return v17SendJSON(res, 401, {

        valid: false,

        reason: 'API_AUTH_REQUIRED'

      });

    }

    if (req.method === 'GET') {

      const result = await v17HandleReadAPI(

        pathname, url

      );

      return v17SendJSON(res, 200, result);

    }

    if (req.method === 'POST') {

      const body = await v17ReadJSONBody(req);

      const result = await v17HandleWriteAPI(

        pathname, body

      );

      return v17SendJSON(

        res,

        result?.valid === false ? 409 : 200,

        result

      );

    }

    res.setHeader('Allow', 'GET, POST, OPTIONS');

    return v17SendJSON(res, 405, {

      valid: false,

      reason: 'METHOD_NOT_ALLOWED'

    });

  } catch (error) {

    engine.errors++;

    logError('V17_HTTP_ROUTER', error);

    const status =

      Number.isInteger(error.httpStatus)

        ? error.httpStatus

        : 500;

    return v17SendJSON(res, status, {

      valid: false,

      reason: status === 500

        ? 'INTERNAL_SERVER_ERROR'

        : error.message

    });

  }

}

console.log('[MAIN HTTP ROUTER READY]');
console.log('[PUBLIC HEALTH CHECK READY]');
console.log('[PRIVATE API AUTHENTICATION READY]');

// ==========================================
// END OF PART 14B-3
// ==========================================
    
// ==========================================
// PART 14B-4 - STATIC DASHBOARD SERVER
// ==========================================

function v17ServeDashboardFile(pathname, res) {

  const files = {

    '/': {

      name: 'index.html',

      type: 'text/html; charset=utf-8'

    },

    '/index.html': {

      name: 'index.html',

      type: 'text/html; charset=utf-8'

    },

    '/v17-dashboard.js': {

      name: 'v17-dashboard.js',

      type: 'application/javascript; charset=utf-8'

    }

  };

  const target = files[pathname];

  if (!target) {

    return v17SendJSON(res, 404, {

      valid: false,

      reason: 'FILE_NOT_FOUND'

    });

  }

  const file = path.join(

    __dirname,

    target.name

  );

  fs.stat(file, (error, info) => {

    if (

      error ||

      !info.isFile() ||

      info.size > 2097152

    ) {

      return v17SendJSON(res, 404, {

        valid: false,

        reason: 'DASHBOARD_FILE_UNAVAILABLE'

      });

    }

    if (res.destroyed) return;

    const stream = fs.createReadStream(file);

    stream.once('error', () => {

      res.destroy();

    });

    res.once('close', () => {

      stream.destroy();

    });

    res.writeHead(200, {

      'Content-Type': target.type,

      'Content-Length': info.size

    });

    stream.pipe(res);

  });

}

// ==========================================
// HTTP SERVER STATUS
// ==========================================

function getV17HTTPStatus() {

  return {

    running: V17_HTTP_ENGINE.running,

    port: V17_HTTP_CONFIG.PORT,

    requests: V17_HTTP_ENGINE.requests,

    rejectedRequests:

      V17_HTTP_ENGINE.rejectedRequests,

    errors: V17_HTTP_ENGINE.errors,

    adaptersReady: v17HTTPAdaptersReady(),

    startedAt: V17_HTTP_ENGINE.startedAt,

    apiSecurity: true,

    corsProtection: true,

    autoOrder: false,

    manualTradeOnly: true

  };

}

console.log('[DASHBOARD FILE SERVER READY]');
console.log('[STATIC FILE ALLOWLIST READY]');
console.log('[HTTP STATUS READY]');

// ==========================================
// END OF PART 14B-4
// ==========================================

// ==========================================
// PART 14B-5 - HTTP SERVER LIFECYCLE
// ==========================================

async function startV17HTTPServer() {

  const engine = V17_HTTP_ENGINE;

  if (engine.server || engine.running) {

    return false;

  }

  if (

    typeof SERVER_API_KEY !== 'string' ||

    SERVER_API_KEY.length < 16

  ) {

    throw new Error(

      'SECURE_API_KEY_REQUIRED'

    );

  }

  const server = http.createServer({

    requestTimeout:

      V17_HTTP_CONFIG.REQUEST_TIMEOUT_MS,

    headersTimeout:

      V17_HTTP_CONFIG.HEADERS_TIMEOUT_MS,

    keepAliveTimeout:

      V17_HTTP_CONFIG.KEEP_ALIVE_TIMEOUT_MS,

    maxHeaderSize: 8192

  }, (req, res) => {

    void v17HTTPRequestHandler(req, res)

      .catch(error => {

        logError('V17_HTTP_REQUEST', error);

        if (!res.headersSent) {

          v17SendJSON(res, 500, {

            valid: false,

            reason: 'REQUEST_FAILED'

          });

        } else {

          res.destroy();

        }

      });

  });

  server.maxConnections =

    V17_HTTP_CONFIG.MAX_CONNECTIONS;

  engine.server = server;

  try {

    await new Promise((resolve, reject) => {

      server.once('error', reject);

      server.listen(

        V17_HTTP_CONFIG.PORT,

        V17_HTTP_CONFIG.HOST,

        () => {

          server.removeListener('error', reject);

          resolve();

        }

      );

    });

  } catch (error) {

    engine.server = null;

    throw error;

  }

  server.on('error', error => {

    logError('V17_HTTP_SERVER', error);

  });

  engine.running = true;

  engine.startedAt = Date.now();

  console.log(

    '[V17 HTTP SERVER STARTED]',

    V17_HTTP_CONFIG.PORT

  );

  return true;

}

// ==========================================
// SAFE HTTP SERVER SHUTDOWN
// ==========================================

async function stopV17HTTPServer() {

  const engine = V17_HTTP_ENGINE;

  if (!engine.server) return true;

  const server = engine.server;

  engine.running = false;

  await new Promise(resolve => {

    const timer = setTimeout(() => {

      server.closeAllConnections?.();

    }, 10000);

    timer.unref?.();

    server.close(() => {

      clearTimeout(timer);

      resolve();

    });

    server.closeIdleConnections?.();

  });

  engine.server = null;

  engine.dashboardCache = null;

  engine.rateLimits.clear();

  console.log('[V17 HTTP SERVER STOPPED]');

  return true;

}

// ==========================================
// PART 14 FINAL CONFIGURATION LOGS
// ==========================================

console.log('================================');

console.log('[V17 DASHBOARD API LOADED]');
console.log('[HTTP SERVER CONFIG READY]');
console.log('[HEALTH CHECK READY]');
console.log('[API SECURITY READY]');
console.log('[CORS PROTECTION READY]');
console.log('[HTTP RATE LIMIT READY]');
console.log('[REQUEST SIZE PROTECTION READY]');

console.log('[NIFTY DASHBOARD READY]');
console.log('[BANKNIFTY DASHBOARD READY]');
console.log('[SENSEX DASHBOARD READY]');
console.log('[FINNIFTY DASHBOARD READY]');

console.log('[NSE FNO RANKING API READY]');
console.log('[100 POINT CONDITIONS API READY]');
console.log('[OPTION DETAILS API HOOK READY]');
console.log('[MANUAL HEDGE API HOOK READY]');
console.log('[ACTUAL ENTRY API HOOK READY]');
console.log('[ACTUAL EXIT API HOOK READY]');

console.log('[RISK LEDGER API READY]');
console.log('[HISTORY API READY]');
console.log('[BACKTEST STATUS API READY]');
console.log('[MANUAL SCAN API READY]');
console.log('[ERROR LOG API READY]');

console.log('[ONE SECOND DASHBOARD CACHE READY]');
console.log('[RAM TARGET 250 MB]');
console.log('[LIVE UPSTOX DATA ONLY]');
console.log('[MISSING DATA = WAIT]');

console.log('[CASH STOCK SCANNER DISABLED]');
console.log('[MIDCPNIFTY DISABLED]');
console.log('[AUTO HEDGE SELECTION DISABLED]');
console.log('[AUTO MARGIN VERIFICATION DISABLED]');
console.log('[AUTO ORDER DISABLED]');
console.log('[MANUAL TRADE ONLY]');

console.log('[HTTP ADAPTER INTEGRATION PENDING]');
console.log('[DASHBOARD FRONTEND INTEGRATION PENDING]');
console.log('[FINAL SERVER STARTUP PENDING]');

console.log('================================');

// ==========================================
// END OF PART 14B-5
// ==========================================


// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15A-1 - FINAL PREFLIGHT VALIDATION
// ==========================================

function v17FinalPreflight() {

  const errors = [];

  if (CONFIG.VERSION !== 'SMART_TRADE_INDIA_V17_PRO') {
    errors.push('INVALID_VERSION');
  }

  if (CONFIG.DATA_SOURCE !== 'UPSTOX') {
    errors.push('INVALID_DATA_SOURCE');
  }

  if (CONFIG.AUTO_ORDER !== false) {
    errors.push('AUTO_ORDER_MUST_BE_DISABLED');
  }

  if (CONFIG.MANUAL_TRADE_ONLY !== true) {
    errors.push('MANUAL_MODE_REQUIRED');
  }

  if (CONFIG.AUTO_HEDGE_SELECTION !== false) {
    errors.push('AUTO_HEDGE_MUST_BE_DISABLED');
  }

  if (CONFIG.AUTO_MARGIN_VERIFICATION !== false) {
    errors.push('AUTO_MARGIN_MUST_BE_DISABLED');
  }

  if (!process.env.UPSTOX_ACCESS_TOKEN) {
    errors.push('UPSTOX_TOKEN_MISSING');
  }

  if ((process.env.SCANNER_API_KEY || '').length < 16) {
    errors.push('SECURE_API_KEY_REQUIRED');
  }

  const requiredFiles = [

    'package.json',

    'index.html',

    'v17-dashboard.js',

    'MarketDataFeedV3.proto'

  ];

  for (const filename of requiredFiles) {

    const file = path.join(__dirname, filename);

    if (!fs.existsSync(file)) {

      errors.push('MISSING_FILE: ' + filename);

    } else if (fs.statSync(file).size === 0) {

      errors.push('EMPTY_FILE: ' + filename);

    }

  }

  if (typeof startV17HTTPServer !== 'function') {

    errors.push('HTTP_STARTUP_MISSING');

  }

  if (typeof stopV17HTTPServer !== 'function') {

    errors.push('HTTP_SHUTDOWN_MISSING');

  }

  if (typeof loadInstruments !== 'function') {

    errors.push('INSTRUMENT_ENGINE_MISSING');

  }

  if (typeof startMemoryMonitor !== 'function') {

    errors.push('MEMORY_ENGINE_MISSING');

  }

  if (typeof v17HTTPAdaptersReady !== 'function') {

    errors.push('HTTP_ADAPTER_ENGINE_MISSING');

  } else if (!v17HTTPAdaptersReady()) {

    errors.push('HTTP_ADAPTERS_NOT_CONNECTED');

  }

  return {

    valid: errors.length === 0,

    errors,

    source: 'UPSTOX',

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ==========================================
// END OF PART 15A-1
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15A-2 - ENGINE ADAPTER REGISTRY
// ==========================================

const V17_FINAL_ADAPTERS = new Map();

const V17_REQUIRED_ENGINES = Object.freeze([

  'INSTRUMENT_MASTER',

  'MEMORY_MONITOR',

  'UPSTOX_API',

  'GLOBAL_MARKET',

  'NEWS_ENGINE',

  'PREMARKET_ENGINE',

  'TECHNICAL_ENGINE',

  'GAP_MOMENTUM',

  'FUTURES_OI',

  'STRENGTH_RANKING',

  'OPTION_SELECTION',

  'MANUAL_HEDGE',

  'RISK_LEDGER',

  'PERSISTENT_HISTORY',

  'BACKTEST_ENGINE',

  'LIVE_WEBSOCKET',

  'LIVE_TRADE_MONITOR',

  'TRADING_CALENDAR',

  'SCANNER_SCHEDULER',

  'HTTP_SERVER',

  'DASHBOARD_API'

]);

// ==========================================
// REGISTER ENGINE ADAPTER
// ==========================================

function v17RegisterFinalAdapter(name, adapter) {

  if (!V17_REQUIRED_ENGINES.includes(name)) {

    throw new Error('UNKNOWN_ENGINE: ' + name);

  }

  if (!adapter || typeof adapter !== 'object') {

    throw new Error('INVALID_ENGINE: ' + name);

  }

  if (V17_FINAL_ADAPTERS.has(name)) {

    throw new Error('DUPLICATE_ENGINE: ' + name);

  }

  if (typeof adapter.validate !== 'function') {

    throw new Error('VALIDATOR_REQUIRED: ' + name);

  }

  if (state.running || state.shuttingDown) {

    throw new Error('ENGINE_REGISTRATION_LOCKED');

  }

  V17_FINAL_ADAPTERS.set(

    name,

    Object.freeze({ ...adapter })

  );

  console.log('[V17 ENGINE REGISTERED]', name);

}

// ==========================================
// GET ENGINE ADAPTER
// ==========================================

function v17GetFinalAdapter(name) {

  return V17_FINAL_ADAPTERS.get(name) || null;

}

// ==========================================
// VALIDATE ALL ENGINE ADAPTERS
// ==========================================

async function v17ValidateFinalAdapters() {

  const missing = [];

  const failed = [];

  const passed = [];

  for (const name of V17_REQUIRED_ENGINES) {

    const adapter = v17GetFinalAdapter(name);

    if (!adapter) {

      missing.push(name);

      continue;

    }

    try {

      const result = await adapter.validate();

      if (result === true) {

        passed.push(name);

      } else {

        failed.push(name);

      }

    } catch (error) {

      failed.push(name);

      console.error('[ENGINE VALIDATION FAILED]', name);

    }

  }

  return {

    valid:

      missing.length === 0 &&

      failed.length === 0,

    required: V17_REQUIRED_ENGINES.length,

    registered: V17_FINAL_ADAPTERS.size,

    passed,

    missing,

    failed,

    source: 'UPSTOX',

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ==========================================
// ENGINE REGISTRATION STATUS
// ==========================================

function v17GetFinalAdapterStatus() {

  const registered = [];

  const pending = [];

  for (const name of V17_REQUIRED_ENGINES) {

    if (V17_FINAL_ADAPTERS.has(name)) {

      registered.push(name);

    } else {

      pending.push(name);

    }

  }

  return {

    total: V17_REQUIRED_ENGINES.length,

    registeredCount: registered.length,

    pendingCount: pending.length,

    registered,

    pending,

    allRegistered: pending.length === 0,

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ==========================================
// FINAL STARTUP SAFETY GATE
// ==========================================

async function v17CheckFinalStartupGate() {

  const preflight = v17FinalPreflight();

  const adapters = await v17ValidateFinalAdapters();

  const allowed =

    preflight.valid === true &&

    adapters.valid === true &&

    CONFIG.AUTO_ORDER === false &&

    CONFIG.MANUAL_TRADE_ONLY === true &&

    !state.shuttingDown;

  return {

    allowed,

    preflight,

    adapters,

    tradeEntryAllowed: false,

    reason: allowed

      ? 'STARTUP_VALIDATION_PASSED'

      : 'STARTUP_VALIDATION_FAILED'

  };

}

// ==========================================
// CONFIGURATION LOGS
// ==========================================

console.log('[V17 FINAL ADAPTER REGISTRY LOADED]');

console.log('[21 ENGINE REGISTRATION SLOTS READY]');

console.log('[DUPLICATE ENGINE PROTECTION LOADED]');

console.log('[MISSING ENGINE STARTUP BLOCK READY]');

console.log('[ENGINE VALIDATION GATE LOADED]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[AUTO HEDGE SELECTION DISABLED]');

console.log('[AUTO MARGIN VERIFICATION DISABLED]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

console.log('[ACTUAL ENGINE CONNECTION PENDING]');

// ==========================================
// END OF PART 15A-2
// ==========================================
      
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15A-3 - PERSISTENT RECOVERY ENGINE
// ==========================================

const V17_FINAL_RECOVERY = {

  running: false,

  completed: false,

  recovered: false,

  capitalLocked: true,

  reconciliationRequired: true,

  lastRecovery: null,

  errors: [],

  adapter: null

};

// ==========================================
// REGISTER PERSISTENT RECOVERY ADAPTER
// ==========================================

function v17RegisterRecoveryAdapter(adapter) {

  const requiredMethods = [

    'loadHistory',

    'loadRiskLedger',

    'validateRecoveredState',

    'restoreRecoveredState',

    'reconcileTrades',

    'saveState'

  ];

  if (!adapter || typeof adapter !== 'object') {

    throw new Error('RECOVERY_ADAPTER_REQUIRED');

  }

  if (

    V17_FINAL_RECOVERY.adapter ||

    V17_FINAL_RECOVERY.running ||

    state.running

  ) {

    throw new Error('RECOVERY_REGISTRATION_LOCKED');

  }

  for (const method of requiredMethods) {

    if (typeof adapter[method] !== 'function') {

      throw new Error(

        'RECOVERY_METHOD_MISSING: ' + method

      );

    }

  }

  V17_FINAL_RECOVERY.adapter = adapter;

}

// ==========================================
// CAPITAL PROTECTION LOCK
// ==========================================

function v17LockRecoveredCapital(reason) {

  V17_FINAL_RECOVERY.capitalLocked = true;

  V17_FINAL_RECOVERY.reconciliationRequired = true;

  if (state.validation) {

    state.validation.liveApproved = false;

  }

  console.warn('[CAPITAL LOCKED]', reason);

}

// ==========================================
// RECOVER PERSISTENT HISTORY
// ==========================================

async function v17RecoverPersistentState() {

  if (

    V17_FINAL_RECOVERY.running ||

    state.shuttingDown ||

    state.running

  ) {

    return {

      valid: false,

      reason: 'RECOVERY_BLOCKED'

    };

  }

  V17_FINAL_RECOVERY.running = true;

  V17_FINAL_RECOVERY.completed = false;

  V17_FINAL_RECOVERY.recovered = false;

  V17_FINAL_RECOVERY.errors = [];

  v17LockRecoveredCapital('STARTUP_RECOVERY');

  try {

    const adapter = V17_FINAL_RECOVERY.adapter;

    if (!adapter) {

      throw new Error('RECOVERY_ADAPTER_MISSING');

    }

    console.log('[PERSISTENT RECOVERY STARTED]');

    // Load actual saved history.

    const history = await adapter.loadHistory();

    if (!history || history.valid !== true) {

      throw new Error('HISTORY_RECOVERY_FAILED');

    }

    // Load actual saved risk ledger.

    const ledger = await adapter.loadRiskLedger();

    if (!ledger || ledger.valid !== true) {

      throw new Error('RISK_LEDGER_RECOVERY_FAILED');

    }

    // Validate saved records before restoring.

    const validation =

      await adapter.validateRecoveredState({

        history,

        ledger

      });

    if (!validation || validation.valid !== true) {

      throw new Error('RECOVERED_STATE_INVALID');

    }

    // Restore validated state.

    const restored =

      await adapter.restoreRecoveredState({

        history,

        ledger

      });

    if (!restored || restored.valid !== true) {

      throw new Error('STATE_RESTORE_FAILED');

    }

    V17_FINAL_RECOVERY.recovered = true;

    // Reconcile actual manual trades.

    const reconciliation =

      await adapter.reconcileTrades();

    if (

      !reconciliation ||

      reconciliation.valid !== true ||

      reconciliation.verified !== true

    ) {

      throw new Error('TRADE_RECONCILIATION_REQUIRED');

    }

    if (

      reconciliation.orphanHedges !== 0 ||

      reconciliation.unresolvedTrades !== 0 ||

      reconciliation.unresolvedReservations !== 0

    ) {

      throw new Error('UNRESOLVED_TRADE_RISK');

    }

    // Persist reconciled state.

    const saved = await adapter.saveState();

    if (!saved || saved.valid !== true) {

      throw new Error('RECOVERY_SAVE_FAILED');

    }

    V17_FINAL_RECOVERY.completed = true;

    V17_FINAL_RECOVERY.reconciliationRequired = false;

    V17_FINAL_RECOVERY.lastRecovery = Date.now();

    console.log('[PERSISTENT HISTORY RECOVERED]');

    console.log('[RISK LEDGER RECOVERED]');

    console.log('[TRADE RECONCILIATION COMPLETE]');

    console.log('[CAPITAL LOCK RETAINED]');

    return {

      valid: true,

      recovered: true,

      capitalLocked: true,

      tradeEntryAllowed: false,

      reason: 'RECOVERY_COMPLETE_APPROVAL_PENDING'

    };

  } catch (error) {

    V17_FINAL_RECOVERY.errors.push(

      'RECOVERY_FAILED'

    );

    v17LockRecoveredCapital('RECOVERY_FAILED');

    logError('V17_RECOVERY', error);

    return {

      valid: false,

      recovered: false,

      capitalLocked: true,

      tradeEntryAllowed: false,

      reason: 'RECOVERY_FAILED'

    };

  } finally {

    V17_FINAL_RECOVERY.running = false;

  }

}

// ==========================================
// RECOVERY STATUS
// ==========================================

function v17GetFinalRecoveryStatus() {

  return {

    running: V17_FINAL_RECOVERY.running,

    completed: V17_FINAL_RECOVERY.completed,

    recovered: V17_FINAL_RECOVERY.recovered,

    capitalLocked: V17_FINAL_RECOVERY.capitalLocked,

    reconciliationRequired:

      V17_FINAL_RECOVERY.reconciliationRequired,

    lastRecovery: V17_FINAL_RECOVERY.lastRecovery,

    adapterRegistered:

      Boolean(V17_FINAL_RECOVERY.adapter),

    errors: [...V17_FINAL_RECOVERY.errors],

    capital: CONFIG.CAPITAL,

    maxTradeRisk: CONFIG.MAX_TRADE_RISK,

    maxDailyLoss: CONFIG.MAX_DAILY_LOSS,

    tradeEntryAllowed: false,

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ==========================================
// RECOVERY ENTRY SAFETY GATE
// ==========================================

function v17CheckRecoveryEntryGate() {

  if (

    V17_FINAL_RECOVERY.running ||

    !V17_FINAL_RECOVERY.completed ||

    !V17_FINAL_RECOVERY.recovered ||

    V17_FINAL_RECOVERY.capitalLocked ||

    V17_FINAL_RECOVERY.reconciliationRequired ||

    state.shuttingDown

  ) {

    return {

      allowed: false,

      reason: 'CAPITAL_RECOVERY_LOCK'

    };

  }

  return {

    allowed: false,

    reason: 'FINAL_LIVE_APPROVAL_REQUIRED'

  };

}

// ==========================================
// CONFIGURATION LOGS
// ==========================================

console.log('[V17 PERSISTENT RECOVERY LOADED]');

console.log('[HISTORY RECOVERY CONTROLLER READY]');

console.log('[RISK LEDGER RECOVERY CONTROLLER READY]');

console.log('[TRADE RECONCILIATION REQUIRED]');

console.log('[ORPHAN HEDGE PROTECTION REQUIRED]');

console.log('[RISK RESERVATION VALIDATION REQUIRED]');

console.log('[CAPITAL 120000]');

console.log('[MAX TRADE RISK 1200]');

console.log('[MAX DAILY LOSS 2400]');

console.log('[CAPITAL LOCK ENABLED]');

console.log('[LIVE ENTRY DISABLED]');

console.log('[RECOVERY ADAPTER CONNECTION PENDING]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ==========================================
// END OF PART 15A-3
// ==========================================
      
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15A-4 - LIVE MARKET INTEGRATION
// ==========================================

const V17_FINAL_LIVE_CONFIG = Object.freeze({

  SOURCE: 'UPSTOX',

  REFRESH_MS: 1000,

  HEARTBEAT_MS: 30000,

  RECONNECT_MS: 5000,

  MAX_RECONNECT_MS: 60000,

  MAX_QUOTE_AGE_MS: 10000,

  RAM_TARGET_MB: 250,

  RAM_WARNING_MB: 300,

  RAM_CRITICAL_MB: 420,

  INDEXES: Object.freeze([

    'NIFTY',

    'BANKNIFTY',

    'SENSEX',

    'FINNIFTY'

  ]),

  AUTO_ORDER: false,

  MANUAL_TRADE_ONLY: true

});

// ==========================================
// FINAL LIVE ENGINE STATE
// ==========================================

const V17_FINAL_LIVE = {

  adapter: null,

  starting: false,

  running: false,

  stopping: false,

  connected: false,

  tokenBlocked: false,

  verified: false,

  monitorTimer: null,

  monitorBusy: false,

  startedAt: null,

  lastCheck: null,

  lastMessage: null,

  lastError: null,

  generation: 0

};

// ==========================================
// REGISTER LIVE ENGINE ADAPTER
// ==========================================

function v17RegisterFinalLiveAdapter(adapter) {

  const requiredMethods = [

    'initialize',

    'start',

    'stop',

    'getStatus',

    'getIndexQuotes',

    'reduceSubscriptions'

  ];

  if (

    V17_FINAL_LIVE.adapter ||

    V17_FINAL_LIVE.running ||

    V17_FINAL_LIVE.starting ||

    state.shuttingDown

  ) {

    throw new Error('LIVE_ADAPTER_LOCKED');

  }

  if (!adapter || typeof adapter !== 'object') {

    throw new Error('LIVE_ADAPTER_REQUIRED');

  }

  for (const method of requiredMethods) {

    if (typeof adapter[method] !== 'function') {

      throw new Error(

        'LIVE_METHOD_MISSING: ' + method

      );

    }

  }

  V17_FINAL_LIVE.adapter = adapter;

  console.log('[FINAL LIVE ADAPTER REGISTERED]');

}

// ==========================================
// LIVE DATA INVALIDATION
// ==========================================

function v17InvalidateFinalLiveData(reason) {

  V17_FINAL_LIVE.verified = false;

  V17_FINAL_LIVE.lastError = reason;

  if (state.validation) {

    state.validation.liveDataVerified = false;

    state.validation.liveApproved = false;

  }

}

// ==========================================
// TOKEN ERROR PROTECTION
// ==========================================

async function v17BlockFinalLiveToken() {

  V17_FINAL_LIVE.tokenBlocked = true;

  V17_FINAL_LIVE.connected = false;

  v17InvalidateFinalLiveData(

    'UPSTOX_TOKEN_INVALID'

  );

  console.error('[UPSTOX TOKEN BLOCKED]');

  console.error('[LIVE ENTRY DISABLED]');

  await v17StopFinalLiveEngine();

}

// ==========================================
// LIVE INDEX QUOTE VALIDATION
// ==========================================

function v17ValidateFinalIndexQuote(

  quote,

  expectedKey,

  now = Date.now()

) {

  if (!quote || typeof quote !== 'object') {

    return false;

  }

  if (quote.source !== 'UPSTOX') {

    return false;

  }

  if (quote.instrumentKey !== expectedKey) {

    return false;

  }

  if (

    !Number.isFinite(quote.ltp) ||

    quote.ltp <= 0

  ) {

    return false;

  }

  if (!Number.isFinite(quote.timestamp)) {

    return false;

  }

  const age = now - quote.timestamp;

  return (

    age >= 0 &&

    age <= V17_FINAL_LIVE_CONFIG.MAX_QUOTE_AGE_MS &&

    quote.stale === false

  );

}

// ==========================================
// VERIFY ALL FOUR LIVE INDEXES
// ==========================================

async function v17VerifyFinalIndexData() {

  const adapter = V17_FINAL_LIVE.adapter;

  if (!adapter) return false;

  const quotes = await adapter.getIndexQuotes();

  if (!Array.isArray(quotes)) {

    return false;

  }

  for (const symbol of

    V17_FINAL_LIVE_CONFIG.INDEXES) {

    const instrument = state.indexes.find(

      item => item.symbol === symbol

    );

    if (!instrument) return false;

    const quote = quotes.find(

      item => item.symbol === symbol

    );

    if (

      !v17ValidateFinalIndexQuote(

        quote,

        instrument.instrument_key

      )

    ) {

      return false;

    }

  }

  return true;

}

// ==========================================
// LOW RAM PROTECTION
// ==========================================

async function v17FinalLiveMemoryCheck() {

  const ramMB =

    process.memoryUsage().rss / 1024 / 1024;

  state.ramMB = Math.round(ramMB);

  if (

    ramMB >=

    V17_FINAL_LIVE_CONFIG.RAM_CRITICAL_MB

  ) {

    v17InvalidateFinalLiveData(

      'CRITICAL_RAM_PRESSURE'

    );

    console.error('[LIVE CRITICAL RAM]', ramMB);

    await v17StopFinalLiveEngine();

    return false;

  }

  if (

    ramMB >=

    V17_FINAL_LIVE_CONFIG.RAM_WARNING_MB

  ) {

    const reduced =

      await V17_FINAL_LIVE.adapter

        .reduceSubscriptions({

          preserveIndexes: true,

          preserveActiveTrades: true,

          preserveActiveHedges: true,

          removeInactiveOptions: true

        });

    if (reduced !== true) {

      v17InvalidateFinalLiveData(

        'SUBSCRIPTION_REDUCTION_FAILED'

      );

      return false;

    }

  }

  return true;

}

// ==========================================
// LIVE HEALTH MONITOR
// ==========================================

async function v17FinalLiveMonitor(generation) {

  if (

    !V17_FINAL_LIVE.running ||

    V17_FINAL_LIVE.monitorBusy ||

    generation !== V17_FINAL_LIVE.generation ||

    state.shuttingDown

  ) {

    return;

  }

  V17_FINAL_LIVE.monitorBusy = true;

  try {

    V17_FINAL_LIVE.lastCheck = Date.now();

    const status =

      await V17_FINAL_LIVE.adapter.getStatus();

    if (

      !V17_FINAL_LIVE.running ||

      generation !== V17_FINAL_LIVE.generation

    ) return;

    if (!status || status.source !== 'UPSTOX') {

      v17InvalidateFinalLiveData(

        'INVALID_LIVE_ENGINE_STATUS'

      );

      return;

    }

    if (status.authFailed === true) {

      await v17BlockFinalLiveToken();

      return;

    }

    V17_FINAL_LIVE.connected =

      status.connected === true;

    V17_FINAL_LIVE.lastMessage =

      Number.isFinite(status.lastMessage)

        ? status.lastMessage

        : null;

    if (!V17_FINAL_LIVE.connected) {

      v17InvalidateFinalLiveData(

        'WEBSOCKET_DISCONNECTED'

      );

      return;

    }

    if (

      V17_FINAL_LIVE.lastMessage === null ||

      Date.now() -

        V17_FINAL_LIVE.lastMessage >

        V17_FINAL_LIVE_CONFIG.HEARTBEAT_MS

    ) {

      v17InvalidateFinalLiveData(

        'LIVE_FEED_INACTIVE'

      );

      return;

    }

    const memorySafe =

      await v17FinalLiveMemoryCheck();

    if (!memorySafe) return;

    const verified =

      await v17VerifyFinalIndexData();

    if (

      !V17_FINAL_LIVE.running ||

      generation !== V17_FINAL_LIVE.generation ||

      state.shuttingDown

    ) return;

    if (!verified) {

      v17InvalidateFinalLiveData(

        'INDEX_DATA_MISSING_OR_STALE'

      );

      return;

    }

    V17_FINAL_LIVE.verified = true;

    V17_FINAL_LIVE.lastError = null;

    if (state.validation) {

      state.validation.liveDataVerified = true;

    }

    // Live data verification does not
    // automatically approve trade entry.

  } catch (error) {

    v17InvalidateFinalLiveData(

      'LIVE_MONITOR_ERROR'

    );

    logError('V17_FINAL_LIVE', error);

  } finally {

    V17_FINAL_LIVE.monitorBusy = false;

    if (

      V17_FINAL_LIVE.running &&

      generation === V17_FINAL_LIVE.generation &&

      !state.shuttingDown

    ) {

      V17_FINAL_LIVE.monitorTimer = setTimeout(

        () => {

          void v17FinalLiveMonitor(generation);

        },

        V17_FINAL_LIVE_CONFIG.REFRESH_MS

      );

    }

  }

}

// ==========================================
// START FINAL LIVE ENGINE
// ==========================================

async function v17StartFinalLiveEngine() {

  if (

    V17_FINAL_LIVE.starting ||

    V17_FINAL_LIVE.running ||

    V17_FINAL_LIVE.stopping ||

    V17_FINAL_LIVE.monitorBusy ||

    V17_FINAL_LIVE.tokenBlocked ||

    state.shuttingDown

  ) {

    return {

      valid: false,

      reason: 'LIVE_START_BLOCKED'

    };

  }

  if (!V17_FINAL_LIVE.adapter) {

    return {

      valid: false,

      reason: 'LIVE_ADAPTER_MISSING'

    };

  }

  if (

    CONFIG.AUTO_ORDER !== false ||

    CONFIG.MANUAL_TRADE_ONLY !== true ||

    CONFIG.DATA_SOURCE !== 'UPSTOX'

  ) {

    return {

      valid: false,

      reason: 'UNSAFE_LIVE_CONFIGURATION'

    };

  }

  V17_FINAL_LIVE.starting = true;

  const generation =

    ++V17_FINAL_LIVE.generation;

  v17InvalidateFinalLiveData(

    'LIVE_VERIFICATION_PENDING'

  );

  try {

    const initialized =

      await V17_FINAL_LIVE.adapter.initialize({

        source: 'UPSTOX',

        protoPath: path.join(

          __dirname,

          'MarketDataFeedV3.proto'

        ),

        heartbeatMs: 30000,

        reconnectMs: 5000,

        maxReconnectMs: 60000,

        autoOrder: false,

        manualTradeOnly: true

      });

    if (initialized !== true) {

      throw new Error('LIVE_INITIALIZE_FAILED');

    }

    if (

      state.shuttingDown ||

      generation !== V17_FINAL_LIVE.generation

    ) {

      throw new Error('LIVE_START_CANCELLED');

    }

    const started =

      await V17_FINAL_LIVE.adapter.start();

    if (started !== true) {

      throw new Error('LIVE_START_FAILED');

    }

    if (

      state.shuttingDown ||

      generation !== V17_FINAL_LIVE.generation

    ) {

      throw new Error('LIVE_START_CANCELLED');

    }

    V17_FINAL_LIVE.running = true;

    V17_FINAL_LIVE.startedAt = Date.now();

    void v17FinalLiveMonitor(generation);

    console.log('[FINAL LIVE ENGINE STARTED]');

    console.log('[LIVE DATA VERIFICATION PENDING]');

    return {

      valid: true,

      running: true,

      tradeEntryAllowed: false

    };

  } catch (error) {

    v17InvalidateFinalLiveData(

      'LIVE_START_FAILED'

    );

    logError('V17_LIVE_START', error);

    await v17StopFinalLiveEngine();

    return {

      valid: false,

      reason: 'LIVE_START_FAILED'

    };

  } finally {

    V17_FINAL_LIVE.starting = false;

  }

}

// ==========================================
// STOP FINAL LIVE ENGINE
// ==========================================

async function v17StopFinalLiveEngine() {

  if (V17_FINAL_LIVE.stopping) return false;

  V17_FINAL_LIVE.stopping = true;

  V17_FINAL_LIVE.running = false;

  V17_FINAL_LIVE.connected = false;

  V17_FINAL_LIVE.generation++;

  clearTimeout(V17_FINAL_LIVE.monitorTimer);

  V17_FINAL_LIVE.monitorTimer = null;

  v17InvalidateFinalLiveData(

    'LIVE_ENGINE_STOPPED'

  );

  try {

    if (V17_FINAL_LIVE.adapter) {

      const stopped =

        await V17_FINAL_LIVE.adapter.stop();

      if (stopped !== true) {

        throw new Error('LIVE_STOP_NOT_CONFIRMED');

      }

    }

    console.log('[FINAL LIVE ENGINE STOPPED]');

    return true;

  } catch (error) {

    logError('V17_LIVE_STOP', error);

    return false;

  } finally {

    V17_FINAL_LIVE.stopping = false;

  }

}

// ==========================================
// FINAL LIVE ENGINE STATUS
// ==========================================

function v17GetFinalLiveStatus() {

  return {

    source: 'UPSTOX',

    adapterRegistered:

      Boolean(V17_FINAL_LIVE.adapter),

    starting: V17_FINAL_LIVE.starting,

    running: V17_FINAL_LIVE.running,

    connected: V17_FINAL_LIVE.connected,

    verified: V17_FINAL_LIVE.verified,

    tokenBlocked: V17_FINAL_LIVE.tokenBlocked,

    lastMessage: V17_FINAL_LIVE.lastMessage,

    lastCheck: V17_FINAL_LIVE.lastCheck,

    lastError: V17_FINAL_LIVE.lastError,

    ramMB: state.ramMB,

    ramTargetMB: 250,

    refreshMs: 1000,

    tradeEntryAllowed: false,

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ==========================================
// CONFIGURATION LOGS
// ==========================================

console.log('[V17 FINAL LIVE CONTROLLER LOADED]');

console.log('[UPSTOX V3 ADAPTER REQUIRED]');

console.log('[FOUR INDEX VALIDATION READY]');

console.log('[LIVE QUOTE FRESHNESS CHECK READY]');

console.log('[TOKEN ERROR LOCK READY]');

console.log('[DUPLICATE MONITOR PROTECTION READY]');

console.log('[ONE SECOND HEALTH MONITOR READY]');

console.log('[RAM TARGET 250 MB]');

console.log('[RAM WARNING 300 MB]');

console.log('[CRITICAL RAM PROTECTION 420 MB]');

console.log('[ACTIVE HEDGE PRESERVATION REQUIRED]');

console.log('[LIVE DATA VERIFICATION PENDING]');

console.log('[LIVE ADAPTER CONNECTION PENDING]');

console.log('[LIVE ENTRY DISABLED]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ==========================================
// END OF PART 15A-4
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15A-5A - FINAL SCHEDULER CONFIG
// ==========================================

const V17_FINAL_SCHEDULER_CONFIG = Object.freeze({

  TIMEZONE: 'Asia/Kolkata',

  INSTRUMENT_REFRESH: '06:30',

  GLOBAL_SCAN: '08:30',

  NEWS_SCAN: '08:45',

  PREMARKET_SCAN: '09:00',

  WATCH_SCAN: '09:10',

  FIRST_CONFIRMATION: '09:20',

  CONTINUATION_CONFIRMATION: '09:25',

  MARKET_OPEN: '09:15',

  MARKET_CLOSE: '15:30',

  INDEX_INTERVAL_MS: 300000,

  STOCK_INTERVAL_MS: 300000,

  INDEX_PRIORITY: true,

  COMPLETED_CANDLE_ONLY: true,

  HOLIDAY_PROTECTION: true,

  DUPLICATE_SCAN_PROTECTION: true,

  RAM_TARGET_MB: 250,

  RAM_WARNING_MB: 300,

  RAM_CRITICAL_MB: 420,

  STOCK_CONCURRENCY: 2,

  LOW_RAM_CONCURRENCY: 1,

  DATA_SOURCE: 'UPSTOX',

  AUTO_ORDER: false,

  MANUAL_TRADE_ONLY: true

});

// ==========================================
// FINAL SCHEDULER STATE
// ==========================================

const V17_FINAL_SCHEDULER = {

  adapter: null,

  starting: false,

  running: false,

  stopping: false,

  startedAt: null,

  lastError: null

};

// ==========================================
// REGISTER SCHEDULER ADAPTER
// ==========================================

function v17RegisterFinalSchedulerAdapter(adapter) {

  const requiredMethods = [

    'initialize',

    'start',

    'stop',

    'getStatus',

    'validateCalendar',

    'manualScan'

  ];

  if (

    V17_FINAL_SCHEDULER.adapter ||

    V17_FINAL_SCHEDULER.running ||

    V17_FINAL_SCHEDULER.starting ||

    state.shuttingDown

  ) {

    throw new Error('SCHEDULER_REGISTRATION_LOCKED');

  }

  if (!adapter || typeof adapter !== 'object') {

    throw new Error('SCHEDULER_ADAPTER_REQUIRED');

  }

  for (const method of requiredMethods) {

    if (typeof adapter[method] !== 'function') {

      throw new Error(

        'SCHEDULER_METHOD_MISSING: ' + method

      );

    }

  }

  V17_FINAL_SCHEDULER.adapter = adapter;

  console.log('[FINAL SCHEDULER ADAPTER REGISTERED]');

}

// ==========================================
// END OF PART 15A-5A
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15A-5B - SCANNER SAFETY GATE
// ==========================================

async function v17FinalScannerSafetyGate() {

  if (state.shuttingDown) {

    return {

      allowed: false,

      reason: 'SERVER_SHUTTING_DOWN'

    };

  }

  if (

    CONFIG.DATA_SOURCE !== 'UPSTOX' ||

    CONFIG.AUTO_ORDER !== false ||

    CONFIG.MANUAL_TRADE_ONLY !== true

  ) {

    return {

      allowed: false,

      reason: 'UNSAFE_CONFIGURATION'

    };

  }

  const adapter = V17_FINAL_SCHEDULER.adapter;

  if (!adapter) {

    return {

      allowed: false,

      reason: 'SCHEDULER_ADAPTER_MISSING'

    };

  }

  const clock = getISTClock();

  if (

    clock.totalMinutes < 560 ||

    clock.totalMinutes >= 930

  ) {

    return {

      allowed: false,

      reason: 'OUTSIDE_ENTRY_SCAN_HOURS'

    };

  }

  let calendar;

  try {

    calendar = await adapter.validateCalendar({

      date: clock.date,

      timezone: 'Asia/Kolkata'

    });

  } catch (error) {

    logError('V17_CALENDAR', error);

    return {

      allowed: false,

      reason: 'CALENDAR_VALIDATION_FAILED'

    };

  }

  if (

    !calendar ||

    calendar.verified !== true ||

    calendar.date !== clock.date ||

    calendar.tradingDay !== true

  ) {

    return {

      allowed: false,

      reason: 'HOLIDAY_OR_UNVERIFIED_CALENDAR'

    };

  }

  const ramMB =

    process.memoryUsage().rss / 1024 / 1024;

  state.ramMB = Math.round(ramMB);

  if (ramMB >= 420) {

    return {

      allowed: false,

      reason: 'CRITICAL_RAM_PRESSURE'

    };

  }

  if (API_ENGINE.authFailed === true) {

    return {

      allowed: false,

      reason: 'UPSTOX_TOKEN_ERROR'

    };

  }

  if (API_ENGINE.blockedUntil > Date.now()) {

    return {

      allowed: false,

      reason: 'UPSTOX_RATE_LIMIT_COOLDOWN'

    };

  }

  const memory = canStartNewScan();

  if (!memory || memory.allowed !== true) {

    return {

      allowed: false,

      reason: 'MEMORY_ENGINE_SCAN_BLOCK'

    };

  }

  const master = validateMasterForScan();

  if (!master || master.allowed !== true) {

    return {

      allowed: false,

      reason: 'INSTRUMENT_MASTER_NOT_READY'

    };

  }

  const expected = expectedCompletedCandle();

  if (expected === null || expected === undefined) {

    return {

      allowed: false,

      reason: 'COMPLETED_CANDLE_UNAVAILABLE'

    };

  }

  return {

    allowed: true,

    reason: 'SCAN_VALIDATION_PASSED',

    expectedCandle: expected,

    masterGeneration: master.generation,

    indexPriority: true,

    concurrency: ramMB >= 250 ? 1 : 2,

    source: 'UPSTOX',

    tradeEntryAllowed: false

  };

}

// ==========================================
// END OF PART 15A-5B
// ==========================================
  
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15A-5C - FINAL SCHEDULER STARTUP
// ==========================================

async function v17StartFinalScheduler() {

  if (

    V17_FINAL_SCHEDULER.starting ||

    V17_FINAL_SCHEDULER.running ||

    V17_FINAL_SCHEDULER.stopping ||

    state.shuttingDown

  ) {

    return {

      valid: false,

      reason: 'SCHEDULER_START_BLOCKED'

    };

  }

  const adapter = V17_FINAL_SCHEDULER.adapter;

  if (!adapter) {

    return {

      valid: false,

      reason: 'SCHEDULER_ADAPTER_MISSING'

    };

  }

  if (

    CONFIG.AUTO_ORDER !== false ||

    CONFIG.MANUAL_TRADE_ONLY !== true ||

    CONFIG.DATA_SOURCE !== 'UPSTOX'

  ) {

    return {

      valid: false,

      reason: 'UNSAFE_CONFIGURATION'

    };

  }

  V17_FINAL_SCHEDULER.starting = true;

  try {

    const initialized = await adapter.initialize({

      ...V17_FINAL_SCHEDULER_CONFIG,

      beforeMarketScan:

        v17FinalScannerSafetyGate

    });

    if (initialized !== true) {

      throw new Error('SCHEDULER_INITIALIZE_FAILED');

    }

    if (state.shuttingDown) {

      throw new Error('SCHEDULER_START_CANCELLED');

    }

    const started = await adapter.start();

    if (started !== true) {

      throw new Error('SCHEDULER_START_FAILED');

    }

    if (state.shuttingDown) {

      throw new Error('SCHEDULER_START_CANCELLED');

    }

    V17_FINAL_SCHEDULER.running = true;

    V17_FINAL_SCHEDULER.startedAt = Date.now();

    V17_FINAL_SCHEDULER.lastError = null;

    console.log('[FINAL SCHEDULER STARTED]');

    console.log('[INDEX PRIORITY REQUIRED]');

    console.log('[LIVE ENTRY DISABLED]');

    return {

      valid: true,

      running: true,

      tradeEntryAllowed: false

    };

  } catch (error) {

    V17_FINAL_SCHEDULER.lastError =

      'SCHEDULER_START_FAILED';

    logError('V17_SCHEDULER_START', error);

    await v17StopFinalScheduler();

    return {

      valid: false,

      reason: 'SCHEDULER_START_FAILED'

    };

  } finally {

    V17_FINAL_SCHEDULER.starting = false;

  }

}

// ==========================================
// STOP FINAL SCHEDULER
// ==========================================

async function v17StopFinalScheduler() {

  if (V17_FINAL_SCHEDULER.stopping) {

    return false;

  }

  V17_FINAL_SCHEDULER.stopping = true;

  V17_FINAL_SCHEDULER.running = false;

  try {

    const adapter = V17_FINAL_SCHEDULER.adapter;

    if (adapter) {

      const stopped = await adapter.stop();

      if (stopped !== true) {

        throw new Error('SCHEDULER_STOP_FAILED');

      }

    }

    console.log('[FINAL SCHEDULER STOPPED]');

    return true;

  } catch (error) {

    logError('V17_SCHEDULER_STOP', error);

    return false;

  } finally {

    V17_FINAL_SCHEDULER.stopping = false;

  }

}

// ==========================================
// END OF PART 15A-5C
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15A-5D - MANUAL SCAN INTEGRATION
// ==========================================

let v17FinalManualScanRunning = false;

async function v17FinalManualScan(type = 'ALL') {

  if (!['INDEX', 'STOCK', 'ALL'].includes(type)) {

    return {

      valid: false,

      reason: 'INVALID_SCAN_TYPE'

    };

  }

  if (

    v17FinalManualScanRunning ||

    !V17_FINAL_SCHEDULER.running ||

    state.shuttingDown

  ) {

    return {

      valid: false,

      reason: 'MANUAL_SCAN_BLOCKED'

    };

  }

  v17FinalManualScanRunning = true;

  try {

    const gate = await v17FinalScannerSafetyGate();

    if (!gate.allowed) {

      return {

        valid: false,

        reason: gate.reason

      };

    }

    const result =

      await V17_FINAL_SCHEDULER.adapter.manualScan({

        type,

        indexPriority: true,

        sharedScanLockRequired: true,

        concurrency: gate.concurrency,

        expectedCandle: gate.expectedCandle,

        masterGeneration: gate.masterGeneration,

        completedCandleOnly: true,

        source: 'UPSTOX',

        autoOrder: false,

        tradeEntryAllowed: false

      });

    if (!result || result.valid !== true) {

      return {

        valid: false,

        reason: 'SCAN_NOT_COMPLETED'

      };

    }

    return {

      valid: true,

      result,

      autoOrder: false,

      tradeEntryAllowed: false

    };

  } catch (error) {

    logError('V17_MANUAL_SCAN', error);

    return {

      valid: false,

      reason: 'MANUAL_SCAN_FAILED'

    };

  } finally {

    v17FinalManualScanRunning = false;

  }

}

// ==========================================
// FINAL SCHEDULER STATUS
// ==========================================

async function v17GetFinalSchedulerStatus() {

  let engineStatus = null;

  if (V17_FINAL_SCHEDULER.adapter) {

    try {

      engineStatus =

        await V17_FINAL_SCHEDULER.adapter.getStatus();

    } catch (error) {

      logError('V17_SCHEDULER_STATUS', error);

    }

  }

  return {

    source: 'UPSTOX',

    adapterRegistered:

      Boolean(V17_FINAL_SCHEDULER.adapter),

    running: V17_FINAL_SCHEDULER.running,

    starting: V17_FINAL_SCHEDULER.starting,

    startedAt: V17_FINAL_SCHEDULER.startedAt,

    lastError: V17_FINAL_SCHEDULER.lastError,

    manualScanRunning: v17FinalManualScanRunning,

    timetable: V17_FINAL_SCHEDULER_CONFIG,

    engineStatus,

    ramMB: state.ramMB,

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ==========================================
// CONFIGURATION LOGS
// ==========================================

console.log('[V17 FINAL SCHEDULER CONTROLLER LOADED]');

console.log('[06:30 INSTRUMENT REFRESH CONFIGURED]');

console.log('[08:30 GLOBAL SCAN CONFIGURED]');

console.log('[08:45 NEWS SCAN CONFIGURED]');

console.log('[09:00 PREMARKET SCAN CONFIGURED]');

console.log('[09:10 WATCH SCAN CONFIGURED]');

console.log('[09:20 FIRST CONFIRMATION CONFIGURED]');

console.log('[09:25 CONTINUATION CONFIGURED]');

console.log('[5 MINUTE INDEX SCAN CONFIGURED]');

console.log('[5 MINUTE FNO SCAN CONFIGURED]');

console.log('[INDEX PRIORITY REQUIRED]');

console.log('[HOLIDAY VALIDATION REQUIRED]');

console.log('[SHARED SCAN LOCK REQUIRED]');

console.log('[API RATE LIMIT PROTECTION READY]');

console.log('[MANUAL SCAN CONTROLLER READY]');

console.log('[RAM TARGET 250 MB]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[MISSING DATA = WAIT]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

console.log('[SCHEDULER ADAPTER CONNECTION PENDING]');

console.log('[FINAL SERVER STARTUP PENDING]');

// ==========================================
// END OF PART 15A-5D
// ==========================================
  

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15B-1A - FINAL HTTP CONFIGURATION
// ==========================================

const V17_FINAL_HTTP_CONFIG = Object.freeze({

  HOST: '0.0.0.0',

  PORT: Number(process.env.PORT || 10000),

  HEALTH_PATH: '/health',

  DASHBOARD_PATH: '/',

  API_SECURITY: true,

  CORS_PROTECTION: true,

  REQUEST_TIMEOUT_MS: 15000,

  HEADERS_TIMEOUT_MS: 10000,

  KEEP_ALIVE_TIMEOUT_MS: 5000,

  MAX_CONNECTIONS: 100,

  DASHBOARD_REFRESH_MS: 1000,

  RAM_TARGET_MB: 250,

  SOURCE: 'UPSTOX',

  AUTO_ORDER: false,

  MANUAL_TRADE_ONLY: true

});

// ==========================================
// FINAL HTTP STATE
// ==========================================

const V17_FINAL_HTTP = {

  adapter: null,

  starting: false,

  running: false,

  stopping: false,

  server: null,

  startedAt: null,

  lastError: null

};

// ==========================================
// REGISTER HTTP ADAPTER
// ==========================================

function v17RegisterFinalHTTPAdapter(adapter) {

  const methods = [

    'initialize',

    'validateRoutes',

    'validateSecurity',

    'start',

    'stop',

    'getStatus'

  ];

  if (

    V17_FINAL_HTTP.adapter ||

    V17_FINAL_HTTP.starting ||

    V17_FINAL_HTTP.running ||

    state.shuttingDown

  ) {

    throw new Error('HTTP_ADAPTER_LOCKED');

  }

  if (!adapter || typeof adapter !== 'object') {

    throw new Error('HTTP_ADAPTER_REQUIRED');

  }

  for (const method of methods) {

    if (typeof adapter[method] !== 'function') {

      throw new Error(

        'HTTP_METHOD_MISSING: ' + method

      );

    }

  }

  V17_FINAL_HTTP.adapter = adapter;

  console.log('[FINAL HTTP ADAPTER REGISTERED]');

}

// ==========================================
// END OF PART 15B-1A
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15B-1B - HTTP SAFETY VALIDATION
// ==========================================

async function v17ValidateFinalHTTP() {

  const errors = [];

  const port = V17_FINAL_HTTP_CONFIG.PORT;

  if (

    !Number.isInteger(port) ||

    port < 1 ||

    port > 65535

  ) {

    errors.push('INVALID_HTTP_PORT');

  }

  if (CONFIG.AUTO_ORDER !== false) {

    errors.push('AUTO_ORDER_BLOCK_REQUIRED');

  }

  if (CONFIG.MANUAL_TRADE_ONLY !== true) {

    errors.push('MANUAL_MODE_REQUIRED');

  }

  if (CONFIG.DATA_SOURCE !== 'UPSTOX') {

    errors.push('INVALID_DATA_SOURCE');

  }

  if (

    (process.env.SCANNER_API_KEY || '').length < 16

  ) {

    errors.push('SECURE_API_KEY_REQUIRED');

  }

  const requiredFiles = [

    'index.html',

    'v17-dashboard.js',

    'package.json',

    'MarketDataFeedV3.proto'

  ];

  for (const filename of requiredFiles) {

    const location = path.join(

      __dirname,

      filename

    );

    try {

      const info = fs.statSync(location);

      if (!info.isFile() || info.size === 0) {

        errors.push('INVALID_FILE: ' + filename);

      }

    } catch {

      errors.push('MISSING_FILE: ' + filename);

    }

  }

  const adapter = V17_FINAL_HTTP.adapter;

  if (!adapter) {

    errors.push('HTTP_ADAPTER_MISSING');

  } else {

    try {

      const routes = await adapter.validateRoutes();

      if (routes !== true) {

        errors.push('HTTP_ROUTE_VALIDATION_FAILED');

      }

      const security =

        await adapter.validateSecurity();

      if (security !== true) {

        errors.push('HTTP_SECURITY_VALIDATION_FAILED');

      }

    } catch (error) {

      errors.push('HTTP_VALIDATION_ERROR');

      logError('V17_HTTP_VALIDATION', error);

    }

  }

  return {

    valid: errors.length === 0,

    errors,

    port,

    source: 'UPSTOX',

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ==========================================
// END OF PART 15B-1B
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15B-1C - FINAL HTTP SERVER START
// ==========================================

async function v17StartFinalHTTPServer() {

  if (

    V17_FINAL_HTTP.starting ||

    V17_FINAL_HTTP.running ||

    V17_FINAL_HTTP.stopping ||

    state.shuttingDown

  ) {

    return {

      valid: false,

      reason: 'HTTP_START_BLOCKED'

    };

  }

  const adapter = V17_FINAL_HTTP.adapter;

  if (!adapter) {

    return {

      valid: false,

      reason: 'HTTP_ADAPTER_MISSING'

    };

  }

  V17_FINAL_HTTP.starting = true;

  try {

    const initialized =

      await adapter.initialize({

        ...V17_FINAL_HTTP_CONFIG

      });

    if (initialized !== true) {

      throw new Error('HTTP_INITIALIZE_FAILED');

    }

    const validation =

      await v17ValidateFinalHTTP();

    if (!validation.valid) {

      console.error(

        '[HTTP VALIDATION FAILED]',

        validation.errors

      );

      throw new Error('HTTP_VALIDATION_FAILED');

    }

    if (state.shuttingDown) {

      throw new Error('HTTP_START_CANCELLED');

    }

    const server = await adapter.start({

      host: V17_FINAL_HTTP_CONFIG.HOST,

      port: V17_FINAL_HTTP_CONFIG.PORT

    });

    if (

      !server ||

      typeof server.address !== 'function' ||

      server.listening !== true

    ) {

      throw new Error('HTTP_SERVER_NOT_LISTENING');

    }

    V17_FINAL_HTTP.server = server;

    if (state.shuttingDown) {

      throw new Error('HTTP_START_CANCELLED');

    }

    const address = server.address();

    if (

      !address ||

      address.port !== V17_FINAL_HTTP_CONFIG.PORT ||

      address.address !== '0.0.0.0'

    ) {

      throw new Error('HTTP_BINDING_MISMATCH');

    }

    server.requestTimeout = 15000;

    server.headersTimeout = 10000;

    server.keepAliveTimeout = 5000;

    server.maxConnections = 100;

    V17_FINAL_HTTP.running = true;

    V17_FINAL_HTTP.startedAt = Date.now();

    V17_FINAL_HTTP.lastError = null;

    console.log('================================');

    console.log('[V17 HTTP SERVER LISTENING]');

    console.log('[HOST]', address.address);

    console.log('[PORT]', address.port);

    console.log('[HEALTH CHECK PATH /health]');

    console.log('[LIVE ENTRY DISABLED]');

    console.log('[AUTO ORDER DISABLED]');

    console.log('[MANUAL TRADE ONLY]');

    console.log('================================');

    return {

      valid: true,

      running: true,

      port: address.port,

      tradeEntryAllowed: false

    };

  } catch (error) {

    V17_FINAL_HTTP.lastError =

      'HTTP_START_FAILED';

    logError('V17_HTTP_START', error);

    await v17StopFinalHTTPServer();

    return {

      valid: false,

      reason: 'HTTP_START_FAILED'

    };

  } finally {

    V17_FINAL_HTTP.starting = false;

  }

}

// ==========================================
// END OF PART 15B-1C
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15B-1D - HTTP STOP AND STATUS
// ==========================================

async function v17StopFinalHTTPServer() {

  if (V17_FINAL_HTTP.stopping) {

    return false;

  }

  V17_FINAL_HTTP.stopping = true;

  V17_FINAL_HTTP.running = false;

  try {

    const adapter = V17_FINAL_HTTP.adapter;

    if (adapter) {

      const stopped = await adapter.stop();

      if (stopped !== true) {

        throw new Error('HTTP_STOP_NOT_CONFIRMED');

      }

    }

    if (

      V17_FINAL_HTTP.server &&

      V17_FINAL_HTTP.server.listening

    ) {

      throw new Error('HTTP_SERVER_STILL_LISTENING');

    }

    V17_FINAL_HTTP.server = null;

    console.log('[FINAL HTTP SERVER STOPPED]');

    return true;

  } catch (error) {

    logError('V17_HTTP_STOP', error);

    return false;

  } finally {

    V17_FINAL_HTTP.stopping = false;

  }

}

// ==========================================
// FINAL HTTP STATUS
// ==========================================

function v17GetFinalHTTPStatus() {

  const listening = Boolean(

    V17_FINAL_HTTP.server &&

    V17_FINAL_HTTP.server.listening

  );

  return {

    version: CONFIG.VERSION,

    source: 'UPSTOX',

    adapterRegistered:

      Boolean(V17_FINAL_HTTP.adapter),

    running: V17_FINAL_HTTP.running,

    listening,

    starting: V17_FINAL_HTTP.starting,

    port: V17_FINAL_HTTP_CONFIG.PORT,

    startedAt: V17_FINAL_HTTP.startedAt,

    lastError: V17_FINAL_HTTP.lastError,

    ramMB: Math.round(

      process.memoryUsage().rss / 1024 / 1024

    ),

    ready:

      state.ready === true &&

      listening &&

      !state.shuttingDown,

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ==========================================
// FINAL HEALTH CHECK PAYLOAD
// ==========================================

function v17GetFinalHealthPayload() {

  const httpStatus = v17GetFinalHTTPStatus();

  const healthy =

    httpStatus.listening &&

    httpStatus.running &&

    !state.shuttingDown;

  return {

    statusCode: healthy ? 200 : 503,

    body: {

      status: healthy ? 'OK' : 'UNAVAILABLE',

      version: CONFIG.VERSION,

      ready: httpStatus.ready,

      source: 'UPSTOX',

      uptimeSeconds: Math.floor(process.uptime()),

      timestamp: new Date().toISOString(),

      autoOrder: false,

      manualTradeOnly: true

    }

  };

}

// ==========================================
// CONFIGURATION LOGS
// ==========================================

console.log('[V17 FINAL HTTP CONTROLLER LOADED]');

console.log('[HTTP PORT CONFIGURED]');

console.log('[HTTP DUPLICATE START GUARD LOADED]');

console.log('[HEALTH CHECK PAYLOAD READY]');

console.log('[DASHBOARD ROUTE VALIDATION REQUIRED]');

console.log('[API SECURITY VALIDATION REQUIRED]');

console.log('[CORS VALIDATION REQUIRED]');

console.log('[HTTP TIMEOUT PROTECTION CONFIGURED]');

console.log('[RAM TARGET 250 MB]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[AUTO HEDGE SELECTION DISABLED]');

console.log('[AUTO MARGIN VERIFICATION DISABLED]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

console.log('[HTTP ADAPTER CONNECTION PENDING]');

console.log('[FINAL STARTUP EXECUTION PENDING]');

// ==========================================
// END OF PART 15B-1D
// ==========================================
  
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15B-2A - SHUTDOWN INTEGRATION
// ==========================================

let v17FinalShutdownRegistered = false;

// ==========================================
// VALIDATE ENGINE STOP RESULT
// ==========================================

async function v17RequireEngineStop(name, handler) {

  const result = await handler();

  if (result !== true) {

    throw new Error(

      'ENGINE_STOP_NOT_CONFIRMED: ' + name

    );

  }

  return true;

}

// ==========================================
// WAIT FOR ACTIVE SCANS
// ==========================================

async function v17WaitForActiveScans(

  timeoutMs = 5000

) {

  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {

    const active = Object.values(

      state.scanLocks || {}

    ).some(value => value === true);

    if (

      !active &&

      !v17FinalManualScanRunning

    ) {

      return true;

    }

    await sleep(100);

  }

  throw new Error('ACTIVE_SCAN_DRAIN_TIMEOUT');

}

// ==========================================
// PERSISTENT HISTORY FINAL SAVE
// ==========================================

async function v17SaveBeforeShutdown() {

  const adapter = V17_FINAL_RECOVERY.adapter;

  if (!adapter) {

    throw new Error('RECOVERY_ADAPTER_MISSING');

  }

  if (

    !V17_FINAL_RECOVERY.completed ||

    !V17_FINAL_RECOVERY.recovered

  ) {

    throw new Error(

      'UNRECOVERED_STATE_SAVE_BLOCKED'

    );

  }

  const result = await adapter.saveState();

  if (!result || result.valid !== true) {

    throw new Error('FINAL_STATE_SAVE_FAILED');

  }

  console.log('[FINAL TRADE HISTORY SAVED]');

  console.log('[FINAL RISK LEDGER SAVED]');

  return true;

}

// ==========================================
// END OF PART 15B-2A
// ==========================================
  
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15B-2B - ENGINE SHUTDOWN HANDLERS
// ==========================================

function v17RegisterFinalShutdownHandlers() {

  if (v17FinalShutdownRegistered) {

    return true;

  }

  if (V17_SHUTDOWN.running) {

    throw new Error('SHUTDOWN_IN_PROGRESS');

  }

  // 1. Lock new trade entries.

  v17RegisterShutdownHandler(

    'CAPITAL_PROTECTION',

    async () => {

      state.ready = false;

      state.shuttingDown = true;

      v17LockRecoveredCapital(

        'SERVER_SHUTDOWN'

      );

      if (state.validation) {

        state.validation.liveApproved = false;

        state.validation.liveDataVerified = false;

      }

      return true;

    }

  );

  // 2. Stop automatic scanner.

  v17RegisterShutdownHandler(

    'SCANNER_SCHEDULER',

    async () => {

      return await v17RequireEngineStop(

        'SCANNER_SCHEDULER',

        v17StopFinalScheduler

      );

    }

  );

  // 3. Stop morning scheduler.

  v17RegisterShutdownHandler(

    'MORNING_SCHEDULER',

    async () => {

      await stopMorningScheduler();

      return true;

    }

  );

  // 4. Stop instrument refresh.

  v17RegisterShutdownHandler(

    'INSTRUMENT_REFRESH',

    async () => {

      await stopInstrumentRefreshMonitor();

      return true;

    }

  );

  // 5. Stop HTTP requests.

  v17RegisterShutdownHandler(

    'HTTP_SERVER',

    async () => {

      return await v17RequireEngineStop(

        'HTTP_SERVER',

        v17StopFinalHTTPServer

      );

    }

  );

  // 6. Wait for active scanner jobs.

  v17RegisterShutdownHandler(

    'ACTIVE_SCAN_DRAIN',

    async () => {

      return await v17WaitForActiveScans();

    }

  );

  // 7. Stop live market engine.

  v17RegisterShutdownHandler(

    'LIVE_WEBSOCKET',

    async () => {

      return await v17RequireEngineStop(

        'LIVE_WEBSOCKET',

        v17StopFinalLiveEngine

      );

    }

  );

  // 8. Stop trade monitoring.

  v17RegisterShutdownHandler(

    'LIVE_TRADE_MONITOR',

    async () => {

      const adapter = v17GetFinalAdapter(

        'LIVE_TRADE_MONITOR'

      );

      if (

        !adapter ||

        typeof adapter.stop !== 'function'

      ) {

        throw new Error(

          'TRADE_MONITOR_STOP_ADAPTER_MISSING'

        );

      }

      return await v17RequireEngineStop(

        'LIVE_TRADE_MONITOR',

        () => adapter.stop()

      );

    }

  );

  // 9. Stop API engine.

  v17RegisterShutdownHandler(

    'UPSTOX_API',

    async () => {

      const adapter = v17GetFinalAdapter(

        'UPSTOX_API'

      );

      if (

        !adapter ||

        typeof adapter.stop !== 'function'

      ) {

        throw new Error(

          'API_STOP_ADAPTER_MISSING'

        );

      }

      return await v17RequireEngineStop(

        'UPSTOX_API',

        () => adapter.stop()

      );

    }

  );

  // 10. Save actual persistent records.

  v17RegisterShutdownHandler(

    'PERSISTENT_HISTORY',

    async () => {

      const requiredStops = [

        'SCANNER_SCHEDULER',

        'MORNING_SCHEDULER',

        'INSTRUMENT_REFRESH',

        'HTTP_SERVER',

        'ACTIVE_SCAN_DRAIN',

        'LIVE_WEBSOCKET',

        'LIVE_TRADE_MONITOR',

        'UPSTOX_API'

      ];

      const failed = requiredStops.some(

        name => V17_SHUTDOWN.errors.includes(name)

      );

      if (failed) {

        throw new Error(

          'UNSAFE_FINAL_SNAPSHOT_BLOCKED'

        );

      }

      return await v17SaveBeforeShutdown();

    }

  );

  // 11. Stop memory monitoring.

  v17RegisterShutdownHandler(

    'MEMORY_MONITOR',

    async () => {

      await stopMemoryMonitor();

      return true;

    }

  );

  v17FinalShutdownRegistered = true;

  console.log(

    '[FINAL SHUTDOWN HANDLERS REGISTERED]'

  );

  return true;

}

// ==========================================
// END OF PART 15B-2B
// ==========================================
        
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15B-2C - SHUTDOWN INITIALIZATION
// ==========================================

function v17InitializeFinalShutdown() {

  if (V17_SHUTDOWN.running) {

    return false;

  }

  v17RegisterFinalShutdownHandlers();

  v17InstallShutdownSignals();

  console.log('[V17 SAFE SHUTDOWN INITIALIZED]');

  console.log('[SIGTERM PROTECTION ENABLED]');

  console.log('[SIGINT PROTECTION ENABLED]');

  console.log('[DUPLICATE SHUTDOWN PROTECTION]');

  return true;

}

// ==========================================
// FINAL SHUTDOWN INTEGRATION STATUS
// ==========================================

function v17GetFinalShutdownIntegrationStatus() {

  return {

    registered: v17FinalShutdownRegistered,

    handlerCount:

      V17_SHUTDOWN.handlers.size,

    running: V17_SHUTDOWN.running,

    completed: V17_SHUTDOWN.completed,

    capitalLocked:

      V17_FINAL_RECOVERY.capitalLocked,

    registeredHandlers:

      [...V17_SHUTDOWN.handlers.keys()],

    errors: [...V17_SHUTDOWN.errors],

    autoOrder: false,

    autoPositionExit: false,

    manualTradeOnly: true

  };

}

// ==========================================
// CONFIGURATION LOGS
// ==========================================

console.log('[V17 FINAL SHUTDOWN MODULE LOADED]');

console.log('[CAPITAL LOCK INTEGRATION READY]');

console.log('[SCANNER STOP HANDLER READY]');

console.log('[HTTP STOP HANDLER READY]');

console.log('[WEBSOCKET STOP HANDLER READY]');

console.log('[API STOP HANDLER READY]');

console.log('[TRADE MONITOR STOP HANDLER READY]');

console.log('[PERSISTENT HISTORY SAVE HANDLER READY]');

console.log('[RISK LEDGER SAVE HANDLER READY]');

console.log('[ACTIVE SCAN DRAIN PROTECTION READY]');

console.log('[UNSAFE SNAPSHOT PROTECTION READY]');

console.log('[NO AUTOMATIC POSITION EXIT]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

console.log('[FINAL STARTUP EXECUTION PENDING]');

// ==========================================
// END OF PART 15B-2C
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15B-3A - CRASH PROTECTION
// ==========================================

const V17_CRASH_CONFIG = Object.freeze({

  ENABLED: true,

  CAPITAL_LOCK_ON_CRASH: true,

  REQUIRE_RECOVERY_ON_RESTART: true,

  RAM_TARGET_MB: 250,

  RAM_WARNING_MB: 300,

  RAM_CRITICAL_MB: 420,

  MONITOR_INTERVAL_MS: 10000,

  FATAL_EXIT_CODE: 1,

  AUTO_ORDER: false,

  MANUAL_TRADE_ONLY: true

});

const V17_CRASH_ENGINE = {

  installed: false,

  fatal: false,

  fatalCount: 0,

  lastCrash: null,

  lastReason: null,

  monitorTimer: null,

  capitalLocked: true

};

// ==========================================
// EMERGENCY CAPITAL LOCK
// ==========================================

function v17EmergencyCapitalLock(reason) {

  V17_CRASH_ENGINE.capitalLocked = true;

  V17_CRASH_ENGINE.lastReason = reason;

  state.ready = false;

  if (state.validation) {

    state.validation.liveApproved = false;

    state.validation.liveDataVerified = false;

  }

  v17LockRecoveredCapital(reason);

  v17InvalidateFinalLiveData(reason);

  console.error('[EMERGENCY CAPITAL LOCK]');

  console.error('[LIVE ENTRY DISABLED]');

}

// ==========================================
// FATAL CRASH HANDLER
// ==========================================

function v17HandleFatalCrash(reason) {

  if (V17_CRASH_ENGINE.fatal) {

    return;

  }

  V17_CRASH_ENGINE.fatal = true;

  V17_CRASH_ENGINE.fatalCount++;

  V17_CRASH_ENGINE.lastCrash = Date.now();

  V17_CRASH_ENGINE.lastReason = reason;

  process.exitCode = 1;

  try {

    v17EmergencyCapitalLock(reason);

    state.shuttingDown = true;

    state.running = false;

    clearTimeout(

      V17_CRASH_ENGINE.monitorTimer

    );

    V17_CRASH_ENGINE.monitorTimer = null;

    console.error('[V17 FATAL CRASH]', reason);

    console.error('[RESTART RECOVERY REQUIRED]');

    console.error('[MANUAL POSITION CHECK REQUIRED]');

  } finally {

    // Fatal exceptions may leave memory inconsistent.
    // Do not overwrite verified persistent records.

    process.exit(1);

  }

}

// ==========================================
// END OF PART 15B-3A
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15B-3B - RUNTIME PROTECTION
// ==========================================

async function v17CrashProtectionTick() {

  if (

    V17_CRASH_ENGINE.fatal ||

    state.shuttingDown

  ) {

    return;

  }

  try {

    const ramMB =

      process.memoryUsage().rss / 1024 / 1024;

    state.ramMB = Math.round(ramMB);

    // Critical RAM protection.

    if (

      ramMB >= V17_CRASH_CONFIG.RAM_CRITICAL_MB

    ) {

      v17EmergencyCapitalLock(

        'CRITICAL_RAM_PRESSURE'

      );

      console.error(

        '[CRITICAL RAM MB]',

        Math.round(ramMB)

      );

      process.exitCode = 1;

      await v17SafeShutdown(

        'CRITICAL_RAM_PRESSURE'

      );

      return;

    }

    // RAM warning.

    if (

      ramMB >= V17_CRASH_CONFIG.RAM_WARNING_MB

    ) {

      console.warn(

        '[RAM WARNING MB]',

        Math.round(ramMB)

      );

    }

    // Upstox authentication protection.

    if (

      V17_FINAL_LIVE.tokenBlocked === true ||

      API_ENGINE.authFailed === true

    ) {

      v17EmergencyCapitalLock(

        'UPSTOX_TOKEN_INVALID'

      );

      console.error('[UPSTOX TOKEN ERROR]');

      console.error('[NEW ENTRY BLOCKED]');

    }

  } catch (error) {

    v17EmergencyCapitalLock(

      'RUNTIME_PROTECTION_ERROR'

    );

    logError('V17_CRASH_MONITOR', error);

  } finally {

    if (

      !state.shuttingDown &&

      !V17_CRASH_ENGINE.fatal &&

      V17_CRASH_ENGINE.installed

    ) {

      V17_CRASH_ENGINE.monitorTimer =

        setTimeout(

          () => {

            void v17CrashProtectionTick();

          },

          V17_CRASH_CONFIG.MONITOR_INTERVAL_MS

        );

    }

  }

}

// ==========================================
// STOP CRASH MONITOR
// ==========================================

function v17StopCrashProtectionMonitor() {

  V17_CRASH_ENGINE.installed = false;

  clearTimeout(

    V17_CRASH_ENGINE.monitorTimer

  );

  V17_CRASH_ENGINE.monitorTimer = null;

  console.log('[CRASH MONITOR STOPPED]');

  return true;

}

// ==========================================
// END OF PART 15B-3B
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15B-3C - RESTART RECOVERY GATE
// ==========================================

function v17ValidateRestartRecovery() {

  const errors = [];

  const recovery =

    v17GetFinalRecoveryStatus();

  if (recovery.completed !== true) {

    errors.push('HISTORY_RECOVERY_PENDING');

  }

  if (recovery.recovered !== true) {

    errors.push('RISK_LEDGER_NOT_RECOVERED');

  }

  if (recovery.reconciliationRequired) {

    errors.push('TRADE_RECONCILIATION_REQUIRED');

  }

  if (V17_FINAL_LIVE.tokenBlocked) {

    errors.push('UPSTOX_TOKEN_BLOCKED');

  }

  if (V17_CRASH_ENGINE.fatal) {

    errors.push('FATAL_CRASH_ACTIVE');

  }

  if (CONFIG.AUTO_ORDER !== false) {

    errors.push('AUTO_ORDER_MUST_BE_DISABLED');

  }

  if (CONFIG.MANUAL_TRADE_ONLY !== true) {

    errors.push('MANUAL_MODE_REQUIRED');

  }

  return {

    valid: errors.length === 0,

    errors,

    capitalLocked: true,

    tradeEntryAllowed: false,

    source: 'UPSTOX',

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ==========================================
// FATAL EVENT LISTENERS
// ==========================================

let v17FatalListenersInstalled = false;

function v17InstallFinalCrashProtection() {

  if (V17_CRASH_ENGINE.installed) {

    return true;

  }

  if (

    V17_CRASH_ENGINE.fatal ||

    state.shuttingDown

  ) {

    return false;

  }

  // Prevent conflicting fatal handlers.

  if (!v17FatalListenersInstalled) {

    if (

      process.listenerCount(

        'uncaughtException'

      ) > 0 ||

      process.listenerCount(

        'unhandledRejection'

      ) > 0

    ) {

      console.error(

        '[EXISTING CRASH HANDLER REVIEW REQUIRED]'

      );

      return false;

    }

    process.on(

      'uncaughtException',

      () => {

        v17HandleFatalCrash(

          'UNCAUGHT_EXCEPTION'

        );

      }

    );

    process.on(

      'unhandledRejection',

      () => {

        v17HandleFatalCrash(

          'UNHANDLED_REJECTION'

        );

      }

    );

    v17FatalListenersInstalled = true;

  }

  V17_CRASH_ENGINE.installed = true;

  void v17CrashProtectionTick();

  console.log('[FINAL CRASH PROTECTION STARTED]');

  return true;

}

// ==========================================
// END OF PART 15B-3C
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15B-3D - CRASH STATUS
// ==========================================

function v17GetFinalCrashStatus() {

  return {

    installed:

      V17_CRASH_ENGINE.installed,

    fatal:

      V17_CRASH_ENGINE.fatal,

    fatalCount:

      V17_CRASH_ENGINE.fatalCount,

    lastCrash:

      V17_CRASH_ENGINE.lastCrash,

    lastReason:

      V17_CRASH_ENGINE.lastReason,

    capitalLocked:

      V17_CRASH_ENGINE.capitalLocked,

    restartRecoveryRequired: true,

    tokenBlocked:

      V17_FINAL_LIVE.tokenBlocked,

    ramMB: Math.round(

      process.memoryUsage().rss / 1024 / 1024

    ),

    ramTargetMB: 250,

    ramWarningMB: 300,

    ramCriticalMB: 420,

    tradeEntryAllowed: false,

    autoOrder: false,

    autoPositionExit: false,

    manualTradeOnly: true,

    source: 'UPSTOX'

  };

}

// ==========================================
// CONFIGURATION LOGS
// ==========================================

console.log('[V17 CRASH PROTECTION LOADED]');

console.log('[UNCAUGHT EXCEPTION HANDLER READY]');

console.log('[UNHANDLED REJECTION HANDLER READY]');

console.log('[DUPLICATE CRASH PROTECTION READY]');

console.log('[EMERGENCY CAPITAL LOCK READY]');

console.log('[UPSTOX TOKEN PROTECTION READY]');

console.log('[RESTART RECOVERY REQUIRED]');

console.log('[PERSISTENT LEDGER VALIDATION REQUIRED]');

console.log('[RAM TARGET 250 MB]');

console.log('[RAM WARNING 300 MB]');

console.log('[RAM CRITICAL 420 MB]');

console.log('[FATAL EXIT CODE 1]');

console.log('[NO AUTOMATIC POSITION EXIT]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

console.log('[FINAL STARTUP EXECUTION PENDING]');

// ==========================================
// END OF PART 15B-3D
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15B-4A - FINAL STARTUP STATE
// ==========================================

const V17_FINAL_STARTUP = {

  starting: false,

  completed: false,

  failed: false,

  startedAt: null,

  completedAt: null,

  currentStage: 'WAITING',

  completedStages: [],

  errors: [],

  tradeEntryAllowed: false

};

// ==========================================
// STARTUP STAGE EXECUTION
// ==========================================

async function v17RunStartupStage(name, handler) {

  if (state.shuttingDown) {

    throw new Error('STARTUP_CANCELLED');

  }

  V17_FINAL_STARTUP.currentStage = name;

  console.log('[STARTUP STAGE]', name);

  const result = await handler();

  if (

    result !== true &&

    (!result || result.valid !== true)

  ) {

    throw new Error(

      'STARTUP_STAGE_FAILED: ' + name

    );

  }

  if (state.shuttingDown) {

    throw new Error('STARTUP_CANCELLED');

  }

  V17_FINAL_STARTUP.completedStages.push(name);

  console.log('[STARTUP STAGE PASSED]', name);

  return result;

}

// ==========================================
// STARTUP STATUS
// ==========================================

function v17GetFinalStartupStatus() {

  return {

    version: CONFIG.VERSION,

    starting: V17_FINAL_STARTUP.starting,

    completed: V17_FINAL_STARTUP.completed,

    failed: V17_FINAL_STARTUP.failed,

    currentStage: V17_FINAL_STARTUP.currentStage,

    completedStages: [

      ...V17_FINAL_STARTUP.completedStages

    ],

    errors: [...V17_FINAL_STARTUP.errors],

    startedAt: V17_FINAL_STARTUP.startedAt,

    completedAt: V17_FINAL_STARTUP.completedAt,

    ready: state.ready === true,

    ramMB: Math.round(

      process.memoryUsage().rss / 1024 / 1024

    ),

    source: 'UPSTOX',

    tradeEntryAllowed: false,

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ==========================================
// END OF PART 15B-4A
// ==========================================

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15B-4B - ADAPTER VALIDATION
// ==========================================

async function v17ValidateStartupConnections() {

  const errors = [];

  const registry = v17GetFinalAdapterStatus();

  if (!registry.allRegistered) {

    for (const name of registry.pending) {

      errors.push('MISSING_ENGINE: ' + name);

    }

  }

  if (!V17_FINAL_RECOVERY.adapter) {

    errors.push('RECOVERY_ADAPTER_MISSING');

  }

  if (!V17_FINAL_LIVE.adapter) {

    errors.push('LIVE_ADAPTER_MISSING');

  }

  if (!V17_FINAL_SCHEDULER.adapter) {

    errors.push('SCHEDULER_ADAPTER_MISSING');

  }

  if (!V17_FINAL_HTTP.adapter) {

    errors.push('HTTP_ADAPTER_MISSING');

  }

  if (

    typeof v17InitializeFinalShutdown !== 'function'

  ) {

    errors.push('SHUTDOWN_ENGINE_MISSING');

  }

  if (

    typeof v17InstallFinalCrashProtection !== 'function'

  ) {

    errors.push('CRASH_ENGINE_MISSING');

  }

  if (errors.length > 0) {

    console.error(

      '[STARTUP CONNECTION ERRORS]',

      errors

    );

    return {

      valid: false,

      errors

    };

  }

  const gate = await v17CheckFinalStartupGate();

  if (!gate.allowed) {

    console.error(

      '[FINAL STARTUP GATE REJECTED]',

      gate

    );

    return {

      valid: false,

      reason: 'STARTUP_GATE_REJECTED'

    };

  }

  return {

    valid: true,

    registeredEngines: registry.registeredCount,

    source: 'UPSTOX',

    autoOrder: false,

    manualTradeOnly: true

  };

}

// ==========================================
// END OF PART 15B-4B
// ==========================================
    
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15B-4C - FINAL STARTUP CONTROLLER
// ==========================================

async function v17StartApplication() {

  if (

    V17_FINAL_STARTUP.starting ||

    V17_FINAL_STARTUP.completed ||

    V17_FINAL_STARTUP.failed ||

    state.running ||

    state.shuttingDown

  ) {

    return {

      valid: false,

      reason: 'DUPLICATE_STARTUP_BLOCKED'

    };

  }

  V17_FINAL_STARTUP.starting = true;

  V17_FINAL_STARTUP.startedAt = Date.now();

  state.ready = false;

  state.validation.liveApproved = false;

  state.validation.liveDataVerified = false;

  let shutdownInitialized = false;

  try {

    console.log('================================');

    console.log(CONFIG.VERSION);

    console.log('[FINAL STARTUP STARTED]');

    console.log('[LIVE UPSTOX DATA ONLY]');

    console.log('[MANUAL TRADE ONLY]');

    console.log('[AUTO ORDER DISABLED]');

    console.log('================================');

    // 1. Validate configuration.

    await v17RunStartupStage(

      'PREFLIGHT',

      v17FinalPreflight

    );

    // 2. Validate actual adapter connections.

    await v17RunStartupStage(

      'ENGINE_CONNECTIONS',

      v17ValidateStartupConnections

    );

    // 3. Initialize safe shutdown.

    await v17RunStartupStage(

      'SAFE_SHUTDOWN',

      v17InitializeFinalShutdown

    );

    shutdownInitialized = true;

    // 4. Initialize crash protection.

    await v17RunStartupStage(

      'CRASH_PROTECTION',

      v17InstallFinalCrashProtection

    );

    // 5. Start HTTP server.

    await v17RunStartupStage(

      'HTTP_SERVER',

      v17StartFinalHTTPServer

    );

    // 6. Start low RAM monitoring.

    await v17RunStartupStage(

      'MEMORY_MONITOR',

      async () => {

        await startMemoryMonitor();

        return true;

      }

    );

    // 7. Recover persistent history.

    await v17RunStartupStage(

      'PERSISTENT_RECOVERY',

      v17RecoverPersistentState

    );

    // 8. Validate restart recovery.

    await v17RunStartupStage(

      'RISK_LEDGER_VALIDATION',

      v17ValidateRestartRecovery

    );

    // 9. Load instruments.

    await v17RunStartupStage(

      'INSTRUMENT_MASTER',

      async () => {

        await loadInstruments();

        return isInstrumentMasterReady() === true;

      }

    );

    // 10. Start Upstox live market engine.

    await v17RunStartupStage(

      'LIVE_WEBSOCKET',

      v17StartFinalLiveEngine

    );

    // 11. Start automatic scheduler.

    await v17RunStartupStage(

      'AUTOMATIC_SCHEDULER',

      v17StartFinalScheduler

    );

    // 12. Final readiness checks.

    await v17RunStartupStage(

      'FINAL_READINESS',

      async () => {

        const httpStatus =

          v17GetFinalHTTPStatus();

        const liveStatus =

          v17GetFinalLiveStatus();

        const schedulerStatus =

          await v17GetFinalSchedulerStatus();

        return (

          httpStatus.listening === true &&

          liveStatus.running === true &&

          schedulerStatus.running === true &&

          V17_FINAL_RECOVERY.completed === true &&

          !state.shuttingDown

        );

      }

    );

    state.running = true;

    state.ready = true;

    V17_FINAL_STARTUP.completed = true;

    V17_FINAL_STARTUP.completedAt = Date.now();

    V17_FINAL_STARTUP.currentStage = 'READY';

    console.log('================================');

    console.log('[V17 STARTUP COMPLETE]');

    console.log('[HTTP SERVER READY]');

    console.log('[RECOVERY VALIDATED]');

    console.log('[LIVE ENGINE STARTED]');

    console.log('[SCHEDULER STARTED]');

    console.log('[LIVE QUOTE VERIFICATION REQUIRED]');

    console.log('[CAPITAL LOCK RETAINED]');

    console.log('[LIVE ENTRY DISABLED]');

    console.log('[AUTO ORDER DISABLED]');

    console.log('[MANUAL TRADE ONLY]');

    console.log('================================');

    return {

      valid: true,

      ready: true,

      tradeEntryAllowed: false

    };

  } catch (error) {

    V17_FINAL_STARTUP.failed = true;

    V17_FINAL_STARTUP.errors.push(

      V17_FINAL_STARTUP.currentStage

    );

    V17_FINAL_STARTUP.currentStage = 'FAILED';

    state.ready = false;

    state.running = false;

    state.validation.liveApproved = false;

    state.validation.liveDataVerified = false;

    v17EmergencyCapitalLock('STARTUP_FAILED');

    logError('V17_FINAL_STARTUP', error);

    process.exitCode = 1;

    if (shutdownInitialized) {

      await v17SafeShutdown('STARTUP_FAILED');

    }

    return {

      valid: false,

      reason: 'STARTUP_FAILED',

      tradeEntryAllowed: false

    };

  } finally {

    V17_FINAL_STARTUP.starting = false;

  }

}

// ==========================================
// END OF PART 15B-4C
// ==========================================
  
// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 15B-4D - FINAL EXECUTION
// ==========================================

async function v17ExecuteFinalStartup() {

  try {

    const result = await v17StartApplication();

    if (!result || result.valid !== true) {

      console.error('[V17 STARTUP REJECTED]');

      process.exit(1);

    }

  } catch (error) {

    v17HandleFatalCrash(

      'FINAL_STARTUP_EXECUTION_FAILED'

    );

  }

}

// ==========================================
// STARTUP EXECUTION LOCK
// ==========================================

// Do not activate until all actual adapters
// are connected and integration tests pass.

 if (require.main === module) {
  (async () => {
    const preflight = v17FinalPreflight();
    const adapters = v17GetFinalAdapterStatus();

    if (preflight.valid && adapters.allRegistered) {
      await v17ExecuteFinalStartup();
      return;
    }

    state.ready = false;
    await startV17HTTPServer();
    console.warn('[V17 SCANNER WAIT]', {
      errors: preflight.errors,
      missingEngines: adapters.pending
    });
  })().catch(error => {
    console.error('[V17 SERVICE START FAILED]', error);
    process.exitCode = 1;
  });
 }

// ==========================================
// FINAL CONFIGURATION LOGS
// ==========================================

console.log('[V17 FINAL STARTUP CONTROLLER LOADED]');

console.log('[NIFTY CONFIGURED]');

console.log('[BANKNIFTY CONFIGURED]');

console.log('[SENSEX CONFIGURED]');

console.log('[FINNIFTY CONFIGURED]');

console.log('[NSE FNO UNIVERSE CONFIGURED]');

console.log('[NSE CASH SCANNER DISABLED]');

console.log('[BSE CASH SCANNER DISABLED]');

console.log('[MIDCPNIFTY DISABLED]');

console.log('[RAM TARGET 250 MB]');

console.log('[CAPITAL 120000]');

console.log('[MAX TRADE RISK 1200]');

console.log('[MAX DAILY LOSS 2400]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[AUTO HEDGE SELECTION DISABLED]');

console.log('[AUTO MARGIN VERIFICATION DISABLED]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

console.log('[ADAPTER CONNECTION REVIEW REQUIRED]');

console.log('[FINAL INTEGRATION TEST REQUIRED]');

console.log('[STARTUP EXECUTION LOCKED]');

// ==========================================
// END OF PART 15B-4D
// END OF SMART TRADE INDIA V17 PRO
// ==========================================
  
