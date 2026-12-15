// Receding-horizon movement search for delayed mirrors. Each path can
// switch direction once, six ticks after the first controllable input.
import {accel} from '../builds.js'
import {dirs} from '../breakwater/plan.js'
import {clip} from '../pulsar/path.js'

const speed=10*accel(0),coast=Array.from({length:32},(_,t)=>9*(1-.9**t))
const column=Array.from({length:9},(_,j)=>[j,...Array.from({length:9},(_,i)=>i).filter(i=>i!==j)])
function paths(step){
  const list=[]
  for(const [i,a] of dirs.entries())for(const j of (step?column[i]:[i])){
    const b=dirs[j],x=[],y=[]
    for(let t=0;t<=28;t++){
      const l=Math.max(0,t-step),part=step?speed*(l-coast[l]):0
      const early=speed*(t-coast[t])-part
      x.push(early*a.x+part*b.x)
      y.push(early*a.y+part*b.y)
    }
    list.push({x,y,a,b})
  }
  return list
}
const bend=paths(6),fixed=paths(0)

// Only relative displacements matter. Remove the bot's queued motion
// before considering what any newly transmitted command could change.
export function hazards(state,foes,start,p){
  const {delay,here}=state,horizon=Math.min(24,30-delay)
  const useful=[]
  for(const q of foes){
    const frames=[]
    let bank=q.r===14?1:.6,k=0
    for(let t=1;t<=horizon;t+=2){
      const j=delay+t
      while(k<q.events.length&&q.events[k].j<j)bank-=q.events[k++].amount
      if(bank<.015)break
      const x=q.x[j]-start.x+here.x-start.u*coast[t]
      const y=q.y[j]-start.y+here.y-start.v*coast[t]
      const r=34+q.r+p.space+.26*t
      if(x*x+y*y>(r*1.9+speed*(t-coast[t]))**2)continue
      frames.push({x,y,t,scale:1/(r*r),power:bank*(1-t/36)})
    }
    if(frames.length)useful.push(frames)
  }
  return useful
}

function damage(path,tracks){
  let risk=0
  for(const points of tracks){
    let peak=0
    for(const q of points){
      const d=((q.x-path.x[q.t])**2+(q.y-path.y[q.t])**2)*q.scale
      if(d<4)peak=Math.max(peak,q.power/(1+d*d*d))
    }
    risk+=peak
  }
  return risk
}
export function plan(state,foes,p,a){
  const {edge,delay,here,last,enemy,heat,t}=state
  const start=p.learn?state.adjusted:state.raw
  const rows=hazards(state,foes,start,p)
  if(!rows.length&&p.only)return a
  const horizon=Math.min(22,30-delay)
  const x=start.x+coast[horizon]*start.u,y=start.y+coast[horizon]*start.v
  const rx=enemy.x+enemy.u*(delay+8)-x,ry=enemy.y+enemy.v*(delay+8)-y
  const d=Math.max(1,Math.hypot(rx,ry)),nx=rx/d,ny=ry/d
  const gap=p.gap+Math.min(80,140*heat)
  const drive=p.drive*clip((d-gap)/105)
  const orbit=nx*a.dy-ny*a.dx
  const sign=Math.abs(orbit)>.27?Math.sign(orbit):Math.floor(t/56)%2?1:-1
  const mx=drive*nx-sign*p.slide*ny+p.trust*a.dx,my=drive*ny+sign*p.slide*nx+p.trust*a.dy
  const move=p.turn&&rows.length?bend:fixed
  const prior=here.x*here.x+here.y*here.y
  let best=-Infinity,choice
  for(const path of move){
    const {a:r,b}=path
    const xx=x+path.x[horizon],yy=y+path.y[horizon]
    const wall=Math.max(0,Math.max(Math.abs(xx),Math.abs(yy))-edge+45)/65
    const off=Math.max(0,Math.abs(enemy.y-yy)-470)/120
    const center=(xx*xx+yy*yy-prior)/(edge*115)
    const risk=damage(path,rows)
    const changed=r!==b
    const score=.6*(mx*r.x+my*r.y)+.4*(mx*b.x+my*b.y)
      +(last.dx===r.dx&&last.dy===r.dy?p.hold:0)
      -p.avoid*(1+heat*1.6)*risk-3*wall-.12*center-off-(changed?.16:0)
    if(score>best){best=score;choice=r}
  }
  return choice.dx===a.dx&&choice.dy===a.dy?a:{...a,dx:choice.dx,dy:choice.dy}
}
