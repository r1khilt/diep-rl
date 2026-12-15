import {builds} from './build.js'
export function variants(id){
  const plain=builds[id],speed=plain.build.stats[4]
  const at=(lead,push=0,fixed=false,range=340,rest=60)=>({speed,lead,push,fixed,range,rest})
  const options={Fixed:at(.6,0,true),Forecast:at(1.15),Ease:at(.55),
    Press:at(.8,.55),Close:at(.4,.92,false,195,30),Drive:at(0,.7)}
  return {[id]:plain,...Object.fromEntries(Object.entries(options).map(([k,p])=>[k,{...plain,lagoon:p}]))}
}
// Optimize separately for the two visible body shapes.
export function pick(data){
  const scores={}
  for(const kind of ['box','round']){
    const rows=data.rows.filter(([t])=>['Factory','School'].includes(t.enemy)===(kind==='box'))
    const metrics=data.ids.map((id,i)=>{
      const wdl=[1,0,-1].map(z=>rows.filter(([,g])=>g[i][0]===z).length)
      return {id,wdl,utility:(wdl[0]+wdl[1]*.5-.15*wdl[2])/rows.length}
    })
    const best=metrics.reduce((a,b)=>a.utility>=b.utility?a:b)
    scores[kind]={metrics,id:(best.utility-metrics[0].utility>=.02?best:metrics[0]).id}
  }
  return scores
}
