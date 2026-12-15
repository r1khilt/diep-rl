import {scores,load} from './score.js'
import {run} from './run.js'
export function refine(data,n=20){
  const arms={}
  for(const [rate,items] of Object.entries(scores(data))){
    const [a,b]=items.filter(x=>x.policy).map(x=>x.policy)
    const blend=Object.fromEntries(Object.keys(a).map(k=>[k,k==='focus'?a.focus:(a[k]+b[k])/2]))
    arms[rate]={Polar:null,Elite:a,Runner:b,Blend:blend,Wide:{...a,range:a.range+100,risk:a.risk*1.5},
      Follow:{...a,trust:a.trust*2,screen:0}}
  }
  return {arms,seed:1430100000,n,enemies:data.spec.enemies}
}
if(import.meta.main)console.log(JSON.stringify(await run(refine(load('search')))))
