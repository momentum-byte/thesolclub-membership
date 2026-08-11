/* ===== Sol Club Decision Intelligence — application ===== */
"use strict";
SolCalc.init(SOL);
/* ---------- state ---------- */
const LS="solclub_v13_scenario";
let state={mode:"base",inputs:SolCalc.base(),cpDesignId:"A",funnel:{...SOL.trx.funnelDefaults},towerFilter:null};
try{const s=localStorage.getItem(LS); if(s){const p=JSON.parse(s); if(p&&p.inputs){state=Object.assign(state,p); state.mode=p.mode==="approved"?"approved":"edited";}}}catch(e){}
let R=SolCalc.engine(state.inputs);        // live scenario results
const RB=SolCalc.engine(SolCalc.base());   // immutable v1.3 Base results
function recompute(){R=SolCalc.engine(state.inputs); persist(); render();}
function persist(){try{localStorage.setItem(LS,JSON.stringify({mode:state.mode,inputs:state.inputs,cpDesignId:state.cpDesignId}));}catch(e){}}
function resetBase(){state.mode="base";state.inputs=SolCalc.base();state.cpDesignId="A";try{localStorage.removeItem(LS);}catch(e){};recompute();}
function markEdited(){if(state.mode==="base")state.mode="edited";}
/* ---------- helpers ---------- */
const $=(s,el)=>(el||document).querySelector(s);
const fmtRM=v=>v==null?"—":(v<0?"−RM":"RM")+Math.abs(Math.round(v)).toLocaleString();
const fmtRMm=v=>v==null?"—":(v<0?"−RM":"RM")+(Math.abs(v)/1e6).toFixed(2)+"M";
const fmtPct=(v,d)=>v==null?"—":(v*100).toFixed(d==null?1:d)+"%";
const fmtN=v=>v==null?"—":Math.round(v).toLocaleString();
function chip(txt,cls){return '<span class="chip '+cls+'">'+txt+'</span>';}
function clsChip(c){const m={FACT:"c-fact",ACTUAL:"c-fact",FILE:"c-ext","EXTERNAL RESEARCH":"c-ext",INFERENCE:"c-infer",ASSUMPTION:"c-assum","ASSUMPTION (PLACEHOLDER)":"c-prov","FACT (policy)":"c-fact","MODEL OUTPUT":"c-model",UNKNOWN:"c-unknown","DECISION REQUIRED":"c-warn"};return chip(c,m[c]||"c-assum");}
function confChip(c){const t=(c||"").toLowerCase();const cls=t.startsWith("high")?"conf-h":(t.startsWith("med")?"conf-m":"conf-l");return chip(c||"Low","chip "+cls);}
function provChip(){return chip("PROVISIONAL","c-prov");}
function kpi(lab,val,sub,extra){return '<div class="kpi"><div class="lab">'+lab+'</div><div class="val">'+val+'</div><div class="sub">'+(sub||"")+'</div>'+(extra||"")+'</div>';}
function table(headers,rows,opts){opts=opts||{};
 let h='<div class="twrap'+(opts.cls?' '+opts.cls:'')+'"><table><caption class="sr-only" style="position:absolute;left:-9999px">'+(opts.caption||'')+'</caption><thead><tr>';
 headers.forEach(x=>h+='<th scope="col"'+(x.num?' class="num"':'')+'>'+(x.t||x)+'</th>');h+='</tr></thead><tbody>';
 rows.forEach(r=>{h+='<tr>';r.forEach((c,i)=>{const num=headers[i]&&headers[i].num;h+='<td'+(num?' class="num"':'')+'>'+(c==null?"—":c)+'</td>';});h+='</tr>';});
 return h+'</tbody></table></div>';}
function svgLine(series,labels,w,h,fmt){ // simple multi-series line chart
 w=w||560;h=h||180;const pad=42;const all=series.flatMap(s=>s.data);const mn=Math.min(0,...all),mx=Math.max(...all,1);
 const X=i=>pad+i*(w-pad-10)/(labels.length-1||1), Y=v=>h-24-(v-mn)*(h-40)/((mx-mn)||1);
 let s='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Chart" style="width:100%;height:auto">';
 s+='<line x1="'+pad+'" y1="'+Y(0)+'" x2="'+(w-8)+'" y2="'+Y(0)+'" stroke="#C9C2AD" stroke-width="1"/>';
 series.forEach(sr=>{let d="";sr.data.forEach((v,i)=>{d+=(i?"L":"M")+X(i)+","+Y(v);});
  s+='<path d="'+d+'" fill="none" stroke="'+sr.color+'" stroke-width="2.2"/>';
  sr.data.forEach((v,i)=>{s+='<circle cx="'+X(i)+'" cy="'+Y(v)+'" r="3" fill="'+sr.color+'"/>';});});
 labels.forEach((l,i)=>{s+='<text x="'+X(i)+'" y="'+(h-6)+'" font-size="10" text-anchor="middle" fill="#6B6A60">'+l+'</text>';});
 s+='<text x="4" y="14" font-size="10" fill="#6B6A60">'+(fmt||"")+'</text></svg>';return s;}
/* ---------- navigation ---------- */
const SECTIONS=[
 ["trx","TRX Intelligence Centre"],["cockpit","Executive Cockpit"],["board","Board View"],
 ["membership","Membership Products"],["corporate","Corporate Products"],["scenario","Scenario Lab"],
 ["capacity","Capacity & Yield"],["pipeline","Corporate Pipeline"],["assumptions","Assumptions & Evidence"],
 ["decisions","Decisions & Experiments"]];
let current="trx";
function go(id){current=id;render();window.scrollTo(0,0);}
function renderNav(){
 $("#nav").innerHTML=SECTIONS.map(s=>'<button aria-current="'+(s[0]===current)+'" onclick="go(\''+s[0]+'\')">'+s[1]+'</button>').join("");
 const m=$("#mobileNav");m.innerHTML=SECTIONS.map(s=>'<option value="'+s[0]+'"'+(s[0]===current?" selected":"")+'>'+s[1]+'</option>').join("");
 m.onchange=e=>go(e.target.value);}
/* ---------- scenario badge ---------- */
function scenBadge(){const m=state.mode;
 const map={base:["Workbook Base (v1.3)","sb-base"],edited:["User-edited scenario","sb-edit"],approved:["Approved management scenario","sb-appr"]};
 const x=map[m];return '<span class="scen-badge '+x[1]+'">'+x[0]+'</span>';}
/* ---------- provenance-rich metric card ---------- */
function fin(lab,val,period,cls,conf,range,defRef){
 return '<div class="kpi"><div class="lab">'+lab+'</div><div class="val">'+val+'</div>'+
 '<div class="sub">'+period+' · '+clsChip(cls)+confChip(conf)+'</div>'+
 (range?'<div class="range">Range: '+range+'</div>':'')+
 '<div class="range"><a href="#" onclick="go(\'assumptions\');return false">Definition & source</a>'+(defRef?' — '+defRef:'')+'</div></div>';}
