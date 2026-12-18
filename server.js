
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 10000);
const TOKEN = process.env.UPSTOX_ACCESS_TOKEN || '';

const INDEX = {
  NIFTY: 'NSE_INDEX|Nifty 50',
  BANKNIFTY: 'NSE_INDEX|Nifty Bank',
  SENSEX: 'BSE_INDEX|SENSEX',
  FINNIFTY: 'NSE_INDEX|Nifty Fin Service'
};

const cache = new Map();
const valid = s => Object.hasOwn(INDEX, s);

const json = (res, status, data) => {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(JSON.stringify(data));
};

const get = async url => {
  if (!TOKEN) {
    throw Error('UPSTOX_ACCESS_TOKEN not configured');
  }

  const r = await fetch(url, {
    headers: {
      Authorization: 'Bearer ' + TOKEN,
      Accept: 'application/json'
    },
    signal: AbortSignal.timeout(12000)
  });

  const data = await r.json().catch(() => ({}));

  if (!r.ok) {
    throw Error(
      'Upstox HTTP ' + r.status + ' ' +
      JSON.stringify(data).slice(0, 180)
    );
  }

  return data;
};

const keyFor = s => INDEX[s];

const num = x =>
  x === null || x === undefined || x === ''
    ? null
    : Number.isFinite(Number(x))
      ? Number(x)
      : null;

// PART A — 5-MINUTE CANDLES

const candlesFrom = raw => {
  const arr = raw?.data?.candles || [];

  return arr.map(c => ({
    time: Math.floor(new Date(c[0]).getTime() / 1000),
    open: num(c[1]),
    high: num(c[2]),
    low: num(c[3]),
    close: num(c[4]),
    volume: num(c[5]) || 0
  }))
  .filter(c =>
    Number.isFinite(c.time) &&
    [c.open, c.high, c.low, c.close]
      .every(Number.isFinite)
  )
  .sort((a, b) => a.time - b.time);
};

// PART B — EMA ENGINE

const ema = (data, n) => {
  let v = null;
  const k = 2 / (n + 1);

  return data.map(c => {
    v = v === null
      ? c.close
      : c.close * k + v * (1 - k);

    return {
      time: c.time,
      value: +v.toFixed(2)
    };
  });
};

// PART C — SUPPLY / DEMAND

const zones = cs => {
  if (cs.length < 10) return [];

  const last = cs.slice(-50);
  const highs = last.map(c => c.high);
  const lows = last.map(c => c.low);

  const top = Math.max(...highs);
  const bottom = Math.min(...lows);
  const range = top - bottom;

  if (range <= 0) return [];

  return [
    {
      type: 'SUPPLY',
      low: +(top - range * 0.12).toFixed(2),
      high: top
    },
    {
      type: 'DEMAND',
      low: bottom,
      high: +(bottom + range * 0.12).toFixed(2)
    }
  ];
};
// PART 3 — AUTOMATIC FUTURES ENGINE
// MANUAL TRADING ONLY

const zlib = require('node:zlib');

const FUTURES = {
  NIFTY: process.env.NIFTY_FUT_KEY || '',
  BANKNIFTY: process.env.BANKNIFTY_FUT_KEY || '',
  SENSEX: process.env.SENSEX_FUT_KEY || '',
  FINNIFTY: process.env.FINNIFTY_FUT_KEY || ''
};

const FUTURE_NAMES = {
  NIFTY: ['NIFTY', 'NIFTY 50'],
  BANKNIFTY: ['BANKNIFTY', 'NIFTY BANK'],
  SENSEX: ['SENSEX'],
  FINNIFTY: ['FINNIFTY', 'NIFTY FIN SERVICE']
};

const futureState = new Map();
const futureResults = new Map();
const signalHistory = new Map();

function sessionOpen() {
  const d = new Date(Date.now() + 19800000);
  const m = d.getUTCHours()*60+d.getUTCMinutes();

  return d.getUTCDay() > 0 &&
    d.getUTCDay() < 6 &&
    m >= 555 && m < 930;
}

let polling = false;

async function pollFutures() {
  if (polling || !TOKEN) return;

  if (!sessionOpen()) {
    futureState.clear();
    futureResults.clear();
    return;
  }

  polling = true;

  try {
    await Promise.all(
      Object.keys(INDEX).map(async symbol => {
        try {
          const result =
            await getFuturesConfirmation(symbol);

          futureResults.set(symbol, {
            ...result,
            receivedAt: Date.now()
          });

          console.log(
            '[V25 FUTURES]',
            symbol,
            result.reason,
            JSON.stringify({oiChange:result.oiChange, volumeDelta:result.volumeDelta,
              buildup:result.buildup, samples:result.sampleCount, age:result.oldestSampleAgeSeconds,
              tradeAge:result.tradeAgeSeconds, key:result.instrumentKey})
          );

        } catch (e) {
          futureResults.delete(symbol);

          console.error(
            '[FUTURES]',
            symbol,
            e.message
          );
        }
      })
    );
  } finally {
    polling = false;
  }
}

const futureKeyCache = new Map();

const AUTO_FUTURES =
  process.env.FUTURES_AUTO_DISCOVERY !== 'false';

const normFutureName = value =>
  String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

function istDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());

  const obj = Object.fromEntries(
    parts.map(p => [p.type, p.value])
  );

  return `${obj.year}-${obj.month}-${obj.day}`;
}

function parseExpiry(value) {
  if (!value) return '';

  if (typeof value === 'number') {
    const ms = value < 1e11
      ? value * 1000
      : value;

    return new Date(ms)
      .toISOString().slice(0, 10);
  }

  const s = String(value);

  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    return s.slice(0, 10);
  }

  const d = new Date(s);

  return Number.isNaN(d.getTime())
    ? ''
    : d.toISOString().slice(0, 10);
}

async function downloadFutureMaster(exchange) {
  const url =
    'https://assets.upstox.com/market-quote/' +
    'instruments/exchange/' +
    exchange + '.json.gz';

  const response = await fetch(url, {
    signal: AbortSignal.timeout(30000)
  });

  if (!response.ok) {
    throw new Error(
      'INSTRUMENT_MASTER_HTTP_' + response.status
    );
  }

  const buffer = Buffer.from(
    await response.arrayBuffer()
  );

  const data =
    buffer[0] === 0x1f && buffer[1] === 0x8b
      ? zlib.gunzipSync(buffer)
      : buffer;

  const parsed = JSON.parse(
    data.toString('utf8')
  );

  if (!Array.isArray(parsed)) {
    throw new Error('INVALID_INSTRUMENT_MASTER');
  }

  return parsed;
}
// PART 4 — FUTURES CONTRACT DISCOVERY

async function discoverFutures(exchange) {
  const rows = await downloadFutureMaster(exchange);
  const today = istDate();

  const results = {};

  for (const symbol of Object.keys(FUTURE_NAMES)) {
    const expectedExchange =
      symbol === 'SENSEX' ? 'BSE' : 'NSE';

    if (exchange !== expectedExchange) continue;

    const aliases = FUTURE_NAMES[symbol].map(
      normFutureName
    );

    const matches = rows.filter(item => {
      const instrumentType =
        String(item.instrument_type || '')
          .toUpperCase();

      const segment =
        String(item.segment || '').toUpperCase();

      const expiry = parseExpiry(item.expiry);

      const underlying = normFutureName(
        item.underlying_symbol ||
        item.underlying_name ||
        item.name ||
        item.asset_symbol
      );

      const trading = normFutureName(
        item.trading_symbol
      );

      const nameMatches = aliases.some(alias =>
        underlying === alias ||
        (
          !underlying &&
          trading.startsWith(alias) &&
          trading.includes('FUT')
        )
      );

      return (
        instrumentType === 'FUT' &&
        segment.includes('_FO') &&
        expiry >= today &&
        nameMatches &&
        !!item.instrument_key
      );
    });

    matches.sort((a, b) =>
      parseExpiry(a.expiry).localeCompare(
        parseExpiry(b.expiry)
      )
    );

    if (matches.length) {
      results[symbol] = {
        key: matches[0].instrument_key,
        expiry: parseExpiry(matches[0].expiry)
      };
    }
  }

  return results;
}

let discoveryPromise = null;
let discoveryDate = '';

