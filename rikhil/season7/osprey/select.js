import {read,save} from '../../season6/common.js'
import {rank} from './train.js'
import {run,survey} from './run.js'
import {warm} from './warm.js'

export function choices(rounds){
 const players={Early:survey.Early,Factory:survey.Factory,Beat:warm.Beat,Wind:warm.Wind}
 const seen=new Set(Object.values(players).map(p=>JSON.stringify(p)))
 for(const [i,q] of rounds.entries())for(const [j,r] of q.ranking.slice(0,2).entries()){
   const model=q.players[r.id],key=JSON.stringify(model)
   if(seen.has(key))continue
   seen.add(key)
   players['G'+i+'r'+j]=model
 }
 return players
}
export async function select(name,players,seed,n){
 const data=await run(name,players,seed,n,1200)
 const ranking=rank(data,players)
 console.log(ranking.slice(0,3))
 const selected=players[ranking.find(q=>players[q.id].osprey).id]
 save('runs/s7/osprey-'+name+'.json',{data,players,ranking,selected})
 return selected
}
if(import.meta.main){
 const {rounds}=read('runs/s7/osprey-evolve.json')
 if(rounds.length!==9)throw Error('Incomplete evolution')
 await select('select',choices(rounds),1640400000,8)
}
