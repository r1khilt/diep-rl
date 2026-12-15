// Engine transfer with frozen policies. Native is primary. The paired
// camera correction is diagnostic and uses identical starting positions.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {analyze,run} from '../polar/away.js'
import {rivals} from '../orrery/recipe.js'
import {entireField} from '../sextant/panel.js'
import {arms} from './recipe.js'
const changed=rivals(['Triplet','Twin','Tank','Auto5','PentaShot','Gunner','MachineGun','Rocketeer'],
  1798500000,3,false,entireField)
const {Windrose,Sirocco}=arms
export const away={
  seed:1791000000,n:24,limit:2250,players:{Windrose,Sirocco},
  bench:{...changed,SpreadShot:entireField.SpreadShot,Windrose,Factory:entireField.Factory}
}
export function summary(packet){
  const r=analyze(packet,away)
  const x={}
  for(const k of ['native','settled']){
    const p=r[k]
    x[k]={classes:p.classes,opponents:p.opponents}
  }
  return {...x,differences:[r.Windrose,r.Sirocco]}
}
if(import.meta.main){
  const [op]=process.argv.slice(2),name='sirocco-away'
  assert.ok(['report','run','save'].includes(op))
  const path='runs/s7/'+name+'.json'
  if(op==='run')assert.ok(!existsSync(file(path)))
  const packet=op==='run'?await run(away,name):read(op==='save'?path:'season7/sirocco/away.json')
  const results=summary(packet)
  if(op!=='report')save('season7/sirocco/away.json',packet)
  console.log(packet.usage,results.native,results.differences)
}