async function refreshFutureKeys() {
  const today = istDate();

  if (discoveryDate === today) return;
  if (discoveryDate !== today && !discoveryPromise) futureKeyCache.clear();

  if (discoveryPromise) {
    return discoveryPromise;
  }

  discoveryPromise = (async () => {
    const exchanges = ['NSE', 'BSE'];

    const results = await Promise.allSettled(
      exchanges.map(discoverFutures)
    );

    let found = 0;

    for (const result of results) {
      if (result.status !== 'fulfilled') {
        console.error(
          '[FUTURES DISCOVERY ERROR]',
          result.reason?.message
        );

        continue;
      }

      for (const [symbol, contract] of
        Object.entries(result.value)) {

        futureKeyCache.set(symbol, contract);
        found++;
      }
    }

    if (found > 0 && results.every(r=>r.status==='fulfilled')) {
      discoveryDate = today;
    }

    console.log(
      '[V22 FUTURES DISCOVERY]',
      found,
      'contracts found'
    );
  })();

  try {
    await discoveryPromise;
  } finally {
    discoveryPromise = null;
  }
}

async function resolveFutureKey(symbol) {
  const manualKey = FUTURES[symbol];

  if (manualKey) {
    return {
      key: manualKey,
      source: 'ENVIRONMENT'
    };
  }

  if (!AUTO_FUTURES) {
    return null;
  }

  await refreshFutureKeys();

  const contract = futureKeyCache.get(symbol);

  if (!contract) return null;

  return {
    ...contract,
    source: 'AUTO_DISCOVERY'
  };
}

// PART 5 — FUTURES OI + VOLUME CONFIRMATION

async function getFuturesConfirmation(symbol) {
  symbol = String(symbol || '').toUpperCase();

  let contract;

  try {
    contract = await resolveFutureKey(symbol);
  } catch (error) {
    return {
      confirmed: false,
      reason: 'FUTURES_DISCOVERY_FAILED',
      detail: error.message
    };
  }

  if (!contract?.key) {
    return {
      confirmed: false,
      reason: 'FUTURES_KEY_NOT_FOUND'
    };
  }

  let raw;

  try {
    raw = await get(
      'https://api.upstox.com/v2/market-quote/quotes' +
      '?instrument_key=' +
      encodeURIComponent(contract.key)
    );
  } catch (error) {
    return {
      confirmed: false,
      reason: 'FUTURES_QUOTE_ERROR',
      detail: error.message
    };
  }

  const q = Object.entries(raw?.data || {}).find(([k,v])=>[k,v.instrument_token,v.instrument_key].some(x=>normalKey(x)===normalKey(contract.key)))?.[1];

  if (!q) {
    return {
      confirmed: false,
      reason: 'FUTURES_QUOTE_MISSING'
    };
  }

  const price = num(q.last_price);
  const oi = num(q.oi);
  const volume = num(q.volume);

  if (
    price == null ||
    oi == null ||
    volume == null
  ) {
    return {
      confirmed: false,
      reason: 'FUTURES_FIELDS_MISSING'
    };
  }

  const now = Date.now();
  const rawTime = q.last_trade_time;

  const tradeTime =
    rawTime == null
      ? NaN
      : /^\d+$/.test(String(rawTime))
        ? Number(rawTime) *
          (Number(rawTime) < 1e11 ? 1000 : 1)
        : Date.parse(rawTime);

  if (
    !Number.isFinite(tradeTime) ||
    now - tradeTime > 120000 ||
    tradeTime > now + 5000
  ) {
    // Never use stale trades. Retain verified baselines for brief feed gaps.
    const retained = (futureState.get(symbol) || []).filter(x =>
      x.key === contract.key && x.day === istDate() && now - x.at <= 360000);
    futureState.set(symbol, retained);

    return {
      confirmed: false,
      reason: 'FUTURES_TRADE_STALE_OR_UNVERIFIED',
      instrumentKey: contract.key, sampleCount: retained.length,
      tradeAgeSeconds: Number.isFinite(tradeTime) ? Math.round((now-tradeTime)/1000) : null
    };
  }

  let samples = futureState.get(symbol) || [];
  if (!Array.isArray(samples) || samples.at(-1)?.key !== contract.key || samples.at(-1)?.day !== istDate() || volume < (samples.at(-1)?.volume ?? 0)) samples = [];
  samples.push({key:contract.key,day:istDate(),price,oi,volume,at:now});
  // Keep enough verified snapshots to tolerate polling jitter.
  samples = samples.filter(x => now - x.at <= 360000).slice(-30);
  futureState.set(symbol, samples);
  // Compare with the closest snapshot at least five minutes old.
  const previous = samples.filter(x => now - x.at >= 300000).at(-1);
  if (!previous) return {
    confirmed: false,
    reason: 'FUTURES_5MIN_WARMING_UP',
    price, oi, volume, instrumentKey: contract.key,
    sampleCount: samples.length,
    oldestSampleAgeSeconds: Math.round((now - samples[0].at) / 1000)
  };
  const priceChange = price - previous.price;
  const oiChange = oi - previous.oi;
  const volumeDelta = volume - previous.volume;

  if (volumeDelta < 0) {
    return {
      confirmed: false,
      reason: 'VOLUME_COUNTER_RESET'
    };
  }

  const buildup =
    priceChange > 0 && oiChange > 0
      ? 'LONG_BUILDUP'
      : priceChange < 0 && oiChange > 0
      ? 'SHORT_BUILDUP'
      : priceChange > 0 && oiChange < 0
      ? 'SHORT_COVERING'
      : priceChange < 0 && oiChange < 0
      ? 'LONG_UNWINDING'
      : 'NEUTRAL';

  const confirmed =
    oiChange > 0 &&
    volumeDelta > 0 &&
    (
      buildup === 'LONG_BUILDUP' ||
      buildup === 'SHORT_BUILDUP'
    );

  return {
    confirmed,
    reason: confirmed
      ? 'FUTURES_OI_VOLUME_PASS'
      : 'FUTURES_CONFIRMATION_WAIT',
    instrumentKey: contract.key,
    expiry: contract.expiry || null,
    source: contract.source,
    price,
    oi,
    volume,
    priceChange,
    oiChange,
    volumeDelta,
    buildup,
    tradeTime, baselineAt: previous.at, sampledAt: new Date(now).toISOString()
  };
           }
    
// PART 6 — EMA 9/15 + FUTURES CONFIRMATION

const signals = (cs, futures, diagnostics = {}) => {
  if (!Array.isArray(cs) || cs.length < 25) {
    return [];
  }

  if (!futures?.confirmed) return [];

  const e9 = ema(cs, 9);
  const e15 = ema(cs, 15);

  const i = cs.length - 1;

  if (
    !Number.isFinite(e9[i]?.value) ||
    !Number.isFinite(e15[i]?.value) ||
    !Number.isFinite(e9[i - 1]?.value) ||
    !Number.isFinite(e15[i - 1]?.value)
  ) {
    return [];
  }

  const previousDiff =
    e9[i - 1].value - e15[i - 1].value;

  const currentDiff =
    e9[i].value - e15[i].value;

  const buyCross = currentDiff > 0 && previousDiff <= 0;

  const sellCross = currentDiff < 0 && previousDiff >= 0;

  const buyContinuation = currentDiff > 0 && cs[i].close > e9[i].value &&
    e9[i].value > e9[i-1].value && cs[i].close > cs[i-1].high;
  const sellContinuation = currentDiff < 0 && cs[i].close < e9[i].value &&
    e9[i].value < e9[i-1].value && cs[i].close < cs[i-1].low;
  const buyOK = buyCross && futures.buildup === 'LONG_BUILDUP';
  const sellOK = sellCross && futures.buildup === 'SHORT_BUILDUP';
  Object.assign(diagnostics, {ema9:e9[i].value, ema15:e15[i].value, close:cs[i].close,
    buyCross,sellCross,buyContinuation,sellContinuation,buildup:futures.buildup,
    candleStart:cs[i].time});
  if (!buyOK && !sellOK) return [];

  const candle = cs[i];
  const side = buyOK ? 'BUY' : 'SELL';

  return [{
    time: candle.time,
    side,
    optionType: buyOK ? 'CE' : 'PE',

    entry: candle.close,

    sl: buyOK
      ? candle.low
      : candle.high,

    target: +(
      candle.close +
      (buyOK ? 1 : -1) *
      2 * Math.abs(
        candle.close -
        (buyOK ? candle.low : candle.high)
      )
    ).toFixed(2),

    candleColor: '#277BFF',

    futuresBuildup: futures.buildup,
    oiChange: futures.oiChange,
    volumeDelta: futures.volumeDelta,

    reason:
      'EMA9/15 RECENT CROSS OR CONTINUATION + FUTURES OI/VOLUME SNAPSHOT'
  }];
};

