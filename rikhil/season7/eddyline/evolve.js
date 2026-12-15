import {Zenith,familiar,write,load,modes} from './setup.js'
import {panel} from './panel.js'
import {rng} from '../../sim/engine.js'
const random=rng(2009599911)
const pick=a=>a[Math.floor(random()*a.length)]
const bounds={push:[.2,3],sweep:[-2,2],trust:[0,2],inward:[-1,3],end:[40,360],lead:[-12,110],stop:[70,530],memory:[0,90],
 alarm:[1,14],panic:[-2,2],dodge:[-2,1],release:[0,24],turn:[-1,1],back:[0,1.5]}
const init=p=>({...p,mask:0,reverse:false,release:0,alarm:6,panic:0,dodge:0,reactive:false,back:1})
const mutate=(a,b,scale)=>{
 const child={...a}
 for(const [k,[lo,hi]] of Object.entries(bounds)){
   let x=random()<.23?b[k]:a[k]
   if(random()<.41)x+=(hi-lo)*scale*(random()+random()-1)
   child[k]=Math.round(Math.max(lo,Math.min(hi,x))*(hi>10?1:1000))/(hi>10?1:1000)
 }
 if(random()<.22)child.reactive=!child.reactive
 return child
}
const screen=load('screen')
let elite=[12,10,11,6].map(i=>init(screen.arms[i]))
const archive=[]
for(let round=0;round<16;round++){
 const arms=[null,...elite]
 while(arms.length<13){
   const q=mutate(pick(elite),pick(elite),round%4===0?.55:.28)
   if(!arms.some(k=>JSON.stringify(k)===JSON.stringify(q)))arms.push(q)
 }
 const rows=panel('round'+round,2009310000+round*100,1,Zenith,familiar,modes,arms)
 const results=arms.map((p,j)=>{
   const score=name=>rows.filter(r=>r.job.enemy===name).reduce((s,r)=>{
     const [sign,t]=r.out[j]
     return s+sign*(1+.08*(1-t/1500))
   },0)
   const corona=score('Corona'),school=score('School')
   return {p,corona,school,value:1.2*corona+school}
 })
 const top=results.slice(1).sort((a,b)=>b.value-a.value)
 archive.push({base:results[0],top:top.slice(0,4)})
 write('evolution',archive)
 elite=top.slice(0,4).map(q=>q.p)
 console.log('round',round,results[0].value,top[0].value)
}
