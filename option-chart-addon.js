
'use strict';

// SMART TRADE INDIA V22.3
// SELECTED CE / PE OPTION CANDLE ADDON
// Upstox V3 - 5 Minute Candles
// MANUAL TRADING ONLY

const INDEX_KEYS = {
  NIFTY: 'NSE_INDEX|Nifty 50',
  BANKNIFTY: 'NSE_INDEX|Nifty Bank',
  SENSEX: 'BSE_INDEX|SENSEX',
  FINNIFTY: 'NSE_INDEX|Nifty Fin Service'
};

function makeOptionHandlers({ get, keyFor }) {

  if (typeof get !== 'function') {
    throw new Error('Upstox get() function missing');
  }

  function number(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  }

  function parseCandles(raw) {
    const source = raw?.data?.candles || [];

    return source.map(c => {
      const timestamp = Date.parse(c[0]);

      return {
        time: Math.floor(timestamp / 1000),
        open: number(c[1]),
        high: number(c[2]),
        low: number(c[3]),
        close: number(c[4]),
        volume: number(c[5])
      };
    }).filter(c =>
      Number.isFinite(c.time) &&
      c.time > 0 &&
      c.open > 0 &&
      c.high > 0 &&
      c.low > 0 &&
      c.close > 0
    ).sort((a, b) => a.time - b.time);
  }

  function formatDate(date) {
    return date.toLocaleDateString('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  }

  function formatIST(seconds) {
    return new Date(seconds * 1000)
      .toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour12: true
      });
  }

  async function findOptionKey(
    symbol,
    expiry,
    strike,
    type
  ) {

    const underlyingKey =
      typeof keyFor === 'function'
        ? keyFor(symbol)
        : INDEX_KEYS[symbol];

    if (!underlyingKey) {
      throw new Error('Invalid index symbol');
    }

    const url =
      'https://api.upstox.com/v2/option/contract' +
      '?instrument_key=' +
      encodeURIComponent(underlyingKey) +
      '&expiry_date=' +
      encodeURIComponent(expiry);

    const raw = await get(url);

    const contracts = raw?.data || [];

    if (!Array.isArray(contracts)) {
      throw new Error('Invalid option contract response');
    }

    const contract = contracts.find(item => {
      const itemStrike = Number(item.strike_price);

      const itemType = String(
        item.instrument_type || ''
      ).toUpperCase();

      const itemExpiry = String(
        item.expiry || item.expiry_date || ''
      ).slice(0, 10);

      return (
        Math.abs(itemStrike - strike) < 0.001 &&
        itemType === type &&
        itemExpiry === expiry
      );
    });

    if (!contract?.instrument_key) {
      throw new Error(
        'Option contract not found: ' +
        symbol + ' ' + expiry + ' ' +
        strike + ' ' + type
      );
    }

    return contract.instrument_key;
  }

  async function optionCandles(
    symbol,
    expiry,
    strike,
    type
  ) {

    symbol = String(symbol || '').toUpperCase();
    expiry = String(expiry || '');
    strike = Number(strike);
    type = String(type || '').toUpperCase();

    if (!INDEX_KEYS[symbol]) {
      throw new Error('Unsupported index');
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry)) {
      throw new Error('Invalid expiry date');
    }

    if (!Number.isFinite(strike) || strike <= 0) {
      throw new Error('Invalid strike price');
    }

    if (type !== 'CE' && type !== 'PE') {
      throw new Error('Option type must be CE or PE');
    }

    const instrumentKey = await findOptionKey(
      symbol,
      expiry,
      strike,
      type
    );

    const encodedKey =
      encodeURIComponent(instrumentKey);

    const today = new Date();

    const fromDate = new Date(
      today.getTime() - 14 * 86400000
    );

    const to = formatDate(today);
    const from = formatDate(fromDate);

    const historicalUrl =
      'https://api.upstox.com/v3/historical-candle/' +
      encodedKey +
      '/minutes/5/' +
      to + '/' + from;

    const intradayUrl =
      'https://api.upstox.com/v3/historical-candle/' +
      'intraday/' +
      encodedKey +
      '/minutes/5';

    const results = await Promise.allSettled([
      get(historicalUrl),
      get(intradayUrl)
    ]);

    const historical =
      results[0].status === 'fulfilled'
        ? parseCandles(results[0].value)
        : [];

    const intraday =
      results[1].status === 'fulfilled'
        ? parseCandles(results[1].value)
        : [];

    if (
      results[0].status === 'rejected' &&
      results[1].status === 'rejected'
    ) {
      throw new Error(
        'Both historical and intraday requests failed: ' +
        String(results[1].reason?.message ||
          results[0].reason?.message ||
          'Upstox API unavailable')
      );
    }

    const merged = new Map();

    for (const candle of historical) {
      merged.set(candle.time, candle);
    }

    for (const candle of intraday) {
      merged.set(candle.time, candle);
    }

    const candles = [...merged.values()]
      .sort((a, b) => a.time - b.time);

    const last = candles.at(-1);

    return {
      symbol,
      expiry,
      strike,
      type,
      instrumentKey,

      interval: '5minute',

      candles,

      historicalCount: historical.length,
      intradayCount: intraday.length,

      lastCandleIST: last
        ? formatIST(last.time)
        : null,

      fetchedAt: new Date().toISOString(),

      source: 'UPSTOX_V3',

      liveDataVerified: false,

      warning:
        'REST candles are not tick-by-tick. ' +
        'Check candle freshness before trading.'
    };
  }

  return {
    optionCandles
  };
}

module.exports = {
  makeOptionHandlers
};
      
