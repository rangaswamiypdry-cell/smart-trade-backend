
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


 
// PART D — V22.4 AUTO FUTURES + OI + VOLUME
// MANUAL TRADING ONLY — NO AUTO ORDERS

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
const futureKeyCache = new Map();

const AUTO_FUTURES =
  process.env.FUTURES_AUTO_DISCOVERY === 'true';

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

    return new Date(ms).toISOString().slice(0, 10);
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

// Download Upstox instrument master.
// Cache only selected futures, not entire master.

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

  const parsed = JSON.parse(data.toString('utf8'));

  if (!Array.isArray(parsed)) {
    throw new Error('INVALID_INSTRUMENT_MASTER');
  }

  return parsed;
}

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

// Discover once per IST day.
// Explicit environment keys remain supported.

let discoveryPromise = null;
let discoveryDate = '';

async function refreshFutureKeys() {
  const today = istDate();

  if (discoveryDate === today) return;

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

    if (found > 0) {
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

// FUTURES OI + VOLUME CONFIRMATION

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

  const q = Object.values(raw?.data || {})[0];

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
  const previous = futureState.get(symbol);

  futureState.set(symbol, {
    key: contract.key,
    price,
    oi,
    volume,
    at: now
  });

  if (
    !previous ||
    previous.key !== contract.key
  ) {
    return {
      confirmed: false,
      reason: 'FUTURES_BASELINE_WARMING_UP',
      instrumentKey: contract.key,
      expiry: contract.expiry || null
    };
  }

  const elapsed = now - previous.at;

  if (elapsed > 5 * 60 * 1000) {
    return {
      confirmed: false,
      reason: 'FUTURES_BASELINE_TOO_OLD'
    };
  }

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
    sampledAt: new Date(now).toISOString()
  };
}

// EMA 9/15 + FUTURES CONFIRMATION

const signals = (cs, futures) => {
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

  const buyCross =
    previousDiff <= 0 && currentDiff > 0;

  const sellCross =
    previousDiff >= 0 && currentDiff < 0;

  const buyOK =
    buyCross &&
    futures.buildup === 'LONG_BUILDUP';

  const sellOK =
    sellCross &&
    futures.buildup === 'SHORT_BUILDUP';

  if (!buyOK && !sellOK) return [];

  const candle = cs[i];
  const side = buyOK ? 'BUY' : 'SELL';

  return [{
    time: candle.time,
    side,
    optionType: buyOK ? 'CE' : 'PE',
    entry: candle.close,
    sl: buyOK ? candle.low : candle.high,
    candleColor: '#277BFF',
    futuresBuildup: futures.buildup,
    oiChange: futures.oiChange,
    volumeDelta: futures.volumeDelta,
    reason:
      'EMA9/15 CROSS + FUTURES OI/VOLUME SNAPSHOT'
  }];
};



// PART E — HISTORICAL + TODAY INTRADAY CANDLES

async function getCandles(symbol) {
  const cacheKey = symbol + ':candles';
  const old = cache.get(cacheKey);

  if (old && Date.now() - old.at < 15000) {
    return old.value;
  }

  const key = encodeURIComponent(keyFor(symbol));

  const now = new Date();
  const to = now.toLocaleDateString('en-CA', {
    timeZone: 'Asia/Kolkata'
  });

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

  // Today's intraday candles take priority.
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

  const result = {
    symbol,
    source: 'UPSTOX',
    fetchedAt: new Date().toISOString(),
    historicalCount: historical.length,
    intradayCount: intraday.length,
    lastCandleIST,
    ageMinutes,
    candles: data,
    ema9: ema(data, 9),
    ema15: ema(data, 15),
    zones: zones(data),
    signals: []
  };

  console.log('[V22 CANDLE CHECK]', {
    symbol,
    historicalCount: historical.length,
    intradayCount: intraday.length,
    lastCandleIST,
    ageMinutes
  });

  cache.set(cacheKey, {
    at: Date.now(),
    value: result
  });

  return result;
}

// PART F — EXACT LIVE INSTRUMENT MATCHING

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

  const entries = Object.entries(raw?.data || {});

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
    ? +((change / previousClose) * 100).toFixed(2)
    : null;

      return [
        name,
        {
          ltp: last,
          previousClose,
          change,     
changePct,
          
          asOf: q?.last_trade_time || null,
          matched: !!found,
          warning: !found
            ? 'EXACT_INSTRUMENT_NOT_FOUND'
            : change === 0
              ? 'ZERO_CHANGE_VERIFY_PREVIOUS_CLOSE'
              : null
        }
      ];
    })
  );
}

// PART G — ACTIVE EXPIRY

