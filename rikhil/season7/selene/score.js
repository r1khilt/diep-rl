import {file,save} from '../../season6/common.js'
import {createReadStream,appendFileSync,writeFileSync} from 'node:fs'
import {createInterface} from 'node:readline'
import {observer,step} from './watch.js'
import {bearing,group,features} from './menu.js'
import {chart} from '../refraction/index.js'
import {muzzle} from '../breakwater/fan.js'
import {path} from './game.js'
const speed=chart(5).arc
// Counterfactual supervision from the future of the same delivered tape.
// Use the observed own displacement through launch and the future positions
// of the opponent and its fan. Do not pass these inputs to the policy.
function label(s,k,g,states,frames){
 const h=s.offset+ +(g===1||g===4)
 const age=(h-1)/2,lo=k+Math.floor(age),hi=k+Math.ceil(age)
 if(!frames[hi])return
 const x=(frames[lo][1]+frames[hi][1])*.5,y=(frames[lo][2]+frames[hi][2])*.5
 const samples=[]
 let visible=0
 for(let j=Math.ceil(h/2);j*2<=h+48;j++){
   const q=states[k+j]
   if(!q)continue
   const d=muzzle[g]+speed[j*2-h]
   const dx=q.ax-x,dy=q.ay-y,r=Math.hypot(dx,dy)
   if(d>r+120)break
   const foes=[]
   for(const p of q.shots){
     const rx=p.x-x,ry=p.y-y
     if(Math.abs(Math.hypot(rx,ry)-d)>55)continue
     const approach=-(p.u*p.rx+p.v*p.ry)/Math.max(1,p.u*p.u+p.v*p.v)
     const miss=Math.hypot(p.rx+(p.u-q.ux)*approach,p.ry+(p.v-q.uy)*approach)
     const threat=approach>=0&&approach<28?Math.exp(-.5*(miss/65)**2):0
     foes.push({rx,ry,threat})
   }
   if(Math.abs(d-r)<60)visible++
   samples.push({dx,dy,d,foes})
 }
 if(!visible)return
 const scores=[],hits=[]
 for(let i=0;i<26;i++){
   const angle=bearing(s,g,i)
   const ray=Math.atan2(s.y+528*Math.sin(angle)-y,s.x+528*Math.cos(angle)-x)
   let total=0,direct=0
   for(const sign of g?[1,-1]:[0]){
     const ux=Math.cos(ray+sign*g*step),uy=Math.sin(ray+sign*g*step)
     let hit=0,save=0,block=0
     for(const {dx,dy,d,foes} of samples){
       const a=d*ux,b=d*uy
       const err=(a-dx)**2+(b-dy)**2
       if(err<120**2)hit=Math.max(hit,Math.exp(-err/(2*38**2))*(1-.55*block))
       for(const p of foes){
         const gap=(a-p.rx)**2+(b-p.ry)**2
         if(gap>52**2)continue
         const touch=Math.exp(-gap/(2*21**2))
         block=Math.max(block,touch)
         save=Math.max(save,touch*p.threat)
       }
     }
     direct+=hit
     total+=hit+.75*save
   }
   scores.push(total);hits.push(direct)
 }
 return [...scores,...hits]
}
const src=createReadStream(file('runs/s7/selene-tape.jsonl'))
const dest=file('runs/s7/selene-examples.bin')
writeFileSync(dest,'')
const records=[]
for await(const line of createInterface({input:src})){
 const {job,side,frames}=JSON.parse(line)
 const watch=observer(side)
 const states=frames.map(([tick,gridX,gridY,healthFraction,items])=>watch({tick,gridX,gridY,healthFraction,
   entities:items.map(([x,y,radius,color])=>({x,y,radius,color,sides:1}))}))
 const data=[]
 for(const [k,s] of states.entries()){
   if(!s?.active)continue
   const g=group(s.t)
   if(g<0)continue
   const y=label(s,k,g,states,frames)
   if(y)data.push(+(job.enemy.startsWith('Line45')),...features(s,g),...y)
 }
 appendFileSync(dest,Buffer.from(Float32Array.from(data).buffer))
 records.push(data.length/77)
}
console.log(records.length,records.reduce((a,b)=>a+b,0),'decisions')
save(path('samples'),records)
