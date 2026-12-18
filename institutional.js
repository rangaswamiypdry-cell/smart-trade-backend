'use strict';
// Directional setup, not proof of institutional identity. All flow is estimated.
function detect({bars,flow,futures,now=Date.now(),day}) {
 const wait=reason=>({stage:'WAIT',reason,checks:{}});
 if(!futures || !Number.isFinite(futures.tradeTime)||now-futures.tradeTime>120000||now<futures.tradeTime-5000) return wait('FUTURES_STALE');
 const b=bars.at(-1), p=bars.at(-2); if(!b||!p) return wait('CANDLES_WARMUP');
 const dir=Math.sign(b.close-p.close); if(!dir)return wait('FLAT');
 const fbars=(flow?.candles||[]).filter(x=>!x.partial&&x.t+300000<=now&&x.t+300000<= (b.time+300)*1000&&new Date(x.t+19800000).toISOString().slice(0,10)===day);
 const fb=fbars.at(-1), prior=fbars.slice(0,-1).slice(-20);
 const vol=fbars.reduce((s,x)=>s+x.v,0), avg=prior.length?prior.reduce((s,x)=>s+x.v,0)/prior.length:0;
 const vwap=vol>0?fbars.reduce((s,x)=>s+(x.h+x.l+x.c)/3*x.v,0)/vol:null;
 const aligned=fb?.t===b.time*1000;
 const cur=flow?.current, stats=flow?.check?.stats;
 const freshFlow=flow?.key===futures.instrumentKey&&now-flow?.last?.t<=10000&&now>=flow?.last?.t;
 const coverage=stats?.classified??0;
 const closedFlow=freshFlow&&stats?.time===b.time*1000&&coverage>=0.3;
 const checks={breakout:dir*(b.close-(dir>0?p.high:p.low))>0, futuresDirection:dir*futures.priceChange>0&&futures.volumeDelta>0, oiIncrease:futures.oiChange>0, volumeRatio:aligned&&avg>0?fb.v/avg:null, vwap:aligned?vwap:null, vwapAligned:!!(aligned&&vwap!==null&&dir*(fb.c-vwap)>0), flowDelta:closedFlow?stats.delta:null, flowCoverage:closedFlow?coverage:null, absorptionHint:!!(closedFlow&&dir*stats.delta<0&&dir*(b.close-b.open)>0), liveDelta: freshFlow&&cur?.coverage>=0.3?cur.delta:null};
 const score=Number(checks.oiIncrease)+Number(checks.volumeRatio>=1.2)+Number(checks.vwapAligned)+Number(dir*checks.flowDelta>0)+Number(dir*checks.liveDelta>0);
 const ready=checks.breakout&&checks.futuresDirection&&checks.vwapAligned&&score>=3;
 return {stage:ready?'SETUP_CONFIRMED':checks.futuresDirection&&score>=2?'EARLY_WARNING':'WAIT',side:dir>0?'BUY':'SELL',score,checks,reason:ready?'DIRECTIONAL_BREAKOUT': 'AWAITING_CONFIRMATION',dataQuality:'FLOW_ESTIMATE_NOT_INSTITUTION_ID'};
}
module.exports={detect};

// Radar confirmation is separate from the completed-candle detector.
module.exports.radar = function(sides, flow, blast, now=Date.now()) {
  const ce=sides?.CE, pe=sides?.PE;
  const valid=w=>w&&Number.isFinite(w.asOf)&&now-w.asOf>=0&&now-w.asOf<=10000;
  if(!valid(ce)||!valid(pe)) return {stage:'WAIT',reason:'BOTH_SIDES_REQUIRED',CE:valid(ce)?ce:null,PE:valid(pe)?pe:null};
  const best=ce.score>=pe.score?ce:pe, other=best===ce?pe:ce;
  const pressure=flow?.last&&now-flow.last.t<=10000&&now>=flow.last.t?flow.current?.pressure:'UNKNOWN';
  const aligned=pressure===best.type;
  const eligible=best.score>=70&&best.score-other.score>=20&&best.checks.direction&&best.checks.premium&&best.checks.oi;
  const confirmed=eligible&&aligned&&blast?.status==='BREAKOUT_WATCH'&&blast.type===best.type&&now-Date.parse(blast.asOf)<=10000&&now>=Date.parse(blast.asOf);
  return {CE:ce,PE:pe,pressure,side:eligible?best.type:null,stage:confirmed?'BLAST_CONFIRMED':eligible&&aligned?'MOMENTUM_BUILDING':eligible?'PRE_BLAST_WATCH':'WAIT',reason:eligible?'FILTER_SCORE_NOT_PROBABILITY':'WEAK_OR_CONFLICTING',asOf:Math.min(ce.asOf,pe.asOf),manualOnly:true};
};
