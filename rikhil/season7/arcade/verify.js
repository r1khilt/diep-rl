import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import {load,play,schedule,train} from './game.js'
import {variant} from './evolve.js'
import {names,choose} from './index.js'

export function report(records){
 const stats={}
 const masks={all:g=>true,known:g=>Object.hasOwn(train,g.enemy),held:g=>!Object.hasOwn(train,g.enemy),
 evolved:g=>g.enemy.startsWith('Evolved'),novel:g=>['loss','near','far'].includes(g.condition)}
 for(const k of new Set(records.Arcade.map(g=>g.condition)))masks[k]=g=>g.condition===k
 for(const k of new Set(records.Arcade.map(g=>g.enemy)))masks[k]=g=>g.enemy===k
 for(const [name,mask] of Object.entries(masks)){
   const [a,b,c]=Object.values(records).map(gs=>gs.filter(mask))
   stats[name]={Orrery:summarize(a),PrismArc:summarize(b),Arcade:summarize(c),
     vsOrrery:interval(c,a,4000,1690000000),vsPrism:interval(c,b,4000,1690000000),
     counts:names.map((_,i)=>c.filter(g=>g.pick===i).length),active:c.filter(g=>g.changes).length}
 }
 return stats
}
if(import.meta.main){
 const n=Number(process.argv[2]||4)
 const evolved=read('season7/arcade/opponents.json').chosen
 const model=read('season7/arcade/local.json')
 const held={Facets:load('facets'),North:load('northstar'),Squall:load('squall'),Beacon:load('beacon')}
 for(const [k,p] of Object.entries(evolved))held['Evolved'+k]=variant(k,p)
 const rivals={...train,...held}
 const modes=['short','half','sampled','burst','uneven','jitter','loss','near','far']
 const records={Orrery:[],PrismArc:[],Arcade:[]}
 let mode
 for(const q of schedule(1695000000,n,rivals,modes)){
   if(mode!==q.condition){mode=q.condition;console.log(mode,records.Arcade.length)}
   const run=p=>play(q,rivals[q.enemy],p)
   const a=run({fixed:0,orrery:true}),b=run({fixed:0}),c=run(model)
   assert.deepEqual(b.decision,c.decision)
   if(!c.changes)assert.deepEqual(c,b)
   c.pick=c.decision?choose(model,c.decision.x):0
   records.Orrery.push(a)
   records.PrismArc.push(b)
   records.Arcade.push(c)
 }
 const games=Object.values(records).flat()
 const usage={jobs:games.length,ticks:games.reduce((s,g)=>s+g.ticks,0)}
 const stats=report(records)
 console.log(usage,stats.all)
 save('season7/arcade/verification.json',{usage,n,stats})
}
