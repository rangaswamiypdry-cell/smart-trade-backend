'use strict';

const buyer = require('./buyer');
const insideBar = require('./inside-bar');
// V27: conservative order-flow estimates; never infer unclassified volume.
const M = 60000;
const B = 5 * M;
const DAY = 86400000;
const date = t => new Date(t + 19800000).toISOString().slice(0, 10);
const start = d => Date.parse(d + 'T09:15:00+05:30');
const round = x => Math.round(x * 100) / 100;
const steps = { NIFTY: 5, BANKNIFTY: 10, SENSEX: 10, FINNIFTY: 5 };

function profile(history, today, d, w) {
  const byTime = new Map();

  for (const [stamp, o, h, l, c, v] of [...history, ...today]) {
    const t = Date.parse(stamp);
    if (
      !Number.isFinite(t) || t % M ||
      ![o, h, l, c, v].every(Number.isFinite) ||
      l <= 0 || h < l || v < 0 || h - l > 5000
    ) continue;

    const offset = (t - start(date(t))) / M;
    if (offset >= 0 && offset < 375) byTime.set(t, { h, l, v });
  }

  const prev = [...byTime.keys()].map(date).filter(x => x < d).sort().pop();
  if (!prev) throw Error('NO_PREVIOUS_SESSION');

  const hist = new Map();

  for (const [day, n] of [[prev, 375], [d, 5]]) {
    for (let i = 0; i < n; i++) {
      const bar = byTime.get(start(day) + i * M);
      if (!bar) throw Error('MISSING_MINUTE ' + day + ' #' + i);

      const { l, h, v } = bar;
      if (!v) continue;

      for (let k = Math.floor(l / w) * w; k <= h; k += w) {
        const share = h === l
          ? 1
          : (Math.min(k + w, h) - Math.max(k, l)) / (h - l);

        if (share > 0) hist.set(k, (hist.get(k) || 0) + share * v);
      }
    }
  }

  const rows = [...hist].sort((a, b) => a[0] - b[0]);
  if (!rows.length) throw Error('NO_VOLUME');

  const volumes = rows.map(x => x[1]).sort((a, b) => a - b);
  const cutoff = volumes[Math.floor((rows.length - 1) * 0.2)];
  const zones = [];

  for (let i = 0; i < rows.length; i++) {
    const [lo, v] = rows[i];
    if (v > cutoff) continue;

    let end = i;
    while (
      end + 1 < rows.length &&
      rows[end + 1][0] === rows[end][0] + w &&
      rows[end + 1][1] <= cutoff
    ) end++;

    const hi = rows[end][0] + w;
    if (rows[i - 1]?.[0] === lo - w && rows[end + 1]?.[0] === hi) {
      zones.push({ lo, hi });
    }
    i = end;
  }

  return {
    prev,
    day: d,
    width: w,
    rows: rows.map(([p, v]) => [p, round(v)]),
    zones,
    minimum: rows.reduce((a, b) => a[1] <= b[1] ? a : b)[0]
  };
}

function evaluate(b, prior, prof) {
  const dir = Math.sign(b.c - b.o);
  const range = b.h - b.l;
  const stats = {
    time: b.t,
    open: b.o,
    high: b.h,
    low: b.l,
    close: b.c,
    volume: b.v,
    oi: b.oi,
    delta: b.buy - b.sell,
    classified: b.v ? round((b.buy + b.sell) / b.v) : 0,
    levels: Object.values(b.levels)
  };
  const fail = reason => ({ stats, reason });

  if (!prof) return fail('PROFILE_WAIT');
  if (!b.valid || prior.length < 2) return fail('WARMING_UP');

  const last = prior.at(-1);
  const older = prior.at(-2);
  const change = b.oi - last.oi;
  const previous = last.oi - older.oi;

  Object.assign(stats, {
    changeOI: change,
    previousChangeOI: previous,
    previousVolume: last.v,
    priceChange: round(b.c - last.c)
  });

  if (!prof.zones.length) return fail('NO_INTERNAL_LVN');
  if (!dir || dir * (b.c - last.c) <= 0) return fail('PRICE');
  if (change <= 0 || change <= previous) return fail('OI_CHANGE');
  if (!last.v || b.v < last.v * 1.5) return fail('VOLUME');
  if (
    !range || Math.abs(b.c - b.o) < range * 0.65 ||
    range < 1.25 * (last.h - last.l + older.h - older.l) / 2
  ) return fail('CANDLE_SIZE');
  if (dir * stats.delta <= 0 || b.buy + b.sell < b.v * 0.5) {
    return fail('DELTA_OR_COVERAGE');
  }

  const zone = prof.zones.find(z =>
    b.l < z.hi && b.h >= z.lo &&
    (dir > 0 ? b.c > z.hi : b.c < z.lo) &&
    stats.levels.some(r =>
      r.price >= z.lo && r.price < z.hi && r.samples >= 3 &&
      (dir > 0
        ? r.buy > 0 && r.buy >= 3 * r.sell
        : r.sell > 0 && r.sell >= 3 * r.buy)
    )
  );
  if (!zone) return fail('LVN_TOUCH_IMBALANCE_OR_CLOSE');

  return {
    reason: 'ARMED',
    stats,
    zone,
    dir,
    trigger: dir > 0 ? b.h : b.l,
    sl: dir > 0 ? b.l : b.h,
    expires: b.t + 2 * B
  };
}

