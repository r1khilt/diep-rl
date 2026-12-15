import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {read,save} from '../../season6/common.js'
export const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export function recipe(size='pilot'){
  const load=s=>read('season7/'+s+'.json')
  const pilot=load('intercept/local'),orb=load('orbitals/local')
  const train={Intercept:pilot,Orbitals:orb,NoAction:{...orb,orbitals:{...orb.orbitals,blind:true}},
    Venture:load('venture/local')}
  const held={Press:{...pilot,venture:{fixed:1}},Sweep:{...pilot,venture:{fixed:2}},
    Latest:{...pilot,venture:{w:load('venture/pilot').training.state.w}},Response:load('response/local')}
  const spec={smoke:[1370000000,4],pilot:[1370100000,256],full:[1371000000,32768]}[size]
  assert.ok(spec)
  const [seed,starts]=spec
  return {size,seed,starts,pilot,train,held,modes:['standard','physics','arena','open'],version:1}
}
export const actor=(c,p)=>({...c.pilot,cascade:{refiner:c.train.Orbitals.orbitals.model,...p}})
if(import.meta.main){
  const [name,size]=process.argv.slice(2)
  assert.match(name,/^cascade-[a-z0-9-]+$/)
  save('runs/s7/'+name+'-in.json',recipe(size))
}