// PART 7 — HISTORICAL + INTRADAY CANDLES

async function getCandles(symbol) {
  const cacheKey = symbol + ':candles';
  const old = cache.get(cacheKey);

  if (old && Date.now() - old.at < 15000 && Math.floor(old.at/300000) === Math.floor(Date.now()/300000)) {
    return old.value;
  }

  const key = encodeURIComponent(keyFor(symbol));

  const now = new Date();

  const to = istDate();

  const from = new Date(
    now.getTime() - 12 * 86400000
  ).toLocaleDateString('en-CA', {
    timeZone: 'Asia/Kolkata'
  });

  const historicalURL =
    `https://api.upstox.com/v3/historical-candle/${key}/minutes/5/${to}/${from}`;

  const intradayURL =
    `https://api.upstox.com/v3/historical-candle/intraday/${key}/minutes/5`;

  const results = await Promise.allSettled([
    get(historicalURL),
    get(intradayURL)
  ]);

  const historical =
    results[0].status === 'fulfilled'
      ? candlesFrom(results[0].value)
      : [];

  const intraday =
    results[1].status === 'fulfilled'
      ? candlesFrom(results[1].value)
      : [];

  if (!historical.length && !intraday.length) {
    throw Error(
      'Historical and intraday candle requests failed: ' +
      results.map(r =>
        r.status === 'rejected'
          ? r.reason.message
          : 'EMPTY'
      ).join(' | ')
    );
  }

  const merged = new Map();

  for (const c of historical) {
    merged.set(c.time, c);
  }

  for (const c of intraday) {
    merged.set(c.time, c);
  }

  const data = [...merged.values()]
    .sort((a, b) => a.time - b.time)
    .slice(-350);

  const last = data.at(-1);

  const lastCandleIST = last
    ? new Date(last.time * 1000)
        .toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata'
        })
    : null;

  const ageMinutes = last
    ? Math.round(
        (Date.now() - last.time * 1000) / 60000
      )
    : null;

  const nowSeconds = Math.floor(
    Date.now() / 1000
  );

  const completed = data.filter(c =>
    c.time + 300 <= nowSeconds
  );

  const lastCompleted = completed.at(-1);

  const completedAge = lastCompleted
    ? nowSeconds - (lastCompleted.time + 300)
    : null;

  const fresh =
    completedAge !== null &&
    completedAge >= 0 &&
    completedAge <= 600 &&
    intraday.length > 0 &&
    results[1].status === 'fulfilled' &&
    sessionOpen();

  const result = {
    symbol,
    source: 'UPSTOX',
    fetchedAt: new Date().toISOString(),

    historicalCount: historical.length,
    intradayCount: intraday.length,

    lastCandleIST,
    ageMinutes,

    completedCount: completed.length,
    completedAgeSeconds: completedAge,

    fresh,

    dataStatus: fresh
      ? 'FRESH'
      : 'STALE_OR_MARKET_CLOSED',

    candles: data,

    ema9: ema(data, 9),
    ema15: ema(data, 15),

    zones: zones(data),

    signals: []
  };

  console.log('[V25 CANDLE CHECK]', {
    symbol,
    historicalCount: historical.length,
    intradayCount: intraday.length,
    lastCandleIST,
    ageMinutes,
    completedAgeSeconds: completedAge,
    fresh
  });

  cache.set(cacheKey, {
    at: Date.now(),
    value: result
  });

  return result;
    }

// PART 8 — LIVE INDEX QUOTES

const normalKey = x =>
  String(x || '')
    .replace(/:/g, '|')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

async function getQuotes() {
  const keys = Object.values(INDEX).join(',');

  const raw = await get(
    'https://api.upstox.com/v2/market-quote/quotes?instrument_key=' +
    encodeURIComponent(keys)
  );

  const entries = Object.entries(
    raw?.data || {}
  );

  return Object.fromEntries(
    Object.entries(INDEX).map(([name, key]) => {

      const found = entries.find(([k, v]) =>
        [
          k,
          v?.instrument_token,
          v?.instrument_key
        ].some(x =>
          normalKey(x) === normalKey(key)
        )
      );

      const q = found?.[1];

      const last = num(q?.last_price);

      const netChange = num(q?.net_change);

      const previousClose =
        last !== null && netChange !== null
          ? +(last - netChange).toFixed(2)
          : null;

      const change = netChange;

      const changePct =
        previousClose > 0 && change !== null
          ? +(
              (change / previousClose) * 100
            ).toFixed(2)
          : null;

      const rawTime = q?.last_trade_time || q?.timestamp;

      const tradeTime =
        rawTime == null
          ? NaN
          : /^\d+$/.test(String(rawTime))
            ? Number(rawTime) *
              (Number(rawTime) < 1e11 ? 1000 : 1)
            : Date.parse(rawTime);

      const ageSeconds =
        Number.isFinite(tradeTime)
          ? Math.round(
              (Date.now() - tradeTime) / 1000
            )
          : null;

      const fresh =
        !!found &&
        last !== null &&
        ageSeconds !== null &&
        ageSeconds >= 0 &&
        ageSeconds <= 120 &&
        sessionOpen();

      const direction =
        change === null
          ? 'UNKNOWN'
          : change > 0
            ? 'BULLISH'
            : change < 0
              ? 'BEARISH'
              : 'FLAT';

      return [
        name,
        {
          ltp: last,
          previousClose,
          change,
          changePct,

          direction,

          asOf: rawTime || null,

          ageSeconds,
          matched: !!found,
          fresh,

          dataStatus: fresh
            ? 'FRESH_REST'
            : 'STALE_OR_UNVERIFIED',

          warning: !found
            ? 'EXACT_INSTRUMENT_NOT_FOUND'
            : !fresh
              ? 'QUOTE_FRESHNESS_NOT_VERIFIED'
              : change === 0
                ? 'ZERO_CHANGE_VERIFY_PREVIOUS_CLOSE'
                : null
        }
      ];
    })
  );
        }

// PART 9 — AUTOMATIC OPTION EXPIRY FINDER

const expiryCache = new Map();

async function getExpiries(symbol) {
  const today = istDate();

  const old = expiryCache.get(symbol);

  if (
    old &&
    old.day === today &&
    Date.now() - old.at < 300000
  ) {
    return old.dates;
  }

  const key = encodeURIComponent(
    keyFor(symbol)
  );

  const raw = await get(
    'https://api.upstox.com/v2/option/contract' +
    '?instrument_key=' + key
  );

  const dates = [
    ...new Set(
      (raw?.data || [])
        .map(x => x.expiry || x.expiry_date)
        .map(parseExpiry)
        .filter(x =>
          /^\d{4}-\d{2}-\d{2}$/.test(x) &&
          x >= today
        )
    )
  ].sort();

  if (!dates.length) {
    console.warn(
      '[V25 EXPIRY WAIT]',
      symbol
    );
    return [];
  }

  expiryCache.set(symbol, {
    day: today,
    at: Date.now(),
    dates
  });

  console.log(
    '[V25 EXPIRY READY]',
    symbol,
    dates[0]
  );

  return dates;
          }

// PART 10 — LIVE CE / PE OPTION CHAIN

const optionChainCache = new Map();

function formatOption(option) {
  const m = option?.market_data || {};
  const g = option?.option_greeks || {};

  const ltp = num(m.ltp);
  const oi = num(m.oi);
  const previousOI = num(m.prev_oi);

  const bid = num(m.bid_price);
  const ask = num(m.ask_price);

  const prevClose = num(
    m.prev_close_price ??
    m.close_price
  );

  const change =
    ltp !== null && prevClose !== null
      ? +(ltp - prevClose).toFixed(2)
      : null;

  const changePct =
    prevClose > 0 && change !== null
      ? +(
          change / prevClose * 100
        ).toFixed(2)
      : null;

  const oiChange =
    oi !== null && previousOI !== null
      ? oi - previousOI
      : null;

  const spreadPct =
    bid > 0 && ask >= bid
      ? +(
          (ask - bid) /
          ((ask + bid) / 2) * 100
        ).toFixed(2)
      : null;

  return {
    instrumentKey:
      option?.instrument_key || null,

    ltp,
    prevClose,
    change,
    changePct,

    oi,
    previousOI,
    oiChange,

    volume: num(m.volume),

    bid,
    ask,

    bidQty: num(m.bid_qty),
    askQty: num(m.ask_qty),

    spreadPct,

    greeks: {
      delta: num(g.delta),
      gamma: num(g.gamma),
      theta: num(g.theta),
      vega: num(g.vega),
      iv: num(g.iv)
    }
  };
}

