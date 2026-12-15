// Mutate only continuous controller settings. Keep tactical IDs, compiled
// networks, hidden widths and recognition thresholds intact.
import {build,types} from '../builds.js'
import {defaults as ripple} from '../ripple/index.js'
import {defaults as quay} from '../quay/index.js'

const range={
  gap:[50,1100,94],drive:[.1,6,.73],orbit:[-2.2,3.8,.59],turn:[12,134,14],switch:[15,151,19],
  chase:[-1,3,.44],center:[-1.5,3,.35],wall:[0,8,.9],avoid:[.05,20,1.7],margin:[3,72,8],
  horizon:[8,36,4],early:[-420,320,76],retreat:[0,1,.2],smooth:[.1,1,.14],
  lead:[-.5,2.1,.19],extra:[-6,11,1.6],stack:[.1,1.4,.18],weave:[-.2,.2,.05],
  hold:[0,2,.24],follow:[-.4,2,.3],danger:[.25,20,2.2],burst:[.2,3,.36],need:[.05,1,.16],
  linger:[1,24,4],rate:[.18,1,.1],shield:[0,.7,.12],reserve:[0,1,.19],withdraw:[40,360,48],
  precision:[10,105,14],volley:[1,30,4],pressure:[.1,4,.52],flank:[-100,350,52],
  depth:[-200,350,57],brake:[-6,20,3],look:[0,25,4],spin:[-3,3,.7],vertical:[0,1050,103],
  strafe:[.2,4,.55],coast:[0,150,18],commit:[50,650,75],curve:[0,2,.2],period:[2,128,9],
  recover:[0,1,.1],trigger:[.02,1,.11],cut:[0,2,.28],guard:[50,730,66],range:[75,800,38],
  focus:[.05,1.7,.18],sync:[0,1.4,.16],forecast:[.1,1.8,.2],pellet:[0,.3,.03],
  border:[0,4,.8],aim:[0,1,.23],arc:[-.25,.25,.04],offset:[-3,3,.5],drift:[-2,2,.46],
  split:[0,275,39],pulse:[0,240,35],anticipate:[-3,3,.39],own:[0,2,.27]
}
const integer=new Set(['switch','horizon','turn','period','linger','look','volley','coast'])
export const pick=(draw,items)=>items[Math.floor(draw()*items.length)]
const normal=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(Math.PI*2*r())
const valid=(obj,k)=>typeof obj[k]==='number'&&Object.hasOwn(range,k)
function controls(p){
  const branches=[]
  function add(part,base={},copies=1){
    if(!part)return
    const keys=Object.keys({...base,...part}).filter(k=>valid({...base,...part},k))
      .filter(k=>k!=='guard'||part.guard>20)
      .filter(k=>k!=='aim'||part===p.ripple||part===p.undertow)
    if(keys.length)for(let i=0;i<copies;i++)branches.push({part,base,keys})
  }
  for(const layer of [p.pilot,p.striker,p.vtrace?.core,p.wild,p.flank,p.typhoon?.box,p.snare,p.snare?.box])add(layer)
  add(p.ripple,ripple,6)
  add(p.quay,quay,5)
  add(p.undertow,{},6)
  for(const layer of [p.harbor,p.guard,p.transfer,p.crush,p.striker?.swarm,p.vtrace?.core?.swarm])add(layer)
  if(!branches.length)throw Error('Missing mutable controls')
  return branches
}
export function mutate(parent,draw,temperature=1){
  const p=structuredClone(parent)
  const {tank,stats}=p.build
  // These policies assume the exact Helm build. Keep full reload for the rest.
  if(!p.swell&&!p.ripple&&draw()<.31){
    const slots=tank===23?[0,5,6,7]:[0,0,2,3,4,5,6,6,7]
    const src=pick(draw,slots.filter(k=>stats[k]>0))
    const dst=pick(draw,slots.filter(k=>k!==src&&stats[k]<types[tank].stats[k].max))
    if(src!=null&&dst!=null){
      const n=Math.min(1+Number(draw()<.25),stats[src],types[tank].stats[dst].max-stats[dst])
      stats[src]-=n;stats[dst]+=n
    }
  }
  p.build=build(tank,stats)
  const groups=controls(p),width=1+Math.floor(5*draw()**1.4)
  for(let i=0;i<width;i++){
    const {part,base,keys}=pick(draw,groups)
    const k=pick(draw,keys),[lo,hi,jump]=range[k]
    const v=(part[k]??base[k])+normal(draw)*jump*temperature
    const bounded=Math.min(hi,Math.max(lo,v))
    part[k]=integer.has(k)?Math.round(bounded):Math.round(bounded*10000)/10000
  }
  return p
}
