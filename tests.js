/* v2 test suite: fixture parity, sensitivity, control coverage, reconciliations, import validation */
const SOL=require("./assets/data.js"), C=require("./assets/calc.js"), fs=require("fs");
C.init(SOL);
const FX=JSON.parse(fs.readFileSync("workbook_fixture.json","utf8"));
let results=[],fails=0;
const t=(group,name,pass,detail)=>{results.push({group,name,pass:!!pass,detail:detail||""});if(!pass)fails++;};
const near=(a,b,tol)=>Math.abs(a-b)<=tol;
const reg=()=>{const b=C.base();b.corpChurn=0;b.corpExpansion=0;return b;};
/* 1 — fixture parity (regression mode) */
const R0=C.engine(reg()), Rd=C.engine(C.base());
for(const row of FX.rows){
  let got;
  switch(row.metric){
    case "Recognised revenue Y1-Y3":got=R0.recognised;break;
    case "Membership exit ARR":got=R0.membExitARR;break;
    case "Corporate exit ARR":got=R0.corpExitARR;break;
    case "EBITDA (provisional)":got=R0.ebitda;break;
    case "Break-even month":got=R0.breakEven;break;
    case "Peak funding":got=R0.peakFunding;break;
    case "Corporate capacity utilisation":got=R0.corpCapacity;break;
    case "Peak-padel utilisation":got=R0.peakPadel;break;
    case "Founding cohort":got=R0.foundingCohort;break;
    case "Weighted near-term pipeline":got=SOL.pipeline.filter(e=>e.cat==="employer").reduce((s,e)=>s+e.weighted,0);break;
    case "Tier contributions at base prices":{const M=C.membershipEcon(C.base());got=[M.Social.contribution,M.Premium.contribution,M.Founding.contribution];break;}
    case "Corporate margins":{const E=C.corpEcon(C.base());got=[E.SME.margin,E.CP.margin,E.Ent.margin,E.Anc.margin];break;}
  }
  const exp=row.supersededBy?row.correctedExpected:row.expected;
  const arr=Array.isArray(exp)?exp:[exp], g=Array.isArray(got)?got:[got];
  const ok=arr.every((w,i)=>near(g[i],w,row.tol));
  t("Base parity",row.metric+" ["+row.sheet+"!"+row.cell+"]"+(row.supersededBy?" (corrected per "+row.supersededBy+")":""),ok,
    ok?"":"got "+g.map(x=>Math.round(x*1000)/1000).join(",")+" want "+arr.join(","));}
/* 2 — sensitivity tests (direction + magnitude sanity) */
function run(mut){const b=C.base();mut(b);return C.engine(b);}
const B=Rd;
t("Sensitivity","Social +10% raises recognised & contribution",(()=>{const r=run(b=>b.prices.Social=218);return r.recognised[0]>B.recognised[0]&&r.contribution[0]>B.contribution[0]&&r.membExitARR[0]>B.membExitARR[0];})());
t("Sensitivity","Premium −10% lowers LTV & EBITDA",(()=>{const r=run(b=>b.prices.Premium=385);return r.ltv.Premium<B.ltv.Premium&&r.ebitda[0]<B.ebitda[0];})());
t("Sensitivity","Founding price change flows to discount cost",(()=>{const r=run(b=>b.prices.Founding=328);return near(r.foundingDiscountCost[0],80*(428-328)*12,1)&&r.recognised[0]>B.recognised[0];})());
t("Sensitivity","Churn 15% > 22% > 30% on Y3 members & LTV",(()=>{const a=run(b=>b.churn=0.15),c=run(b=>b.churn=0.30);
  return a.foundingCohort[2]>B.foundingCohort[2]&&c.foundingCohort[2]<B.foundingCohort[2]&&a.ltv.Premium>B.ltv.Premium&&c.ltv.Premium<B.ltv.Premium;})());
