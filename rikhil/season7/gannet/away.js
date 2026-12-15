// Run sibling-engine arms independently and insist on equal starting
// coordinates before aligning any of the games. Use only local engines.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {run,tasks} from '../polar/away.js'
import {table} from '../polar/paired.js'
import {rivals} from '../gust/recipe.js'
import {verify} from '../sundial/away.js'
import {School} from '../school/independent.js'
import {Haven2} from '../sirocco/recipe.js'
import {Rapid5,Rapid7} from '../sundial/speed.js'
import {Dual5,Dual7} from '../gyre/paired.js'
import {Gannet,Pair,Neural,Wait,Core,Vortex,panels} from './recipe.js'
import {roster as largerTrim} from './trim.js'

const classes=['Twin','Triplet','MachineGun','TwinFlank','FlankGuard','PentaShot','Hunter',
  'Predator','Rocketeer','Auto5','GunnerTrapper','Streamliner']
const {Ratio,Limited,Large}=largerTrim('implicit')
const pilots={Haven2,Rapid5,Rapid7,Dual5,Dual7,Pair,Gannet,Neural,Wait,Core,Vortex,Ratio,Limited,Large}
export const cases={
  quill:{seed:1788570000,n:12,limit:2250,bench:{
    ...rivals([...classes,'Overlord','AutoGunner','Annihilator','Hybrid'],1788850000,3),School,Haven2
  }},
  flight:{seed:2140000000,n:8,limit:2250,bench:{...rivals(classes,2141100000),School,Haven2}},
  sibling:{seed:2140100000,n:24,limit:2250,bench:{...rivals(classes,2141110000,2),School,Haven2}},
  mirrors:{seed:2140200000,n:20,limit:2250,bench:panels.mirrors.bench},
  evolved:{seed:2140300000,n:16,limit:2250,bench:panels.leaguepeers.bench},
  scout:{seed:2140400000,n:3,limit:2250,bench:panels.mirrors.bench},
  expanded:{seed:2140700000,n:12,limit:2250,bench:{
    ...rivals([...classes,'Overlord','AutoGunner','Annihilator','Hybrid'],2141540000,3),School,Haven2
  }}
}
export function arm(id,k){
  assert.ok(Object.hasOwn(cases,id)&&Object.hasOwn(pilots,k))
  return {...cases[id],players:{[k]:pilots[k]}}
}
const tag=(id,k)=>'gannet-away-'+id+'-'+k.toLowerCase()
export const path=(id,k)=>'season7/gannet/'+id+'-'+k.toLowerCase()+'.json'
export function combine(id,mode,keys,load=k=>read(path(id,k))){
  assert.ok(mode==='native'||mode==='settled')
  assert.ok(keys.length>=2&&new Set(keys).size===keys.length)
  const base=cases[id],jobs=tasks(base),games={},players={}
  let starts
  for(const k of keys){
    const c=arm(id,k),q=verify(c,load(k))
    const rows=q.records[k],hashes=rows.map(r=>r[3])
    starts??=hashes
    assert.deepEqual(hashes,starts)
    players[k]=c.players[k]
    games[k]=jobs.map(({enemy,condition,seed,seat},i)=>{
      const [result,ticks,timeout]=rows[i]
      return {enemy,condition,seed,seat,tank:base.bench[enemy].build.tank,result,ticks,timeout}
    }).filter(g=>g.condition===mode)
  }
  return {spec:{...base,players,conditions:[mode]},games}
}
export function report(id,keys){
  for(const mode of ['native','settled']){
    const {spec,games}=combine(id,mode,keys)
    for(const k of keys.slice(1))for(const byClass of [false,true]){
      const {after:a,base:b,delta:d,grid}=table(games[k],games[keys[0]],spec.seed,byClass)
      console.log(id,mode,k,keys[0],byClass?'class':'pilot',a.w,a.l,a.d,...[a.mean,b.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),JSON.stringify(grid))
    }
  }
}
if(import.meta.main){
  const [op,id,...keys]=process.argv.slice(2)
  assert.ok(['show','run','save','report'].includes(op)&&keys.length)
  if(op==='report')report(id,keys)
  else for(const k of keys){
    const c=arm(id,k),name=tag(id,k),raw='runs/s7/'+name+'.json'
    console.log(name,tasks(c).length,digest(c))
    if(op==='show')continue
    if(op==='run')assert.ok(!existsSync(file(raw)))
    const q=verify(c,op==='run'?await run(c,name):read(raw))
    save(path(id,k),q)
    console.log(q.usage)
    if(k!=='Rapid5'&&existsSync(file(path(id,'Rapid5'))))report(id,['Rapid5',k])
  }
}