const pendingChains = new Map();
async function optionChain(symbol, expiry) {
  const id = JSON.stringify([symbol,expiry]);
  if (pendingChains.has(id)) return pendingChains.get(id);
  const task = loadChain(symbol, expiry);
  pendingChains.set(id,task);
  try { return await task; } finally { pendingChains.delete(id); }
}
async function loadChain(symbol, expiry) {
  if (!valid(symbol)) {
    throw Error('INVALID_SYMBOL');
  }

  if (
    !expiry ||
    !/^\d{4}-\d{2}-\d{2}$/.test(expiry)
  ) {
    throw Error('VALID_EXPIRY_REQUIRED');
  }

  const today = istDate();

  if (expiry < today) {
    throw Error('EXPIRED_OPTION_BLOCKED');
  }

  const cacheKey = symbol + ':' + expiry;

  const old = optionChainCache.get(cacheKey);

  if (old && Date.now() - old.at < 10000) {
    return old.rows;
  }

  const key = encodeURIComponent(
    keyFor(symbol)
  );

  const url =
    'https://api.upstox.com/v2/option/chain' +
    '?instrument_key=' + key +
    '&expiry_date=' +
    encodeURIComponent(expiry);

  const raw = await get(url);

  const rows = (raw?.data || [])
    .map(r => ({
      strike: num(r.strike_price),

      underlyingPrice:
        num(r.underlying_spot_price),

      pcr: num(r.pcr),

      call: formatOption(
        r.call_options
      ),

      put: formatOption(
        r.put_options
      )
    }))
    .filter(r =>
      Number.isFinite(r.strike)
    )
    .sort((a, b) =>
      a.strike - b.strike
    );

  if (!rows.length) {
    throw Error('OPTION_CHAIN_EMPTY');
  }

  optionChainCache.set(cacheKey, {
    at: Date.now(),
    rows
  });

  // Remove expired cache entries.

  for (const [k, v] of optionChainCache) {
    if (Date.now() - v.at > 60000) {
      optionChainCache.delete(k);
    }
  }

  console.log(
    '[V25 OPTION CHAIN READY]',
    symbol,
    expiry,
    'STRIKES:',
    rows.length
  );

  return rows;
}
  
// PART 11 — LIVE OPTION CANDLE CHART

const { makeOptionHandlers } =
  require('./option-chart-addon');

const optionHandlers = makeOptionHandlers({
  get,
  keyFor
});

async function getOptionCandles(
  symbol,
  expiry,
  strike,
  type
) {
  if (!valid(symbol)) {
    throw Error('INVALID_SYMBOL');
  }

  if (
    !expiry ||
    !/^\d{4}-\d{2}-\d{2}$/.test(expiry)
  ) {
    throw Error('INVALID_EXPIRY');
  }

  if (expiry < istDate()) {
    throw Error('EXPIRED_OPTION_BLOCKED');
  }

  if (
    !Number.isFinite(Number(strike)) ||
    Number(strike) <= 0
  ) {
    throw Error('INVALID_STRIKE');
  }

  type = String(type || '').toUpperCase();

  if (!['CE', 'PE'].includes(type)) {
    throw Error('INVALID_OPTION_TYPE');
  }

  const result =
    await optionHandlers.optionCandles(
      symbol,
      expiry,
      strike,
      type
    );

  console.log(
    '[V25 OPTION CHART]',
    symbol,
    expiry,
    strike,
    type
  );

  return result;
}

/* =========================================
   PART 12A - OPTION STRIKE SELECTION ENGINE
   MANUAL TRADING ONLY
========================================= */

const OPTION_CONFIG = {
  minDelta: 0.30,
  maxDelta: 0.40,
  maxSpread: 2,
  minPremium: 5,
  maxPremium: 1000,
  stopLoss: 0.20,
  target1: 0.30,
  target2: 0.50,
  maxRisk: 1200
};

const roundPrice = n => +n.toFixed(2);

async function selectOptionTrade(symbol, direction) {

  const wait = reason => ({
    status: 'WAIT',
    symbol,
    reason,
    manualOnly: true
  });

  if (!sessionOpen()) {
    return wait('MARKET_CLOSED');
  }

  if (!['BUY', 'SELL'].includes(direction)) {
    return wait('INVALID_DIRECTION');
  }

  try {

    const type = direction === 'BUY'
      ? 'CE' : 'PE';

    const expiries = await getExpiries(symbol);
    const expiry = expiries[0];

    if (!expiry) {
      return wait('EXPIRY_NOT_FOUND');
    }

    const chain = await optionChain(
      symbol, expiry
    );

    const candidates = [];

    for (const row of chain) {

      const spot = row.underlyingPrice;

      if (!Number.isFinite(spot)) continue;

      const option = type === 'CE'
        ? row.call : row.put;

      if (!option?.instrumentKey) continue;

      const otm = type === 'CE'
        ? row.strike > spot
        : row.strike < spot;

      if (!otm) continue;

      const delta = option.greeks?.delta;

      if (!Number.isFinite(delta)) continue;

      const absDelta = Math.abs(delta);

      if (
        absDelta < OPTION_CONFIG.minDelta ||
        absDelta > OPTION_CONFIG.maxDelta
      ) continue;

      if (
        !Number.isFinite(option.spreadPct) ||
        option.spreadPct > OPTION_CONFIG.maxSpread
      ) continue;

      if (
        !Number.isFinite(option.ask) ||
        option.ask < OPTION_CONFIG.minPremium ||
        option.ask > OPTION_CONFIG.maxPremium
      ) continue;

      if (!(option.volume > 0)) continue;

      candidates.push({
        strike: row.strike,
        spot,
        option,
        delta,
        score: Math.abs(absDelta - 0.35)
      });
    }

    candidates.sort((a, b) =>
      a.score - b.score ||
      a.option.spreadPct - b.option.spreadPct
    );

    if (!candidates.length) {
      return wait('NO_VALID_OPTION_STRIKE');
    }

    // Obtain actual contract lot size.

    const contracts = await get(
      'https://api.upstox.com/v2/option/contract' +
      '?instrument_key=' +
      encodeURIComponent(keyFor(symbol)) +
      '&expiry_date=' +
      encodeURIComponent(expiry)
    );

    for (const selected of candidates.slice(0, 5)) {

      const instrumentKey =
        selected.option.instrumentKey;

      const contract = (contracts.data || [])
        .find(c => c.instrument_key === instrumentKey);

      const lotSize = Number(contract?.lot_size);

      if (!Number.isInteger(lotSize) || lotSize <= 0) {
        continue;
      }

      // Verify live option quote.

      const raw = await get(
        'https://api.upstox.com/v2/market-quote/quotes' +
        '?instrument_key=' +
        encodeURIComponent(instrumentKey)
      );

      const quote = Object.entries(raw.data || {})
        .find(([k, v]) =>
          [k, v.instrument_token, v.instrument_key]
            .some(x =>
              normalKey(x) === normalKey(instrumentKey)
            )
        )?.[1];

      if (!quote) continue;

      const rawTime = quote.last_trade_time;

      const tradeTime = rawTime == null
        ? NaN
        : /^\d+$/.test(String(rawTime))
          ? Number(rawTime) *
            (Number(rawTime) < 1e11 ? 1000 : 1)
          : Date.parse(rawTime);

      const age = Date.now() - tradeTime;

      if (
        !Number.isFinite(age) ||
        age < 0 ||
        age > 15000
      ) continue;

      const ask = Number(
        quote.depth?.sell?.[0]?.price
      );

      const bid = Number(
        quote.depth?.buy?.[0]?.price
      );

      if (!(ask >= bid && bid > 0)) continue;

      const spreadPct =
        (ask - bid) / ((ask + bid) / 2) * 100;

      if (spreadPct > OPTION_CONFIG.maxSpread) {
        continue;
      }

      if (
        ask < OPTION_CONFIG.minPremium ||
        ask > OPTION_CONFIG.maxPremium
      ) continue;

      const entry = roundPrice(ask);

      const sl = roundPrice(
        entry * (1 - OPTION_CONFIG.stopLoss)
      );

      const tp1 = roundPrice(
        entry * (1 + OPTION_CONFIG.target1)
      );

      const tp2 = roundPrice(
        entry * (1 + OPTION_CONFIG.target2)
      );

      const riskPerLot = roundPrice(
        (entry - sl) * lotSize
      );

      if (riskPerLot > OPTION_CONFIG.maxRisk) {
        continue;
      }

      if (!sessionOpen()) {
        return wait('MARKET_CLOSED');
      }

      const result = {
        status: 'TRADE_READY',
        symbol,
        direction,
        action: 'BUY_' + type,
        optionType: type,
        strike: selected.strike,
        strikePrice: selected.strike,
        expiry,
        instrumentKey,
        delta: selected.delta,
        ltp: num(quote.last_price),
        bid,
        ask,
        spreadPct: roundPrice(spreadPct),
        entry,
        sl,
        stopLoss: sl,
        tp: tp1,
        tp1,
        tp2,
        target: tp1,
        target1: tp1,
        target2: tp2,
        lotSize,
        riskPerLot,
        reward1: roundPrice(
          (tp1 - entry) * lotSize
        ),
        reward2: roundPrice(
          (tp2 - entry) * lotSize
        ),
        priceType: 'OPTION_PREMIUM',
        quoteAgeSeconds: age / 1000,
        checkedAt: new Date().toISOString(),
        manualOnly: true,
        autoOrder: false
      };

      console.log(
        '[V25 OPTION TRADE READY]',
        JSON.stringify(result)
      );

      return result;
    }

    return wait(
      'OPTION_FRESHNESS_LIQUIDITY_OR_RISK_FILTER'
    );

  } catch (error) {

    console.error(
      '[V25 OPTION ERROR]',
      symbol,
      error.message
    );

    return wait('OPTION_SELECTION_ERROR');
  }
    }
      
