
'use strict';

// ==========================================
// SMART TRADE INDIA V17 PRO
// PART 14C - LIVE DASHBOARD CLIENT
// ==========================================

let v17DashboardKey = '';

let v17DashboardTimer = null;

let v17DashboardRunning = false;

let v17DashboardDelay = 1000;

let v17DashboardGeneration = 0;

const V17_INDEX_SYMBOLS = [

  'NIFTY',

  'BANKNIFTY',

  'SENSEX',

  'FINNIFTY'

];

// ==========================================
// API KEY SECURITY
// ==========================================

function v17SetDashboardKey(key) {

  v17StopDashboard();

  v17DashboardKey = String(key || '').trim();

}

// ==========================================
// DISPLAY HELPERS
// ==========================================

function v17DisplayValue(value, decimals = 2) {

  return typeof value === 'number' &&

    Number.isFinite(value)

      ? value.toFixed(decimals)

      : '—';

}

function v17SetText(id, value) {

  const element = document.getElementById(id);

  if (element) {

    element.textContent = String(value ?? '—');

  }

}

function v17SetChangeColor(id, value) {

  const element = document.getElementById(id);

  if (!element) return;

  element.style.color =

    typeof value !== 'number' ||

    !Number.isFinite(value)

      ? ''

      : value > 0

        ? '#22c55e'

        : value < 0

          ? '#ef4444'

          : '';

}

// ==========================================
// SECURE DASHBOARD API
// ==========================================

async function v17DashboardRequest(

  endpoint,

  method = 'GET',

  body = null

) {

  const headers = {

    'X-API-Key': v17DashboardKey

  };

  if (body !== null) {

    headers['Content-Type'] = 'application/json';

  }

  const response = await fetch(endpoint, {

    method,

    headers,

    cache: 'no-store',

    credentials: 'omit',

    signal: AbortSignal.timeout(10000),

    body: body === null

      ? undefined

      : JSON.stringify(body)

  });

  if (!response.ok) {

    const error = new Error(

      'HTTP_' + response.status

    );

    error.status = response.status;

    throw error;

  }

  return await response.json();

}

// ==========================================
// MISSING DATA PROTECTION
// ==========================================

function v17ClearLiveDisplay() {

  for (const symbol of V17_INDEX_SYMBOLS) {

    v17SetText(symbol + '-ltp', '—');

    v17SetText(symbol + '-change', '—');

    v17SetText(symbol + '-percent', '—');

    v17SetText(symbol + '-buy', '—');

    v17SetText(symbol + '-sell', '—');

    v17SetText(symbol + '-status', 'WAIT');

    v17SetChangeColor(symbol + '-change', null);

    v17SetChangeColor(symbol + '-percent', null);

  }

}

// ==========================================
// FOUR INDEX LIVE DASHBOARD
// ==========================================

function v17RenderIndexCard(item) {

  const symbol = item.symbol;

  if (!V17_INDEX_SYMBOLS.includes(symbol)) {

    return;

  }

  const age = Date.now() - item.timestamp;

  const fresh =

    item.source === 'UPSTOX' &&

    item.stale === false &&

    Number.isFinite(item.timestamp) &&

    age >= 0 &&

    age <= 10000 &&

    Number.isFinite(item.ltp) &&

    item.ltp > 0;

  if (!fresh) return;

  v17SetText(

    symbol + '-ltp',

    v17DisplayValue(item.ltp)

  );

  v17SetText(

    symbol + '-change',

    v17DisplayValue(item.changePoints)

  );

  v17SetText(

    symbol + '-percent',

    Number.isFinite(item.changePercent)

      ? v17DisplayValue(item.changePercent) + '%'

      : '—'

  );

  v17SetChangeColor(

    symbol + '-change',

    item.changePoints

  );

  v17SetChangeColor(

    symbol + '-percent',

    item.changePercent

  );

  const validScore = value =>

    Number.isFinite(value) &&

    value >= 0 && value <= 100;

  v17SetText(

    symbol + '-buy',

    validScore(item.bullishScore)

      ? item.bullishScore.toFixed(0) + '/100'

      : '—'

  );

  v17SetText(

    symbol + '-sell',

    validScore(item.bearishScore)

      ? item.bearishScore.toFixed(0) + '/100'

      : '—'

  );

  v17SetText(

    symbol + '-status',

    item.quality || 'WAIT'

  );

}

// ==========================================
// ONE SECOND LIVE REFRESH
// ==========================================

