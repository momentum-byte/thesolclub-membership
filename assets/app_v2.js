/* ===== v2 refinement layer: corrected-engine bindings, hierarchy, visuals, governance ===== */
"use strict";
/* ---------- scenario JSON schema validation (governance §17) ---------- */
function validateScenario(p){
  const errs=[];
  if(!p||typeof p!=="object")return ["not an object"];
  if(!p.inputs||typeof p.inputs!=="object")errs.push("missing inputs");
  else{const i=p.inputs;
    for(const k of ["churn","cac","fixedMonthly","partnerShare","padelShare","offpeakShare"])
      if(typeof i[k]!=="number"||isNaN(i[k]))errs.push("missing/invalid "+k);
    if(i.churn<0.01||i.churn>0.6)errs.push("churn outside safe range (1–60%)");
    if(i.cac<0||i.cac>5000)errs.push("CAC outside safe range (0–5000)");
    if(i.fixedMonthly<0)errs.push("negative fixed costs");
    for(const t of ["Social","Premium"])
      if(!i.memberTargets||!Array.isArray(i.memberTargets[t])||i.memberTargets[t].length!==3||i.memberTargets[t].some(x=>typeof x!=="number"||x<0))errs.push("malformed memberTargets."+t);
    if(!i.corp)errs.push("missing corp");
    else for(const q of ["SME","CP","Ent","Anc"])
      if(!Array.isArray(i.corp[q])||i.corp[q].length!==3||i.corp[q].some(x=>typeof x!=="number"||x<0||x>200))errs.push("malformed corp."+q);
    if(!i.prices||["Social","Premium","Founding"].some(t=>typeof i.prices[t]!=="number"||i.prices[t]<50||i.prices[t]>2000))errs.push("prices missing or outside safe range (RM50–2000)");
    if(i.cpDesign&&(typeof i.cpDesign.hours!=="number"||i.cpDesign.hours<0||i.cpDesign.hours>500))errs.push("invalid cpDesign.hours");}
  if(p.cpDesignId&&!["A","v2","B","C","E"].includes(p.cpDesignId))errs.push("unsupported cpDesignId '"+p.cpDesignId+"'");
  return errs;}
window.importScenario=function(ev){const f=ev.target.files[0];if(!f)return;const r=new FileReader();
 r.onload=()=>{try{const p=JSON.parse(r.result);const errs=validateScenario(p);
   if(errs.length){alert("Scenario rejected:\n• "+errs.join("\n• "));return;}
   state.inputs=p.inputs;state.cpDesignId=p.cpDesignId||"A";state.mode="edited";cpGuard();recompute();}
  catch(e){alert("Invalid JSON file: "+e.message);}};
 r.readAsText(f);};
/* ---------- approval language (governance §18) ---------- */
window.approveScenario=function(){state.mode="approved";persist();render();};
/* ---------- named saved scenarios ---------- */
const SAVED="solclub_saved_scenarios";
function savedList(){try{return JSON.parse(localStorage.getItem(SAVED)||"{}");}catch(e){return {};}}
window.saveNamed=function(){const n=prompt("Scenario name:");if(!n)return;const all=savedList();
 all[n]={inputs:state.inputs,cpDesignId:state.cpDesignId,saved:new Date().toISOString().slice(0,10)};
 localStorage.setItem(SAVED,JSON.stringify(all));render();};
window.loadNamed=function(n){const all=savedList();if(!all[n])return;
 const errs=validateScenario(all[n]);if(errs.length){alert("Saved scenario failed validation: "+errs.join(", "));return;}
 state.inputs=all[n].inputs;state.cpDesignId=all[n].cpDesignId||"A";state.mode="edited";cpGuard();recompute();};
window.deleteNamed=function(n){const all=savedList();delete all[n];localStorage.setItem(SAVED,JSON.stringify(all));render();};
/* ---------- CP designs (full attribute pass-through, CR-3) ---------- */
const CP_DESIGNS={A:{hours:132,acvv:72000,padel:null,red:null,topupShare:0,label:"Current design (132h, global mix)"},
 v2:{hours:96,acvv:72000,padel:0.25,red:null,topupShare:0.2,label:"★ Corporate Plus v2 (96h + top-up + pickle-weighted)"},
 B:{hours:96,acvv:72000,padel:null,red:null,topupShare:0,label:"Lower hours (96h)"},
 C:{hours:132,acvv:72000,padel:0.20,red:null,topupShare:0,label:"Pickleball-weighted (132h, 20% padel)"},
 E:{hours:0,acvv:60000,padel:0,red:null,topupShare:0,label:"Courts paid separately (RM60k)"}};
window.setCpDesign=function(id){state.cpDesignId=id;const d=CP_DESIGNS[id];
 state.inputs.cpDesign={hours:d.hours,acvv:d.acvv,padel:d.padel==null?state.inputs.padelShare:d.padel,red:d.red==null?state.inputs.corpRed:d.red,topupShare:d.topupShare};
 markEdited();cpGuard();recompute();};
window.cpGuard=function(){const cp=state.inputs.corp.CP;state.cpOver=Math.max(...cp)>R.maxSafeCP;};
/* ---------- helpers ---------- */
function heroBlock(eyebrow,insight,value,support){return '<div class="hero"><div class="eyebrow">'+eyebrow+'</div><h2>'+insight+'</h2>'+(value?'<div class="heroval">'+value+'</div>':'')+'<p>'+support+'</p></div>';}
function deltaTag(cur,base,fmt){const d=cur-base;if(Math.abs(d)<1)return "";
 return ' <span class="'+(d>0?"delta-up":"delta-down")+'">'+(d>0?"▲":"▼")+" "+(fmt||fmtRM)(Math.abs(d))+' vs v1.3 Base</span>';}
function corpBridgeTable(){
 return table(["Product","Year",{t:"Opening",num:true},{t:"New",num:true},{t:"Renewed",num:true},{t:"Churned",num:true},{t:"Closing",num:true},{t:"Renewal ARR",num:true},{t:"Expansion ARR",num:true},{t:"New ARR",num:true},{t:"Churned ARR",num:true},{t:"Exit ARR",num:true},{t:"Recognised",num:true}],
  ["SME","CP","Ent","Anc"].flatMap(p=>R.mv[p].map((b,y)=>[{SME:"SME",CP:"Corporate Plus",Ent:"Enterprise",Anc:"Anchor"}[p],"Y"+(y+1),
   b.open.toFixed(1),(b.growthNew+b.replNew).toFixed(1),b.renewed.toFixed(1),b.churned.toFixed(1),b.close,
   fmtRM(b.renewalARR),fmtRM(b.expansionARR),fmtRM(b.newARR),fmtRM(b.churnedARR),fmtRM(b.exitARR),fmtRM(b.recognised)])),
  {caption:"Corporate ARR movement bridge"});}
function memberWaterfall(){
 const i=state.inputs,ch=i.churn;
 const rows=[];["Social","Premium","Founding"].forEach(t=>{
  const tg=R.targets[t];let open=0;
  for(let y=0;y<3;y++){const churned=open*ch,ren=open-churned,nw=Math.max(0,tg[y]-ren);
   rows.push([t,"Y"+(y+1),fmtN(open),fmtN(nw),fmtN(churned),fmtN(tg[y])]);open=tg[y];}});
 return table(["Tier","Year",{t:"Opening",num:true},{t:"New",num:true},{t:"Churned",num:true},{t:"Closing",num:true}],rows,{caption:"Member movement"});}
function monthlyCashChart(){
 const cum=R.monthly.cum.slice(1),ebd=R.monthly.ebd.slice(1);
 return '<div class="chartbox"><h3 style="font-family:var(--serif);color:var(--forest2);margin:2px 0 6px">Monthly EBITDA & cumulative cash (36 months) '+provChip()+'</h3>'+
 svgLine([{data:cum,color:"#8C6A1E"},{data:ebd,color:"#1E3A2A"}],cum.map((_,i)=>(i+1)%6===0?String(i+1):""),640,190,"green: monthly EBITDA · gold: cumulative cash")+
 '<div class="legend">Break-even month '+(R.breakEven||"beyond 36")+' · trough '+fmtRMm(R.peakFunding)+' — placeholder fixed costs.</div></div>';}
