
'use strict';
const fs=require('node:fs');
const state={rows:[],final:null,sources:{},backtest:null,tracking:[],push:'NOT_CONFIGURED'};
const date=t=>new Date(t+19800000).toISOString().slice(0,10);
const min=t=>Math.floor(((t+19800000)%86400000)/60000);
const num=x=>typeof x==='number'&&Number.isFinite(x);
const positive=x=>num(x)&&x>0;
const gain=(a,b)=>100*(a/b-1);
const file=process.env.PREMARKET_STATE_FILE||'premarket-state.json';

try{
 state.final=JSON.parse(fs.readFileSync(file,'utf8'));
}catch{}

async function source(name,now){
 const url=process.env[name+'_URL'];
 if(!url){
  state.sources[name]='SOURCE_PENDING';
  return [];
 }
 try{
  const r=await fetch(url,{
   headers:process.env[name+'_TOKEN']?
   {Authorization:'Bearer '+process.env[name+'_TOKEN']}:{},
   signal:AbortSignal.timeout(8000)
  });
  if(!r.ok)throw Error('HTTP '+r.status);
  const j=await r.json();
  if(!Array.isArray(j.rows)||j.date!==date(now))
   throw Error('INVALID_OR_STALE_DATA');
  state.sources[name]='RECEIVED_UNVERIFIED_PROVIDER';
  return j.rows;
 }catch(e){
  state.sources[name]=e.message;
  return [];
 }
}

function score(a,n={},d={},now=Date.now()){
 if(!a.symbol||!positive(a.price)||!positive(a.prevClose)||
 !num(a.timestamp)||date(a.timestamp)!==date(now)||
 min(a.timestamp)<540||min(a.timestamp)>548||
 now-a.timestamp>180000||a.timestamp>now+5000)return null;

 const g=gain(a.price,a.prevClose);
 const rv=positive(a.baselineVolume)&&num(a.matchedVolume)?
 a.matchedVolume/a.baselineVolume:null;
 const ratio=positive(a.sellQty)&&num(a.buyQty)?
 a.buyQty/a.sellQty:null;

 const checks={
  gap:g>=1&&g<=8,
  volume:rv>=3,
  pressure:ratio>=2,
  news:n.positiveNews===true,
  results:n.positiveResults===true,
  deals:d.positiveDeal===true,
  room10:positive(a.upperBand)&&a.upperBand>=a.prevClose*1.1,
  room20:positive(a.upperBand)&&a.upperBand>=a.prevClose*1.2
 };

 const weights={
  gap:20,volume:25,pressure:25,
  news:5,results:5,deals:5,
  room10:10,room20:5
 };

 const points=Object.keys(checks).reduce(
 (s,k)=>s+(checks[k]?weights[k]:0),0);

 return {
  symbol:a.symbol,key:a.key,price:a.price,
  gain:g,rv,ratio,score:points,checks,
  level10:a.prevClose*1.1,
  level20:a.prevClose*1.2,
  upperBand:a.upperBand??null,
  signal:points>=80&&checks.gap&&checks.volume&&
  checks.pressure&&checks.room10?'AUCTION_WATCH':'WAIT',
  timestamp:a.timestamp
 };
}

async function push(message){
 const url=process.env.PUSH_WEBHOOK_URL;
 if(!url){
  state.push='SOURCE_PENDING';
  return;
 }
 try{
  const r=await fetch(url,{
   method:'POST',
   headers:{
    'Content-Type':'application/json',
    ...(process.env.PUSH_WEBHOOK_TOKEN?
    {Authorization:'Bearer '+process.env.PUSH_WEBHOOK_TOKEN}:{})
   },
   body:JSON.stringify({message}),
   signal:AbortSignal.timeout(8000)
  });
  if(!r.ok)throw Error('HTTP '+r.status);
  state.push='WEBHOOK_ACCEPTED';
 }catch(e){
  state.push=e.message;
 }
}

async function scan(now=Date.now()){
 const m=min(now),d=date(now);
 if(m<540||m>550||state.final?.date===d)return;

 const [a,n,b]=await Promise.all(
 ['AUCTION','NEWS_RESULTS','BULK_DEALS'].map(x=>source(x,now)));

 const nm=new Map(n.map(x=>[x.symbol,x]));
 const bm=new Map(b.map(x=>[x.symbol,x]));

 state.rows=a.map(x=>score(x,nm.get(x.symbol),
 bm.get(x.symbol),Date.now()))
 .filter(Boolean)
 .sort((x,y)=>y.score-x.score)
 .slice(0,30);

 if(min(Date.now())>=548){
  state.final={
   date:d,at:Date.now(),
   status:state.rows.length?'WATCHLIST':'SOURCE_PENDING_OR_NO_DATA',
   rows:state.rows
  };

  try{
   fs.writeFileSync(file,JSON.stringify(state.final));
  }catch{}

  console.log('[V21 FINAL]',JSON.stringify(state.final));

  await push('V21 '+d+' '+state.final.status+' '+
  state.rows.filter(x=>x.signal==='AUCTION_WATCH')
  .map(x=>x.symbol+' '+x.score).join(', '));
 }
}

function track(quotes,now,fresh){
 if(state.final?.date!==date(now))return;
 state.tracking=state.final.rows.map(r=>{
  const q=quotes.get(r.key);
  return {
   symbol:r.symbol,
   price:fresh(q,now)?q.ltp:null,
   signal:!fresh(q,now)?'STALE':
   q.ltp>=r.level20?'LEVEL20_REACHED':
   q.ltp>=r.level10?'LEVEL10_REACHED':
   q.ltp>r.price?'ABOVE_AUCTION_PRICE':'BELOW_AUCTION_PRICE'
  };
 });
}

function backtest(rows){
 const eligible=rows.filter(x=>
 x.signal==='AUCTION_WATCH'&&positive(x.prevClose)&&
 positive(x.sessionHigh)&&num(x.timestamp)&&
 num(x.highTimestamp)&&x.highTimestamp>x.timestamp&&
 date(x.highTimestamp)===date(x.timestamp));

 return {
  samples:eligible.length,
  hit10:eligible.filter(x=>x.sessionHigh>=x.prevClose*1.1).length,
  hit20:eligible.filter(x=>x.sessionHigh>=x.prevClose*1.2).length,
  note:'Reference-level hit counts, not strategy returns; requires archived point-in-time signals and subsequent highs'
 };
}

module.exports={state,scan,track,score,backtest};
    
