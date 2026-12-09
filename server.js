'use strict';
// SMART TRADE INDIA V19 — single confirmation engine, Upstox read-only.
// Rebuilt from V18: EMA 9/15, instrument master discovery, completed candle analysis,
// index/futures pairing, strict option liquidity/risk rules. No order APIs.
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const pre=require('./premarket');
const {gunzipSync}=require('node:zlib');
const C={version:'RANGA_SMART_WAVE_V22',port:Number(process.env.PORT||10000),token:process.env.UPSTOX_ACCESS_TOKEN||'',apiKey:process.env.SCANNER_API_KEY||'',risk:Number(process.env.RISK_PER_TRADE||1200),capital:Number(process.env.TRADING_CAPITAL||120000),minADX:20,minRV:1.5,minGap:0.02,maxGap:0.8,bar:300000};
const IDX={NIFTY:'NSE_INDEX|Nifty 50',BANKNIFTY:'NSE_INDEX|Nifty Bank',SENSEX:'BSE_INDEX|SENSEX',FINNIFTY:'NSE_INDEX|Nifty Fin Service'};
const N=v=>v===null||v===undefined||v===''?null:Number.isFinite(Number(v))?Number(v):null;
const pct=(a,b)=>a!==null&&b>0?(a-b)/b*100:null;
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
const round=(x,d=2)=>x===null||!Number.isFinite(x)?null:Number(x.toFixed(d));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const day=t=>new Date(t+19800000).toISOString().slice(0,10);
const minute=t=>Math.floor(((t+19800000)%86400000)/60000);
const weekday=t=>new Date(t+19800000).getUTCDay();
const openSession=t=>![0,6].includes(weekday(t))&&minute(t)>=555&&minute(t)<930;
const holidaySet=new Set((process.env.MARKET_HOLIDAYS||'').split(',').map(x=>x.trim()).filter(Boolean));
const session=t=>openSession(t)&&!holidaySet.has(day(t));
const ts=v=>{const n=N(v); return n!==null?n<1e12?n*1000:n:Date.parse(v);};
const expiryDay=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)?v: Number.isFinite(ts(v))?day(ts(v)):null;
const norm=v=>String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const idxAlias={NIFTY:'NIFTY',NIFTY50:'NIFTY',BANKNIFTY:'BANKNIFTY',NIFTYBANK:'BANKNIFTY',FINNIFTY:'FINNIFTY',NIFTYFINSERVICE:'FINNIFTY',SENSEX:'SENSEX'};
const universe=new Map(), quotes=new Map(), candles=new Map(), historyMeta=new Map(), optionCache=new Map(), previousStockQuotes=new Map();
const status={rest:'NOT_CONFIGURED',master:'PENDING',websocket:'OPTIONAL_PENDING',lastQuote:null,lastError:null,options:'WAITING_FOR_SIGNAL',lastMaster:null};
let lastMasterDay='',stockCursor=0,closed=false;
// bounded shared request queue; no overlapping scan jobs; retries only transient errors.
let authFailed=false; let active=0,nextStart=0,cooldown=0; const queue=[];
function pump(){if(closed)return;while(active<3&&queue.length){const j=queue.shift();active++;const at=Math.max(Date.now(),nextStart,cooldown);nextStart=at+350;(async()=>{await sleep(Math.max(0,at-Date.now()));if(cooldown>Date.now())await sleep(cooldown-Date.now());return j.fn();})().then(j.resolve,j.reject).finally(()=>{active--;pump();});}}
function enqueue(fn){return new Promise((resolve,reject)=>{queue.push({fn,resolve,reject});pump();});}
async function request(url,{publicFile=false}={}){if(authFailed&&!publicFile)throw Error("AUTH_BLOCKED_RESTART_WITH_NEW_TOKEN");for(let i=0;i<3;i++){try{return await enqueue(async()=>{if(authFailed&&!publicFile)throw Object.assign(Error("AUTH_BLOCKED"),{retry:false});const r=await fetch(url,{headers:publicFile?{}:{Authorization:`Bearer ${C.token}`,Accept:'application/json'},signal:AbortSignal.timeout(12000)});if(!r.ok){if(r.status===401&&!publicFile)authFailed=true;if(r.status===429){const h=r.headers.get('retry-after');const s=N(h);cooldown=Math.max(cooldown,Date.now()+Math.min(120000,Math.max(5000,s!==null?s*1000:(Date.parse(h)-Date.now())||10000)));}await r.body?.cancel();throw Object.assign(new Error(`HTTP ${r.status}`),{retry:r.status===429||r.status>=500});}return publicFile?JSON.parse(gunzipSync(Buffer.from(await r.arrayBuffer())).toString()):await r.json();});}catch(e){if(e.retry===false||i===2)throw e;await sleep(1000*2**i);}}}
const API='https://api.upstox.com';
function parseQuote(x,now=Date.now()){const ltp=N(x.last_price), net=N(x.net_change),prev=ltp!==null&&net!==null&&ltp-net>0?ltp-net:N(x.ohlc?.close);return {ltp,prevClose:prev,open:N(x.ohlc?.open),oi:N(x.oi),volume:N(x.volume),bid:N(x.depth?.buy?.[0]?.price),ask:N(x.depth?.sell?.[0]?.price),feedTime:ts(x.timestamp),tradeTime:ts(x.last_trade_time),received:now,source:'UPSTOX_REST'};}
function fresh(q,now=Date.now()){return !!q&&q.ltp>0&&Number.isFinite(q.feedTime)&&now-q.feedTime>=-5000&&now-q.feedTime<=45000&&now-q.received<=45000&&day(q.feedTime)===day(now);}
async function getQuotes(keys){const result=new Map();keys=[...new Set(keys.filter(Boolean))];for(let i=0;i<keys.length;i+=200){const r=await request(`${API}/v2/market-quote/quotes?${new URLSearchParams({instrument_key:keys.slice(i,i+200).join(',')})}`);for(const [k,x] of Object.entries(r.data||{})){const key=x.instrument_token||k;const q=parseQuote(x);if(q.ltp>0&&Number.isFinite(q.feedTime))result.set(key,q);}}return result;}
function parseCandles(raw,now=Date.now()){const m=new Map();for(const x of raw||[]){if(!Array.isArray(x)||x.length<6)continue;const [t,o,h,l,c,v,oi]=[Date.parse(x[0]),...x.slice(1,7).map(N)];if(!Number.isFinite(t)||t+C.bar>now||!openSession(t)||[o,h,l,c,v].some(y=>y===null)||l<=0||h<Math.max(o,c)||l>Math.min(o,c)||v<0)continue;m.set(t,{t,o,h,l,c,v,oi:oi??null});}return [...m.values()].sort((a,b)=>a.t-b.t);}
async function loadHistory(key){if(!key)return;const now=Date.now(),d=day(now),m=historyMeta.get(key)||{};if(m.at&&now-m.at<25000)return;historyMeta.set(key,{...m,at:now});try{let old=candles.get(key)||[];if(m.day!==d){const r=await request(`${API}/v3/historical-candle/${encodeURIComponent(key)}/minutes/5/${day(now-86400000)}/${day(now-8*86400000)}`);old=parseCandles(r.data?.candles,now);}
 const r=await request(`${API}/v3/historical-candle/intraday/${encodeURIComponent(key)}/minutes/5`);const current=parseCandles(r.data?.candles,Date.now());const merged=new Map(old.map(x=>[x.t,x]));for(const x of current)merged.set(x.t,x);candles.set(key,[...merged.values()].sort((a,b)=>a.t-b.t).slice(-500));historyMeta.set(key,{day:d,at:Date.now(),error:null});
 }catch(e){historyMeta.set(key,{...m,at:Date.now(),error:e.message});}}
