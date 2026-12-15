// Empirical timing signatures. Each lag curve is centered per sample to
// remove the effect of long stretches holding a single aim or direction.
export function features(vec){
 const [n,start,shots]=vec
 const center=(xs,count)=>{
   const mean=xs.reduce((a,b)=>a+b,0)/xs.length
   return xs.map(x=>(x-mean)/Math.max(1,count))
 }
 return {n,shots,start,gaps:vec.slice(3,12),aim:center(vec.slice(12,24),shots),move:center(vec.slice(24),n)}
}
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const score=(x,c)=>dot(x,c)-.5*dot(c,c)
export function logOdds(model,vec){
 const x=features(vec)
 const {gap=1,aim=1,move=1}=model
 const scores=model.signatures.map(c=>
    gap*dot(x.gaps,c.logFreq)+aim*x.shots*score(x.aim,c.aim)*6+move*x.n*score(x.move,c.move)*8)
 const top=Math.max(...scores)
 const weights=scores.map(s=>Math.exp(s-top))
 const useful=weights[model.best]
 return Math.log(useful+1e-12)-Math.log(weights.reduce((a,b)=>a+b,0)-useful+1e-12)
}
export function allow(model,vec){
 return vec[0]>=model.min&&logOdds(model,vec)>=model.threshold
}

// Restrict to joint evidence of short irregularity and a six-tick gap.
// A late response can share the same downlink, so veto lag-10 peaks.
export function support(model,vec){
 const x=features(vec)
 if(!x.gaps[5]||!(x.gaps[3]||x.gaps[4]))return false
 const a=x.aim
 const late=(a[9]+a[10]+a[11])/3
 const center=(a[5]+a[6]+a[7])/3
 return x.shots>=model.releases&&center-late>model.margin
}

// Use an earlier permissive decision when the five-tick event arrives
// before any longer blackout. A six-tick event provides stronger evidence.
// Recheck the actual command response to reject slow uplinks.
export function early(model,vec){
 const x=features(vec)
 const [,,,four,five,six,seven,eight,many]=x.gaps
 if(!(four||five))return false
 if(!six&&(!five||seven+eight+many>five))return false
 const a=x.aim
 const late=(a[9]+a[10]+a[11])/3
 const center=(a[5]+a[6]+a[7])/3
 return x.shots>=model.releases&&center-late>model.margin
}
