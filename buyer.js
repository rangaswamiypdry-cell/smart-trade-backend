'use strict';

const round = x => Math.round(x * 100) / 100;

function select(rows, expiry, old = {}) {
  const result = {};

  for (const type of ['CE', 'PE']) {
    const candidates = [];

    for (const r of rows) {
      const opt = type === 'CE' ? r.call : r.put;
      const delta = Math.abs(opt?.greeks?.delta);

      if (
        !opt?.instrumentKey ||
        !(r.underlyingPrice > 0) ||
        !(r.strike > 0) ||
        !(delta >= 0.30 && delta <= 0.40) ||
        !(opt.bid > 0 && opt.ask > opt.bid && opt.spreadPct <= 2) ||
        opt.ltp < 5 || opt.ltp > 1000 ||
        (type === 'CE'
          ? r.strike <= r.underlyingPrice
          : r.strike >= r.underlyingPrice)
      ) continue;

      candidates.push({
        key: opt.instrumentKey,
        type,
        expiry,
        strike: r.strike,
        delta
      });
    }

    const pick = candidates.find(x => x.key === old[type]?.key) ||
      candidates.sort((a, b) =>
        Math.abs(a.delta - 0.35) - Math.abs(b.delta - 0.35)
      )[0];

    if (pick) {
      result[type] = pick.key === old[type]?.key
        ? Object.assign(old[type], pick)
        : { ...pick, points: [] };
    }
  }

  return result;
}

function ingest(o, m, now) {
  if (!m) return;

  const t = Number(m.ltpc?.ltt);
  const p = Number(m.ltpc?.ltp);
  const v = Number(m.vtt);
  const oi = Number(m.oi);
  const q = m.marketLevel?.bidAskQuote?.[0];

  if (
    ![t, p, v, oi].every(Number.isFinite) ||
    p <= 0 || v <= 0 || oi <= 0 ||
    t > now + 500 || now - t > 5000
  ) return;

  let prev = o.last;
  if (prev && (t < prev.t || v === prev.v)) return;

  if (prev && (t - prev.t > 10000 || v < prev.v)) {
    o.points = [];
    prev = null;
  }

  const dv = prev ? v - prev.v : 0;
  const known = dv > 0 && Number(m.ltpc.ltq) === dv &&
    prev.bid > 0 && prev.ask > prev.bid;
  const buy = known && p >= prev.ask ? dv : 0;
  const sell = known && p <= prev.bid ? dv : 0;

  o.last = { t, p, v, oi, bid: Number(q?.bidP), ask: Number(q?.askP) };

  const sec = Math.floor(t / 1000);
  if (o.points.at(-1)?.sec !== sec) {
    o.points.push({ sec, buy: 0, sell: 0, n: 0 });
  }

  const point = o.points.at(-1);
  Object.assign(point, { t, p, v, oi });
  point.buy += buy;
  point.sell += sell;
  if (buy) point.n++;

  while (o.points[0].sec < sec - 72) o.points.shift();
}

function inspect(o, now) {
  if (!o) return { reason: 'NO_ELIGIBLE_STRIKE' };

  const { key, type, strike, expiry, delta, last: l, points } = o;
  const out = { key, type, strike, expiry, delta, premium: l?.p };
  const stop = reason => ({ ...out, reason });

  if (!l || now - l.t > 3000) return stop('OPTION_STALE');

  if (
    !(l.bid > 0 && l.ask > l.bid &&
      (l.ask - l.bid) * 200 / (l.ask + l.bid) <= 2 &&
      l.p >= 5 && l.p <= 1000)
  ) return stop('SPREAD_OR_PRICE');

  const end = Math.floor(l.t / 1000);
  const mid = points.findLast(x => x.sec <= end - 30);
  const first = points.findLast(x => x.sec <= end - 60);

  if (!mid || !first || mid.sec < end - 33 || first.sec < end - 63) {
    return stop('OPTION_WARMUP');
  }

  const recent = points.filter(x => x.sec > mid.sec);
  const sum = k => recent.reduce((a, x) => a + x[k], 0);
  const buy = sum('buy');
  const sell = sum('sell');
  const volume = l.v - mid.v;
  const prior = mid.v - first.v;

  Object.assign(out, {
    buy,
    sell,
    volume,
    prior,
    changeOI: l.oi - mid.oi,
    move: round(l.p - mid.p)
  });

  if (l.p <= mid.p || l.p <= points.at(-2)?.p) return stop('PREMIUM_WAIT');
  if (out.changeOI <= 0 || out.changeOI <= mid.oi - first.oi) {
    return stop('OPTION_OI_WAIT');
  }
  if (prior <= 0 || volume < 1.5 * prior) return stop('OPTION_VOLUME_WAIT');
  if (
    buy <= sell || buy < 3 * sell || buy + sell < volume * 0.5 ||
    sum('n') < 3 || !points.at(-1).buy
  ) return stop('BUYERS_WAIT');

  return {
    ...out,
    reason: 'BUYERS_ACTIVE',
    entry: l.p,
    sl: round(l.p * 0.8),
    tp1: round(l.p * 1.3),
    tp2: round(l.p * 1.5),
    time: l.t
  };
}

module.exports = { select, ingest, inspect };
