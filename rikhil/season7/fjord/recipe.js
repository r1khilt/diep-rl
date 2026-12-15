import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {digest} from '../matched.js'
import {bundle} from '../tandem/pack.js'
import {run,verify,schedule} from '../tandem/collect.js'
import {Gyre,Static,gear} from '../gyre/cross.js'
import {conditions} from '../gyre/recipe.js'
import {Haven2} from '../sirocco/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {Rapid5,Rapid7,Stout} from '../sundial/speed.js'
import {Windrose} from '../windrose/recipe.js'
import {trainingLines} from '../sundial/pressure.js'

const movement=w=>{
  const {gap,drive,slide,turn,hold,danger,attack,gyre}=w.prismarc.experts.Gyreregular.breakwater
  return {gap,drive,slide,turn,hold,danger,attack,...(gyre?{gyre}:{})}
}
export const router={times:[64,256],moves:[movement(Gyre),movement(Static)]}
const training={Haven2,Gyre,Rapid5,Heavy:gear(Haven2,1),Slow:gear(Variable,3),
  Balanced:gear(Variable,5),Mobile:gear(Gyre,5,1),Quick:gear(Haven2,6)}
const rivals={Windrose,Static,Rapid7,Stout,Fort:gear(Variable,0),Light:gear(Variable,4,2),
  Long:gear(Gyre,6,1),Vital:gear(Haven2,2,0,2)}
const league=Object.fromEntries(Object.entries(trainingLines()).filter(([,w])=>w.build.tank===42))
assert.equal(Object.keys(league).length,14)
const seen=new Set(Object.values(training).map(digest))
for(const w of [...Object.values(rivals),...Object.values(league)])assert.ok(!seen.has(digest(w)))
const basic=['center','open','arena']
const {Haven2:A,Gyre:B,Rapid5:C,Heavy:D}=training
const small={Haven2:A,Gyre:B,Rapid5:C,Heavy:D}
const make=(seed,n,limit,parts,bench,settings=conditions.regular)=>({seed,n,limit,parts,bench,conditions:settings})
export const stages={
  smoke:make(2120010000,1,390,1,{Haven2},['center']),
  pilot:make(2120100000,4,850,1,small,basic),
  dev:make(2120200000,4,1100,1,small,basic),
  train:make(2121000000,80,1350,16,training),
  check:make(2122000000,24,1500,4,training),
  hold:make(2123000000,24,1500,4,rivals),
  adapt:make(2124000000,12,1500,4,league)
}
export function config(stage,part=0){
  assert.ok(Object.hasOwn(stages,stage))
  const {seed,bench,conditions,n,limit,parts}=stages[stage]
  assert.ok(Number.isSafeInteger(part)&&part>=0&&part<parts)
  return {family:'fjord',stage,pilot:Rapid5,router,part,seed,bench,conditions,n,limit,parts}
}
export const tag=(stage,i)=>'breakwater-fjord-'+stage+'-'+i
export const path=(stage,i)=>'runs/s7/'+tag(stage,i)+'.json'
if(import.meta.main){
  const [op,stage,first='0',count='1',id]=process.argv.slice(2)
  assert.ok(['show','run','check','pack','save'].includes(op))
  assert.ok(+count>0&&+count<=stages[stage].parts&&Number.isSafeInteger(+count))
  if(op==='pack')bundle(stage,+id,+first,+count,config,tag)
  else for(let i=+first;i<+first + +count;i++){
    const c=config(stage,i),fileName=path(stage,i)
    console.log(tag(stage,i),schedule(c).length,'openings',digest(c))
    if(op==='show')continue
    if(op==='run'&&existsSync(file(fileName))&&read(fileName).done)throw Error('Use check for finished data')
    const q=op==='run'?await run(c,fileName):read(fileName)
    console.log(verify(c,q))
    if(op==='save'){
      assert.ok(['smoke','pilot','dev'].includes(stage))
      save('season7/fjord/'+stage+'.json',q)
    }
  }
}
