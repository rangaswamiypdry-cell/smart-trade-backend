'use strict';
// Only explicitly configured official-source adapters. No futures LTP substitution.
function createPremarket(){
 const feeds={news:process.env.PREMARKET_NEWS_URL,auction:process.env.PREMARKET_AUCTION_URL};
 const cache={}; let busy=false;
 const clock=()=>{const d=new Date(Date.now()+19800000);return {date:d.toISOString().slice(0,10),minute:d.getUTCHours()*60+d.getUTCMinutes(),weekday:d.getUTCDay()};};
 async function read(kind,date){
  if(!feeds[kind])return {status:'DATA_UNAVAILABLE',reason:'OFFICIAL_SOURCE_NOT_CONFIGURED',rows:[]};
  try{const url=new URL(feeds[kind]);if(url.protocol!=='https:')throw Error('HTTPS_REQUIRED');const r=await fetch(url,{signal:AbortSignal.timeout(10000),headers:{Accept:'application/json'}});if(!r.ok)throw Error('HTTP '+r.status);const j=await r.json();if(j.date!==date||j.verified!==true||!Array.isArray(j.rows)||typeof j.source!=='string'||!j.source.startsWith('https://'))throw Error('UNVERIFIED_ADAPTER_RESPONSE');return {status:'ADAPTER_REPORTED_VERIFIED',source:j.source,rows:j.rows.slice(0,500),asOf:Date.now()};}catch(e){return {status:'DATA_UNAVAILABLE',reason:e.message,rows:[]};}
 }
 async function tick(){if(busy)return;const c=clock();if(cache.date!==c.date){for(const k of Object.keys(cache))delete cache[k];cache.date=c.date;}if(c.weekday===0||c.weekday===6)return;busy=true;try{if(c.minute>=525&&c.minute<555&&(!cache.news||Date.now()-(cache.newsAttempt||0)>60000)){cache.newsAttempt=Date.now();cache.news=await read('news',c.date);}if(c.minute>=540&&c.minute<555){cache.auction=await read('auction',c.date);}}finally{busy=false;}}
 function status(universe){const c=clock(),names=new Set(universe.filter(x=>!x.index).map(x=>x.name));const valid=cache.date===c.date;const news=valid&&cache.news||{status:'DATA_UNAVAILABLE',rows:[]};const auction=valid&&cache.auction||{status:'DATA_UNAVAILABLE',rows:[]};const rows=auction.rows.filter(x=>names.has(x.symbol)&&Number.isFinite(x.indicativePrice)&&x.indicativePrice>0&&Number.isFinite(x.previousClose)&&x.previousClose>0&&Number.isFinite(x.timestamp)&&x.timestamp<=Date.now()&&Date.now()-x.timestamp<=60000).map(x=>({...x,gapPct:100*(x.indicativePrice/x.previousClose-1),pressure:Number.isFinite(x.buyQty)&&Number.isFinite(x.sellQty)&&x.buyQty>=0&&x.sellQty>=0&&x.buyQty+x.sellQty>0?(x.buyQty-x.sellQty)/(x.buyQty+x.sellQty):null})).sort((a,b)=>Math.abs(b.gapPct)-Math.abs(a.gapPct));return {date:c.date,news:{...news,rows:news.rows.filter(x=>names.has(x.symbol))},auction:{status:auction.status,reason:auction.reason,source:auction.source},shortlist:c.minute>=548&&c.minute<555?rows.slice(0,15):[],manualOnly:true,sessionVerified:false};}
 return {tick,status};
}
module.exports={createPremarket};
