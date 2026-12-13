/* Transparent rule-based analysis. Does not invent missing market facts. */
const Analysis = (() => {
  const n = v => typeof v === "number" && Number.isFinite(v) ? v : null;
  const round = (v, p=2) => v == null ? null : Number(v.toFixed(p));
  function run(s, settings) {
    const price=n(s.price), vwap=n(s.vwap), e9=n(s.ema9), e20=n(s.ema20), rsi=n(s.rsi), rvol=n(s.rvol);
    const reasons=[], missing=[];
    let score=0;
    if(price==null) missing.push("price");
    if(vwap==null) missing.push("VWAP");
    if(e9==null) missing.push("EMA9");
    if(e20==null) missing.push("EMA20");
    if(rsi==null) missing.push("RSI");
    if(rvol==null) missing.push("relative volume");
    if(price!=null && vwap!=null){ if(price>vwap){score++;reasons.push("Price is above VWAP (positive intraday positioning).");} else {score--;reasons.push("Price is below VWAP (intraday weakness).");} }
    if(e9!=null && e20!=null){if(e9>e20){score+=2;reasons.push("EMA9 is above EMA20 (bullish short-term alignment).");}else{score-=2;reasons.push("EMA9 is below EMA20 (bearish short-term alignment).");}}
    if(rsi!=null){if(rsi>=50 && rsi<=70){score++;reasons.push("RSI is in a positive momentum range.");}else if(rsi<45){score--;reasons.push("RSI indicates weak momentum.");}else if(rsi>70){score--;reasons.push("RSI is elevated; chase risk may be higher.");}}
    if(rvol!=null){if(rvol>=1.5){score++;reasons.push("Relative volume indicates stronger-than-normal participation.");}else if(rvol<0.8){score--;reasons.push("Relative volume is below normal; move lacks volume confirmation.");}}
    const daily=String(s.daily_trend||"").toLowerCase(), intra=String(s.intraday_trend||"").toLowerCase();
    if(daily==="up"){score++;reasons.push("Imported daily trend is up.");} else if(daily==="down"){score-=2;reasons.push("Imported daily trend is down.");}
    if(intra==="up"){score++;reasons.push("Imported intraday trend is up.");} else if(intra==="down"){score--;reasons.push("Imported intraday trend is down.");}
    const market=String(s.market_bias||"").toLowerCase(), sector=String(s.sector_bias||"").toLowerCase();
    if(market==="bullish")score++; if(market==="bearish")score--;
    if(sector==="bullish")score++; if(sector==="bearish")score--;
    const imported=String(s.suggested_decision?.value||"").toLowerCase();
    let decision = score>=4 ? "BUY" : score<=-2 ? "AVOID" : "WAIT";
    if(missing.length>=3) decision="WAIT";
    if(imported==="avoid" && decision==="BUY") decision="WAIT";
    const support=n(s.support), resistance=n(s.resistance);
    let plan={trigger:"Wait for a confirmed break above resistance with improving volume and price holding above VWAP.",entry:null,stop:null,target:null,riskReward:null,valid:false,notes:"No executable plan: required price levels or indicators are missing."};
    if(price!=null && support!=null && resistance!=null && resistance>price && support<price){
      const entry=resistance, stop=support, risk=entry-stop, reward=entry+(risk*(Number(settings.rr)||2));
      plan={trigger:`A sustained move above ${round(entry)} with price holding above VWAP and volume confirmation.`,entry:round(entry),stop:round(stop),target:round(reward),riskReward:Number(settings.rr)||2,valid:true,notes:"Illustrative rule-derived levels from imported resistance/support and configured risk/reward. Confirm against live prices before use."};
      if(vwap==null || rvol==null) plan.notes += " VWAP or relative volume is missing, so trigger confirmation is incomplete.";
    }
    const capital=Number(settings.capital)||0, maxRisk=Number(settings.risk)||0;
    let sizing=null;
    if(plan.valid && maxRisk>0 && plan.entry>plan.stop){
      const shares=Math.floor(maxRisk/(plan.entry-plan.stop));
      sizing={shares,capitalRequired:round(shares*plan.entry),maxLoss:round(shares*(plan.entry-plan.stop)),potentialProfit:round(shares*(plan.target-plan.entry)),capitalLimitShares:plan.entry>0?Math.floor(capital/plan.entry):0};
      sizing.shares=Math.min(sizing.shares,sizing.capitalLimitShares);
      sizing.capitalRequired=round(sizing.shares*plan.entry);
      sizing.maxLoss=round(sizing.shares*(plan.entry-plan.stop));
      sizing.potentialProfit=round(sizing.shares*(plan.target-plan.entry));
    }
    const assessment=score>=3?"Bullish":score<=-2?"Bearish":"Neutral";
    return {score,decision,assessment,reasons,missing,plan,sizing,computedAt:new Date().toISOString(),importedDecision:imported||null};
  }
  return { run };
})();