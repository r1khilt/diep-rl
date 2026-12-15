import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {read,file,save} from '../../season6/common.js'
import {measure,streams} from '../polar/cost.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {cluster} from '../lumen/audit.js'
import {Strand,field} from '../strand/study.js'
import {fixed} from '../briar/recipe.js'
import {novel} from '../briar/data.js'
import {playable} from '../zenith/playable.js'
import {accelerate} from '../zenith/quick.js'
import {audit,path} from './archive.js'
import {roots,reserve,other,heavy} from './data.js'
import {equip} from './index.js'

const base=accelerate(playable('ZenithPlain',read))
const track=accelerate(playable('Zenith',read))
const evolved={...roots,...reserve}
const {Range,Close,Track}=fixed
const regular=['center','arena','open','physics','clean']
const gaps=['near','half','lag5','lag7','jitter','burst']
const solo=['arenaFive','arenaEight','soloLoss','arenaLoss','soloJitter','soloDrop']
const sample=['arena','clean','burst','near','arenaLoss','arenaEight']
const balanced={Base:base,Track:track,Balance:equip(base,'balance'),Safe:equip(base,'safe'),
  Pressure:equip(base,'pressure'),Stretch:equip(base,'stretch'),Late:equip(base,'late'),Early:equip(base,'early')}
function panel(seed,n,foes,conditions,players){
  const bench=Object.fromEntries(Object.entries(foes).map(([k,v])=>[k.replaceAll('-',''),v]))
  assert.equal(Object.keys(bench).length,Object.keys(foes).length)
  return {seed,n,bench,conditions,players,limit:1500}
}
function team(stage){
  const {models}=audit(stage)
  const repeated=Object.fromEntries(Object.entries(models).map(([k,p])=>[k,equip(Strand,'repeat',p)]))
  const {Joint,Finish,Greedy,Layers}=repeated
  const Once=equip(Strand,'once',models.Joint),First=equip(Strand,'first',models.Joint)
  const Guard=equip(Strand,'repeat',{...models.Joint,margin:.14})
  const Filter=equip(Strand,'regular',models.Joint)
  return {learned:{Strand,Range,Close,...repeated},
    deploy:{Strand,Range,Close,Track,Once,First,Joint,Guard,Filter},
    direct:{Strand,Range,Joint,Once,Finish,Greedy,Layers}}
}
const pilot=team('rollpilot')
const {Flat,State,Joint,Layers}=pilot.learned
const repeat={Strand,Range,Close,Flat,State,Joint,Layers}
export const panels={
  pilot:panel(2008300000,3,reserve,['arena','clean','near','burst'],pilot.learned),
  single:panel(2008301000,3,reserve,['arena','clean','near','burst'],pilot.deploy),
  shift:panel(2008302000,2,other,['arena','near','arenaEight'],pilot.direct),
  switch:panel(2008303000,3,evolved,['clean','arena','near','burst','arenaLoss'],balanced),
  broader:panel(2008304000,2,novel,['arena','near','burst'],balanced),
  pressure:panel(2008305000,5,heavy,sample,balanced),
  modes:panel(2008306000,8,evolved,[...regular,...gaps,...solo],balanced),
  fast:panel(2008308000,8,other,[...regular,...gaps,...solo],balanced),
  safety:panel(2008310000,4,field,['arena','jitter','near'],balanced),
  repeat:panel(2008311000,3,reserve,sample,repeat),
  outside:panel(2008312000,3,other,sample,repeat),
  stock:panel(2008313000,3,heavy,sample,repeat),
  original:panel(2008314000,3,novel,sample,repeat)
}
for(const [i,[stage,label]] of [['rollfirst','first'],['rollhard','hard'],['rolllate','late']].entries()){
  if(!existsSync(file(path(stage))))continue
  const start=2008320000+40000*i,{learned,deploy,direct}=team(stage)
  panels[label+'familiar']=panel(start,6,roots,sample,learned)
  panels[label+'unseen']=panel(start+2000,12,reserve,sample,learned)
  panels[label+'variant']=panel(start+4000,10,other,regular,learned)
  panels[label+'delayed']=panel(start+6000,10,other,gaps,direct)
  panels[label+'health']=panel(start+8000,8,heavy,sample,direct)
  panels[label+'timing']=panel(start+10000,8,evolved,solo,deploy)
  panels[label+'once']=panel(start+12000,12,other,sample,deploy)
  panels[label+'novel']=panel(start+14000,6,novel,sample,direct)
}
export function report(k,base){
  const c=panels[k],g=check(c,read('season7/rollout/'+k+'.json'))
  base??=Object.keys(g)[0]
  assert.ok(Object.hasOwn(g,base))
  for(const [id,rows] of Object.entries(g)){
    const {after:a,delta:d}=table(rows,g[base],c.seed,false)
    const {interval:b}=cluster(rows,g[base],c.seed)
    console.log(k,id,a.w,a.d,a.l,...[a.mean,d.mean,d.lo,d.hi,b.lo,b.hi].map(x=>(x*100).toFixed(2)))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(k=>report(k))
  else if(op==='cost'){
    const tape=streams(Object.keys(evolved),2008490000,evolved,Strand,['arena','clean','near','burst'])
    save('season7/rollout/cost.json',measure(tape,pilot.learned,5))
  }
  else await experiment('rollout',panels)
}