function reset(s) {
  if (s.bar?.mark) {
    s.chart ??= [];
    const {t,o,h,l,c,v,mark} = s.bar;
    s.chart.push({t,o,h,l,c,v,mark,partial:true});
    s.chart = s.chart.slice(-75);
  }
  Object.assign(s, { last: null, bar: null, prior: [], check: null, signal: null });
}

function tick(s, m, now) {
  const t = Number(m.ltpc?.ltt);
  const p = Number(m.ltpc?.ltp);
  const v = Number(m.vtt);
  const oi = Number(m.oi);

  if (
    ![t, p, v, oi].every(Number.isFinite) ||
    p <= 0 || oi <= 0 || v < 0 || now - t > 10000 || t > now + 1000 ||
    t < start(s.day) || t >= start(s.day) + 375 * M
  ) return;

  const old = s.last;
  const q = m.marketLevel?.bidAskQuote?.[0];
  if (old && t < old.t) return;
  if (m.vtt == null || m.oi == null) return;
  const depth=(m.marketLevel?.bidAskQuote||[]).map(q=>({bid:Number(q.bidP),ask:Number(q.askP),buy:Number(q.bidQ),sell:Number(q.askQ)})).filter(q=>Object.values(q).every(Number.isFinite)&&q.bid>0&&q.ask>q.bid&&q.buy>=0&&q.sell>=0);
  if(depth.length){s.depth=depth;s.depthAt=now;}
  if (old && v === old.v) return;

  const slot = Math.floor(t / B) * B;
  const gap = !old || v < old.v || t - old.t > 15000;

  if (gap) {
    reset(s);
  }

  if (s.bar && slot > s.bar.t) {
    const b = s.bar;
    s.check = evaluate(b, s.prior, s.prof);

    if (b.valid || b.mark || b.v > 0) {
      s.chart ??= [];
      s.chart.push({
        t: b.t, o: b.o, h: b.h, l: b.l, c: b.c,
        v: b.v, partial: !b.valid, mark: b.mark
      });
      if (s.chart.length > 75) s.chart.shift();
    }

    s.prior = b.valid ? [...s.prior, b].slice(-2) : [];
    s.bar = null;
  }

  if (!s.bar) {
    s.bar = {
      t: slot, o: p, h: p, l: p, c: p, oi,
      v: 0, buy: 0, sell: 0, levels: {},
      valid: !gap && t - slot <= 15000
    };
  }

  const b = s.bar;
  const dv = gap ? 0 : v - old.v;
  b.h = Math.max(p, b.h);
  b.l = Math.min(p, b.l);
  b.c = p;
  b.oi = oi;
  b.v += dv;

  const price = Math.floor(p / s.w) * s.w;
  const row = b.levels[price] ??= { price, buy: 0, sell: 0, unknown: 0, samples: 0 };

  const deltaBefore=b.buy-b.sell;
  if (
    dv > 0 && dv === Number(m.ltpc.ltq) &&
    old.bid > 0 && old.ask > old.bid &&
    (p >= old.ask || p <= old.bid)
  ) {
    const side = p >= old.ask ? 'buy' : 'sell';
    row[side] += dv;
    b[side] += dv;
    row.samples++;
  } else {
    row.unknown += dv;
  }

  s.last = { t, p, v, oi, bid: Number(q?.bidP), ask: Number(q?.askP) };

  if(gap || !s.cvd || s.cvd.day!==s.day) s.cvd={day:s.day,total:0,points:[],classified:0,volume:0};
  s.cvd.total+=b.buy-b.sell-deltaBefore; s.cvd.classified+=Math.abs(b.buy-b.sell-deltaBefore);
  s.cvd.volume+=dv;
  if(!s.cvd.points.length || t-s.cvd.points.at(-1).t>=1000){s.cvd.points.push({t,p,value:s.cvd.total});s.cvd.points=s.cvd.points.slice(-600);}
  const a = s.check;
  if (a?.reason !== 'ARMED') return;

  if (now >= a.expires || a.dir * (p - a.sl) <= 0 || oi <= a.stats.oi - a.stats.changeOI) {
    a.reason = 'INVALIDATED';
    return;
  }
  if (a.dir * (p - a.trigger) <= 0) {
    delete a.wait;
    return;
  }

  // Require fresh, directional pressure in the actual trigger candle.
  const classified = b.buy + b.sell;
  if (!b.valid || b.v <= 0 || classified < b.v * 0.5 ||
      a.dir * (b.buy - b.sell) < classified * 0.15) {
    a.wait = 'V27_TRIGGER_FLOW_WAIT';
    return;
  }
  const setupRisk = Math.abs(a.trigger - a.sl);
  if (!(setupRisk > 0) || a.dir * (p - a.trigger) > setupRisk * 0.5) {
    a.reason = 'V27_LATE_ENTRY_BLOCK';
    return;
  }
  const type = a.dir > 0 ? 'CE' : 'PE';
  if (!s.chainAt || now - s.chainAt > 90000) {
    a.wait = 'CHAIN_STALE';
    return;
  }

  const opt = buyer.inspect(s.options?.[type], now);
  if (opt.reason !== 'BUYERS_ACTIVE' || Math.abs(opt.time - t) > 3000) {
    a.wait = opt.reason === 'BUYERS_ACTIVE' ? 'SYNC_WAIT' : opt.reason;
    return;
  }

  delete a.wait;
  b.mark = {
    type, strike: opt.strike, price: p, time: t,
    entry: opt.entry, sl: opt.sl, tp1: opt.tp1, tp2: opt.tp2
  };

  const risk = Math.abs(p - a.sl);
  a.reason = 'TRIGGERED';
  s.signal = {
    option: opt,
    symbol: s.symbol,
    key: s.key,
    side: a.dir > 0 ? 'LONG FUT' : 'SHORT FUT',
    time: t,
    entry: p,
    sl: a.sl,
    tp1: round(p + a.dir * risk),
    tp2: round(p + 2 * a.dir * risk),
    zone: a.zone,
    deltaEstimate: a.stats.delta,
    changeOI: a.stats.changeOI,
    volume: a.stats.volume,
    manualOnly: true
  };

  console.log('[FLOW BUY]', JSON.stringify(s.signal));
}

