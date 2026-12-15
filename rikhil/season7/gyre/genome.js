// Encode parameter changes relative to a frozen controller. The selector
// changes its mind only on delivered frames and never receives a mode ID.
import {defaults as clear} from '../breakwater/index.js'
import {defaults as split} from '../swell/index.js'
import {mirror} from '../drift/index.js'
import {defaults as squint} from '../squint/aim.js'
import {gaussian} from './gaussian.js'
import {features,units,out} from './policy.js'
export const families=['regular','half','gaps']
const shared={gap:[140,570,65],drive:[.2,6,1],slide:[0,5,.8],turn:[8,142,24],
  danger:[.5,22,3],margin:[1,55,7],hold:[-.6,2.8,.45],rate:[.18,1,.16],
  tie:[0,.2,.035],protect:[0,6,1],block:[0,1,.18]}
const steady={...shared,attack:[-1.4,3,.9],floor:[0,.85,.15],couple:[0,1,.3],
  warm:[12,128,24],blind:[0,1,.9]}
const delayed={...shared,follow:[-.25,.44,.13],guard:[-1,3,.7],
  queue:[0,2,.35],burst:[-1,4,.9],lead:[-.2,1.15,.26],extra:[-5,5,1.6],
  stack:[.76,1.25,.065],own:[0,1.9,.4]}
const intermittent={...delayed,spin:[2,28,5],sharp:[.1,3,.65],center:[.25,3,.55],
  blend:[0,1,.27],guardrail:[0,10,2],queueMargin:[2,53,8],polar:[0,1,.9]}
export const schema=k=>k==='regular'?steady:k==='half'?delayed:intermittent
const rounded=new Set(['turn','spin','extra','warm','blind','polar'])
export function origin(pilot,kind){
  const orbit=pilot.prismarc.experts.Orbit
  const v=kind==='regular'?{...clear,...orbit.breakwater,blind:0,tie:orbit.intercept.tie??.025}:
    {...split,...pilot.ripple,...squint,...pilot.squint,
      ...(kind==='half'?pilot.swell.stable:{...mirror,guardrail:3,queueMargin:15,polar:0,
        own:mirror.self,guard:split.guard,turn:pilot.ripple.turn,drive:split.drive,gap:pilot.ripple.gap,
        margin:pilot.ripple.margin,danger:split.danger,queue:split.queue})}
  const knobs={}
  for(const k of Object.keys(schema(kind))){
    const value=k==='slide'&&kind!=='regular'?pilot.ripple.orbit:v[k]
    if(!Number.isFinite(value))throw Error('Missing Gyre default '+k)
    knobs[k]=value
  }
  return {kind,knobs}
}
export function mutate(old,donor,random,dynamic,scale=1,pilot=false){
  const normal=()=>gaussian(random,pilot)
  const {kind}=old,ranges=schema(kind),names=Object.keys(ranges),knobs={...old.knobs}
  const amount=1+Math.floor(random()*7)
  for(let i=0;i<amount;i++){
    const k=names[Math.floor(random()*names.length)]
    const [lo,hi,step]=ranges[k]
    const value=random()<.14?donor.knobs[k]:knobs[k]+step*scale*normal()
    const clipped=Math.max(lo,Math.min(hi,value))
    // Canonicalize signed zero at its source so JSON round trips exactly.
    knobs[k]=rounded.has(k)?Math.round(clipped)+0:clipped
  }
  const g={kind,knobs}
  if(dynamic){
    const row=features+out
    g.net=old.net?[...old.net]:Array.from({length:units*row},(_,i)=>normal()*(i%row<features?.55:.13))
    const active=Math.floor(random()*units)
    for(let i=0;i<g.net.length;i++){
      if(donor.net&&Math.floor(i/row)===active&&random()<.17)g.net[i]=donor.net[i]
      if(random()<(i%row<features?.08:.22))
        g.net[i]=Math.min(3,Math.max(-3,g.net[i]+normal()*scale*(i%row<features?.29:.19)))
    }
  }
  return g
}
export function valid(g){
  if(!g||!families.includes(g.kind)||!g.knobs)return false
  const ranges=schema(g.kind)
  if(Object.keys(g.knobs).length!==Object.keys(ranges).length)return false
  if(g.net!==undefined&&(!Array.isArray(g.net)||g.net.length!==units*(features+out)||
      !g.net.every(v=>Number.isFinite(v)&&Math.abs(v)<=10)))return false
  return Object.entries(ranges).every(([k,[lo,hi]])=>{
    const x=g.knobs[k]
    return Number.isFinite(x)&&x>=lo&&x<=hi&&(!rounded.has(k)||Number.isInteger(x))
  })
}
export function specialist(pilot,g){
  if(!valid(g))throw Error('Invalid Gyre genome')
  const {kind,knobs:k,net}=g
  const correction=net?{gyre:net}:{}
  if(kind==='regular'){
    const base=pilot.prismarc.experts.Orbit
    const {blind,tie,...params}=k
    return {...base,breakwater:{...base.breakwater,...params,...correction},
      intercept:{...base.intercept,tie},orbitals:{...base.orbitals,blind:!!blind}}
  }
  // Keep the exact inner expert used during training. Later pilots put
  // these four wrappers outside the switch. Compass also depends on
  // Glint, which is absent inside the delayed expert.
  const {compassAim,gust,rudder,sextile,squint,drift,swell,surgeTrap,haloaim,glint,bastion,lens,prismarc,starling,
    bramble,leeward,sextant,switchback,trellis,updraft,...base}=pilot
  const {lead,extra,stack,own,protect,tie,block,rate,follow,guard,queue,burst,
    spin,sharp,center,blend,guardrail,queueMargin,polar,slide,gap,drive,turn,margin,danger,hold}=k
  const steering={gap,drive,turn,margin,danger,hold,rate,orbit:slide,follow,guard,queue,burst,...correction}
  const stable={...swell.stable,...steering,lead,extra,stack,own}
  const fan={...drift.fan,lead,extra,stack,self:own,spin,sharp,center,blend,danger:guardrail,margin:queueMargin,queue}
  return {...base,squint:{...squint,protect,tie,block,rate},
    swell:kind==='half'?{...swell,stable}:{...swell,jitter:steering},
    drift:kind==='half'?drift:{...drift,fan:polar?false:fan}}
}
export function compose(pilot,genes){
  if(!pilot.prismarc||!Array.isArray(genes))throw Error('Missing frozen mirror pilot')
  const experts={...pilot.prismarc.experts},rules={...pilot.prismarc.rules}
  const seen=new Set()
  for(const gene of genes){
    if(!gene)continue
    if(seen.has(gene.kind))throw Error('Duplicate Gyre specialist')
    seen.add(gene.kind)
    const name='Gyre'+gene.kind
    if(gene.kind==='regular'&&rules.regular==='Orbit')delete experts.Orbit
    experts[name]=specialist(pilot,gene)
    rules[gene.kind]=name
  }
  // A gaps-only edit must not activate in the stable two-tick regime.
  if(seen.has('gaps')&&!seen.has('half'))rules.half=pilot.prismarc.rules.gaps
  return {...pilot,prismarc:{...pilot.prismarc,rules,experts}}
}
