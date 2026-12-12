// All coordinates are reconstructed from the delayed, rounded player view.
import { createPlayer } from '../duel/player.js'
import { upgrade } from '../duel/progression.js'
import { chooseRoute } from '../season3/routes.js'

export const defaults = {
  roam: 1, novelty: 1.6, inward: .25, rich: 2.5, safety: 1.3, chase: .55,
  earlySpeed: 3, avoidCenter: 1.5, standoff: 180, engage: 550, retreat: .42
}
const dirs = Array.from({length:8}, (_,i)=>[Math.cos(Math.PI*i/4), Math.sin(Math.PI*i/4)])
const controls = [...dirs.map(([x,y])=>[Math.round(x),Math.round(y),x,y]),[0,0,0,0]]
const clamp = n=>Math.max(-1,Math.min(1,n))
const cell = (x,y) => Math.floor(x/900)*100+Math.floor(y/900)

// Same legal end build as season 1. Earlier speed points trade DPS for coverage.
function invest(f, speed) {
  const a=upgrade(f)
  if (a.stat!==undefined && f.stats[0]<Math.min(speed,Math.floor((f.level-2)/4))) a.stat=0
  return a
}

export function createScout({scout,combat,compact}, side=22300) {
  // The public map side is episode metadata, independent of spawn and opponent.
  const small=compact && side<=10000
  const scale=small ? side/22300 : 1
  const p={...defaults,...scout,...(small?compact.scout:{})}
  const fight=createPlayer(small?{...combat,...compact.combat}:combat,true)
  const seen=new Map()
  const program=small && compact.program
  let openingDone=false
  let hx=0,hy=0,next=0,prev,action,lastGain=0,score=0,originX,originY
  return f=>{
    if (!f?.alive) return {}
    if (prev?.tick===f.tick) return action
    const z=.55/Math.pow(1.01,(f.level-1)/2)
    const x=f.gridX/z,y=f.gridY/z
    const dt=prev ? f.tick-prev.tick : 1
    const vx=prev ? (x-prev.x)/dt : 0, vy=prev ? (y-prev.y)/dt : 0
    prev={tick:f.tick,x,y}
    if (score!==f.score) { lastGain=f.tick; score=f.score }
    const dry = f.tick-lastGain>90
    const key=cell(x,y)
    seen.set(key,f.tick)
    const radius=Math.hypot(x,y)
    // Choose a new heading using the age of several cells along each path.
    if (f.tick>=next || (dry && Math.hypot(x-originX,y-originY)<80 && f.tick>=next-5)) {
      let best=-Infinity, pick
      for (const [dx,dy] of dirs) {
        const dot=(x*dx+y*dy)/Math.max(1,radius)
        let merit=.58*(hx*dx+hy*dy)-p.inward*dot
        for (const step of [950,1750,2650]) {
          const tx=x+step*dx,ty=y+step*dy
          const age=f.tick-(seen.get(cell(tx,ty))??-5000)
          merit+=p.novelty*Math.min(age/2200,1)/3
          if (Math.max(Math.abs(tx),Math.abs(ty))>10800*scale) merit-=1.5
          if (f.level<18 && Math.hypot(tx,ty)<3100*scale) merit-=p.avoidCenter
        }
        if (merit>best) { best=merit;pick=[dx,dy] }
      }
      ;[hx,hy]=pick
      next=f.tick+40
      originX=x;originY=y
    }
    const duel=fight(f)
    const enemy=f.entities.find(o=>o.color===15 && o.radius>=26)
    const ed=enemy? Math.max(1,Math.hypot(enemy.x,enemy.y)):Infinity
    const shapes=[]
    let best=-Infinity, target
    for(const o of f.entities) {
      if(o.color<7 || o.color>11) continue
      const d=Math.max(1,Math.hypot(o.x,o.y))
      const priority = o.color===11 ? (d<260?7:2) : o.color===10 ? (o.radius>50?4:p.rich) :
        o.color===9 ? 1.55 : o.color===7 ? 5 : 1
      const quality=priority/(d+100)
      if(quality>best){best=quality;target={...o,d}}
      if(d<360)shapes.push(o)
    }
    if (program?.opening && (enemy || f.score>=program.opening)) openingDone=true
    const route=program && !openingDone && f.level<30 && chooseRoute(program, f, target, enemy)
    if (route) target=route.target
    const engaged=enemy && !route?.gather && (ed<p.engage || !target || f.tank===14)
    let mx=hx*p.roam, my=hy*p.roam
    let aimX=0,aimY=0,fire=false
    if (engaged) {
      const flee=f.healthFraction<p.retreat?2:0
      mx=duel.dx-flee*enemy.x/ed
      my=duel.dy-flee*enemy.y/ed
      ;({aimX,aimY,fire}=duel)
    } else if (target) {
      const weight=clamp((target.d-p.standoff)/120)*p.chase
      mx+=weight*target.x/target.d
      my+=weight*target.y/target.d
      if (route?.pursue) {
        mx=.25*mx+target.x/target.d
        my=.25*my+target.y/target.d
      }
      aimX=clamp(target.x/960)
      aimY=clamp(target.y/540)
      fire=true
    }
    if(!engaged && f.level<18 && radius<3800*scale) {
      mx+=p.avoidCenter*x/Math.max(1,radius)
      my+=p.avoidCenter*y/Math.max(1,radius)
    }
    // Receding-horizon control. Compare 9 movement choices at three horizons.
    // Existing momentum decays by 10% each tick. Ignore unknown future recoil.
    let bestMove=-Infinity,dx=0,dy=0
    const thrust=z*2.55*1.07**f.stats[0]/1.015**(f.level-1)
    for (const [ix,iy,u,v] of controls) {
      let value=mx*u+my*v
      for (const o of shapes) {
        const clearance=o.radius+42+10*(1-f.healthFraction)
        let risk=0
        for(const [coast,drive] of [[4.1,5],[6.86,32],[8.65,94]]) {
          const a=o.x-vx*z*coast-u*thrust*drive
          const b=o.y-vy*z*coast-v*thrust*drive
          const d2=(a*a+b*b)/(clearance*clearance)
          if(d2<4)risk=Math.max(risk,(4-d2)/(d2+.35))
        }
        value-=p.safety*risk
      }
      if(value>bestMove){bestMove=value;dx=ix;dy=iy}
    }
    action={dx,dy,aimX,aimY,fire,...invest(f,Math.round(p.earlySpeed))}
    return action
  }
}
