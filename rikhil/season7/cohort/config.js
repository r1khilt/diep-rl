// A training-only bridge. The prior cycle contributes actors exclusively.
// No rankings, game records, entrant files or assessment layouts are inputs.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {rivals} from '../clash/recipe.js'

export const roles=['Generalist','Champion hunter','League hunter','Class specialist']
export const tag=(epoch,index)=>'cohort-'+epoch+'-'+String(index).padStart(2,'0')
export const presets={
  smoke:{rounds:1,width:3,screen:1,keep:2,recheck:1,confirm:2,limit:110,cap:125,seconds:60},
  pilot:{rounds:3,width:8,screen:3,keep:3,recheck:6,confirm:16,limit:850,cap:1500,seconds:800},
  full:{rounds:34,width:18,screen:8,keep:4,recheck:18,confirm:96,limit:1080,cap:1500,seconds:3150}
}
const {Helm,Cover,Atlas,Talon,Breach,Snare,Sail,Echo,Formation,Duelist,Maple,Orbit}=rivals
const child=id=>read('season7/'+id+'.json')
const model=id=>read('models/'+id+'.json')
export const extra={Squall:model('squall'),Flow:child('undertow/flow'),Quay:child('quay/balanced'),
  Flank:child('flank/local'),Helm,Cover,Atlas,Talon,Breach,Snare,Sail,Echo}
export const anchors={Squall:extra.Squall,Tidal:model('tidal'),Tempest:model('tempest'),
  Helm,Cover,Duelist,Maple,Orbit,Formation,Quay:extra.Quay,Flank:extra.Flank,Flow:extra.Flow,SwiftWild:{build:extra.Flank.build,wild:extra.Flank.flank}}

export function initial(source){
  assert.equal(source.epoch,1)
  const {roster,threats,archive}=source
  assert.deepEqual([roster.length,threats.length,archive.length],[36,10,5])
  const lines=roster.map(({id,role,actor},i)=>{
    assert.equal(role,roles[Math.floor(i/9)])
    return {id,role,actor}
  })
  for(const [i,[name,actor]] of Object.entries(extra).entries())
    lines.push({id:'Specialist-'+name,actor,role:roles[i%4]})
  return {lines,archive,threats,anchors,source:digest({roster,threats,archive})}
}

export function config(bank,epoch=2,size='full'){
  assert.ok(Number.isInteger(epoch)&&epoch>=2&&epoch<=31)
  assert.ok(Object.hasOwn(presets,size))
  assert.equal(bank.lines.length,48)
  assert.equal(new Set(bank.lines.map(p=>p.id)).size,48)
  return {version:1,epoch,size,seed:1050000000+(epoch-2)*3000000+['full','pilot','smoke'].indexOf(size)*1000000,
    ...presets[size],bank}
}
if(import.meta.main){
  const [source='runs/s7/pop-cycle1.json',size='full']=process.argv.slice(2)
  assert.ok(['runs/s7/pop-cycle1.json','season7/population/cycle1.json'].includes(source))
  const c=config(initial(read(source)),2,size)
  save('runs/s7/cohort-2-'+size+'-in.json',c)
  console.log(c.epoch,c.size,c.bank.lines.length,'actors',c.bank.source)
}
