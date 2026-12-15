import {duelWorker} from '../../sim/episode.js'
import {options} from '../../season6/duel.js'
import {createAgent} from '../../season4/agents.js'
import {receiver,profile} from '../transfer/stress.js'
import {profiles} from '../squint/games.js'
import {z} from '../builds.js'
import {read,save} from '../../season6/common.js'
import {layouts} from './games.js'
import {tracker} from './source.js'

// Evaluate source estimation directly on artificially censored, current
// observations. Neither estimator sees the full image or feeds the pilot.
export function probe(c,seed=1380300000,n=3){
 const make=duelWorker(),modes=['standard','open','lag','arrival','burst','half']
 const rows=[]
 let next=seed,ticks=0
 for(const condition of modes)for(let i=0;i<n;i++){
   const start=next++
   for(const seat of [0,1]){
     const transport=profiles[condition],{inputTicks,viewTicks,jitterTicks}=profile(transport)
     const settings=transport?{...options(start),inputTicks,viewTicks,jitterTicks}:options(start,condition)
     const actors=[c.pilot,c.train.Ranger]
     if(seat)actors.reverse()
     const sim=make(settings,layouts[condition],actors.map(q=>q.build))
     const edge=sim.profile.side*z/2
     const watches=[tracker(edge,.65),tracker(edge,.65,{simple:true})]
     const bots=actors.map(q=>createAgent(q,sim.profile.side))
     const pilot=bots[seat]
     const sums=[0,0,0,0]
     let first,previous,count=0
     bots[seat]=f=>{
       if(!f?.alive||previous===f.tick)return pilot(f)
       previous=f.tick
       const states=watches.map(w=>w(f,f.tick-(first??=f.tick)))
       const body=f.entities.find(o=>!o.self&&o.sides===1&&o.color===15&&o.radius===34)
       if(body&&states.every(s=>s&&s.age>0)){
         const d=Math.max(1,Math.hypot(body.x,body.y))
         count++
         for(const [i,s] of states.entries()){
           sums[2*i]+=Math.hypot(s.rx-body.x,s.ry-body.y)
           sums[2*i+1]+=Math.abs(s.rx*body.y-s.ry*body.x)/d
         }
       }
       return pilot(f)
     }
     const peers=transport&&bots.map((b,i)=>receiver(b,start,i,transport))
     let f=sim.observe(),t=0
     const a=[null,null]
     while(t<1250&&sim.audit().every(q=>q.health>0)){
       for(let j=0;j<2;j++){
         if(peers)a[j]=peers[j].sample(f[j],t)
         else if(condition!=='arrival'||t%2===0)a[j]=bots[j](f[j])
       }
       f=sim.step(a);t++
     }
     ticks+=t
     rows.push({seat,condition,seed:start,count,sums,ticks:t})
   }
 }
 const count=rows.reduce((n,q)=>n+q.count,0)
 const means=rows[0].sums.map((_,i)=>rows.reduce((n,q)=>n+q.sums[i],0)/count)
 return {usage:{jobs:rows.length,ticks},rows,count,means}
}
if(import.meta.main){
 const q=probe(read(process.argv[2]))
 save('runs/s7/glint-source.json',q)
 console.log(q.count,q.means)
}
