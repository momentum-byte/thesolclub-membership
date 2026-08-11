/* ============ Sol Club engine v2 — dynamic economics, real corporate movements, product-specific CP designs ============ */
/* Corrections CR-1..CR-5 vs v1 engine; corpChurn=0 & corpExpansion=0 reproduces v1.3 workbook exactly (regression mode). */
(function(root){
let SOLDATA=null;
function init(d){SOLDATA=d;}
function base(){return JSON.parse(JSON.stringify(SOLDATA.baseInputs));}
/* CR-1: dynamic membership economics — contribution recomputed from prices with all price-linked ratios */
function capacityModel(inp){
  const k=inp.capacity||{padelCourts:3,pickleCourts:6,hoursPerDay:17,weekdayPeakH:5,weekendPeakH:12,weekdays:261,weekends:104,maintRes:0.08,coachRes:0.12,eventRes:0.06,publicProtect:0.20,indivProtect:0.30,corpAllocCap:0.15};
  const resv=1-(k.maintRes+k.coachRes+k.eventRes);
  const rows=[];
  for(const [sport,courts] of [["Padel",k.padelCourts],["Pickleball",k.pickleCourts]]){
    for(const [day,days,pk] of [["Weekday",k.weekdays,k.weekdayPeakH],["Weekend",k.weekends,k.weekendPeakH]]){
      const theo=courts*days*k.hoursPerDay, peakTheo=courts*days*pk;
      rows.push({sport,day,theo,peakSell:peakTheo*resv,offSell:(theo-peakTheo)*resv,netSell:theo*resv});}}
  const sum=f=>rows.reduce((s,r)=>s+f(r),0);
  const netSellable=sum(r=>r.netSell), offSellable=sum(r=>r.offSell), peakSellable=sum(r=>r.peakSell);
  const padelPeakSellable=rows.filter(r=>r.sport==="Padel").reduce((s,r)=>s+r.peakSell,0);
  return {rows,theoretical:sum(r=>r.theo),netSellable,offSellable,peakSellable,padelPeakSellable,
    maintH:sum(r=>r.theo)*k.maintRes,coachH:sum(r=>r.theo)*k.coachRes,eventH:sum(r=>r.theo)*k.eventRes,
    publicProtect:netSellable*k.publicProtect,indivProtect:netSellable*k.indivProtect,
    corpAllocHrs:offSellable*k.corpAllocCap,corpAllocCap:k.corpAllocCap};}
function membershipEcon(inp){
  const out={};
  for(const t of ["Social","Premium","Founding"]){
    const price=inp.prices[t];
    const allow=(inp.memberAllowance||{Social:20,Premium:40,Founding:40})[t];
    const I=price*12;
    const allowCost=allow*inp.ratios.allowRed*12;
    const svc=I*inp.ratios.membService;
    const pts=I*inp.ratios.points;
    const contrib=I-allowCost-svc-pts;
    out[t]={annualFee:I,allowCost,svc,pts,contribution:contrib,margin:contrib/I};}
  return out;}
/* CR-3: full corporate product economics incl. CP design pass-through + product-specific sport mix + top-up */
function corpEcon(inp){
  const d=inp.cpDesign||{hours:inp.inclHours.CP,acvv:inp.acv.CP,padel:inp.padelShare,red:inp.corpRed,topupShare:0};
  const out={};
  for(const p of ["SME","CP","Ent","Anc"]){
    const isCP=p==="CP";
    const acv=isCP?d.acvv:inp.acv[p];
    const hours=isCP?d.hours:inp.inclHours[p];
    const padel=isCP?(d.padel!=null?d.padel:inp.padelShare):inp.padelShare;
    const red=isCP?(d.red!=null?d.red:inp.corpRed):inp.corpRed;
    const topupShare=isCP?(d.topupShare||0):0;
    const costHr=(90*inp.ratios.courtOpex)*padel+(70*inp.ratios.courtOpex)*(1-padel);
    const N=inp.allowance[p]*inp.ratios.allowRed+hours*red*costHr+inp.progCost[p]
      +acv*(inp.ratios.corpService+inp.ratios.sales+inp.ratios.am);
    const topupH=hours*topupShare*red;                       // paid overage on engaged accounts
    const opBlend=90*padel+70*(1-padel);
    const topupRev=topupH*opBlend, topupCost=topupRev*inp.ratios.courtOpex;
    const contribution=acv+inp.activation[p]-N+topupRev-topupCost;
    out[p]={acv,hours,padel,red,topupShare,act:inp.activation[p],N,contribution,
      margin:contribution/(acv+inp.activation[p]),redHrs:hours*red,topupH,topupRev,
      padelHrs:hours*red*padel,pickleHrs:hours*red*(1-padel),
      revPerCommitted:hours?acv/hours:null,contribPerRedeemed:hours?contribution/(hours*red):null};}
  return out;}
/* base-grid proration factors for NEW accounts (contract-months of new adds ÷ 12×adds), from v1.3 phasing */
const PRORATE={SME:[29/72,21/36,21/36],CP:[8/12,9/12,0.5],Ent:[7/24,6/12,6/12],Anc:[2/12,0.5,5/12]};
function engine(inp){
  const M=membershipEcon(inp), CE=corpEcon(inp);
  const mc=inp.churn/12, F=Math.pow(1-mc,12);
  const solve=(K,O)=>Math.max(0,(K-O*F)*mc/(1-F));
  /* CR-5: Founding governance (cap 80, decline, tranches) */
  const cap=80;
  const f1=Math.min(cap,inp.foundingRequest);
  const f2=f1*(1-inp.churn)+(inp.foundingTranches[0]||0);
  const f3=f2*(1-inp.churn)+(inp.foundingTranches[1]||0);
  const targets={Social:inp.memberTargets.Social,Premium:inp.memberTargets.Premium,Founding:[f1,f2,f3]};
  const mem={Social:[0],Premium:[0],Founding:[0]},addsM=[0],a={};
  for(const t in targets)a[t]=[solve(targets[t][0],0),null,null];
  for(let m=1;m<=36;m++){let tot=0;
    for(const t in targets){
      if(m===13)a[t][1]=solve(targets[t][1],mem[t][12]);
      if(m===25)a[t][2]=solve(targets[t][2],mem[t][24]);
      const add=m<=12?a[t][0]:m<=24?a[t][1]:a[t][2];
      mem[t][m]=mem[t][m-1]*(1-mc)+add;tot+=add;}
    addsM[m]=tot;}
  /* CR-2: corporate movements per product per year */
  const mv={}; // movements
  for(const p of ["SME","CP","Ent","Anc"]){
    mv[p]=[];let prev=0;
    for(let y=0;y<3;y++){
      const close=inp.corp[p][y], open=prev;
      const churned=open*inp.corpChurn, renewed=open-churned;
      const growthNew=Math.max(0,close-open), replNew=Math.min(churned,close);
      const acv=CE[p].acv;
      const renewalARR=renewed*acv, expansionARR=renewalARR*inp.corpExpansion;
      const newARR=(growthNew+replNew)*acv, churnedARR=churned*acv;
      const exitARR=close*acv+expansionARR;                 // expansion uplifts renewals
      const recognised=renewalARR+expansionARR*0.5          // expansion lands mid-year
        +growthNew*acv*PRORATE[p][y]+replNew*acv*0.5;       // replacements sign mid-year
      const activation=(growthNew+replNew)*CE[p].act;
      mv[p].push({open,close,churned,renewed,growthNew,replNew,
        openingARR:open*acv,renewalARR,expansionARR,newARR,churnedARR,exitARR,recognised,activation});
      prev=close;}}
  const corpExitARR=[0,1,2].map(y=>["SME","CP","Ent","Anc"].reduce((s,p)=>s+mv[p][y].exitARR,0));
  const corpRecognised=[0,1,2].map(y=>["SME","CP","Ent","Anc"].reduce((s,p)=>s+mv[p][y].recognised,0));
  const corpActivation=[0,1,2].map(y=>["SME","CP","Ent","Anc"].reduce((s,p)=>s+mv[p][y].activation,0));
  const corpContribution=[0,1,2].map(y=>["SME","CP","Ent","Anc"].reduce((s,p)=>
    s+mv[p][y].recognised*(CE[p].contribution/(CE[p].acv+CE[p].act))+mv[p][y].activation*(CE[p].contribution/(CE[p].acv+CE[p].act)),0));
  /* CR-4: capacity — sport & daypart separated, product-specific mixes, top-ups outside corporate allocation */
  const yrs=[0,1,2].map(y=>{
    const soc=targets.Social[y],prem=targets.Premium[y],fnd=targets.Founding[y];
    const vis=(soc*inp.visits.Social+prem*inp.visits.Premium+fnd*inp.visits.Founding)*12;
    const Q=vis*inp.courtShare/inp.playersPerCourt;
    let R=0,Rpadel=0,corpPeak=0,corpPeakPadel=0,topupH=0,topupRev=0;
    for(const p of ["SME","CP","Ent","Anc"]){
      const c=inp.corp[p][y], red=c*CE[p].redHrs;
      R+=red;Rpadel+=c*CE[p].padelHrs;
      const pk=red*inp.corpPeakShare;
      corpPeak+=pk;corpPeakPadel+=pk*CE[p].padel;
      topupH+=c*CE[p].topupH;topupRev+=c*CE[p].topupRev;}
    const memPeak=Q*(1-inp.offpeakShare), memOff=Q*inp.offpeakShare;
    const T=memPeak+corpPeak;
    const opb=90*inp.padelShare+70*(1-inp.padelShare), pkb=140*inp.padelShare+110*(1-inp.padelShare);
    const V=(memPeak*pkb+memOff*opb)*(1-inp.courtDiscount)+corpPeak*pkb+topupRev;
    const O=(inp.corp.SME[y]*inp.corpVisits.SME+inp.corp.CP[y]*inp.corpVisits.CP+inp.corp.Ent[y]*inp.corpVisits.Ent+inp.corp.Anc[y]*inp.corpVisits.Anc)*12*inp.visitMult;
    const P=vis+O;
    const W=P*(inp.attach.recRate*inp.attach.recSpend+inp.attach.dinRate*inp.attach.dinSpend);
    const X=W*inp.partnerShare;
    const membExit=(soc*inp.prices.Social+prem*inp.prices.Premium+fnd*inp.prices.Founding)*12;
    const padelPeakHrs=memPeak*inp.padelShare+corpPeakPadel;
    return {vis,Q,R,Rpadel,Rpickle:R-Rpadel,corpPeak,T,V,O,P,W,X,membExit,topupH,topupRev,
      memPadel:Q*inp.padelShare,padelPeakHrs,
      courtHours:Q+R+corpPeak+topupH};});
  const CAP=capacityModel(inp);
  const budget=CAP.corpAllocHrs*inp.corpRed;
  const corpCapacity=yrs.map(s=>s.R/budget);
  const peakPadel=yrs.map(s=>s.padelPeakHrs/(CAP.padelPeakSellable||1));
  /* monthly phasing (members exact-hit; corporate movements phased) */
  const counts={SME:[0],CP:[0],Ent:[0],Anc:[0]};
  for(const p in counts){
    for(let y=0;y<3;y++){
      const m0=y*12, b=mv[p][y];
      // continuing renewals present from month 1 of year; growth adds follow base grid shape; replacements at month 6
      const baseGrid=SOLDATA.baseInputs.phasing[p];
      const baseY=[SOLDATA.baseInputs.corp[p][0],SOLDATA.baseInputs.corp[p][1],SOLDATA.baseInputs.corp[p][2]];
      const baseOpen=y===0?0:baseY[y-1], baseNew=Math.max(0,baseY[y]-baseOpen);
      for(let mm=1;mm<=12;mm++){
        const m=m0+mm;
        let cur=b.renewed;
        // growth: scale base grid new-adds within year
        let gridCum=0;
        for(let k=m0+1;k<=m;k++){const g=baseGrid[k];if(g!==undefined)gridCum=g;}
        const gridPrev=y===0?0:baseY[y-1];
        const gridNewSoFar=Math.max(0,(gridCum||gridPrev)-gridPrev);
        cur+= baseNew>0 ? b.growthNew*Math.min(1,gridNewSoFar/baseNew) : b.growthNew*Math.min(1,mm/12);
        if(mm>=7)cur+=b.replNew;
        counts[p][m]=cur;}}}
  const rate=(yrs[0].V+yrs[0].X)/((targets.Social[0]+targets.Premium[0]+targets.Founding[0])*12);
  const netratio=(yrs[0].V*(1-inp.ratios.courtOpex)+yrs[0].X-(corpExitARR[0]+yrs[0].V)*inp.ratios.points)/((yrs[0].V+yrs[0].X)||1);
  const rev=[0],con=[0],ebd=[0],cash=[0],cum=[0];
  for(let m=1;m<=36;m++){
    const y=m<=12?0:m<=24?1:2, mm=m-y*12;
    const membRev=mem.Social[m]*inp.prices.Social+mem.Premium[m]*inp.prices.Premium+mem.Founding[m]*inp.prices.Founding;
    let corpRev=0,af=0,corpCon=0;
    for(const p of ["SME","CP","Ent","Anc"]){
      const b=mv[p][y], cfac=CE[p].contribution/(CE[p].acv+CE[p].act);
      let mrev=counts[p][m]*CE[p].acv/12;
      if(mm>=7)mrev+=b.renewalARR*inp.corpExpansion/12*2*0.5;   // expansion: half-year uplift
      corpRev+=mrev;
      af+=Math.max(0,counts[p][m]-counts[p][m-1])*CE[p].act;
      corpCon+=mrev*cfac+Math.max(0,counts[p][m]-counts[p][m-1])*CE[p].act*cfac;}
    const cpr=(mem.Social[m]+mem.Premium[m]+mem.Founding[m])*rate;
    rev[m]=membRev+corpRev+af+cpr;
    con[m]=(mem.Social[m]*M.Social.contribution+mem.Premium[m]*M.Premium.contribution+mem.Founding[m]*M.Founding.contribution)/12+corpCon+cpr*netratio;
    ebd[m]=con[m]-inp.fixedMonthly;
    cash[m]=ebd[m]-addsM[m]*inp.cac;
    cum[m]=cum[m-1]+cash[m];}
  const yr=(x,y)=>{let s=0;for(let m=(y-1)*12+1;m<=y*12;m++)s+=x[m];return s;};
  const recognised=[1,2,3].map(y=>yr(rev,y));
  const contribution=[1,2,3].map(y=>yr(con,y));
  const ebitda=[1,2,3].map(y=>yr(ebd,y));
  let breakEven=null;for(let m=1;m<=36;m++){if(ebd[m]>=0){breakEven=m;break;}}
  let peakFunding=0;for(let m=1;m<=36;m++)peakFunding=Math.min(peakFunding,cum[m]);
  const life=12/inp.churn;
  const ltv={Social:M.Social.contribution/12*life,Premium:M.Premium.contribution/12*life,Founding:M.Founding.contribution/12*life};
  const payback={Social:inp.cac/(M.Social.contribution/12),Premium:inp.cac/(M.Premium.contribution/12),Founding:inp.cac/(M.Founding.contribution/12)};
  /* dynamic max-safe accounts & alert attribution */
  const otherRed=y=>["SME","Ent","Anc"].reduce((s,p)=>s+inp.corp[p][2]*CE[p].redHrs,0);
  const headroom=budget*0.85-otherRed();
  const maxSafeCP=CE.CP.redHrs>0?Math.floor(headroom/CE.CP.redHrs):99;
  const alerts=[0,1,2].map(y=>{
    const over=corpCapacity[y]>0.85, pk=peakPadel[y]>0.9;
    if(!over&&!pk)return {flag:"OK",why:""};
    const contrib=["SME","CP","Ent","Anc"].map(p=>({p,h:inp.corp[p][y]*CE[p].redHrs})).sort((a,b)=>b.h-a.h);
    return {flag:"CAPACITY ALERT",why:(over?"corporate allocation "+(corpCapacity[y]*100).toFixed(1)+"% > 85% threshold":"peak padel breach")
      +" — largest burdens: "+contrib.slice(0,2).map(c=>c.p+" "+Math.round(c.h)+"h").join(", ")};});
  return {targets,M,CE,mv,recognised,contribution,ebitda,breakEven,peakFunding,
    membExitARR:yrs.map(s=>s.membExit),corpExitARR,exitARR:yrs.map((s,y)=>s.membExit+corpExitARR[y]),
    corpRecognised,corpActivation,corpContribution,
    corpCapacity,peakPadel,members:yrs.map((s,y)=>targets.Social[y]+targets.Premium[y]+targets.Founding[y]),
    corpAccounts:[0,1,2].map(y=>["SME","CP","Ent","Anc"].reduce((s,p)=>s+inp.corp[p][y],0)),
    courtHours:yrs.map(s=>s.courtHours),
    sportSplit:yrs.map(s=>({memPadel:s.memPadel,memPickle:s.Q-s.memPadel,corpPadel:s.Rpadel,corpPickle:s.Rpickle,topup:s.topupH})),
    daypart:yrs.map(s=>({memPeak:s.Q*(1-inp.offpeakShare),memOff:s.Q*inp.offpeakShare,corpOff:s.R,corpPeak:s.corpPeak,topupOff:s.topupH})),
    ltv,payback,budget,maxSafeCP,headroomCP:headroom,capacity:CAP,
    contribPerHr:{SME:CE.SME.contribPerRedeemed,CP:CE.CP.contribPerRedeemed,Ent:CE.Ent.contribPerRedeemed,Anc:CE.Anc.contribPerRedeemed},
    alerts:alerts.map(a=>a.flag),alertDetail:alerts,
    foundingCohort:[f1,f2,f3],
    foundingDiscountCost:[f1,f2,f3].map(v=>v*(inp.prices.Premium-inp.prices.Founding)*12),
    monthly:{rev,con,ebd,cash,cum,mem,counts,addsM}};}
root.SolCalc={engine,init,base,membershipEcon,corpEcon,capacityModel};
if(typeof module!=="undefined")module.exports=root.SolCalc;
})(typeof window!=="undefined"?window:globalThis);
