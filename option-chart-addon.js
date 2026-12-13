'use strict';

// SMART TRADE INDIA V22.3 - selected CE/PE candle addon.
// Requires the existing server's authenticated get(url) and keyFor(symbol).
function makeOptionHandlers({ get, keyFor }) {
  if (typeof get !== 'function' || typeof keyFor !== 'function') {
    throw new Error('option-chart-addon requires get and keyFor functions');
  }

  const toNumber = value => Number(value);
  function parseCandles(payload) {
    const input = payload?.data?.candles || [];
    return input.map(c => ({
      time: Math.floor(new Date(c[0]).getTime() / 1000),
      open: toNumber(c[1]), high: toNumber(c[2]),
      low: toNumber(c[3]), close: toNumber(c[4]),
      volume: toNumber(c[5]) || 0
    })).filter(c => Number.isFinite(c.time) &&
      [c.open,c.high,c.low,c.close].every(Number.isFinite));
  }

  async function optionCandles(symbol, expiry, strike, type) {
    symbol = String(symbol || '').toUpperCase();
    type = String(type || '').toUpperCase();
    strike = Number(strike);
    if (!['NIFTY','BANKNIFTY','SENSEX','FINNIFTY'].includes(symbol) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(String(expiry)) ||
        !Number.isFinite(strike) || strike <= 0 || !['CE','PE'].includes(type)) {
      const err = new Error('Invalid symbol, expiry, strike or option type');
      err.statusCode = 400;
      throw err;
    }
    const underlyingKey = keyFor(symbol);
    if (!underlyingKey) throw new Error('Underlying instrument key unavailable');
    const contractUrl = 'https://api.upstox.com/v2/option/contract?instrument_key=' +
      encodeURIComponent(underlyingKey) + '&expiry_date=' + encodeURIComponent(expiry);
    const contractsResponse = await get(contractUrl);
    const contracts = contractsResponse?.data || [];
    const match = contracts.find(c =>
      Number(c.strike_price) === strike &&
      String(c.instrument_type || '').toUpperCase() === type &&
      String(c.expiry || c.expiry_date || '').slice(0,10) === expiry
    );
    if (!match?.instrument_key) {
      const err = new Error('Option contract not found for selected expiry / strike / type');
      err.statusCode = 404;
      throw err;
    }
    const instrumentKey = match.instrument_key;
    const today = new Date();
    const to = today.toISOString().slice(0,10);
    const fromDate = new Date(today.getTime() - 14 * 86400000);
    const from = fromDate.toISOString().slice(0,10);
    const key = encodeURIComponent(instrumentKey);
    const urls = [
      `https://api.upstox.com/v3/historical-candle/${key}/minutes/5/${to}/${from}`,
      `https://api.upstox.com/v3/historical-candle/intraday/${key}/minutes/5`
    ];
    const results = await Promise.allSettled(urls.map(url => get(url)));
    const byTime = new Map();
    for (const result of results) {
      if (result.status !== 'fulfilled') continue;
      for (const candle of parseCandles(result.value)) byTime.set(candle.time, candle);
    }
    const candles = [...byTime.values()].sort((a,b) => a.time-b.time);
    if (!candles.length) {
      const err = new Error('No candles available from Upstox for this option contract');
      err.statusCode = 502;
      throw err;
    }
    const last = candles[candles.length - 1];
    return {
      symbol, expiry, strike, type, instrumentKey,
      candles,
      lastCandleIST: new Date(last.time * 1000).toLocaleString('en-IN', {timeZone:'Asia/Kolkata'}),
      fetchedAt: new Date().toISOString()
    };
  }
  return { optionCandles };
}

module.exports = { makeOptionHandlers };
