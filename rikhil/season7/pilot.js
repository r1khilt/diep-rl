import {types,z,accel,size} from './builds.js'
import {escapePlanner} from './escape.js'
import {silhouette,observer,bend} from './guidance.js'
import {response} from './response.js'
import {controller,moves} from './tactics.js'
export const clamp=(x,d=1)=>Math.max(-d,Math.min(x,d))
const dirs=[]
for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
  const r=Math.hypot(a,b)||1
  dirs.push([a,b,a/r,b/r])
}
const coast=Array.from({length:50},(_,i)=>9*(1-.9**i))
export const defaults={
  gap:240, drive:1.55, orbit:.45, switch:47, chase:.55, center:.68, wall:1.35,
  avoid:2.15, horizon:17, margin:11, early:55, retreat:.32, escape:240,
  smooth:.46, lead:.96, extra:0, arc:.03, stack:1, cycle:1, weave:0, period:16
}
export function prior(tank) {
  if([36,38,51].includes(tank))return {gap:0,drive:3,chase:1.4,orbit:0,avoid:.2,retreat:0}
  if([12,11,17,26,52].includes(tank))return {gap:515,early:0,extra:3,orbit:.7}
  if([49,25,10].includes(tank))return {gap:125,early:30,drive:2.3}
  if([23,24,9].includes(tank))return {gap:145,drive:2,chase:1.45}
  if([21,22,15,6].includes(tank))return {gap:545,early:0,lead:.87}
  return {}
}
// Time the staggered groups from the public class definition. In a group
// with symmetric barrels select one wing, aiming it toward the lead point.
export function cadence(tank,points) {
  const t=types[tank],cycle=15*.914**points
  const shots=t.barrels.filter(b=>b.bullet.type==='bullet'&&b.angle>=0&&b.angle<Math.PI*.5)
    .map(b=>({angle:b.angle,period:Math.ceil(cycle*b.reload),offset:Math.ceil(cycle*b.delay*b.reload)}))
  return tick=>shots.find(s=>tick>=s.offset&&(tick-s.offset)%s.period===0)?.angle??0
}
export function createPilot({build:{tank,stats},pilot,brain,adapt,guide},side) {
  const base={...defaults,...prior(tank),...pilot}
  const def=types[tank],scale=1/def.fieldFactor,edge=side*z/2,drive=accel(stats[0])*def.speed
  const style=guide?observer(guide,base,scale):adapt&&response(adapt,base,scale)
  const escape=guide&&escapePlanner(edge,drive)
  const shot=cadence(tank,stats[1])
  const period=Math.ceil(15*.914**stats[1]*(def.barrels[0]?.reload??1))
  const guided=[11,12,17,26,33,48,52].includes(tank)
  const speed=z*(20+stats[4]*3)*(def.barrels[0]?.bullet.speed??1)
  let prev,last,action,start,vx=0,vy=0,bullets=[]
  const heavyTank=tank===49||tank===25||tank===10
  const cooldown=heavyTank?Math.ceil(15*.914**stats[1]*4):0
  let ready=0,bigSeen=-200,shots=0
  const coach=brain&&controller(brain)
  let heavy=0,drone=0,spray=0,health=1,damage=0,miss=0,turn=0
  const act=f=>{
    if(!f?.alive)return {}
    if(f.tick===prev?.tick)return action
    const {tick}=f,x=f.gridX*scale,y=f.gridY*scale,dt=prev?tick-prev.tick:1
    const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
    prev={tick,x,y}
    start??=tick
    const t=tick-start,p=style?style(f,t):base,spin=Math.floor(t/p.switch)%2?-1:1
    const next=[],paths=[],allies=[]
    let rival,best=Infinity
    for(const o of f.entities){
      if((coach||p.bend)&&o.color===2&&!o.self)allies.push(o)
      if(o.color!==15||o.self)continue
      const a=o.x*scale,b=o.y*scale,r=o.radius*scale
      const bx=x+a,by=y+b
      const shape=guide?silhouette(o,scale):null
      if(guide?shape==='body'||shape==='box':r>=29&&(o.sides===1||o.sides===4)){
        const score=Math.abs(size-r)*3+(last?Math.hypot(bx-last.x,by-last.y):0)
        if(score<best){rival={x:bx,y:by,tick};best=score}
        if(guide||r>33.5||o.sides===4)continue
      }
      if(guide&&r>21&&shape!=='large')continue
      next.push([bx,by,r,o.sides])
      if(r>21&&o.sides===1)bigSeen=t
      if(a*a+b*b>520**2)continue
      let cost=(dt*45)**2,match
      for(const q of bullets){
        const d=(bx-q[0])**2+(by-q[1])**2
        if(d<cost&&(!p.track||Math.abs(q[2]-r)<2)){match=q;cost=d}
      }
      if(!match)continue
      const dx=(bx-match[0])/dt,dy=(by-match[1])/dt
      if(a*dx+b*dy>0&&a*a+b*b>170**2)continue
      const s=Math.hypot(dx,dy)||1,cruise=Math.min(s,p.track&&r>21?12.5:16)
      const path=[],safe=(size+r+p.margin+(p.track&&r>21?8:0))**2
      for(let i=3;i<=p.horizon;i+=2){
        const k=(i*cruise+(s-cruise)*coast[i])/s
        const m=i-2
        path.push([a+dx*k-ux*coast[i],b+dy*k-uy*coast[i],10*drive*(m-coast[m]),(1-i/37),safe])
      }
      paths.push(path)
    }
    bullets=next
    if(rival){
      if(last&&tick-last.tick<=5){
        const h=tick-last.tick,w=1-(1-p.smooth)**h
        vx+=w*((rival.x-last.x)/h-vx)
        vy+=w*((rival.y-last.y)/h-vy)
      }else vx=vy=0
      last=rival
    }
    const known=last&&tick-last.tick<75
    const rx=(known?last.x:0)-x,ry=(known?last.y:0)-y,d=Math.max(1,Math.hypot(rx,ry))
    const nx=rx/d,ny=ry/d
    let move=0,aim=0
    if(coach){
      heavy=next.some(b=>b[2]>20)?1:heavy*.985
      drone=next.some(b=>b[3]===3)?1:drone*.985
      spray=Math.max(spray*.97,Math.min(1,next.length/12))
      damage=f.healthFraction<health?1:damage*.95
      health=f.healthFraction
      miss=rival?0:Math.min(1,miss+.03)
      turn+=.14*((nx*vy-ny*vx)/10-turn)
      const chosen=coach.act({x,y,nx,ny,vx,vy,ux,uy,d,t,edge,bullets:next,allies,f,seen:!!rival,
        scale,heavy,drone,spray,damage,miss,turn,spin,period})
      move=chosen.move;aim=chosen.aim
    }
    const closeWindow=heavyTank&&t>1&&ready-t<=(p.prepare||0)
    const gap=p.gap-p.early*Math.max(0,1-t/90)+(f.healthFraction<p.retreat?p.escape:0)
      -(closeWindow&&p.commit?p.commit:0)
      -(p.squeeze&&t>170?p.squeeze*Math.min(1,(t-170)/500):0)
    const forward=rival?p.drive*clamp((d-gap)/95):2
    const border=q=>p.center*(q/edge)**3+p.wall*clamp(Math.max(0,Math.abs(q)+95-edge)/95)*Math.sign(q)
    let mx=nx*forward-ny*spin*p.orbit+(known?p.chase*vx/9:0)-border(x)
    let my=ny*forward+nx*spin*p.orbit+(known?p.chase*vy/9:0)-border(y)
    if(p.juke&&t<12){
      mx-=p.juke*ny
      my+=p.juke*nx
    }
    let avoid=p.avoid
    if(move&&rival&&!p.lockMove){
      const [radial,tangent,pursuit,risk]=moves[move]
      mx=nx*radial-ny*tangent+pursuit*vx/9-border(x)
      my=ny*radial+nx*tangent+pursuit*vy/9-border(y)
      avoid*=risk
    }
    let dx=0,dy=0,merit=-Infinity
    for(const [ix,iy,a,b] of dirs){
      let v=mx*a+my*b
      for(const path of paths){
        let cost=0
        for(const [qx,qy,drive,w,r] of path){
          const dd=((qx-drive*a)**2+(qy-drive*b)**2)/r
          if(dd<2)cost=Math.max(cost,w*(2-dd)/(.36+dd))
        }
        v-=cost*avoid
      }
      if(v>merit){merit=v;dx=ix;dy=iy}
    }
    if(escape&&p.evade&&rival&&d<(p.trigger??1100)){
      [dx,dy]=escape(t,p,x,y,ux,uy,rival.x,rival.y,vx,vy)
    }
    const flight=guided?d/speed:Math.max(0,(d-75-115*(1-Math.exp(-d/275)))/speed)+2
    let lead=clamp(flight*p.lead+p.extra,36),offset=0
    if(p.lockAim)aim=0
    if(aim===1)lead=0
    if(aim===2)lead=clamp(flight*.62+3,24)
    if(aim===3)lead=clamp(flight+4,36)
    if(aim===4||aim===5)offset=(aim===4?1:-1)*(guided?135:Math.min(d*.16,68))
    if(aim===6)lead=clamp(lead-5,20)
    if(aim===7)lead=6
    if(aim===8||aim===9)offset+=bend({bend:380,release:270,lock:10000},allies,scale,nx,ny,d,t)*(aim===8?1:-1)
    if(p.bend)offset+=bend(p,allies,scale,nx,ny,d,t)
    const turnSign=(shots%2?1:-1)
    if(p.flank&&t>1)offset+=turnSign*p.flank
    const drift=p.cut?Math.tanh((nx*vy-ny*vx)/4)*p.cut:0
    const ax=clamp(rx+x+vx*lead-ny*(offset+drift),edge)-x,ay=clamp(ry+y+vy*lead+nx*(offset+drift),edge)-y
    if(guided)action={dx,dy,aimX:clamp(ax/scale/960),aimY:clamp(ay/scale/540),fire:t>=(p.rest??0)}
    else{
      const wing=p.cycle<-.33?1:p.cycle>.33?spin:(Math.floor(t/8)%2?1:-1)
      const angle=Math.atan2(ay,ax)+wing*shot(t)*p.stack+spin*p.arc+Math.sin(t/p.period)*p.weave
      let fire=true
      if(heavyTank&&adapt){
        if(!rival)fire=false
        else if(t<(base.delay||0))fire=false
        else if(t>=ready&&p.wait&&d>p.range&&t-ready<p.wait&&t-bigSeen>5)fire=false
        if(fire&&t>=ready){ready=t+cooldown;shots++}
      }
      action={dx,dy,aimX:Math.cos(angle)*.55,aimY:Math.sin(angle)*.55*960/540,fire}
    }
    return action
  }
  if(brain?.explore!==undefined)act.pull=coach.pull
  return act
}
