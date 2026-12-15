import {watch,createPincer} from '../pincer/index.js'
import {escortPlanner} from './escort.js'
import {planner} from './wind.js'
export const ordinary={crossfire:true,depth:208,flank:178,split:30,pulse:140,brake:7,avoid:2,timing:{delay:4,window:1}}
// The headquarters can release primary fire, leaving the game's autonomous
// behavior active while fresh camera sightings are absent.
export function createOsprey({build,osprey:p},side){
 if(p.volley){
   const normal=createOsprey({build,osprey:{}},side)
   const wind=createOsprey({build,osprey:{...p,volley:false}},side)
   let active=false
   return f=>{
     if(!f?.alive)return {}
     const b=wind(f)
     if(!active)active=f.entities.filter(o=>o.color===15&&o.sides===1&&o.radius===9).length>=p.volley
     return active?b:normal(f)
   }
 }
 const base=createPincer({build,quay:{...ordinary,...p.quay},pincer:{until:30,axis:'y',shove:5,...p.start}},side)
 const observe=watch(),steer=p.wind&&planner(build.stats,side,p.wind)
 const escort=p.escort&&escortPlanner(p.escort)
 let tick,cmd
 return f=>{
   if(!f?.alive)return {}
   if(tick===f.tick)return cmd
   tick=f.tick
   const a=base(f),s=observe(f)
   if(!s)return cmd=a
   let out=steer?steer(s,a):a
   if(escort)out=escort(s,out)
   if(s.t>=(p.wait??0)&&s.team.length>=(p.count??0)){
     if(p.auto==='all'||p.auto==='away'&&s.age>0||p.auto==='near'&&s.d<500||p.auto==='pulse'&&s.t%8>=3)
       out={...out,fire:false}
     if(p.auto==='memory'&&s.age>0&&s.age<80)
       out={...out,aimX:Math.max(-1,Math.min(1,.9*(s.a-s.x)/960)),aimY:Math.max(-1,Math.min(1,.9*(s.b-s.y)/540))}
   }
   if(p.launch&&s.t<p.launch.span){
     // Choose which side of the initial approach gets the first escort.
     const sign=(s.nx*s.sign.y>=0?1:-1)
     const phi=Math.atan2(s.ny,s.nx)+p.launch.arc*sign
     out={...out,aimX:.5*Math.cos(phi),aimY:480/540*Math.sin(phi)}
   }
   return cmd=out
 }
}