t("Sensitivity","CAC 250/500/900 affects payback & funding only",(()=>{const a=run(b=>b.cac=250),c=run(b=>b.cac=900);
  return a.payback.Premium<B.payback.Premium&&c.payback.Premium>B.payback.Premium&&a.peakFunding>B.peakFunding&&c.peakFunding<B.peakFunding&&near(a.recognised[0],B.recognised[0],1);})());
t("Sensitivity","Corporate churn 8/12/18% affects recognised & new-ARR need",(()=>{const a=run(b=>b.corpChurn=0.08),c=run(b=>b.corpChurn=0.18);
  return a.corpRecognised[1]>B.corpRecognised[1]&&c.corpRecognised[1]<B.corpRecognised[1]&&c.mv.SME[1].replNew>a.mv.SME[1].replNew;})());
t("Sensitivity","Corporate expansion 3/5/8% affects exit ARR",(()=>{const a=run(b=>b.corpExpansion=0.03),c=run(b=>b.corpExpansion=0.08);
  return a.corpExitARR[1]<B.corpExitARR[1]&&c.corpExitARR[1]>B.corpExitARR[1];})());
t("Sensitivity","Fixed costs L/B/H move EBITDA & break-even",(()=>{const a=run(b=>b.fixedMonthly=212000),c=run(b=>b.fixedMonthly=331000);
  return a.ebitda[0]>B.ebitda[0]&&c.ebitda[0]<B.ebitda[0]&&(a.breakEven||99)<=(B.breakEven||99)&&(c.breakEven||99)>=(B.breakEven||99);})());
t("Sensitivity","CP current vs v2 changes capacity & contribution/hr",(()=>{
  const v2=run(b=>{b.cpDesign={hours:96,acvv:72000,padel:0.25,red:0.65,topupShare:0.2};});
  return v2.CE.CP.redHrs<B.CE.CP.redHrs&&v2.contribPerHr.CP>B.contribPerHr.CP&&v2.maxSafeCP>=3&&v2.sportSplit[2].corpPadel<B.sportSplit[2].corpPadel;})());
t("Sensitivity","CP at 2/3/4 accounts escalates utilisation & alerts",(()=>{
  const c3=run(b=>b.corp.CP=[1,2,3]),c4=run(b=>b.corp.CP=[1,3,4]);
  return near(B.corpCapacity[2],0.8354,0.001)&&c3.corpCapacity[2]>0.85&&c3.alerts[2]==="CAPACITY ALERT"&&c4.corpCapacity[2]>c3.corpCapacity[2];})());
t("Sensitivity","Padel share 25/40/55% moves peak-padel & court blend",(()=>{const a=run(b=>b.padelShare=0.25),c=run(b=>b.padelShare=0.55);
  return a.peakPadel[2]<B.peakPadel[2]&&c.peakPadel[2]>B.peakPadel[2]&&c.recognised[0]>a.recognised[0];})());
t("Sensitivity","Off-peak share 60/68/75% moves peak exposure",(()=>{const a=run(b=>b.offpeakShare=0.60),c=run(b=>b.offpeakShare=0.75);
  return a.peakPadel[2]>B.peakPadel[2]&&c.peakPadel[2]<B.peakPadel[2];})());
t("Sensitivity","Corporate redemption L/B/H moves capacity & cost",(()=>{const a=run(b=>b.corpRed=0.55),c=run(b=>b.corpRed=0.75);
  return a.corpCapacity[2]<c.corpCapacity[2]&&near(B.corpCapacity[2],0.8354,0.001);})());
t("Sensitivity","Partner share 12/15/18% moves recognised",(()=>{const a=run(b=>b.partnerShare=0.12),c=run(b=>b.partnerShare=0.18);
  return a.recognised[0]<B.recognised[0]&&c.recognised[0]>B.recognised[0];})());
t("Sensitivity","Court discount OFF vs 10/15% lowers court revenue",(()=>{const a=run(b=>b.courtDiscount=0.10),c=run(b=>b.courtDiscount=0.15);
  return a.recognised[0]<B.recognised[0]&&c.recognised[0]<a.recognised[0];})());
