// Evaluate predictions against later delivered images. No future observation
// is consumed by the policy. A missing, obscured or destroyed pellet counts
// as a miss, and nearby identical pellets can be confused.
import {duelWorker} from '../../sim/episode.js'
import {createAgent} from '../../season4/agents.js'
import {observe} from '../vtrace/index.js'
import {recognize} from '../pulse/index.js'
import {z} from '../builds.js'
import {rhythm} from './fan.js'
import {field} from './field.js'
import {defaults} from './index.js'
import {Tidal,Cover} from './variants.js'
import {save} from '../../season6/common.js'
const make=duelWorker()
const reports={}
for(const [j,[name,opponent]] of Object.entries({Tidal,Cover}).entries()){
 const result=reports[name]={}
 for(let i=0;i<4;i++){
   const seed=1020020000+j*4+i
   const sim=make({seed,side:3000},'center',[Tidal.build,opponent.build])
   const watch=observe(1500*z),confirm=recognize(),timer=rhythm(),predict=field()
   const a=createAgent(Tidal,3000),b=createAgent(opponent,3000),due=[]
   let [f,g]=sim.observe()
   for(let t=0;t<650&&f.alive&&g.alive;t++){
     const action=a(f),other=b(g),s=watch(f,t,action),seen=confirm(f,t)
     for(const request of due[t]??[]){
       const {name,x,y,r,ally}=request
       const q=result[name]??={n:0,hit:0,near:0}
       let distance=Infinity
       for(const o of f.entities){
         if(o.self||o.sides!==1||o.color!==(ally?2:15)||o.radius!==r)continue
         const d=(f.gridX+o.x-x)**2+(f.gridY+o.y-y)**2
         distance=Math.min(d,distance)
       }
       q.n++;q.hit+=Number(distance<=12**2);q.near+=Number(distance<=24**2)
     }
     if(s&&seen&&!s.lag){
       const clock=timer(f,s),rows=predict.project(f,s,clock,defaults)
       predict.remember(s,action)
       if(clock.locked&&t>=64)for(const [key,list] of Object.entries(rows))for(const q of list){
         const h=q.start,ally=key==='allies'
         if(h<1)continue
         for(const extra of [0,4]){
           const when=t+h+extra
           const name=[key,h<=2?'1–2':h<=5?'3–5':'6–10',extra?'flight':'launch'].join('/')
           ;(due[when]??=[]).push({name,ally,x:s.x+q.x[h+extra],y:s.y+q.y[h+extra],r:q.r})
         }
       }
     }
     ;[f,g]=sim.step([action,other])
   }
 }
 console.log(name,Object.fromEntries(Object.entries(result).map(([k,r])=>[k,[r.n,Math.round(100*r.hit/r.n),Math.round(100*r.near/r.n)]])))
}
save('runs/s7/breakwater-predictions.json',reports)
