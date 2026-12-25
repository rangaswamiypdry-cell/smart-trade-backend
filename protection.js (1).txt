'use strict';
function confirm(bars,sig,now){
 if(sig.stage!=='BREAKOUT_WATCH')return {};
 const fail=reason=>({stage:'EARLY_WARNING',reason});
 const a=bars.filter(b=>b.t+300000<=now).slice(-30);
 if(a.length<30||a.some(b=>![b.t,b.o,b.h,b.l,b.c,b.v].every(Number.isFinite)||b.partial))return fail('WAIT_HISTORY_30_BARS');
 const r=a.at(-1), q=a.at(-2), base=a.slice(-7,-2), d=sig.side==='BUY'?1:-1;
 const day=t=>new Date(t+19800000).toISOString().slice(0,10);if(day(r.t)!==day(now)||day(q.t)!==day(now)||r.t-q.t!==300000||now-r.t-300000>90000)return fail('WAIT_FRESH_SESSION_CANDLES');
 if(!Number.isFinite(r.oi)||!Number.isFinite(q.oi)||q.oi<=0||!Number.isFinite(sig.atp)||sig.atp<=0)return fail('WAIT_VERIFIED_OI_ATP');
 const ema=n=>a.slice(n).reduce((e,b)=>e+(b.c-e)*2/(n+1),a.slice(0,n).reduce((s,b)=>s+b.c,0)/n);
 let gain=0,loss=0,tr=0,plus=0,minus=0,dx=[];
 for(let i=1;i<a.length;i++){const b=a[i],p=a[i-1],ch=b.c-p.c,u=b.h-p.h,v=p.l-b.l,t=Math.max(b.h-b.l,Math.abs(b.h-p.c),Math.abs(b.l-p.c));if(i<=14){gain+=Math.max(ch,0)/14;loss+=Math.max(-ch,0)/14;tr+=t;plus+=u>v&&u>0?u:0;minus+=v>u&&v>0?v:0;}else{gain=(gain*13+Math.max(ch,0))/14;loss=(loss*13+Math.max(-ch,0))/14;tr=tr-tr/14+t;plus=plus-plus/14+(u>v&&u>0?u:0);minus=minus-minus/14+(v>u&&v>0?v:0);}if(i>=14)dx.push(plus+minus?100*Math.abs(plus-minus)/(plus+minus):0);}
 const rsi=loss?100-100/(1+gain/loss):gain?100:50;let adx=dx.slice(0,14).reduce((s,x)=>s+x,0)/14;for(const x of dx.slice(14))adx=(adx*13+x)/14;
 const level=d>0?Math.max(...base.map(b=>b.h)):Math.min(...base.map(b=>b.l));
 const retest=d>0?r.l<=level*1.001&&r.c>level:r.h>=level*.999&&r.c<level;
 const continuation=d*(r.c-q.c)>0&&d*(r.c-r.o)>0&&Math.abs(r.c-r.o)>=0.6*(r.h-r.l)&&Math.abs(r.c/level-1)<=0.005;
 const checks={ema:d*(ema(9)-ema(15))>0,rsi:d>0?rsi>=60:rsi<=40,adx:adx>=25,breakout:d*(q.c-level)>0,retest:retest||continuation,oi:r.oi>q.oi,atp:d*(r.c-sig.atp)>0,volume:r.v>=2*base.reduce((s,b)=>s+b.v,0)/base.length,price:d*(r.c-q.c)>0};
 if(!Object.values(checks).every(Boolean))return {...fail('CONFIRMATION_FILTER_WAIT'),protectionChecks:checks,rsi,adx};
 const entry=sig.price,sl=d>0?r.l:r.h,risk=d*(entry-sl);if(!(risk>0&&risk/entry<=.01))return fail('RISK_DISTANCE_INVALID');
 return {stage:'CONFIRMED',candleTime:r.t,side:sig.side,entry,sl,target1:entry+d*2*risk,target2:entry+d*3*risk,protectionChecks:checks,rsi,adx};
}
module.exports={confirm};
