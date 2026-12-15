import {calibrator,groupAt} from '../phase/lock.js'

// Each command at a stable two-tick cadence controls a pair of possible
// release times. Either a release on the command or one tick later belongs
// to it. Phase's nearest-tick choice is retained for irregular sampling.
export function release(s,t){
  const phase=(t+s.delay-s.offset+s.period)%s.period
  let best=Infinity,group=0
  for(let k=0;k<s.times.length;k++){
    const diff=(s.times[k]-phase+s.period)%s.period
    if(diff<best){group=k;best=diff}
  }
  return {group,skip:best,active:best<2}
}

export function timing(){
  const clock=calibrator()
  let evidence=0,prior
  const observe=(f,t)=>{
    const row=f.entities.filter(o=>!o.self&&o.color===2&&o.sides===1&&(o.radius===10||o.radius===14)&&o.x**2+o.y**2<73**2)
    const state=clock.observe(t,row)
    if(state.half&&row.length===1&&row[0].radius===14&&t>=2&&t<=10)prior=t
    if(state.half&&t>0)evidence++
    if(state.points<3)return
    if(state.half&&evidence>=6){
      const delay=prior??4
      const shot=release({...state,delay},t)
      return {...shot,delay:delay+(shot.active?shot.skip:0),kind:'stable'}
    }
    if(state.jitter)return {kind:'jitter',group:groupAt(state,t,{center:1}),delay:state.delay,active:true}
  }
  return {observe,remember:clock.remember}
}
