import {watch} from '../bastion/index.js'
import {z} from '../builds.js'
import {targets,dev} from './field.js'
import {run,file} from './games.js'
import {state,inputs} from './features.js'
import {fit} from './fit.js'
import {save} from '../../season6/common.js'
import {options} from '../../season6/duel.js'
import {modes} from '../polar/bench.js'
export function train(){
 const samples=[]
 run('train',{Variable:null},targets,2030010000,dev,4,1500,q=>{
  const look=watch(),buffer=[],edge=options(q.seed,modes[q.condition].condition).side*z/2
  let last
  return (f,a)=>{
   if(!f?.alive||last===f.tick)return
   last=f.tick
   const s=look(f)
   if(!s||s.age)return
   while(buffer.length&&s.t-buffer[0].t>40)buffer.shift()
   for(const b of buffer){
    const h=s.t-b.t
    if(h<5||h%3)continue
    for(let j=0;j<2;j++)samples.push([inputs(b.axes[j],h),((j?s.b:s.a)-(j?b.y:b.x))/h])
   }
   if(s.t%4===0)buffer.push({t:s.t,x:s.a,y:s.b,axes:state(s,a,edge)})
  }
 })
 const result={n:samples.length,w:fit(samples,50)}
 console.log(result)
 save(file('weights'),result)
}
if(import.meta.main)train()
