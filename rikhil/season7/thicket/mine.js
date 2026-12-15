import {game,pair,rivals,modes8} from './games.js'
import {mutate} from '../wild/shards.js'
import {rng} from '../../sim/engine.js'
import {save,count} from '../../season6/common.js'

// Independently generate two pools of Orrery exploiters. Never train on pool B.
for(const pool of ['A','B']){
 const seed=pool==='A'?1701000000:1702000000,rand=rng(seed)
 let parents=[rivals.GT]
 const history=[]
 for(let i=0;i<4;i++){
   const rows=[]
   for(let j=0;j<10;j++){
     const model=j<parents.length?parents[j]:mutate(parents[j%parents.length],'lattice',rand,1.25)
     rivals.temp=model
     const games=modes8.flatMap((mode,k)=>pair(seed+i*100+k,'temp',mode)).map(q=>game(q,null))
     const score=games.reduce((s,r)=>s-r.result+.15*(r.hp[1]-r.hp[0])/280,0)
     rows.push({model,...count(games),score})
   }
   rows.sort((a,b)=>b.score-a.score)
   history.push(rows)
   parents=rows.slice(0,3).map(r=>r.model)
   console.log(pool,i,rows.map(r=>r.l))
   save('runs/s7/thicket-mine-'+pool+'.json',history)
 }
}