t("Sensitivity","Founding tranche 0 vs 20 flows to members/ARR/discount",(()=>{const r=run(b=>b.foundingTranches=[20,0]);
  return near(r.foundingCohort[1],B.foundingCohort[1]+20,0.01)&&r.membExitARR[1]>B.membExitARR[1]&&r.foundingDiscountCost[1]>B.foundingDiscountCost[1];})());
/* 3 — scenario-control coverage: every UI control -> engine input -> output change */
const controls=[
 ["Social price","prices.Social",b=>b.prices.Social=250,["recognised","membExitARR","contribution"]],
 ["Premium price","prices.Premium",b=>b.prices.Premium=500,["recognised","ltv"]],
 ["Founding price","prices.Founding",b=>b.prices.Founding=320,["recognised","foundingDiscountCost"]],
 ["Member targets Social","memberTargets.Social",b=>b.memberTargets.Social=[500,600,700],["members","recognised"]],
 ["Member targets Premium","memberTargets.Premium",b=>b.memberTargets.Premium=[400,500,600],["members","recognised"]],
 ["Founding request","foundingRequest",b=>b.foundingRequest=60,["foundingCohort","membExitARR"]],
 ["Founding tranches","foundingTranches",b=>b.foundingTranches=[10,10],["foundingCohort","membExitARR"]],
 ["Individual churn","churn",b=>b.churn=0.28,["ltv","members","ebitda"]],
 ["CAC","cac",b=>b.cac=800,["payback","peakFunding"]],
 ["Corporate churn","corpChurn",b=>b.corpChurn=0.2,["corpRecognised","mv"]],
 ["Corporate expansion","corpExpansion",b=>b.corpExpansion=0.09,["corpExitARR"]],
 ["SME accounts","corp.SME",b=>b.corp.SME=[8,11,14],["corpExitARR","corpCapacity"]],
 ["CP accounts","corp.CP",b=>b.corp.CP=[2,2,2],["corpExitARR","corpCapacity"]],
 ["Enterprise accounts","corp.Ent",b=>b.corp.Ent=[3,4,5],["corpExitARR","corpCapacity"]],
 ["Anchor accounts","corp.Anc",b=>b.corp.Anc=[1,2,3],["corpExitARR","corpCapacity"]],
 ["SME ACV","acv.SME",b=>b.acv.SME=40000,["corpExitARR"]],
 ["Enterprise ACV","acv.Ent",b=>b.acv.Ent=160000,["corpExitARR"]],
 ["Anchor ACV","acv.Anc",b=>b.acv.Anc=260000,["corpExitARR"]],
 ["CP design","cpDesign",b=>b.cpDesign={hours:96,acvv:72000,padel:0.25,red:0.65,topupShare:0.2},["corpCapacity","contribPerHr","maxSafeCP"]],
 ["Visit multiplier","visitMult",b=>b.visitMult=1.5,["recognised"]],
 ["Corporate redemption","corpRed",b=>b.corpRed=0.75,["corpCapacity"]],
 ["Partner share","partnerShare",b=>b.partnerShare=0.18,["recognised"]],
 ["Dining attach","attach.dinRate",b=>b.attach.dinRate=0.52,["recognised"]],
 ["Recovery attach","attach.recRate",b=>b.attach.recRate=0.32,["recognised"]],
 ["Padel share","padelShare",b=>b.padelShare=0.55,["peakPadel","recognised"]],
 ["Off-peak share","offpeakShare",b=>b.offpeakShare=0.60,["peakPadel"]],
 ["Fixed costs","fixedMonthly",b=>b.fixedMonthly=300000,["ebitda","breakEven","peakFunding"]],
 ["Court discount","courtDiscount",b=>b.courtDiscount=0.10,["recognised"]],
 ["Corp visits SME","corpVisits.SME",b=>b.corpVisits.SME=50,["recognised"]],
 ["Corp visits CP","corpVisits.CP",b=>b.corpVisits.CP=90,["recognised"]],
 ["Corp visits Ent","corpVisits.Ent",b=>b.corpVisits.Ent=150,["recognised"]],
 ["Corp visits Anchor","corpVisits.Anc",b=>b.corpVisits.Anc=240,["recognised"]],
 ["Recovery spend","attach.recSpend",b=>b.attach.recSpend=45,["recognised"]],
 ["Dining spend","attach.dinSpend",b=>b.attach.dinSpend=55,["recognised"]],
 ["Court-visit share","courtShare",b=>b.courtShare=0.65,["recognised","peakPadel"]],
 ["Players per court","playersPerCourt",b=>b.playersPerCourt=3,["recognised","peakPadel"]],
 ["Corporate peak share","corpPeakShare",b=>b.corpPeakShare=0.15,["recognised","peakPadel"]],
 ["Social allowance","memberAllowance.Social",b=>b.memberAllowance.Social=40,["contribution","ltv"]],
 ["Premium allowance","memberAllowance.Premium",b=>b.memberAllowance.Premium=80,["contribution","ltv"]],
 ["Membership service ratio","ratios.membService",b=>b.ratios.membService=0.2,["contribution","ltv"]],
 ["Points cost ratio","ratios.points",b=>b.ratios.points=0.04,["contribution"]],
 ["Allowance redemption","ratios.allowRed",b=>b.ratios.allowRed=0.95,["contribution"]],
 ["Court opex ratio","ratios.courtOpex",b=>b.ratios.courtOpex=0.45,["contribution"]],
 ["Corporate service ratio","ratios.corpService",b=>b.ratios.corpService=0.25,["contribution","contribPerHr"]],
 ["Sales ratio","ratios.sales",b=>b.ratios.sales=0.12,["contribution","contribPerHr"]],
 ["Account mgmt ratio","ratios.am",b=>b.ratios.am=0.1,["contribution","contribPerHr"]]];
