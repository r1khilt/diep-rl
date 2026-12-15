import {detector} from '../haloaim/index.js'
import {tracking} from './track.js'
import {plan} from './plan.js'
import {guidance} from './predict.js'

export function createAuk(p,side,prior){
 const observe=tracking(side),earlier=detector(),route=plan(p)
 const guide=p.predict&&guidance(p.predict)
 let tick,out,changed=false
 const act=f=>{
   if(!f?.alive)return prior(f)
   if(tick===f.tick)return out
   tick=f.tick;changed=false
   const base=prior(f),s=observe(f)
   const recognized=p.detect==='prior'?earlier(f):p.detect==='either'?earlier(f)||s.paired:s.paired
   const enabled=recognized&&!(p.skipHalf&&s.half||p.onlyGaps&&!s.gaps||p.big&&!s.big||p.halfOnly&&!s.half)
   out=enabled&&!p.keep?route(s,base):base
   if(guide)out=guide(f,s,out,enabled)
   changed=out.dx!==base.dx||out.dy!==base.dy||out.aimX!==base.aimX||out.aimY!==base.aimY
   return out
 }
 act.changed=()=>changed
 return act
}
