import {calibrator,groupAt} from '../phase/lock.js'
// The largest wing angles leave the pilot pointing obliquely away
// while one side still overlaps an escort. Maintain a chase only while
// the observed gap is too wide. Stop on new damage or a closing run.
export function sprint(p,pilot){
  const clock=calibrator()
  let first,last,out,previous,closing=0,hp=1,heat=0,locked=false,until=0,allow=0,changed=0,starts=0
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(last===f.tick)return out
    const dt=last===undefined?1:f.tick-last
    last=f.tick
    const t=f.tick-(first??=f.tick)
    const a=out=pilot(f),units=[],shots=[]
    let b
    for(const q of f.entities){
      if(q.self)continue
      if(q.color===2&&q.sides===1&&q.x*q.x+q.y*q.y<73**2)shots.push(q)
      if(q.color!==15)continue
      if(q.radius===31&&q.sides===4)b=q
      if(q.radius===17&&q.sides===1)units.push(q)
    }
    if(b&&units.length)locked=true
    const phase=clock.observe(t,shots)
    const finish=cmd=>out=clock.remember(t,cmd)
    heat=heat*.94**dt+Math.max(0,hp-f.healthFraction)
    hp=f.healthFraction
    if(!b||!locked||!a.fire)return finish(a)
    const d=Math.max(1,Math.hypot(b.x,b.y)),nx=b.x/d,ny=b.y/d
    if(t-previous?.t<=6)closing+=.17*((previous.d-d)/(t-previous.t)-closing)
    previous={d,t}
    if(t>=allow&&d>p.range&&t>=p.start&&closing<p.open&&heat<p.limit){
      until=t+p.duration;allow=until+p.recover;starts++
    }
    if(d<p.release||heat>=p.limit)until=t
    if(t>=until)return finish(a)
    const group=groupAt(phase,t,{center:1})
    if(group<p.group)return finish(a)
    let direction=Math.atan2(-ny,-nx)
    if(p.side){
      const wing=group*Math.PI/12
      let best=-Infinity,chosen
      for(const unit of units){
        const r=Math.max(1,Math.hypot(unit.x,unit.y))
        if(r>510)continue
        const phi=Math.atan2(unit.y,unit.x)
        for(const sign of [-1,1]){
          const angle=phi+wing*sign
          const score=-Math.cos(angle-Math.atan2(ny,nx))-.0009*r
          if(score>best){best=score;chosen=angle}
        }
      }
      if(best>p.threshold)direction=chosen
      else if(p.keep)return finish(a)
    }
    changed++
    return finish({...a,aimX:.55*Math.cos(direction),aimY:.55*960/540*Math.sin(direction)})
  }
  act.usage=()=>changed
  act.stats=()=>({changed,starts})
  return act
}