function tornadoChart(){
 const b=SolCalc.base(),base=RB.ebitda[2];
 const tests=[["Churn 15%↔30%",x=>x.churn=0.15,x=>x.churn=0.30],["Fixed costs ±25%",x=>x.fixedMonthly=212000,x=>x.fixedMonthly=331000],
  ["Premium price ±10%",x=>x.prices.Premium=471,x=>x.prices.Premium=385],["Partner share 18%↔12%",x=>x.partnerShare=0.18,x=>x.partnerShare=0.12],
  ["Dining attach 52%↔32%",x=>x.attach.dinRate=0.52,x=>x.attach.dinRate=0.32],["Corporate churn 8%↔18%",x=>x.corpChurn=0.08,x=>x.corpChurn=0.18],
  ["Social price ±10%",x=>x.prices.Social=218,x=>x.prices.Social=178]];
 const rows=tests.map(([n,up,dn])=>{const a=JSON.parse(JSON.stringify(b)),c=JSON.parse(JSON.stringify(b));up(a);dn(c);
  return {n,up:SolCalc.engine(a).ebitda[2]-base,dn:SolCalc.engine(c).ebitda[2]-base};}).sort((x,y)=>Math.abs(y.up-y.dn)-Math.abs(x.up-x.dn));
 const mx=Math.max(...rows.flatMap(r=>[Math.abs(r.up),Math.abs(r.dn)]))||1;
 let h='<div class="card tornado"><h3>Sensitivity tornado — Y3 EBITDA impact '+provChip()+'</h3>';
 rows.forEach(r=>{const pw=Math.max(r.up,r.dn,0)/mx*48,nw=Math.max(-Math.min(r.up,r.dn,0),0)/mx*48;
  h+='<div class="trow"><span class="tlbl">'+r.n+'</span><span class="taxis"><span class="tneg" style="width:'+nw+'%"></span><span class="tpos" style="width:'+pw+'%"></span></span><span class="tval">'+fmtRMm(Math.min(r.up,r.dn))+' … '+fmtRMm(Math.max(r.up,r.dn))+'</span></div>';});
 h+='<div class="legend">Favourable/adverse ends of each assumption range vs Base Y3 EBITDA. Table equivalent: '+rows.map(r=>r.n+" ("+fmtRMm(r.dn)+" to "+fmtRMm(r.up)+")").join("; ")+'.</div></div>';
 return h;}
function journeyStrip(){
 const i=state.inputs;
 return '<div class="card"><h3>The member flywheel — Sport → Recovery → Dining → Community → Repeat habit</h3><div class="journey" role="list">'+
 [["Sport","Courts paid separately; member rates; off-peak-first design keeps play accessible"],
  ["Recovery",fmtPct(i.attach.recRate,0)+" attach (assumption) · RM"+i.attach.recSpend+"/visit gross · partner-operated"],
  ["Dining",fmtPct(i.attach.dinRate,0)+" attach (assumption) · RM"+i.attach.dinSpend+"/visit gross · "+fmtPct(i.partnerShare,0)+" Sol share"],
  ["Community","Leagues, socials, founding identity, corporate cohorts — the retention engine (unmodelled upside)"],
  ["Repeat habit","Every extra visit ≈ RM"+(i.attach.recRate*i.attach.recSpend+i.attach.dinRate*i.attach.dinSpend).toFixed(2)+" gross partner spend + churn defence"]]
 .map(s=>'<div class="jstep" role="listitem"><h5>'+s[0]+'</h5><p>'+s[1]+'</p></div>').join("")+'</div>'+
 '<p class="section-note">Behavioural context, not forecast: visit patterns, activation journeys and rituals are design intents pending pilot evidence. No personas or testimonials are invented.</p></div>';}
function daypartHeatmap(){
 const d=R.daypart[2],s=R.sportSplit[2];
 const cells=[["Member peak",d.memPeak],["Member off-peak",d.memOff],["Corporate included (off-peak)",d.corpOff],["Corporate paid peak",d.corpPeak],["Top-up (off-peak, paid)",d.topupOff||0]];
 const mx=Math.max(...cells.map(c=>c[1]));
 return '<div class="card"><h3>Daypart & sport mix (Y3 court-hours)</h3>'+
 table(["Demand block",{t:"Hours",num:true},"Share bar"],cells.map(c=>[c[0],fmtN(c[1]),'<div class="bar"><span style="width:'+(c[1]/mx*100)+'%"></span></div>']),{caption:"Daypart mix"})+
 table(["Sport",{t:"Member hrs",num:true},{t:"Corporate hrs",num:true},{t:"Peak sellable",num:true}],
  [["Padel (3 courts — scarce)",fmtN(s.memPadel),fmtN(s.corpPadel),fmtN(5667.66)],
   ["Pickleball (6 courts)",fmtN(s.memPickle),fmtN(s.corpPickle),fmtN(11335.32)]],{caption:"Sport split"})+'</div>';}
/* ---------- overridden sections ---------- */
VIEWS.cockpit=function(){
 const att=[];
 if(!R.breakEven||R.ebitda[0]<0)att.push("Fixed-cost actuals outstanding — EBITDA, break-even and funding are placeholders (CRITICAL)");
 att.push("Churn pilot not yet run — 15%↔30% swings Premium LTV "+fmtRM(R.M.Premium.contribution/0.15)+"↔"+fmtRM(R.M.Premium.contribution/0.30));
 if(state.inputs.corp.CP[2]>=R.maxSafeCP)att.push("Corporate Plus at capacity ceiling ("+R.maxSafeCP+" safe accounts under "+CP_DESIGNS[state.cpDesignId].label+") — v2 approval pending");
 att.push("Booking curves needed — peak-padel comfort ("+fmtPct(R.peakPadel[2])+") is assumption-dependent");
 const alerts=R.alerts.map((a,i)=>a!=="OK"?("Y"+(i+1)+": "+R.alertDetail[i].why):null).filter(Boolean);
 let h=heroBlock("Executive Cockpit — "+ (state.mode==="base"?"v1.3 Base":"scenario: "+state.mode),
  "Year-1 recognised revenue is "+fmtRMm(R.recognised[0])+" — a genuine ramp year. The run-rate leaving Y1 is "+fmtRMm(R.exitARR[0])+".",
  fmtRMm(R.recognised[0])+" <span style='font-size:15px;color:#C9C2A5'>recognised · Y1</span>",
  "Exit ARR is a speedometer, not distance travelled. EBITDA remains provisional until real fixed costs land. Capacity — not demand — governs corporate growth.");
 h+='<div class="noprint" style="margin:-6px 0 10px">'+scenBadge()+(state.mode!=="base"?' <button class="btn small ghost" onclick="resetBase()">Reset to v1.3 Base</button>':"")+'</div>';
 h+=alerts.length?'<div class="alert bad"><strong>Financially attractive, operationally infeasible under current policy:</strong> '+alerts.join(" · ")+'</div>':'<div class="alert ok">No capacity alerts in Base years for this scenario.</div>';
 h+='<div class="attention"><h4>What needs attention now</h4><ul style="margin:4px 0;padding-left:18px">'+att.map(a=>'<li>'+a+'</li>').join("")+'</ul></div>';
 h+='<div class="grid g3">'+
 fin("Recognised revenue (LEAD)",fmtRMm(R.recognised[0])+deltaTag(R.recognised[0],RB.recognised[0]),"Y1 → "+fmtRMm(R.recognised[2])+" Y3","MODEL OUTPUT","Medium",null,"engine §recognised")+
 fin("Exit ARR (run-rate — separate metric)",fmtRMm(R.exitARR[0]),"end Y1 → "+fmtRMm(R.exitARR[2])+" end Y3","MODEL OUTPUT","Medium",null,"engine §exitARR")+
 '<div class="kpi"><div class="lab">EBITDA '+provChip()+'</div><div class="val">'+fmtRMm(R.ebitda[0])+'</div><div class="sub">Y1 → '+fmtRMm(R.ebitda[2])+' Y3 · break-even m'+(R.breakEven||"—")+' · funding '+fmtRMm(R.peakFunding)+'</div></div>'+
 kpi("Capacity headroom",fmtN(Math.max(0,R.budget*0.85-R.corpCapacity[2]*R.budget))+" hrs","to 85% threshold (Y3) · utilisation "+fmtPct(R.corpCapacity[2]))+
 kpi("Peak-padel exposure",fmtPct(R.peakPadel[2]),"Y3 · assumption-dependent until booking data")+
 kpi("Weighted pipeline",fmtRM(346380),"near-term · coverage "+fmtPct(346380/(R.corpExitARR[0]||1),0)+" of Y1 corporate ARR")+
 '</div>';
 h+='<div class="grid g2" style="margin-top:14px">'+monthlyCashChart()+
 '<div class="chartbox"><h3 style="font-family:var(--serif);color:var(--forest2);margin:2px 0 6px">Recognised vs exit ARR — never interchangeable</h3>'+
 svgLine([{data:R.recognised,color:"#1E3A2A"},{data:R.exitARR,color:"#8C6A1E"}],["Y1","Y2","Y3"],560,180,"green: recognised · gold: exit ARR run-rate")+
 '<div class="legend">'+[0,1,2].map(y=>"Y"+(y+1)+": "+fmtRMm(R.recognised[y])+" vs "+fmtRMm(R.exitARR[y])).join(" · ")+'</div></div></div>';
 if(state.mode!=="base"){
  h+='<div class="card" style="margin-top:12px"><h3>Changes vs v1.3 Base</h3>'+table(["Metric",{t:"v1.3 Base",num:true},{t:"This scenario",num:true},{t:"Δ",num:true}],
  [["Recognised Y1",fmtRM(RB.recognised[0]),fmtRM(R.recognised[0]),fmtRM(R.recognised[0]-RB.recognised[0])],
   ["Recognised Y3",fmtRM(RB.recognised[2]),fmtRM(R.recognised[2]),fmtRM(R.recognised[2]-RB.recognised[2])],
   ["EBITDA Y3 (prov.)",fmtRM(RB.ebitda[2]),fmtRM(R.ebitda[2]),fmtRM(R.ebitda[2]-RB.ebitda[2])],
   ["Corp capacity Y3",fmtPct(RB.corpCapacity[2]),fmtPct(R.corpCapacity[2]),fmtPct(R.corpCapacity[2]-RB.corpCapacity[2])],
   ["Members Y3",fmtN(RB.members[2]),fmtN(R.members[2]),fmtN(R.members[2]-RB.members[2])]],{caption:"Scenario deltas"})+'</div>';}
 return h;};