const flat=o=>JSON.stringify(o);
for(const [name,input,mut,outs] of controls){
  const r=run(mut);
  const changed=outs.filter(k=>flat(r[k])!==flat(B[k]));
  t("Control coverage",name+" → "+input,changed.length===outs.length,"changed: "+changed.join(",")+(changed.length!==outs.length?" | MISSING: "+outs.filter(k=>!changed.includes(k)).join(","):""));}
/* 4 — reconciliations */
const d=Rd;
t("Reconciliation","Corporate movement identity (renewed+growth+repl=closing, all products/years)",
 ["SME","CP","Ent","Anc"].every(p=>[0,1,2].every(y=>near(d.mv[p][y].renewed+d.mv[p][y].growthNew+d.mv[p][y].replNew,d.mv[p][y].close,0.001))));
t("Reconciliation","ARR bridge (renewal+expansion+new−? = exit)",["SME","CP","Ent","Anc"].every(p=>[0,1,2].every(y=>{const b=d.mv[p][y];
 return near(b.renewalARR+b.expansionARR+(b.growthNew+b.replNew)*d.CE[p].acv,b.exitARR,1);})));
t("Reconciliation","Monthly-to-annual (recognised Y1 = Σ months 1-12)",near(d.recognised[0],d.monthly.rev.slice(1,13).reduce((a,b)=>a+b,0),1));
t("Reconciliation","Recognised < exit ARR in growth year (Y1)",d.recognised[0]<d.exitARR[0]);
t("Reconciliation","Padel+pickleball = corporate redeemed hours (Y3)",near(d.sportSplit[2].corpPadel+d.sportSplit[2].corpPickle,["SME","CP","Ent","Anc"].reduce((s,p)=>s+C.base().corp[p][2]*d.CE[p].redHrs,0),0.5));
t("Reconciliation","Peak+off-peak = member court hours (Y3)",near(d.daypart[2].memPeak+d.daypart[2].memOff,d.sportSplit[2].memPadel+d.sportSplit[2].memPickle,0.5));
t("Reconciliation","Product capacity sums to utilisation numerator",near(["SME","CP","Ent","Anc"].reduce((s,p)=>s+C.base().corp[p][2]*d.CE[p].redHrs,0)/d.budget,d.corpCapacity[2],0.0001));
t("Reconciliation","Founding movement (Y2 = Y1×(1−churn)+tranche)",near(d.foundingCohort[1],d.foundingCohort[0]*(1-C.base().churn)+0,0.01));
t("Reconciliation","Cash: cumulative(36) = Σ net cash",near(d.monthly.cum[36],d.monthly.cash.slice(1).reduce((a,b)=>a+b,0),1));
t("Reconciliation","Capacity alert fires at breach and names constraint",(()=>{const r=run(b=>b.corp.CP=[1,2,3]);
 return r.alerts[2]==="CAPACITY ALERT"&&r.alertDetail[2].why.includes("85%");})());
