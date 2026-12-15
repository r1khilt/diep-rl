import {existsSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {Strand,actors} from '../strand/study.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {experiment} from '../polar/experiment.js'
import {streams,measure} from '../polar/cost.js'
import {cluster} from '../lumen/audit.js'
import {choices} from '../pulsar/recipe.js'
import {interval,actions,equip} from './index.js'
import {training,fresh} from './data.js'
import {audit,path} from './archive.js'

export const fixed=Object.fromEntries(actions.slice(1).map((id,i)=>[id,equip(Strand,{constant:i+1})]))
const {Guard,Nudge}=choices,{Vortex,Haven2}=actors
const short={Vortex,Haven2,Strand,Close:fresh.Inside}
const regular=['arena','center','clean','open','physics']
const slower=['sampled','near','half','far']
const uneven=['short','jitter','loss','burst','uneven']
const set=(seed,n,bench,conditions,players)=>({seed,n,bench,conditions,players,limit:1500})
export function lineup(stage){
  const {models}=audit(stage)
  return Object.fromEntries(Object.entries(models).map(([k,rule])=>[k,equip(Strand,rule)]))
}
const varied=['arena','clean','sampled','jitter']
const pilot=lineup('quasarsmall')
const repeat={Strand,Guard,Press:fixed.Press,Constant:fixed.Nudge,Double:pilot.Double,Monte:pilot.Monte,Advantage:pilot.Advantage}
export const panels={
  tactics:set(1792770000,2,short,['clean','arena','near'],{Strand,...fixed}),
  close:set(1792770150,2,fresh,['center','half','loss'],{Strand,...fixed}),
  pilot:set(1792770300,2,short,varied,{Strand,Guard,...pilot}),
  repeat:set(1792773000,3,fresh,varied,repeat),
  unseen:set(1792773500,3,fresh,['half','loss','burst','uneven'],repeat),
  direct:set(1792774000,5,{Strand,Vortex,Haven2,Guard,Nudge},['arena','center','clean','sampled','jitter'],repeat),
  rotate:set(1792770500,6,training,regular,{Strand,...fixed}),
  rotateaway:set(1792771000,6,fresh,regular,{Strand,...fixed}),
  rotatehalf:set(1792771500,6,fresh,slower,{Strand,...fixed}),
  rotateloss:set(1792772000,6,fresh,uneven,{Strand,...fixed})
}
for(const [j,[name,stage]] of [['main','quasar'],['large','quasarplus'],['fast','quasarfast']].entries()){
  if(!existsSync(file(path(stage))))continue
  const players={Strand,Guard,Nudge,...lineup(stage)}
  const start=1792775000+j*6500
  for(const [i,[key,bench,conditions]] of [
    ['regular',fresh,regular],['train',training,regular],['loss',fresh,uneven],
    ['half',fresh,slower],['timing',training,uneven],['control',training,slower]].entries())
    panels[name+key]=set(start+i*1000,7,bench,conditions,players)
}
export function report(key,base='Strand'){
  const spec=panels[key],g=check(spec,read('season7/quasar/'+key+'.json'))
  for(const [id,rows] of Object.entries(g)){
    const {after:a,delta:d,grid}=table(rows,g[base],spec.seed,false)
    const {interval:q}=cluster(rows,g[base],spec.seed)
    console.log(key,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi,q.lo,q.hi].map(x=>(100*x).toFixed(2)),grid[1].join('/'))
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(k=>report(k))
  else if(op==='cost'){
    const tapes=streams(Object.keys(short),1792799500,short,Strand,['center','clean','sampled','jitter'])
    save('season7/quasar/cost.json',measure(tapes,panels.pilot.players,7))
  }else await experiment('quasar',panels)
}