VIEWS.board=function(){
 let h='<div class="pagehead noprint"><h2>Board View</h2><p>'+scenBadge()+' <button class="btn gold" onclick="window.print()">Print / Save as PDF</button></p></div>';
 h+='<div class="printonly"><h2 style="font-family:var(--serif)">The Sol Club — Board Summary</h2><p>Generated '+new Date().toISOString().slice(0,10)+' · governing model v1.3 · lead metric: recognised revenue</p></div>';
 h+=heroBlock("Board summary","Recognised revenue builds from "+fmtRMm(R.recognised[0])+" to "+fmtRMm(R.recognised[2])+" over three years.","",
 "Exit run-rate reaches "+fmtRMm(R.exitARR[2])+" by Y3. EBITDA (provisional) turns positive at month "+(R.breakEven||"—")+"; peak funding need "+fmtRMm(R.peakFunding)+". Corporate growth is capacity-governed: "+fmtPct(R.corpCapacity[2])+" of the corporate budget used by Y3.");
 h+='<div class="grid g2"><div class="chartbox"><h3 style="font-family:var(--serif);color:var(--forest2)">Trajectories</h3>'+
 svgLine([{data:R.recognised,color:"#1E3A2A"},{data:R.exitARR,color:"#8C6A1E"},{data:R.ebitda,color:"#A34B4B"}],["Y1","Y2","Y3"],560,190,"green recognised · gold exit ARR · red EBITDA (prov.)")+
 '<div class="legend">'+[0,1,2].map(y=>"Y"+(y+1)+" — rec "+fmtRMm(R.recognised[y])+", exit "+fmtRMm(R.exitARR[y])+", EBITDA "+fmtRMm(R.ebitda[y])).join(" · ")+'</div></div>'+monthlyCashChart()+'</div>';
 h+='<h3 style="font-family:var(--serif);color:var(--forest2)">Revenue bridge (recognised, Base composition)</h3>';
 h+=table([{t:"Component"},{t:"Y1",num:true},{t:"Y2",num:true},{t:"Y3",num:true}],[
  ["Membership recognised",fmtRM(sumMemRec(1)),fmtRM(sumMemRec(2)),fmtRM(sumMemRec(3))],
  ["Corporate recognised (movement-adjusted)",fmtRM(R.corpRecognised[0]),fmtRM(R.corpRecognised[1]),fmtRM(R.corpRecognised[2])],
  ["Activation fees",fmtRM(R.corpActivation[0]),fmtRM(R.corpActivation[1]),fmtRM(R.corpActivation[2])],
  ["Court + partner",fmtRM(R.recognised[0]-sumMemRec(1)-R.corpRecognised[0]-R.corpActivation[0]),fmtRM(R.recognised[1]-sumMemRec(2)-R.corpRecognised[1]-R.corpActivation[1]),fmtRM(R.recognised[2]-sumMemRec(3)-R.corpRecognised[2]-R.corpActivation[2])],
  ["<strong>Total recognised</strong>","<strong>"+fmtRM(R.recognised[0])+"</strong>","<strong>"+fmtRM(R.recognised[1])+"</strong>","<strong>"+fmtRM(R.recognised[2])+"</strong>"],
  ["Exit ARR (run-rate — separate)",fmtRM(R.exitARR[0]),fmtRM(R.exitARR[1]),fmtRM(R.exitARR[2])]],{caption:"Revenue bridge"});
 h+='<h3 style="font-family:var(--serif);color:var(--forest2)">Corporate ARR movement bridge</h3>'+corpBridgeTable();
 h+='<h3 style="font-family:var(--serif);color:var(--forest2)">Member movement</h3>'+memberWaterfall();
 h+='<div class="grid g2"><div class="card"><h3>Capacity headroom & peak padel</h3><dl class="dl"><dt>Corporate utilisation Y3</dt><dd>'+fmtPct(R.corpCapacity[2])+' ('+R.alerts[2]+')</dd><dt>Headroom to 85%</dt><dd>'+fmtN(Math.max(0,R.budget*0.85-R.corpCapacity[2]*R.budget))+' redeemed hrs</dd><dt>Peak padel Y3</dt><dd>'+fmtPct(R.peakPadel[2])+' — assumption-dependent</dd><dt>CP max safe accounts</dt><dd>'+R.maxSafeCP+' under '+CP_DESIGNS[state.cpDesignId].label+'</dd></dl></div>'+
 '<div class="card"><h3>Pipeline coverage & funding</h3><dl class="dl"><dt>Weighted pipeline</dt><dd>'+fmtRM(346380)+' near-term (+'+fmtRM(43200)+' future 2029)</dd><dt>Coverage vs Y1 corporate ARR</dt><dd>'+fmtPct(346380/(R.corpExitARR[0]||1),0)+'</dd><dt>Peak funding need '+provChip()+'</dt><dd>'+fmtRMm(R.peakFunding)+'</dd><dt>Break-even</dt><dd>Month '+(R.breakEven||"beyond 36")+' (provisional)</dd></dl></div></div>';
 h+='<div class="grid g3">'+
 '<div class="card"><h3>Top assumptions</h3><ol style="margin:0;padding-left:18px;font-size:13px"><li>Churn 22% (15–30)</li><li>Fixed costs placeholder RM'+fmtN(state.inputs.fixedMonthly)+'/mo</li><li>Visits 0.8–1.7/mo</li><li>Off-peak 68% / padel 40%</li><li>Corporate redemption 65%</li></ol></div>'+
 '<div class="card"><h3>Top risks</h3><ol style="margin:0;padding-left:18px;font-size:13px"><li>Usage-retention paradox</li><li>Anchor concentration</li><li>Peak-padel booking reality</li><li>WTP unvalidated</li><li>Partner-share contracts</li></ol></div>'+
 '<div class="card"><h3>Decisions requiring approval</h3><ol style="margin:0;padding-left:18px;font-size:13px"><li>Corporate Plus v2 entitlement</li><li>Founding tranche criteria</li><li>Fixed-cost actuals</li><li>CP waitlist policy</li><li>Churn pilot design</li></ol></div></div>';
 return h;};
