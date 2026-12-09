
'use strict';

module.exports = function(d) {
  const {
    C, IDX, N, day, minute, session, fresh,
    request, getQuotes, loadHistory, candles,
    historyMeta, ema, indicators, rsi, mean,
    expiryDay
  } = d;

  const rows = {};
  const marks = {};
  const contracts = {};
  const API = 'https://api.upstox.com';
  let masterDay = '';
  let busy = false;

  const get = (p, q) =>
    request(API + p + '?' + new URLSearchParams(q));

  async function master() {
    for (const [name, key] of Object.entries(IDX)) {
      try {
        const a = (await get('/v2/option/contract', {
          instrument_key: key
        })).data || [];

        const exchange = name === 'SENSEX' ? 'BSE' : 'NSE';
        const instruments = await request(
          'https://assets.upstox.com/market-quote/instruments/exchange/' +
          exchange + '.json.gz',
          { publicFile: true }
        );

        const f = instruments.filter(x =>
          x.underlying_key === key &&
          x.instrument_type === 'FUT' &&
          expiryDay(x.expiry) >= day(Date.now())
        ).sort((a, b) =>
          expiryDay(a.expiry).localeCompare(expiryDay(b.expiry))
        );

        contracts[name] = {
          future: f[0]?.instrument_key,
          options: a,
          expiry: a.map(x => expiryDay(x.expiry))
            .filter(x => x && x >= day(Date.now()))
            .sort()[0]
        };
      } catch (e) {
        rows[name] = {
          name,
          signal: 'WAIT',
          reason: e.message
        };
      }
    }

    masterDay = Object.keys(IDX).every(k =>
      contracts[k]?.future && contracts[k]?.expiry
    ) ? day(Date.now()) : '';
  }

  function evaluate(a, q, now) {
    const t = a.filter(x => day(x.t) === day(now));
    const x = t.at(-1);
    const p = t.at(-2);
    const z = t.at(-3);

    if (
      !session(now) || !fresh(q, now) || !z ||
      a.length < 30 ||
      x.t - p.t !== C.bar ||
      p.t - z.t !== C.bar ||
      now - x.t >= 2 * C.bar
    ) {
      return {
        signal: 'WAIT',
        reason: 'FRESH_COMPLETED_CANDLES_REQUIRED'
      };
    }

    const cl = a.map(x => x.c);
    const e9 = ema(cl, 9);
    const e15 = ema(cl, 15);
    const { adx, atr } = indicators(a);
    const rs = rsi(cl);

    const v = t.reduce((s, x) => s + x.v, 0);
    const vw = v
      ? t.reduce((s, x) =>
          s + x.v * (x.h + x.l + x.c) / 3, 0) / v
      : null;

    const base = mean(a.slice(-21, -1).map(x => x.v));
    const rv = base > 0 ? x.v / base : null;
    const oi = x.oi - p.oi;
    const acc = oi - (p.oi - z.oi);

    const up = x.c > p.c;
    const down = x.c < p.c;
    const dir = up ? 'BULLISH' :
      down ? 'BEARISH' : 'FLAT';
    const side = up ? 1 : -1;
    const range = x.h - x.l;
    const prev = a.slice(-6, -1);

    const checks = {
      price: up || down,
      ema: side * (e9 - e15) > 0 &&
        side * (x.c - e9) > 0,
      vwap: vw !== null &&
        side * (x.c - vw) > 0,
      oi: [x, p, z].every(b => b.oi > 0) &&
        oi > 0 && acc > 0,
      volume: rv >= 1.5 && x.v > p.v,
      rsi: up ? rs >= 55 : rs <= 45,
      adx: adx >= 20,
      breakout: up
        ? x.c > Math.max(...prev.map(b => b.h))
        : x.c < Math.min(...prev.map(b => b.l)),
      body: range > 0 &&
        side * (x.c - x.o) / range >= 0.5,
      protection: atr > 0 &&
        range <= 3 * atr &&
        Math.abs(q.ltp - x.c) <= atr &&
        side * (q.ltp - vw) > 0
    };

    return {
      direction: dir,
      buildup: oi > 0
        ? up ? 'LONG_BUILDUP' :
          down ? 'SHORT_BUILDUP' : 'NEUTRAL'
        : oi < 0
        ? up ? 'SHORT_COVERING' :
          down ? 'LONG_UNWINDING' : 'NEUTRAL'
        : 'NEUTRAL',
      signal: 'WAIT',
      candidate: Object.values(checks).every(Boolean)
        ? up ? 'BUY CE' : 'BUY PE'
        : null,
      checks,
      score: Object.values(checks)
        .filter(Boolean).length * 10,
      ema9: e9,
      ema15: e15,
      vwap: vw,
      rsi: rs,
      adx,
      rv,
      oiChange: oi,
      oiAcceleration: acc,
      candleTime: x.t
    };
  }

  async function scan() {
    if (busy || !session(Date.now()) || !C.token) return;
    busy = true;

    try {
      if (masterDay !== day(Date.now())) {
        await master();
      }

      const vixKey = 'NSE_INDEX|India VIX';

      for (const [name, key] of Object.entries(IDX)) {
        try {
          const c = contracts[name];

          if (!c?.future || !c.expiry) {
            throw Error('CONTRACT_UNAVAILABLE');
          }

          await loadHistory(c.future);

          if (historyMeta.get(c.future)?.error) {
            throw Error(historyMeta.get(c.future).error);
          }

          const qs = await getQuotes([
            key, c.future, vixKey
          ]);

          const now = Date.now();
          const q = qs.get(c.future);
          const spot = qs.get(key);
          const vix = qs.get(vixKey);
          const a = candles.get(c.future) || [];
          const r = evaluate(a, q, now);

          const chart = a.filter(b =>
            day(b.t) === day(now)
          ).slice(-75);

          const row = {
            name,
            ...r,
            spot: fresh(spot, now) ? spot.ltp : null,
            futures: fresh(q, now) ? q.ltp : null,
            vix: fresh(vix, now) ? vix.ltp : null,
            chart,
            marks: marks[name] || {},
            at: now
          };

          rows[name] = row;

          const chain = (await get('/v2/option/chain', {
            instrument_key: key,
            expiry_date: c.expiry
          })).data || [];

          row.chain = chain.map(b => ({
            strike: b.strike_price,
            ce: b.call_options,
            pe: b.put_options
          }));

          if (
            !fresh(spot, now) ||
            !fresh(vix, now) ||
            !r.candidate
          ) continue;

          const isCall = r.candidate === 'BUY CE';

          const eligible = chain.flatMap(b => {
            const o = isCall
              ? b.call_options
              : b.put_options;

            const g = o?.option_greeks;
            const m = o?.market_data;
            const delta = Math.abs(N(g?.delta) ?? 0);

            const lot = N(c.options.find(k =>
              k.instrument_key === o?.instrument_key
            )?.lot_size);

            return o &&
              lot > 0 &&
              delta >= 0.3 &&
              delta <= 0.4 &&
              N(g.gamma) !== null &&
              N(g.iv) !== null &&
              (isCall
                ? b.strike_price > spot.ltp
                : b.strike_price < spot.ltp) &&
              m?.ask_price > 0
              ? [{
                  key: o.instrument_key,
                  strike: b.strike_price,
                  lot,
                  delta,
                  gamma: g.gamma,
                  iv: g.iv
                }]
              : [];
          }).sort((a, b) =>
            Math.abs(a.delta - 0.35) -
            Math.abs(b.delta - 0.35)
          );

          if (!eligible.length) continue;

          const oq = await getQuotes(
            eligible.map(x => x.key)
          );

          for (const o of eligible) {
            const k = oq.get(o.key);
            const t = Date.now();

            if (
              !fresh(k, t) ||
              !fresh(q, t) ||
              !session(t) ||
              t - r.candleTime >= 2 * C.bar ||
              !(
                k.bid > 0 &&
                k.ask >= k.bid &&
                k.ask >= 5 &&
                k.ask <= 1000 &&
                (k.ask - k.bid) / k.ask <= 0.02 &&
                k.volume > 0
              )
            ) continue;

            const entry = k.ask;
            const sl = Math.floor(
              entry * 0.8 * 100
            ) / 100;
            const risk = (entry - sl) * o.lot;

            if (
              risk > C.risk ||
              entry * o.lot > C.capital
            ) continue;

            Object.assign(row, {
              signal: r.candidate,
              option: {
                ...o,
                expiry: c.expiry,
                entry,
                sl,
                risk,
                targets: [
                  1.3, 1.5, 1.6, 1.8, 2, 2.2
                ].map(v =>
                  Math.round(entry * v * 100) / 100
                )
              },
              at: t
            });

            const m = marks[name] ||
              (marks[name] = {});

            if (!m[r.candleTime]) {
              m[r.candleTime] = row.signal;
              console.log(
                '[WAVE SIGNAL]',
                name,
                row.signal,
                JSON.stringify(row.option)
              );
            }

            row.marks = m;
            break;
          }
        } catch (e) {
          rows[name] = {
            name,
            signal: 'WAIT',
            reason: e.message,
            at: Date.now()
          };
        }
      }
    } finally {
      busy = false;
    }
  }

  return {
    scan,
    rows: () => Object.fromEntries(
      Object.entries(rows).map(([k, r]) => [
        k,
        session(Date.now()) &&
        Date.now() - r.at < 45000
          ? r
          : {
              ...r,
              signal: 'WAIT',
              option: null,
              reason: 'STALE_OR_CLOSED'
            }
      ])
    ),
    evaluate
  };
};
                                       
