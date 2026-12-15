// A second selection step uses only training checkpoints. Each class must
// earn a replacement against its own incumbent on a shared schedule.
// The confirmation scores are reported regardless of direction.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {interval} from '../stats.js'
import {family,hash,history,modes} from './population.js'
import {register,once} from './freeze.js'
import {requests,pack,decode,stats} from './boards.js'

export function candidates(s,m){
  return Object.entries(m.current).map(([id,incumbent])=>{
    const tank=family(incumbent),list=[incumbent]
    // The current opponent wins all ties. Compare with the original pilots
    // as well as all surviving policies of the same class.
    for(const row of [...s.roster,...s.origin]){
      if(family(row.actor)!==tank||list.some(p=>hash(p)===hash(row.actor)))continue
      if(Object.values(m.players).some(p=>hash(p)===hash(row.actor)))continue
      list.push(row.actor)
    }
    return {id,tank,list}
  })
}
export const total=a=>a.reduce((t,v)=>t+v,0)
export function choose(scores){
  assert.ok(scores.length>0&&scores.every(x=>x.length===scores[0].length))
  return scores.reduce((best,v,i)=>total(v)>total(scores[best])?i:best,0)
}
export function design(seed){
  return {selection:{modes,n:1,seed:seed+700000},confirmation:{modes,n:4,seed:seed+750000}}
}
export function measure(cells,refs,schedule){
  const flatten=field=>cells.flatMap(c=>decode(c[field],refs,schedule).map(x=>({...x,enemy:c.id+'/'+x.enemy})))
  const a=flatten('after'),b=flatten('before')
  return {before:stats(b),after:stats(a),delta:interval(a,b)}
}
export async function qualify(s,play,usage,saveLock){
  const m=register(s),bank=candidates(s,m)
  const training={Tidal:history.Tidal,Pioneer:history.Pioneer,Orbit:history.Orbit}
  const refs={Tempo:history.Tempo,Pulse:m.players.Pulse,Tidal:history.Tidal}
  const {selection,confirmation}=design(s.seed)
  const simulate=async (actors,opponents,plan)=>{
    const width=2*plan.n*plan.modes.length*Object.keys(opponents).length
    const output=await play(actors.flatMap(p=>requests(p,opponents,plan)))
    return actors.map((_,i)=>pack(output.slice(i*width,(i+1)*width),opponents,plan))
  }
  const screen=await simulate(bank.flatMap(c=>c.list),training,selection)
  const chosen=bank.map(({id,tank,list})=>{
    const scores=screen.splice(0,list.length)
    return {id,tank,scores,index:choose(scores),hashes:list.map(hash)}
  })
  const locked={training:s.freeze,selection,confirmation,chosen}
  saveLock(locked)
  const unique=new Map()
  for(const [i,c] of bank.entries()){
    for(const p of [c.list[0],c.list[chosen[i].index]])unique.set(hash(p),p)
  }
  const results=await simulate([...unique.values()],refs,confirmation)
  const byHash=new Map([...unique.keys()].map((k,i)=>[k,results[i]]))
  const cells=chosen.map(({id,tank,hashes,index})=>({id,tank,index,
    before:byHash.get(hashes[0]),after:byHash.get(hashes[index])}))
  return {...locked,lock:hash(locked),cells,usage,score:measure(cells,refs,confirmation)}
}
if(import.meta.main){
  const {withPool}=await import('../../season4/pool.js')
  const tag=process.argv[2]??'cycle1'
  assert.match(tag,/^[a-z0-9-]+$/i)
  const path='runs/s7/pop-'+tag
  const s=read(path+'.json')
  await withPool(async(play,usage)=>{
    const result=await qualify(s,play,usage,locked=>{
      once(path+'-lineup.json',locked)
      console.log('Locked',locked.chosen.map(c=>[c.tank,c.index]),usage.jobs)
    })
    once(path+'-quality.json',result)
    console.log(result.score,usage)
  },Number(process.env.S4_MAX_WORKERS||5))
}
