import {match,plan} from './trials.js'
import {rng} from '../../sim/engine.js'
import {save,count} from '../../season6/common.js'
import assert from 'node:assert/strict'

const normal={
 gap:[65,650],margin:[0,32],trap:[0,10],bullet:[0,7],flank:[0,4],wall:[0,5],
 follow:[-3,3],lock:[0,3],orbit:[0,4],screen:[-1,3],chase:[-2,4],base:[0,2]
}
const initial=[
 [120,10,.4,.8,2,2,2,1,.45,1.3,2,.1],
 [520,20,4,5,1,2,-1,1,2,1,.4,.5],
 [280,12,2,2,1,1,1,.6,3,.8,.5,.5],
 [70,0,0,0,0,1,1,.7,0,0,2,0]
]
const pursuit={gap:[60,440],vertical:[0,5],close:[0,4],weave:[0,3],turn:[12,90],look:[0,30],wall:[0,2],base:[0,2],
 delay:[2,8],stack:[0,1.25],lead:[0,1.2],extra:[0,8],drift:[0,6]}
const chase=[
 [160,4,2,.1,40,20,.5,0,5,1,.6,3,3],
 [340,1,1,2,27,12,1,.4,5,.85,.8,4,3],
 [85,2,2,1,60,5,.5,.3,4,1,.4,2,2],
 [230,2,.4,1.5,18,10,0,1.2,6,0,.8,3,4]
]
export const decode=a=>a.length===13
 ?{pursuit:true,...Object.fromEntries(Object.keys(pursuit).map((k,i)=>[k,a[i]]))}
 :Object.fromEntries(Object.keys(normal).map((k,i)=>[k,a[i]]))
const reward=g=>g.result+.22*(g.hp[0]-g.hp[1])/180-.08*g.result*g.ticks/1500
export function evolve(enemy,batch,gens,size,n,method='breach'){
 const pursuitMode=method==='pursuit'
 const bounds=pursuitMode?pursuit:normal,keys=Object.keys(bounds),presets=pursuitMode?chase:initial
 assert.ok(['Auto','Gunner'].includes(enemy)&&Number.isInteger(batch)&&batch>=0&&batch<40)
 assert.ok([gens,size,n].every(x=>Number.isInteger(x)&&x>=1)&&gens*n<10000&&size>=5)
 const seed=1468010000+batch*20000+(enemy==='Auto'?0:10000),rand=rng(seed)
 const noise=()=>Math.sqrt(-2*Math.log(Math.max(rand(),1e-9)))*Math.sin(2*Math.PI*rand())
 const history=[]
 let elite=presets
 for(let g=0;g<gens;g++){
   const jobs=Array.from({length:n},(_,i)=>{
     const k=g*n+i
     if(pursuitMode)return plan(seed+k,1,enemy+(k%5===3?'Vary':''),['burst','uneven','sampled','half','uneven','burst'][k%6])
     return plan(seed+k,1,enemy+(k%4===3?'Rush':''),k%3===1?'standard':'lag')
   }).flat()
   const draw=()=>keys.map((k,i)=>{
     const [lo,hi]=bounds[k],mean=elite.reduce((s,a)=>s+a[i],0)/elite.length
     const sd=Math.sqrt(elite.reduce((s,a)=>s+(a[i]-mean)**2,0)/elite.length)
     return Math.min(hi,Math.max(lo,mean+noise()*Math.max(sd,.105*(hi-lo))))
   })
   const pool=[null,...(g?[elite[0]]:presets)]
   while(pool.length<size)pool.push(draw())
   const rows=pool.map(a=>{
     const games=jobs.map(q=>match(q,a?{[enemy]:decode(a)}:null,1100))
     const score=games.reduce((s,q)=>s+reward(q),0)/games.length
     return {a,score,...count(games),changed:games.filter(q=>q.changes).length}
   })
   const rank=rows.slice(1).sort((a,b)=>b.score-a.score)
   elite=rank.slice(0,Math.max(3,Math.floor(size/4))).map(r=>r.a)
   history.push(rows)
   console.log(enemy,g,rows[0].score,rank[0].score,rank[0].changed)
   save('runs/s7/surge-breach-'+enemy+'-'+batch+'.json',{method,seed,enemy,batch,gens,size,n,history,champion:decode(elite[0])})
 }
}
if(import.meta.main){
 const [enemy,b,g,s,n,method]=process.argv.slice(2)
 evolve(enemy,+b,+g,+s,+n,method)
}