// PART 12 — LIVE SIGNAL ENGINE

const signalLocks = new Map();

function getSignalHistory(symbol) {
  const old = signalHistory.get(symbol);

  if (!old || old.day !== istDate()) {
    signalHistory.set(symbol, {
      day: istDate(),
      rows: []
    });
  }

  return signalHistory.get(symbol).rows;
}

function saveSignal(symbol, signal) {
  const history = getSignalHistory(symbol);

  const exists = history.some(s =>
    s.time === signal.time &&
    s.side === signal.side
  );

  if (exists) return false;

  history.push({
    ...signal,
    confirmedAt: new Date().toISOString()
  });

  if (history.length > 75) {
    history.shift();
  }

  return true;
}

async function getLiveSignal(symbol) {
  if (!valid(symbol)) {
    throw Error('INVALID_SYMBOL');
  }

  if (signalLocks.has(symbol)) {
    return signalLocks.get(symbol);
  }

  const task = calculateLiveSignal(symbol);

  signalLocks.set(symbol, task);

  try {
    return await task;
  } finally {
    signalLocks.delete(symbol);
  }
}

async function calculateLiveSignal(symbol) {
  const history = getSignalHistory(symbol);

  const wait = (reason, futures = null) => ({
    symbol,
    signal: 'WAIT',
    reason,
    futures,
    signals: [],
    signalHistory: [...history],
    candleColor: '#277BFF',
    checkedAt: new Date().toISOString()
  });

  if (!sessionOpen()) {
    return wait('MARKET_CLOSED');
  }

  const candleData = await getCandles(symbol);

  const nowSeconds =
    Math.floor(Date.now() / 1000);

  const completed = candleData.candles.filter(
    c => c.time + 300 <= Math.min(nowSeconds, Date.parse(candleData.fetchedAt)/1000)
  );

  const last = completed.at(-1);

  if (!last || completed.length < 25) {
    return wait('CANDLES_WARMING_UP');
  }

  const lastAge =
    nowSeconds - (last.time + 300);

  if (
    lastAge < 0 ||
    lastAge > 60 ||
    !candleData.fresh
  ) {
    return wait('CANDLES_STALE');
  }

  const futures = futureResults.get(symbol);

  if (!futures) {
    return wait('FUTURES_WARMING_UP');
  }

  const futuresAge =
    Date.now() - futures.receivedAt;

  if (
    !Number.isFinite(futuresAge) ||
    futuresAge < 0 ||
    futuresAge > 35000
  ) {
    return wait(
      'FUTURES_SNAPSHOT_STALE',
      futures
    );
  }

  if (!futures.confirmed) {
    return wait(
      futures.reason,
      futures
    );
  }

  const checks = {};
  const rows = signals(completed, futures, checks);
  if (!rows.length) {
    const setup = checks.buyCross || checks.sellCross || checks.buyContinuation || checks.sellContinuation;
    return {...wait(setup ? 'EMA_FUTURES_DIRECTION_MISMATCH' :
      'NO_RECENT_CROSS_OR_CONTINUATION', futures), checks};
  }

  const latest = rows.at(-1);

  // V27: fail closed on unsynchronized or weak confirmation.
  const reject = reason => ({...wait(reason, futures), checks});
  const dir = latest.side === 'BUY' ? 1 : -1;
  const end = (last.time + 300) * 1000;
  const now = Date.now();
  if (!Number.isFinite(futures.tradeTime) || now - futures.tradeTime > 15000 ||
      Math.abs(futures.receivedAt - end) > 35000 ||
      Math.abs(futures.baselineAt - last.time * 1000) > 35000)
    return reject('V27_FUTURES_TIME_ALIGNMENT');
  const prev = completed.at(-2);
  const range = last.high - last.low;
  if (!(range > 0 && dir * (last.close - last.open) >= range * 0.6 &&
        dir * (last.close - (dir > 0 ? prev.high : prev.low)) > 0 &&
        dir * (last.close - checks.ema9) > 0))
    return reject('V27_CANDLE_BREAKOUT_WAIT');
  // Wilder RSI and ADX on completed index candles.
  let gain=0, loss=0, tr=0, plus=0, minus=0, adx=null, dxs=[];
  for(let j=1;j<completed.length;j++) {
    const a=completed[j], b=completed[j-1], d=a.close-b.close;
    const up=a.high-b.high, dn=b.low-a.low;
    const r=Math.max(a.high-a.low,Math.abs(a.high-b.close),Math.abs(a.low-b.close));
    const pp=up>dn&&up>0?up:0, mm=dn>up&&dn>0?dn:0;
    const g=Math.max(d,0), l=Math.max(-d,0);
    if(j<=14){gain+=g;loss+=l;tr+=r;plus+=pp;minus+=mm;}
    else {gain=gain-gain/14+g;loss=loss-loss/14+l;tr=tr-tr/14+r;plus=plus-plus/14+pp;minus=minus-minus/14+mm;}
    if(j>=14){const dx=plus+minus>0?100*Math.abs(plus-minus)/(plus+minus):0;
      if(adx===null){dxs.push(dx);if(dxs.length===14)adx=dxs.reduce((a,b)=>a+b,0)/14;}
      else adx=(adx*13+dx)/14;}
  }
  const rsi=gain+loss>0?100*gain/(gain+loss):50;
  Object.assign(checks,{rsi,adx});
  if(adx===null||adx<20||(dir>0?rsi<55:rsi>45)) return reject('V27_RSI_ADX_WAIT');
  // Futures volume and VWAP, not non-tradable index volume.
  const f = flow.status().find(x=>x.symbol===symbol);
  if(!f || f.key!==futures.instrumentKey || !f.last || now-f.last.t>10000)
    return reject('V27_FLOW_STALE');
  const bars=(f.candles||[]).filter(b=>b.t+300000<=now && marketDate(b.t)===istDate() && !b.partial);
  const fb=bars.find(b=>b.t===last.time*1000);
  const prior=bars.filter(b=>b.t<last.time*1000).slice(-20);
  if(!fb||prior.length<5) return reject('V27_FUTURES_VOLUME_WARMUP');
  const avg=prior.reduce((a,b)=>a+b.v,0)/prior.length;
  const vb=bars.filter(b=>b.t<=fb.t);
  const vol=vb.reduce((a,b)=>a+b.v,0);
  const vwap=vol>0?vb.reduce((a,b)=>a+(b.h+b.l+b.c)/3*b.v,0)/vol:null;
  Object.assign(checks,{volumeRatio:avg>0?fb.v/avg:null,futuresVwapEstimate:vwap});
  if(!(avg>0&&fb.v>=1.5*avg&&vwap!==null&&dir*(fb.c-vwap)>0&&dir*(fb.c-fb.o)>0))
    return reject('V27_VOLUME_VWAP_WAIT');
  const cur=f.current;
  const classified=(cur?.levels||[]).reduce((a,b)=>a+b.buy+b.sell,0);
  if(!cur||cur.time!==end||!(cur.volume>0&&classified>=cur.volume*0.5&&dir*cur.delta>0))
    return reject('V27_ORDER_FLOW_WAIT');
  const q=wsQuotes.get(symbol);
  if(!q||now-q.ms>10000||q.ms<end) return reject('V27_LIVE_INDEX_WAIT');
  const live=q.quote.ltp;
  const distance=Math.abs(latest.entry-latest.sl);
  if(!(dir*(live-(dir>0?last.high:last.low))>0 && dir*(live-latest.entry)<=distance*0.5))
    return reject('V27_BREAKOUT_OR_LATE_ENTRY_WAIT');
  if(history.some(x=>x.time===latest.time)||history.at(-1)?.side===latest.side)
    return reject('V27_DUPLICATE_TREND_BLOCK');
  latest.setupEntry=latest.entry;
  latest.entry=live;
  latest.target=+(live+dir*2*Math.abs(live-latest.sl)).toFixed(2);
  latest.reason='V27 STRICT CROSS + SYNCHRONIZED FUTURES + FLOW';
  latest.confirmationPrice=live;
  latest.setupCandleStart=last.time;
  const risk = Math.abs(
    latest.entry - latest.sl
  );

  if (
    !Number.isFinite(risk) ||
    risk <= 0
  ) {
    return wait(
      'INVALID_STOP_LOSS_DISTANCE',
      futures
    );
  }

  const isNew = saveSignal(
    symbol,
    latest
  );

  if (isNew) {
    console.log(
      '[V25 CONFIRMED SIGNAL]',
      JSON.stringify({
        symbol,
        side: latest.side,
        optionType: latest.optionType,
        entry: latest.entry,
        sl: latest.sl,
        target: latest.target,
        oiChange: latest.oiChange,
        volumeDelta: latest.volumeDelta,
        time: new Date(
          latest.time * 1000
        ).toISOString()
      })
    );
  }

  return {
    symbol,

    signal: latest.side,
    optionType: latest.optionType,

    entry: latest.entry,
    sl: latest.sl,
    target: latest.target,

    riskPoints: +risk.toFixed(2),

    riskReward: '1:2',

    priceType: 'INDEX',

    reason: latest.reason,

    futures,

    futuresAgeSeconds:
      Math.round(futuresAge / 1000),

    checks,
    newSignal: isNew,

    signals: rows,

    signalHistory: [
      ...getSignalHistory(symbol)
    ],

    candleColor: '#277BFF',

    checkedAt: new Date().toISOString(),

    manualOnly: true
  };
}

