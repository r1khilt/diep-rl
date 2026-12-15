import {dirs} from '../breakwater/plan.js'
import {cruise,rad,muzzle,H} from '../breakwater/fan.js'
const clip=(x,b=1)=>Math.max(-b,Math.min(b,x))
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const coast=Array.from({length:50},(_,i)=>9*(1-.9**i))
const distance=coast.map((c,i)=>cruise*(i+1-.9**(i+1))+c*29.5/41*cruise/.9)
const step=rad/12
const span=21
const defaults={drift:.8,motion:1.3,hold:.07,clear:.95,defend:2.4,wide:.1,
  momentum:.75,spread:3,second:1,turn:1,accuracy:1,prefer:0}

// The camera exposes centers rounded to whole pixels. Accumulate a short
// velocity history instead of differentiating two nearly identical frames.
export function createAim(config){
  const p={...defaults,...config}
  if(!Number.isInteger(p.spread)||p.spread<0||p.spread>12)throw RangeError('Invalid scatter window')
  const history=new Array(16),vx=new Float64Array(9),vy=new Float64Array(9)
  const prob=new Float64Array(9),values=new Float64Array(2*span+1)
  return (f,s,rows,near,far,base,speed,edge,original,timing)=>{
    const {x,y,ux,uy,rx,ry,t,d}=s
    history[t&15]={x:x+rx,y:y+ry,t}
    const g=timing.group
    if(!original.fire||g<0||d<110||d>695)return original
    const prev=history[(t-4)&15],old=history[(t-8)&15]
    const valid=prev?.t===t-4&&old?.t===t-8
    const u=valid?(x+rx-prev.x)/4:s.vx,v=valid?(y+ry-prev.y)/4:s.vy
    const ax=valid?clip((u-.65*(prev.x-old.x)/4)/2):0
    const ay=valid?clip((v-.65*(prev.y-old.y)/4)/2):0
    const a=s.vx+(u-s.vx)*.4,b=s.vy+(v-s.vy)*.4
    const closing=s.nx*a+s.ny*b
    let h=2
    while(h<45&&distance[h-2]+muzzle[g]<d+closing*coast[h])h++
    const cx=rx-ux+coast[h]*a,cy=ry-uy+coast[h]*b
    const line=Math.atan2(cy,cx),r=Math.max(1,Math.hypot(cx,cy))
    const amount=(h-2-coast[h-2])*speed*p.drift
    let mass=0
    for(let i=0;i<9;i++){
      const dir=dirs[i]
      const value=p.motion*(dir.x*a+dir.y*b)/speed+p.momentum*(dir.x*ax+dir.y*ay)
      const weight=(.0001+far.scores[i])**p.turn
      mass+=prob[i]=Math.exp(value)*weight
      vx[i]=clip(cx+x+ux+amount*dir.x,edge)-x-ux
      vy[i]=clip(cy+y+uy+amount*dir.y,edge)-y-uy
    }
    // Integrate nearby bearings once per sliding window. Guard samples
    // seven angles across +/-3.75 degrees to approximate the scatter.
    const offset=g*rad, power=g?.6:1, radius=g?10:14
    const prior=Math.atan2(original.aimY*540,original.aimX*960)
    const spin=t%16>=8?1:-1
    const baseline=wrap(prior-line-spin*offset)
    const margin=(g?44:48)*p.accuracy
    const blocked=new Float64Array(rows.foes.length)
    const score=angle=>{
      const ex=Math.cos(angle),ey=Math.sin(angle)
      let hit=0
      for(let k=0;k<9;k++){
        if(vx[k]*ex+vy[k]*ey<=0)continue
        const miss=Math.abs(vy[k]*ex-vx[k]*ey)
        hit+=prob[k]*(.5+clip((margin-miss)/26,.5))
      }
      let left=power,save=0
      blocked.fill(0)
      for(let j=2;j<=Math.min(h,H)&&left>0;j++){
        const step=muzzle[g]+distance[j-2]
        if(step>r-12)break
        const px=ux+ex*step,py=uy+ey*step
        for(let i=0;i<rows.foes.length;i++){
          const q=rows.foes[i]
          if(q.bank[j]<=blocked[i])continue
          const dx=q.x[j]-px,dy=q.y[j]-py
          if(dx*dx+dy*dy>(q.r+radius+1)**2)continue
          const spend=Math.min(left,q.bank[j]-blocked[i],base.rate*power*q.power)
          blocked[i]+=spend;left-=spend;save+=spend*q.threat
        }
      }
      return hit/mass*(1-p.clear*(1-left/power))+p.defend*save/power
    }
    const n=Math.min(span,Math.ceil((.25+75/r)/step)),window=p.spread
    for(let k=-n;k<=n;k++)values[k+span]=score(line+k*step)
    let best=-Infinity,choice
    let sum=0
    for(let k=-n;k<=n;k++){
      sum+=values[k+span]
      if(k+n<2*window)continue
      const shift=(k-window)*step
      let gain=sum/(2*window+1)-p.wide*Math.abs(shift)
      if(Math.abs(shift-baseline)<step*.6)gain+=p.hold
      gain+=p.prefer*Math.sign(shift)*spin
      if(gain>best){best=gain;choice=shift}
      sum-=values[k+span-2*window]
    }
    let sign=spin
    if(p.second&&g>0&&g<=2){
      // Prefer the side that can absorb a second visible threat.
      const gain=k=>score(line+choice+2*k*offset)
      if(gain(-spin)>gain(spin)+.04)sign=-spin
    }
    const angle=line+choice+sign*offset
    return {...original,aimX:clip(.55*Math.cos(angle)+ux/960),aimY:clip(.55*960/540*Math.sin(angle)+uy/540)}
  }
}
