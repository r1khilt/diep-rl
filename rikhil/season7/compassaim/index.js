import {createGlint} from '../glint/index.js'
import {z} from '../builds.js'
const hypot=Math.hypot
const clip=(x,r=1)=>Math.max(-r,Math.min(x,r))
const delta=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
const angle=a=>Math.atan2(a.aimY*540,a.aimX*960)

export function observe(side){
 const edge=side*z/2
 let start,prev,body,firstBody,frames=0,visible=0,peak=0,speed=0,velocity=0,turn=0,radial=false,largestGap=0,gaps=0
 let old=[]
 return (f,actions)=>{
   const t=f.tick-(start??=f.tick),x=f.gridX,y=f.gridY
   const dt=prev?t-prev.t:1
   largestGap=Math.max(largestGap,dt)
   if(dt>1)gaps++
   frames++
   const shots=[]
   let target
   for(const o of f.entities){
     if(o.self||o.color!==15)continue
     if(o.sides===1&&o.radius===34)target=o
     else if(o.sides===1&&o.radius===14)shots.push(o)
   }
   if(target){
     visible++
     const a=x+target.x,b=y+target.y,h=t-body?.t
     const u=h<=6?(a-body.x)/h:0,v=h<=6?(b-body.y)/h:0
     velocity=Math.max(velocity,hypot(u,v))
     if(h<=6)turn=Math.max(turn,hypot(u-body.u,v-body.v))
     body={x:a,y:b,u,v,t}
     firstBody??=body
     for(const q of shots)for(const r of shots){
       if(q===r)continue
       if(hypot(q.x+r.x-2*target.x,q.y+r.y-2*target.y)<28&&hypot(q.x-r.x,q.y-r.y)>90)radial=true
     }
   }
   peak=Math.max(peak,shots.length)
   if(dt<=3&&prev)for(const q of shots){
     let best=Infinity
     for(const r of old)best=Math.min(best,hypot(x+q.x-prev.x-r.x,y+q.y-prev.y-r.y)/dt)
     if(best<48)speed=Math.max(speed,best)
   }
   const self=prev?hypot(x-prev.x,y-prev.y)/dt:0
   old=shots;prev={t,x,y}
   if(!actions)return
   const [l,c,b]=actions.map(angle)
   const dx=body?body.x-x:0,dy=body?body.y-y:0,d=hypot(dx,dy)||1
   const u=body?.u??0,v=body?.v??0
   const lateral=Math.abs(dx*v-dy*u)/d
   const margin=body?edge-Math.max(Math.abs(body.x),Math.abs(body.y)):0
   const gap=gaps/frames,fast=Number(speed>=38),many=Number(peak>=3),hidden=Number(!target)
   return [1,fast,many,+radial,hidden,Number(!body),+(gaps>0),+(largestGap>2),+(gaps===frames-1),
     clip(peak/8),clip(shots.length/6),clip((speed-34)/8),visible/frames,gap,clip(t/60),
     clip((body?t-body.t:60)/30),clip(d/850),clip(margin/300),clip(self/8),
     clip(hypot(u,v)/10),clip(lateral/8),clip((dx*u+dy*v)/d/8),clip(velocity/10),
     clip(turn/5),clip(delta(l,b)*6),clip(delta(l,c)*10),clip(delta(c,b)*6),
     Number(l===c),Number(l===b),Number(c===b),fast*hidden,many*hidden,fast*gap,many*gap,
     hidden*gap,+radial*gap,clip(Math.abs(dy)/550),clip(firstBody?.t/50||0)]
 }
}
export function choose(model,x){
 if(!x)return 0
 if(typeof model==='number')return model
 // Keep the learned Glint arm on uninterrupted or regularly sampled
 // histories. These indicators come only from delivered frame gaps.
 if(model.irregularOnly&&(!x[6]||(!x[7]&&x[8])))return 0
 // An unbroken sequence of two-tick intervals can make velocity
 // estimates particularly misleading. A single frame is also ambiguous.
 if(model.keepHalf&&x[8]&&!x[7])return 0
 const values=[0,...model.weights.map(w=>w.reduce((s,v,i)=>s+v*x[i],0)-model.margin)]
 return values.indexOf(Math.max(...values))
}
// The polar pilot runs once. Both shadow experts see its exact same
// action until the first disagreement, then only the chosen one advances.
export function createCompass({build,glint,compassAim},side,base){
 if(glint.mode!=='learned'||glint.steer!==false)throw Error('Expected aim-only Solstice')
 let current,last,out,x,arm,tick,excluded=false
 const history=observe(side)
 const learn=createGlint({build,glint},side,()=>current)
 const coast=createGlint({build,glint:{mode:'coast',steer:false}},side,()=>current)
 const act=f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return out
   last=f.tick
   current=base(f)
   if(arm!==undefined)return out=arm===0?learn(f):arm===1?coast(f):current
   // Both frozen Glint trackers reject this observation permanently.
   // In that case all future action sequences equal the underlying pilot.
   if(!excluded)excluded=f.entities.some(o=>!o.self&&o.color===15&&
     !(o.sides===1&&o.radius===34)&&(o.sides!==1||o.radius<14||o.radius>=26))
   if(excluded)return out=current
   const a=learn(f),b=coast(f)
   if(a===current&&b===current){
     history(f)
     return out=current
   }
   const actions=[a,b,current]
   x=history(f,actions)
   arm=choose(compassAim,x);tick=f.tick
   return out=actions[arm]
 }
 act.choice=()=>({arm:arm??null,tick:tick??null,x:x??null})
 return act
}
