import {residual} from './residual.js'
import {monitor} from '../adapt/clock.js'
import {recognize} from '../pulse/index.js'
import {rad} from '../breakwater/fan.js'

const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v))
// For a pair of wings, either wing can follow the same desired path.
// Resolve that ambiguity from recent camera movement and intended steering.
export function createMainsail(weights,side,base){
 const p=weights.mainsail,clock=monitor(),mirror=recognize()
 const learn=p.gain&&residual(p)
 let first,last,prev,cmd,uses=0,changes=0
 if(!p.mode)return base
 const act=f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return cmd
   last=f.tick
   const a=base(f),t=f.tick-(first??=f.tick),c=clock(f,t)
   cmd=a
   const b=f.entities.find(q=>!q.self&&q.color===15&&q.sides===1&&q.radius===34)
   if(learn)learn.observe(f,t,b)
   const prior=prev
   prev={x:f.gridX,y:f.gridY,t}
   if(!mirror(f,t)||!b||!a.fire||!prior||prior.t!==t-1||!c.ready||c.group<0||(!learn&&!c.group)||t<32)return a
   const angle=Math.atan2(540*a.aimY,960*a.aimX)
   const line=Math.atan2(b.y,b.x),u=Math.cos(line),v=Math.sin(line)
   const old=wrap(angle-line)>0?1:-1,g=c.group
   const primary=angle-old*g*rad
   if(Math.abs(wrap(primary-line))>.36)return a
   const current=(f.gridY-prior.y)*u-(f.gridX-prior.x)*v
   const desired=a.dy*u-a.dx*v
   const pos=f.gridY*u-f.gridX*v
   const sign=!g||p.mode==='stay'?old:p.mode==='blend'?Math.sign(current+p.mix*desired):
     p.mode==='flip'?-old:p.mode==='motion'?Math.sign(current)*p.k:
     p.mode==='command'?Math.sign(desired)*p.k:p.mode==='wall'?Math.sign(pos)*p.k:p.k
   uses++
   const delta=learn?learn.shift(f,t,b,g,primary,f.gridX-prior.x,f.gridY-prior.y):0
   if(!delta&&(!sign||sign===old))return a
   changes++
   const angle2=primary+(sign||old)*g*rad+delta
   return cmd={...a,aimX:.55*Math.cos(angle2),aimY:.55*960/540*Math.sin(angle2)}
 }
 act.sample=()=>({windows:uses,changes,labels:learn?learn.count():0})
 return act
}
