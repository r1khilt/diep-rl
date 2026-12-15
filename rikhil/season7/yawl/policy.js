import {features} from './features.js'
import {lagFilter,slots} from '../drift/filter.js'
export function lead(){
 const filter=lagFilter()
 return (f,s,a,w)=>{
  const l=filter.observe(f)
  if(!w||!s.seen||!a.fire)return filter.remember(l,a)
  const fixed=!s.gaps?2:s.half?(l.c.offset===2?2.5:4.5):0
  const slot=slots(l,{fixed,sharp:1,width:1,center:1.8})[0]
  if(!slot)return filter.remember(l,a)
  const {h,g}=slot,b=s.body
  const eta=Math.min(32,h+.87*Math.max(0,Math.hypot(b.x-s.x,b.y-s.y)-142)/18)
  const predict=j=>eta*features(b,eta,j).reduce((sum,x,i)=>sum+x*w[i],0)
  const cap=x=>Math.min(s.edge,Math.max(-s.edge,x))
  const phi=Math.atan2(cap(b.y+predict(1))-s.y-s.v*(h-1),cap(b.x+predict(0))-s.x-s.u*(h-1))
  const angle=phi+(Math.floor(s.t/8)%2?1:-1)*g*Math.PI/12
  return filter.remember(l,{...a,aimX:.55*Math.cos(angle),aimY:.55*960/540*Math.sin(angle)})
 }
}
