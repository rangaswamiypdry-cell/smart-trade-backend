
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


 // PART D — FUTURES OI + VOLUME CONFIRMATION

const FUTURES = {
  NIFTY: process.env.NIFTY_FUT_KEY || '',
  BANKNIFTY: process.env.BANKNIFTY_FUT_KEY || '',
  SENSEX: process.env.SENSEX_FUT_KEY || '',
  FINNIFTY: process.env.FINNIFTY_FUT_KEY || ''
};

// Configure current, non-expired futures instrument keys
// in Render Environment. Do not use spot index keys here.

const futureState = new Map();

async function getFuturesConfirmation(symbol) {
  const instrumentKey = FUTURES[symbol];

  if (!instrumentKey) {
    return {
      confirmed: false,
      reason: 'FUTURES_KEY_NOT_CONFIGURED'
    };
  }

  const url =
    'https://api.upstox.com/v2/market-quote/quotes?instrument_key=' +
    encodeURIComponent(instrumentKey);

  const raw = await get(url);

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

  if (price === null || oi === null || volume === null) {
    return {
      confirmed: false,
      reason: 'FUTURES_FIELDS_MISSING'
    };
  }

  const previous = futureState.get(symbol);

  futureState.set(symbol, {
    price,
    oi,
    volume,
    at: Date.now()
  });

  if (!previous) {
    return {
      confirmed: false,
      reason: 'FUTURES_BASELINE_WARMING_UP'
    };
  }

  const priceChange = price - previous.price;
  const oiChange = oi - previous.oi;

  // Exchange volume is normally cumulative.
  // Compare increments between samples.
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

  return {
    confirmed: true,
    price,
    oi,
    volume,
    priceChange,
    oiChange,
    volumeDelta,
    buildup,
    sampledAt: new Date().toISOString()
  };
}

const signals = (cs, futures) => {
  if (cs.length < 25) return [];

  if (!futures?.confirmed) return [];

  const e9 = ema(cs, 9);
  const e15 = ema(cs, 15);

  const i = cs.length - 1;
  const candle = cs[i];

  // Confirmed candles only.
  const prev = e9[i - 1].value - e15[i - 1].value;
  const current = e9[i].value - e15[i].value;

  const buyCross = prev <= 0 && current > 0;
  const sellCross = prev >= 0 && current < 0;

  const volumeOK = futures.volumeDelta > 0;
  const oiOK = futures.oiChange > 0;

  const buyOK =
    buyCross &&
    futures.buildup === 'LONG_BUILDUP' &&
    volumeOK &&
    oiOK;

  const sellOK =
    sellCross &&
    futures.buildup === 'SHORT_BUILDUP' &&
    volumeOK &&
    oiOK;

  if (!buyOK && !sellOK) return [];

  const side = buyOK ? 'BUY' : 'SELL';

  return [{
    time: candle.time,
    side,
    optionType: side === 'BUY' ? 'CE' : 'PE',
    entry: candle.close,
    sl: side === 'BUY'
      ? candle.low
      : candle.high,
    candleColor: '#277BFF',
    futuresBuildup: futures.buildup,
    oiChange: futures.oiChange,
    volumeDelta: futures.volumeDelta,
    reason: 'EMA CROSS + FUTURES OI + VOLUME'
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
