// Approximate how many hostile disks can reach each trajectory, allowing
// friendly disks to spend their remaining strength on an earlier crossing.
import {z,accel} from '../builds.js'
import {link} from '../spindrift/evade.js'
import {dirs} from '../breakwater/plan.js'

const horizon=30,step=10*accel(0)
const coast=Array.from({length:horizon+1},(_,t)=>9*(1-.9**t))
const speed=level=>z*(20+3*level)
export const clip=(x,b=1)=>Math.max(-b,Math.min(b,x))

function arc(q,x,y,rate){
  const row={x:new Float64Array(horizon+1),y:new Float64Array(horizon+1),r:q.r,
    left:q.r===14?1:.6,events:[]}
  for(let i=0;i<=horizon;i++){
    const d=rate*i+(q.speed-rate)*coast[i]
    row.x[i]=x+d*q.u
    row.y[i]=y+d*q.w
  }
  return row
}
export function crossing(foes,ours,discount){
  if(!discount)return
  const pairs=[]
  for(const a of foes)for(const b of ours){
    const r=(a.r+b.r)**2
    for(let j=1;j<=horizon;j++){
      const x=a.x[j]-b.x[j],y=a.y[j]-b.y[j]
      if(x*x+y*y<r){
        pairs.push({a,b,j})
        break
      }
    }
  }
  pairs.sort((a,b)=>a.j-b.j)
  for(const {a,b,j} of pairs){
    const used=Math.min(a.left,b.left)
    if(used<=0)continue
    a.left-=used
    b.left-=used
    a.events.push({j,amount:used*discount})
  }
}
export function vision(level){
  const own=speed(level)
  let seen=[],home=[]
  return (f,dt,other,discount)=>{
    const cruise=speed(other)
    seen=link(f,seen,dt,cruise)
    home=discount?link(f,home,dt,own,2):[]
    const foes=[],ours=[]
    for(const q of seen){
      if(!q.speed)continue
      const x=q.x-f.gridX,y=q.y-f.gridY
      if(x*q.u+y*q.w>30||Math.abs(x*q.w-y*q.u)>245)continue
      foes.push(arc(q,x,y,cruise))
    }
    if(foes.length)for(const q of home){
      if(!q.speed)continue
      const x=q.x-f.gridX,y=q.y-f.gridY
      if(x*x+y*y>630**2)continue
      ours.push(arc(q,x,y,own))
    }
    crossing(foes,ours,discount)
    return foes
  }
}
export function cost(s,foes){
  const {ux,uy,last,delay}=s
  const m=Math.hypot(last.dx,last.dy)||1
  const risk=new Float64Array(9),peak=new Float64Array(9)
  for(const q of foes){
    peak.fill(0)
    let strength=q.r===14?1:.6,k=0
    for(let j=2;j<=horizon;j+=2){
      while(k<q.events.length&&q.events[k].j<j)strength-=q.events[k++].amount
      if(strength<.01)break
      const t=Math.max(0,j-delay)
      const advance=step*(t-coast[t])
      const prior=step*(j-coast[j])-advance
      const x=q.x[j]-ux*coast[j]-last.dx*prior/m
      const y=q.y[j]-uy*coast[j]-last.dy*prior/m
      if(x*x+y*y>(advance+115)**2)continue
      const power=strength*(1-j/48)
      for(let i=0;i<9;i++){
        const v=dirs[i],a=x-advance*v.x,b=y-advance*v.y
        const d=(a*a+b*b)/(q.r+40)**2
        if(d<6)peak[i]=Math.max(peak[i],power/(1+d*d))
      }
    }
    for(let i=0;i<9;i++)risk[i]+=peak[i]
  }
  return risk
}
export function steer(s,a,p,risk){
  const {t,x,y,nx,ny,ux,uy,d,level,edge,heat,last}=s
  const turn=s.hand*(Math.floor(t/p.period)%2?1:-1)
  const advance=clip((d-p.gap)/140)
  const drive=p.drive*advance
  const crossed=nx*a.dy-ny*a.dx
  const around=p.slide*(p.track&&Math.abs(crossed)>.2?Math.sign(crossed):turn)
  const dx=drive*nx-around*ny+p.trust*a.dx,dy=drive*ny+around*nx+p.trust*a.dy
  const fear=p.avoid*(1+2*heat+.1*(7-level))
  let best=-Infinity,id=4
  for(let i=0;i<dirs.length;i++){
    const v=dirs[i]
    const stuck=clip(Math.max(Math.abs(x+ux*7+v.x*80),Math.abs(y+uy*7+v.y*80))+60-edge,120)
    const visibility=Math.max(0,Math.abs(d*ny-90*v.y)-486)/100
    const stable=v.dx===last.dx&&v.dy===last.dy
    const value=v.x*dx+v.y*dy+(stable?p.hold:0)-fear*risk[i]-.025*Math.max(0,stuck)-visibility
    if(value>best){best=value;id=i}
  }
  const {dx:u,dy:v}=dirs[id]
  return a.dx===u&&a.dy===v?a:{...a,dx:u,dy:v}
}
