import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {build} from '../builds.js'
import {Windrose,panels as previous} from '../windrose/recipe.js'
import {entireField as field} from '../sextant/panel.js'
import {experiment} from '../polar/experiment.js'
import {check,modes} from '../polar/bench.js'
import {estimate} from '../polar/score.js'
export function allocation(speed,movement=0,regen=0){
  const n=12-speed-movement-regen
  // With damage and penetration fixed, use the best stationary durability
  // product as an initial proposal. The simulator decides actual wins.
  let best=-1,result
  for(let body=0;body<=7;body++){
    const hp=n-body
    if(hp<0||hp>7)continue
    const score=(5+body)*(138+20*hp)
    if(score>best){
      result=[movement,7,7,7,speed,body,hp,regen]
      best=score
    }
  }
  assert.ok(result)
  return build(42,result)
}
export const player=(b,options={},pilot=Windrose)=>({build:b,ballast:{pilot,...options}})
const {Orrery,Solstice}=previous.mirror.bench
export const heavy={Windrose,Orrery,Triplet:field.Triplet,Auto5:field.Auto5,
  Kitehawk:read('season7/kitehawk/local.json'),Factory:field.Factory}
const regular=['center','open','physics','half','jitter','burst']
const create=(seed,n,bench,players,conditions=regular,limit=1500)=>({seed,n,bench,players,conditions,limit})
const gear={Windrose}
for(const speed of [6,4,2,0]){
  const b=allocation(speed)
  gear['Plain'+speed]=player(b)
  gear['Lead'+speed]=player(b,{lead:1})
  gear['Press'+speed]=player(b,{lead:1,close:1.55})
  gear['Move'+speed]=player(allocation(speed,3),{lead:1,close:.8})
}
export const sweep={Windrose}
for(let i=6;i>=0;i--)sweep['Plain'+i]=player(allocation(i))
const visible={Windrose,Orrery,Solstice,Orbitals:previous.mirror.bench.Orbitals}
const tough={...visible,Triplet:field.Triplet,Auto5:field.Auto5,
  Factory:field.Factory,Kitehawk:heavy.Kitehawk}
const fieldModes=['center','arena','open','physics','half','jitter','burst','clean']
export const panels={
  scout:create(1780300000,2,field,{Windrose,Plain0:sweep.Plain0,Plain3:sweep.Plain3,Plain6:sweep.Plain6},fieldModes),
  durable:create(1780400000,12,tough,sweep,Object.keys(modes)),
  overall:create(1780500000,5,field,sweep,Object.keys(modes)),
  smoke:create(1780100000,1,{Solstice,Factory:field.Factory},
    {Windrose,Plain0:gear.Plain0,Lead0:gear.Lead0,Move2:gear.Move2},['center','jitter'],480),
  screen:create(1780200000,2,heavy,gear,regular,1200)
}
export function scores(c,q){
  const games=check(c,q)
  return Object.entries(games).map(([name,g])=>{
    const {w,l,d,mean}=estimate(g,null,false,c.seed,1)
    const {lo,hi}=estimate(g,games.Windrose,false,c.seed)
    const part=f=>{
      const rows=g.filter(f)
      return rows.length?rows.reduce((s,r)=>s+(r.result+1)/2,0)/rows.length:null
    }
    return {name,w,l,d,mean,lo,hi,mirror:part(g=>g.tank===42),other:part(g=>g.tank!==42)}
  }).sort((a,b)=>b.mean-a.mean)
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')for(const k of keys){
    const rows=scores(panels[k],read('season7/ballast/'+k+'.json'))
    for(const {name,w,l,d,mean,lo,hi,mirror,other} of rows)console.log(name,w,l,d,
      ...[mean,lo,hi,mirror,other].map(v=>v===null?'–':(v*100).toFixed(2)))
  }else await experiment('ballast',panels)
}
