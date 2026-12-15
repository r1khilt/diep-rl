import {read} from '../../season6/common.js'
import {Squall} from './arena.js'
import {native} from './native.js'
const training=read('season7/flank/pilot.json')
const players={}
const keys=new Set()
for(let rank=0;rank<3&&keys.size<8;rank++)for(const h of training.history){
  const {id,player}=h.results[rank],key=JSON.stringify(player)
  if(keys.size===8||keys.has(key))continue
  keys.add(key)
  players[id]=player
}
const result=await native(players,{Squall},1030200000,16,1500)
result.results.sort((a,b)=>b.stats.total.points-a.stats.total.points||b.stats.total.w-a.stats.total.w)
for(const r of result.results)console.error(r.id,r.stats.total.w,r.stats.total.l,r.stats.total.d,JSON.stringify(r.player))
console.log(JSON.stringify(result))