// AUTOMATIC SIGNAL SCANNER

const scannerResults = new Map();
const dashboardTrades = new Map();
function dashboardSignal(symbol, now, open) {
  const r = scannerResults.get(symbol);
  const wait = reason => ({signal:'WAIT',reason});
  if (!open) return wait('MARKET_CLOSED');
  if (!r) return wait('SCANNER_PENDING');
  if (now - Date.parse(r.checkedAt) > 45000 ||
      (r.signal !== 'WAIT' && (now-r.futures.receivedAt > 35000 ||
       now >= (r.signals[0].time + 360)*1000))) return wait('AWAITING_NEXT_SCAN');
  const {signal,reason,entry,sl,target,checkedAt,checks} = r;
  const record=dashboardTrades.get(symbol);
  const trade=record?.event===r.signals?.[0]?.time && record?.side===signal ? record.trade : null;
  const freshTrade=trade?.status==='TRADE_READY' && now-Date.parse(trade.checkedAt)>15000 ? {status:'WAIT',reason:'OPTION_QUOTE_EXPIRED'} : trade;
  return {signal,reason,entry,sl,target,checkedAt,checks,oiChange:r.futures?.oiChange,optionTrade:freshTrade};
}
let signalScanning = false;

async function scanAllSignals() {
  if (
    signalScanning ||
    !TOKEN ||
    !sessionOpen()
  ) return;

  signalScanning = true;

  try {
    for (const symbol of Object.keys(INDEX)) {
      try {
        const result =
          await getLiveSignal(symbol);

        scannerResults.set(symbol,result);
        if(result.signal === 'WAIT') { dashboardTrades.delete(symbol); }
        else {
          const event = result.signals?.[0]?.time;
          const side = result.signal;
          const record = {event,side,trade:{status:'WAIT',reason:'STRIKE_SELECTION_PENDING'}};
          dashboardTrades.set(symbol,record);
          selectOptionTrade(symbol,side).then(trade=>{
            if(dashboardTrades.get(symbol)===record) record.trade=trade;
          }).catch(()=>{record.trade={status:'WAIT',reason:'STRIKE_SELECTION_ERROR'};});
        }
        console.log(
          '[V25 SIGNAL]',
          symbol,
          result.signal,
          result.reason, JSON.stringify(result.checks || {})
        );

      } catch (error) {
        scannerResults.delete(symbol);
        console.error(
          '[V25 SIGNAL ERROR]',
          symbol,
          error.message
        );
      }
    }
  } finally {
    signalScanning = false;
  }
    }
         
// PART 13 — COMPLETE HTTP API SERVER

const liveBars = new Map();
let liveQuotes = {}, liveBusy = false, liveError = null;
async function pollLiveQuotes() {
  if (liveBusy || !TOKEN || !sessionOpen()) return;
  liveBusy = true;
  try {
    liveQuotes = await getQuotes(); liveError = null;
    for (const [symbol,q] of Object.entries(liveQuotes)) {
      if (!q.fresh || q.ltp == null) continue;
      const raw = q.asOf;
      const ms = /^\d+$/.test(String(raw)) ? Number(raw)*(Number(raw)<1e11?1000:1) : Date.parse(raw);
      if (!Number.isFinite(ms) || Date.now()-ms>10000) continue;
      const time = Math.floor(ms/300000)*300;
      const old = liveBars.get(symbol);
      if (old && ms <= old.tickTime) continue;
      const b = old && old.time===time ? {...old, high:Math.max(old.high,q.ltp),low:Math.min(old.low,q.ltp),close:q.ltp,tickTime:ms} : {time,open:q.ltp,high:q.ltp,low:q.ltp,close:q.ltp,tickTime:ms};
      liveBars.set(symbol,b);
    }
  } catch(e) { liveError=e.message; } finally {liveBusy=false;}
}
const flow = require('./momentum-flow').create({get,resolveFutureKey,sessionOpen,getExpiries,optionChain});
const refreshFlow=()=>{if(TOKEN)flow.refresh().then(syncMomentum).catch(e=>console.error('[FLOW]',e.message))};
const flowTimer=setInterval(refreshFlow,30000);
const radarEngine = require('./institutional');
const momentum = require('./momentum-blast')({sessionOpen,istDate,getExpiries,optionChain,resolveFutureKey,INDEX});
let momentumSubscribed = new Set();
function syncMomentum(){ if(!ws || ws.readyState!==1)return; const desired=new Set([...momentum.keys(),...flow.keys()]); for(const [method,keys] of [['unsub',[...momentumSubscribed].filter(k=>!desired.has(k))],['sub',[...desired].filter(k=>!momentumSubscribed.has(k))]]) if(keys.length)ws.send(Buffer.from(JSON.stringify({guid:'momentum-'+method,method,data:{mode:'full',instrumentKeys:keys}}))); momentumSubscribed=desired; }
const momentumRefreshTimer=setInterval(()=>momentum.refresh().then(syncMomentum).catch(e=>console.error('[MOMENTUM]',e.message)),60000);
const momentumScanTimer=setInterval(()=>momentum.scan(),5000);
let ws = null, wsState = 'STARTING', wsError = null, wsLast = 0, wsConnecting = false, wsRetry = 0;
const wsQuotes = new Map();
async function connectFeed(){
 if(!TOKEN || !sessionOpen() || wsConnecting || ws || Date.now()<wsRetry) return;
 wsConnecting=true;
 try {
  const protobuf=require('protobufjs');
  const root=await protobuf.load(path.join(__dirname,'MarketDataFeedV3.proto'));
  const Feed=root.lookupType('com.upstox.marketdatafeederv3udapi.rpc.proto.FeedResponse');
  const auth=await get('https://api.upstox.com/v3/feed/market-data-feed/authorize');
  const url=auth?.data?.authorized_redirect_uri;
  if(!url) throw Error('Missing authorized feed URL');
  const socket=new WebSocket(url); ws=socket; socket.binaryType='arraybuffer';
  socket.onopen=()=>{momentumSubscribed.clear();refreshFlow();momentum.refresh().then(syncMomentum).catch(e=>console.error('[MOMENTUM]',e.message));wsState='SUBSCRIBED';wsLast=Date.now();socket.send(Buffer.from(JSON.stringify({guid:'smart-v25',method:'sub',data:{mode:'full',instrumentKeys:Object.values(INDEX)}})));};
  socket.onmessage=e=>{try{
   
const msg=Feed.toObject(Feed.decode(new Uint8Array(e.data)),{longs:Number,enums:String});wsLast=Date.now();
flow.ingest(msg.feeds || {});
momentum.ingest(msg.feeds || {});
for(const [symbol,key] of Object.entries(INDEX)){
  
    const f=msg.feeds?.[key];const l=f?.fullFeed?.indexFF?.ltpc || f?.ltpc;if(!l)continue;
    const ms=Number(l.ltt),price=Number(l.ltp),cp=Number(l.cp);if(!Number.isFinite(price)||price<=0||!Number.isFinite(ms)||Math.abs(Date.now()-ms)>15000)continue;
    const old=wsQuotes.get(symbol);if(old&&ms<old.ms)continue;
    const change=cp>0?price-cp:null; const quote={ltp:price,previousClose:cp||null,change,changePct:cp>0?+(change/cp*100).toFixed(2):null,direction:change==null?'UNKNOWN':change>0?'BULLISH':change<0?'BEARISH':'FLAT',asOf:ms,fresh:true};
    const time=Math.floor(ms/300000)*300,b=old?.bar;
    const bar=b?.time===time?{...b,high:Math.max(b.high,price),low:Math.min(b.low,price),close:price,tickTime:ms}:{time,open:price,high:price,low:price,close:price,tickTime:ms};
    wsQuotes.set(symbol,{ms,quote,bar});wsState='LIVE';wsError=null;
   }
  }catch(err){wsError=err.message;}};
  socket.onerror=()=>{wsError='WebSocket transport error';socket.close();};
  socket.onclose=()=>{if(ws===socket)ws=null;wsState='RECONNECTING';wsRetry=Date.now()+10000;wsQuotes.clear();flow.reset();momentum.reset();momentumSubscribed.clear();};
 }catch(e){wsError=e.message;wsState='FALLBACK';wsRetry=Date.now()+30000;}finally{wsConnecting=false;}
}
const wsTimer=setInterval(()=>{if(ws && (!sessionOpen() || (wsLast && Date.now()-wsLast>45000)))ws.close();connectFeed();},5000);
const liveTimer=setInterval(pollLiveQuotes,1000);


