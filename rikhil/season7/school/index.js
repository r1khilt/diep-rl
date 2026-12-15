import {orbit} from './orbit.js'
import {createKitehawk} from '../kitehawk/index.js'
import {watch} from '../pincer/index.js'
import {z} from '../builds.js'
import {associate,observeShots} from '../quay/index.js'
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const near=(x,y)=>Math.hypot(x,y)
export function createSchool({build,school},side){
  if(build.tank!==52)throw Error('Expected a Factory build')
  const base=createKitehawk({build,kitehawk:school.pilot},side)
  if(!school.aim&&!school.orbit)return base
  const track=watch(),p=school.aim,edge=side*z/2
  const steer=school.orbit&&orbit(edge,school.orbit)
  const period=Math.ceil(15*.914**build.stats[1])
  let tick,command,prior=[],irregular=false,dt0
  return f=>{
    if(!f?.alive)return {}
    if(f.tick===tick)return command
    const dt=tick===undefined?1:f.tick-tick
    if(tick!==undefined){
      dt0??=dt
      if(dt!==dt0)irregular=true
    }
    tick=f.tick
    const b=base(f),s=track(f)
    if(!s)return command=b
    const a=command=steer?steer(s,b):b
    if(!p)return a
    const {x,y,nx,ny,t,u,v,vx,vy,age,team}=s
    const shots=[]
    for(const o of f.entities)if(o.color===2&&o.radius===8&&o.sides===1&&!o.self)
      shots.push({x:x+o.x/.9,y:y+o.y/.9,r:8,friend:true,u:0,v:0,birth:t})
    associate(shots,prior,dt);prior=shots
    observeShots(team,shots,t,period)
    if(!team.length||age>p.stale||t<p.start)return a
    // The interval since a visible release is a per-minion clock.
    // Broaden the release window when delivered frames have gaps.
    const delay=irregular?(p.uncertain??5):dt0===2?(p.half??3):2
    const window=irregular?(p.scatter??2):dt0===2?(p.pair??1):p.window
    let mass=0,tx=0,ty=0
    for(const q of team){
      const phase=(t+delay-(q.last??q.birth-1)+period*2)%period
      const off=Math.min(phase,period-phase)
      if(off>window)continue
      const rx=q.x+q.u*(delay-1),ry=q.y+q.v*(delay-1)
      // The pursuer aims for a latent point between the current and
      // projected Factory. Integrate coasting before blending its heading.
      const ax0=s.a-x-u*(p.preview??0),ay0=s.b-y-v*(p.preview??0)
      const r=Math.max(1,near(ax0,ay0))
      const ux=p.preview?ax0/r:nx,uy=p.preview?ay0/r:ny
      let ax=s.a,ay=s.b
      for(let i=0;i<2;i++){
        const d=near(ax-rx,ay-ry)
        const h=delay+p.extra+p.lead*Math.max(0,(d-30-115*(1-Math.exp(-d/220)))/14.5)
        const drift=9*(1-.9**h),follow=p.follow*(h-drift)
        ax=clip(s.a+h*vx-follow*(vx+ux*(p.speed??6)),edge)
        ay=clip(s.b+h*vy-follow*(vy+uy*(p.speed??6)),edge)
      }
      const w=1/((1+off)*(90+near(ax-rx,ay-ry)))
      mass+=w
      tx+=w*ax;ty+=w*ay
    }
    if(!mass)return a
    return command={...a,fire:true,aimX:clip((tx/mass-x)*.9/960),aimY:clip((ty/mass-y)*.9/540)}
  }
}
