import {pairs,summarize,hp,brief} from '../league.js'
import {rivals} from './field.js'
export async function compare(play,group,matches,limit,collect=false){
  const jobs=group.flatMap(w=>matches.flatMap(q=>pairs(w,rivals[q.enemy],q.seed,1,q.mode,limit)))
  const rows=await play(jobs)
  return group.map((policy,i)=>{
    const games=rows.slice(i*matches.length*2,(i+1)*matches.length*2)
    const records=games.map((g,j)=>({...brief(g),enemy:matches[j>>1].enemy}))
    const health=games.reduce((s,g,k)=>s+g.hp[0]/hp(policy)-g.hp[1]/hp(rivals[matches[k>>1].enemy]),0)/games.length
    const record=summarize(games)
    const primary=summarize(records.filter(r=>r.enemy==='Kestrel'))
    const survival=games.reduce((s,g)=>s-g.result*g.ticks/limit,0)/games.length
    const fitness=.65*record.points+.35*(primary.games?primary.points:record.points)+.125*health+.035*survival
    return {policy,record,primary,health,fitness,...(collect?{records}:{})}
  }).sort((a,b)=>b.fitness-a.fitness)
}
// Keep a bounded, reproducible bank of Kestrel losses, diversified by
// class and mode. Prefer a challenger that wins the fewest times overall.
export function archive(bank,ranked,limit,max=24){
  const seen=new Set(bank.map(q=>[q.seed,q.seat,q.condition,q.policy.build.tank].join('/')))
  for(const {policy,records,primary} of ranked)for(const row of records){
    if(row.enemy!=='Kestrel'||row.result!==1)continue
    const key=[row.seed,row.seat,row.condition,policy.build.tank].join('/')
    if(seen.has(key))continue
    seen.add(key)
    bank.push({...row,policy,limit,rate:primary.w/primary.games})
  }
  const cells=new Map()
  for(const sample of bank){
    const key=sample.condition+'/'+sample.policy.build.tank
    if(!cells.has(key))cells.set(key,[])
    cells.get(key).push(sample)
  }
  bank.length=0
  for(const cell of cells.values())cell.sort((a,b)=>a.rate-b.rate||a.seed-b.seed)
  while(bank.length<max&&cells.size){
    for(const [key,cell] of cells){
      bank.push(cell.shift())
      if(!cell.length)cells.delete(key)
      if(bank.length===max)break
    }
  }
}
