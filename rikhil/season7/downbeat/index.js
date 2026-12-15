// Test a single pause at the beginning of an observed 16-tick cycle.
// No simulation clock, opponent build, profile or game label is available.
import {fan} from '../prismarc/index.js'

export function createDownbeat(weights,side,create){
  const {downbeat:cfg,...pilot}=weights
  const {wait,warm=48,space=0,reset=true,pause=true}=cfg
  if(pilot.build?.tank!==42||pilot.build.stats[1]!==7||
      !Number.isSafeInteger(wait)||wait<2||wait>15||
      !Number.isSafeInteger(warm)||warm<32||warm>1200||warm%16||
      !Number.isFinite(space)||space<0||space>1000||
      typeof reset!=='boolean'||typeof pause!=='boolean'||(!reset&&!pause))
    throw Error('Invalid Downbeat controller')
  const detect=fan(),history=[]
  let play=create(pilot,side),first,last,action,at=null,until=0,seen=false
  let locked=0,off=false
  const act=f=>{
    if(!f?.alive)return play(f)
    if(last===f.tick)return action
    const dt=last===undefined?1:f.tick-last
    const t=f.tick-(first??=f.tick)
    last=f.tick
    if(at!==null){
      const a=play(f)
      return action=pause&&t<until?{...a,fire:false}:a
    }
    if(!off&&(dt!==1||t>warm+240)){
      history.length=0
      off=true
    }
    if(off)return action=play(f)
    if(!seen)seen=detect(f)
    if(t%16===2){
      const center=f.entities.some(q=>!q.self&&q.color===2&&q.sides===1&&q.radius===14&&
        Math.abs(Math.hypot(q.x,q.y)-65)<12)
      locked=center?locked+1:0
    }
    const body=seen&&t%16===0&&t>=warm&&locked>=2&&
      f.entities.find(q=>!q.self&&q.color===15&&q.sides===1&&q.radius===34)
    const a=play(f)
    if(body&&Math.hypot(body.x,body.y)>=space&&a.fire){
      at=t
      until=t+wait
      if(reset){
        // Rebuild the frozen pilot with an origin congruent to the new
        // cycle. Its warmup commands are never delivered to the simulator.
        const fresh=create(pilot,side)
        for(const frame of history)if(frame.tick-first>=t-96+wait&&frame.tick-first>=wait)fresh(frame)
        play=fresh
        action=play(f)
      }else action=a
      history.length=0
      if(pause)action={...action,fire:false}
      return action
    }
    history.push(f)
    if(history.length>96)history.shift()
    return action=a
  }
  act.sample=()=>({at,seen,locked,off})
  return act
}
