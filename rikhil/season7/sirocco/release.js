// The irregular and steady panels share opponents, policies, horizon and
// replication count. Their starts differ. Keep their original seed blocks.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {check,modes} from '../polar/bench.js'
import {brief,table} from '../polar/paired.js'
import {digest} from '../matched.js'
import {panels,Haven2} from './recipe.js'
import {verify} from './sample.js'

export function combined(load=k=>read('season7/sirocco/'+k+'.json')){
  const {alternate:a,steady:b}=panels
  const {seed,conditions,...shared}=a
  const {seed:second,conditions:other,...rest}=b
  assert.deepEqual(shared,rest)
  const all=[...conditions,...other]
  assert.equal(all.length,Object.keys(modes).length)
  assert.deepEqual(new Set(all),new Set(Object.keys(modes)))
  assert.equal(new Set(Object.values(a.bench).map(w=>w.build.tank)).size,48)
  const games={Windrose:[],Haven2:[]},starts=new Set()
  for(const key of ['alternate','steady']){
    const spec=panels[key],q=load(key),rows=check(spec,q)
    for(const [i,g] of rows.Windrose.entries()){
      if(!g.seat){
        assert.ok(!starts.has(g.seed))
        starts.add(g.seed)
      }
      if(modes[g.condition].transport?.stride===2)
        assert.deepEqual(q.records.Haven2[i],q.records.Windrose[i])
    }
    for(const id of Object.keys(games))games[id].push(...rows[id])
  }
  const spec={...shared,conditions:all,seed,blocks:[seed,second]}
  return {spec,games}
}

export function report(){
  const {spec,games}=combined()
  const cell=f=>table(games.Haven2.filter(f),games.Windrose.filter(f),spec.seed)
  return {after:'Haven2',base:'Windrose',weights:digest(Haven2),whole:cell(()=>true),
    conditions:Object.fromEntries(spec.conditions.map(k=>[k,cell(g=>g.condition===k)]))}
}
if(import.meta.main){
  const op=process.argv[2]??'report'
  assert.ok(['report','export'].includes(op))
  const results=report()
  brief(results)
  console.log(results.whole.grid)
  for(const [k,r] of Object.entries(results.conditions))brief({...results,after:k,whole:r})
  verify(read('season7/sirocco/sample.json'))
  assert.deepEqual(Haven2.rudder,read('season7/rudder/safe.json'))
  if(op==='export'){
    assert.ok(results.whole.delta.lo>0)
    save('models/haven2.json',Haven2)
  }
  assert.equal(digest(read('models/haven2.json')),results.weights)
  console.log(results.weights)
}
