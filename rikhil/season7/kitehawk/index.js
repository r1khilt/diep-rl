import {veil} from "./veil.js"
import {dispatch} from "./context.js"
import {createOsprey} from '../osprey/index.js'
import {watch} from '../pincer/index.js'
import {squad} from './squad.js'
import {escape} from './escape.js'
export function createKitehawk({build,kitehawk:p},side){
 if(p.route)return dispatch({build,kitehawk:p},side,createKitehawk)
 const {volley,...pilot}=p
 const standard=volley&&createOsprey({build,osprey:{}},side)
 const base=createOsprey({build,osprey:pilot},side)
 const move=p.escape&&escape(build,side,p.escape)
 const hide=p.veil&&veil(build,side,p.veil)
 const group=p.squad&&squad(build,p.squad)
 const observe=watch()
 let active=!volley,tick,out
 return f=>{
   if(!f?.alive)return {}
   if(f.tick===tick)return out
   tick=f.tick
   let a=base(f)
   const s=observe(f)
   if(s){
     if(move&&s.t>=(p.engage??0))a=move(s,a)
     if(hide)a=hide(s,a)
     if(group){
       const g=group(f,s,a)
       if(s.t>=(p.startGroup??0)&&s.t<(p.stopGroup??1e6))a=g
     }
   }
   if(!active)active=f.entities.filter(o=>o.color===15&&o.sides===1&&o.radius===9).length>=volley
   return out=active?a:standard(f)
 }
}