async function v17RefreshDashboard(generation) {

  if (

    !v17DashboardRunning ||

    generation !== v17DashboardGeneration

  ) return;

  try {

    const data = await v17DashboardRequest(

      '/api/dashboard'

    );

    if (

      !v17DashboardRunning ||

      generation !== v17DashboardGeneration

    ) return;

    if (

      data.valid !== true ||

      data.source !== 'UPSTOX'

    ) {

      throw new Error('INVALID_DASHBOARD_DATA');

    }

    v17ClearLiveDisplay();

    for (const item of data.indexes || []) {

      v17RenderIndexCard(item);

    }

    v17SetText(

      'ram-usage',

      Number.isFinite(data.ramMB)

        ? data.ramMB + ' MB'

        : '—'

    );

    v17SetText(

      'ws-status',

      data.websocketConnected === true

        ? 'CONNECTED'

        : 'DISCONNECTED'

    );

    v17SetText(

      'last-update',

      Number.isFinite(data.updatedAt)

        ? new Date(data.updatedAt)

          .toLocaleTimeString('en-IN', {

            timeZone: 'Asia/Kolkata'

          })

        : '—'

    );

    v17SetText(

      'dashboard-status',

      'API CONNECTED'

    );

    v17SetText(

      'auto-order-status',

      'DISABLED'

    );

    v17SetText(

      'trading-mode',

      'MANUAL ONLY'

    );

    v17SetText(

      'live-entry-status',

      data.history?.liveEntryGate

        ?.tradeEntryAllowed === true

          ? 'APPROVED'

          : 'DISABLED'

    );

    v17DashboardDelay = 1000;

  } catch (error) {

    if (

      generation !== v17DashboardGeneration

    ) return;

    v17ClearLiveDisplay();

    v17SetText('ws-status', 'UNKNOWN');

    v17SetText('live-entry-status', 'WAIT');

    v17SetText(

      'dashboard-status',

      error.status === 401

        ? 'API KEY REQUIRED'

        : 'DATA UNAVAILABLE'

    );

    if (error.status === 401) {

      v17StopDashboard();

      v17DashboardKey = '';

      return;

    }

    v17DashboardDelay =

      error.status === 429

        ? 60000

        : Math.min(

            60000,

            v17DashboardDelay * 2

          );

  } finally {

    if (

      v17DashboardRunning &&

      generation === v17DashboardGeneration

    ) {

      v17DashboardTimer = setTimeout(

        () => v17RefreshDashboard(generation),

        v17DashboardDelay

      );

    }

  }

}

// ==========================================
// DASHBOARD START
// ==========================================

function v17StartDashboard() {

  if (

    v17DashboardRunning ||

    !v17DashboardKey

  ) return;

  v17DashboardRunning = true;

  v17DashboardDelay = 1000;

  const generation = ++v17DashboardGeneration;

  void v17RefreshDashboard(generation);

}

// ==========================================
// DASHBOARD STOP
// ==========================================

function v17StopDashboard() {

  v17DashboardRunning = false;

  v17DashboardGeneration++;

  clearTimeout(v17DashboardTimer);

  v17DashboardTimer = null;

  v17ClearLiveDisplay();

}

// ==========================================
// MANUAL SCANNER
// ==========================================

async function v17ManualScan(type = 'ALL') {

  if (!['ALL', 'INDEX', 'STOCK'].includes(type)) {

    throw new Error('INVALID_SCAN_TYPE');

  }

  return await v17DashboardRequest(

    '/api/scan',

    'POST',

    { marketType: type }

  );

}

// ==========================================
// ADVANCED DASHBOARD API HELPERS
// ==========================================

async function v17GetConditions(symbol) {

  return await v17DashboardRequest(

    '/api/conditions?symbol=' +

    encodeURIComponent(symbol)

  );

}

async function v17GetOptionDetails(symbol) {

  return await v17DashboardRequest(

    '/api/options?symbol=' +

    encodeURIComponent(symbol)

  );

}

async function v17GetBullishRanking() {

  return await v17DashboardRequest(

    '/api/bullish'

  );

}

async function v17GetBearishRanking() {

  return await v17DashboardRequest(

    '/api/bearish'

  );

}

async function v17GetRiskLedger() {

  return await v17DashboardRequest(

    '/api/risk'

  );

}

async function v17GetTradeHistory() {

  return await v17DashboardRequest(

    '/api/history'

  );

}

async function v17GetActiveTrades() {

  return await v17DashboardRequest(

    '/api/trades'

  );

}

async function v17GetBacktestStatus() {

  return await v17DashboardRequest(

    '/api/backtest'

  );

}

async function v17ValidateManualHedge(input) {

  return await v17DashboardRequest(

    '/api/manual/hedge',

    'POST',

    input

  );

}

// ==========================================
// BROWSER CLEANUP
// ==========================================

window.addEventListener('pagehide', () => {

  v17StopDashboard();

  v17DashboardKey = '';

});

// ==========================================
// DASHBOARD CONFIGURATION LOGS
// ==========================================

console.log('[V17 DASHBOARD CLIENT LOADED]');

console.log('[NIFTY LIVE DISPLAY READY]');

console.log('[BANKNIFTY LIVE DISPLAY READY]');

console.log('[SENSEX LIVE DISPLAY READY]');

console.log('[FINNIFTY LIVE DISPLAY READY]');

console.log('[100 POINT SCORE DISPLAY READY]');

console.log('[ONE SECOND REFRESH READY]');

console.log('[STALE QUOTE PROTECTION READY]');

console.log('[DUPLICATE REFRESH PROTECTION READY]');

console.log('[API RATE LIMIT PROTECTION READY]');

console.log('[MANUAL SCAN READY]');

console.log('[LIVE UPSTOX DATA ONLY]');

console.log('[MISSING DATA = WAIT]');

console.log('[AUTO ORDER DISABLED]');

console.log('[MANUAL TRADE ONLY]');

// ==========================================
// END OF PART 14C
// ==========================================
  async function checkHealth() {
  try {
    const response = await fetch('/health', {
      cache: 'no-store',
      signal: AbortSignal.timeout(12000)
    });
    const health = await response.json();

    v17SetText('server', health.status || 'UNKNOWN');
    v17SetText('scanner', health.ready === true ? 'READY' : 'WAIT');
  } catch {
    v17SetText('server', 'UNAVAILABLE');
    v17SetText('scanner', 'UNKNOWN');
  } finally {
    setTimeout(checkHealth, 10000);
  }
}

function connectDashboardForm() {
  const form = document.getElementById('access');
  const input = document.getElementById('key');

  if (form && input) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const key = input.value.trim();
      if (!key) return;

      v17SetDashboardKey(key);
      input.value = '';
      v17SetText('dashboard-status', 'Connecting…');
      v17StartDashboard();
    });
  }

  checkHealth();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', connectDashboardForm);
} else {
  connectDashboardForm();
}
