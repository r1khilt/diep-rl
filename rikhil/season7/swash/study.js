import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {experiment} from '../polar/experiment.js'
import {table} from '../polar/paired.js'
import {measure,streams} from '../polar/cost.js'
import {check} from '../polar/bench.js'
import {Haven2} from '../sirocco/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {Rapid5} from '../sundial/speed.js'
import {Vortex} from '../gannet/recipe.js'
import {Dual5,panels as trials} from '../gyre/paired.js'
import {Gyre,Static,gear} from '../gyre/cross.js'
import {conditions} from '../gyre/recipe.js'
import {inspect} from './fit.js'
import {install} from './playable.js'
import {outcomes,validate,unpack} from './collect.js'
import {choose,predict} from './index.js'

export const {models}=inspect()
const put=(base,models)=>Object.fromEntries(Object.entries(models).map(([id,m])=>[id,install(base,m)]))
const wide={Rapid5,Dual5,...put(Dual5,models)}
const actual={Vortex,...put(Vortex,models)}
export const rivals={
  Hard:gear(Haven2,1),Hull:gear(Variable,1),Slide:gear(Gyre,1,1),Moving:gear(Static,2,1),
  Drive:gear(Variable,3),Firm:gear(Static,3,1),Dash:gear(Haven2,4,1),Turn:gear(Gyre,4),
  Dual5,Higher:gear(Gyre,6),Quick:gear(Static,6,1),Plain:Variable
}
const seen=new Set(Object.values({...trials.rivalhalf.bench,...trials.trainedhalf.bench}).map(digest))
for(const [k,w] of Object.entries(rivals))assert.ok(!seen.has(digest(w)),k)
const select=names=>Object.fromEntries(names.map(k=>[k,rivals[k]]))
const set=(seed,n,bench,players,settings=conditions.half)=>({seed,n,bench,players,conditions:settings,limit:1500})
export const panels={
  initial:set(1769510000,3,select(['Hard','Slide','Firm','Dual5','Quick']),wide),
  durable:set(1769520000,22,select(['Hard','Hull','Slide','Moving','Drive','Firm']),wide),
  mobile:set(1769530000,22,select(['Dash','Turn','Dual5','Higher','Quick','Plain']),wide),
  deployed:set(1769540000,16,rivals,actual),
  check:set(1769550000,2,select(['Hard','Firm','Turn','Plain']),{Vortex,Swash:actual.Swash},
    ['center','clean','arena','burst','jitter','loss']),
  change:set(1769560000,16,trials.trainedhalf.bench,{Vortex,Swash:actual.Swash,Last:actual.Last})
}
// For these three existing panels, both possible continuations have already
// run. Resolve each decision against the actual two terminal outcomes.
export function combination(k,fit=read('season7/swash/fit.json')){
  const fresh=k==='nexthalf'
  const spec=trials[k],data=read('season7/gyre/'+k+'.json')
  const rows=check(spec,data),q=validate(k)
  const games={...rows},players={...spec.players}
  const offset=k==='trainedhalf'?outcomes('rivalhalf').length:0
  const decisions={}
  for(const [i,[id,p]] of Object.entries(models).entries()){
    const key=fresh?id:'Fold'+id
    const oof=Object.values(fit.variants)[i].oof
    const choices=q.frames.map((x,j)=>{
      if(!x)return 1
      const values=fresh?predict(p.nets,unpack(x)):oof[j+offset].map(v=>v/1e5)
      return +(choose(p,values)!=='Keep')
    })
    decisions[key]=choices
    players[key]=fresh?wide[id]:{source:fit.source,variant:id,derived:digest(choices)}
    games[key]=choices.map((z,j)=>z?rows.Dual5[j]:rows.Rapid5[j])
  }
  return {spec:{...spec,players},games,decisions}
}
export function summary(k){
  const {spec,games}=panels[k]?{spec:panels[k],games:check(panels[k],read('season7/swash/'+k+'.json'))}:combination(k)
  for(const [id,g] of Object.entries(games)){
    const {after:a,delta:d,changed}=table(g,games.Dual5??games.Vortex,spec.seed,false)
    console.log(k,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(v=>(100*v).toFixed(3)),changed)
  }
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')keys.forEach(summary)
  else if(op==='cost'){
    const traces=streams(['Hard','Firm','Turn','Plain'],1769590000,rivals,Vortex,conditions.half)
    save('season7/swash/cost.json',measure(traces,actual,7))
  }else await experiment('swash',panels)
}
