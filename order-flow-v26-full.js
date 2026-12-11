
'use strict';

/*
 SMART TRADE INDIA V26
 ORDER FLOW + VOLUME PROFILE ENGINE

 Features:
 1. Fixed Range Volume Profile: POC VAH VAL
 2. Price Level Footprint
 3. Live Order Flow (verified trades only)
 4. Cumulative Volume Delta
 5. Volume Imbalance
 6. Absorption Candidate Detection
 7. Futures OI + Volume Buildup

 MANUAL TRADING ONLY
 NO AUTO ORDERS

 IMPORTANT:
 Candle-only data produces ESTIMATES.
 Actual Bid/Ask footprint requires verified
 aggressor-side trade records.
*/

const DEFAULTS = {
  tickSize: 0.05,
  bins: 60,
  valueAreaPct: 0.70,
  imbalanceRatio: 3,
  minVolume: 1,
  absorptionRatio: 3
};

function num(x, fallback = 0) {
  const n = Number(x);
  return Number.isFinite(n) ? n : fallback;
}

function round(x, digits = 4) {
  return Number(num(x).toFixed(digits));
}

function normalizeCandle(c) {
  const open = num(c.open ?? c.o, NaN);
  const high = num(c.high ?? c.h, NaN);
  const low = num(c.low ?? c.l, NaN);
  const close = num(c.close ?? c.c, NaN);
  const volume = num(c.volume ?? c.v);

  if (
    ![open, high, low, close].every(Number.isFinite) ||
    high < low ||
    high < Math.max(open, close) ||
    low > Math.min(open, close) ||
    volume < 0
  ) return null;

  return {
    open, high, low, close, volume,
    timestamp: c.timestamp ?? c.ts ?? null
  };
}

function normalizeTrade(t) {
  const price = num(t.price, NaN);
  const quantity = num(t.quantity ?? t.qty, NaN);

  // Only verified aggressor-side trades.
  const side = String(t.aggressorSide ?? '').toUpperCase();

  if (
    !Number.isFinite(price) ||
    !Number.isFinite(quantity) ||
    quantity <= 0 ||
    !['BUY', 'SELL'].includes(side) ||
    t.verified !== true
  ) return null;

  return {
    price,
    quantity,
    side,
    timestamp: t.timestamp ?? null
  };
}

function makeLevels(low, high, bins) {
  const step = high > low
    ? (high - low) / bins
    : 1;

  return Array.from({ length: bins }, (_, i) => ({
    price: low + (i + 0.5) * step,
    volume: 0,
    buy: 0,
    sell: 0
  }));
}

function indexFor(price, low, high, bins) {
  if (high <= low) return 0;
  return Math.max(
    0,
    Math.min(
      bins - 1,
      Math.floor((price - low) / (high - low) * bins)
    )
  );
}

// 1. Fixed Range Volume Profile
function volumeProfile(candles, config) {
  if (!candles.length) return null;

  const low = Math.min(...candles.map(c => c.low));
  const high = Math.max(...candles.map(c => c.high));
  const bins = Math.max(2, Math.floor(config.bins));
  const levels = makeLevels(low, high, bins);

  // Candle volume distributed uniformly
  // across the candle's high-low range.
  // This is an estimate, not actual traded
  // volume at individual price levels.
  for (const c of candles) {
    const start = indexFor(c.low, low, high, bins);
    const end = indexFor(c.high, low, high, bins);
    const share = c.volume / (end - start + 1);

    for (let i = start; i <= end; i++) {
      levels[i].volume += share;
    }
  }

  const total = levels.reduce((s, l) => s + l.volume, 0);

  let pocIndex = 0;
  for (let i = 1; i < bins; i++) {
    if (levels[i].volume > levels[pocIndex].volume) {
      pocIndex = i;
    }
  }

  // Expand contiguous value area from POC.
  let left = pocIndex;
  let right = pocIndex;
  let covered = levels[pocIndex].volume;
  const target = total * config.valueAreaPct;

  while (covered < target && (left > 0 || right < bins - 1)) {
    const lv = left > 0 ? levels[left - 1].volume : -1;
    const rv = right < bins - 1 ? levels[right + 1].volume : -1;

    if (rv >= lv && right < bins - 1) {
      right++;
      covered += levels[right].volume;
    } else if (left > 0) {
      left--;
      covered += levels[left].volume;
    } else {
      right++;
      covered += levels[right].volume;
    }
  }

  return {
    quality: 'ESTIMATED_FROM_CANDLES',
    poc: round(levels[pocIndex].price, 2),
    vah: round(levels[right].price, 2),
    val: round(levels[left].price, 2),
    totalVolume: round(total, 2),
    valueAreaPct: config.valueAreaPct,
    levels: levels.map(l => ({
      price: round(l.price, 2),
      volume: round(l.volume, 2)
    }))
  };
}

