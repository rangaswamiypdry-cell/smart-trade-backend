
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

// PART D — BLUE ENTRY SIGNALS

const signals = cs => {
  if (cs.length < 25) return [];

  const a = ema(cs, 9);
  const b = ema(cs, 15);
  const out = [];

  for (let i = 20; i < cs.length; i++) {
    const prev = a[i - 1].value - b[i - 1].value;
    const now = a[i].value - b[i].value;

    const recent = cs.slice(i - 20, i)
      .reduce((s, c) => s + c.volume, 0) / 20;

    const volumeOK =
      recent > 0 &&
      cs[i].volume >= recent * 1.5;

    const side =
      prev <= 0 && now > 0 ? 'BUY' :
      prev >= 0 && now < 0 ? 'SELL' :
      null;

    if (side && volumeOK) {
      out.push({
        time: cs[i].time,
        side,
        entry: cs[i].close,
        sl: side === 'BUY'
          ? cs[i].low
          : cs[i].high,
        reason: 'EMA 9/15 CROSS + VOLUME'
      });
    }
  }

  return out.slice(-30);
};

// PART E — HISTORICAL CANDLES

async function getCandles(symbol) {
  const k = symbol + ':candles';
  const old = cache.get(k);

  if (old && Date.now() - old.at < 30000) {
    return old.value;
  }

  const now = new Date();

  const to = now.toISOString().slice(0, 10);

  const from = new Date(
    now.getTime() - 12 * 86400000
  ).toISOString().slice(0, 10);

  const key = encodeURIComponent(keyFor(symbol));

  const url =
    `https://api.upstox.com/v3/historical-candle/${key}/minutes/5/${to}/${from}`;

  const data = candlesFrom(await get(url));

  if (!data.length) {
    throw Error('No candles returned');
  }

  const result = {
    symbol,
    source: 'UPSTOX',
    fetchedAt: new Date().toISOString(),
    candles: data.slice(-350),
    ema9: ema(data, 9).slice(-350),
    ema15: ema(data, 15).slice(-350),
    zones: zones(data),
    signals: signals(data)
  };

  cache.set(k, {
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
      const previousClose = num(q?.ohlc?.close);

      const change =
        last !== null && previousClose !== null
          ? +(last - previousClose).toFixed(2)
          : null;

      return [
        name,
        {
          ltp: last,
          previousClose,
          change,
          changePct:
            change !== null && previousClose > 0
              ? +(100 * change / previousClose)
                  .toFixed(2)
              : null,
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