// Independent approximate TPO profile from completed five-minute bars.
function profile(bars,bins=30,area=70){
 if(!bars.length)return null;
 const low=Math.min(...bars.map(b=>b.low)),high=Math.max(...bars.map(b=>b.high));
 if(high<=low)return null;
 const step=(high-low)/bins, counts=Array(bins).fill(0);
 for(const b of bars)for(let i=0;i<bins;i++)if(b.high>=low+i*step && b.low<=low+(i+1)*step)counts[i]++;
 const poc=counts.indexOf(Math.max(...counts));let l=poc,r=poc,n=counts[poc],total=counts.reduce((a,b)=>a+b,0);
 while(n<total*area/100&&(l>0||r<bins-1)){if(r===bins-1||(l>0&&counts[l-1]>=counts[r+1]))n+=counts[--l];else n+=counts[++r];}
 return {low,high,poc:low+(poc+.5)*step,val:low+l*step,vah:low+(r+1)*step,counts, bars:bars.length,demand:{low,high:low+l*step},supply:{low:low+(r+1)*step,high}};
}
const dayOf=b=>new Date(b.time*1000+19800000).toISOString().slice(0,10);
async function advanced(symbol){
 const d=await getCandles(symbol), completed=d.candles.filter(b=>b.time+300<=Date.now()/1000),day=dayOf(completed.at(-1)||{time:Date.now()/1000});
 const daily=completed.filter(b=>dayOf(b)===day);const dt=new Date(day+'T00:00:00Z');dt.setUTCDate(dt.getUTCDate()-((dt.getUTCDay()+6)%7));const week=dt.toISOString().slice(0,10);
 let vix=null;try{const k='v25-vix',old=cache.get(k);if(old&&Date.now()-old.at<30000)vix=old.value;else{const raw=await get('https://api.upstox.com/v2/market-quote/quotes?instrument_key='+encodeURIComponent('NSE_INDEX|India VIX'));const q=Object.values(raw.data||{})[0];const value=num(q?.last_price);vix=value===null?null:{value,regime:value<13?'LOW':value>20?'HIGH':'NORMAL',receivedAt:new Date().toISOString()};cache.set(k,{at:Date.now(),value:vix});}}catch(e){}
 return {symbol,day,fresh:d.fresh,daily:profile(daily),weekly:profile(completed.filter(b=>dayOf(b)>=week)),vix,method:'5-minute OHLC approximate TPO; zones outside value area; weekly limited to retained bars'};
}

const sessionHistory = new Map();
const IST_OFFSET = 19800000;
const ONE_DAY = 86400000;
const FIVE_MINUTES = 300000;
const marketDate = time => new Date(time + IST_OFFSET).toISOString().slice(0, 10);

async function getLastCompletedSession(instrumentKey, now) {
  const to = marketDate(now);
  const from = marketDate(now - 12 * ONE_DAY);
  const key = encodeURIComponent(instrumentKey);
  const base = 'https://api.upstox.com/v3/historical-candle/';
  const urls = [
    base + key + '/minutes/5/' + to + '/' + from,
    base + 'intraday/' + key + '/minutes/5'
  ];
  // A closed session can be present in either source.
  const results = await Promise.allSettled(urls.map(url => get(url)));
  const bars = new Map();
  const seenDays = new Set();

  for (const result of results) {
    if (result.status !== 'fulfilled') continue;
    for (const [stamp, o, h, l, c, v] of result.value?.data?.candles || []) {
      const t = Date.parse(stamp);
      if (!Number.isFinite(t) || ![o, h, l, c].every(Number.isFinite) || l <= 0 || h < l) continue;
      const day = marketDate(t);
      const close = Date.parse(day + 'T15:30:00+05:30');
      const open = Date.parse(day + 'T09:15:00+05:30');
      if (t < open || t + FIVE_MINUTES > close || close > now) continue;
      bars.set(t, { t, o, h, l, c, v: Number.isFinite(v) && v >= 0 ? v : 0 });
      seenDays.add(day);
    }
  }

  const day = [...seenDays].sort().pop();
  if (!day) {
    const authFailed = results.some(r =>
      r.status === 'rejected' && /HTTP 401|HTTP 403/.test(r.reason?.message || '')
    );
    throw Error(authFailed ? 'HISTORY_AUTH_REQUIRED' : 'NO_SESSION_HISTORY');
  }

  const candles = [...bars.values()]
    .filter(bar => marketDate(bar.t) === day)
    .sort((a, b) => a.t - b.t);
  const previousDays = [...seenDays].filter(value => value < day).sort();
  const previousDay = previousDays.at(-1);
  const previousClose = previousDay
    ? [...bars.values()].filter(bar => marketDate(bar.t) === previousDay)
        .sort((a, b) => a.t - b.t).at(-1)?.c ?? null
    : null;
  const last = candles.at(-1);
  const change = previousClose !== null ? last.c - previousClose : null;
  const changePct = previousClose > 0 ? change / previousClose * 100 : null;
  return {
    day, price: last.c, time: last.t + FIVE_MINUTES, candles,
    previousClose, change, changePct
  };
}

function fetchSessionHistory(symbol, now) {
  const when = new Date(now + IST_OFFSET);
  const slot = marketDate(now) + (when.getUTCHours() * 60 + when.getUTCMinutes() >= 930 ? ':close' : ':open');
  const old = sessionHistory.get(symbol);
  if (old?.pending || (old?.slot === slot && old.retryAt > now)) return;
  const item = { ...old, slot, pending: true, error: null };
  sessionHistory.set(symbol, item);

  const futures = async () => {
    const contract = await resolveFutureKey(symbol);
    if (!contract?.key) throw Error('FUTURE_KEY_WAIT');
    return { ...(await getLastCompletedSession(contract.key, now)), key: contract.key };
  };

  Promise.allSettled([
    getLastCompletedSession(INDEX[symbol], now),
    futures()
  ]).then(([spot, future]) => {
    if (spot.status === 'fulfilled') {
      const { day, price, time, previousClose, change, changePct } = spot.value;
      item.spot = {
        day, ltp: price, asOf: time, previousClose, change,
        changePct, historical: true
      };
    }
    if (future.status === 'fulfilled') item.future = future.value;
    const errors = [spot, future].filter(r => r.status === 'rejected').map(r => r.reason?.message);
    item.error = errors.includes('HISTORY_AUTH_REQUIRED') ? 'HISTORY_AUTH_REQUIRED'
      : errors.length ? 'SESSION_HISTORY_PARTIAL' : null;
    item.retryAt = Date.now() + (item.error ? 300000 : 3600000);
  }).finally(() => { item.pending = false; });
}

