import {everyOther} from './cadence.js'
import {watch,steer} from './track.js'
import {z} from '../builds.js'
import {createGlint} from '../glint/index.js'

// Match a small leading circle to a larger trailing circle. Require both
// tracks to run toward the camera, with an ordered gap along their path.
export function detector(){
 let last=[],tick,active=false
 return f=>{
   if(active)return true
   const dt=f.tick-tick,current=[]
   for(const q of f.entities){
     if(q.self||q.color!==15||q.sides!==1||![10,14,17].includes(q.radius))continue
     const x=f.gridX+q.x,y=f.gridY+q.y
     const row={x,y,r:q.radius}
     current.push(row)
     if(dt>=1&&dt<=5)for(const p of last){
       if(p.r!==row.r)continue
       const u=(x-p.x)/dt,v=(y-p.y)/dt,s=Math.hypot(u,v)
       if(s<29||s>46||q.x*u+q.y*v>=0)continue
       row.u=u/s;row.v=v/s;row.s=s
     }
   }
   tick=f.tick;last=current
   for(const a of current)for(const b of current){
     if(a.r>=b.r||!a.s||!b.s||b.s<34||a.u*b.u+a.v*b.v<.86)continue
     const dx=a.x-b.x,dy=a.y-b.y,gap=dx*a.u+dy*a.v
     if(gap>=78&&gap<=290&&Math.abs(dx*a.v-dy*a.u)<96)return active=true
   }
   return false
 }
}

// Only the alternate Glint tracker sees normalized radii. Keep the
// fallback on the original camera, including all occlusions and shapes.
export function normalize(f){
 const entities=[]
 for(const q of f.entities){
   if(q.self||q.color!==15||q.radius===34||q.radius===14)entities.push(q)
   else if(q.sides===1&&(q.radius===10||q.radius===17))entities.push({...q,radius:14})
 }
 return {...f,entities}
}
export function createHaloAim(weights,side,base){
 const detect=detector(),track=weights.haloaim.track&&watch(side*z/2)
 const hold=weights.haloaim.cadence&&everyOther()
 // On a two-tick feed the optional Plover rule requires the third size
 // of the sequence as well as the existing paired-track detector.
 const third=weights.haloaim.third
 if(third!==undefined&&(typeof third!=='boolean'||!hold))throw Error('Third-size filter requires the cadence guard')
 let raw,last,command,trigger,changes=0,observed=false
 const alt=createGlint({...weights,glint:{...weights.glint,...weights.haloaim}},side,()=>raw)
 const act=f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return command
   last=f.tick
   raw=base(f)
   const state=track&&track(f)
   const defer=hold&&hold(f.tick)
   if(third&&defer&&!observed)observed=f.entities.some(q=>q.color===15&&!q.self&&q.sides===1&&q.radius===17)
   if(!detect(f)||(defer&&!observed))return command=raw
   trigger??=last
   command=alt(normalize(f))
   if(state)command=steer(state,command,weights.haloaim)
   if(command!==raw)changes++
   return command
 }
 act.sample=()=>({trigger,changes})
 return act
}
