
'use strict';

// V27 Momentum Blast Engine
// WATCH ONLY - NO AUTO ORDER

module.exports = function createMomentum({
  sessionOpen,
  istDate,
  getExpiries,
  optionChain,
  resolveFutureKey,
  INDEX
}) {
  const groups = new Map();
  const ticks = new Map();
  const results = new Map();
  const lastAlert = new Map();

  let busy = false;
  let day = '';
  let error = null;

  const finite = x =>
    typeof x === 'number' && Number.isFinite(x);

  const pct = (a, b) =>
    b > 0 ? (a / b - 1) * 100 : 0;

  async function refresh() {
    if (busy || !sessionOpen()) return;
    busy = true;

    try {
      if (day !== istDate()) {
        groups.clear();
        ticks.clear();
        results.clear();
        lastAlert.clear();
        day = istDate();
      }

      for (const symbol of Object.keys(INDEX)) {
        try {
          const expiry = (await getExpiries(symbol))[0];
          if (!expiry) continue;

          const rows = await optionChain(symbol, expiry);
          const spot = rows.find(
            r => r.underlyingPrice > 0
          )?.underlyingPrice;

          if (!spot) continue;

          const near = [...rows]
            .sort((a, b) =>
              Math.abs(a.strike - spot) -
              Math.abs(b.strike - spot)
            )
            .slice(0, 3);

          const future = await resolveFutureKey(symbol);

          groups.set(symbol, {
            expiry,
            future: future?.key,
            at: Date.now(),
            options: near.flatMap(r =>
              [
                ['CE', r.call],
                ['PE', r.put]
              ]
                .filter(([, o]) => o?.instrumentKey)
                .map(([type, o]) => ({
                  type,
                  strike: r.strike,
                  key: o.instrumentKey
                }))
            )
          });
        } catch (e) {
          error = e.message;
        }
      }

      const wanted = new Set(keys());

      for (const k of ticks.keys()) {
        if (!wanted.has(k)) ticks.delete(k);
      }
    } finally {
      busy = false;
    }
  }

  function keys() {
    return [
      ...new Set(
        [...groups.values()]
          .flatMap(g => [
            g.future,
            ...g.options.map(o => o.key)
          ])
          .filter(Boolean)
      )
    ];
  }

  function ingest(feeds) {
    if (!sessionOpen()) return;

    const now = Date.now();

    for (const key of keys()) {
      const f = feeds?.[key]?.fullFeed?.marketFF;
      if (!f) continue;

      const l = f.ltpc;
      const t = Number(l?.ltt);
      const p = Number(l?.ltp);
      const v = Number(f.vtt);
      const oi = Number(f.oi);

      if (
        !finite(t) ||
        Math.abs(now - t) > 10000 ||
        !finite(p) ||
        p <= 0 ||
        f.vtt == null ||
        !finite(v)
      ) continue;

      const book = f.marketLevel?.bidAskQuote?.[0];
      const bid = Number(book?.bidP);
      const ask = Number(book?.askP);

      let a = ticks.get(key) || [];
      const prev = a.at(-1);

      if (prev && t <= prev.t) continue;
      if (prev && v < prev.v) a = [];

      if (
        a.at(-1) &&
        t - a.at(-1).t < 1000
      ) continue;

      a.push({
        t,
        p,
        v,
        oi: f.oi == null ? null : oi,
        bid,
        ask,
        gamma: Number(f.optionGreeks?.gamma),
        delta: Number(f.optionGreeks?.delta)
      });

      ticks.set(
        key,
        a.filter(x => t - x.t <= 250000)
          .slice(-260)
      );
    }
  }

  function window(key) {
    const a = ticks.get(key) || [];
    const n = a.at(-1);

    if (!n || Date.now() - n.t > 10000) {
      return null;
    }

    const b = a.filter(
      x => x.t <= n.t - 15000
    ).at(-1);

    const c = a.filter(
      x => x.t <= n.t - 75000
    ).at(-1);

    if (
      !b ||
      !c ||
      n.t - b.t > 25000 ||
      b.t - c.t > 75000
    ) return null;

    const base = b.v - c.v;
    const recent = n.v - b.v;

    const previous = a.filter(
      x => x.t >= c.t && x.t <= b.t
    );

    return {
      n,
      b,
      c,
      move: pct(n.p, b.p),
      ratio: base > 0
        ? recent / (n.t - b.t) /
          (base / (b.t - c.t))
        : null,
      oi: finite(n.oi) && finite(b.oi)
        ? n.oi - b.oi
        : null,
      high: Math.max(
        ...previous.map(x => x.p)
      ),
      low: Math.min(
        ...previous.map(x => x.p)
      )
    };
  }

  function scan() {
    if (!sessionOpen()) {
      results.clear();
      return;
    }

    for (const [symbol, g] of groups) {
      const candidates = [];
      const f = window(g.future);

      if (!f || Date.now() - g.at > 180000) {
        results.set(symbol, {
          status: 'WAIT',
          reason: 'FUTURES_OR_CONTRACT_WARMUP'
        });
        continue;
      }

      for (const o of g.options) {
        const w = window(o.key);
        if (!w) continue;

        const n = w.n;
        const sign = o.type === 'CE' ? 1 : -1;

        const spread =
          n.bid > 0 && n.ask >= n.bid
            ? 100 * (n.ask - n.bid) /
              ((n.ask + n.bid) / 2)
            : Infinity;

        if (
          spread > 2 ||
          f.move * sign <= 0 ||
          w.move <= 0 ||
          Math.abs(f.n.t - n.t) > 3000 ||
          !finite(f.oi) || f.oi <= 0 ||
          w.ratio === null ||
          f.ratio === null
        ) continue;

        const checks = {
          futureMove: f.move * sign >= 0.025,
          futureVolume: f.ratio >= 2,
          optionMove: w.move >= 2,
          optionVolume: w.ratio >= 3,
          oiChange: f.oi > 0,
          breakout: sign === 1
            ? f.n.p > f.high
            : f.n.p < f.low,
          optionBreakout: n.p > w.high,
          delta:
            finite(n.delta) &&
            n.delta * sign > 0 &&
            Math.abs(n.delta) >= 0.25 &&
            Math.abs(n.delta) <= 0.8
        };

        const weights = [
          15, 15, 15, 20,
          10, 10, 10, 5
        ];

        const score = Object.values(checks)
          .reduce(
            (s, x, i) =>
              s + (x ? weights[i] : 0),
            0
          );

        const status =
          score === 100 &&
          checks.breakout &&
          checks.optionBreakout &&
          checks.optionVolume
            ? 'BREAKOUT_WATCH'
            : score >= 70
              ? 'EARLY_WARNING'
              : 'WAIT';

        candidates.push({
          ...o,
          expiry: g.expiry,
          status,
          score,
          checks,
          premium: n.p,
          spreadPct: spread,
          optionVolumeRatio: w.ratio,
          futuresVolumeRatio: f.ratio,
          futuresOIChange: f.oi,
          futuresBuildup: sign === 1 ? 'LONG_BUILDUP' : 'SHORT_BUILDUP',
          gamma: finite(n.gamma)
            ? n.gamma : null,
          delta: finite(n.delta)
            ? n.delta : null,
          asOf: new Date(n.t).toISOString(),
          manualOnly: true
        });
      }

      candidates.sort(
        (a, b) => b.score - a.score
      );

      const best = candidates[0];

      results.set(
        symbol,
        best || {
          status: 'WAIT',
          reason: 'OPTION_DATA_OR_LIQUIDITY_FILTER'
        }
      );

      if (best && best.status !== 'WAIT') {
        const k =
          symbol + best.key + best.status;

        if (
          Date.now() -
          (lastAlert.get(k) || 0) > 60000
        ) {
          lastAlert.set(k, Date.now());

          console.log(
            '[V25 MOMENTUM]',
            symbol,
            JSON.stringify(best)
          );
        }
      }
    }
  }

  function status(symbol) {
    return {
      symbol,
      source: 'UPSTOX_WEBSOCKET_V3',
      manualOnly: true,
      marketOpen: sessionOpen(),
      error,
      result: sessionOpen()
        ? results.get(symbol) || {
            status: 'WAIT',
            reason: 'WARMING_UP'
          }
        : {
            status: 'WAIT',
            reason: 'MARKET_CLOSED'
          }
    };
  }

  return {
    refresh,
    keys,
    ingest,
    scan,
    status,
    reset: () => {
      ticks.clear();
      results.clear();
    }
  };
};

