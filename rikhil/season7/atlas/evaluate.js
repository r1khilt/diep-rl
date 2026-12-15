// Atlas uses final snapshots on a shared opponent slate. Score the unchanged
// pilot in the same games to separate learned corrections from build choice.
import {read,save} from '../../season6/common.js'
import {interval} from '../stats.js'
import {isDeepStrictEqual} from 'node:util'
export const schedule={seed:525000000,n:6,limit:1500,modes:['standard','arena','lag','open','physics']}
const {bank,variants}=read('season7/recipes/atlas.json')
const {bench}=read('season7/recipes/elite.json')
export const name=i=>'atlas'+String(i).padStart(2,'0')
export function actors(i){
  const spec=variants[i],id=name(i)
  if(!spec)throw Error('Unknown Atlas variant')
  const pilot=bank[spec.start]
  const run=read('runs/s7/'+id+'.json')
  if(run.seed!==spec.seed||run.iter!==spec.iterations||run.usage.jobs!==spec.games*run.iter)
    throw Error('Incomplete Atlas checkpoint '+id)
  const model=run.archive.at(-1),{brain,...base}=model
  if(!isDeepStrictEqual(pilot,base)||brain.explore!==undefined||brain.hidden!==spec.hidden)
    throw Error('Unexpected pilot or policy settings')
  return {[id]:model,[id+'-base']:pilot}
}
export function compare(result,id){
  if(result.seed!==schedule.seed||result.n!==schedule.n||result.limit!==schedule.limit)
    throw Error('Wrong schedule')
  const games=k=>{
    const out=[]
    for(const [j,mode] of schedule.modes.entries())for(const enemy of Object.keys(bench)){
      const matches=result.rows.filter(r=>r.id===k&&r.enemy===enemy&&r.m===mode)
      if(matches.length!==1||matches[0].rows.length!==2*schedule.n)throw Error('Unexpected league cell')
      for(const [i,r] of matches[0].rows.entries()){
        if(r.condition!==mode||r.seed!==schedule.seed+10000*j+Math.floor(i/2)||r.seat!==i%2)throw Error('Wrong seed or seat')
        out.push({...r,enemy})
      }
    }
    return out
  }
  const model=games(id),pilot=games(id+'-base')
  const outcome=g=>({w:g.filter(r=>r.result===1).length,l:g.filter(r=>r.result===-1).length,
    d:g.filter(r=>!r.result).length,score:interval(g)})
  const pair=g=>Object.keys(bench).map(enemy=>g.filter(r=>r.enemy===enemy).map(r=>r.result))
  return {model:outcome(model),pilot:outcome(pilot),gain:interval(model,pilot),outcomes:[pair(model),pair(pilot)]}
}
if(import.meta.main){
  const [mode,run,...ids]=process.argv.slice(2)
  if(!/^[a-z0-9_-]+$/.test(run)||!ids.length||ids.some(i=>!/^\d+$/.test(i)))throw Error('Expected output name and variant numbers')
  const players=Object.assign({},...ids.map(i=>actors(+i)))
  if(mode==='prepare'){
    save('runs/s7/'+run+'-in.json',{players,bench,modes:schedule.modes,detail:true})
    console.log('node season7/cross.js',run,'runs/s7/'+run+'-in.json',schedule.seed,schedule.n,schedule.limit)
  }else if(mode==='report'){
    const result=read('runs/s7/'+run+'.json'),config=read('runs/s7/'+run+'-in.json')
    if(!isDeepStrictEqual(config,{players,bench,modes:schedule.modes,detail:true}))throw Error('Unexpected roster')
    const records={}
    for(const i of ids){
      const id=name(i),r=compare(result,id)
      const {usage,samples,iter}=read('runs/s7/'+id+'.json')
      records[id]={...r,usage,samples,iter}
      console.log(id,r.model.score.mean.toFixed(4),r.pilot.score.mean.toFixed(4),r.gain)
    }
    save('season7/atlas/'+run+'.json',{schedule,rivals:Object.keys(bench),records})
  }else throw Error('Expected prepare or report')
}
