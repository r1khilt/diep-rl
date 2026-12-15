// An option can change aim, movement or both for at most one interval.
// The frozen pilot still observes every delivery. The option policy gets
// no player labels, enemy health, session configuration or reward.
import {gauge} from '../knot/gauge.js'
import {clock} from '../kittiwake/clock.js'
import {sensor} from '../sextant/sense.js'
import {scene,predictor} from '../gust/index.js'
import {flight} from '../ballast/index.js'
import {z} from '../builds.js'
import {vision,cost,steer,clip} from '../pulsar/path.js'
import {defaults,options} from '../pulsar/index.js'

export const actions=['Keep','Guard','Nudge','Follow','Reverse','Angle','Press','Withdraw','Dash','Lead','Wait']
const controlled=(settings,lead=0)=>({...defaults,...settings,lead})
const moves=[null,controlled({}),controlled(options.Nudge),
  controlled({gap:255,drive:3.1,slide:.32,avoid:6,trust:.95},.62),
  controlled({gap:295,drive:2.4,slide:-1.8,avoid:6.5,trust:.8}),
  controlled({gap:305,drive:2.3,track:false,period:48,slide:2.3,avoid:6.9},.95),
  controlled({gap:226,drive:3.8,slide:1.75,avoid:4.7,trust:.95}),
  controlled({gap:500,drive:4.2,slide:1.4,avoid:9,trust:.75}),
  controlled({gap:172,drive:4.8,slide:.5,avoid:5.5,trust:.4},-.38),
  controlled({drive:0},.95),controlled({drive:0},-.80)]
const pack=v=>Math.round(60*clip(v,2))
export const interval=148

function compensate(s,a,lead){
  // Keep the wing choice of the frozen pilot. Correct for the extra travel
  // time of the slower build, using visible lateral motion.
  const h=flight(s.d,2)-flight(s.d,5)
  const turn=clip(lead*Math.atan2((s.nx*s.vy-s.ny*s.vx)*h,s.d),.19)
  if(Math.abs(turn)<.004)return a
  const b=Math.atan2(a.aimY*540,a.aimX*960)+turn
  return {...a,aimX:.55*Math.cos(b),aimY:.55*960/540*Math.sin(b)}
}
export function decision(s,l,a,hp,heat,choice,largest,level,risk,pressure,momentum){
  const x=scene(s,l,a,hp,heat,choice,largest)
  x[4]=pack(s.t/1000)
  x[24]=pack(level/7)
  x[25]=pack(pressure/9)
  x[26]=pack(momentum/4)
  x[27]=pack(Math.min(...risk))
  x[28]=pack(Math.max(...risk)-Math.min(...risk))
  return x
}
export function createQuasar(cfg,side,base,stats,policy){
  const {stride=interval,warm=240,constant,minimum=0,maximum=7,stop=1500}=cfg
  if(!Number.isFinite(side)||side<=0||stats?.join()!=='0,7,7,7,2,6,4,0'||
     ![stride,warm,stop].every(Number.isSafeInteger)||stride<32||stride>240||
     warm<32||stop<warm||stop>3000||![minimum,maximum].every(Number.isFinite)||
     minimum<0||maximum<minimum||maximum>7||
     (constant!==undefined&&(!Number.isInteger(constant)||!actions[constant])))
    throw Error('Invalid Quasar policy')
  const select=policy??(constant===undefined?predictor(cfg):()=>constant)
  const identify=gauge(),timer=clock(),observe=sensor(side*z/2),track=vision(2)
  let last=-Infinity,out,hp=1,heat=0,hit=-Infinity,pressure=0,momentum=0,level,hand
  let visits=0,changes=0,choice=0,next=warm,until=-Infinity
  function act(f){
    if(!f?.alive)return base(f)
    if(last===f.tick)return out
    last=f.tick
    const a=base(f),prev=out
    out=a
    if(level===undefined){
      const q=identify(f)
      if(q.confirmed&&q.accepted>=4&&2*q.accepted>q.n)level=q.level
    }
    if(level!==undefined&&(level<minimum||level>maximum))return a
    const l=timer.observe(f)
    const finish=b=>out=timer.remember(l,b)
    const {t,dt}=l
    if(t>=stop)return a
    const damage=Math.max(0,hp-f.healthFraction)
    hp=f.healthFraction
    if(damage>.005)hit=t
    heat=clip(heat*.968**dt+damage)
    if(level===undefined||t<warm-40)return finish(a)
    // Count near passes only on delivered frames. No collision flag or
    // opponent health enters the estimates, even in the training runner.
    const s=observe(f,l),foes=track(f,dt||1,level,defaults.discount)
    pressure*=.996**dt
    momentum*=.96**dt
    if(s?.age===0)for(const q of f.entities){
      if(q.self||q.color!==2||q.sides!==1||(q.radius!==10&&q.radius!==14))continue
      const d=(q.x-s.rx)**2+(q.y-s.ry)**2
      if(d<73**2){
        const weight=(q.radius===14?1:.6)*(1-d/73**2)
        pressure+=weight
        momentum+=weight
      }
    }
    if(!s||s.age>0||s.d<65||!prev||!a.fire||hp<.28||t-hit<14||t<warm)return finish(a)
    hand??=Math.sign(s.nx*a.dy-s.ny*a.dx)||1
    const delay=Math.max(1,Math.min(12,Math.round((l.irregular?l.mean:l.c.offset)-1)))
    const state={...s,hand,delay,level,heat,last:prev}
    const risk=cost(state,foes)
    if(t>=next){
      const x=decision(s,l,a,hp,heat,visits?choice:-1,l.peak,level,risk,pressure,momentum)
      choice=select(x,t,visits)
      if(!Number.isSafeInteger(choice)||!actions[choice])throw Error('Invalid Quasar decision')
      visits++
      next=until=t+stride
    }
    if(!choice||t>=until)return finish(a)
    const p=moves[choice]
    if(choice===8&&hp<.55||choice===6&&hp<.42)return finish(a)
    const b=p.drive&&hp>=.35?steer(state,a,p,risk):a
    const c=p.lead?compensate(s,b,p.lead):b
    if(c!==a)changes++
    return finish(c)
  }
  act.sample=()=>({visits,changes,level})
  return act
}
export function equip(pilot,quasar){
  return {build:pilot.build,pilot,quasar}
}
export function create({build,pilot,quasar},side,factory){
  if(!pilot||pilot.quasar||build?.tank!==42||pilot.build?.tank!==42||
     build.stats?.join()!==pilot.build.stats?.join()||!quasar||typeof quasar!=='object'||
     Array.isArray(quasar)||Object.keys(quasar).some(k=>!['stride','warm','constant','minimum','maximum','stop','nets','margin','fallback'].includes(k)))
    throw Error('Incompatible Quasar pilot')
  return createQuasar(quasar,side,factory(pilot,side),build.stats)
}