t("Reconciliation","No silent breach in High preset",(()=>{const b=C.base();b.corp={SME:[10,15,20],CP:[2,3,4],Ent:[4,6,8],Anc:[2,3,4]};b.corpRed=0.75;
 const r=C.engine(b);return r.corpCapacity[2]>0.85?r.alerts[2]==="CAPACITY ALERT":true;})());
/* 5 — JSON import validation */
function validateScenario(p){
  const errs=[];
  if(!p||typeof p!=="object")return ["not an object"];
  if(!p.inputs||typeof p.inputs!=="object")errs.push("missing inputs");
  else{const i=p.inputs;
    for(const k of ["churn","cac","fixedMonthly","partnerShare","padelShare","offpeakShare"])
      if(typeof i[k]!=="number"||isNaN(i[k]))errs.push("missing/invalid "+k);
    if(i.churn<0.01||i.churn>0.6)errs.push("churn outside safe range 1–60%");
    if(i.cac<0||i.cac>5000)errs.push("cac outside safe range");
    if(i.fixedMonthly<0)errs.push("negative fixed costs");
    for(const t of ["Social","Premium"]){
      if(!i.memberTargets||!Array.isArray(i.memberTargets[t])||i.memberTargets[t].length!==3||i.memberTargets[t].some(x=>typeof x!=="number"||x<0))errs.push("malformed memberTargets."+t);}
    if(!i.corp)errs.push("missing corp");
    else for(const p2 of ["SME","CP","Ent","Anc"]){
      if(!Array.isArray(i.corp[p2])||i.corp[p2].length!==3||i.corp[p2].some(x=>typeof x!=="number"||x<0||x>200))errs.push("malformed corp."+p2);}
    if(!i.prices||["Social","Premium","Founding"].some(t=>typeof i.prices[t]!=="number"||i.prices[t]<50||i.prices[t]>2000))errs.push("prices missing or outside safe range");
    if(i.cpDesign&&(typeof i.cpDesign.hours!=="number"||i.cpDesign.hours<0||i.cpDesign.hours>500))errs.push("invalid cpDesign.hours");}
  if(p.cpDesignId&&!["A","v2","B","C","E"].includes(p.cpDesignId))errs.push("unsupported cpDesignId");
  return errs;}
