// Regress each action's paired advantage over the frozen pilot. A reflected
// training example swaps left and right labels, including the wall features.
import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {choose} from './index.js'
import {path,training,schedule} from './game.js'
const odd=[2,4,7,8,12,14,19]
export const mirror=x=>x.map((v,i)=>odd.includes(i)?-v:v)
const payoff=g=>g[0]/2+.075*(g[2]-g[3])/178
function grow(rows,random,depth){
 const n=rows.length,total=rows.reduce((a,b)=>a+b.y,0)
 let split,top=1e-7
 if(depth&&n>=14)for(let trial=0;trial<24;trial++){
   const index=Math.floor(random()*21)
   const threshold=rows[Math.floor(random()*n)].x[index]
   let count=0,sum=0
   for(const row of rows)if(row.x[index]<=threshold){count++;sum+=row.y}
   if(count<6||n-count<6)continue
   const gain=sum**2/count+(total-sum)**2/(n-count)-total**2/n
   if(gain>top){top=gain;split=[index,threshold]}
 }
 if(!split)return Math.round(1e5*total/(n+4))/1e5
 const [i,t]=split
 return [i,t,grow(rows.filter(q=>q.x[i]<=t),random,depth-1),grow(rows.filter(q=>q.x[i]>t),random,depth-1)]
}
export function fit(rows,seed=2146800000){
 const random=rng(seed)
 const forest=[1,2,3].map(arm=>{
   const data=[]
   for(const {games:g,x} of rows)if(x){
     data.push({x,y:payoff(g[arm])-payoff(g[0])})
     data.push({x:mirror(x),y:payoff(g[arm===1?1:5-arm])-payoff(g[0])})
   }
   return Array.from({length:48},()=>grow(data.filter(()=>random()<.75),random,4))
 })
 return {forest,margin:0}
}
export function learn(rows){
 const expected=schedule(training,2146500000,16)
 assert.deepEqual(rows.map(({seed,seat,enemy,condition})=>({seed,seat,enemy,condition})),expected)
 const grid=[0,.01,.025,.05,.1],cv=grid.map(margin=>({margin,points:0,changed:0}))
 for(const [j,enemy] of Object.keys(training).entries()){
   const model=fit(rows.filter(r=>r.enemy!==enemy),2146800100+j)
   for(const row of rows)if(row.enemy===enemy)for(const q of cv){
     const arm=row.x?choose({...model,margin:q.margin},row.x):0
     q.points+=(row.games[arm][0]-row.games[0][0])/2
     q.changed+=+(arm>0)
   }
 }
 const best=cv.reduce((a,b)=>b.points>=a.points?b:a)
 const model={...fit(rows),margin:best.margin}
 return {model,cv,source:digest(rows),fixed:[0,1,2,3].map(i=>rows.reduce((n,r)=>n+(1+r.games[i][0])/2,0))}
}
if(import.meta.main){
 const {model,...report}=learn(read(path('train')))
 save(path('model'),model)
 save(path('selection'),report)
 console.log(report)
}