function chartData(s) {
  const map = new Map((s.history5 || []).map(b => [b.t, b]));

  for (const b of [...(s.chart || []), s.bar].filter(Boolean)) {
    const saved = map.get(b.t);
    map.set(b.t, {
      ...(saved || {
        t: b.t, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v,
        partial: b.partial || b.valid === false
      }),
      mark: b.mark || saved?.mark
    });
  }

  return [...map.values()].sort((a, b) => a.t - b.t).slice(-75);
}

async function history5(s, get, now) {
  if (s.nextHistory > now) return;
  s.nextHistory = now + 60000;

  const key = encodeURIComponent(s.key);
  const res = await get(
    'https://api.upstox.com/v3/historical-candle/intraday/' + key + '/minutes/5'
  );

  const rows = res.data.candles
    .map(([ts, o, h, l, c, v]) => ({ t: Date.parse(ts), o, h, l, c, v }))
    .filter(b =>
      [b.t, b.o, b.h, b.l, b.c, b.v].every(Number.isFinite) &&
      b.t >= start(s.day) && b.t + B <= now &&
      b.t < start(s.day) + 375 * M && b.v >= 0 && b.l > 0
    );

  if (rows.length) s.history5 = rows;
}

function create({ get, resolveFutureKey, sessionOpen, getExpiries, optionChain }) {
  const states = {};
  const symbols = Object.keys(steps);
  let busy = false;

  async function refresh() {
    if (busy || !sessionOpen()) return;
    busy = true;

    try {
      const now = Date.now();
      const day = date(now);

      for (const symbol of symbols) {
        let s = states[symbol];
        if (!s || s.day !== day) {
          s = states[symbol] = { day, symbol, w: steps[symbol] };
          reset(s);
        }

        try {
          if (!s.key) s.key = (await resolveFutureKey(symbol))?.key;
          if (!s.key) throw Error('FUTURE_KEY_WAIT');
          if (s.error === 'FUTURE_KEY_WAIT') delete s.error;

          try {
            s.expiry ??= (await getExpiries(symbol))[0];
            const rows = await optionChain(symbol, s.expiry);
            s.options = buyer.select(rows, s.expiry, s.options);
            s.chainAt = Date.now();
            delete s.chainError;
          } catch {
            s.chainError = 'CHAIN_UNAVAILABLE';
            s.options = {};
            s.chainAt = 0;
          }

          try {
            await history5(s, get, now);
          } catch {}

          if (s.prof || now < start(day) + B + 2000) continue;

          const base = 'https://api.upstox.com/v3/historical-candle/';
          const key = encodeURIComponent(s.key) + '/minutes/1';
          const hist = s.history ??= (await get(
            base + key + '/' + date(now - DAY) + '/' + date(now - 12 * DAY)
          )).data.candles;

          const intra = (await get(base + 'intraday/' + key)).data.candles;
          s.prof = profile(hist, intra, day, s.w);
          delete s.history;
          delete s.error;
        } catch (e) {
          s.error = e.message.slice(0, 100);
          if (
            (s.error.includes('MISSING_MINUTE') && !s.error.includes(day)) ||
            !s.history?.length
          ) delete s.history;
        }
      }
    } finally {
      busy = false;
    }
  }

  function status() {
    const now = Date.now();

    return symbols.map(symbol => {
      const s = states[symbol] || {};
      const b = s.bar;
      const state = !sessionOpen() ? 'CLOSED'
        : !s.key ? s.error || 'KEY_WAIT'
        : !s.last || now - s.last.t > 10000 ? 'STALE_OR_WAIT'
        : !s.prof ? s.error || 'PROFILE_WAIT'
        : s.check?.reason || 'WARMING_UP';

      return {
        options: ['CE', 'PE'].map(type => ({
          type,
          ...buyer.inspect(s.options?.[type], now)
        })),
        candles: chartData(s),
        insideBar: insideBar.analyze(chartData(s), s.check?.stats, s.last, sessionOpen(), now),
        chainError: s.chainError,
        symbol,
        key: s.key,
        state,
        error: s.error,
        profile: s.prof,
        depth: sessionOpen() && now-s.depthAt<=10000 ? s.depth : [],
        cvd: sessionOpen() && s.last && now-s.last.t<=10000 ? s.cvd : null,
        last: s.last,
        check: s.check,
        current: b && b.valid && s.last && now - s.last.t <= 10000 && {
          time: b.t,
          volume: b.v,
          delta: b.buy - b.sell,
          buyVolume: b.buy, sellVolume: b.sell,
          pressure: b.v>0 && (b.buy+b.sell)/b.v>=0.5 ? (b.buy>b.sell && b.buy>=3*b.sell?'CE':b.sell>b.buy && b.sell>=3*b.buy?'PE':'NEUTRAL') : 'UNKNOWN',
          classifiedVolume: b.buy + b.sell,
          coverage: b.v > 0 ? (b.buy + b.sell) / b.v : 0,
          dataQuality: 'BID_ASK_CLASSIFIED_ESTIMATE',
          levels: Object.values(b.levels)
        },
        lastAlert: s.signal,
        alertFresh: state === 'TRIGGERED' && now - s.signal?.time < 10000
      };
    });
  }

  return {
    refresh,
    status,
    keys: () => Object.values(states)
      .flatMap(s => [s.key, ...Object.values(s.options || {}).map(o => o.key)])
      .filter(Boolean),
    reset: () => Object.values(states).forEach(s => {
      reset(s);
      s.options = {};
      s.chainAt = 0;
    }),
    ingest(feeds) {
      if (!sessionOpen()) return;

      for (const s of Object.values(states)) {
        for (const o of Object.values(s.options || {})) {
          buyer.ingest(o, feeds[o.key]?.fullFeed?.marketFF, Date.now());
        }

        const m = feeds[s.key]?.fullFeed?.marketFF;
        if (m) tick(s, m, Date.now());
      }
    }
  };
}

module.exports = { chartData, create, profile, evaluate, tick, reset };