module.exports={validateScenario};
t("Import validation","valid Base scenario passes",validateScenario({inputs:C.base(),cpDesignId:"A"}).length===0);
t("Import validation","missing fields rejected",validateScenario({inputs:{}}).length>0);
t("Import validation","wrong types rejected",validateScenario({inputs:Object.assign(C.base(),{churn:"a lot"})}).length>0);
t("Import validation","negative values rejected",validateScenario({inputs:Object.assign(C.base(),{fixedMonthly:-5})}).length>0);
t("Import validation","unsupported product id rejected",validateScenario({inputs:C.base(),cpDesignId:"Z"}).length>0);
t("Import validation","out-of-range price rejected",(()=>{const b=C.base();b.prices.Social=5;return validateScenario({inputs:b}).length>0;})());
t("Import validation","malformed array rejected",(()=>{const b=C.base();b.corp.SME=[1];return validateScenario({inputs:b}).length>0;})());
/* 6 — fuzz stress: 200 random valid scenarios must stay finite, reconciled and alert-consistent */
let fuzzFails=0;const rnd=(a,b)=>a+Math.random()*(b-a);
for(let i=0;i<200;i++){
  const b=C.base();
  b.churn=rnd(0.05,0.45);b.cac=rnd(50,1500);b.fixedMonthly=rnd(120000,500000);
  b.corpChurn=rnd(0,0.3);b.corpExpansion=rnd(0,0.12);b.partnerShare=rnd(0.08,0.25);
  b.padelShare=rnd(0.15,0.6);b.offpeakShare=rnd(0.45,0.9);b.corpRed=rnd(0.4,0.85);
  b.courtShare=rnd(0.3,0.8);b.playersPerCourt=Math.round(rnd(2,5));b.corpPeakShare=rnd(0,0.2);
  b.visitMult=rnd(0.6,1.8);b.courtDiscount=[0,0.1,0.15][Math.floor(rnd(0,3))];
  b.prices={Social:Math.round(rnd(100,350)),Premium:Math.round(rnd(300,700)),Founding:Math.round(rnd(180,420))};
  b.memberAllowance={Social:Math.round(rnd(0,60)),Premium:Math.round(rnd(0,90)),Founding:Math.round(rnd(0,90))};
  b.memberTargets={Social:[0,1,2].map(y=>Math.round(rnd(100,900))),Premium:[0,1,2].map(y=>Math.round(rnd(80,900)))};
  b.foundingRequest=Math.round(rnd(0,150));b.foundingTranches=[Math.round(rnd(0,30)),Math.round(rnd(0,30))];
  b.corp={SME:[0,1,2].map(()=>Math.round(rnd(0,25))),CP:[0,1,2].map(()=>Math.round(rnd(0,6))),Ent:[0,1,2].map(()=>Math.round(rnd(0,10))),Anc:[0,1,2].map(()=>Math.round(rnd(0,5)))};
  if(Math.random()<0.3)b.cpDesign={hours:Math.round(rnd(0,200)),acvv:Math.round(rnd(40000,100000)),padel:rnd(0.1,0.6),red:rnd(0.4,0.8),topupShare:rnd(0,0.3)};
  try{const r=C.engine(b);
    const nums=[...r.recognised,...r.ebitda,...r.exitARR,...r.corpCapacity,...r.peakPadel,r.peakFunding,r.ltv.Premium];
    if(nums.some(x=>!isFinite(x))){fuzzFails++;continue;}
    if(r.recognised.some((x,y)=>x>=r.exitARR[y]+1&&y===0&&b.corpChurn===0)){fuzzFails++;continue;}
    for(let y=0;y<3;y++){if(r.corpCapacity[y]>0.85&&r.alerts[y]!=="CAPACITY ALERT"){fuzzFails++;break;}}
    if(r.foundingCohort[0]>80.001)fuzzFails++;
  }catch(e){fuzzFails++;}}
t("Fuzz stress","200 randomised scenarios: finite outputs, alerts never suppressed, Founding cap held",fuzzFails===0,fuzzFails+" failures");
/* report */
const byGroup={};results.forEach(r=>{byGroup[r.group]=byGroup[r.group]||[0,0];byGroup[r.group][r.pass?0:1]++;});
console.log("==== v2 TEST SUITE ====");
for(const g in byGroup)console.log(g.padEnd(20),"PASS "+byGroup[g][0],byGroup[g][1]?("FAIL "+byGroup[g][1]):"");
results.filter(r=>!r.pass).forEach(r=>console.log("  FAIL ["+r.group+"] "+r.name+" — "+r.detail));
console.log("TOTAL:",results.length,"tests,",fails,"failures");
fs.writeFileSync("test_results.json",JSON.stringify({results,summary:byGroup,corrected:{ebitda:{before:[-1764015,-55628,749202],after:R0.ebitda.map(Math.round),cause:"CR-6 activation-fee contribution at signing (one-time) instead of spread"},defaultMode:{recognised:Rd.recognised.map(Math.round),corpExit:Rd.corpExitARR.map(Math.round),note:"corpChurn 12% + expansion 5% now flow into recognised revenue and exit ARR (CR-2)"}}},null,1));
process.exit(fails?1:0);
