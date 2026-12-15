// Predict displacement along each axis at the future tick when a visible
// aim command could connect. No simulator state enters the predictors.
import {tracking} from '../auk/track.js'
import {run,targets,file} from './games.js'
import {save} from '../../season6/common.js'
import {rivals} from '../orrery/recipe.js'
import {modes} from './scout.js'
import {features} from './features.js'
export function fit(examples,lambda=20){
 const n=8,A=Array.from({length:n},(_,i)=>Array.from({length:n+1},(_,j)=>i===j?lambda:0))
 for(const [x,y] of examples)for(let i=0;i<n;i++){
  for(let j=0;j<n;j++)A[i][j]+=x[i]*x[j]
  A[i][n]+=x[i]*y
 }
 for(let i=0;i<n;i++){
  const d=A[i][i]
  for(let k=i;k<=n;k++)A[i][k]/=d
  for(let j=0;j<n;j++)if(j!==i){
   const a=A[j][i]
   for(let k=i;k<=n;k++)A[j][k]-=a*A[i][k]
  }
 }
 return A.map(q=>+q[n].toFixed(7))
}
export function training(){
 const samples={Auto5:[],Streamliner:[]}
 const bench=rivals(Object.keys(targets),1990100000,4,true,targets)
 run('train',{Variable:null},bench,1990110000,modes,2,1500,q=>{
  const track=tracking(5000),buffer=[]
  const dest=samples[q.enemy.startsWith('Auto5')?'Auto5':'Streamliner']
  let last
  return f=>{
   if(!f?.alive||last===f.tick)return
   last=f.tick
   const s=track(f)
   if(!s.seen)return
   while(buffer.length&&s.t-buffer[0].t>32)buffer.shift()
   for(const b of buffer){
    const h=s.t-b.t
    if(h<6||h%3)continue
    for(const j of [0,1])dest.push([features(b,h,j),((j?s.body.y:s.body.x)-(j?b.y:b.x))/h])
   }
   if(s.t%3===0)buffer.push(s.body)
  }
 })
 const model=Object.fromEntries(Object.entries(samples).map(([k,a])=>[k,{n:a.length,w:fit(a)}]))
 save(file('weights'),model)
 console.log(model)
}
if(import.meta.main)training()
