import {save,read} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {arms,basic,race} from './search.js'
import {summarize} from '../league.js'
import {roster} from '../equinox/recipe.js'
import {mutate} from '../wild/shards.js'
import assert from 'node:assert/strict'
export const domains={regular:['center','open','physics'],sampled:['sampled','half','near'],irregular:['short','burst','uneven']}
export function evolve(q,r,amp){
 const jitter=(x,d,lo,hi)=>Math.max(lo,Math.min(hi,x+(r()*2-1)*d*amp))
 const p={...q}
 const pick=a=>a[Math.floor(r()*a.length)]
 const params={gap:[110,205,620],turn:[25,12,95],lead:[.14,-.2,.3],hold:[.55,0,1.4],orbit:[.65,.25,2]}
 for(const [k,v] of Object.entries(params))if(r()<.65)p[k]=jitter(p[k],...v)
 p.turn=Math.round(p.turn)
 if(r()<.22)p.track=pick([0,0,1,-1])
 if(r()<.26)p.surge=pick([0,0,42,90,-65])
 if(r()<.3)p.on=pick([36,54,88,145,220])
 if(r()<.27)p.off=pick([0,0,0,8,20,45])
 if(r()<.33)p.rest=pick([0,0,12,25,55,95])
 if(r()<.33)p.wait=pick([0,0,35,95,150,350,620])
 return p
}
export function rank(data){
 return Object.entries(data).map(([name,rows])=>{
  const q=summarize(rows)
  const fitness=rows.reduce((s,g)=>s+g.result-.12*(g.result<0)+.09*(g.hp[0]/178-g.hp[1]/138)+.09*g.result*(1-g.ticks/1500),0)/rows.length
  return {name,...q,fitness}
 }).sort((a,b)=>b.fitness-a.fitness)
}
export const variants=(seed,n)=>Object.fromEntries(Array.from({length:n},(_,i)=>['V'+i,mutate(roster.Triplet,'focus',rng(seed+i),.85)]))
export const total=rows=>rows.reduce((s,q)=>({jobs:s.jobs+q.games,ticks:s.ticks+q.ticks}),{jobs:0,ticks:0})
if(import.meta.main){
 const gens=Number(process.argv[2]||6),width=Number(process.argv[3]||10)
 assert.ok(Number.isInteger(gens)&&gens>=2&&gens<=60&&Number.isInteger(width)&&width>=6&&width<=48)
 const report={},selected={},all=[]
 for(const [i,[domain,modes]] of Object.entries(domains).entries()){
   const seed=1751000000+i*1000000,r=rng(seed+87111)
   const history=[],archive=[]
   let elites=[basic,arms.Pin,arms.Dash,arms.Bait]
   for(let j=0;j<gens;j++){
     const players={Keep:arms.Keep}
     for(let k=0;k<width-1;k++)players['R'+k]=k<elites.length?elites[k]:evolve(elites[Math.floor(r()*elites.length)],r,1.5-j/gens)
     const enemies={Triplet:roster.Triplet,...variants(seed+81100+j,1)}
     const ranking=rank(race(players,seed+1000*j,2,modes,enemies))
     all.push(...ranking)
     const best=ranking.filter(g=>g.name!=='Keep').slice(0,3)
     elites=best.map(g=>players[g.name])
     archive.push(elites[0])
     history.push({best:best[0],baseline:ranking.find(g=>g.name==='Keep'),champion:elites[0]})
     console.log('generation',domain,j,best[0].points)
   }
   const candidates=Array.from(new Set(archive.concat([basic,...elites]).map(p=>JSON.stringify(p))),s=>JSON.parse(s))
   const players={Keep:arms.Keep,...Object.fromEntries(candidates.map((p,k)=>['C'+k,p]))}
   const enemies={Triplet:roster.Triplet,...variants(seed+82110,3)}
   const ranking=rank(race(players,seed+70000,4,modes,enemies))
   all.push(...ranking)
   const ref=ranking.find(g=>g.name==='Keep'),best=ranking[0]
   selected[domain]=best.points>ref.points+.025?players[best.name]:arms.Keep
   report[domain]={history,candidates,ranking}
   console.log('selected',domain,ref.points,best.points,selected[domain])
   save('season7/rudder/search.json',{gens,width,report,usage:total(all)})
   save('season7/rudder/local.json',selected)
 }
}
