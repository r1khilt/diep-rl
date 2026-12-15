// Pilot identity and delivery profiles select evaluation fixtures only.
// The controller makes its choice from the common camera prefix.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {experiment} from '../polar/experiment.js'
import {check} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {Gyre,Static,gear} from '../gyre/cross.js'
import {conditions} from '../gyre/recipe.js'
import {Haven2} from '../sirocco/recipe.js'
import {Variable} from '../sirocco/extension.js'
import {Rapid5,Rapid7,equip} from '../sundial/speed.js'
import {trainingLines} from '../sundial/pressure.js'
import {spec as source,training} from './collect.js'
import {load} from './fit.js'

export function attach(p,w=Gyre){
  const a=w.prismarc
  assert.ok(a.rules.regular==='Gyreregular'&&!a.foil&&!a.fixed)
  const experts={...a.experts,Orbit:Variable.prismarc.experts.Orbit}
  return {...w,prismarc:{...a,foil:p,experts}}
}
const learned=load()
export const actors=Object.fromEntries(Object.entries(learned).map(([k,p])=>[k,gear(attach(p),5)]))
const {Base5,Gyre5}=source.players
const fresh={
  Rapid7,Mobile:gear(Gyre,6,1),Long:gear(Static,7),Steel:gear(Variable,0),
  Slow:gear(Gyre,3),Thick:gear(Haven2,4),Rapid5,Lean:gear(Static,5,1)
}
const league=Object.fromEntries(Object.entries(trainingLines()).filter(([,w])=>w.build.tank===42))
const original=new Set(Object.values(source.bench).map(digest))
for(const w of [...Object.values(fresh),...Object.values(league)])assert.ok(!original.has(digest(w)))
export const Fitted=equip(attach(learned.Linear),5)
const full={Base5,Gyre5,...actors},short={Base5,Gyre5,Linear:actors.Linear,Forest:actors.Forest}
const regular=conditions.regular,limit=1500
const trial=(seed,n,bench,players,conditions=regular)=>({seed,n,bench,players,conditions,limit})
export const panels={
  first:trial(1768600000,3,{Rapid7,Mobile:fresh.Mobile,Slow:fresh.Slow,Lean:fresh.Lean},short,['center','open','arena']),
  separate:trial(1768700000,16,fresh,full),
  adapted:trial(1768800000,12,league,{...short,Rapid5,Fitted}),
  balance:trial(1768900000,22,source.bench,full),
  unchanged:trial(1769000000,3,fresh,{Base5,Linear:actors.Linear},[...conditions.gaps,...conditions.half])
}
export function compare(){
  const report=read('season7/foil/folds.json'),p=read('season7/gyre/gearpool.json')
  const games=check(source,p),players={...source.players}
  for(const [k,v] of Object.entries(report.predictions)){
    const id='Fold'+k
    assert.match(v.choices,/^[01]+$/)
    assert.equal(v.choices.length,games.Base5.length)
    games[id]=Array.from(v.choices,(c,i)=>training[c==='1'?'Gyre5':'Base5'][i])
    assert.equal(games[id].reduce((s,q)=>s+(1+q.result)/2,0),v.points)
    players[id]={prediction:k,source:report.source,choices:digest(v.choices)}
  }
  return {spec:{...source,players},games}
}
if(import.meta.main){
  const [op,...keys]=process.argv.slice(2)
  if(op==='report')for(const k of keys){
    const {spec,games}=k==='folds'?compare():{spec:panels[k],games:check(panels[k],read('season7/foil/'+k+'.json'))}
    for(const [id,r] of Object.entries(games)){
      const {after:a,delta:d,grid}=table(r,games.Gyre5??games.Base5,spec.seed,false)
      console.log(k,id,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),JSON.stringify(grid))
    }
  }
  else await experiment('foil',panels)
}