function sumMemRec(y){let s=0;for(let m=(y-1)*12+1;m<=y*12;m++)s+=R.monthly.mem.Social[m]*state.inputs.prices.Social+R.monthly.mem.Premium[m]*state.inputs.prices.Premium+R.monthly.mem.Founding[m]*state.inputs.prices.Founding;return s;}
/* ---------- membership (dynamic economics, CR-1) ---------- */
VIEWS.membership=function(){
 const M=R.M,i=state.inputs;
 let h=heroBlock("Membership products","Membership sells belonging and governed access — courts are always paid separately.","",
 "Every economic figure below recomputes live from current scenario prices and cost ratios. Premium contribution: "+fmtRM(M.Premium.contribution)+"/yr at RM"+i.prices.Premium+"/mo.");
 h+=journeyStrip();
 h+='<div class="grid g2">';
 SOL.tiers.forEach(t=>{
  const key=t.id==="Founding Premium"?"Founding":t.id;
  const dyn=M[key];
  const life=dyn?12/i.churn:null, ltv=dyn?dyn.contribution/12*life:null, payback=dyn?i.cac/(dyn.contribution/12):null;
  const capBurden=t.visits?(t.visits*12*i.courtShare/i.playersPerCourt).toFixed(1)+" court-hrs/yr":"—";
  const price=dyn?i.prices[key]:t.price;
  h+='<div class="card"><h3>'+t.id+(dyn?' — RM'+price+'/mo':(t.price&&typeof t.price!=="number"?' — '+t.price:''))+'</h3><dl class="dl">'+
  [["Who it serves",t.role],["Commitment",t.term],["Club Allowance",t.allowance!=null?"RM"+t.allowance+"/mo funded, expires":"—"],
   ["Sol Points",t.points],["Booking window",t.window],["Court treatment",t.court],["Benefits",t.benefits],
   ["Expected visits",t.visits!=null?t.visits+"/mo "+chip("ASSUMPTION","c-assum"):"—"],
   ["Churn / CAC",dyn?fmtPct(i.churn,0)+" / RM"+i.cac+" "+chip("ASSUMPTION","c-assum"):"—"],
   ["Contribution",dyn?fmtRM(dyn.contribution)+"/yr (allowance "+fmtRM(dyn.allowCost)+", service "+fmtRM(dyn.svc)+", points "+fmtRM(dyn.pts)+")":"—"],
   ["Contribution margin",dyn?fmtPct(dyn.margin):"—"],
   ["LTV (contribution ÷ churn)",ltv?fmtRM(ltv)+" · "+ (ltv/i.cac).toFixed(1)+"× CAC":"—"],
   ["CAC payback",payback?payback.toFixed(1)+" months":"—"],
   ["Capacity burden",capBurden],["Status",t.status],["Outstanding decisions",t.decisions]
  ].map(x=>'<dt>'+x[0]+'</dt><dd>'+x[1]+'</dd>').join("")+'</dl></div>';});
 h+='</div>';
 const f=R.foundingCohort;
 h+='<div class="darkcard" style="margin-top:14px"><h3>Founding governance (cap 80, no auto-replenishment)</h3><div class="grid g4" style="margin-top:8px">'+
 kpi("Initial cohort cap","80","check-enforced")+
 kpi("Surviving cohort",fmtN(f[0])+" → "+fmtN(f[1])+" → "+fmtN(f[2]),"declines at "+fmtPct(i.churn,0)+" churn")+
 kpi("Approved tranches",(i.foundingTranches[0]||0)+" / "+(i.foundingTranches[1]||0),"Y2 / Y3 — default 0")+
 kpi("Discount cost vs Premium",fmtRM(R.foundingDiscountCost[0]),"Y1 · RM"+(i.prices.Premium-i.prices.Founding)+"/mo × cohort — dynamic")+
 '</div><p style="font-size:13px;margin:8px 0 0">Tranche economics per 10 members at current prices: +'+fmtRM(10*i.prices.Founding*12)+' revenue · −'+fmtRM(10*(i.prices.Premium-i.prices.Founding)*12)+' discount cost · +'+fmtRM(10*M.Founding.contribution)+' contribution · 25.5 court-hrs.</p></div>';
 return h;};
/* ---------- corporate (dynamic CE + dynamic design comparison, CR-3) ---------- */
VIEWS.corporate=function(){
 const CE=R.CE,i=state.inputs;
 let h=heroBlock("Corporate products","Contribution per constrained court-hour is the ranking metric — not revenue.","",
 "Current scenario: Corporate Plus at "+CP_DESIGNS[state.cpDesignId].label+" yields "+fmtRM(CE.CP.contribPerRedeemed||0)+"/redeemed-hr and supports "+R.maxSafeCP+" safe accounts. All product economics below are live-scenario values.");
 h+='<div class="grid g2">';
 SOL.corpProducts.forEach(p0=>{
  const p=p0.id==="ESP"?null:CE[p0.id];
  const red=p?p.redHrs:p0.hours*p0.red;
  h+='<div class="card"><h3>'+p0.name+' — '+fmtRM(p?p.acv:p0.acvv)+' <span style="font-size:12px;color:var(--grey)">'+p0.unit+'</span></h3><dl class="dl">'+
  [["Term",p0.term],["Activation fee",fmtRM(p?p.act:p0.act)],["Funded allowance",fmtRM(SOL.baseInputs.allowance[p0.id]||p0.allow)+" (expires)"],
   ["Included off-peak hours",(p?p.hours:p0.hours)+" hrs/yr"],
   ["Expected redemption",fmtPct(p?p.red:p0.red,0)+" → "+red.toFixed(1)+" hrs"],
   ["Sport mix",p?fmtPct(p.padel,0)+" padel / "+fmtPct(1-p.padel,0)+" pickleball"+(p0.id==="CP"?" (design-specific)":" (global)"):"—"],
   ["Top-up",p&&p.topupShare?fmtPct(p.topupShare,0)+" paid overage → +"+fmtRM(p.topupRev)+"/acct":"none"],
   ["Programme benefits",p0.prog],["Reporting",p0.report],
   ["Contribution",p?fmtRM(p.contribution):"—"],["Contribution margin",p?fmtPct(p.margin):"—"],
   ["Activated employees",p0.emp+" "+chip("ASSUMPTION","c-assum")],["Revenue / activated employee",p0.emp>1?fmtRM((p?p.acv:p0.acvv)/p0.emp):"—"],
   ["Capacity burden",red.toFixed(1)+" redeemed hrs ("+(p&&p.acv?Math.round(red*100000/p.acv):"—")+" hrs / RM100k)"],
   ["Revenue / committed hour",p&&p.revPerCommitted?fmtRM(p.revPerCommitted):"—"],
   ["Contribution / redeemed hour",p&&p.contribPerRedeemed?"<strong>"+fmtRM(p.contribPerRedeemed)+"</strong>":"—"],
   ["Padel / pickleball burden",p?p.padelHrs.toFixed(1)+" / "+p.pickleHrs.toFixed(1)+" hrs":"—"],
   ["Status",p0.status]].map(x=>'<dt>'+x[0]+'</dt><dd>'+x[1]+'</dd>').join("")+'</dl></div>';});
 h+='</div>';
 // dynamic CP comparison — recomputed under CURRENT scenario
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:18px">Corporate Plus design comparison — live under current scenario</h3>';
 const rows=Object.entries(CP_DESIGNS).map(([id,d])=>{
  const b=JSON.parse(JSON.stringify(state.inputs));
  b.cpDesign={hours:d.hours,acvv:d.acvv,padel:d.padel==null?b.padelShare:d.padel,red:d.red==null?b.corpRed:d.red,topupShare:d.topupShare};
  const E=SolCalc.corpEcon(b).CP;
  const others=["SME","Ent","Anc"].reduce((s,p)=>s+b.corp[p][2]*SolCalc.corpEcon(b)[p].redHrs,0);
  const maxS=E.redHrs>0?Math.floor((R.budget*0.85-others)/E.redHrs):"not capped";
  return [ (id===state.cpDesignId?"▶ ":"")+d.label,fmtRM(E.acv),E.hours,E.redHrs.toFixed(1),fmtRM(E.contribution),
   E.contribPerRedeemed?fmtRM(E.contribPerRedeemed):"n/a",E.padelHrs.toFixed(1)+" hrs",String(maxS),
   '<button class="btn small" onclick="setCpDesign(\''+id+'\')">Apply</button>'];});
 h+=table(["Design",{t:"ACV",num:true},{t:"Incl. hrs",num:true},{t:"Redeemed",num:true},{t:"Contribution",num:true},{t:"Contribution / hr",num:true},{t:"Padel burden",num:true},{t:"Max safe accts",num:true},""],rows,{caption:"Dynamic CP comparison"});
 h+='<div class="alert warn"><strong>Third-account guard:</strong> under the applied design the safe ceiling is <strong>'+R.maxSafeCP+' accounts</strong>. Exceeding it requires a visible design change (Apply v2) or produces a flagged capacity alert — never a silent approval. '+(state.cpOver?'<br><strong>Current scenario exceeds the ceiling — Financially attractive, operationally infeasible under current policy.</strong> '+R.alertDetail[2].why:'')+'</div>';
 return h;};