function ema(v,p){if(v.length<p)return null;let a=mean(v.slice(0,p));for(const x of v.slice(p))a+=(x-a)*2/(p+1);return a;}
function indicators(a,p=14){if(a.length<2*p+1)return {adx:null,atr:null};let tr=0,plus=0,minus=0,dx=[],adx=null;for(let i=1;i<a.length;i++){const x=a[i],y=a[i-1],up=x.h-y.h,dn=y.l-x.l,t=Math.max(x.h-x.l,Math.abs(x.h-y.c),Math.abs(x.l-y.c)),u=up>dn&&up>0?up:0,d=dn>up&&dn>0?dn:0;if(i<=p){tr+=t;plus+=u;minus+=d;}else{tr=tr-tr/p+t;plus=plus-plus/p+u;minus=minus-minus/p+d;}if(i>=p){const z=plus+minus?100*Math.abs(plus-minus)/(plus+minus):0;if(dx.length<p){dx.push(z);if(dx.length===p)adx=mean(dx);}else adx=(adx*(p-1)+z)/p;}}return {adx,atr:tr/p};}

const cash=new Map(), futures=new Map(), candidates=new Map(), alerts=[], seen=new Set();
let scanDay='', masterDay='', premarket=[], coverage={}, lastScan=null, error=null;
async function master(){
 const n=await request('https://assets.upstox.com/market-quote/instruments/exchange/NSE.json.gz',{publicFile:true});
 cash.clear(); futures.clear();
 for(const x of n){if(x.segment==='NSE_EQ'&&x.instrument_type==='EQ'&&x.instrument_key)cash.set(x.instrument_key,{symbol:x.trading_symbol,key:x.instrument_key});}
 for(const x of n){const e=expiryDay(x.expiry),k=x.underlying_key;if(x.segment!=='NSE_FO'||!['FUT','FUTSTK'].includes(x.instrument_type)||!cash.has(k)||!e||e<day(Date.now()))continue; if(!futures.has(k)||futures.get(k).expiry>e)futures.set(k,{key:x.instrument_key,expiry:e});}
 if(!cash.size)throw Error('EMPTY CASH MASTER');masterDay=day(Date.now());status.master='READY';
}
function rsi(a){let g=0,l=0;for(let i=a.length-14;i<a.length;i++){let d=a[i]-a[i-1];g+=Math.max(0,d);l+=Math.max(0,-d);}return l===0?(g?100:50):100-100/(1+g/l);}
function evaluate(a,q,now,oiRequired=false,oiOK=false){
 const today=a.filter(z=>day(z.t)===day(now)), prior=a.filter(z=>day(z.t)<day(now)), x=today.at(-1),p=today.at(-2);
 if(!session(now)||!fresh(q,now)||!x||!p||a.length<29||x.t-p.t!==C.bar||now-x.t> C.bar*2+20000||!(q.prevClose>0))return null;
 const prevDay=day(prior.at(-1)?.t||0), prev=prior.filter(z=>day(z.t)===prevDay);if(prev.length<70)return null;
 const baseline=prior.filter(z=>minute(z.t)===minute(x.t)).map(z=>z.v);if(baseline.length<3||!(mean(baseline)>0))return null;
 const rv=x.v/mean(baseline),gain=pct(x.c,q.prevClose),liveGain=pct(q.ltp,q.prevClose),cl=a.map(z=>z.c),e9=ema(cl,9),e15=ema(cl,15),{adx,atr}=indicators(a),r=rsi(cl),vol=today.reduce((s,z)=>s+z.v,0),vwap=vol?today.reduce((s,z)=>s+(z.h+z.l+z.c)/3*z.v,0)/vol:null,range=x.h-x.l;
 const checks={early:gain>=1.5&&gain<=6&&liveGain>=1.5&&liveGain<=6,volume:rv>=3,ema:x.c>e9&&e9>e15&&e9>ema(cl.slice(0,-1),9),vwap:vwap!==null&&x.c>vwap,rsi:r>=60&&r<=85,adx:adx>=25,breakout:x.c>Math.max(...prev.map(z=>z.h),p.h),body:range>0&&(x.c-x.o)/range>=.6&&(x.h-x.c)/range<=.2,continuation:x.c>p.c&&p.c>p.o,protection:atr>0&&range<=3*atr&&Math.abs(q.ltp-x.c)<=atr&&q.ltp>=x.c-.5*atr};
 const score=Object.values(checks).filter(Boolean).length*10,confirmed=score===100&&(!oiRequired||oiOK);const entry=x.h,sl=x.l;
 return {score,signal:confirmed?'VERY_STRONG_MOMENTUM':score>=80&&checks.early&&checks.volume?'WATCH':'WAIT',price:q.ltp,gain:round(liveGain),rv:round(rv),ema9:round(e9),ema15:round(e15),adx:round(adx),rsi:round(r),vwap:round(vwap),oiStatus:oiRequired?(oiOK?'LONG_BUILDUP':'NOT_CONFIRMED'):'NOT_APPLICABLE',checks,candleTime:x.t,entry:confirmed?round(entry):null,sl:confirmed?round(sl):null,level10:round(q.prevClose*1.1),level20:round(q.prevClose*1.2)};
}
async function cycle(){const now=Date.now(),d=day(now),m=minute(now);if(scanDay!==d){scanDay=d;alerts.length=0;seen.clear();candidates.clear();candles.clear();historyMeta.clear();premarket=[];coverage={};}if(masterDay!==d)await master();if(!C.token){error='UPSTOX_ACCESS_TOKEN missing';return;}if(holidaySet.has(d)||[0,6].includes(weekday(now))||m<540||m>=930)return;
 const all=await getQuotes([...cash.keys()]);pre.track(all,Date.now(),fresh);const ranked=[];for(const [k,q] of all){if(!cash.has(k)||!fresh(q)||!(q.prevClose>0))continue;const gain=pct(q.ltp,q.prevClose);if(gain>=1)ranked.push({...cash.get(k),gain:round(gain),price:q.ltp,volume:q.volume});}ranked.sort((a,b)=>b.gain-a.gain);coverage={universe:cash.size,freshQuotes:[...all.values()].filter(q=>fresh(q)).length,shortlisted:ranked.length,historyChecked:0};
 if(m<555){premarket=ranked.slice(0,30);lastScan=new Date().toISOString();error=null;return;}
 candidates.clear();const selected=ranked.slice(0,24);for(const u of selected){if(!session(Date.now()))break;await loadHistory(u.key);if(historyMeta.get(u.key)?.error)continue;let oiOK=false;const f=futures.get(u.key);if(f){await loadHistory(f.key);const a=(candles.get(f.key)||[]).filter(z=>day(z.t)===d),x=a.at(-1),p=a.at(-2);oiOK=!historyMeta.get(f.key)?.error&&!!x&&!!p&&x.t===candles.get(u.key)?.at(-1)?.t&&x.t-p.t===C.bar&&p.oi>0&&x.oi>p.oi&&x.c>p.c;}
 const q=(await getQuotes([u.key])).get(u.key);const r=evaluate(candles.get(u.key)||[],q,Date.now(),!!f,oiOK);coverage.historyChecked++;if(!r||r.signal==='WAIT')continue;const row={symbol:u.symbol,...r,checkedAt:Date.now()};candidates.set(u.key,row);if(r.signal==='VERY_STRONG_MOMENTUM'){const id=u.key+':'+d;if(!seen.has(id)){seen.add(id);const alert={...row,id};alerts.unshift(alert);console.log('[V20 MOMENTUM ALERT]',JSON.stringify(alert));}}}
 // bound historical cache to current shortlist
 const keep=new Set(selected.flatMap(u=>[u.key,futures.get(u.key)?.key]));for(const map of [candles,historyMeta])for(const k of map.keys())if(!keep.has(k)&&map.size>100)map.delete(k);lastScan=new Date().toISOString();error=null;
}
const wave=require("./wave")({C,IDX,N,day,minute,session,fresh,request,getQuotes,loadHistory,candles,historyMeta,ema,indicators,rsi,mean,expiryDay});
function snapshot(){const now=Date.now();return {version:C.version,indexSignals:wave.rows(),marketOpen:session(now),manualTradeOnly:true,autoOrder:false,lastScan,error,coverage,advancedPremarket:pre.state,premarketSource:'UPSTOX_QUOTE_PROXY_NOT_AUCTION',premarket,rows:[...candidates.values()].filter(r=>session(now)&&now-r.checkedAt<180000).sort((a,b)=>b.score-a.score||b.rv-a.rv),alerts};}
function start(){const server=http.createServer((req,res)=>{const p=new URL(req.url,'http://localhost').pathname;const json=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj));};if(req.method!=='GET')return json(405,{});if(p==='/health')return json(200,{ok:true,version:C.version,premarketModuleLoaded:typeof pre.scan==='function'});if(p.startsWith('/api/')){if(C.apiKey&&req.headers['x-api-key']!==C.apiKey)return json(401,{error:'Unauthorized'});return json(200,snapshot());}if(p==='/'||p==='/index.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return fs.createReadStream(path.join(__dirname,'index.html')).on('error',()=>res.end('Missing index.html')).pipe(res);}json(404,{});});server.listen(C.port,'0.0.0.0',()=>console.log('[V21] SERVER STARTED',C.port));let timer;async function run(){try{await wave.scan(); if(process.env.STOCK_SCAN==="1")await cycle();}catch(e){error=e.message;console.error('[V20]',error);}if(!closed)timer=setTimeout(run,30000);}run();let preBusy=false;const preTimer=setInterval(async()=>{const t=Date.now();if(preBusy||[0,6].includes(weekday(t))||holidaySet.has(day(t)))return;preBusy=true;try{await pre.scan(t);}catch(e){console.error(e.message);}finally{preBusy=false;}},5000);for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>{closed=true;clearTimeout(timer);clearInterval(preTimer);server.close();setTimeout(()=>process.exit(0),1000).unref();});}
module.exports={evaluate,rsi};if(require.main===module)start();
