import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {file,read,save} from '../../season6/common.js'
import {createAgent} from '../../season4/agents.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {measure,streams} from '../polar/cost.js'
import {cluster} from '../lumen/audit.js'
import {league,focus} from '../zenith/recipe.js'
import {field} from '../strand/study.js'
import {playable} from '../juno/playable.js'
import {pilot as Linear,train,hold,variations} from './data.js'
import {equip} from './index.js'
import {audit,path} from './fit.js'

const Press=focus.HeliosPress,Juno=playable('Juno',read),Late=playable('JunoLate',read)
const Close=equip(Linear,{constant:2}),Slip=equip(Linear,{constant:7}),Range=equip(Linear,{constant:9})
const Healthy=equip(Linear,{rule:'healthy'}),Camera=equip(Linear,{rule:'camera'})
const Risk=equip(Linear,{rule:'risk'}),Clear=equip(Linear,{rule:'clear'})
const manual={Linear,Close,Healthy,Camera,Risk,Clear,Range,Slip}
const regular=['arena','clean','center','physics','open']
const delay=['near','sampled','lag5','lag8','lag10','longView']
const gaps=['burst','uneven','jitter','short','loss']
const solo=['arenaEight','arenaLoss','soloBurst','soloDrop','centerFive','openEight']
const sample=['clean','arena','burst','near','arenaEight','arenaLoss']
const panel=(seed,n,bench,conditions,players,limit=1500)=>({seed,n,bench,conditions,players,limit})
export function team(stage){
  const {model,pooled}=audit(stage)
  const use=q=>equip(Linear,{model,...q})
  const Vesper=use({}),Cautious=use({risk:.45,penalty:1,budget:.03})
  const Value=use({margin:0}),Budget=use({margin:0,budget:.01}),Safety=use({margin:0,penalty:2})
  const Average=equip(Linear,{model:pooled,margin:.025})
  return {main:{Press,Linear,Late,Camera,Close,Vesper,Cautious},
    ablation:{Linear,Average,Value,Budget,Safety,Vesper,Cautious},
    primary:{Linear,Close,Camera,Vesper,Cautious},full:{Press,Juno,Linear,Late,Vesper,Cautious}}
}
const pilot=team('vesperpilot')
export const panels={
  first:panel(2008660000,3,hold,sample,pilot.main),
  fixed:panel(2008661000,3,hold,sample,manual),
  other:panel(2008662000,2,variations,['arena','burst','arenaLoss'],pilot.primary),
  loss:panel(2008663000,3,hold,[...gaps,...solo],pilot.ablation),
  earlier:panel(2008664000,3,train,sample,pilot.main),
  check:panel(2008665000,2,field,['clean','near'],pilot.primary),
  hand:panel(2008666000,20,hold,[...regular,...delay,...gaps,...solo],manual),
  approach:panel(2008668000,6,variations,[...regular,...delay,...gaps,...solo],manual),
  controls:panel(2008670000,10,variations,sample,pilot.ablation),
  league:panel(2008672000,6,league,sample,pilot.full)
}
for(const [i,[stage,tag]] of [['vespercore','core'],['vesperwide','wide'],['vesperlong','long']].entries()){
  if(!existsSync(file(path(stage))))continue
  const start=2008680000+35000*i,group=team(stage)
  if(stage==='vespercore'){
    const {Vesper,Cautious}=group.main
    panels.compare=panel(2008667000,4,variations,sample,{Linear,Late,Camera,Pilot:pilot.main.Vesper,Vesper,Cautious})
    panels.rematch=panel(2008667500,12,hold,sample,{Linear,Late,Camera,Close,Vesper,Cautious})
  }
  panels[tag+'check']=panel(start,4,hold,sample,group.main)
  panels[tag+'classic']=panel(start+1000,48,hold,regular,group.main)
  panels[tag+'delay']=panel(start+3000,40,hold,delay,group.main)
  panels[tag+'gaps']=panel(start+5000,40,hold,gaps,group.main)
  panels[tag+'solo']=panel(start+7000,40,hold,solo,group.main)
  panels[tag+'risk']=panel(start+9000,28,hold,[...regular,...delay,...gaps,...solo],group.ablation)
  panels[tag+'extended']=panel(start+12000,32,hold,[...regular,...solo],group.main,3000)
  panels[tag+'transfer']=panel(start+14000,10,variations,[...regular,...delay,...gaps,...solo],group.main)
  panels[tag+'league']=panel(start+19000,8,league,sample,group.full)
}
export function report(id){
  const spec=panels[id],q=read('season7/vesper/'+id+'.json'),g=check(spec,q)
  assert.ok(g.Linear)
  for(const [key,rows] of Object.entries(g)){
    const {after:a,delta:d}=table(rows,g.Linear,spec.seed,false)
    const {interval:t}=cluster(rows,g.Linear,spec.seed)
    console.log(id,key,a.w,a.d,a.l,...[a.mean,d.mean,d.lo,d.hi,t.lo,t.hi].map(n=>(100*n).toFixed(2)))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(report)
  else if(op==='cost'){
    const bench={...hold,Gunner:field.GunnerTrapper,Spread:field.SpreadShot}
    const tape=streams(Object.keys(bench),2008790000,bench,Linear,['arena','near','burst','jitter'],1500)
    const visits=tape.map(({side,frames})=>{
      const act=createAgent(pilot.main.Vesper,side)
      for(const f of frames)act(f)
      return act.sample().first
    })
    assert.ok(visits.some(t=>t>=600))
    save('season7/vesper/cost.json',{...measure(tape,{...pilot.main,Juno},5),visits})
  }else await experiment('vesper',panels)
}
