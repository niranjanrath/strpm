const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const defaults={id:"main",capital:2000,risk:20,rr:2,maxTrades:3,currency:"EUR",timeframe:"Intraday (5-minute)"};
let currentTicker=null, currentView="dashboard", importFileText="";
const sample={
  "schema_version":"1.0","ticker":"NVDA","company":"NVIDIA Corporation","why_today":"Illustrative sample only; replace with current research before making decisions.",
  "catalyst_type":"news","catalyst":"Sample catalyst text with date; verify against a current primary source.",
  "analyst":"Sample analyst summary; verify firm actions and dates.","sector":"Information Technology - Semiconductors; sample sector description.",
  "sector_bias":"neutral","market":"Sample S&P 500 and Nasdaq description.","market_bias":"neutral",
  "data_as_of":"2026-12-11T16:00:00-05:00","data_delay":"eod","data_source":"Illustrative sample values; not live market data.",
  "price":127.53,"vwap":126.66,"ema9":null,"ema20":128.44,"rsi":53.7,"rvol":0.7,"support":127.18,"resistance":128.92,
  "sources":[{"url":"https://www.nasdaq.com/market-activity/stocks/nvda","note":"Example source URL; verify current information."}],
  "interpretation":"Sample narrative. Verify all market facts and timestamps before use.","daily_trend":"down","intraday_trend":"up",
  "volume_read":"Sample: relative volume below average.","assessment":"bearish","assessment_reason":"Sample assessment based on illustrative input.",
  "plan":{"trigger":"Break and hold above resistance with volume confirmation.","entry":128.92,"stop":127.18,"target":132.4,"invalidation":"Loss of support."},
  "suggested_decision":{"value":"wait","reason":"Sample decision: insufficient confirmation."}
};
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function money(v,currency="USD"){return v==null?"—":`${currency==="EUR"?"€":currency==="GBP"?"£":"$"}${Number(v).toLocaleString(undefined,{maximumFractionDigits:2})}`;}
function decisionClass(d){return d==="BUY"?"good":d==="AVOID"?"bad":"warn";}
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600);}
async function settings(){return await DB.get("settings","main")||defaults;}
async function saveSettings(v){await DB.put("settings",{...defaults,...v,id:"main"});}
function go(view){currentView=view;$$(".view").forEach(v=>v.classList.remove("active"));const target=$("#"+view+"View");if(target)target.classList.add("active");$$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===view));$("#pageTitle").textContent=({dashboard:"Dashboard",stocks:"Stock Research",detail:"Stock Analysis",compare:"Compare Stocks",journal:"Trade Journal",settings:"Settings",template:"Template v1.0"})[view]||"Dashboard";render();}
async function render(){if(currentView==="template")return;if(currentView==="dashboard")await renderDashboard();if(currentView==="stocks")await renderStocks();if(currentView==="detail")await renderDetail();if(currentView==="compare")await renderCompare();if(currentView==="journal")await renderJournal();if(currentView==="settings")await renderSettings();}
async function enrichedStocks(){const list=await DB.all("stocks"),cfg=await settings();return list.map(s=>({...s,analysis:Analysis.run(s,cfg)}));}
async function renderDashboard(){const list=await enrichedStocks(),counts={BUY:0,WAIT:0,AVOID:0};list.forEach(s=>counts[s.analysis.decision]++);const stats=[["Stocks researched",list.length,"Imported JSON records"],["BUY setups",counts.BUY,"Rule-based screening"],["WAIT",counts.WAIT,"Need confirmation"],["AVOID",counts.AVOID,"Weak or unsuitable evidence"]];$("#statsGrid").innerHTML=stats.map(x=>`<div class="stat-card"><div class="stat-label">${x[0]}</div><div class="stat-value">${x[1]}</div><div class="stat-foot">${x[2]}</div></div>`).join("");const sorted=[...list].sort((a,b)=>new Date(b.importedAt||0)-new Date(a.importedAt||0)).slice(0,7);$("#recentStocks").innerHTML=sorted.length?tableStocks(sorted):empty("No stock research imported","Use Import JSON to add your first stock.");$("#decisionDistribution").innerHTML=Object.entries(counts).map(([k,v])=>`<div class="dist-row"><b>${k}</b><div class="bar"><span style="width:${list.length?v/list.length*100:0}%;background:${k==="BUY"?"var(--green)":k==="AVOID"?"var(--red)":"var(--amber)"}"></span></div><b>${v}</b></div>`).join("");$("#lastUpdated").textContent=list.length?`${list.length} stock${list.length===1?"":"s"} saved locally`:"No imports yet";}
function tableStocks(list){return `<table><thead><tr><th>Ticker</th><th>Company</th><th>Price</th><th>Assessment</th><th>Decision</th><th>Data as of</th></tr></thead><tbody>${list.map(s=>`<tr><td><button class="table-link" data-open="${esc(s.ticker)}">${esc(s.ticker)}</button></td><td>${esc(s.company)}</td><td>${money(s.price)}</td><td>${esc(s.analysis.assessment)}</td><td><span class="pill ${decisionClass(s.analysis.decision)}">${s.analysis.decision}</span></td><td>${esc(s.data_as_of||"—")}</td></tr>`).join("")}</tbody></table>`;}
function empty(title,desc){return `<div class="empty-state"><strong>${title}</strong>${desc}</div>`;}
async function renderStocks(){let list=await enrichedStocks();const q=($("#stockSearch").value||"").toLowerCase(),f=$("#decisionFilter").value;list=list.filter(s=>(s.ticker.toLowerCase().includes(q)||s.company.toLowerCase().includes(q))&&(!f||s.analysis.decision===f));$("#stocksList").innerHTML=list.length?list.map(s=>`<article class="stock-card" data-open="${esc(s.ticker)}"><div class="stock-card-top"><span class="ticker">${esc(s.ticker)}</span><span class="pill ${decisionClass(s.analysis.decision)}">${s.analysis.decision}</span></div><div class="company">${esc(s.company)}</div><div class="stock-price">${money(s.price)}</div><div class="card-meta"><span>${s.analysis.assessment} · Score ${s.analysis.score}</span><span>${esc(s.data_delay||"—")}</span></div></article>`).join(""):empty("No matching stocks","Import JSON or change your filters.");}
async function renderDetail(){const s=await DB.get("stocks",currentTicker);if(!s){go("stocks");return;}const cfg=await settings(),a=Analysis.run(s,cfg),sources=Array.isArray(s.sources)?s.sources:[];const level=(label,val)=>`<div class="key-value"><span>${label}</span><b>${val==null?"—":esc(val)}</b></div>`;$("#stockDetail").innerHTML=`
<div class="hero-stock">
 <div class="hero-box"><div class="eyebrow">${esc(s.ticker)} · ${esc(s.company)}</div><div class="hero-price">${money(s.price)}</div><span class="muted">Data as of ${esc(s.data_as_of||"not supplied")} · ${esc(s.data_delay||"delay unknown")}</span></div>
 <div class="hero-box"><div class="muted">Suggested decision from rules</div><h2 style="margin-top:10px"><span class="pill ${decisionClass(a.decision)}">${a.decision}</span></h2><p class="muted">${esc(s.suggested_decision?.reason||"Generated from imported data and configured rules.")}</p></div>
 <div class="hero-box"><div class="muted">Rule-based assessment</div><div class="hero-price">${a.assessment}</div><div class="muted">Score ${a.score} · ${a.missing.length} missing indicators</div></div>
</div>
<div class="detail-grid">
 <article class="panel"><div class="panel-head"><h3>Technical indicators</h3></div><div class="metric-grid">${[["Price",s.price],["VWAP",s.vwap],["EMA9",s.ema9],["EMA20",s.ema20],["RSI",s.rsi],["RVOL",s.rvol==null?null:s.rvol+"x"]].map(([k,v])=>`<div class="metric"><small>${k}</small><strong>${v==null?"Missing":esc(v)}</strong></div>`).join("")}</div>${level("Support",s.support)}${level("Resistance",s.resistance)}<p class="risk-note">Indicator timeframe: use the timeframe specified in the imported data source. This app does not infer or verify it.</p></article>
 <article class="panel"><div class="panel-head"><h3>Market & sector</h3></div>${level("Market bias",s.market_bias)}${level("Sector bias",s.sector_bias)}${level("Daily trend",s.daily_trend)}${level("Intraday trend",s.intraday_trend)}<p class="muted">${esc(s.market||"Market context not supplied.")}</p><p class="muted">${esc(s.sector||"Sector context not supplied.")}</p></article>
 <article class="panel"><div class="panel-head"><h3>Trading plan · long idea</h3></div>${level("Trigger",a.plan.trigger)}${level("Entry",a.plan.entry==null?null:money(a.plan.entry))}${level("Stop-loss",a.plan.stop==null?null:money(a.plan.stop))}${level("Target",a.plan.target==null?null:money(a.plan.target))}${level("Risk / reward",a.plan.riskReward==null?null:"1:"+a.plan.riskReward)}<p class="risk-note">${esc(a.plan.notes)}</p></article>
 <article class="panel"><div class="panel-head"><h3>Risk & position sizing</h3></div>${a.sizing?`${level("Shares",a.sizing.shares)}${level("Capital required",money(a.sizing.capitalRequired,cfg.currency))}${level("Maximum loss",money(a.sizing.maxLoss,cfg.currency))}${level("Potential profit",money(a.sizing.potentialProfit,cfg.currency))}`:empty("Not calculated","A valid plan and configured risk are required.")}</article>
 <article class="panel"><div class="panel-head"><h3>Research & catalysts</h3></div><p class="muted">${esc(s.why_today||"")}</p><p>${esc(s.catalyst||"No catalyst supplied.")}</p><p class="muted">${esc(s.analyst||"No analyst information supplied.")}</p><p class="muted">${esc(s.interpretation||"")}</p></article>
 <article class="panel"><div class="panel-head"><h3>Assessment & evidence</h3></div><ul class="list-clean">${a.reasons.map(x=>`<li>${esc(x)}</li>`).join("")||"<li>Insufficient indicator data.</li>"}</ul>${a.missing.length?`<p class="risk-note warning">Missing: ${esc(a.missing.join(", "))}</p>`:""}<p class="muted">${esc(s.assessment_reason||"")}</p><p class="muted">${esc(s.volume_read||"")}</p></article>
 <article class="panel"><div class="panel-head"><h3>News sources</h3></div>${sources.length?sources.map(x=>`<p><a href="${safeUrl(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.url||"Source")}</a><br><span class="muted">${esc(x.note||"")}</span></p>`).join(""):empty("No sources supplied","Add source URLs in your research JSON.")}</article>
 <article class="panel"><div class="panel-head"><h3>Imported data & provenance</h3></div>${level("Data source",s.data_source)}${level("Data delay",s.data_delay)}${level("Imported at",s.importedAt)}${level("Schema version",s.schema_version)}<p class="risk-note">Imported facts are not independently verified. Confirm current quotes, timestamps, liquidity, spreads and news before trading.</p></article>
</div>`;
}
function safeUrl(url){try{const u=new URL(url);return ["https:","http:"].includes(u.protocol)?u.href:"#";}catch{return "#";}}
async function renderCompare(){const list=await enrichedStocks();$("#compareContent").innerHTML=list.length?`<table><thead><tr><th>Ticker</th><th>Price</th><th>Daily</th><th>Intraday</th><th>RSI</th><th>RVOL</th><th>Market</th><th>Sector</th><th>Assessment</th><th>Decision</th></tr></thead><tbody>${list.map(s=>`<tr><td><button class="table-link" data-open="${esc(s.ticker)}">${esc(s.ticker)}</button></td><td>${s.price??"—"}</td><td>${esc(s.daily_trend||"—")}</td><td>${esc(s.intraday_trend||"—")}</td><td>${s.rsi??"—"}</td><td>${s.rvol==null?"—":s.rvol+"x"}</td><td>${esc(s.market_bias||"—")}</td><td>${esc(s.sector_bias||"—")}</td><td>${s.analysis.assessment}</td><td><span class="pill ${decisionClass(s.analysis.decision)}">${s.analysis.decision}</span></td></tr>`).join("")}</tbody></table>`:empty("Nothing to compare","Import two or more stocks to compare them.");}
async function renderJournal(){const trades=await DB.all("trades");$("#journalContent").innerHTML=trades.length?`<table><thead><tr><th>Date</th><th>Ticker</th><th>Entry</th><th>Exit</th><th>Qty</th><th>P/L</th><th>Notes</th><th></th></tr></thead><tbody>${trades.sort((a,b)=>b.date.localeCompare(a.date)).map(t=>{const pl=t.exit==null?"—":money((t.exit-t.entry)*t.quantity);return `<tr><td>${esc(t.date)}</td><td>${esc(t.ticker)}</td><td>${t.entry}</td><td>${t.exit??"—"}</td><td>${t.quantity}</td><td>${pl}</td><td>${esc(t.notes||"")}</td><td><button class="text-btn" data-trade-delete="${t.id}">Delete</button></td></tr>`}).join("")}</tbody></table>`:empty("No trades recorded","Use Record trade after executing a trade.");}
async function renderSettings(){const s=await settings(),f=$("#settingsForm");Object.entries(s).forEach(([k,v])=>{if(f.elements[k])f.elements[k].value=v;});}
function openImport(){ $("#importMessage").className="message hidden";$("#jsonInput").value="";$("#importDialog").showModal();}
async function doImport(){try{const text=$("#pasteTab").classList.contains("hidden")?importFileText:$("#jsonInput").value;const records=Validator.parse(text);let done=0;for(const s of records){const old=await DB.get("stocks",s.ticker);await DB.saveStock(s,s.raw||s,!!old);done++;}$("#importMessage").className="message success";$("#importMessage").textContent=`Successfully imported ${done} stock record(s).`;toast(`${done} stock record(s) imported`);setTimeout(()=>{if($("#importDialog").open)$("#importDialog").close();go("stocks");},700);}catch(e){$("#importMessage").className="message error";$("#importMessage").textContent=e.message;}}
function download(name,data){const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
async function exportAll(){const [stocks,snapshots,trades,cfg]=await Promise.all([DB.all("stocks"),DB.all("researchSnapshots"),DB.all("trades"),settings()]);download("stock-research-backup.json",{backup_version:"1.0",exportedAt:new Date().toISOString(),stocks,snapshots,trades,settings:cfg});}
async function exportOne(){const s=await DB.get("stocks",currentTicker);if(s)download(`${s.ticker.toLowerCase()}-research.json`,s.raw||s);}
async function importBackup(file){try{const d=JSON.parse(await file.text());for(const s of (d.stocks||[]))await DB.put("stocks",s);for(const t of (d.trades||[]))await DB.add("trades",t);if(d.settings)await saveSettings(d.settings);toast("Backup imported");render();}catch(e){toast("Backup import failed: "+e.message);}}
async function deleteStock(){if(!currentTicker||!confirm(`Delete ${currentTicker} and its current research record? Historical snapshots are retained.`))return;await DB.del("stocks",currentTicker);toast("Stock deleted");go("stocks");}
const TEMPLATE_V1 = `US Stock Research & Day Trading JSON Generator — Version 1.0 (5-minute)

You are my US stock research analyst and day-trading decision-support assistant. Research the US-listed stock: [ENTER TICKER].

Search the web now. Use the latest publicly accessible, verifiable information and generate exactly one valid JSON object for my Stock Trading Research Desk PWA. My objective is to shortlist 3–5 stocks for a US trading session through company research, catalysts, 5-minute technical analysis and predefined risk management. This is decision support, not automated trading or a guarantee of profit.

CORE RULES
- Prefer company investor relations, SEC filings, Nasdaq/NYSE, Reuters, Bloomberg, CNBC and reputable financial data providers.
- Cite source URLs and publication/access timestamps for material claims.
- Never invent prices, indicator values, news, analyst ratings, support/resistance or trading levels. Use null and explain missing data.
- Distinguish verified facts, analyst opinions and your interpretation.
- Do not mix 5-minute and daily indicator values. Use completed 5-minute candles and record the latest completed candle timestamp.
- If reliable 5-minute data is unavailable, do not substitute daily indicators. Mark unavailable values null, lower data_quality and normally choose WAIT.
- Never force a BUY recommendation.

1. COMPANY AND CATALYST
Research company overview, industry/sector, latest announcements, earnings, products, contracts, partnerships, regulatory developments, analyst upgrades/downgrades, price-target changes and upcoming catalysts. Prioritise primary sources. Identify publication dates and explain why the stock may be relevant today. Classify catalyst_type as earnings, news, analyst, sector, macro or none. Do not present stale news as new.

2. MARKET AND SECTOR
Assess S&P 500, Nasdaq Composite or Nasdaq 100, relevant sector ETF, macroeconomic events and sector news. Set market_bias and sector_bias to bullish, neutral or bearish and explain why.

3. PRIMARY TECHNICAL ANALYSIS — 5-MINUTE
Use consistent, completed 5-minute OHLCV candles. Research or calculate: latest price; regular-session cumulative VWAP; EMA 9; EMA 20; RSI 14; RVOL; 5-minute support and resistance. EMA 9 and EMA 20 must be calculated from 5-minute closing prices. Never substitute EMA 10 for EMA 9 or daily values for 5-minute values. Verify the source timeframe. A displayed quote alone does not prove availability of 5-minute history. Do not calculate from insufficient candle history.

Interpretation: price above VWAP can indicate intraday strength; EMA 9 above EMA 20 supports short-term positive momentum; RSI above/below 50 can support positive/negative momentum but must not be used alone. RVOL should compare volume with a meaningful historical baseline for the same intraday period. Do not compare one 5-minute bar with full-day volume and call it RVOL. A breakout without volume confirmation deserves caution.

4. DAILY TREND CONFIRMATION
Use daily candles separately for broader context. Assess daily trend and important daily support/resistance. Set daily_trend and intraday_trend (5-minute). Never mix daily indicators into 5-minute fields.

5. SUPPORT AND RESISTANCE
Use recent 5-minute swing highs/lows, repeated reaction areas, consolidation zones, breakout levels and relevant previous daily highs/lows. Explain why levels matter. Do not invent levels from arbitrary percentages or analyst targets. Return null if reliable history is unavailable.

6. VOLUME AND MOMENTUM
Explain price versus VWAP, EMA 9 versus EMA 20, RSI confirmation, volume confirmation, proximity to key levels, whether a recovery has meaningful volume or is a low-volume bounce, and whether 5-minute and daily trends agree. Treat indicators as combined evidence, not standalone signals.

7. ANALYSTS AND CATALYSTS
Summarise latest verifiable Buy/Hold/Sell opinions, upgrades/downgrades, average or median target if available, upcoming earnings and known events. Include publication dates and URLs. Analyst consensus is context, not a 5-minute entry trigger. Flag stale or unavailable information.

8. CONDITIONAL TRADING PLAN
Only create a long setup when evidence supports one. Define observable entry trigger, entry, stop-loss, target, optional extension target, invalidation and reward-to-risk ratio. Possible triggers include confirmed breakout, successful retest, or positive momentum with volume confirmation. Do not invent prices to complete the schema. If no valid setup exists, set numerical plan fields null and explain why. Validate reward/risk arithmetic.

9. DECISION FRAMEWORK
Evaluate catalyst, market, sector, 5-minute trend, momentum, volume, price structure, risk/reward and data quality. Set assessment bullish, neutral or bearish. Decision: buy only when a valid conditional setup has sufficient evidence and predefined risk; wait when confirmation/data is missing; avoid when evidence is unfavourable, risk excessive or data unreliable. A positive indicator score alone is never sufficient for BUY.

10. DATA QUALITY
Set data_quality HIGH, MEDIUM or LOW. HIGH means important data is recent, sourced and consistent; MEDIUM means some inputs are delayed/incomplete; LOW means important information cannot be verified. Data quality is not probability of profit. List limitations.

11. OUTPUT — EXACT JSON ONLY
Return one valid JSON object, no Markdown or surrounding explanation. Use double quotes, null for unavailable numbers, no comments/trailing commas, and ISO 8601 timestamps with timezone. Follow this schema:

{
  "schema_version": "1.0",
  "ticker": "",
  "company": "",
  "why_today": "",
  "catalyst_type": "none",
  "catalyst": "",
  "analyst": "",
  "sector": "",
  "sector_bias": "neutral",
  "market": "",
  "market_bias": "neutral",
  "data_as_of": "",
  "data_delay": "delayed",
  "data_source": "",
  "price": null,
  "vwap": null,
  "ema9": null,
  "ema20": null,
  "rsi": null,
  "rvol": null,
  "support": null,
  "resistance": null,
  "sources": [{"url": "", "note": "", "published_at": "", "accessed_at": ""}],
  "interpretation": "",
  "daily_trend": "sideways",
  "intraday_trend": "sideways",
  "volume_read": "",
  "assessment": "neutral",
  "assessment_reason": "",
  "data_quality": "low",
  "data_limitations": [],
  "indicator_timeframe": "5m",
  "indicator_data_as_of": "",
  "last_completed_candle": "",
  "session_type": "regular",
  "session_timezone": "America/New_York",
  "plan": {"trigger": "", "entry": null, "stop": null, "target": null, "invalidation": "", "reward_risk": null},
  "suggested_decision": {"value": "wait", "reason": ""}
}

FINAL VALIDATION
Confirm ticker/company, catalyst freshness, source credibility, 5-minute timeframe of EMA 9/EMA 20/RSI/VWAP/RVOL, completed-candle timestamp, session consistency, support/resistance evidence, plan arithmetic and decision consistency. If 5-minute data cannot be verified, do not fabricate it: return null, explain the limitation, lower data_quality and prefer WAIT or AVOID. The JSON must represent the best verifiable public evidence available at research time.`;


function buildTemplateV1(){
  const technical=Number($("#technicalLookback")?.value||50);
  const structure=Number($("#structureLookback")?.value||30);
  const rvol=Number($("#rvolLookback")?.value||20);
  return TEMPLATE_V1
    .replace("Use consistent, completed 5-minute OHLCV candles.",`Use consistent, completed 5-minute OHLCV candles. Retrieve at least ${technical} completed 5-minute candles where available for technical context and indicator calculation. Do not treat this as a requirement to use incomplete candles.`)
    .replace("Use recent 5-minute swing highs/lows, repeated reaction areas, consolidation zones, breakout levels and relevant previous daily highs/lows.",`Use the most recent ${structure} completed 5-minute candles for swing highs/lows, repeated reaction areas, consolidation zones and breakout levels, together with relevant previous daily highs/lows. If ${structure} candles are unavailable, use the available history and disclose the shorter lookback.`)
    .replace("RVOL should compare volume with a meaningful historical baseline for the same intraday period.",`RVOL should compare volume with a meaningful historical baseline for the same intraday period, preferably using the equivalent 5-minute time slot across up to ${rvol} prior regular sessions. If that history is unavailable, return null and explain the limitation.`)
    .replace("Do not calculate from insufficient candle history.",`Do not calculate from insufficient candle history. Requested technical history lookback: ${technical} completed 5-minute candles.`)
    .replace("Do not invent levels from arbitrary percentages or analyst targets.",`Use a support/resistance lookback of ${structure} completed 5-minute candles where available. Do not invent levels from arbitrary percentages or analyst targets.`)
    .replace('"indicator_timeframe": "5m",',`"indicator_timeframe": "5m",
  "technical_lookback_candles": ${technical},
  "structure_lookback_candles": ${structure},
  "rvol_lookback_sessions": ${rvol},`);
}
function refreshTemplate(){const box=$("#templatePrompt");if(box)box.value=buildTemplateV1();}

function bind(){ $$(".nav-item").forEach(b=>b.addEventListener("click",()=>go(b.dataset.view)));$$("[data-goto]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.goto)));$("#openImportBtn").onclick=openImport;$("#openImportBtn2").onclick=openImport;$("#importBtn").onclick=doImport;$("#sampleBtn").onclick=()=>{$("#jsonInput").value=JSON.stringify(sample,null,2);$("#pasteTab").classList.remove("hidden");$("#fileTab").classList.add("hidden");$$(".tab").forEach((t,i)=>t.classList.toggle("active",i===0));};$$(".tab").forEach(t=>t.onclick=()=>{$$(".tab").forEach(x=>x.classList.toggle("active",x===t));$("#pasteTab").classList.toggle("hidden",t.dataset.tab!=="paste");$("#fileTab").classList.toggle("hidden",t.dataset.tab!=="file");});$("#jsonFile").onchange=async e=>{const f=e.target.files[0];if(f){importFileText=await f.text();$("#fileName").textContent=f.name;}};$("#stockSearch").oninput=renderStocks;$("#decisionFilter").onchange=renderStocks;document.body.addEventListener("click",e=>{const open=e.target.closest("[data-open]");if(open){currentTicker=open.dataset.open;go("detail");}const del=e.target.closest("[data-trade-delete]");if(del&&confirm("Delete this trade record?"))DB.del("trades",Number(del.dataset.tradeDelete)).then(renderJournal);});$("#backToStocks").onclick=()=>go("stocks");$("#deleteStockBtn").onclick=deleteStock;$("#exportOneBtn").onclick=exportOne;$("#exportAllBtn").onclick=exportAll;$("#exportAllBtn2").onclick=exportAll;$("#backupInput").onchange=e=>e.target.files[0]&&importBackup(e.target.files[0]);$("#newTradeBtn").onclick=()=>{$("#tradeForm").reset();$("#tradeForm").elements.date.value=new Date().toISOString().slice(0,10);$("#tradeDialog").showModal();};$("#tradeForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target),t=Object.fromEntries(f.entries());t.ticker=t.ticker.toUpperCase();["entry","exit","stop","plannedEntry","quantity"].forEach(k=>t[k]=t[k]===""?null:Number(t[k]));await DB.add("trades",t);$("#tradeDialog").close();toast("Trade saved");renderJournal();};$("#settingsForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);await saveSettings({capital:Number(f.get("capital")),risk:Number(f.get("risk")),rr:Number(f.get("rr")),maxTrades:Number(f.get("maxTrades")),currency:f.get("currency"),timeframe:f.get("timeframe")});toast("Settings saved");};
  const promptBox=$("#templatePrompt"); refreshTemplate();
  ["#technicalLookback","#structureLookback","#rvolLookback"].forEach(id=>$(id)?.addEventListener("change",refreshTemplate));
  $("#resetTemplateBtn")?.addEventListener("click",()=>{$("#technicalLookback").value="50";$("#structureLookback").value="30";$("#rvolLookback").value="20";refreshTemplate();toast("Template settings reset");});
  $("#copyTemplateBtn")?.addEventListener("click",async()=>{const current=buildTemplateV1();try{await navigator.clipboard.writeText(current);toast("Updated Version 1.0 prompt copied");}catch{promptBox.focus();promptBox.select();toast("Clipboard unavailable — prompt selected for manual copy");}});
  $("#selectTemplateBtn")?.addEventListener("click",()=>{refreshTemplate();promptBox.focus();promptBox.select();});
}
(async()=>{try{await DB.open();await settings().then(s=>saveSettings(s));$("#storageStatus").textContent="IndexedDB ready";bind();go("dashboard");if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./service-worker.js").catch(()=>{});}catch(e){$("#storageStatus").textContent="Storage unavailable";console.error(e);toast("Could not initialise local database.");}})();