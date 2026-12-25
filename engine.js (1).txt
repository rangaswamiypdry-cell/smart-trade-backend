'use strict';
const pct=(a,b)=>100*(a/b-1);
function evaluate(points,now,benchmark,requireRelative=false){
 const wait=reason=>({stage:'WAIT',reason});
 const x=points.at(-1); if(!x||now-x.t>10000||x.t>now+1000)return wait('STALE');
 const at=s=>points.findLast(p=>p.t<=x.t-s*1000&&p.t>=x.t-s*1000-10000);
 const a=at(60),b=at(120),c=at(300); if(!a||!b||!c)return wait('WARMUP_5MIN');
 if(![x,a,b,c].every(p=>p.p>0&&p.oi>0&&p.v>=0&&p.atp>0)||x.v<a.v||a.v<b.v||b.v<c.v)return wait('INVALID_DATA');
 const move=pct(x.p,a.p),dir=Math.sign(move),oi=pct(x.oi,a.oi),prior=a.v-b.v,volume=x.v-a.v;
 if(!dir||prior<=0)return wait('NO_BASELINE');
 const ratio=volume/prior,accel=dir*(move-pct(a.p,b.p)),range=points.filter(p=>p.t>=c.t&&p.t<=a.t).map(p=>p.p);
 const relative=Number.isFinite(benchmark)?pct(x.p,c.p)-benchmark:null;
 const checks={price:Math.abs(move)>=0.12,oi:oi>=0.1,volume:ratio>=2,acceleration:accel>0,vwap:dir*(x.p-x.atp)>0,relative:relative!==null&&dir*relative>=0.15,breakout:dir>0?x.p>Math.max(...range):x.p<Math.min(...range)};
 const score=Object.values(checks).filter(Boolean).length; const core=checks.price&&checks.oi&&checks.volume&&checks.vwap;
 const stage=core&&checks.breakout&&checks.acceleration&&(!requireRelative||checks.relative)?'BREAKOUT_WATCH':core?'EARLY_WARNING':'WAIT';
 return {stage,side:dir>0?'BUY':'SELL',score:Math.round(score/7*100),price:x.p,atp:x.atp,move,oi,ratio,relative,checks,asOf:x.t,manualOnly:true};
}
module.exports={evaluate,pct};
