// Reuse camera tracks and collision forecasts. A steering command can only
// change the tail of the trajectory after previously issued inputs settle.
import {tracks} from '../../swell/track.js'
import {forecast,horizon,coast} from '../../ripple/lanes.js'
import {dirs} from '../../breakwater/plan.js'
import {accel} from '../../builds.js'

export function steering(build){
  const speed=10*accel(build.stats[0])
  const history=[]
  let previous=[],last
  function remember(t,a){
    const length=Math.hypot(a.dx,a.dy)||1
    history.unshift({t,x:a.dx/length,y:a.dy/length})
    if(history.length>20)history.pop()
    return a
  }
  function choose(f,s,q,p,a){
    const {ux,uy,t,x,y}=s
    previous=tracks(f,previous,t-last,{rx:q.x-x,ry:q.y-y,ux,uy,vx:q.vx,vy:q.vy},{fresh:true})
    last=t
    const {foes}=forecast(previous,.56)
    const delay=Math.round(p.motion??p.fixed)
    const px=[],py=[],reach=[]
    let vx=ux,vy=uy,dx=0,dy=0
    for(let h=1;h<=horizon;h++){
      const cmd=h<=delay?history.find(o=>o.t<=t+h-delay-1):null
      vx=.9*vx+.1*speed*p.queue*(cmd?.x??0)
      vy=.9*vy+.1*speed*p.queue*(cmd?.y??0)
      px[h]=dx+=vx
      py[h]=dy+=vy
      reach[h]=h<=delay?0:speed*(h-delay-coast[h-delay])
    }
    const risk=new Float64Array(9),near=new Float64Array(9)
    for(const o of foes){
      if(o.ax*o.u+o.ay*o.v>=0)continue
      near.fill(0)
      const safe=34+o.r+p.margin
      for(let h=delay+1;h<=horizon;h++){
        const x=o.px[h]-px[h],y=o.py[h]-py[h],k=reach[h]
        if(x*x+y*y>(k+1.42*safe)**2)continue
        for(let i=0;i<9;i++){
          const r=((x-dirs[i].x*k)**2+(y-dirs[i].y*k)**2)/safe**2
          if(r<2)near[i]=Math.max(near[i],(1-h/38)*(2-r)/(.4+r)*(.18*o.power+.82*o.bank[h]))
        }
      }
      for(let i=0;i<9;i++)risk[i]+=near[i]
    }
    let value=-Infinity,best
    for(let i=0;i<9;i++){
      const dir=dirs[i],score=a.dx*dir.x+a.dy*dir.y-p.danger*risk[i]
      if(score>value){value=score;best=dir}
    }
    return {...a,dx:best.dx,dy:best.dy}
  }
  return {choose,remember}
}