// 2. Estimated Candle Delta
function estimateDelta(candle) {
  const range = candle.high - candle.low;

  if (range <= 0) {
    return {
      buy: candle.volume / 2,
      sell: candle.volume / 2,
      delta: 0
    };
  }

  // Close location approximation.
  const buyFraction = Math.max(
    0,
    Math.min(1, (candle.close - candle.low) / range)
  );

  const buy = candle.volume * buyFraction;
  const sell = candle.volume - buy;

  return {
    buy,
    sell,
    delta: buy - sell
  };
}

// 3. Footprint from verified trades
function actualFootprint(trades, tickSize, config) {
  const map = new Map();

  for (const t of trades) {
    const tick = Math.round(t.price / tickSize);
    const key = String(tick);

    if (!map.has(key)) {
      map.set(key, {
        price: round(tick * tickSize, 4),
        buy: 0,
        sell: 0
      });
    }

    const level = map.get(key);
    if (t.side === 'BUY') level.buy += t.quantity;
    else level.sell += t.quantity;
  }

  const levels = [...map.values()]
    .sort((a, b) => b.price - a.price)
    .map(l => {
      const delta = l.buy - l.sell;
      const ratio = l.sell > 0
        ? l.buy / l.sell
        : l.buy > 0 ? Infinity : 1;

      const sellRatio = l.buy > 0
        ? l.sell / l.buy
        : l.sell > 0 ? Infinity : 1;

      return {
        price: l.price,
        buy: round(l.buy, 2),
        sell: round(l.sell, 2),
        delta: round(delta, 2),
        imbalance:
          l.buy + l.sell < config.minVolume
            ? 'LOW_VOLUME'
            : ratio >= config.imbalanceRatio
              ? 'BUY_IMBALANCE'
              : sellRatio >= config.imbalanceRatio
                ? 'SELL_IMBALANCE'
                : 'BALANCED'
      };
    });

  return {
    quality: 'VERIFIED_TRADE_SIDE',
    levels
  };
}

// 4. CVD and Buy/Sell Volume
function deltaEngine(candles, trades) {
  let buy = 0;
  let sell = 0;

  if (trades.length) {
    for (const t of trades) {
      if (t.side === 'BUY') buy += t.quantity;
      else sell += t.quantity;
    }
  } else {
    for (const c of candles) {
      const d = estimateDelta(c);
      buy += d.buy;
      sell += d.sell;
    }
  }

  const total = buy + sell;
  const delta = buy - sell;

  return {
    quality: trades.length
      ? 'VERIFIED_TRADE_SIDE'
      : 'ESTIMATED_FROM_CANDLES',
    buyVolume: round(buy, 2),
    sellVolume: round(sell, 2),
    delta: round(delta, 2),
    cvd: round(delta, 2),
    buyPercent: total ? round(100 * buy / total, 2) : 0,
    sellPercent: total ? round(100 * sell / total, 2) : 0,
    pressure:
      total === 0 ? 'NO_DATA' :
      delta > 0 ? 'BUY_PRESSURE' :
      delta < 0 ? 'SELL_PRESSURE' : 'BALANCED'
  };
}

