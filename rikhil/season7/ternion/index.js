import {bearing} from './bearing.js'
import {z,accel} from '../builds.js'
import {gauge} from '../knot/gauge.js'
import {link} from '../spindrift/evade.js'
const clip=(x,r=1)=>Math.max(-r,Math.min(r,x))
const coast=Array.from({length:54},(_,t)=>9*(1-.9**t))
const dirs=Array.from({length:9},(_,i)=>{
  const dx=i%3-1,dy=Math.floor(i/3)-1,n=Math.hypot(dx,dy)||1
  return {dx,dy,x:dx/n,y:dy/n}
})
export const tactics=[null,
  {gap:605,avoid:12,turn:77,slide:1.7,drive:2.4,trust:.28},
  {gap:725,avoid:8,turn:120,slide:.65,drive:3.5,trust:.2},
  {gap:350,avoid:8,turn:34,slide:1.55,drive:2.4,trust:.3},
  {gap:510,avoid:11,turn:37,slide:2.45,drive:2.5,trust:.16},
  {gap:470,avoid:17,turn:96,slide:.3,drive:1,trust:.95},
  {gap:575,avoid:8,turn:300,slide:2.7,drive:1.7,trust:0}
]
const speed=10*accel(0)
function policyEdge(x,y,e){
  const wall=a=>clip((Math.abs(a)+120-e)/110,1)
  return Math.max(0,wall(x),wall(y))
}
function motion(p,s,a,old,level,prior,age,hand){
  const {x,y,ux,uy,nx,ny,d,e}=s
  const cruise=(20+3*level)*z
  const m=Math.hypot(prior.dx,prior.dy)||1
  const risks=new Float64Array(9),peak=new Float64Array(9)
  // Accumulate one penalty per incoming track and blend two possible
  // command delays. The last actual movement continues during transit.
  for(const q of old){
    const X=q.x-x,Y=q.y-y
    if(!q.speed||X*q.u+Y*q.w>=0)continue
    peak.fill(0)
    for(let h=6;h<=42;h+=3){
      const travel=cruise*h+coast[h]*(q.speed-cruise)
      const px=X+travel*q.u-coast[h]*ux,py=Y+travel*q.w-coast[h]*uy
      if(px*px+py*py>(speed*h+98)**2)continue
      for(let delay=3;delay<=7;delay+=4){
        const f=Math.max(0,h-delay)
        const reach=speed*(f-coast[f])
        const commit=speed*(h-coast[h])-reach
        const bx=px-commit*prior.dx/m,by=py-commit*prior.dy/m
        for(let i=0;i<9;i++){
          const v=dirs[i]
          const dx=bx-v.x*reach,dy=by-v.y*reach,r=(dx*dx+dy*dy)/2450
          if(r<6)peak[i]=Math.max(peak[i],(1-h/65)/(1+r*r))
        }
      }
    }
    for(let i=0;i<9;i++)risks[i]+=peak[i]*(q.r===14?1:.62)
  }
  const advance=clip((d-p.gap)/120)*p.drive
  const slide=hand*(Math.floor(age/p.turn)%2?-1:1)*p.slide
  const mx=advance*nx-slide*ny+p.trust*a.dx
  const my=advance*ny+slide*nx+p.trust*a.dy
  let best=-Infinity,choice
  for(let i=0;i<9;i++){
    const v=dirs[i],wall=policyEdge(x+7*ux+95*v.x,y+7*uy+95*v.y,e)
    const vertical=Math.max(0,(Math.abs(ny*d-110*v.y)-480)/150)
    const score=v.x*mx+v.y*my-p.avoid*risks[i]-2.8*wall-.85*vertical
    if(score>best){choice=v;best=score}
  }
  return choice.dx===a.dx&&choice.dy===a.dy?a:{...a,dx:choice.dx,dy:choice.dy}
}
export function createTernion(cfg,side,pilot,choose){
  const read=gauge(),e=side*z/2
  const aim=bearing(e)
  let last,out,prev,level,prior,tracks=[],one=false,two=false,active=false
  let start=null,lastPick=0,action=0,hand=1,at=0,next=0,changes=0,heat=0,hp=1
  const log=[]
  const act=f=>{
    if(!f?.alive)return pilot(f)
    if(last===f.tick)return out
    const t=f.tick,dt=t-last
    if(last!==undefined){one||=dt!==1;two||=dt!==2}
    last=t
    const a=pilot(f),x=f.gridX,y=f.gridY
    out=a
    const cadence=aim.observe(f)
    const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
    prev={x,y}
    heat=heat*.97**(dt||1)+Math.max(0,hp-f.healthFraction)
    hp=f.healthFraction
    if(!active){
      const q=read(f)
      if(q?.confirmed&&q.accepted>=3&&q.level<=2.35){level=q.level;active=true}
    }
    if(!active||!one||!two)return aim.remember(a)
    tracks=link(f,tracks,dt,(20+3*level)*z)
    const b=f.entities.find(q=>!q.self&&q.color===15&&q.radius===34&&q.sides===1)
    if(!b||!a.fire){prior=a;return aim.remember(a)}
    const d=Math.max(1,Math.hypot(b.x,b.y)),nx=b.x/d,ny=b.y/d
    const s={x,y,ux,uy,nx,ny,d,e}
    start??=t
    if(t>=next){
      let left=0,right=0,mass=0
      for(const q of tracks){
        const A=q.x-x,B=q.y-y
        if(A*A+B*B>390**2)continue
        if(nx*B-ny*A>0)left++;else right++
        if(q.speed&&q.u*A+q.w*B<0)mass++
      }
      const vector=[hp,heat,level/2.35,d/700,(nx*ux+ny*uy)/6,
        Math.abs(nx*uy-ny*ux)/6,Math.max(Math.abs(x),Math.abs(y))/e,
        Math.max(Math.abs(x+b.x),Math.abs(y+b.y))/e,(nx*x+ny*y)/e,Math.abs(ny),
        mass/6,Math.abs(left-right)/6,action/10,...cadence]
      const code=choose?choose(vector,log.length):cfg.fixed
      if(log.length===0||code!==action){hand=Math.sign(nx*a.dy-ny*a.dx)||1;at=t}
      action=code
      lastPick=t
      next=t+(cfg.span??2500)
      log.push({t,vector:cfg.fixed<=6&&!cfg.span?vector.slice(0,13):vector,action})
    }
    if(action&&action<=6)out=motion(tactics[action],s,a,tracks,level,prior??a,t-at,hand)
    if(action===7||action===8||action===9)out=aim.align(a,action===8?.22:.58,action===8?1.65:1)
    if(action===9||action===10)out=motion(tactics[6],s,out,tracks,level,prior??a,t-at,hand)
    if(action===12&&t-lastPick<76)out=motion(tactics[3],s,a,tracks,level,prior??a,t-at,hand)
    if(action===11){
      const k=clip((d-470)/85)*.8
      const mx=a.dx+k*nx-.45*hand*ny,my=a.dy+k*ny+.45*hand*nx
      const bound=.383*Math.hypot(mx,my)
      const dx=Math.abs(mx)>bound?Math.sign(mx):0,dy=Math.abs(my)>bound?Math.sign(my):0
      if(dx!==a.dx||dy!==a.dy)out={...a,dx,dy}
    }
    prior=out
    if(out!==a)changes++
    return aim.remember(out)
  }
  act.sample=()=>cfg.span?{start,changes,log,hp}:{start,changes,log}
  act.usage=()=>changes
  return act
}
