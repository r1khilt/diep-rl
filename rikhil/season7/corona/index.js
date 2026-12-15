import {choose,features} from './context.js'
import {createSchool} from '../school/index.js'
import {watch} from '../pincer/index.js'
import {gauge} from '../knot/gauge.js'
import {z,accel} from '../builds.js'
export const school={"build":{"tank":52,"stats":[5,7,7,7,7,0,0,0]},"school":{"pilot":{"wind":{"start":8,"shield":0.676,"hold":0.841,"screen":0.875,"trail":16,"range":655.169,"vertical":661.444,"turn":32,"cross":-2.754,"margin":9.478,"avoid":9.715,"wall":2.396,"stick":1.823,"drive":3.387,"stay":3.259,"orbit":0.165},"quay":{"split":77.028,"pressure":0.843,"depth":152.42,"pulse":47,"lead":0.657,"follow":1.902,"brake":9.994,"volley":8.685,"precision":10.381,"flank":291.529,"extra":1.56,"avoid":2.312},"launch":{"arc":-0.86,"span":1},"volley":3,"start":{"shove":4.216,"sweep":-2,"wall":0,"avoid":3.698,"until":29,"ahead":12,"cross":2.715,"ceiling":6,"range":575.062},"engage":8},"aim":{"start":1,"window":0,"lead":0.953,"follow":0.582,"extra":1.102,"preview":1.95,"speed":5.748,"stale":5,"half":3,"uncertain":5,"pair":1,"scatter":3}}}
export const estrel={"build":{"tank":52,"stats":[5,7,7,7,7,0,0,0]},"school":{"aim":{"start":1,"window":0,"lead":0.953,"follow":0.582,"extra":2.401,"preview":1.95,"speed":5.748,"stale":15,"half":3,"uncertain":5,"pair":1,"scatter":3},"pilot":{"wind":{"start":8,"shield":0.594,"hold":0.841,"screen":0.451,"trail":16,"range":655.169,"vertical":646.167,"turn":33,"cross":-2.754,"margin":9.478,"avoid":10.338,"wall":2.396,"stick":1.823,"drive":3.387,"stay":3.16,"orbit":0.165},"quay":{"split":77.028,"pressure":0.843,"depth":152.42,"pulse":47,"lead":0.657,"follow":1.902,"brake":10.092,"volley":8.685,"precision":10.381,"flank":291.529,"extra":1.56,"avoid":2.312},"launch":{"arc":-0.86,"span":1},"volley":3,"start":{"shove":5.244,"sweep":-2,"wall":0,"avoid":2.343,"until":29,"ahead":10,"cross":2.715,"ceiling":6,"range":575.062},"engage":8}}}
export const restored={build:school.build,school:{...school.school,pilot:estrel.school.pilot}}
const cap=(x,b=1)=>Math.min(b,Math.max(-b,x))
const dirs=Array.from({length:9},(_,j)=>{
 const dx=j%3-1,dy=Math.floor(j/3)-1,r=Math.hypot(dx,dy)||1
 return {dx,dy,x:dx/r,y:dy/r}
})
const coast=Array.from({length:48},(_,h)=>9*(1-.9**h))
const speed=10*accel(5)
export function sensor(){
 const track=watch(),meter=gauge()
 let dt,prev,odd=false
 return f=>{
  const s=track(f)
  const obs=meter({alive:true,tick:f.tick,gridX:f.gridX/.9,gridY:f.gridY/.9,
   entities:f.entities.filter(o=>!o.self&&o.color===15&&o.sides===1).map(o=>({...o,x:o.x/.9,y:o.y/.9,radius:Math.round(o.radius/.9)}))})
  if(prev!==undefined){
   dt??=f.tick-prev
   if(f.tick-prev!==dt)odd=true
  }
  prev=f.tick
  if(!s)return
  s.rate=odd?3:dt??1
  s.level=obs?.accepted>=2?obs.level:5
  s.certainty=obs?.accepted??0
  s.hp=f.healthFraction??1
  return s
 }
}
// Rank departures from the frozen direction. Project each visible hazard
// through drag and discount it only when an escort plausibly crosses first.
export function steer(s,a,p,edge,prior){
 const {x,y,u,v,nx,ny,d,team,rounds}=s
 const slow=cap((5-s.level)/4)
 const delay=s.rate===1?2:s.rate===2?3:5
 const risk=new Float64Array(9),peak=new Float64Array(9)
 const cruise=z*(20+3*s.level)
 const horizon=p.horizon??25
 for(const b of rounds){
  const rx=b.x-x,ry=b.y-y
  if(!b.known||rx*b.u+ry*b.v>=0||rx*rx+ry*ry>660**2)continue
  const ratio=Math.min(1,cruise/Math.hypot(b.u,b.v))
  peak.fill(0)
  let mass=b.r===13?1:.72
  const safe=(34+b.r/.9+p.margin)**2
  for(let h=delay+1;h<=horizon;h+=2){
   const c=coast[h],k=c+ratio*(h-c),m=speed*(h-delay-coast[h-delay])
   const bx=rx+k*b.u,by=ry+k*b.v
   if(mass>.9*(b.r===13?1:.72))for(const q of team)
    if((q.x-x+c*q.u-bx)**2+(q.y-y+c*q.v-by)**2<(17+b.r/.9)**2){mass*=p.leak;break}
   const dx=bx-c*u,dy=by-c*v
   if(dx*dx+dy*dy>(m+110)**2)continue
   for(let j=0;j<9;j++){
    const q=dirs[j],e=((dx-m*q.x)**2+(dy-m*q.y)**2)/safe
    if(e<2)peak[j]=Math.max(peak[j],mass*(1-h/44)*(2-e)/(.55+e))
   }
  }
  for(let j=0;j<9;j++)risk[j]+=peak[j]
 }
 let escort=0,depth=0,weight=0
 for(const q of team){
  const dx=q.x-x+7*(q.u-u),dy=q.y-y+7*(q.v-v),along=dx*nx+dy*ny,cross=dy*nx-dx*ny
  const w=1/(1+Math.abs(along-155)/240+Math.abs(cross)/120)
  escort+=w*cap(cross/105);depth+=w*cap((along-170)/170);weight+=w
 }
 const radial=p.press*cap((d-p.range)/150)+p.depth*depth/(.5+weight)+p.slow*slow+p.low*(1-s.hp)
 const orbit=p.cover*escort/(.5+weight)+p.lateral*cap((s.vy*nx-s.vx*ny)/4)
 const mx=nx*radial-ny*orbit,my=ny*radial+nx*orbit
 const h=24,c=coast[h],m=speed*(h-delay-coast[h-delay])
 let best=-Infinity,pick
 const base=Math.hypot(a.dx,a.dy)||1
 for(const [j,q] of dirs.entries()){
  const border=Math.max(0,Math.abs(x+u*c+m*q.x)-edge+80,Math.abs(y+v*c+m*q.y)-edge+80)
  const value=q.x*mx+q.y*my+p.stick*(q.x*prior.x+q.y*prior.y)+(q.x*a.dx+q.y*a.dy)/base
   -p.wall*border/50-p.risk*risk[j]+p.cross*Math.abs(q.x*ny-q.y*nx)
  if(value>best){best=value;pick=q}
 }
 return pick
}
export function createCorona(p,side,observe){
 if(p.corona){
  if(p.build?.tank!==52||p.build.stats?.join()!==school.build.stats.join())throw Error("Expected Corona Factory build")
  p=p.corona
  observe=undefined
 }
 const base=createSchool(p.original?school:p.estrel?estrel:restored,side)
 if(!p.residual&&!p.policy&&!observe)return base
 const read=sensor()
 let branch,r=p.residual
 let last,out,prior=dirs[4],changed=false
 const act=f=>{
  if(!f?.alive)return {}
  if(last===f.tick)return out
  last=f.tick
  const a=out=base(f),s=read(f)
  changed=false
  if(!s)return a
  if(p.blindSpeed){s.level=5;s.certainty=0}
  observe?.(s,a)
  if(p.policy&&!branch&&s.t>=20){
   branch=choose(p.policy,features(s))
   r=p.policy.arms[branch]?.residual
  }
  if(!r||s.t<r.start||s.age>12)return a
  const q=prior=steer(s,a,r,side*z/2,prior)
  changed=q.dx!==a.dx||q.dy!==a.dy
  return out={...a,dx:q.dx,dy:q.dy}
 }
 act.branch=()=>branch
 act.changed=()=>changed
 return act
}