// 5. Absorption candidate
function absorptionEngine(candles, trades, config) {
  if (!candles.length || !trades.length) {
    return {
      status: 'UNAVAILABLE',
      reason: 'VERIFIED_TRADES_REQUIRED'
    };
  }

  const last = candles[candles.length - 1];
  const d = deltaEngine([], trades);

  const range = last.high - last.low;
  const bodyRatio = range > 0
    ? Math.abs(last.close - last.open) / range
    : 0;

  const ratio = Math.max(
    d.buyVolume / Math.max(d.sellVolume, 0.000001),
    d.sellVolume / Math.max(d.buyVolume, 0.000001)
  );

  if (
    ratio >= config.absorptionRatio &&
    bodyRatio < 0.25
  ) {
    return {
      status: 'POSSIBLE_ABSORPTION',
      direction: d.delta > 0
        ? 'BUY_AGGRESSION_ABSORBED'
        : 'SELL_AGGRESSION_ABSORBED',
      confirmed: false,
      reason: 'SMALL_BODY_WITH_LARGE_TRADE_DELTA'
    };
  }

  return {
    status: 'NOT_DETECTED',
    confirmed: false
  };
}

// 6. Futures OI + Price + Volume
function futuresEngine(f = {}) {
  const required = [
    f.currentOI,
    f.previousOI,
    f.currentPrice,
    f.previousPrice,
    f.currentVolume,
    f.previousVolume
  ];

  if (required.some(v => v == null || !Number.isFinite(Number(v)))) {
    return {
      status: 'WAIT',
      reason: 'FUTURES_DATA_INCOMPLETE'
    };
  }

  const oiChange = num(f.currentOI) - num(f.previousOI);
  const priceChange = num(f.currentPrice) - num(f.previousPrice);
  const volumeChange = num(f.currentVolume) - num(f.previousVolume);

  let buildup = 'NEUTRAL';

  if (oiChange > 0 && priceChange > 0) {
    buildup = 'LONG_BUILDUP';
  } else if (oiChange > 0 && priceChange < 0) {
    buildup = 'SHORT_BUILDUP';
  } else if (oiChange < 0 && priceChange > 0) {
    buildup = 'SHORT_COVERING';
  } else if (oiChange < 0 && priceChange < 0) {
    buildup = 'LONG_UNWINDING';
  }

  return {
    status: 'READY',
    oiChange: round(oiChange),
    priceChange: round(priceChange),
    volumeChange: round(volumeChange),
    volumeIncreasing: volumeChange > 0,
    buildup
  };
}

// 7. Master Analyzer
function analyzeOrderFlow(input = {}) {
  const config = { ...DEFAULTS, ...input };

  if (!(config.tickSize > 0) ||
      !(config.valueAreaPct > 0 && config.valueAreaPct <= 1) ||
      !(config.bins >= 2)) {
    throw new Error('INVALID_ORDER_FLOW_CONFIG');
  }

  const candles = (input.candles || [])
    .map(normalizeCandle)
    .filter(Boolean);

  const trades = (input.trades || [])
    .map(normalizeTrade)
    .filter(Boolean);

  const profile = volumeProfile(candles, config);
  const footprint = trades.length
    ? actualFootprint(trades, config.tickSize, config)
    : {
        quality: 'UNAVAILABLE',
        reason: 'VERIFIED_AGGRESSOR_TRADES_REQUIRED',
        levels: []
      };

  const delta = deltaEngine(candles, trades);
  const absorption = absorptionEngine(candles, trades, config);
  const futures = futuresEngine(input.futures);

  return {
    version: 'V26',
    symbol: input.symbol || 'UNKNOWN',
    timestamp: new Date().toISOString(),
    tradingMode: 'MANUAL_ONLY',
    profile,
    footprint,
    delta,
    absorption,
    futures,
    signal: 'WAIT',
    signalReason: 'ORDER_FLOW_IS_NOT_STANDALONE_ENTRY_CONFIRMATION',
    warnings: [
      'No automatic orders',
      'Candle-based profile is estimated',
      'Candle-based delta is not actual bid/ask delta',
      'Trades must be verified and time-aligned',
      'CVD covers only supplied input window',
      'OI and volume comparisons require aligned intervals',
      'Validate with historical and live market data'
    ]
  };
}

module.exports = {
  analyzeOrderFlow,
  volumeProfile,
  deltaEngine,
  futuresEngine,
  actualFootprint
};

