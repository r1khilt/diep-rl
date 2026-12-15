// Matched all-class safety check, disjoint from both targeted panels.
import {read,save} from '../../season6/common.js'
import {run,check} from '../polar/bench.js'
import {conditions} from '../solstice/recipe.js'
import {Equinox,roster,path} from './recipe.js'
import {Sidereal} from './sidereal.js'
import {score} from './report.js'
export const design={players:{Equinox,Sidereal},bench:roster,n:4,seed:1344100000,conditions,limit:1500}
export const report=data=>score(check(design,data),'Equinox','Sidereal',design.seed)
if(import.meta.main){
  const p=path('general')
  if(process.argv[2]==='run'){
    save(p+'-in.json',design)
    await run(design,p+'.json')
  }
  const data=read(p+'.json')
  const q=report(data)
  save('season7/equinox/general.json',data)
  console.log(q.all)
  for(const [id,r] of Object.entries(q.byClass))if(r.changes)console.log(id,r.changes,r.delta.mean)
}
