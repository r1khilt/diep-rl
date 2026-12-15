// Each arm replays both the native and settled cameras. Grouped by seat,
// the public start hashes must match before outcomes can be paired.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {read,save,file} from '../../season6/common.js'
import {run,tasks} from './away.js'
import {verify} from '../sundial/away.js'

export function replica(name,cases,policies){
  assert.match(name,/^[a-z]+$/)
  const path=(id,k)=>'season7/'+name+'/'+id+'-'+k.toLowerCase()+'.json'
  function config(id,k){
    assert.ok(Object.hasOwn(cases,id)&&Object.hasOwn(policies,k))
    assert.match(id,/^[a-z]+$/)
    assert.match(k,/^[A-Za-z0-9]+$/)
    return {...cases[id],players:{[k]:policies[k]}}
  }
  function combine(id,mode,keys,load=k=>read(path(id,k))){
    assert.ok(mode==='native'||mode==='settled')
    assert.ok(keys.length>=2&&new Set(keys.map(k=>k.toLowerCase())).size===keys.length)
    const base=cases[id],jobs=tasks(base),games={},players={}
    let starts
    for(const k of keys){
      const c=config(id,k),q=verify(c,load(k)),rows=q.records[k],hashes=rows.map(r=>r[3])
      starts??=hashes
      assert.deepEqual(hashes,starts)
      players[k]=c.players[k]
      games[k]=jobs.map(({enemy,condition,seed,seat},i)=>{
        const [result,ticks,timeout]=rows[i]
        return {enemy,condition,seed,seat,tank:base.bench[enemy].build.tank,result,ticks,timeout}
      }).filter(g=>g.condition===mode)
    }
    return {spec:{...base,players,conditions:[mode]},games}
  }
  async function play(id,keys){
    for(const k of keys){
      const c=config(id,k),tag=name+'-away-'+id+'-'+k.toLowerCase()
      assert.ok(!existsSync(file('runs/s7/'+tag+'.json')),'Use a clean run directory')
      const out=verify(c,await run(c,tag))
      save(path(id,k),out)
      console.log(tag,out.usage)
    }
  }
  return {path,config,combine,play}
}
