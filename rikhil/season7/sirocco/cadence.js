// Recheck the previously rejected movement correction. Compass remains
// disabled on a consistent two-tick history in both policies.
import {read,save,file} from '../../season6/common.js'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {HavenTiming,Haven2} from './recipe.js'
import {rivals} from '../orrery/recipe.js'
import {entireField} from '../sextant/panel.js'
import {analyze,run} from '../polar/away.js'
import {experiment} from '../polar/experiment.js'

const players={Haven2,HavenTiming}
const bench=seed=>rivals(['Triplet','PentaShot','Twin'],seed,5,true,entireField)
export const panels={
  cadence:{seed:1791800000,n:28,limit:1500,players,bench:bench(1798800000),
    conditions:['half','sampled','near','far']}
}
export const sibling={seed:1791900000,n:20,limit:2250,players,bench:bench(1798900000)}
if(import.meta.main){
  const [op,key]=process.argv.slice(2)
  if(key==='cadence')await experiment('sirocco',panels)
  else{
    assert.ok(key==='sibling'&&['report','run','save'].includes(op))
    const dest='season7/sirocco/sibling.json',tag='sirocco-sibling',raw='runs/s7/'+tag+'.json'
    if(op==='run')assert.ok(!existsSync(file(raw)))
    const q=op==='run'?await run(sibling,tag):read(op==='save'?raw:dest)
    const r=analyze(q,sibling)
    if(op!=='report')save(dest,q)
    console.log(q.usage)
    for(const k of ['native','settled']){
      console.log(k,r[k].classes.delta)
      for(const [id,group] of Object.entries(r[k].byClass))console.log(id,group.delta)
    }
  }
}