function markedBars(bars, x, history) {
  const bucket = t => Math.floor(t / 300000)*300000;
  const events = new Map(history.map(r=>[bucket(Date.parse(r.confirmedAt)),r]));
  const flowMarks = new Map((x.candles||[]).filter(b=>b.mark).map(b=>[b.t,b.mark]));
  return (bars||[]).map(b=>{
    const event = events.get(b.t);
    const mark = b.mark || flowMarks.get(b.t);
    return {...b,mark,indexMark:event && {side:event.side,time:Date.parse(event.confirmedAt),setupCandleStart:event.setupCandleStart,priceType:"INDEX",confirmationPrice:event.confirmationPrice}};
  });
}
function flowDashboardStatus() {
  const now = Date.now();
  const open = sessionOpen();
  return flow.status().map(x => {
    const quote = wsQuotes.get(x.symbol)?.quote;
    const liveSpot = quote && now - quote.asOf < 15000 && open ? quote : null;
    const liveCandles = open && x.candles?.length ? x.candles : null;
    if (TOKEN && (!liveSpot || !liveCandles)) fetchSessionHistory(x.symbol, now);
    const previous = sessionHistory.get(x.symbol);
    const history = getSignalHistory(x.symbol);
    const ms = momentum.status(x.symbol);
    const mom = ms.result;
    const bars = liveCandles || previous?.future?.candles || x.candles;

    return {
      ...x,
      scanner: dashboardSignal(x.symbol,now,open),
      spot: liveSpot || previous?.spot || null,
      candles: markedBars(bars, x, history),
      lastIndexSignal: history.at(-1),
      radar: open ? radarEngine.radar(ms.radar,x,mom,now) : {stage:"WAIT",reason:"MARKET_CLOSED"},
      momentumWatch: mom.status !== 'WAIT' && now-Date.parse(mom.asOf) <= 15000 ? mom : null,
      historyDay: liveCandles ? null : previous?.future?.day,
      historyKey: liveCandles ? null : previous?.future?.key,
      historyPending: Boolean(previous?.pending),
      historyError: previous?.error
    };
  });
}

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');

  if (u.pathname === '/api/flow') {
    return json(res, 200, { configured: Boolean(TOKEN), wsState, indices: flowDashboardStatus() });
  }
  if (u.pathname === '/flow') {
    const file=path.join(__dirname,'flow.html');
    if(!fs.existsSync(file))return json(res,404,{error:'flow.html missing'});
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
    return fs.createReadStream(file).pipe(res);
  }
  if (u.pathname === '/' || u.pathname === '/live') {
    const p = path.join(__dirname, u.pathname === '/live' ? 'live.html' : 'index.html');

    if (!fs.existsSync(p)) {
      return json(res, 404, {
        error: 'index.html missing'
      });
    }

    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store'
    });

    return fs.createReadStream(p).pipe(res);
  }

  if (u.pathname === '/api/status') {
    return json(res, 200, {
      version: 'V28',
      configured: !!TOKEN,
      manualOnly: true,
      indices: Object.keys(INDEX),
      time: new Date().toISOString()
    });
  }

  if (u.pathname === '/health') {
    return json(res, 200, {
      status: 'OK',
      version: 'V28',
      configured: !!TOKEN,
      marketOpen: sessionOpen(),
      uptime: process.uptime(),
      ramMB: Math.round(
        process.memoryUsage().rss / 1048576
      ),
      manualOnly: true
    });
  }

  if (!u.pathname.startsWith('/api/')) {
    return json(res, 404, {
      error: 'Not found'
    });
  }

  const symbol = (
    u.searchParams.get('symbol') || 'NIFTY'
  ).toUpperCase();

  if (!valid(symbol)) {
    return json(res, 400, {
      error: 'Invalid symbol'
    });
  }

  try {

    if (
      u.pathname === '/api/live-signal' ||
      u.pathname === '/api/signals'
    ) {
      return json(
        res,
        200,
        await getLiveSignal(symbol)
      );
    }

    if (u.pathname === '/api/option-candles') {
      const expiry =
        u.searchParams.get('expiry');

      const strike =
        u.searchParams.get('strike');

      const type = (
        u.searchParams.get('type') || ''
      ).toUpperCase();

      return json(
        res,
        200,
        await getOptionCandles(
          symbol,
          expiry,
          strike,
          type
        )
      );
    }

    if (u.pathname === '/api/live-chart') {
      const w=wsQuotes.get(symbol); if(wsState==='LIVE' && w && sessionOpen() && Date.now()-w.ms<=10000) return json(res,200,{symbol,quote:w.quote,candle:w.bar,fresh:true,source:'UPSTOX_WEBSOCKET_V3',wsState,wsError});
      const q=liveQuotes[symbol] || null, b=liveBars.get(symbol);
      const fresh=!!(b && Date.now()-b.tickTime<=10000 && sessionOpen() && !liveError && q?.fresh);
      return json(res,200,{symbol,quote:q,candle:fresh?b:null,fresh,source:'UPSTOX_REST_SAMPLED',error:liveError,wsState,wsError});
    }
    if (u.pathname === '/api/momentum') return json(res,200,momentum.status(symbol));
    if (u.pathname === '/api/profile') return json(res,200,await advanced(symbol));
    if (u.pathname === '/api/candles') {
      return json(
        res,
        200,
        await getCandles(symbol)
      );
    }

    if (u.pathname === '/api/quotes') {
      return json(res, 200, {
        source: 'UPSTOX',
        fetchedAt: new Date().toISOString(),
        indices: await getQuotes()
      });
    }

    if (u.pathname === '/api/expiries') {
      return json(res, 200, {
        symbol,
        expiries: await getExpiries(symbol)
      });    }

    if (u.pathname === '/api/options') {
      const expiry =
        u.searchParams.get('expiry');

      return json(res, 200, {
        symbol,
        expiry,
        rows: await optionChain(symbol, expiry)
      });
    }

    return json(res, 404, {
      error: 'Unknown API route'
    });

  } catch (e) {
    console.error('[V25]', e.message);

    return json(res, 503, {
      error: e.message,
      live: false
    });
  }
});
         
// PART 14 — FINAL SERVER START

// AUTOMATIC FUTURES POLLING

async function runCycle() {
  if (polling || signalScanning) return;
  try {
    await pollFutures();
    await scanAllSignals();
  } catch(error) { console.error('[V25 CYCLE ERROR]',error.message); }
}
const futuresTimer = setInterval(runCycle, 30000);

// RAM MONITOR

const memoryTimer = setInterval(() => {
  const ramMB = Math.round(
    process.memoryUsage().rss / 1048576
  );

  console.log(
    '[V25 RAM]',
    ramMB + ' MB'
  );

  if (ramMB > 250) {
    console.warn(
      '[V25 RAM WARNING]',
      'RAM ABOVE 250 MB'
    );
  }
}, 60000);

// SERVER START

server.listen(PORT, '0.0.0.0', () => {
  console.log(
    '[V28] SERVER STARTED',
    PORT,
    'MANUAL ONLY'
  );

  console.log('[V25] LIVE INDEX ENGINE READY');
  console.log('[V25] FUTURES ENGINE READY');
  console.log('[V25] EMA 9/15 ENGINE READY');
  console.log('[V25] OPTION CHAIN ENGINE READY');
  console.log('[V25] OPTION CHART ENGINE READY');
  console.log('[V25] SIGNAL SCANNER READY');
  console.log('[V25] BLUE CANDLE HISTORY READY');
  console.log('[V25] NO AUTO ORDER');

  runCycle();
});

// SAFE SHUTDOWN

function shutdown() {
  console.log('[V25] SAFE SHUTDOWN');

  clearInterval(flowTimer);clearInterval(momentumRefreshTimer); clearInterval(momentumScanTimer); clearInterval(liveTimer); clearInterval(wsTimer); if(ws)ws.close();
  clearInterval(futuresTimer);

  clearInterval(memoryTimer);

  server.close(() => {
    process.exit(0);
  });

  setTimeout(() => {
    process.exit(0);
  }, 5000).unref();
}

process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);

// END OF V25 SERVER.JS