/* ================= TRX INTELLIGENCE CENTRE ================= */
function vTRX(){
 const t=SOL.trx;
 let h='<div class="pagehead"><h2>TRX Intelligence Centre</h2><p>Everything currently known about TRX and the ~500m catchment — people, companies, towers, residents, visitors — consolidated to decision grade. Every figure carries its classification, confidence and source. Estimates are never presented as facts.</p></div>';
 h+='<div class="alert warn"><strong>Anti-double-counting rule:</strong> mall visitors (45M <em>visits</em>), office workers (18–29k people) and residents (1,750–3,500 people) overlap heavily — workers and residents ARE mall footfall. They are never summed into one audience total in this application.</div>';
 // A. headline
 h+='<h3 style="font-family:var(--serif);color:var(--forest2)">A · Headline overview</h3><div class="grid g4">';
 t.headline.forEach(x=>{h+='<div class="kpi"><div class="lab">'+x.label+'</div><div class="val" style="font-size:19px">'+x.value+'</div><div class="sub">'+x.geo+' · as of '+x.asOf+'</div><div class="range">'+clsChip(x.cls)+confChip(x.conf)+'</div><details style="border:none;margin:4px 0 0"><summary style="padding:2px 0;font-size:11.5px;font-family:var(--sans);color:var(--grey)">Source & method</summary><div style="font-size:11.5px;color:var(--grey);padding:4px 0"><strong>Source:</strong> '+x.source+'<br><strong>Method:</strong> '+x.method+'<br><strong>Caveat:</strong> '+x.caveat+'</div></details></div>';});
 h+='</div>';
 // B. catchment
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:22px">B · Geographic catchment (location matrix)</h3>';
 h+='<div class="section-note">Exact coordinates and measured walking distances are NOT in the source files — mapping fields are marked "requires validation" rather than fabricated. Bands below reflect qualitative source descriptions.</div>';
 h+=table(["Location","Layer","Walking band","Type","Mapping status"],
  t.towers.map(x=>['<a href="#" onclick="towerSelect(\''+x.name.replace(/'/g,"\\'")+'\');return false"><strong>'+x.name+'</strong></a>',
   x.dist.includes("fringe")?"CBD fringe":(x.dist.includes("5 min")?"~500m":"TRX core"),x.dist,x.type,'<span class="chip c-warn">walk-time requires validation</span>']),
  {caption:"Catchment location matrix"});
 // C. towers
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:22px">C · Tower & development directory</h3>';
 t.towers.forEach(x=>{
  h+='<details'+(state.towerFilter===x.name?' open':'')+'><summary>'+x.name+' — '+x.type+' '+confChip(x.conf)+(x.status.includes("FUTURE")?chip("FUTURE ~2029","c-warn"):"")+'</summary><div class="inner"><dl class="dl">'+
  [["Distance",x.dist],["Size / NLA",x.size],["Occupancy",x.occ],["Workforce / residents",x.people],["Major tenants",x.tenants],["Sector mix",x.sector],["Status",x.status],["Corporate membership potential",x.corpFit],["Individual potential",x.indivFit],["Partner/activation potential",x.partnerFit],["Product fit",x.product],["Sales priority","#"+x.priority],["Source",x.source],["Data gaps",x.gaps]].map(p=>'<dt>'+p[0]+'</dt><dd>'+p[1]+'</dd>').join("")+
  '</dl><p><button class="btn small" onclick="towerToPipeline(\''+x.name.replace(/'/g,"\\'")+'\')">View this location\'s prospects in Pipeline →</button></p></div></details>';});
 // D. directory note
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:22px">D · Business & employer universe</h3>';
 h+='<div class="section-note">The full searchable directory (40 organisations: anchors, enterprise, Corporate Plus prospects, SMEs, aggregators, retail, F&B, luxury, sponsors, future, unqualified) lives in <a href="#" onclick="go(\'pipeline\');return false"><strong>Corporate Pipeline</strong></a> with employer-vs-partner classification preserved. Retail and F&B tenants are partners/activation targets — NOT corporate-membership buyers merely because they are in TRX.</div>';
 const cats={};SOL.pipeline.forEach(p=>{cats[p.cat]=(cats[p.cat]||0)+1;});
 h+='<div class="grid g4">'+Object.entries(cats).map(([k,v])=>kpi(k,v,"organisations")).join("")+'</div>';
 // E. segments
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:22px">E · Population & segment intelligence</h3><div class="grid g2">';
 t.segments.forEach(s=>{h+='<div class="card"><h3>'+s.name+' '+confChip(s.conf)+'</h3><dl class="dl">'+
  [["Population",s.pop],["Geography",s.geo],["Basis",s.basis],["Likely dayparts",s.dayparts],["Need states",s.needs],["Individual fit",'<a href="#" onclick="go(\'membership\');return false">'+s.indiv+'</a>'],["Corporate fit",'<a href="#" onclick="go(\'corporate\');return false">'+s.corp+'</a>'],["Acquisition route",s.acq],["Partnership route",s.partner],["Expected frequency",s.freq],["Capacity implication",s.capacity],["Missing research",s.missing]].map(p=>'<dt>'+p[0]+'</dt><dd>'+p[1]+'</dd>').join("")+'</dl></div>';});
 h+='</div>';
 // F. funnel
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:22px">F · TAM → SAM → obtainable → capacity funnel</h3>';
 h+=funnelBlock();
 // G. footfall
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:22px">G · Footfall opportunity (separate from membership TAM)</h3>';
 h+='<div class="alert warn">45 million annual mall <em>visits</em> are NOT 45 million membership prospects. Footfall is monetised through day passes, trials, events, activations and F&B/recovery attach — each conservatively sized below, all conversion rates are '+chip("ASSUMPTION","c-assum")+'.</div>';
 h+=table(["Opportunity","Basis","Conservative range","Assumptions","Constraint","Evidence"],
  t.footfall.map(f=>[f.opp,f.basis,f.range,f.assum,f.constraint,clsChip(f.conf==="ASSUMPTION"?"ASSUMPTION":f.conf==="UNKNOWN"?"UNKNOWN":"EXTERNAL RESEARCH")]),{caption:"Footfall monetisation"});
 // H. heatmap
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:22px">H · Opportunity heatmap (ranked within lanes — never one composite)</h3>';
 // Layperson scoring: plain questions, word grades, plain-English verdicts
 const QMAP={"Audience size":"How many people?","Commercial value":"How much is it worth?","Ease of access":"How easy to reach them?","Strategic fit":"Does it fit our club?","Repeat potential":"Will they keep coming back?","Capacity compatibility":"Can our courts handle it?","Evidence quality":"How sure are we?","Time to conversion":"How fast to first ringgit?"};
 const GRADE=["","Weak","Limited","Moderate","Strong","Excellent"];
 const verdict=t2=>t2>=32?["PURSUE NOW","c-ok"]:t2>=26?["TEST SOON","c-fact"]:t2>=20?["WORTH WATCHING","c-warn"]:["PARK FOR NOW","c-unknown"];
 h+='<div class="card"><h3>How to read this heatmap</h3><p style="font-size:13px;margin:4px 0">Each opportunity is graded on eight simple questions, from <strong>Weak</strong> to <strong>Excellent</strong>. The grades add up to a plain verdict: <strong>Pursue now</strong> (start this quarter), <strong>Test soon</strong> (run a small pilot first), <strong>Worth watching</strong> (revisit when evidence improves), or <strong>Park for now</strong> (not yet worth effort). The grades are our informed judgement from the research in this app — think of it as a shortlist ranking by experienced operators, not a precise measurement. Opportunity types are ranked in separate lanes on purpose: a great sponsorship and a great membership segment are different kinds of win and should never compete in one list.</p></div>';
 t.heatmap.lanes.forEach(l=>{
  const rows=l.items.map(it=>{const tot=it.scores.reduce((a,b)=>a+b,0);const v=verdict(tot);
   return {tot,cells:['<strong>'+it.name+'</strong>'].concat(it.scores.map(sc=>'<span class="s'+sc+'" style="display:block;border-radius:4px;padding:4px 4px 5px;font-size:11px;line-height:1.25" title="'+sc+' of 5">'+GRADE[sc]+'<br><strong style="font-size:13px">'+sc+'</strong></span>')).concat([chip(v[0],v[1])+'<br><span style="font-size:10.5px;color:var(--grey)">'+tot+' of 40 pts</span>'])};})
   .sort((a,b)=>b.tot-a.tot).map(r=>r.cells);
  h+='<h4 style="margin-top:14px">'+l.lane+'</h4>'+table(["Opportunity"].concat(t.heatmap.criteria.map(c=>({t:QMAP[c]||c,num:false}))).concat(["Verdict"]),rows,{cls:"hm",caption:l.lane+" heatmap"});});
 h+='<p class="section-note">Scale: 1 Weak · 2 Limited · 3 Moderate · 4 Strong · 5 Excellent — each cell shows both the number and the grade. Verdicts: 32+ pts Pursue now · 26–31 Test soon · 20–25 Worth watching · under 20 Park for now. These are judgement calls informed by the evidence base — a ranking aid for where to spend effort first, not a measurement.</p>';
 // I. gaps
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:22px">I · Intelligence gaps & research queue</h3>';
 h+=table(["Gap","Why it matters","Decision affected","Method","Owner","Priority","Status"],
  t.gaps.map(g=>[g.gap,g.why,g.decision,g.method,g.owner,chip(g.priority,g.priority==="CRITICAL"?"c-bad":g.priority==="HIGH"?"c-warn":"c-assum"),g.status]),{caption:"Research queue"});
 h+='<p class="section-note">J · Connections: tower links filter the Pipeline; segment links open products; funnel sliders never write to the financial Base case; prospects are never auto-added to committed ARR; footfall conversion is capacity-constrained in the funnel above. Last reviewed: 12 Aug 2026.</p>';
 return h;}
function funnelCalc(){
 const f=state.funnel;
 const residentsAdd=f.residents*(1-f.residentWorkerOverlap);
 const catchment=f.corePMET+f.fringeExtra+residentsAdd;
 const relevant=catchment*f.relevantShare, reach=relevant*f.reachableShare, trial=reach*f.trialShare, pay=trial*f.payShare, retained=pay*f.retention;
 const perMember=state.inputs.visits.Premium*12*state.inputs.courtShare/state.inputs.playersPerCourt;
 const memberHours=SOL.capacity.netSellable-SOL.capacity.publicProtect-(SOL.capacity.offpeakSellable*0.15);
 const peakPerMember=perMember*(1-state.inputs.offpeakShare);
 const capMax=Math.round(Math.min(memberHours/(perMember||1),SOL.capacity.peakSellable/(peakPerMember||1)));
 return {catchment,steps:[["Total theoretical catchment (core PMET + fringe + non-worker residents)",catchment],
  ["Relevant target population (interest filter)",relevant],["Serviceable / reachable audience",reach],
  ["Trial audience",trial],["Potential paying members",pay],["Active retained members (after churn)",retained],
  ["Capacity-constrained maximum (at current usage assumptions)",capMax]],retained};}
function funnelOutputs(){
 const {catchment,steps,retained}=funnelCalc();
 let h='<div class="wfall">';
 steps.forEach((st,i)=>{const w=Math.max(2,st[1]/catchment*100);
  h+='<div class="row"><span class="lbl">'+st[0]+'</span><span class="amt">'+fmtN(st[1])+'</span><span class="track"><span class="seg" style="left:0;width:'+w+'%;background:'+(i===steps.length-1?"var(--gold)":"var(--forest3)")+'"></span></span></div>';});
 h+='</div><p style="font-size:12.5px;color:var(--grey);margin:8px 0 0">Comparison: v1.3 Base plans '+fmtN(RB.members[2])+' members by Y3 — '+fmtPct(RB.members[2]/(retained||1),0)+' of the funnel\'s retained-member estimate. Capacity, not demand, is the governor.</p>';
 return h;}
window.funnelSet=function(k,v,pct){state.funnel[k]=parseFloat(v)||0;
 const lab=document.getElementById("fv_"+k);if(lab)lab.textContent=k.includes("Share")||k.includes("retention")||k.includes("Overlap")?fmtPct(state.funnel[k],0):fmtN(state.funnel[k]);
 const o=document.getElementById("funnelOut");if(o)o.innerHTML=funnelOutputs();};
function funnelBlock(){
 const f=state.funnel;
 let h='<div class="card"><h3>Funnel (adjustable assumptions — never writes to the financial Base case)</h3>';
 h+='<div id="funnelOut">'+funnelOutputs()+'</div>';
 h+='<p class="section-note">Overlap control: residents assumed '+fmtPct(f.residentWorkerOverlap,0)+' overlapping with tower workers (excluded). Hotel guests and repeat mall visits are excluded entirely — they are footfall opportunities (G), not membership TAM. All shares are '+chip("ASSUMPTION","c-assum")+'. Drag the sliders — the funnel updates live without reloading the page.</p>';
 h+='<h4 style="margin:8px 0 4px;font-size:12px;color:var(--forest3);text-transform:uppercase;letter-spacing:.8px">Catchment populations (editable estimates)</h4><div class="grid g3">';
 [["corePMET","Core-tower PMET",1000],["fringeExtra","Fringe workers",500],["residents","On-site residents",100]].forEach(c=>{
  h+='<div class="ctrl"><label>'+c[1]+' '+chip("INFERENCE","c-infer")+'</label><input type="number" step="'+c[2]+'" min="0" value="'+f[c[0]]+'" onchange="funnelSet(\''+c[0]+'\',this.value)" aria-label="'+c[1]+'"></div>';});
 h+='</div><div class="grid g3">';
 [["relevantShare","Relevant share",0.2,0.9],["reachableShare","Reachable share",0.2,0.9],["trialShare","Trial share",0.05,0.5],["payShare","Trial\u2192paying",0.1,0.6],["residentWorkerOverlap","Resident-worker overlap",0,0.6],["retention","Year-1 retention",0.5,0.95]].forEach(c=>{
  h+='<div class="ctrl"><label>'+c[1]+': <strong id="fv_'+c[0]+'">'+fmtPct(f[c[0]],0)+'</strong> '+chip("ASSUMPTION","c-assum")+'</label><input type="range" min="'+c[2]+'" max="'+c[3]+'" step="0.01" value="'+f[c[0]]+'" oninput="funnelSet(\''+c[0]+'\',this.value)" aria-label="'+c[1]+'"></div>';});
 h+='</div></div>';
 return h;}
function towerSelect(name){state.towerFilter=name;go("trx");}
function towerToPipeline(name){pipeState.search=name.split(" ")[0];go("pipeline");}
/* ================= EXECUTIVE COCKPIT ================= */
function vCockpit(){
 const alerts=R.alerts.map((a,i)=>a!=="OK"?("Y"+(i+1)+" "+a):null).filter(Boolean);
 let h='<div class="pagehead"><h2>Executive Cockpit</h2><p>'+scenBadge()+' &nbsp;Model status: <strong>PASS (42/42 workbook checks · '+paritySummary.text+')</strong> · Launch readiness: <strong>Product layer decision-complete; financials provisional</strong> · Evidence confidence: <strong>Structure high / behavioural inputs unvalidated</strong></p></div>';
 if(state.mode!=="base")h+='<div class="alert warn">You are viewing a '+(state.mode==="edited"?"user-edited":"approved")+' scenario. <button class="btn small ghost" onclick="resetBase()">Reset to v1.3 Base</button></div>';
 h+=alerts.length?'<div class="alert bad"><strong>Active capacity warnings:</strong> '+alerts.join(" · ")+'</div>':'<div class="alert ok">No capacity alerts in current scenario (Base years).</div>';
 h+='<div class="alert warn"><strong>Critical unresolved inputs:</strong> real fixed costs (EBITDA provisional) · pilot churn data · booking curves (peak padel) · CP v2 approval. <a href="#" onclick="go(\'decisions\');return false">Open decision register →</a></div>';
 h+='<div class="grid g4">';
 h+=fin("Recognised revenue (LEAD)",fmtRMm(R.recognised[0]),"Year 1","MODEL OUTPUT","Medium",fmtRMm(R.recognised[0])+" → "+fmtRMm(R.recognised[2])+" (Y1→Y3)","EBITDA & Cash B5");
 h+=fin("Exit ARR / run-rate",fmtRMm(R.exitARR[0]),"end Y1 — run-rate, NOT recognised revenue","MODEL OUTPUT","Medium",fmtRMm(R.exitARR[0])+" → "+fmtRMm(R.exitARR[2]),"Scenarios K+L");
 h+=fin("Individual membership ARR (exit)",fmtRMm(R.membExitARR[0]),"end Y1 run-rate","MODEL OUTPUT","Medium",null,"Scenarios K");
 h+=fin("Corporate exit ARR",fmtRMm(R.corpExitARR[0]),"end Y1 run-rate","MODEL OUTPUT","Medium",fmtRMm(R.corpExitARR[0])+" → "+fmtRMm(R.corpExitARR[2]),"Scenarios L");
 h+=fin("Gross contribution",fmtRMm(R.contribution[0]),"Year 1 recognised basis","MODEL OUTPUT","Medium",null,"EBITDA & Cash B6");
 h+='<div class="kpi"><div class="lab">EBITDA '+provChip()+'</div><div class="val">'+fmtRMm(R.ebitda[0])+'</div><div class="sub">Year 1 · '+clsChip("MODEL OUTPUT")+confChip("Provisional")+'</div><div class="range">Placeholder fixed costs RM'+fmtN(state.inputs.fixedMonthly)+'/mo — awaiting management actuals</div></div>';
 h+='<div class="kpi"><div class="lab">Peak funding requirement '+provChip()+'</div><div class="val">'+fmtRMm(R.peakFunding)+'</div><div class="sub">36-month trough · '+clsChip("MODEL OUTPUT")+'</div><div class="range">Provisional until fixed costs confirmed</div></div>';
 h+='<div class="kpi"><div class="lab">Break-even month '+provChip()+'</div><div class="val">'+(R.breakEven||"beyond 36")+'</div><div class="sub">EBITDA basis · '+clsChip("MODEL OUTPUT")+'</div></div>';
 h+=fin("Corporate capacity utilisation",fmtPct(R.corpCapacity[2]),"Year 3 vs 85% threshold","MODEL OUTPUT","Medium",fmtPct(R.corpCapacity[0])+" → "+fmtPct(R.corpCapacity[2]),"Scenarios AI");
 h+=fin("Peak-padel utilisation",fmtPct(R.peakPadel[2]),"Year 3 — assumption-dependent","MODEL OUTPUT","Low",fmtPct(R.peakPadel[0])+" → "+fmtPct(R.peakPadel[2]),"Scenarios AM");
 h+=fin("Qualified weighted pipeline",fmtRM(SOL.parity.weightedPipeline),"near-term employers","ASSUMPTION","Low","+ "+fmtRM(SOL.parity.futurePipeline)+" future (PwC 2029)","Pipeline P46");
 h+=fin("Pipeline coverage",fmtPct(SOL.parity.weightedPipeline/(R.corpExitARR[0]||1),0),"weighted pipeline ÷ Y1 corporate ARR","MODEL OUTPUT","Low",null,"derived");
 h+='</div>';
 h+='<div class="grid g2" style="margin-top:16px"><div class="chartbox"><h3 style="font-family:var(--serif);margin:4px 0 8px;color:var(--forest2)">EBITDA trajectory (provisional)</h3>'+svgLine([{data:R.ebitda,color:"#1E3A2A"},{data:RB.ebitda,color:"#C9A961"}],["Y1","Y2","Y3"],560,180,"RM — green: current scenario · gold: v1.3 Base")+'<div class="legend">Table: '+R.ebitda.map((v,i)=>"Y"+(i+1)+" "+fmtRMm(v)).join(" · ")+'</div></div>';
 h+='<div class="chartbox"><h3 style="font-family:var(--serif);margin:4px 0 8px;color:var(--forest2)">Recognised revenue vs exit ARR</h3>'+svgLine([{data:R.recognised,color:"#1E3A2A"},{data:R.exitARR,color:"#8C6A1E"}],["Y1","Y2","Y3"],560,180,"green: recognised · dark gold: exit ARR (run-rate)")+'<div class="legend">The gap is ramp reality — never label exit ARR as revenue.</div></div></div>';
 return h;}
/* ================= BOARD VIEW ================= */
function vBoard(){
 const d=(a,b)=>a-b;
 let h='<div class="pagehead noprint"><h2>Board View</h2><p>Print-ready summary. '+scenBadge()+' <button class="btn gold" onclick="window.print()">Print / Save as PDF</button></p></div>';
 h+='<div class="printonly"><h2 style="font-family:var(--serif)">The Sol Club — Board Summary (v1.3)</h2><p>Generated '+new Date().toISOString().slice(0,10)+' · Lead metric: recognised revenue · EBITDA provisional (placeholder fixed costs)</p></div>';
 h+='<div class="card"><h3>Recommended Base case (v1.3)</h3><p>Individual membership foundation with a governed corporate contracted-ARR engine. 800→'+fmtN(RB.members[2])+' members; 10→20 corporate accounts (CP capped at 2); courts paid separately at confirmed rates; corporate off-peak-first inside the 15% allocation cap; Founding capped at 80 and declining without approved tranches.</p></div>';
 h+='<h3 style="font-family:var(--serif);color:var(--forest2)">Downside / Base / Upside</h3>';
 h+=table([{t:"Metric"},{t:"Downside (Low)",num:true},{t:"Base",num:true},{t:"Upside (High)",num:true}],[
  ["Members Y3","≈780 (grid)",fmtN(RB.members[2]),"≈1,740 (grid, capacity-alerted)"],
  ["Corporate accounts Y3","12","20","32 — CAPACITY ALERTS Y2/Y3"],
  ["Corporate exit ARR Y3",fmtRM(8*30000+2*144000+1*240000+1*72000),fmtRM(RB.corpExitARR[2]),fmtRM(20*30000+8*144000+4*240000+4*72000)],
  ["Corp capacity Y3","≈53%",fmtPct(RB.corpCapacity[2]),"≈133% (alert by design)"]],{caption:"Scenario comparison"});
 h+='<h3 style="font-family:var(--serif);color:var(--forest2)">Recognised-revenue bridge (Base, Y1)</h3>';
 const y=RB, y1m=1607500, y1c=244500;
 h+=table([{t:"Component"},{t:"Y1",num:true},{t:"Y2",num:true},{t:"Y3",num:true}],[
  ["Membership recognised (avg active × fee)",fmtRM(1607500),fmtRM(3229577),fmtRM(3948178)],
  ["Corporate recognised (prorated contracts)","≈"+fmtRM(244500),"≈"+fmtRM(946000),"≈"+fmtRM(1385000)],
  ["Court + partner + activation","≈"+fmtRM(y.recognised[0]-1607500-244500),"≈"+fmtRM(y.recognised[1]-3229577-946000),"≈"+fmtRM(y.recognised[2]-3948178-1385000)],
  ["<strong>Total recognised</strong>","<strong>"+fmtRM(y.recognised[0])+"</strong>","<strong>"+fmtRM(y.recognised[1])+"</strong>","<strong>"+fmtRM(y.recognised[2])+"</strong>"],
  ["Exit ARR (run-rate — separate metric)",fmtRM(y.exitARR[0]),fmtRM(y.exitARR[1]),fmtRM(y.exitARR[2])]],{caption:"Revenue bridge"});
 h+='<div class="grid g2"><div class="chartbox"><h3 style="font-family:var(--serif);color:var(--forest2)">EBITDA trajectory '+provChip()+'</h3>'+svgLine([{data:RB.ebitda,color:"#1E3A2A"}],["Y1","Y2","Y3"],540,170,"RM (placeholder fixed costs)")+'</div>';
 h+='<div class="card"><h3>Cash & break-even '+provChip()+'</h3><dl class="dl"><dt>Peak funding need</dt><dd>'+fmtRMm(RB.peakFunding)+' (36-month trough)</dd><dt>EBITDA break-even</dt><dd>Month '+RB.breakEven+'</dd><dt>Y1 acquisition cash</dt><dd>≈RM442k at Base CAC</dd><dt>Fixed-cost status</dt><dd>PLACEHOLDER RM265k/mo — all three figures move when actuals land</dd></dl></div></div>';
 h+='<div class="grid g2"><div class="card"><h3>Membership composition (Y3, Base)</h3>'+table(["Tier",{t:"Members",num:true},{t:"Exit ARR",num:true}],[["Social","620",fmtRM(620*2376)],["Premium","540",fmtRM(540*5136)],["Founding (declining, cap 80)",fmtN(RB.foundingCohort[2]),fmtRM(RB.foundingCohort[2]*3456)]],{caption:"Membership composition"})+'</div>';
 h+='<div class="card"><h3>Corporate composition (Y3, Base)</h3>'+table(["Product",{t:"Accounts",num:true},{t:"Exit ARR",num:true}],[["SME","12",fmtRM(360000)],["Corporate Plus (capped)","2",fmtRM(144000)],["Enterprise","4",fmtRM(576000)],["Anchor","2",fmtRM(480000)]],{caption:"Corporate composition"})+'</div></div>';
 h+='<div class="grid g2"><div class="card"><h3>Pipeline & concentration</h3><dl class="dl"><dt>Qualified weighted</dt><dd>'+fmtRM(346380)+' (near-term employers)</dd><dt>Future (PwC ~2029)</dt><dd>'+fmtRM(43200)+' — excluded from near-term</dd><dt>Coverage vs Y1 corporate ARR</dt><dd>'+fmtPct(346380/780000,0)+'</dd><dt>Concentration guardrail</dt><dd>No employer >20% of corporate ARR / >15% of corporate hours</dd></dl></div>';
 h+='<div class="card"><h3>Capacity headroom & peak-padel</h3><dl class="dl"><dt>Corporate utilisation Y3</dt><dd>'+fmtPct(RB.corpCapacity[2])+' of redeemable budget (85% threshold)</dd><dt>Headroom to threshold</dt><dd>≈34.5 redeemed hrs — a 3rd Corporate Plus account (85.8 hrs) does NOT fit</dd><dt>Peak-padel Y3</dt><dd>'+fmtPct(RB.peakPadel[2])+' — assumption-dependent until booking curves exist</dd></dl></div></div>';
 h+='<div class="grid g3">';
 h+='<div class="card"><h3>Top 5 assumptions</h3><ol style="margin:0;padding-left:18px;font-size:13px"><li>Individual churn 22% (15–30%)</li><li>Fixed costs RM265k/mo placeholder</li><li>Visit frequency 0.8–1.7/mo per tier</li><li>Off-peak share 68% / padel share 40%</li><li>Corporate redemption 65%</li></ol></div>';
 h+='<div class="card"><h3>Top 5 decisions</h3><ol style="margin:0;padding-left:18px;font-size:13px"><li>Approve Corporate Plus v2 (unlocks 3rd account)</li><li>Founding tranche criteria</li><li>Supply real fixed costs</li><li>Churn pilot design</li><li>CP waitlist policy (2 slots vs 5 prospects)</li></ol></div>';
 h+='<div class="card"><h3>Top 5 risks</h3><ol style="margin:0;padding-left:18px;font-size:13px"><li>Low-usage profitability vs retention paradox</li><li>Anchor concentration (~5 real anchors)</li><li>Peak-padel evening/weekend reality vs assumption</li><li>WTP unvalidated at RM198/428</li><li>Partner-share contracts below 15%</li></ol></div></div>';
 h+='<div class="card"><h3>Changes v1.2 → v1.3</h3><ul style="font-size:13px;margin:4px 0;padding-left:18px"><li>Founding governed: cap 80, churn decline, tranche input (Y2 −RM95k / Y3 −RM177k exit ARR vs v1.2)</li><li>Corporate Plus Base capped at 2 (capacity bridge: 3rd account = 87.2%)</li><li>CP v2 alternative designed: +40% contribution per constrained hour, fits 3 accounts</li><li>Board metric vocabulary locked (recognised vs run-rate)</li><li>12 decision-lock checks added (42 total)</li></ul></div>';
 return h;}
/* ================= MEMBERSHIP PRODUCTS ================= */
function vMembership(){
 let h='<div class="pagehead"><h2>Membership Products</h2><p>Courts are paid separately at confirmed rates for every tier — membership buys belonging, rates, allowance and access governance. LTV is contribution-based.</p></div>';
 h+='<div class="grid g2">';
 SOL.tiers.forEach(t=>{
  const life=t.contribution?12/state.inputs.churn:null;
  const ltv=t.contribution?t.contribution/12*life:null;
  const payback=t.contribution?state.inputs.cac/(t.contribution/12):null;
  const capBurden=t.visits?(t.visits*12*state.inputs.courtShare/state.inputs.playersPerCourt).toFixed(1)+" court-hrs/yr":"—";
  h+='<div class="card"><h3>'+t.id+(t.price&&typeof t.price==="number"?' — RM'+t.price+'/mo':t.price?' — '+t.price:'')+'</h3>'+
  '<dl class="dl">'+[
   ["Commitment",t.term],["Role",t.role],["Club Allowance",t.allowance!=null?"RM"+t.allowance+"/mo (funded value, expires)":"—"],
   ["Sol Points",t.points],["Booking window",t.window],["Court treatment",t.court],["Benefits",t.benefits],
   ["Expected visits",t.visits!=null?t.visits+"/mo "+chip("ASSUMPTION","c-assum"):"—"],
   ["Churn",t.churn+(t.churn.includes("assum")?"":"")],["CAC",t.cacNote],
   ["Contribution",t.contribution?fmtRM(t.contribution)+"/yr":"—"],["Contribution margin",t.margin?fmtPct(t.margin):"—"],
   ["LTV (contribution)",ltv?fmtRM(ltv)+chip("MODEL OUTPUT","c-model"):"—"],["LTV / CAC",ltv?(ltv/state.inputs.cac).toFixed(1)+"×":"—"],
   ["CAC payback",payback?payback.toFixed(1)+" months":"—"],["Capacity burden",capBurden],
   ["Confidence",""],["Status",t.status],["Outstanding decisions",t.decisions]
  ].map(p=>p[0]==="Confidence"?'<dt>Confidence</dt><dd>'+confChip(t.contribution?"Medium (structure) / Low (behaviour)":"Low")+'</dd>':'<dt>'+p[0]+'</dt><dd>'+p[1]+'</dd>').join("")+'</dl></div>';});
 h+='</div>';
 // Founding governance panel
 const f=R.foundingCohort;
 h+='<div class="darkcard" style="margin-top:16px"><h3>Founding Premium — governance (decisions #1–5, v1.3)</h3><div class="grid g4" style="margin-top:8px">'+
 kpi("Maximum initial cohort","80","hard cap — check-enforced")+
 kpi("Current surviving cohort",fmtN(f[2]),"end Y3 at "+fmtPct(state.inputs.churn,0)+" churn ("+fmtN(f[0])+" → "+fmtN(f[1])+" → "+fmtN(f[2])+")")+
 kpi("Approved new tranches",(state.inputs.foundingTranches[0]+state.inputs.foundingTranches[1])||0,"default 0 — no automatic replenishment")+
 kpi("Remaining tranche capacity",fmtN(80-f[2]),"seats below cap if a tranche were approved")+
 '</div><p style="font-size:13px;margin:10px 0 0">Discount cost vs Premium: RM140/mo per member — RM'+fmtN((428-288)*12)+'/yr each; full 80-cohort: '+fmtRM(80*(428-288)*12)+'/yr for the 24-month lock. Tranche economics per 10 members: +'+fmtRM(34560)+' revenue, −'+fmtRM(16800)+' discount cost, +'+fmtRM(24845)+' contribution, 25.5 court-hrs. Approve tranches in the Scenario Lab.</p></div>';
 return h;}
/* ================= CORPORATE PRODUCTS ================= */
function vCorporate(){
 let h='<div class="pagehead"><h2>Corporate Products</h2><p>Annual contracts; included hours are off-peak-only and expire quarterly; peak is paid supplemental. Ranked internally by contribution per redeemed court-hour.</p></div>';
 h+='<div class="grid g2">';
 SOL.corpProducts.forEach(p=>{
  const red=p.hours*p.red, perComm=p.hours?Math.round(p.acvv/p.hours):null, perRed=p.contribution?Math.round(p.contribution/red):null;
  const padelPk=(red*state.inputs.padelShare*state.inputs.corpPeakShare).toFixed(1);
  const maxSafe=p.id==="CP"?"2 (Base cap; 3 with approved v2)":p.id==="ESP"?"pilot only":"governed by 15% cap + concentration rule";
  h+='<div class="card"><h3>'+p.name+' — '+fmtRM(p.acvv)+' <span style="font-size:12px;color:var(--grey)">'+p.unit+'</span></h3><dl class="dl">'+
  [["Term",p.term],["Activation fee",fmtRM(p.act)],["Funded allowance",fmtRM(p.allow)+" (expires)"],
   ["Included off-peak hours",p.hours+" hrs/yr"],["Expected redemption",fmtPct(p.red,0)+" → "+red.toFixed(1)+" hrs "+chip("ASSUMPTION","c-assum")],
   ["Programme benefits",p.prog],["Reporting",p.report],
   ["Contribution",p.contribution?fmtRM(p.contribution):"—"],["Contribution margin",p.margin?fmtPct(p.margin):"—"],
   ["Activated employees",p.emp+" "+chip("ASSUMPTION","c-assum")],["Revenue / activated employee",p.emp>1?fmtRM(p.acvv/p.emp):"—"],
   ["Capacity burden",red.toFixed(1)+" redeemed hrs/yr ("+(p.acvv?Math.round(red*100000/p.acvv):"—")+" hrs per RM100k ARR)"],
   ["Revenue / committed hour",perComm?fmtRM(perComm):"—"],["Contribution / redeemed hour",perRed?"<strong>"+fmtRM(perRed)+"</strong>":"—"],
   ["Peak-padel burden",padelPk+" hrs/yr (paid supplemental)"],["Max safe accounts",maxSafe],["Status",p.status]
  ].map(x=>'<dt>'+x[0]+'</dt><dd>'+x[1]+'</dd>').join("")+'</dl></div>';});
 h+='</div>';
 // CP comparison + guard
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:20px">Corporate Plus — design comparison</h3>';
 h+=table(["Design",{t:"ACV",num:true},{t:"Incl. hrs",num:true},{t:"Contribution",num:true},{t:"Contribution / constrained hr",num:true},{t:"Padel displacement",num:true},{t:"Max safe accts",num:true},"Trade-off"],
  SOL.cpAlternatives.map(a=>[(a.id==="v2"?"★ ":"")+a.name,fmtRM(a.acvv),a.hours,fmtRM(a.contrib),a.perHr?fmtRM(a.perHr):"n/a",a.padelDisp+" hrs/yr",a.maxAccts===99?"not capped":a.maxAccts,a.tradeoff]),{caption:"CP design alternatives"});
 h+='<div class="alert warn"><strong>Third-account guard:</strong> the Base case cannot take a third Corporate Plus account under the current design — utilisation would rise 83.6% → 87.2%, breaching the 85% threshold. <em>Financially attractive, operationally infeasible under current policy.</em> To model 3 accounts you must make a visible change in the Scenario Lab: switch the CP design to v2 (96 hrs) or accept a flagged capacity alert. The interface will never approve it silently.</div>';
 return h;}
/* ================= SCENARIO LAB ================= */
function ctrlNum(label,path,step,min,max,pct){
 const get=p=>p.split(".").reduce((o,k)=>o[k],state.inputs);
 const v=get(path);
 return '<div class="ctrl"><label>'+label+(pct?' (<strong>'+fmtPct(v,0)+'</strong>)':'')+'</label><input type="number" step="'+step+'" min="'+min+'" max="'+max+'" value="'+(pct?v:v)+'" onchange="setInput(\''+path+'\',parseFloat(this.value));" aria-label="'+label+'"></div>';}
function setInput(path,val){if(isNaN(val))return;const ks=path.split(".");let o=state.inputs;for(let i=0;i<ks.length-1;i++)o=o[ks[i]];o[ks[ks.length-1]]=val;markEdited();cpGuard();recompute();}
function setCorp(p,y,val){val=Math.max(0,Math.round(val));state.inputs.corp[p][y]=val;markEdited();cpGuard();recompute();}
function cpGuard(){
 const cp=state.inputs.corp.CP, design=state.cpDesignId;
 const over=Math.max(...cp)>2 && design!=="v2" && design!=="B" && design!=="E";
 state.cpOver=over;}
function setCpDesign(id){state.cpDesignId=id;const alt=SOL.cpAlternatives.find(a=>a.id===id);
 state.inputs.cpDesign={hours:alt.hours,acvv:alt.acvv};markEdited();cpGuard();recompute();}
function preset(kind){
 const b=SolCalc.base();
 if(kind==="base"){resetBase();return;}
 if(kind==="low"){b.churn=0.30;b.cac=900;b.visitMult=1.0;b.partnerShare=0.12;b.attach={recRate:0.18,recSpend:28,dinRate:0.32,dinSpend:32};b.corpRed=0.55;
  b.memberTargets={Social:[300,380,470],Premium:[160,210,260]};b.foundingRequest=40;b.corp={SME:[4,6,8],CP:[0,1,1],Ent:[1,1,2],Anc:[0,1,1]};b.fixedMonthly=331000;}
 if(kind==="high"){b.churn=0.15;b.cac=250;b.visitMult=1.5;b.partnerShare=0.18;b.attach={recRate:0.32,recSpend:42,dinRate:0.52,dinSpend:48};b.corpRed=0.75;
  b.memberTargets={Social:[500,650,820],Premium:[480,650,820]};b.foundingRequest=80;b.corp={SME:[10,15,20],CP:[2,3,4],Ent:[4,6,8],Anc:[2,3,4]};b.fixedMonthly=212000;}
 state.inputs=b;state.mode="edited";cpGuard();recompute();}
function exportScenario(){const blob=new Blob([JSON.stringify({mode:state.mode,inputs:state.inputs,cpDesignId:state.cpDesignId},null,1)],{type:"application/json"});
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="solclub_scenario.json";a.click();}
function importScenario(ev){const f=ev.target.files[0];if(!f)return;const r=new FileReader();
 r.onload=()=>{try{const p=JSON.parse(r.result);if(p.inputs){state.inputs=p.inputs;state.cpDesignId=p.cpDesignId||"A";state.mode=p.mode==="approved"?"approved":"edited";cpGuard();recompute();}}catch(e){alert("Invalid scenario file");}};
 r.readAsText(f);}
function approveScenario(){state.mode="approved";persist();render();}
function vScenario(){
 cpGuard();
 let h='<div class="pagehead"><h2>Scenario Lab</h2><p>'+scenBadge()+' — edits never overwrite the v1.3 workbook Base. All controls are assumptions unless marked confirmed.</p></div>';
 h+='<div class="tools noprint"><button class="btn" onclick="preset(\'low\')">Low preset</button><button class="btn" onclick="preset(\'base\')">Reset to v1.3 Base</button><button class="btn" onclick="preset(\'high\')">High preset</button><button class="btn ghost" onclick="exportScenario()">Export JSON</button><label class="btn ghost" style="display:inline-block">Import JSON<input type="file" accept=".json" style="display:none" onchange="importScenario(event)"></label><button class="btn gold" onclick="approveScenario()">Mark as approved management scenario</button></div>';
 if(state.cpOver)h+='<div class="alert bad"><strong>Corporate Plus over cap:</strong> you have >2 CP accounts with a design that only supports 2. <em>Financially attractive, operationally infeasible under current policy.</em> Constraint: 15% corporate allocation × 65% redemption leaves 34.5 hrs headroom at the 85% threshold; a 3rd current-design account needs 85.8 hrs. Remedies: switch CP design to v2 (96 hrs) below, reduce accounts, or accept the visible capacity alert.</div>';
 h+='<div class="lab-grid"><div class="controls" aria-label="Scenario controls">';
 h+='<h4>Membership prices (RM/mo) '+chip("ASSUMPTION","c-assum")+'</h4>'+ctrlNum("Social","prices.Social",1,100,400)+ctrlNum("Premium","prices.Premium",1,200,800)+ctrlNum("Founding","prices.Founding",1,150,428);
 h+='<h4>Member acquisition (Y1/Y2/Y3 targets)</h4>';
 ["Social","Premium"].forEach(t=>{[0,1,2].forEach(y=>{h+='<div class="ctrl" style="display:inline-block;width:32%;margin-right:1%"><label>'+t+' Y'+(y+1)+'</label><input type="number" min="0" step="10" value="'+state.inputs.memberTargets[t][y]+'" onchange="state.inputs.memberTargets.'+t+'['+y+']=parseFloat(this.value)||0;markEdited();recompute()"></div>';});});
 h+='<div class="ctrl"><label>Founding initial request (cap 80 enforced)</label><input type="number" min="0" max="200" value="'+state.inputs.foundingRequest+'" onchange="setInput(\'foundingRequest\',parseFloat(this.value))"></div>';
 h+='<div class="ctrl"><label>Approved Founding tranche Y2 / Y3 (default 0)</label><input type="number" style="width:48%" min="0" value="'+state.inputs.foundingTranches[0]+'" onchange="state.inputs.foundingTranches[0]=parseFloat(this.value)||0;markEdited();recompute()"> <input type="number" style="width:48%" min="0" value="'+state.inputs.foundingTranches[1]+'" onchange="state.inputs.foundingTranches[1]=parseFloat(this.value)||0;markEdited();recompute()"></div>';
 h+='<h4>Retention & acquisition economics</h4>'+ctrlNum("Individual churn (0.15–0.30)","churn",0.01,0.05,0.5,true)+ctrlNum("CAC (RM)","cac",50,0,2000)+ctrlNum("Corporate churn","corpChurn",0.01,0,0.4,true)+ctrlNum("Corporate expansion","corpExpansion",0.01,0,0.2,true);
 h+='<h4>Corporate account mix (Y1/Y2/Y3)</h4>';
 [["SME","SME"],["CP","Corporate Plus"],["Ent","Enterprise"],["Anc","Anchor"]].forEach(p=>{
  h+='<div class="ctrl"><label>'+p[1]+'</label>';[0,1,2].forEach(y=>{h+='<input type="number" style="width:31%;margin-right:2%" min="0" value="'+state.inputs.corp[p[0]][y]+'" aria-label="'+p[1]+' year '+(y+1)+'" onchange="setCorp(\''+p[0]+'\','+y+',parseFloat(this.value))">';});h+='</div>';});
 h+='<h4>Corporate ACVs (RM/yr)</h4>'+ctrlNum("SME","acv.SME",1000,10000,100000)+ctrlNum("Enterprise","acv.Ent",1000,50000,300000)+ctrlNum("Anchor","acv.Anc",5000,100000,500000);
 h+='<div class="ctrl"><label>Corporate Plus design (entitlement)</label><select onchange="setCpDesign(this.value)">'+SOL.cpAlternatives.map(a=>'<option value="'+a.id+'"'+(state.cpDesignId===a.id?" selected":"")+'>'+a.name+'</option>').join("")+'</select></div>';
 h+='<h4>Behaviour & mix</h4>'+ctrlNum("Visit intensity multiplier","visitMult",0.05,0.5,2)+ctrlNum("Corporate redemption","corpRed",0.05,0.3,0.9,true)+ctrlNum("Partner revenue share","partnerShare",0.01,0.05,0.3,true)+ctrlNum("Dining attach","attach.dinRate",0.02,0.1,0.7,true)+ctrlNum("Recovery attach","attach.recRate",0.02,0.05,0.5,true)+ctrlNum("Padel share of demand","padelShare",0.05,0.1,0.7,true)+ctrlNum("Member off-peak share","offpeakShare",0.02,0.4,0.9,true);
 h+='<h4>Cost & switches</h4>'+ctrlNum("Fixed costs (RM/mo) — PLACEHOLDER","fixedMonthly",5000,100000,600000)+
 '<div class="ctrl"><label>Member court discount (Base policy: OFF)</label><select onchange="setInput(\'courtDiscount\',parseFloat(this.value))"><option value="0"'+(state.inputs.courtDiscount===0?" selected":"")+'>OFF (0%)</option><option value="0.1"'+(state.inputs.courtDiscount===0.1?" selected":"")+'>10% (decision test)</option><option value="0.15"'+(state.inputs.courtDiscount===0.15?" selected":"")+'>15% (decision test)</option></select></div>';
 h+='<details style="margin-top:8px"><summary>Advanced drivers (all engine-connected)</summary><div class="inner">';
 h+='<h4>Corporate visit intensity (visits/account/month)</h4>'+ctrlNum("SME","corpVisits.SME",5,0,200)+ctrlNum("Corporate Plus","corpVisits.CP",5,0,300)+ctrlNum("Enterprise","corpVisits.Ent",5,0,400)+ctrlNum("Anchor","corpVisits.Anc",5,0,500);
 h+='<h4>Attach spend per visit (RM)</h4>'+ctrlNum("Recovery spend","attach.recSpend",1,10,100)+ctrlNum("Dining spend","attach.dinSpend",1,10,120);
 h+='<h4>Court behaviour</h4>'+ctrlNum("Court-visit share","courtShare",0.02,0.2,0.9,true)+ctrlNum("Players per court","playersPerCourt",1,2,6)+ctrlNum("Corporate paid-peak share","corpPeakShare",0.01,0,0.3,true);
 h+='<h4>Membership allowances (RM/mo, funded value)</h4>'+ctrlNum("Social","memberAllowance.Social",5,0,100)+ctrlNum("Premium","memberAllowance.Premium",5,0,150)+ctrlNum("Founding","memberAllowance.Founding",5,0,150);
 h+='<h4>Cost ratios '+chip("ASSUMPTION","c-assum")+'</h4>'+ctrlNum("Membership service","ratios.membService",0.01,0.05,0.3,true)+ctrlNum("Sol Points cost","ratios.points",0.005,0,0.06,true)+ctrlNum("Allowance redemption","ratios.allowRed",0.05,0.4,1,true)+ctrlNum("Court variable opex","ratios.courtOpex",0.01,0.2,0.5,true)+ctrlNum("Corporate service","ratios.corpService",0.01,0.08,0.3,true)+ctrlNum("Sales & onboarding","ratios.sales",0.01,0.02,0.15,true)+ctrlNum("Account management","ratios.am",0.01,0.02,0.12,true);
 h+='</div></details>';
 h+='</div><div>';
 // outputs
 const O=R,B=RB;
 const delta=(a,b)=>{const d=a-b;return d===0?"":' <span style="font-size:11px;color:'+(d>0?"var(--ok)":"var(--bad)")+'">'+(d>0?"+":"−")+fmtRM(Math.abs(d)).replace("RM","RM ")+' vs Base</span>';};
 h+='<div class="grid g3">'+
 kpi("Recognised revenue Y1",fmtRMm(O.recognised[0]),"Y1"+delta(O.recognised[0],B.recognised[0]))+
 kpi("Recognised revenue Y3",fmtRMm(O.recognised[2]),"Y3"+delta(O.recognised[2],B.recognised[2]))+
 kpi("Exit ARR Y3 (run-rate)",fmtRMm(O.exitARR[2]),"NOT recognised revenue")+
 kpi("Contribution Y1",fmtRMm(O.contribution[0]),delta(O.contribution[0],B.contribution[0])||"Y1")+
 kpi("EBITDA Y1 "+'<span class="chip c-prov">PROV</span>',fmtRMm(O.ebitda[0]),"placeholder fixed costs")+
 kpi("EBITDA Y3 "+'<span class="chip c-prov">PROV</span>',fmtRMm(O.ebitda[2]),delta(O.ebitda[2],B.ebitda[2])||"")+
 kpi("Peak funding need",fmtRMm(O.peakFunding),"36-month trough (provisional)")+
 kpi("Break-even month",O.breakEven||"beyond 36","EBITDA basis (provisional)")+
 kpi("Members Y3",fmtN(O.members[2]),"incl. Founding "+fmtN(O.foundingCohort[2]))+
 kpi("Corporate accounts Y3",fmtN(O.corpAccounts[2]),"CP: "+state.inputs.corp.CP[2]+(state.cpOver?" ⚠ over cap":""))+
 kpi("Court-hours Y3",fmtN(O.courtHours[2]),"member + corporate incl. paid peak")+
 kpi("Corporate capacity Y3",fmtPct(O.corpCapacity[2]),O.corpCapacity[2]>0.85?'<span class="chip c-bad">ALERT >85%</span>':"within threshold")+
 kpi("Peak padel Y3",fmtPct(O.peakPadel[2]),O.peakPadel[2]>0.9?'<span class="chip c-bad">ALERT</span>':"assumption-dependent")+
 kpi("Pipeline coverage",fmtPct(346380/(O.corpExitARR[0]||1),0),"weighted ÷ Y1 corporate ARR")+
 kpi("Premium LTV",fmtRM(O.ltv.Premium),"contribution-based · LTV/CAC "+(O.ltv.Premium/state.inputs.cac).toFixed(1)+"×")+
 kpi("CP contribution / constrained hr",state.inputs.corp.CP[2]?fmtRM(O.contribPerHr.CP):"—","ranking metric")+
 '</div>';
 h+='<div class="chartbox" style="margin-top:12px"><h3 style="font-family:var(--serif);color:var(--forest2);margin:2px 0 6px">EBITDA: scenario vs v1.3 Base (provisional)</h3>'+svgLine([{data:O.ebitda,color:"#1E3A2A"},{data:B.ebitda,color:"#C9A961"}],["Y1","Y2","Y3"],640,190,"green: this scenario · gold: Base")+'</div>';
 h+='<div class="section-note">Alerts fire automatically: '+O.alerts.map((a,i)=>"Y"+(i+1)+": "+a).join(" · ")+'. Capacity alerts are never suppressed — an over-threshold state always shows.</div>';
 h+='</div></div>';
 return h;}
/* ================= CAPACITY & YIELD ================= */
function vCapacity(){
 const C=SOL.capacity, i=state.inputs;
 let h='<div class="pagehead"><h2>Capacity & Yield</h2><p>Padel and pickleball shown separately. Corporate is carved from off-peak sellable inventory only, capped at 15% (locked). Alerts are never suppressed.</p></div>';
 // sport tables
 h+='<h3 style="font-family:var(--serif);color:var(--forest2)">Padel vs pickleball · weekday vs weekend</h3>';
 h+=table(["Sport","Day type",{t:"Theoretical hrs",num:true},{t:"Peak sellable",num:true},{t:"Off-peak sellable",num:true}],
  C.bySport.map(r=>[r.sport,r.day,fmtN(r.theoretical),fmtN(r.peakSell),fmtN(r.offSell)]),{caption:"Capacity by sport and day type"});
 h+='<div class="grid g4" style="margin-top:12px">'+
 kpi("Net sellable (all)",fmtN(C.netSellable)+" hrs","after maintenance 8% + coaching 12% + events 6%")+
 kpi("Public protection",fmtN(C.publicProtect)+" hrs","20% of net sellable — explicit")+
 kpi("Individual protection",fmtN(C.indivProtect)+" hrs","30% of net sellable — explicit")+
 kpi("Corporate redeemable budget",fmtN(R.budget)+" hrs","15% of off-peak sellable × "+fmtPct(i.corpRed,0)+" redemption")+'</div>';
 // utilisation
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:18px">Utilisation (current scenario)</h3><div class="grid g3">';
 [0,1,2].forEach(y=>{const u=R.corpCapacity[y],pp=R.peakPadel[y];
  h+='<div class="card"><h3>Year '+(y+1)+' '+(R.alerts[y]!=="OK"?chip("CAPACITY ALERT","c-bad"):chip("OK","c-ok"))+'</h3>'+
  '<p style="font-size:12.5px;margin:4px 0">Corporate: '+fmtPct(u)+' of redeemable budget</p><div class="bar'+(u>0.85?" red":"")+'"><span style="width:'+Math.min(100,u*100)+'%"></span></div>'+
  '<p style="font-size:12.5px;margin:8px 0 4px">Peak padel: '+fmtPct(pp)+' (assumption-dependent)</p><div class="bar gold"><span style="width:'+Math.min(100,pp*100)+'%"></span></div>'+
  '<p style="font-size:12.5px;margin:8px 0 4px">Total court-hours: '+fmtN(R.courtHours[y])+'</p></div>';});
 h+='</div>';
 // revenue per hour
 const y3=R, revHr=(y3.recognised[2]/ (y3.courtHours[2]||1));
 h+='<div class="grid g3" style="margin-top:12px">'+
 kpi("Revenue / available court-hour",fmtRM(RB.recognised[2]/C.netSellable),"Y3 recognised ÷ net sellable (context metric)")+
 kpi("Court revenue / occupied hour","≈RM88","from workbook Scenarios AH (Base)")+
 kpi("Contribution / redeemed corporate hour",fmtRM(R.contribPerHr.CP||0),"Corporate Plus at current design")+'</div>';
 // bridge
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:18px">Corporate capacity bridge — the Corporate Plus account-3 question (Base Y3)</h3>';
 const ex=1809.6, cp1=85.8, budget=2371.43, thr=2015.71;
 const steps=[["Corporate redeemable budget (15% × 65%)",budget,"var(--forest3)"],["85% alert threshold",thr,"var(--gold)"],
  ["Existing products (12 SME + 4 Ent + 2 Anchor)",ex,"#4E6E5B"],["+ Corporate Plus account 1",ex+cp1,"#5E7E6B"],
  ["+ Corporate Plus account 2 (Base position, 83.6%)",ex+2*cp1,"#6E8E7B"],["+ PROPOSED account 3 → 87.2% BREACH",ex+3*cp1,"#A34B4B"]];
 h+='<div class="card"><div class="wfall">';
 steps.forEach(s=>{h+='<div class="row"><span class="lbl">'+s[0]+'</span><span class="amt">'+fmtN(s[1])+' hrs</span><span class="track"><span class="seg" style="left:0;width:'+(s[1]/budget*100)+'%;background:'+s[2]+'"></span></span></div>';});
 h+='</div><p style="font-size:13px;margin-top:8px">Headroom after 2 CP accounts: <strong>34.5 hrs</strong>. Account 3 needs <strong>85.8 hrs</strong>. <em>Financially attractive, operationally infeasible under current policy.</em><br><strong>Exact constraint:</strong> 15% corporate allocation cap × 65% redemption (both locked/assumed). <strong>Remedies:</strong> ① approve CP v2 (96 hrs — fits 3 accounts), ② pickleball-weighted programming (halves padel hit), ③ raise the 15% cap (NOT recommended — member experience), ④ waitlist.</p></div>';
 // waterfall theoretical → corporate
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:18px">Capacity waterfall (annual court-hours)</h3><div class="card"><div class="wfall">';
 [["Theoretical (9 courts × 17h × 365)",55845],["− maintenance reserve",55845-4467.6],["− coaching/programme reserve",55845-4467.6-6701.4],["− event reserve → net sellable",41325.3],["Off-peak sellable (corporate pool source)",24322.32],["Corporate allocation cap (15%)",3648.35],["Expected redeemed (65%)",2371.43]].forEach((s,idx)=>{
  h+='<div class="row"><span class="lbl">'+s[0]+'</span><span class="amt">'+fmtN(s[1])+'</span><span class="track"><span class="seg" style="left:0;width:'+(s[1]/55845*100)+'%;background:'+(idx<4?"var(--forest3)":"var(--gold)")+'"></span></span></div>';});
 h+='</div><p class="section-note">Maintenance, coaching and events are each deducted exactly once; public (20%) and individual (30%) protections apply to net sellable and sit outside the corporate pool.</p></div>';
 return h;}
/* ================= PIPELINE ================= */
const pipeState={search:"",cat:"all",seg:"all",sort:"weighted"};
function vPipeline(){
 let rows=SOL.pipeline.slice();
 const cats=[...new Set(rows.map(r=>r.cat))], segs=[...new Set(rows.map(r=>r.segment))];
 if(pipeState.search){const q=pipeState.search.toLowerCase();rows=rows.filter(r=>(r.name+" "+r.tower+" "+r.segment).toLowerCase().includes(q));}
 if(pipeState.cat!=="all")rows=rows.filter(r=>r.cat===pipeState.cat);
 if(pipeState.seg!=="all")rows=rows.filter(r=>r.segment===pipeState.seg);
 rows.sort((a,b)=>pipeState.sort==="weighted"?(b.weighted||0)-(a.weighted||0):pipeState.sort==="acv"?(b.acvv||0)-(a.acvv||0):pipeState.sort==="capeff"?((b.capEff||0)-(a.capEff||0)):a.name.localeCompare(b.name));
 const tot={unw:0,w:0,fut:0,part:0};
 SOL.pipeline.forEach(r=>{if(r.cat==="employer"){tot.unw+=r.acvv;tot.w+=r.weighted;}if(r.cat==="future")tot.fut+=Math.round(r.acvv*r.prob);if(r.partnerValue)tot.part+=Math.round(r.partnerValue*r.prob);});
 let h='<div class="pagehead"><h2>Corporate Pipeline</h2><p>Full v1.3 pipeline (40 organisations). Employer vs partner classification preserved; PwC held in future (2029); TRX Retail Pool unqualified. Probabilities are management assumptions until outreach validates them.</p></div>';
 h+='<div class="grid g4">'+
 kpi("Unweighted qualified pipeline",fmtRM(tot.unw),"near-term employer ACV sum")+
 kpi("Weighted qualified pipeline",fmtRM(tot.w),"probability-weighted "+chip("ASSUMPTION","c-assum"))+
 kpi("Future pipeline",fmtRM(tot.fut),"PwC ~2029 — excluded from near-term")+
 kpi("Partner / sponsor opportunity",fmtRM(tot.part),"weighted activation value — non-ARR")+'</div>';
 h+='<div class="section-note">Excluded/unqualified: TRX Retail Tenant Pool (RM30k concept) — pending validation. Capacity-weighted attractiveness = weighted ARR ÷ redeemed court-hours: a high-ARR low-capacity account ranks above a capacity-heavy one.</div>';
 h+='<div class="tools"><input type="search" placeholder="Search name, tower, segment…" value="'+pipeState.search+'" oninput="pipeState.search=this.value;render()" aria-label="Search pipeline">'+
 '<select onchange="pipeState.cat=this.value;render()" aria-label="Filter category"><option value="all">All categories</option>'+cats.map(c=>'<option'+(pipeState.cat===c?" selected":"")+' value="'+c+'">'+c+'</option>').join("")+'</select>'+
 '<select onchange="pipeState.seg=this.value;render()" aria-label="Filter segment"><option value="all">All segments</option>'+segs.map(c=>'<option'+(pipeState.seg===c?" selected":"")+' value="'+c+'">'+c+'</option>').join("")+'</select>'+
 '<select onchange="pipeState.sort=this.value;render()" aria-label="Sort"><option value="weighted">Sort: weighted ARR</option><option value="acv">Sort: ACV</option><option value="capeff">Sort: capacity-weighted value</option><option value="name">Sort: name</option></select></div>';
 h+=table(["Company","Class","Segment","Tower",{t:"Product"},{t:"ACV",num:true},{t:"Prob",num:true},{t:"Weighted ARR",num:true},{t:"ARR / redeemed hr",num:true},"Sales stage / cycle","Peak risk","Decision-maker","Evidence","Next action"],
  rows.map(r=>[
   "<strong>"+r.name+"</strong>"+(r.note?'<br><span style="font-size:11px;color:var(--grey)">'+r.note+'</span>':""),
   chip(r.cat==="employer"?"EMPLOYER":r.cat==="future"?"FUTURE 2029":r.cat==="unqualified"?"UNQUALIFIED":"PARTNER",
     r.cat==="employer"?"c-fact":r.cat==="future"?"c-warn":r.cat==="unqualified"?"c-unknown":"c-ext"),
   r.segment,r.tower,r.prod,
   r.acvv?fmtRM(r.acvv):(r.partnerValue?fmtRM(r.partnerValue)+" (partner)":"—"),
   fmtPct(r.prob,0),r.weighted?fmtRM(r.weighted):"—",
   r.capEff?fmtRM(r.capEff):"—",
   r.cycle,r.risk,r.dm,confChip(r.conf==="Research-derived"?"Medium":"Low"),
   r.cat==="employer"?("Pilot: "+r.pilot+" (RM"+fmtN(r.pilotPrice)+")"):r.cat==="future"?"Monitor tower completion":r.cat==="unqualified"?"Validate with TRX City/Lendlease":"Partnership outreach"]),
  {caption:"Corporate pipeline"});
 h+='<p class="section-note">Adding prospects here never adds them to committed ARR — committed Base ARR lives only in the Scenario Drivers.</p>';
 return h;}
/* ================= ASSUMPTIONS & EVIDENCE ================= */
const asState={conf:"all",status:"all",q:""};
function vAssumptions(){
 let rows=SOL.register.slice();
 if(asState.q){const q=asState.q.toLowerCase();rows=rows.filter(r=>r.join(" ").toLowerCase().includes(q));}
 if(asState.conf!=="all")rows=rows.filter(r=>(r[5]||"").toLowerCase().startsWith(asState.conf));
 if(asState.status!=="all")rows=rows.filter(r=>r[11]===asState.status);
 let h='<div class="pagehead"><h2>Assumptions & Evidence</h2><p>The auditable register behind every number. Outstanding management inputs are highlighted.</p></div>';
 h+='<div class="alert warn"><strong>Outstanding management inputs (critical first):</strong> real fixed costs · pilot churn · CAC campaigns · CP v2 approval · corporate visit intensity · partner contracts · booking curves. See the Management Input Request sheet in the v1.3 workbook.</div>';
 h+='<div class="tools"><input type="search" placeholder="Search register…" oninput="asState.q=this.value;render()" value="'+asState.q+'" aria-label="Search assumptions">'+
 '<select onchange="asState.conf=this.value;render()" aria-label="Filter confidence"><option value="all">All confidence</option><option value="high">High</option><option value="med">Medium</option><option value="low">Low</option><option value="none">None</option></select>'+
 '<select onchange="asState.status=this.value;render()" aria-label="Filter status"><option value="all">All statuses</option><option>CONFIRMED</option><option>OPEN</option><option>CRITICAL</option><option>MODELLED</option></select></div>';
 h+=table(["Assumption","Value","Low/Base/High","Unit","Classification","Confidence","Source","As of","Owner","Model areas","Validation action","Status"],
  rows.map(r=>[ "<strong>"+r[0]+"</strong>",r[1],r[2],r[3],clsChip(r[4]),confChip(r[5]),r[6],r[7],r[8],r[9],r[10],chip(r[11],r[11]==="CONFIRMED"?"c-ok":r[11]==="CRITICAL"?"c-bad":r[11]==="MODELLED"?"c-model":"c-warn")]),
  {caption:"Assumption register"});
 // parity
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:18px">Application parity vs v1.3 workbook</h3>';
 h+='<div class="section-note">The application recomputes the model from raw assumptions at load and compares against v1.3 expected outputs. Discrepancies are shown, never manually patched.</div>';
 h+=table(["Metric",{t:"App value",num:true},{t:"v1.3 expected",num:true},{t:"Difference",num:true},"Status"],
  paritySummary.rows.map(r=>[r[0],typeof r[1]==="number"?r[1].toLocaleString():r[1],typeof r[2]==="number"?r[2].toLocaleString():r[2],typeof r[3]==="number"?r[3].toLocaleString():r[3],chip(r[4],r[4]==="PASS"?"c-ok":"c-bad")]),
  {caption:"Parity test"});
 return h;}
/* ================= DECISIONS & EXPERIMENTS ================= */
const decState=JSON.parse(localStorage.getItem("solclub_decisions")||"{}");
function setDec(i,field,val){decState[i]=decState[i]||{};decState[i][field]=val;localStorage.setItem("solclub_decisions",JSON.stringify(decState));}
function vDecisions(){
 let h='<div class="pagehead"><h2>Decisions & Experiments</h2><p>The v1.3 decision register (preloaded) and the validation experiment tracker. Status edits persist locally in this browser.</p></div>';
 h+='<h3 style="font-family:var(--serif);color:var(--forest2)">Decision register</h3>';
 SOL.decisions.forEach((d,i)=>{const st=(decState[i]&&decState[i].status)||d.status;
  h+='<details><summary>'+d.d+' '+chip(st,st==="OPEN"?"c-warn":"c-ok")+'</summary><div class="inner"><dl class="dl">'+
  [["Recommendation",d.rec],["Alternatives",d.alts],["Financial impact",d.fin],["Capacity impact",d.capImpact],["Member-experience impact",d.mx],["Evidence",d.evidence],["Confidence",d.conf],["Owner",d.owner],["Due",d.due]].map(p=>'<dt>'+p[0]+'</dt><dd>'+p[1]+'</dd>').join("")+
  '</dl><div class="tools noprint"><select onchange="setDec('+i+',\'status\',this.value);render()" aria-label="Decision status"><option'+(st==="OPEN"?" selected":"")+'>OPEN</option><option'+(st==="DECIDED"?" selected":"")+'>DECIDED</option><option'+(st==="DEFERRED"?" selected":"")+'>DEFERRED</option></select>'+
  '<input type="text" placeholder="Final decision / rationale…" value="'+((decState[i]&&decState[i].note)||"")+'" onchange="setDec('+i+',\'note\',this.value)" style="flex:1" aria-label="Decision rationale">'+
  '<input type="date" value="'+((decState[i]&&decState[i].review)||"")+'" onchange="setDec('+i+',\'review\',this.value)" aria-label="Review date"></div></div></details>';});
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:18px">Experiment tracker</h3>';
 h+=table(["Experiment","Hypothesis","Metric","Test","Sample","Success threshold","Result","Confidence update","Decision affected"],
  SOL.experiments.map(e=>[ "<strong>"+e.e+"</strong>",e.hyp,e.metric,e.test,e.sample,e.threshold,e.result,e.confUpdate,e.decision]),
  {caption:"Experiments"});
 return h;}
/* ================= parity at load ================= */
const paritySummary=(function(){
 const out=RB, exp=SOL.parity, rows=[];
 function cmp(name,got,want,tol){const arr=Array.isArray(want)?want:[want];const g=Array.isArray(got)?got:[got];
  arr.forEach((w,i)=>{const gv=g[i];const diff=(typeof w==="number")?gv-w:(gv===w?0:"≠");
   const pass=typeof diff==="number"?Math.abs(diff)<=tol:false;
   rows.push([name+(arr.length>1?" Y"+(i+1):""),typeof gv==="number"?Math.round(gv):gv,w,typeof diff==="number"?Math.round(diff):diff,pass?"PASS":"FAIL"]);});}
 cmp("Recognised revenue",out.recognised,exp.recognised,2);cmp("EBITDA",out.ebitda,exp.ebitda,2);
 cmp("Membership exit ARR",out.membExitARR,exp.membExitARR,2);cmp("Corporate exit ARR",out.corpExitARR,exp.corpExitARR,1);
 cmp("Break-even month",out.breakEven,exp.breakEvenMonth,0);cmp("Peak funding",out.peakFunding,exp.peakFunding,2);
 cmp("Corp capacity Y3",out.corpCapacity[2],exp.corpCapacity[2],0.001);cmp("Peak padel Y3",out.peakPadel[2],exp.peakPadel[2],0.001);
 cmp("Founding cohort Y3",out.foundingCohort[2],exp.foundingCohort[2],0.05);
 const fails=rows.filter(r=>r[4]==="FAIL").length;
 return {rows,fails,text:"App↔workbook parity "+(rows.length-fails)+"/"+rows.length+" PASS"};})();
/* ================= render ================= */
const VIEWS={trx:vTRX,cockpit:vCockpit,board:vBoard,membership:vMembership,corporate:vCorporate,scenario:vScenario,capacity:vCapacity,pipeline:vPipeline,assumptions:vAssumptions,decisions:vDecisions};
function render(){renderNav();
 try{$("#main").innerHTML=VIEWS[current]();}
 catch(e){$("#main").innerHTML='<div class="alert bad">Render error in section "'+current+'": '+e.message+'</div>';console.error(e);}
 $("#parityBadge").textContent=paritySummary.fails?paritySummary.fails+" FAIL":"PASS";
 $("#parityBadge").style.color=paritySummary.fails?"#F0B5B5":"#BFE3CB";}
window.go=go;window.setInput=setInput;window.setCorp=setCorp;window.setCpDesign=setCpDesign;window.preset=preset;
window.exportScenario=exportScenario;window.importScenario=importScenario;window.approveScenario=approveScenario;
window.resetBase=resetBase;window.towerSelect=towerSelect;window.towerToPipeline=towerToPipeline;window.setDec=setDec;
render();
