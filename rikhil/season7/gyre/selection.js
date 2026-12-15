// Every search gets one entry per independent restart. For a neural entry
// we also test the same settings with its four residuals disabled.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {check,modes} from '../polar/bench.js'
import {experiment} from '../polar/experiment.js'
import {paired,brief} from '../polar/paired.js'
import {audit} from './league.js'
import {families,compose} from './genome.js'
import {config,stages,conditions,bench,hold} from './recipe.js'
const base=bench.Windrose
export const source=(stage,i)=>read('season7/gyre/'+stage+'-'+i+'.json')
export function finalists(stage,kind,load=source){
  assert.ok(['pilot','train','scale'].includes(stage))
  assert.ok(families.includes(kind))
  const genes={},seen=new Set()
  for(let i=0;i<stages[stage].count;i++){
    const c=config(stage,i)
    if(c.kind!==kind)continue
    const state=audit(c,load(stage,i))
    const g=state.elite[0]
    const id=(c.dynamic?'Dynamic':'Fixed')+Math.floor(i/6)
    // A residual search can retain its static parent. Expose that fact
    // instead of calling an unchanged parent a trained network.
    const add=(id,g)=>{
      const h=digest(compose(base,[g]))
      if(seen.has(h))return
      seen.add(h)
      genes[id]=g
    }
    add(id,g)
    if(g.net){
      const {net,...copy}=g
      add('Stripped'+Math.floor(i/6),copy)
    }
  }
  return genes
}

export function pilotPanel(){
  const players={Windrose:base}
  for(const id of ['Fixed0','Dynamic0','Stripped0']){
    const genes=families.map(k=>finalists('pilot',k)[id])
    assert.ok(genes.every(g=>g))
    players[id]=compose(base,genes)
  }
  return {seed:1767000000,n:3,limit:1500,players,bench,conditions:Object.keys(modes)}
}
const suffix={regular:'regular',half:'half',gaps:'gaps'}
export const label=(stage,kind)=>stage+suffix[kind]
export function qualify(stage,kind){
  assert.ok(['train','scale'].includes(stage))
  const genes=finalists(stage,kind),players={Windrose:base}
  for(const [id,g] of Object.entries(genes))players[id]=compose(base,[g])
  const seed=(stage==='train'?1767100000:1767200000)+10000*families.indexOf(kind)
  return {genes,spec:{seed,n:24,limit:1500,players,bench,conditions:conditions[kind]}}
}
// Use game score for promotion. A candidate with all gains concentrated
// on one easy opponent is less attractive than its raw mean suggests.
export function ranking(spec,q){
  const games=check(spec,q)
  return Object.entries(games).map(([id,rows])=>{
    const sum=xs=>xs.reduce((s,g)=>s+(1+g.result)/2,0)/xs.length
    const score=sum(rows)
    const floor=Math.min(...Object.keys(spec.bench).map(k=>sum(rows.filter(r=>r.enemy===k))))
    const points=.85*score+.15*floor
    return {id,score,floor,points}
  }).sort((a,b)=>b.points-a.points)
}
export function choice(stage,kind,q){
  const {genes,spec}=qualify(stage,kind)
  const order=ranking(spec,q)
  const best=order[0],control=order.find(x=>x.id==='Windrose')
  // Require gain on the total as well as the conservative rank.
  const id=best.score>control.score&&best.points>control.points?best.id:'Windrose'
  return {order,id,gene:genes[id]??null,control,hash:q.hash}
}
export function assemble(stage){
  const cells={}
  for(const k of families)cells[k]=choice(stage,k,read('season7/gyre/'+label(stage,k)+'.json'))
  const selected=families.map(k=>cells[k].gene).filter(Boolean)
  return {cells,selected,actor:compose(base,selected)}
}
export function confirm(stage){
  const {selected,actor}=assemble(stage)
  assert.ok(selected.length>0,'No qualifier improved on Windrose')
  const players={Windrose:base,Gyre:actor}
  if(selected.some(g=>g.net)){
    players.Stripped=compose(base,selected.map(({net,...p})=>p))
  }
  const seed=stage==='train'?1767400000:1767500000
  return {seed,n:24,limit:1500,bench:hold,conditions:Object.keys(modes),players}
}

export function spec(key){
  if(key==='pilot')return pilotPanel()
  if(key==='gaptest'){
    const {Fixed0}=finalists('pilot','gaps')
    return {seed:1767010000,n:16,limit:1500,players:{Windrose:base,Fixed:compose(base,[Fixed0])},
      conditions:conditions.gaps,bench}
  }
  for(const stage of ['train','scale']){
    if(key===stage+'confirm')return confirm(stage)
    for(const kind of families)if(key===label(stage,kind))return qualify(stage,kind).spec
  }
  throw Error('Unknown Gyre panel')
}
if(import.meta.main){
  const args=process.argv.slice(2),op=args[0],keys=args.slice(op==='pack'?2:1)
  assert.ok(keys.length>0)
  const panels=Object.fromEntries(keys.map(k=>[k,spec(k)]))
  if(op==='report'){
    for(const [k,c] of Object.entries(panels)){
      const q=read('season7/gyre/'+k+'.json')
      console.log(k)
      console.table(ranking(c,q))
      for(const name of Object.keys(c.players)){
        if(name!=='Windrose')brief(paired(c,q,name,'Windrose',false))
      }
    }
  }else await experiment('gyre',panels,args)
}
