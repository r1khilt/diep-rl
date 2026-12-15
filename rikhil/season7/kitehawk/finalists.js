import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {run} from './run.js'
import {file,modes} from './pick.js'
import {rank} from './evolve.js'
import {spread} from './open.js'

export function field(promotion,late,spacing,locked){
 const {Gate,Picked,Learned,Constant}=promotion.players
 const players={Gate,Picked,Learned,Constant,Late:late.policy}
 const veil=spacing.ranking.find(q=>spacing.players[q.id].kitehawk?.veil)
 players.Veil=spacing.players[veil.id]
 const older=promotion.ranking.find(q=>/^L\d/.test(q.id))
 players.Older=promotion.players[older.id]
 // Select the most consistently high-ranked distinct genomes of the
 // remaining ten locked generations. These receive no fold predictions.
 const scores=new Map()
 for(const [i,{players:pool,ranking}] of locked.entries())for(const [place,q] of ranking.slice(0,8).entries()){
   const policy=pool[q.id],key=JSON.stringify(policy)
   const row=scores.get(key)??{id:'Fixed'+(i+18)+'-'+place,policy,score:0}
   row.score+=8-place;scores.set(key,row)
 }
 const seen=new Set(Object.values(players).map(q=>JSON.stringify(q)))
 for(const row of [...scores.values()].sort((a,b)=>b.score-a.score)){
   const key=JSON.stringify(row.policy)
   if(seen.has(key))continue
   seen.add(key)
   players[row.id]=row.policy
   if(seen.size===11)break
 }
 assert.equal(Object.keys(players).length,11)
 return players
}
export async function finish(){
 const locked=read(file('locked')).rounds.slice(18)
 assert.equal(locked.length,10)
 const players=field(read(file('promote')),read(file('late')),read(file('spacing')),locked)
 const data=await run('finalists',players,1676000000,20,1250,spread,modes)
 const ranking=rank(data,players)
 const winner=ranking.find(q=>players[q.id].kitehawk)
 const selected=players[winner.id]
 console.log(ranking.map(q=>[q.id,q.points,q.fitness]),winner)
 save(file('finalists'),{players,data,ranking,selected})
 save(file('local'),selected)
}
if(import.meta.main)await finish()
