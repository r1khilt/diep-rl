import {clip} from '../intercept/network.js'
import {slots} from '../drift/filter.js'
import {rad} from '../breakwater/fan.js'
import {accel} from '../builds.js'

export const actions=['Base','Align','Lead','Cut','Orbit','Range','Pursue']
const dirs=Array.from({length:9},(_,i)=>{
  const dx=i%3-1,dy=Math.floor(i/3)-1,n=Math.hypot(dx,dy)||1
  return {dx,dy,x:dx/n,y:dy/n}
})
const maxV=10*accel(0)
const coast=Array.from({length:40},(_,i)=>9*(1-.9**i))
const weights=[
  null,null,null,
  // target distance, side pressure, predicted crossing penalty, leading movement, turn interval
  [125,.32,1.55,1,26],[210,2.8,3,.45,49],[505,2.4,4.4,.55,29],[75,.22,.38,.8,25]
]
function drive(s,a,choice,delay){
  const {x,y,nx,ny,ux,uy,vx,vy,d,t,shots,edge}=s
  const [gap,slide,danger,lead,period]=weights[choice]
  const cost=new Float64Array(9),row=new Float64Array(9)
  for(const q of shots){
    const u=q.x-x,v=q.y-y
    if(!q.steps||u*u+v*v>590**2||u*q.u+v*q.v>0)continue
    const speed=Math.hypot(q.u,q.v)
    const ratio=Math.min(1,(q.r>=18?14:18)/speed)
    const r2=(34+q.r+(choice===5?25:16))**2
    row.fill(0)
    for(let h=delay+1;h<=27;h+=2){
      const advance=coast[h]+ratio*(h-coast[h])
      const reach=maxV*(h-delay-coast[h-delay])
      const ax=u+advance*q.u-ux*coast[h],ay=v+advance*q.v-uy*coast[h]
      if(ax*ax+ay*ay>(145+reach)**2)continue
      for(let i=0;i<9;i++){
        const z=dirs[i],e=((ax-reach*z.x)**2+(ay-reach*z.y)**2)/r2
        if(e<2)row[i]=Math.max(row[i],(2-e)*(1-h/40)/(.45+e))
      }
    }
    for(let i=0;i<9;i++)cost[i]+=row[i]*(q.r>=18?3:1)
  }
  const lateral=nx*vy-ny*vx
  const spin=choice===4?(lateral>=0?-1:1):Math.floor(t/period)%2?1:-1
  const approach=3.7*clip((d-gap)/110)
  const wall=k=>3*Math.sign(k)*Math.max(0,(Math.abs(k)+120-edge)/120)
  const mx=nx*approach-ny*slide*spin+lead*vx/5-wall(x)
  const my=ny*approach+nx*slide*spin+lead*vy/5-wall(y)
  let best=-Infinity,pick
  for(let i=0;i<9;i++){
    const q=dirs[i]
    const value=q.x*mx+q.y*my-danger*cost[i]
    if(value>best){best=value;pick=q}
  }
  return {...a,dx:pick.dx,dy:pick.dy}
}
export function correct(s,l,a,choice){
  if(!choice||!s||s.d<68||s.age>42||!a.fire)return a
  const {t,c}=l
  const fixed=c.half?(c.offset===2?2.5:4.5):c.jitter?(choice===2?6.5:l.mean):2
  const slot=slots(l,{fixed,sharp:1,width:c.jitter?1.48:.75,center:1.15})[0]
  if(!slot)return a
  const {g,h}=slot
  const {x,y,rx,ry,vx,vy,ux,uy,d,edge}=s
  const span=Math.max(0,d-125)/18
  const eta=h+(choice===2||choice===4?.86:.42)*span
  const dx=clip(x+rx+eta*vx,edge)-x-ux*(h-1)
  const dy=clip(y+ry+eta*vy,edge)-y-uy*(h-1)
  const sign=Math.floor(t/8)%2?1:-1
  const theta=Math.atan2(dy,dx)+sign*g*rad
  const adjusted={...a,aimX:.55*Math.cos(theta),aimY:.55*960/540*Math.sin(theta)}
  if(choice<3)return adjusted
  return drive(s,choice===6?a:adjusted,choice,Math.round(fixed))
}
