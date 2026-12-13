import {plays,choose} from './horizon.js'
import {features,dot,tactics} from './opening.js'
// A level-45-only pilot. Distances are in the same screen units as the frame.
// Aim by cycle position, changing which part of the fan faces the rival.
// The public side and the pilot's own delivered frames are the only inputs.
export const space = {
  distance:[205,80,490,73], push:[1.4,.35,3,.55], spin:[.46,-1.5,1.5,.55], period:[66,12,170,30],
  pursuit:[.55,-.9,1.9,.54], anchor:[.35,-.3,1.5,.39], wall:[1.3,0,4,.65],
  lead:[.88,0,1.7,.3], smoothing:[.43,.09,.93,.17], bias:[0,-6,6,2.4],
  inner:[.38,0,.62,.12], outer:[.745,0,.95,.21], spread:[.07,-.2,.35,.1],
  cycle:[.4,-1,1,.65], evasion:[.7,0,4,.7], margin:[7,-14,45,12], horizon:[13,5,24,4],
  retreat:[.32,.02,.85,.16], reset:[180,0,480,90], surge:[90,0,230,56], rhythm:[45,0,120,30]
}
export const prior=Object.fromEntries(Object.entries(space).map(([k,[v]])=>[k,v]))
const z=.55/1.01**22
const dirs=[]
for(let dx=-1;dx<=1;dx++) for(let dy=-1;dy<=1;dy++){
  const n=Math.hypot(dx,dy)||1
  dirs.push([dx,dy,dx/n,dy/n])
}
const clamp=(v,m=1)=>Math.max(-m,Math.min(m,v))
const motion=Array.from({length:26},(_,t)=>{
  const coast=9*(1-.9**t), move=Math.max(0,t-2)
  return [coast, (move-9*(1-.9**move))*10*z*2.55*1.07**7/1.015**44]
})
export function createTempo({tempo, fusion, burst, gate, opening, horizon, counter, startDelay=0}, side) {
  const base={...prior,...tempo}, defense=fusion&&{...prior,...fusion.defense}, boundary=side*z/2
  let sample,decision
  let random=horizon?.seed
  let until=-1,ready=0,health=1,lastHit=-100,attacking=false
  let role, prev, target, action, shots=[], origin, vx=0,vy=0, spin=1
  const pilot=f=>{
    let p=base
    if(!f?.alive) return {}
    if(prev?.tick===f.tick) return action
    const {tick,gridX:x,gridY:y}=f
    origin??=tick
    const dt=prev?tick-prev.tick:1
    const ux=prev?(x-prev.x)/dt:0,uy=prev?(y-prev.y)/dt:0
    prev={tick,x,y}
    const enemy=f.entities.find(o=>o.color===15 && !o.self && o.radius>24)
    const bullets=[]
    const hazards=[]
    for(const o of f.entities){
      if(o.color!==15 || o.radius>=24)continue
      const bx=x+o.x,by=y+o.y
      bullets.push([bx,by])
      if(o.x*o.x+o.y*o.y>490**2)continue
      let best=(38*dt)**2,found
      for(const b of shots){
        const d=(bx-b[0])**2+(by-b[1])**2
        if(d<best){best=d;found=b}
      }
      if(!found)continue
      const dx=(bx-found[0])/dt,dy=(by-found[1])/dt
      if(dx*o.x+dy*o.y>=0)continue
      const speed=Math.hypot(dx,dy), path=[]
      const cruise=Math.min(speed,35*z)
      for(let t=3;t<=p.horizon;t+=2){
        const [drag,drive]=motion[t], k=(t*cruise+(speed-cruise)*drag)/speed
        path.push([o.x+dx*k-ux*drag,o.y+dy*k-uy*drag,drive,1-t/32])
      }
      hazards.push(path)
    }
    shots=bullets
    if(enemy){
      const ex=x+enemy.x,ey=y+enemy.y,elapsed=target?tick-target.tick:Infinity
      if(elapsed<=5){
        const w=1-(1-p.smoothing)**elapsed
        vx+=w*((ex-target.x)/elapsed-vx)
        vy+=w*((ey-target.y)/elapsed-vy)
      }else{vx=vy=0}
      target={x:ex,y:ey,tick}
    }
    const known=target&&tick-target.tick<64
    const rx=(known?target.x:0)-x,ry=(known?target.y:0)-y
    const d=Math.max(1,Math.hypot(rx,ry)),nx=rx/d,ny=ry/d
    const time=tick-origin,phase=(time-startDelay+8)%8,beat=Math.floor(time/p.period)
    spin=beat%2?-1:1
    // A second search can replace the steady orbit with short changes of pace.
    // Stagger the interval by side to avoid perfectly mirrored movement.
    if(fusion){
      // Shared tracking stays warm while switching between Inside and Tempo.
      const c=fusion.rules
      if(f.healthFraction<health)lastHit=time
      health=f.healthFraction
      const danger=hazards.reduce((n,path)=>n+Number(path.some(([a,b])=>a*a+b*b<82**2)),0)
      const wall=enemy?Math.max(Math.abs(target.x),Math.abs(target.y))/boundary:0
      const opening=c.base+c.edge*(wall-.65)+c.range*(d-475)/200+
        c.escape*(vx*nx+vy*ny)/10+c.late*time/1500-c.risk*danger
      if(!enemy||health<c.floor||time-lastHit<c.cool||danger>=c.stop){
        if(attacking)ready=time+c.rest
        attacking=false
      }else if(time>=ready){
        attacking=opening>0
        ready=time+(attacking?c.hold:4)
      }
      if(!attacking)p=defense
    }else if(horizon){
      if(f.healthFraction<health)lastHit=time
      health=f.healthFraction
      if(!enemy)until=-1
      decision=undefined
      if(enemy&&time>=ready){
        const danger=hazards.filter(path=>path.some(([a,b])=>a*a+b*b<85**2)).length
        const v=[d,x/boundary,y/boundary,target.x/boundary,target.y/boundary,nx,ny,
          ux,uy,vx,vy,nx*vx+ny*vy,nx*vy-ny*vx,nx*ux+ny*uy,nx*uy-ny*ux,
          danger,hazards.length,bullets.length,health,Math.exp((lastHit-time)/32),
          Math.max(Math.abs(target.x),Math.abs(target.y))/boundary,time/1500,
          Math.sin(time*.08),Math.cos(time*.08)]
        let choice
        if(horizon.explore){
          random=(Math.imul(1664525,random)+1013904223)>>>0
          choice=Math.floor(random/4294967296*plays.length)
        }else choice=choose(horizon,v)
        decision={x:v,a:choice}
        const move=plays[choice]
        if(move)burst={...move,reverse:-1,extra:0,bias:0}
        until=time+(move?.span||0)
        ready=time+(horizon.corner&&!move?4:56)
      }
      attacking=time<until
    }else if(opening){
      if(f.healthFraction<health)lastHit=time
      health=f.healthFraction
      if(!enemy)until=-1
      const probe=opening.at!=null
      if(enemy&&(probe?time===opening.at:time>=ready&&time%8===0)){
        const danger=hazards.filter(path=>path.some(([a,b])=>a*a+b*b<85**2)).length
        const v=features(d,Math.max(Math.abs(target.x),Math.abs(target.y))/boundary,
          nx*(ux-vx)+ny*(uy-vy),nx*vy-ny*vx,danger,health,Math.exp((lastHit-time)/32))
        let choice=opening.choice
        if(probe)sample=v
        else{
          const scores=opening.weights.map(w=>dot(v,w))
          const value=Math.max(...scores)
          choice=value>opening.threshold?scores.indexOf(value):-1
        }
        if(choice>=0){
          burst={...tactics[choice],reverse:-1,extra:0,bias:0}
          until=time+burst.span
          ready=until+opening.wait
        }
      }
      attacking=time<until
    }else if(gate?.schedule){
      attacking=!!enemy&&gate.schedule.some(([a,b])=>time>=a&&time<b)
    }else if(gate){
      if(f.healthFraction<health)lastHit=time
      health=f.healthFraction
      if(!enemy||time-lastHit<gate.abort||health<gate.hp)until=-1
      if(enemy&&time>=ready&&health>=gate.hp&&time-lastHit>=gate.abort){
        const edge=Math.max(Math.abs(target.x),Math.abs(target.y))/boundary
        const closing=(nx*(ux-vx)+ny*(uy-vy))/10
        const danger=hazards.reduce((n,path)=>n+Number(path.some(([a,b])=>a*a+b*b<85**2)),0)
        const score=gate.base+gate.edge*(edge-.6)+gate.close*closing+
          gate.range*(d-400)/200+gate.safe*(health-.75)-gate.risk*danger
        if(score>0){
          until=time+gate.span
          ready=until+gate.wait
        }
      }
      attacking=time<until
    }
    const active=gate||opening||horizon?attacking:burst && time>=burst.after && f.healthFraction>=burst.minHp &&
      (time+(x>0?burst.stagger:0))%burst.interval < burst.interval*burst.duty
    const gap=(gate&&!active?gate.guard:p.distance)+(f.healthFraction<p.retreat?p.reset:0)-p.surge*Math.max(0,1-time/100)+p.rhythm*Math.sin(Math.PI*time/p.period)-(active?burst.close:0)
    // Encourage pressure from the center when the rival is backing up.
    // Estimate escape direction and wall proximity from the delivered frame.
    const pin=p.pin
    const pressure=pin&&enemy?clamp(Math.max(0,(Math.max(Math.abs(target.x),Math.abs(target.y))/boundary-.65)*3+
      Math.max(0,d-440)/320+Math.max(0,nx*vx+ny*vy)/16)):0
    const closeIn=pin&&f.healthFraction>.33?pressure:0
    const forward=enemy?(p.push+closeIn*(pin?.drive||0))*clamp((d-gap+closeIn*(pin?.gap||0))/90):2
    const tx=known?p.pursuit*vx/9:0,ty=known?p.pursuit*vy/9:0
    const edge=v=>p.anchor*(1-.65*closeIn)*(v/boundary)**3+p.wall*clamp(Math.max(0,Math.abs(v)+95-boundary)/95)*Math.sign(v)
    const turn=active ? burst.turn*(burst.reverse>0?spin:1) : p.spin*spin
    const mx=nx*forward-ny*turn+tx-edge(x),my=ny*forward+nx*turn+ty-edge(y)
    let value=-Infinity,dx=0,dy=0
    const safe=(48+(gate&&!active?gate.margin:p.margin))**2
    for(const [ix,iy,a,b] of dirs){
      let merit=mx*a+my*b
      for(const path of hazards){
        let cost=0
        for(const [qx,qy,drive,discount] of path) {
          const dd=((qx-drive*a)**2+(qy-drive*b)**2)/safe
          if(dd<2)cost=Math.max(cost,(2-dd)*discount/(.36+dd))
        }
        merit-=p.evasion*cost*(active?burst.caution:1)
      }
      if(merit>value){dx=ix;dy=iy;value=merit}
    }
    // Penta Shot's 7-reload cycle in the pinned simulator has three emissions.
    const sign=p.cycle<-.33?1:p.cycle>.33?spin:(time%16<8?1:-1)
    const offset=phase>=2&&phase<=4?p.inner*sign:phase>=5?p.outer*sign*(p.cycle<0?-1:1):0
    const lead=clamp((Math.max(0,d-65)/17+1)*p.lead+p.bias+(active?burst.extra:0),30)
    const ax=clamp(rx+x+vx*lead,boundary)-x,ay=clamp(ry+y+vy*lead,boundary)-y
    let angle=Math.atan2(ay,ax)+offset+p.spread*spin+(active?burst.bias*(turn<0?-1:1):0)
    if(counter && known){
      // Predict separate destinations across the fan. Offset by the rival's
      // lateral drift and alternate sides so a stationary orbit cannot lock in.
      const c=counter, lateral=nx*vy-ny*vx
      const sideSign=Math.floor(time/c.switchEvery)%2 ? -1 : 1
      const fan=phase>=2&&phase<=4?1:phase>=5?2:0
      const leadTicks=clamp((d-80)/16*c.lead[fan]+c.bias,35)
      const aimX=clamp(target.x+vx*leadTicks,boundary)-x
      const aimY=clamp(target.y+vy*leadTicks,boundary)-y
      const bend=sideSign*c.sweep+clamp(lateral/6)*c.cut
      const dir=c.flip>0 ? sideSign : Math.sign(lateral)||1
      angle=Math.atan2(aimY,aimX)+bend+(fan===1?dir*c.inner:fan===2?dir*c.outer:0)
    }
    if(p.trap && known && (!gate||active||gate.keep>0)){
      // Assign complementary approach styles from the visible starting side.
      role??=x>0?1:-1
      const lateral=nx*vy-ny*vx
      const drift=Math.tanh(lateral/3)
      const cross=Math.floor(time/p.switchTicks)%2?1:-1
      const wing=p.follow>0?Math.sign(lateral)||1:cross
      const fan=phase>=5?2:phase>=2?1:0
      const travel=clamp((d-70)/18,32)
      const ahead=travel*p['aim'+fan]+p.bias
      angle=Math.atan2(clamp(target.y+vy*ahead,boundary)-y,clamp(target.x+vx*ahead,boundary)-x)
        +wing*[0,p.inner,p.outer][fan]+drift*p['bend'+fan]+cross*p.sweep+role*p.tilt
    }
    if(pin&&enemy){
      const inside=clamp((ny*target.x-nx*target.y)/boundary*2)
      angle+=pressure*inside*pin.cut
    }
    if(attacking&&gate?.focus!=null){
      const fan=phase>=5?2:phase>=2?1:0
      const ticks=gate.angleLead*clamp((d-70)/18,32)
      const focus=Math.atan2(clamp(target.y+vy*ticks,boundary)-y,clamp(target.x+vx*ticks,boundary)-x)
        +spin*fan*Math.PI/8+gate.flank*Math.tanh((nx*vy-ny*vx)/3)
      angle+=gate.focus*Math.atan2(Math.sin(focus-angle),Math.cos(focus-angle))
    }
    if(horizon&&attacking&&burst.focus){
      const fan=phase>=5?2:phase>=2?1:0
      const ahead=.65*clamp((d-70)/18,32)
      angle=Math.atan2(clamp(target.y+vy*ahead,boundary)-y,clamp(target.x+vx*ahead,boundary)-x)+spin*fan*Math.PI/8
    }
    action={dx,dy,aimX:Math.cos(angle)*.55,aimY:Math.sin(angle)*.55*960/540,fire:time>=startDelay}
    return action
  }
  if(opening?.at!=null)pilot.sample=()=>sample
  if(horizon)pilot.decision=()=>decision
  if(fusion||gate||opening||horizon)pilot.committed=()=>attacking
  return pilot
}
