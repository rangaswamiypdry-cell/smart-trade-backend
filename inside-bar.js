'use strict';
const B=300000;
const day=t=>new Date(t+19800000).toISOString().slice(0,10);
const round=n=>Math.round(n*100)/100;
function ema(a,n){let v=a.slice(0,n).reduce((s,x)=>s+x,0)/n;for(const x of a.slice(n))v+=(x-v)*2/(n+1);return v;}
function indicators(a){
 const c=a.map(x=>x.c), tr=[],up=[],down=[],gain=[],loss=[];
 for(let i=1;i<a.length;i++){const b=a[i],p=a[i-1],u=b.h-p.h,d=p.l-b.l;tr.push(Math.max(b.h-b.l,Math.abs(b.h-p.c),Math.abs(b.l-p.c)));up.push(u>d&&u>0?u:0);down.push(d>u&&d>0?d:0);gain.push(Math.max(0,b.c-p.c));loss.push(Math.max(0,p.c-b.c));}
 const smooth=x=>{let v=x.slice(0,14).reduce((s,y)=>s+y,0)/14;const out=[v];for(const y of x.slice(14)){v=(13*v+y)/14;out.push(v);}return out;};
 const t=smooth(tr),u=smooth(up),d=smooth(down),dx=t.map((v,i)=>u[i]+d[i]>0?100*Math.abs(u[i]-d[i])/(u[i]+d[i]):0),g=smooth(gain).at(-1),l=smooth(loss).at(-1);
 const volume=a.reduce((s,b)=>s+b.v,0),avg=a.slice(-21,-1).reduce((s,b)=>s+b.v,0)/20;
 return {ema9:ema(c,9),ema15:ema(c,15),rsi:g+l?100*g/(g+l):50,adx:smooth(dx).at(-1),vwap:volume?a.reduce((s,b)=>s+(b.h+b.l+b.c)/3*b.v,0)/volume:null,volumeRatio:avg?a.at(-1).v/avg:null};
}
function analyze(bars,stats,last,open,now=Date.now()){
 const wait=reason=>({stage:'WAIT',reason,manualOnly:true,autoOrder:false});
 if(!open)return wait('MARKET_CLOSED');
 if(!last||!Number.isFinite(last.t)||now-last.t>10000||last.t>now)return wait('FUTURES_STALE');
 const a=bars.filter(b=>Number.isFinite(b.t)&&b.t+B<=now&&day(b.t)===day(now)).sort((a,b)=>a.t-b.t);
 const b=a.at(-1),i=a.at(-2),m=a.at(-3);
 if(!m||now-b.t-B>90000)return wait('CANDLES_STALE_OR_WARMUP');
 const valid=x=>!x.partial&&[x.o,x.h,x.l,x.c,x.v].every(Number.isFinite)&&x.l>0&&x.h>=Math.max(x.o,x.c)&&x.l<=Math.min(x.o,x.c)&&x.v>=0;
 if(![m,i,b].every(valid)||b.t-i.t!==B||i.t-m.t!==B)return wait('CANDLE_GAP_OR_PARTIAL');
 const inside=(x,y)=>x.h<y.h&&x.l>y.l;
 const base={manualOnly:true,autoOrder:false,priceBasis:'FUTURES_POINTS'};
 if(!inside(i,m))return inside(b,i)?{...base,stage:'EARLY_WARNING',reason:'INSIDE_BAR_DETECTED',motherHigh:i.h,motherLow:i.l,candleTime:b.t}:wait('NO_INSIDE_BAR');
 const setup={...base,motherHigh:m.h,motherLow:m.l,candleTime:b.t};
 const dir=b.c>m.h&&b.c>b.o?1:b.c<m.l&&b.c<b.o?-1:0;
 if(!dir)return {...setup,stage:'WAIT',reason:'NO_MOTHER_RANGE_BREAK'};
 if(a.length<28||!a.every((x,j)=>valid(x)&&(!j||x.t-a[j-1].t===B)))return {...setup,stage:'WAIT',reason:'INDICATOR_WARMUP_OR_GAP'};
 const k=indicators(a);
 const checks={ema:dir*(k.ema9-k.ema15)>0,vwap:Number.isFinite(k.vwap)&&dir*(b.c-k.vwap)>0,rsi:dir>0?k.rsi>=55:k.rsi<=45,adx:k.adx>=20,volume:k.volumeRatio>=1.5,oi:stats?.time===b.t&&stats.changeOI>0,price:stats?.time===b.t&&dir*stats.priceChange>0};
 if(!Object.values(checks).every(Boolean))return {...setup,stage:'WAIT',reason:'FILTERS_NOT_CONFIRMED',checks,indicators:k};
 const sl=dir>0?m.l:m.h,risk=Math.abs(b.c-sl);
 return {...setup,stage:'CONFIRMED',reason:'INSIDE_BAR_BREAKOUT',side:dir>0?'CE':'PE',entry:round(b.c),sl:round(sl),tp1:round(b.c+dir*2*risk),tp2:round(b.c+dir*3*risk),checks,indicators:k};
}
module.exports={analyze};