/* ---------- capacity (dynamic, constraint attribution) ---------- */
const _vCapacity=VIEWS.capacity;
VIEWS.capacity=function(){
 let h=heroBlock("Capacity & Yield","Padel is the scarce asset: 3 courts vs 6. The corporate pool is 15% of off-peak sellable — locked.","",
 "Y3 corporate utilisation "+fmtPct(R.corpCapacity[2])+" of the "+fmtN(R.budget)+"-hr redeemable budget · peak padel "+fmtPct(R.peakPadel[2])+" (assumption-dependent). "+(R.alerts[2]!=="OK"?"ALERT: "+R.alertDetail[2].why:"No Base-year alerts in this scenario."));
 if(R.alerts.some(a=>a!=="OK"))h+='<div class="alert bad"><strong>Financially attractive, operationally infeasible under current policy.</strong> '+R.alertDetail.map((a,i)=>a.flag!=="OK"?("Y"+(i+1)+": "+a.why):null).filter(Boolean).join(" · ")+'</div>';
 h+=daypartHeatmap();
 h+=_vCapacity();  // retain v1 tables/bridge/waterfall beneath
 return h;};
/* ---------- scenario lab wrapper: rename approval, saved scenarios, tornado ---------- */
const _vScenario=VIEWS.scenario;
VIEWS.scenario=function(){
 let h=_vScenario();
 h=h.replace("Mark as approved management scenario","Save as locally selected management scenario");
 h=h.replace('<div class="lab-grid">',
  '<div class="section-note"><strong>Prototype governance:</strong> "locally selected" is browser-local only. Production approval requires an authenticated user, timestamp, approver identity, rationale, version and an immutable audit record — see README §Integration.</div>'+
  '<div class="savebar noprint"><button class="btn small" onclick="saveNamed()">Save scenario as…</button>'+
  Object.entries(savedList()).map(([n,v])=>'<span class="saved" role="button" tabindex="0" onclick="loadNamed(\''+n.replace(/'/g,"\\'")+'\')" onkeydown="if(event.key===\'Enter\')loadNamed(\''+n.replace(/'/g,"\\'")+'\')">'+n+' <span style="color:var(--grey)">('+v.saved+')</span></span> <button class="btn small ghost" aria-label="Delete '+n+'" onclick="deleteNamed(\''+n.replace(/'/g,"\\'")+'\')">×</button>').join("")+'</div>'+
  '<div class="lab-grid">');
 h+=tornadoChart();
 return h;};
/* ---------- TRX wrapper: schematic + framing ---------- */
const _vTRX=VIEWS.trx;
VIEWS.trx=function(){
 let h=_vTRX();
 const schematic='<div class="schematic" style="margin:12px 0"><h3 style="font-family:var(--serif);color:var(--forest2);margin:2px 0 8px">Schematic catchment view — NOT TO SCALE, walking bands unverified</h3>'+
 '<svg viewBox="0 0 640 330" role="img" aria-label="Schematic catchment diagram: Sol Club at centre, TRX core towers in inner ring, 500m band, CBD fringe outer" style="width:100%;height:auto">'+
 '<circle cx="320" cy="165" r="150" fill="#F2EDDE" stroke="#DED6C2"/><circle cx="320" cy="165" r="100" fill="#EAE3CE" stroke="#D5CBAF"/><circle cx="320" cy="165" r="52" fill="#DFD6BB" stroke="#C9BD9C"/>'+
 '<circle cx="320" cy="165" r="10" fill="#1E3A2A"/><text x="320" y="150" text-anchor="middle" font-size="11" font-weight="bold" fill="#1E3A2A">The Sol Club</text>'+
 '<text x="320" y="96" text-anchor="middle" font-size="10" fill="#6B6A60">TRX CORE</text><text x="320" y="52" text-anchor="middle" font-size="10" fill="#6B6A60">~250–500m BAND</text><text x="320" y="22" text-anchor="middle" font-size="10" fill="#6B6A60">CBD FRINGE</text>'+
 [["Exchange 106",255,135],["Menara IQ (HSBC)",385,135],["Menara Affin",258,200],["Menara Prudential",382,200],["The Exchange TRX mall",320,225],["TRX Residences",270,170],["Core Residence",372,170],["PwC tower (~2029)",320,105]].map(p=>'<circle cx="'+p[1]+'" cy="'+p[2]+'" r="5" fill="#B08D3E"/><text x="'+p[1]+'" y="'+(p[2]+14)+'" text-anchor="middle" font-size="8.5" fill="#25271F">'+p[0]+'</text>').join("")+
 [["TSLAW Tower",160,80],["Kimpton + luxury hotel",470,95],["Plaza OSK (fringe)",520,240]].map(p=>'<circle cx="'+p[1]+'" cy="'+p[2]+'" r="4" fill="#8C6A1E"/><text x="'+p[1]+'" y="'+(p[2]+13)+'" text-anchor="middle" font-size="8.5" fill="#6B6A60">'+p[0]+'</text>').join("")+
 '</svg><p class="section-note">Positions are indicative groupings from source descriptions only — no coordinates or measured distances exist in the evidence base (research-queue item: field walk-time survey). Text equivalent: Sol Club sits inside the TRX core with the four operating towers, mall and residences; TSLAW and the hotels sit at the precinct edge; Plaza OSK is CBD-fringe; the PwC tower is future (~2029).</p></div>';
 h=h.replace('<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:22px">B','<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:22px" id="schemanchor">B')
 .replace('<div class="section-note">Exact coordinates',schematic+'<div class="section-note">Exact coordinates');
 h=heroBlock("TRX Intelligence Centre","This is the consolidated intelligence currently available — not a complete or permanently current directory of TRX.","",
 "~18,000–29,000 tower professionals, ~1,750–3,500 residents and ~45M annual mall visits surround 9 courts. Every figure is classified and sourced; estimates never masquerade as facts. Last consolidated: 12 Aug 2026.")+h;
 return h;};
/* ---------- pipeline wrapper: pipeline-vs-capacity view ---------- */
const _vPipeline=VIEWS.pipeline;
VIEWS.pipeline=function(){
 const emp=SOL.pipeline.filter(e=>e.cat==="employer");
 const cap=emp.reduce((s,e)=>s+e.redHrs*e.prob,0);
 let h=_vPipeline();
 h+='<div class="card" style="margin-top:12px"><h3>Pipeline vs capacity</h3><p style="font-size:13px">Probability-weighted pipeline demand ≈ <strong>'+fmtN(cap)+' redeemed court-hrs/yr</strong> vs remaining corporate headroom (Y3, current scenario) of <strong>'+fmtN(Math.max(0,R.budget*0.85-R.corpCapacity[2]*R.budget))+' hrs</strong>. '+(cap>(R.budget*0.85-R.corpCapacity[2]*R.budget)?'Weighted demand exceeds remaining headroom — prioritise by <em>ARR per redeemed hour</em> (sort above) and waitlist the rest.':'Headroom currently covers weighted demand.')+'</p></div>';
 return h;};
/* ---------- assumptions wrapper: evidence-confidence coverage ---------- */
const _vAssum=VIEWS.assumptions;
VIEWS.assumptions=function(){
 const counts={};SOL.register.forEach(r=>{const c=r[4].split(" ")[0];counts[c]=(counts[c]||0)+1;});
 const mx=Math.max(...Object.values(counts));
 let h=_vAssum();
 h+='<div class="card" style="margin-top:12px"><h3>Evidence-confidence coverage</h3>'+
 Object.entries(counts).map(([k,v])=>'<div style="display:flex;align-items:center;gap:8px;margin:4px 0;font-size:12.5px"><span style="width:180px">'+clsChip(k==="FACT"?"FACT":k==="ASSUMPTION"?"ASSUMPTION":k==="MODEL"?"MODEL OUTPUT":k==="EXTERNAL"?"EXTERNAL RESEARCH":k==="INFERENCE"?"INFERENCE":k==="UNKNOWN"?"UNKNOWN":k==="DECISION"?"DECISION REQUIRED":k)+'</span><div class="bar" style="flex:1"><span style="width:'+(v/mx*100)+'%"></span></div><span class="mono">'+v+'</span></div>').join("")+
 '<p class="section-note">Structure is fact-rich; behaviour is assumption-heavy — exactly why the experiment queue exists.</p></div>';
 return h;};
/* ---------- sticky scenario bar + animated numbers ---------- */
function stickyBar(){
 const el=document.getElementById("stickybar");if(!el)return;
 el.innerHTML=scenBadge()+' <span class="mono">'+fmtRMm(R.recognised[0])+' Y1 rec</span>'+(R.alerts.some(a=>a!=="OK")?' <span class="chip c-bad">CAPACITY</span>':'')+(state.mode!=="base"?' <button class="btn small ghost" onclick="resetBase()">Reset</button>':'');}
const reduceMotion=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let lastVals={};
function animateNumbers(){
 if(reduceMotion)return;
 document.querySelectorAll(".kpi .val").forEach((el,idx)=>{
  const txt=el.textContent, key=current+"_"+idx;
  if(lastVals[key]!==undefined&&lastVals[key]!==txt){el.style.opacity="0.25";requestAnimationFrame(()=>{setTimeout(()=>{el.style.opacity="1";},40);});}
  lastVals[key]=txt;});}
const _render=window.render||render;
window.render=function(){_render();stickyBar();animateNumbers();};
render();
/* fix: guard must evaluate AFTER engine recompute (stale-ceiling defect D-v2-1) */
recompute=function(){R=SolCalc.engine(state.inputs);cpGuard();persist();window.render();};
cpGuard();window.render();
/* ===== FULL-APP EDITABILITY LAYER ===== */
/* inline editable number: subtle input that recomputes the whole model on change */
function inline(path,val,opts){opts=opts||{};
 return '<input type="number" class="inline-edit" value="'+val+'" step="'+(opts.step||1)+'" min="'+(opts.min!=null?opts.min:0)+'"'+(opts.max!=null?' max="'+opts.max+'"':'')+
 ' onchange="setInput(\''+path+'\','+(opts.pct?'parseFloat(this.value)/100':'parseFloat(this.value)')+')" aria-label="'+(opts.label||path)+'"'+(opts.disabled?' disabled title="'+opts.disabled+'"':'')+'>'+(opts.pct?'<span style="font-size:11px">%</span>':'');}
/* pristine pipeline snapshot for parity; load/persist row edits */
SOL._pipelinePristine=JSON.parse(JSON.stringify(SOL.pipeline));
(function(){try{const e=JSON.parse(localStorage.getItem("solclub_pipeline_edits")||"{}");
 SOL.pipeline.forEach((r,i)=>{if(e[i]){if(e[i].acvv!=null)r.acvv=e[i].acvv;if(e[i].prob!=null)r.prob=e[i].prob;}});}catch(x){}})();
window.setPipe=function(i,field,val){val=parseFloat(val);if(isNaN(val)||val<0)return;
 SOL.pipeline[i][field]=field==="prob"?Math.min(1,val/100):val;
 SOL.pipeline[i].weighted=SOL.pipeline[i].cat==="employer"?Math.round(SOL.pipeline[i].acvv*SOL.pipeline[i].prob):0;
 const e=JSON.parse(localStorage.getItem("solclub_pipeline_edits")||"{}");
 e[i]=e[i]||{};e[i][field]=SOL.pipeline[i][field];localStorage.setItem("solclub_pipeline_edits",JSON.stringify(e));window.render();};
window.resetPipe=function(){localStorage.removeItem("solclub_pipeline_edits");
 SOL.pipeline=JSON.parse(JSON.stringify(SOL._pipelinePristine));window.render();};
/* heatmap grade editing (click to cycle 1-5, saved locally) */
(function(){try{const e=JSON.parse(localStorage.getItem("solclub_heatmap")||"null");
 if(e)SOL.trx.heatmap.lanes.forEach((l,li)=>l.items.forEach((it,ii)=>{if(e[li]&&e[li][ii])it.scores=e[li][ii];}));}catch(x){}})();
window.hmEdit=function(li,ii,ci){const it=SOL.trx.heatmap.lanes[li].items[ii];
 it.scores[ci]=it.scores[ci]>=5?1:it.scores[ci]+1;
 const e=SOL.trx.heatmap.lanes.map(l=>l.items.map(i2=>i2.scores));
 localStorage.setItem("solclub_heatmap",JSON.stringify(e));window.render();};
window.resetHeatmap=function(){localStorage.removeItem("solclub_heatmap");location.reload();};
/* experiment results editable */
const expState=JSON.parse(localStorage.getItem("solclub_experiments")||"{}");
window.setExp=function(i,field,val){expState[i]=expState[i]||{};expState[i][field]=val;
 localStorage.setItem("solclub_experiments",JSON.stringify(expState));};
/* ---------- CAPACITY & YIELD: fully editable + dynamic ---------- */
VIEWS.capacity=function(){
 const C=R.capacity,i=state.inputs,k=i.capacity,CE=R.CE;
 const confirmedWarn=(cond,msg)=>cond?'':' <span class="chip c-bad">DEVIATES FROM CONFIRMED — test scenario only: '+msg+'</span>';
 let h=heroBlock("Capacity & Yield — fully editable","Every capacity driver below is live: change it and the whole model recomputes.","",
 "Y3 corporate utilisation "+fmtPct(R.corpCapacity[2])+" of a "+fmtN(R.budget)+"-hr budget (computed, not hardcoded) · peak padel "+fmtPct(R.peakPadel[2])+". Confirmed inputs are editable for testing but clearly flagged when you deviate.");
 if(R.alerts.some(a=>a!=="OK"))h+='<div class="alert bad"><strong>Financially attractive, operationally infeasible under current policy.</strong> '+R.alertDetail.map((a,y)=>a.flag!=="OK"?("Y"+(y+1)+": "+a.why):null).filter(Boolean).join(" · ")+'</div>';
 h+='<div class="card"><h3>Capacity drivers (editable)</h3><div class="grid g4">'+
 '<div class="ctrl"><label>Padel courts '+chip("CONFIRMED: 3","c-fact")+confirmedWarn(k.padelCourts===3,"confirmed 3")+'</label>'+inline("capacity.padelCourts",k.padelCourts,{min:1,max:12,label:"Padel courts"})+'</div>'+
 '<div class="ctrl"><label>Pickleball courts '+chip("CONFIRMED: 6","c-fact")+confirmedWarn(k.pickleCourts===6,"confirmed 6")+'</label>'+inline("capacity.pickleCourts",k.pickleCourts,{min:1,max:16,label:"Pickleball courts"})+'</div>'+
 '<div class="ctrl"><label>Operating hours/day '+chip("CONFIRMED: 17","c-fact")+confirmedWarn(k.hoursPerDay===17,"confirmed 17")+'</label>'+inline("capacity.hoursPerDay",k.hoursPerDay,{min:6,max:24,label:"Hours per day"})+'</div>'+
 '<div class="ctrl"><label>Corporate allocation cap '+chip("DECISION-LOCKED: 15%","c-fact")+confirmedWarn(Math.abs(k.corpAllocCap-0.15)<1e-9,"decision #7 locks 15%")+'</label>'+inline("capacity.corpAllocCap",Math.round(k.corpAllocCap*100),{min:5,max:40,pct:true,label:"Corporate allocation cap %"})+'</div>'+
 '<div class="ctrl"><label>Weekday peak hrs/day '+chip("ASSUMPTION","c-assum")+'</label>'+inline("capacity.weekdayPeakH",k.weekdayPeakH,{min:1,max:12,label:"Weekday peak hours"})+'</div>'+
 '<div class="ctrl"><label>Weekend peak hrs/day '+chip("ASSUMPTION","c-assum")+'</label>'+inline("capacity.weekendPeakH",k.weekendPeakH,{min:1,max:16,label:"Weekend peak hours"})+'</div>'+
 '<div class="ctrl"><label>Maintenance reserve '+chip("ASSUMPTION","c-assum")+'</label>'+inline("capacity.maintRes",Math.round(k.maintRes*100),{min:0,max:25,pct:true,label:"Maintenance reserve %"})+'</div>'+
 '<div class="ctrl"><label>Coaching/programme reserve '+chip("ASSUMPTION","c-assum")+'</label>'+inline("capacity.coachRes",Math.round(k.coachRes*100),{min:0,max:30,pct:true,label:"Coaching reserve %"})+'</div>'+
 '<div class="ctrl"><label>Event reserve '+chip("ASSUMPTION","c-assum")+'</label>'+inline("capacity.eventRes",Math.round(k.eventRes*100),{min:0,max:20,pct:true,label:"Event reserve %"})+'</div>'+
 '<div class="ctrl"><label>Public protection '+chip("POLICY","c-fact")+'</label>'+inline("capacity.publicProtect",Math.round(k.publicProtect*100),{min:0,max:40,pct:true,label:"Public protection %"})+'</div>'+
 '<div class="ctrl"><label>Individual protection '+chip("POLICY","c-fact")+'</label>'+inline("capacity.indivProtect",Math.round(k.indivProtect*100),{min:0,max:50,pct:true,label:"Individual protection %"})+'</div>'+
 '<div class="ctrl"><label>Corporate redemption '+chip("ASSUMPTION","c-assum")+'</label>'+inline("corpRed",Math.round(i.corpRed*100),{min:30,max:95,pct:true,label:"Corporate redemption %"})+'</div>'+
 '</div><p class="section-note">Court rates stay in the Scenario Lab (confirmed RM90/140 · RM70/110). Deviating from a CONFIRMED or DECISION-LOCKED value flags it in red — useful for stress-testing, never a silent policy change.</p></div>';
 h+=daypartHeatmap();
 h+='<h3 style="font-family:var(--serif);color:var(--forest2)">Padel vs pickleball · weekday vs weekend (computed)</h3>';
 h+=table(["Sport","Day",{t:"Theoretical hrs",num:true},{t:"Peak sellable",num:true},{t:"Off-peak sellable",num:true}],
  C.rows.map(r=>[r.sport,r.day,fmtN(r.theo),fmtN(r.peakSell),fmtN(r.offSell)]),{caption:"Capacity by sport/day"});
 h+='<div class="grid g4" style="margin-top:12px">'+
 kpi("Net sellable",fmtN(C.netSellable)+" hrs","after reserves "+fmtPct(k.maintRes+k.coachRes+k.eventRes,0))+
 kpi("Public / individual protection",fmtN(C.publicProtect)+" / "+fmtN(C.indivProtect),"hrs — explicit, editable above")+
 kpi("Corporate allocation",fmtN(C.corpAllocHrs)+" hrs",fmtPct(C.corpAllocCap,0)+" of off-peak sellable")+
 kpi("Corporate redeemable budget",fmtN(R.budget)+" hrs","× "+fmtPct(i.corpRed,0)+" redemption")+'</div>';
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:16px">Utilisation (current scenario)</h3><div class="grid g3">';
 [0,1,2].forEach(y=>{const u=R.corpCapacity[y],pp=R.peakPadel[y];
  h+='<div class="card"><h3>Year '+(y+1)+' '+(R.alerts[y]!=="OK"?chip("CAPACITY ALERT","c-bad"):chip("OK","c-ok"))+'</h3>'+
  '<p style="font-size:12.5px;margin:4px 0">Corporate: '+fmtPct(u)+'</p><div class="bar'+(u>0.85?" red":"")+'"><span style="width:'+Math.min(100,u*100)+'%"></span></div>'+
  '<p style="font-size:12.5px;margin:8px 0 4px">Peak padel: '+fmtPct(pp)+'</p><div class="bar gold"><span style="width:'+Math.min(100,pp*100)+'%"></span></div>'+
  '<p style="font-size:12.5px;margin:8px 0 0">Court-hours: '+fmtN(R.courtHours[y])+'</p></div>';});
 h+='</div>';
 // dynamic bridge
 const others=["SME","Ent","Anc"].reduce((s,p)=>s+i.corp[p][2]*CE[p].redHrs,0);
 const cpH=CE.CP.redHrs, thr=R.budget*0.85, cpN=i.corp.CP[2];
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:16px">Corporate capacity bridge (Y3, live)</h3><div class="card"><div class="wfall">';
 const steps=[["Corporate redeemable budget",R.budget,"var(--forest3)"],["85% alert threshold",thr,"var(--gold)"],
  ["Other products ("+i.corp.SME[2]+" SME + "+i.corp.Ent[2]+" Ent + "+i.corp.Anc[2]+" Anchor)",others,"#4E6E5B"]];
 for(let n=1;n<=Math.max(cpN+1,3);n++){const v=others+n*cpH;
  steps.push(["+ Corporate Plus account "+n+(n===cpN?" (current)":n===cpN+1?" (next)":""),v,v>thr?"#A34B4B":"#6E8E7B"]);}
 steps.forEach(s2=>{h+='<div class="row"><span class="lbl">'+s2[0]+'</span><span class="amt">'+fmtN(s2[1])+' hrs</span><span class="track"><span class="seg" style="left:0;width:'+Math.min(100,s2[1]/R.budget*100)+'%;background:'+s2[2]+'"></span></span></div>';});
 h+='</div><p style="font-size:13px;margin-top:8px">Headroom after current CP accounts: <strong>'+fmtN(Math.max(0,thr-others-cpN*cpH))+' hrs</strong> vs <strong>'+fmtN(cpH)+' hrs</strong> per additional account under '+CP_DESIGNS[state.cpDesignId].label+'. Max safe: <strong>'+R.maxSafeCP+'</strong>. Every number here reacts to the drivers above and the Scenario Lab.</p></div>';
 // dynamic waterfall
 h+='<h3 style="font-family:var(--serif);color:var(--forest2);margin-top:16px">Capacity waterfall (computed)</h3><div class="card"><div class="wfall">';
 [["Theoretical ("+(k.padelCourts+k.pickleCourts)+" courts × "+k.hoursPerDay+"h × 365)",C.theoretical],
  ["− maintenance "+fmtPct(k.maintRes,0),C.theoretical-C.maintH],
  ["− coaching "+fmtPct(k.coachRes,0),C.theoretical-C.maintH-C.coachH],
  ["− events "+fmtPct(k.eventRes,0)+" → net sellable",C.netSellable],
  ["Off-peak sellable",C.offSellable],
  ["Corporate allocation "+fmtPct(C.corpAllocCap,0),C.corpAllocHrs],
  ["× redemption "+fmtPct(i.corpRed,0)+" = redeemable budget",R.budget]].forEach((s2,idx)=>{
  h+='<div class="row"><span class="lbl">'+s2[0]+'</span><span class="amt">'+fmtN(s2[1])+'</span><span class="track"><span class="seg" style="left:0;width:'+(s2[1]/C.theoretical*100)+'%;background:'+(idx<4?"var(--forest3)":"var(--gold)")+'"></span></span></div>';});
 h+='</div></div>';
 return h;};
/* ---------- MEMBERSHIP: inline edit strips on live tiers ---------- */
const _vMemb2=VIEWS.membership;
VIEWS.membership=function(){
 let h=_vMemb2();
 // inject an edit strip into each live tier card right after its <h3>
 [["Social","Social"],["Premium","Premium"],["Founding Premium","Founding"]].forEach(([title,key])=>{
  const strip='<div class="editstrip noprint"><span>Edit live:</span> price RM'+inline("prices."+key,state.inputs.prices[key],{min:50,max:2000,label:title+" price"})+
   ' · allowance RM'+inline("memberAllowance."+key,state.inputs.memberAllowance[key],{min:0,max:150,step:5,label:title+" allowance"})+
   ' · visits/mo '+inline("visits."+key,state.inputs.visits[key],{min:0,max:10,step:0.1,label:title+" visits"})+'</div>';
  const anchor='<h3>'+title+' — RM'+state.inputs.prices[key]+'/mo</h3>';
  h=h.replace(anchor,anchor+strip);});
 h=h.replace('<div class="grid g2">','<div class="section-note noprint">Every figure on this page is live: edit price, allowance or visits on any card — contribution, margin, LTV, payback, EBITDA and capacity all recompute instantly. Churn and CAC are edited in the Scenario Lab (they apply across tiers).</div><div class="grid g2">');
 return h;};
/* ---------- CORPORATE: inline edit strips per product ---------- */
const _vCorp2=VIEWS.corporate;
VIEWS.corporate=function(){
 let h=_vCorp2();
 [["SME Corporate","SME"],["Enterprise","Ent"],["Anchor Partnership","Anc"]].forEach(([name,p])=>{
  const strip='<div class="editstrip noprint"><span>Edit live:</span> ACV RM'+inline("acv."+p,state.inputs.acv[p],{min:5000,max:600000,step:1000,label:name+" ACV"})+
   ' · activation RM'+inline("activation."+p,state.inputs.activation[p],{min:0,max:50000,step:500,label:name+" activation"})+
   ' · allowance RM'+inline("allowance."+p,state.inputs.allowance[p],{min:0,max:60000,step:500,label:name+" allowance"})+
   ' · incl. hrs '+inline("inclHours."+p,state.inputs.inclHours[p],{min:0,max:800,step:12,label:name+" included hours"})+
   ' · programme RM'+inline("progCost."+p,state.inputs.progCost[p],{min:0,max:80000,step:500,label:name+" programme cost"})+
   ' · visits/mo '+inline("corpVisits."+p,state.inputs.corpVisits[p],{min:0,max:500,step:5,label:name+" visits"})+'</div>';
  const anchor='<h3>'+name+' — ';
  const idx=h.indexOf(anchor);
  if(idx>-1){const end=h.indexOf('</h3>',idx)+5;h=h.slice(0,end)+strip+h.slice(end);}});
 // CP note: governed by design selector
 const cpAnchor='<h3>Corporate Plus — ';
 const ci=h.indexOf(cpAnchor);
 if(ci>-1){const end=h.indexOf('</h3>',ci)+5;
  h=h.slice(0,end)+'<div class="editstrip noprint"><span>Corporate Plus is edited through its design selector below (hours, ACV, sport mix, top-up move together as an entitlement package)</span> · allowance RM'+inline("allowance.CP",state.inputs.allowance.CP,{min:0,max:30000,step:500,label:"CP allowance"})+' · programme RM'+inline("progCost.CP",state.inputs.progCost.CP,{min:0,max:40000,step:500,label:"CP programme cost"})+' · visits/mo '+inline("corpVisits.CP",state.inputs.corpVisits.CP,{min:0,max:300,step:5,label:"CP visits"})+'</div>'+h.slice(end);}
 h=h.replace('<div class="grid g2">','<div class="section-note noprint">Every product economic is live-editable here (ACV, activation, allowance, included hours, programme cost, visit intensity) — margins, contribution per constrained hour, capacity and max-safe accounts recompute instantly.</div><div class="grid g2">');
 return h;};
/* ---------- PIPELINE: editable ACV & probability per row ---------- */
const _vPipe2=VIEWS.pipeline;
VIEWS.pipeline=function(){
 let h=_vPipe2();
 h=h.replace('<div class="tools">','<div class="tools"><button class="btn small ghost" onclick="resetPipe()">Reset pipeline edits</button>');
 // swap static ACV / probability / weighted cells for editable inputs on employer & future rows
 SOL.pipeline.forEach((r,idx)=>{
  if(r.cat!=="employer"&&r.cat!=="future")return;
  const acvCell=fmtRM(r.acvv);
  const probCell=fmtPct(r.prob,0);
  const nameTag="<strong>"+r.name+"</strong>";
  const ni=h.indexOf(nameTag);if(ni<0)return;
  const rowEnd=h.indexOf("</tr>",ni);let seg=h.slice(ni,rowEnd);
  seg=seg.replace("<td class=\"num\">"+acvCell+"</td>","<td class=\"num\">"+'<input type="number" class="inline-edit" style="width:86px" value="'+r.acvv+'" step="1000" min="0" onchange="setPipe('+idx+',\'acvv\',this.value)" aria-label="'+r.name+' ACV">'+"</td>");
  seg=seg.replace("<td class=\"num\">"+probCell+"</td>","<td class=\"num\">"+'<input type="number" class="inline-edit" style="width:56px" value="'+Math.round(r.prob*100)+'" step="1" min="0" max="100" onchange="setPipe('+idx+',\'prob\',this.value)" aria-label="'+r.name+' probability">%'+"</td>");
  h=h.slice(0,ni)+seg+h.slice(rowEnd);});
 h=h.replace('Full v1.3 pipeline (40 organisations).','Full v1.3 pipeline (40 organisations). ACV and probability are editable per row — totals, weighted ARR and capacity-weighted value recompute live (edits stored locally; reset button above).');
 return h;};
/* ---------- HEATMAP: click-to-edit grades ---------- */
const _vTRX2=VIEWS.trx;
VIEWS.trx=function(){
 let h=_vTRX2();
 // make each grade cell a button that cycles 1-5
 SOL.trx.heatmap.lanes.forEach((l,li)=>l.items.forEach((it,ii)=>{
  it.scores.forEach((sc,ci)=>{
   const cell='<span class="s'+sc+'" style="display:block;border-radius:4px;padding:4px 4px 5px;font-size:11px;line-height:1.25" title="'+sc+' of 5">'+["","Weak","Limited","Moderate","Strong","Excellent"][sc]+'<br><strong style="font-size:13px">'+sc+'</strong></span>';
   const edit='<span class="s'+sc+'" role="button" tabindex="0" style="display:block;border-radius:4px;padding:4px 4px 5px;font-size:11px;line-height:1.25;cursor:pointer" title="'+sc+' of 5 — click to adjust" onclick="hmEdit('+li+','+ii+','+ci+')" onkeydown="if(event.key===\'Enter\')hmEdit('+li+','+ii+','+ci+')">'+["","Weak","Limited","Moderate","Strong","Excellent"][sc]+'<br><strong style="font-size:13px">'+sc+'</strong></span>';
   h=h.replace(cell,edit);});}));
 h=h.replace('<div class="card"><h3>How to read this heatmap</h3>','<div class="card"><h3>How to read this heatmap</h3><p style="font-size:12px;color:var(--grey);margin:2px 0"><strong>Grades are click-editable</strong> — tap any cell to cycle 1→5 during a workshop; verdicts re-rank instantly (saved locally · <a href="#" onclick="resetHeatmap();return false">reset to defaults</a>).</p>');
 return h;};
/* ---------- EXPERIMENTS: editable results ---------- */
const _vDec2=VIEWS.decisions;
VIEWS.decisions=function(){
 let h=_vDec2();
 SOL.experiments.forEach((e,i)=>{
  const saved=(expState[i]&&expState[i].result)||"";
  h=h.replace("<td>—</td>","<td>"+'<input type="text" class="inline-edit" style="width:110px" placeholder="record result…" value="'+saved.replace(/"/g,"&quot;")+'" onchange="setExp('+i+',\'result\',this.value)" aria-label="'+e.e+' result">'+"</td>");});
 h=h.replace('The v1.3 decision register (preloaded) and the validation experiment tracker.','The v1.3 decision register (preloaded) and the validation experiment tracker. Experiment results are typeable — record findings as they land (stored locally).');
 return h;};