async function getExpiries(symbol) {
  const key = encodeURIComponent(keyFor(symbol));

  const raw = await get(
    'https://api.upstox.com/v2/option/contract?instrument_key=' +
    key
  );

  const today = new Date().toLocaleDateString(
    'en-CA',
    { timeZone: 'Asia/Kolkata' }
  );

  const dates = [
    ...new Set(
      (raw?.data || [])
        .map(x => x.expiry || x.expiry_date)
        .filter(x =>
          typeof x === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(x) &&
          x >= today
        )
    )
  ].sort();

  return dates;
}

// PART H — CALL / PUT OPTION CHAIN

async function optionChain(symbol, expiry) {
  if (
    !expiry ||
    !/^\d{4}-\d{2}-\d{2}$/.test(expiry)
  ) {
    throw Error('Valid expiry required');
  }

  const today = new Date().toLocaleDateString(
    'en-CA',
    { timeZone: 'Asia/Kolkata' }
  );

  if (expiry < today) {
    throw Error('Expired option chain blocked');
  }

  const key = encodeURIComponent(keyFor(symbol));

  const url =
    `https://api.upstox.com/v2/option/chain?instrument_key=${key}&expiry_date=${encodeURIComponent(expiry)}`;

  const raw = await get(url);

  return (raw?.data || []).map(r => ({
    strike: r.strike_price,

    call: {
      ltp: r.call_options?.market_data?.ltp ?? null,
      oi: r.call_options?.market_data?.oi ?? null,
      volume: r.call_options?.market_data?.volume ?? null,
      greeks: r.call_options?.option_greeks || null,
      prevClose: num(
        r.call_options?.market_data?.prev_close_price ??
        r.call_options?.market_data?.close_price
      )
    },

    put: {
      ltp: r.put_options?.market_data?.ltp ?? null,
      oi: r.put_options?.market_data?.oi ?? null,
      volume: r.put_options?.market_data?.volume ?? null,
      greeks: r.put_options?.option_greeks || null,
      prevClose: num(
        r.put_options?.market_data?.prev_close_price ??
        r.put_options?.market_data?.close_price
      )
    }
  }));
}

 // PART H2 — OPTION CANDLES + CONFIRMED SIGNAL

const { makeOptionHandlers } =
  require('./option-chart-addon');

const optionHandlers = makeOptionHandlers({
  get,
  keyFor
});

async function getLiveSignal(symbol) {
  const candleData = await getCandles(symbol);

  const futures =
    await getFuturesConfirmation(symbol);

  // Never use a stale or unfinished candle for a
  // live signal.
  const nowSeconds = Math.floor(Date.now() / 1000);

  const completed = candleData.candles.filter(c =>
    c.time + 300 <= nowSeconds
  );

  const last = completed.at(-1);

  const lastAge = last
    ? nowSeconds - (last.time + 300)
    : Infinity;

  // Allow up to 10 minutes after candle completion.
  if (lastAge > 600) {
    return {
      symbol,
      signal: 'WAIT',
      reason: 'CANDLES_STALE',
      futures,
      signals: []
    };
  }

  if (!futures.confirmed) {
    return {
      symbol,
      signal: 'WAIT',
      reason: futures.reason,
      futures,
      signals: []
    };
  }

  const rows = signals(completed, futures);

  return {
    symbol,
    signal: rows.at(-1)?.side || 'WAIT',
    futures,
    signals: rows,
    candleColor: '#277BFF'
  };
}

// PART I — HTTP SERVER

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');

  if (u.pathname === '/') {
    const p = path.join(__dirname, 'index.html');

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
      version: 'V22.1',
      configured: !!TOKEN,
      manualOnly: true,
      indices: Object.keys(INDEX),
      time: new Date().toISOString()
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
    
if (u.pathname === '/api/live-signal') {
  return json(
    res,
    200,
    await getLiveSignal(symbol)
  );
}

if (u.pathname === '/api/option-candles') {
  const expiry = u.searchParams.get('expiry');
  const strike = u.searchParams.get('strike');
  const type = (
    u.searchParams.get('type') || ''
  ).toUpperCase();

  return json(
    res,
    200,
    await optionHandlers.optionCandles(
      symbol,
      expiry,
      strike,
      type
    )
  );
}
    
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
      });
    }

    if (u.pathname === '/api/options') {
      const expiry = u.searchParams.get('expiry');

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
    console.error('[V22.1]', e.message);

    return json(res, 503, {
      error: e.message,
      live: false
    });
  }
});

// PART J — START

server.listen(PORT, '0.0.0.0', () => {
  console.log(
    '[V22.1] SERVER STARTED',
    PORT,
    'MANUAL ONLY'
  );
});
