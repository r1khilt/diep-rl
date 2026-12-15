// Calibration-only experiment. The scripted pilot marks successive commands
// with distinct angles. The controller itself never emits these markers.
import {duelWorker} from '../../sim/episode.js'
import {receiver} from '../transfer/stress.js'
import {profiles} from './games.js'
import {lagFilter,slots} from './filter.js'
import {defaults} from './index.js'
import {Beacon} from './variants.js'
import {shot} from '../phase/lock.js'
import {save} from '../../season6/common.js'

const make=duelWorker(),result={}
for(const [j,mode] of ['clean','fixed','half','short','jitter','loss','burst','uneven'].entries()){
 const p=profiles[mode],{inputTicks=0,viewTicks=0,jitterTicks=0}=p
 const r=result[mode]={visible:0,resolved:0,active:0,idle:0,observed:0,estimate:0,top:0,two:0,fixed:0,
    error:0,constant:0,delays:Array(17).fill(0)}
 for(let i=0;i<5;i++){
   const seed=1230001000+j*10+i
   const sim=make({seed,side:3000,inputTicks,viewTicks,jitterTicks},'center',[Beacon.build,Beacon.build])
   const watch=lagFilter(),past=[]
   const peer=receiver(f=>{
     const s=watch.observe(f)
     const {ux,uy,t}=s
     const row=f.entities.filter(o=>!o.self&&o.color===2&&o.sides===1&&(o.radius===10||o.radius===14))
       .map(o=>({radius:o.radius,x:o.x+ux,y:o.y+uy})).filter(o=>o.x**2+o.y**2<71**2)
     const q=shot(row)
     if(q&&t>=130){
       r.visible++
       const matched=past.filter(a=>{
         const h=t-a.t,d=q.angle-a.angle
         return h>=2&&h<=16&&Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))<.16
       })
       if(matched.length===1){
         const a=matched[0],h=t-a.t
         r.resolved++
         if(a.active){
           r.active++;r.delays[h]++;r.observed+=h;r.estimate+=a.mean
           r.top+=Number(a.groups[0]===q.group)
           r.two+=Number(a.groups.slice(0,2).includes(q.group))
           r.fixed+=Number(a.fixed===q.group)
           r.error+=Math.abs(a.mean-h);r.constant+=Math.abs(5-h)
         }else r.idle++
       }
     }
     const angle=(t*7%17)*Math.PI*2/17
     const a={fire:true,dx:0,dy:0,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)}
     past.push({t,angle,active:s.active,mean:s.mean,groups:slots(s,defaults).map(k=>k.g),
       fixed:slots(s,{...defaults,fixed:5})[0]?.g})
     while(t-past[0].t>16)past.shift()
     return watch.remember(s,a)
   },seed,0,p)
   let frames=sim.observe()
   for(let t=0;t<650&&frames[0]?.alive!==false;t++)frames=sim.step([peer.sample(frames[0],t),null])
 }
 const fmt=k=>r.active?(r[k]/r.active).toFixed(3):'-'
 console.log(mode,r.visible,r.resolved,r.active,...['observed','estimate','error','constant','top','fixed','two'].map(fmt))
}
save('runs/s7/drift-diagnostic.json',result)
