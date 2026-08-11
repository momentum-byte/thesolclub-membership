const SOL=require("./assets/data.js");
const Calc=require("./assets/calc.js");
Calc.init(SOL);
const out=Calc.engine(Calc.base());
const exp=SOL.parity;
const rows=[];
function cmp(name,got,want,tol){
  const arr=Array.isArray(want)?want:[want]; const g=Array.isArray(got)?got:[got];
  arr.forEach((w,i)=>{
    const gv=g[i], diff=(typeof w==="number"&&typeof gv==="number")?gv-w:(gv===w?0:"MISMATCH");
    const pass=typeof diff==="number"?Math.abs(diff)<=tol:false;
    rows.push([name+(arr.length>1?" Y"+(i+1):""), typeof gv==="number"?Math.round(gv*10000)/10000:gv, w, typeof diff==="number"?Math.round(diff*100)/100:diff, pass?"PASS":"FAIL"]);});}
cmp("Recognised revenue",out.recognised,exp.recognised,2);
cmp("Contribution",out.contribution,exp.contribution,2);
cmp("EBITDA (provisional)",out.ebitda,exp.ebitda,2);
cmp("Membership exit ARR",out.membExitARR,exp.membExitARR,2);
cmp("Corporate exit ARR",out.corpExitARR,exp.corpExitARR,0.5);
cmp("Exit ARR total",out.exitARR,exp.exitARR,2);
cmp("Break-even month",out.breakEven,exp.breakEvenMonth,0);
cmp("Peak funding",out.peakFunding,exp.peakFunding,2);
cmp("Corporate capacity",out.corpCapacity,exp.corpCapacity,0.0002);
cmp("Peak padel",out.peakPadel,exp.peakPadel,0.0002);
cmp("Members",out.members,exp.members,0.5);
cmp("Corporate accounts",out.corpAccounts,exp.corpAccounts,0);
cmp("Founding cohort",out.foundingCohort,exp.foundingCohort,0.01);
const wp=SOL.pipeline.filter(e=>e.cat==="employer").reduce((s,e)=>s+e.weighted,0);
cmp("Weighted pipeline (near-term)",wp,exp.weightedPipeline,0);
const fp=SOL.pipeline.filter(e=>e.cat==="future").reduce((s,e)=>s+Math.round(e.acvv*e.prob),0);
cmp("Future pipeline",fp,exp.futurePipeline,0);
const fails=rows.filter(r=>r[4]==="FAIL");
console.log("PARITY: "+(rows.length-fails.length)+"/"+rows.length+" PASS"+(fails.length?" — FAILURES:":""));
fails.forEach(f=>console.log("  FAIL",f[0],"got",f[1],"want",f[2]));
require("fs").writeFileSync("Parity_Report_raw.json",JSON.stringify(rows,null,1));
process.exit(fails.length?1:0);
