import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {run,verify,schedule} from '../tandem/collect.js'
import {bundle} from '../tandem/pack.js'
import {modes} from '../polar/bench.js'
import {Variable} from '../sirocco/extension.js'
import {player,allocation,sweep} from '../ballast/recipe.js'
import {panels} from '../windrose/recipe.js'
import {opening} from '../wild/field.js'
import {entireField} from '../sextant/panel.js'
import {rivals} from '../gust/recipe.js'
import {names} from './index.js'

const {Plain0,Plain3,Plain6,Windrose}=sweep
const {Orbitals,Orrery,Solstice,Equinox,Facets,Squall,Intercept}=panels.mirror.bench
const {PentaShot,Twin,Triplet,TripleTwin,FlankGuard,Auto5,MachineGun,Annihilator}=entireField
const skills={PentaShot,Twin,Triplet,TripleTwin,FlankGuard,Auto5,MachineGun,Annihilator}
const strong={Windrose,Plain0,Plain3,Plain6,Orbitals,Orrery,Solstice,Equinox}
const compact={Windrose,Plain0,Triplet,PentaShot,Twin,TripleTwin}
const shortlist={...compact,...rivals(['Triplet','PentaShot'],1958000000,1)}
const full={...skills,...strong,...rivals(Object.keys(skills),1958100000,1)}
const fresh={...rivals(Object.keys(skills),1958200000,2),Facets,Squall,Intercept,Octo:opening(entireField.OctoTank.build.tank,2)}
const basic=['center','open','half','burst']
const extended=[...basic,'physics','sampled','jitter','loss']
const trial=(seed,n,limit,parts,bench,conditions=basic,level=7,warm=384)=>({
  pilot:level===7?Variable:player(allocation(level),{},Variable),router:{warm},seed,n,limit,parts,bench,conditions})
export const stages={
  smoke:trial(1950010000,1,490,1,{PentaShot,Windrose},['center','burst'],7,228),
  pilot:trial(1950100000,4,1080,1,shortlist),
  dev:trial(1950200000,4,1080,1,shortlist),
  transfer:trial(1950300000,4,1500,1,fresh,extended),
  train:trial(1951000000,32,1500,16,full,extended),
  heavy:trial(1952000000,32,1500,16,full,extended,5),
  scale:trial(1953000000,96,1500,48,full,Object.keys(modes)),
  long:trial(1954000000,12,1500,4,full,Object.keys(modes),7,720)
}
export const tag=(stage,i)=>'breakwater-luff-'+stage+'-'+i
export function config(stage,part=0){
  assert.ok(Object.hasOwn(stages,stage))
  const {pilot,router,seed,bench,conditions,n,limit,parts}=stages[stage]
  assert.ok(Number.isSafeInteger(part)&&part>=0&&part<parts)
  return {family:'luff',stage,pilot,router,part,seed,bench,conditions,n,limit,parts}
}

if(import.meta.main){
  const [op,stage,first='0',count='1',id]=process.argv.slice(2)
  assert.ok(['show','run','check','pack'].includes(op))
  assert.ok(Number.isSafeInteger(+count)&&+count>0)
  if(op==='pack'){
    assert.ok(stage!=='smoke')
    bundle(stage,+id,+first,+count,config,tag)
  }else for(let i=+first;i<+first+(+count);i++){
    const c=config(stage,i),path='runs/s7/'+tag(stage,i)+'.json'
    console.log(tag(stage,i),schedule(c).length*names.length,digest(c))
    if(op==='show')continue
    const p=op==='run'?await run(c,path):read(path)
    console.log(verify(c,p))
  }
}
