// Only this module chooses training opponents. None of the audit rosters are inputs.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {rng} from '../../sim/engine.js'
import {read} from '../../season6/common.js'
import {make,opponents,pairs,hp} from '../league.js'
import {types} from '../builds.js'
import {optimizer,update} from '../../season4/net.js'
import {policyLayout} from '../tactics.js'
import {advantages} from '../returns.js'

export const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export const roles=['Generalist','Champion hunter','League hunter','Class specialist']
export const modes=['standard','arena','lag','open','physics']
const model=id=>read('models/'+id+'.json'), kit=id=>read('season7/'+id+'.json')
export const history={Tempo:opponents.Tempo,Orbit:model('orbit'),Pioneer:model('pioneer'),
  Kestrel:model('kestrel'),Summit:model('summit'),Tidal:model('tidal')}
export const family=p=>types[p.build?.tank??14].name
const foundations={Tidal:history.Tidal,Quay:kit('quay/local'),Gale:kit('wild/gale'),
  Orbit:history.Orbit,Snare:kit('exploiters/snare'),Bolt:model('bolt'),
  Hybrid:make(25,[4,7,7,7,7,0,1,0],{gap:260,drive:2.4,avoid:4,lead:.83}),
  Ram:opponents.Ram,Atlas:model('atlas')}
const neurons=['atlas','talon','pioneer','snow']
export const adjust=(policy,random)=>{
  const p=structuredClone(policy)
  const q=p.ripple??p.quay??p.wild??p.snare??p.striker??p.pilot
  const ranges=p.quay?{depth:[35,300],flank:[25,210],brake:[1,14],avoid:[.1,5],lead:[.1,1.5]}:
    p.ripple?{gap:[70,540],turn:[12,90],orbit:[.1,3],aim:[.05,1.3]}:
    {gap:[5,830],lead:[-.15,1.7],orbit:[.03,3.8],drive:[.4,4.6],avoid:[.1,10],margin:[4,55]}
  const keys=Object.keys(ranges)
  for(let i=0;i<3;i++){
    const key=keys.splice(Math.floor(random()*keys.length),1)[0], [a,b]=ranges[key]
    const v=random()<.28||q[key]===undefined?a+random()*(b-a):q[key]+(random()-.5)*(b-a)*.64
    q[key]=Math.round(1000*Math.max(a,Math.min(b,v)))/1000
  }
  if(p.ripple){
    // The inner policy continues running even when no fan is visible.
    p.vtrace.core.gap=200+random()*360
    p.vtrace.core.avoid=2+random()*7
  }
  return p
}
export function initial(seed){
  const random=rng(seed)
  return roles.flatMap((role,k)=>Object.entries(foundations).map(([base,p],i)=>{
    const actor=p.brain?model(neurons[k]):k===0?p:adjust(p,random)
    return {id:role.split(' ')[0]+'-'+(p.brain?neurons[k]:base),role,actor,slot:i}
  }))
}
export const score=rows=>rows.reduce((a,r)=>a+(1+r.result)/2,0)/rows.length
export function targets(line,gen,roster,leader,archive,threats){
  const i=roster.indexOf(line), n=roster.length
  assert.ok(i>=0)
  const peer=roster[(i+gen*5+1)%n].actor
  const hard=threats[(i+gen)%threats.length]
  const frozen=Object.values(history)[(gen+line.slot)%Object.keys(history).length]
  const prior=archive[(i+gen)%archive.length]
  const rivals=[
    [hard,peer,frozen,prior],
    [leader,leader,leader,history.Tidal],
    [hard,prior,peer,roster[(i+gen+13)%n].actor],
    [roster[(i+9)%n].actor,hard,leader,frozen]
  ][roles.indexOf(line.role)]
  assert.equal(rivals.length,4)
  return rivals
}
function ppo(line,games,vs,random){
  const p=structuredClone(line.actor),b=p.brain,L=policyLayout(b.hidden,b.version)
  const w=Float32Array.from(b.weights)
  const batch=advantages(games,games.map((_,i)=>[hp(p),hp(vs[Math.floor(i/2)%vs.length])]))
  update(L,w,optimizer(L),batch,{rate:.002,epochs:3,minibatch:96,clip:.2,value:.42,entropy:.012,maxNorm:.65},random)
  assert.ok(w.every(Number.isFinite))
  b.weights=Array.from(w)
  return p
}
export async function generation(play,state,gen,seed,limit){
  const {roster,leader,archive,threats}=state
  const entries=roster.map((line,i)=>{
    const rivals=targets(line,gen,roster,leader,archive,threats)
    const start=seed+i*100
    const trials=(p,offset=0)=>rivals.flatMap((r,j)=>pairs(p,r,start+offset+j,1,modes[(i+gen+j)%5],limit))
    return {line,rivals,start,trials,random:rng(start+70)}
  })
  const neural=entries.filter(e=>e.line.actor.brain)
  const samples=await play(neural.flatMap(({line,trials,start})=>{
    const a=line.actor
    return [10,20].flatMap(k=>trials({...a,brain:{...a.brain,explore:start+k}},k))
  }))
  for(const [i,e] of neural.entries())e.child=ppo(e.line,samples.slice(i*16,i*16+16),e.rivals,e.random)
  for(const e of entries)e.child??=adjust(e.line.actor,e.random)
  const games=await play(entries.flatMap(e=>[...e.trials(e.line.actor),...e.trials(e.child)]))
  const logs=[]
  const next=entries.map(({line,child},i)=>{
    const a=score(games.slice(i*16,i*16+8)),b=score(games.slice(i*16+8,i*16+16))
    logs.push({id:line.id,role:line.role,parent:a,proposal:b,accepted:b>a})
    return {...line,actor:b>a?child:line.actor}
  })
  // A separate common schedule finds threats. Preserve one per class before
  // filling the remaining slots to prevent a single mirror strategy taking over.
  const screening=await play(next.flatMap(({actor})=>[leader,history.Tidal,threats[gen%threats.length]]
    .flatMap((r,j)=>pairs(actor,r,seed+5000+j,1,modes[(gen+j)%5],limit))))
  const ranks=next.map((line,i)=>({...line,points:score(screening.slice(i*6,i*6+6))})).sort((a,b)=>b.points-a.points)
  const pool=[],classes=new Set()
  for(const row of [...ranks,...ranks]){
    if(pool.length===10)break
    const tank=family(row.actor)
    if(pool.includes(row)||classes.has(tank)&&classes.size<new Set(ranks.map(r=>family(r.actor))).size)continue
    pool.push(row);classes.add(tank)
  }
  // Only training games can advance the incumbent. Always replay both policies
  // against the identical pool on new starts before replacing it.
  const challenger=ranks[0],duo=[leader,challenger.actor]
  const gate=await play(duo.flatMap(a=>pool.flatMap((r,j)=>pairs(a,r.actor,seed+6000+2*j,2,modes[j%5],limit))))
  const before=score(gate.slice(0,40)),after=score(gate.slice(40))
  const promoted=after>before,top=promoted?challenger.actor:leader
  const round={gen,logs,rank:ranks.map(({id,points})=>({id,points})),challenger:challenger.id,before,after,
    promoted,leader:hash(top),pool:pool.map(x=>x.id),attacks:pool.map(x=>hash(x.actor))}
  return {roster:next,leader:top,archive:[...archive,structuredClone(top)],threats:pool.map(x=>x.actor),round}
}
