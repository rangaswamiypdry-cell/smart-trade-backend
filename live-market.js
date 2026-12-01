
'use strict';

// ========================================
// SMART TRADE INDIA V14 PRO
// LIVE MARKET PART 1
// ========================================

const keys = {

  NIFTY: 'NSE_INDEX|Nifty 50',

  BANKNIFTY: 'NSE_INDEX|Nifty Bank',

  FINNIFTY: 'NSE_INDEX|Nifty Fin Service',

  SENSEX: 'BSE_INDEX|SENSEX'

};

// ========================================
// LIVE MARKET MODULE
// ========================================

module.exports = function createLiveMarket({

  token,

  signals,

  marketOpen

}) {

  let ws;

  let timer;

  let interval;

  let stopped = false;

  let connecting = false;

  let connected = false;

  let error = null;

  let attempts = 0;

  let lastUpdate = null;

  // ======================================
  // LOW MEMORY CACHE
  // ======================================

  const subscribed = new Set();

  const prices = new Map();

  const round = n =>

    Math.round(n * 100) / 100;

  // ======================================
  // LIVE SUBSCRIPTION CONFIGURATION
  // ======================================

  const desired = () => new Set([

    ...Object.values(keys),

    ...new Set(

      signals()

        .map(s => s.optionInstrumentKey)

        .filter(Boolean)

    )

  ].slice(0, 54));

  // ======================================
  // AUTOMATIC SUBSCRIPTION
  // ======================================

  function sync() {

    if (

      !connected ||

      !ws ||

      ws.readyState !== 1

    ) return;

    const want = desired();

    for (const [method, list] of [

      [

        'unsub',

        [...subscribed].filter(

          k => !want.has(k)

        )

      ],

      [

        'sub',

        [...want].filter(

          k => !subscribed.has(k)

        )

      ]

    ]) {

      if (!list.length) continue;

      ws.send(

        Buffer.from(

          JSON.stringify({

            guid:

              require('crypto').randomUUID(),

            method,

            data: {

              mode: 'ltpc',

              instrumentKeys: list

            }

          })

        )

      );

      for (const k of list) {

        if (method === 'sub') {

          subscribed.add(k);

        } else {

          subscribed.delete(k);

          prices.delete(k);

        }

      }

    }

  }

  // ======================================
  // AUTOMATIC RECONNECT
  // ======================================

  function retry() {

    if (stopped || timer) return;

    const delay = Math.min(

      120000,

      5000 * 2 ** Math.min(

        attempts++,

        5

      )

    );

    console.log(

      '[LIVE WS RECONNECT MS]',

      delay

    );

    timer = setTimeout(() => {

      timer = null;

      connect();

    }, delay);

  }
// ========================================
// LIVE MARKET PART 2
// UPSTOX WEBSOCKET V3 CONNECTION
// ========================================

async function connect() {

  if (stopped || connecting || ws) {

    return;

  }

  connecting = true;

  try {

    const WebSocket = require('ws');

    const protobuf = require('protobufjs');

    // ====================================
    // UPSTOX LTPC PROTOBUF DECODER
    // ====================================

    const decoder = protobuf.parse(`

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

        map<string, Feed> feeds = 2;

        int64 currentTs = 3;

      }

    `).root.lookupType('FeedResponse');

    // ====================================
    // ACCESS TOKEN VALIDATION
    // ====================================

    if (!token) {

      throw new Error(

        'UPSTOX_ACCESS_TOKEN missing'

      );

    }

    // ====================================
    // WEBSOCKET AUTHORIZATION
    // ====================================

    const response = await fetch(

      'https://api.upstox.com/v3/feed/market-data-feed/authorize',

      {

        headers: {

          Authorization: `Bearer ${token}`,

          Accept: 'application/json'

        },

        signal: AbortSignal.timeout(15000)

      }

    );

    if (!response.ok) {

      throw new Error(

        'Authorize HTTP ' + response.status

      );

    }

    const result = await response.json();

    const url =

      result.data?.authorized_redirect_uri;

    if (!url || !url.startsWith('wss://')) {

      throw new Error(

        'Missing authorized WebSocket URL'

      );

    }

    if (stopped) return;

    // ====================================
    // CONNECT LIVE WEBSOCKET
    // ====================================

    const socket = new WebSocket(url, {

      handshakeTimeout: 15000,

      maxPayload: 4 * 1024 * 1024

    });

    ws = socket;

    // ====================================
    // CONNECTION SUCCESS
    // ====================================

    socket.on('open', () => {

      connected = true;

      error = null;

      subscribed.clear();

      prices.clear();

      console.log('[LIVE WS CONNECTED]');

      console.log('[LIVE MODE LTPC]');

      console.log('[FOUR INDEXES ENABLED]');

      try {

        sync();

      } catch (e) {

        error = e.message;

        socket.terminate();

      }

    });

    // ====================================
    // RECEIVE LIVE MARKET DATA
    // ====================================

    socket.on('message', data => {

      try {

        const msg = decoder.decode(data);

        for (const [k, f] of Object.entries(

          msg.feeds || {}

        )) {

          if (

            !subscribed.has(k) ||

            !f.ltpc

          ) continue;

          const ltp = Number(f.ltpc.ltp);

          const cp = Number(f.ltpc.cp);

          if (

            !Number.isFinite(ltp) ||

            ltp <= 0

          ) continue;

          prices.set(k, {

            ltp,

            cp: cp > 0 ? cp : null,

            updatedAt: Date.now(),

            tradeTime:

              Number(f.ltpc.ltt) || null

          });

          lastUpdate = Date.now();

          attempts = 0;

          error = null;

        }

      } catch (e) {

        error = 'Decode: ' + e.message;

      }

    });

    // ====================================
    // WEBSOCKET ERROR PROTECTION
    // ====================================

    socket.on('error', e => {

      error = e.message;

      console.error(

        '[LIVE WS ERROR]',

        error

      );

    });

    // ====================================
    // AUTOMATIC RECONNECT
    // ====================================

    socket.on('close', code => {

      if (ws !== socket) return;

      ws = null;

      connected = false;

      subscribed.clear();

      error = 'WebSocket closed ' + code;

      console.log(

        '[LIVE WS DISCONNECTED]',

        code

      );

      retry();

    });

  } catch (e) {

    error = e.message;

    console.error(

      '[LIVE START ERROR]',

      error

    );

    retry();

  } finally {

    connecting = false;

  }

}

// ========================================
// LIVE MARKET PART 3
// LIVE PRICE + PROFIT LOSS
// ========================================

function quote(k) {

  const p = prices.get(k);

  const live = !!(

    connected &&

    marketOpen() &&

    p &&

    Date.now() - p.updatedAt <= 15000

  );

  const change = p && p.cp

    ? round(p.ltp - p.cp)

    : null;

  return {

    instrumentKey: k,

    ltp: p?.ltp ?? null,

    price: p?.ltp ?? null,

    change,

    changePercent: change !== null

      ? round(change / p.cp * 100)

      : null,

    live,

    updatedAt: p?.updatedAt ?? null,

    tradeTime: p?.tradeTime ?? null

  };

}

// ========================================
// LIVE DASHBOARD DATA
// ========================================

function data() {

  // FOUR INDEX LIVE PRICES

  const indexes = Object.entries(keys)

    .map(([symbol, k]) => ({

      symbol,

      ...quote(k)

    }));

  // LIVE OPTION PRICES

  const options = signals()

    .filter(s => s.optionInstrumentKey)

    .slice(0, 50)

    .map(s => {

      const q = quote(

        s.optionInstrumentKey

      );

      const entry = Number(

        s.optionEntry ?? s.entry

      );

      const lot = Number(s.lotSize);

      const selling = String(

        s.action || ''

      ).endsWith('SELL');

      // ==================================
      // ESTIMATED PROFIT / LOSS PER LOT
      // ==================================

      const pnl =

        q.live && entry > 0 && lot > 0

          ? round(

              (

                selling

                  ? entry - q.ltp

                  : q.ltp - entry

              ) * lot

            )

          : null;

      return {

        symbol: s.symbol,

        action: s.action,

        strike: s.strike,

        expiry: s.expiry,

        entry: s.optionEntry ?? s.entry,

        lotSize: s.lotSize,

        ...q,

        pnlPerLot: pnl

      };

    });

  return {

    status: 'SUCCESS',

    connected,

    source: 'UPSTOX_WEBSOCKET_V3',

    lastUpdate,

    error,

    indexes,

    options

  };

}

// ========================================
// START AND STOP LIVE MARKET
// ========================================

return {

  start() {

    if (interval) return;

    stopped = false;

    connect();

    // SUBSCRIPTION SYNC EVERY SECOND

    interval = setInterval(() => {

      try {

        sync();

      } catch (e) {

        error = e.message;

        ws?.terminate();

      }

    }, 1000);

    console.log(

      '[LIVE MARKET ENGINE STARTED]'

    );

  },

  stop() {

    stopped = true;

    connected = false;

    clearInterval(interval);

    clearTimeout(timer);

    interval = null;

    timer = null;

    ws?.terminate();

    subscribed.clear();

    prices.clear();

    console.log(

      '[LIVE MARKET ENGINE STOPPED]'

    );

  },

  data

};

};


