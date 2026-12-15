// The old transfer table is a development screen. Freeze both the tree and
// neural interventions before generating independent confirmation matches.
import assert from 'node:assert/strict'
import {read} from '../../season6/common.js'
import {digest} from '../matched.js'
import {experiment} from '../polar/experiment.js'
import {check,modes} from '../polar/bench.js'
import {table} from '../polar/paired.js'
import {rivals} from '../gust/recipe.js'
import {entireField} from '../sextant/panel.js'
import {Variable} from '../sirocco/extension.js'
import {Rapid5} from '../sundial/speed.js'
import {School} from '../school/independent.js'
import {Haven2} from '../sirocco/recipe.js'
import {dataset,deployed} from './evaluate.js'
import {config} from './recipe.js'
import {score} from '../tandem/evaluate.js'

const training=dataset('dev','train')
export const Careful=deployed(training,'Careful'),Margin=deployed(training,'Margin')
export const Raw=deployed(training,'Raw')
export const plus=(w,fit)=>({...w,luff:fit.luff})
export const Quick=plus(Rapid5,Careful),Neural=plus(Rapid5,Margin)
export const Protected={...Quick,luff:{...Quick.luff,guard:'rapid'}}
const rivalsA=['Triplet','PentaShot','Twin','MachineGun','TripleTwin','FlankGuard','Auto5','Annihilator']
const rivalsB=['TwinFlank','Gunner','Hunter','Streamliner','Sprayer','AutoGunner','Rocketeer','TripleShot']
const fixed={...entireField,SpreadShot:Haven2,Factory:School}
const all=Object.keys(modes)
const entry=(seed,n,bench,players,conditions=all)=>({seed,n,bench,players,conditions,limit:1500})
const a=rivals(rivalsA,1958400000,3),b=rivals(rivalsB,1958410000,3)
const used=new Set(['pilot','train','dev','transfer'].flatMap(k=>Object.values(config(k).bench).map(digest)))
for(const w of [...Object.values(a),...Object.values(b)])assert.ok(!used.has(digest(w)))
export const panels={
  familiar:entry(1955500000,6,a,{Variable,Careful,Margin,Raw}),
  changed:entry(1955600000,6,b,{Variable,Careful,Margin,Raw}),
  quicker:entry(1955700000,6,a,{Rapid5,Quick,Neural,Protected}),
  extended:entry(1955800000,6,b,{Rapid5,Quick,Neural,Protected}),
  broad:entry(1955900000,4,fixed,{Variable,Careful,Rapid5,Quick}),
  fresh:entry(1956000000,2,rivals(rivalsA,1958420000),{Variable,Careful,Margin,Raw,Rapid5,Quick},
    ['center','burst','clean','half'])
}
export function compare(k='transfer'){
  const base=dataset(k,'pilot'),trained=dataset(k,'train')
  const players={...base.players}
  for(const id of ['Raw','Centered','Paired','Margin','Forest','Careful'])players['Large'+id]=trained.players[id]
  const spec={...base,players},p=read('season7/luff/'+k+'.json')
  const {rows,counts}=score(spec,p)
  return {spec,games:rows,step:Object.keys(spec.bench).length*spec.conditions.length,counts}
}
if(import.meta.main){
  if(process.argv[2]==='report')for(const k of process.argv.slice(3)){
    const panel=panels[k]
    const {spec,games}=panel?{spec:panel,games:check(panel,read('season7/luff/'+k+'.json'))}:compare(k)
    for(const [id,rows] of Object.entries(games)){
      const ref=['Quick','Neural','Protected','Rapid5'].includes(id)?'Rapid5':(games.Pilot?'Pilot':'Variable')
      const {after:a,delta:d,grid}=table(rows,games[ref],spec.seed,false)
      console.log(k,id,ref,a.w,a.l,a.d,...[a.mean,d.mean,d.lo,d.hi].map(x=>(100*x).toFixed(3)),JSON.stringify(grid))
    }
  }
  else await experiment('luff',panels)
}
