import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {path,training} from './game.js'
import {digest} from '../matched.js'
// Two response ridge regression. Total training weight per engagement is
// one even if the escort was tracked for many frames before acquisition.
export function fit(rows,ridge){
 const n=20
 const A=Array.from({length:n},(_,i)=>Array.from({length:n+2},(_,j)=>i===j?(i?ridge:.01):0))
 for(const {samples} of rows)for(const [x,u,v] of samples){
   const b=[...x,u,v]
   for(let i=0;i<n;i++)for(let j=0;j<n+2;j++)A[i][j]+=x[i]*b[j]/samples.length
 }
 for(let i=0;i<n;i++){
   const p=A[i][i]
   assert.ok(p>0)
   for(let j=i;j<n+2;j++)A[i][j]/=p
   for(let k=0;k<n;k++)if(k!==i){
     const f=A[k][i]
     for(let j=i;j<n+2;j++)A[k][j]-=f*A[i][j]
   }
 }
 return {x:A.map(a=>a[n]),y:A.map(a=>a[n+1])}
}
const wrap=x=>Math.abs(Math.atan2(Math.sin(x),Math.cos(x)))
export function learn(rows){
 const cv=[]
 for(const ridge of [null,0,.01,.1,1,5,20,100]){
   const errors=[]
   for(const enemy of Object.keys(training)){
     const model=ridge?fit(rows.filter(r=>r.enemy!==enemy),ridge):null
     for(const {samples,enemy:name} of rows)if(name===enemy&&samples.length){
       let loss=0
       for(const [a,u,v] of samples){
         const x=a[1]*600,y=a[2]*500
         const dot=w=>w.reduce((s,k,i)=>s+a[i]*k,0)
         const dx=model?dot(model.x):ridge===null?0:a[3]*8*14
         const dy=model?dot(model.y):ridge===null?0:a[4]*8*14
         loss+=wrap(Math.atan2(y+dy,x+dx)-Math.atan2(y+v,x+u))
       }
       errors.push(loss/samples.length)
     }
   }
   cv.push({ridge,n:errors.length,degrees:errors.reduce((a,b)=>a+b,0)/errors.length*180/Math.PI})
 }
 const best=cv.slice(2).sort((a,b)=>a.degrees-b.degrees)[0]
 return {source:digest(rows),cv,ridge:best.ridge,model:fit(rows,best.ridge)}
}
if(import.meta.main){
 const out=learn(read(path('train')))
 save(path('fit'),out)
 console.log(out.cv)
}
