import {load,save} from './run.js'
import {pick,variants} from './adapt.js'
export function rank(data){
  const scores=data.ids.map((id,i)=>{
    const wdl=[1,0,-1].map(z=>data.rows.filter(([,g])=>g[i][0]===z).length)
    return {id,wdl,score:(wdl[0]+wdl[1]/2)/data.rows.length}
  })
  return scores.slice(1).sort((a,b)=>b.score-a.score)
}
export function freeze(data){
  const id=data.ids[0],arms=variants(id),scores=pick(data)
  const selected={}
  for(const kind of ['box','round'])selected[kind]=arms[scores[kind].id].lagoon??null
  if(!selected.box&&!selected.round)selected.round=arms.Forecast.lagoon
  return {id,scores,selected}
}
if(import.meta.main)for(const stage of process.argv.slice(2)){
  if(stage==='rank'){
    const scored=rank(load('screen'))
    save('rank',scored);console.log(scored)
  }else if(stage==='freeze'){
    const selected=freeze(load('adapt'))
    save('local',selected);console.log(selected)
  }else throw Error(stage)
}
