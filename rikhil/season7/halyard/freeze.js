// Re-evaluate exported torch policies in the deployment runtime. Hold the
// optimizer, seeds and data constant between the three transformer arms.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {readings,compileHalyard} from './network.js'
import {best,compile} from '../sextant/network.js'
import {schedule} from '../sextant/shard.js'
import {packet} from '../sextant/recipe.js'
import {estimate} from '../polar/score.js'

const sha=()=>createHash('sha256').update(readFileSync(new URL('./fit.py',import.meta.url))).digest('hex')
export function exportFit(raw){
  const {config,models,indices,trace,score,choices,eligible}=raw
  const actor={mode:'halyard',reading:config.mode,nets:models.map(r=>r.net)}
  const hash=digest(actor)
  return {actor,hash,config,models:models.map(({net,...r})=>r),indices,trace,score,choices,eligible}
}
export function review(fits,scale,dev){
  const setup=scale.out.setup, config={...packet('dev'),parts:1}
  const tasks=schedule(config),games={}
  assert.equal(tasks.length,dev.rows.length)
  assert.equal(dev.input,setup.sha256[1])
  const rows=codes=>tasks.map(({seed,rival,mode,seat},i)=>{
    const code=codes[i],result=dev.rows[i][1][code]
    return {seed,enemy:rival,tank:config.bench[rival].build.tank,condition:mode,seat,result,code}
  })
  const predict=fn=>dev.history.map(h=>h?best(fn(h)):0)
  games.gru=rows(predict(compile(scale.actors.full)))
  for(const id of readings){
    const {actor,models,config:c,indices,trace,choices,eligible,score,hash}=fits[id]
    assert.equal(c.script,sha())
    assert.equal(actor.mode,'halyard')
    assert.equal(actor.reading,id)
    assert.equal(hash,digest(actor))
    assert.equal(c.mode,id)
    assert.equal(eligible,setup.eligible)
    assert.deepEqual([c.depth,c.heads,c.dim,c.batch,c.epochs],[4,3,24,256,18])
    assert.deepEqual(c.seeds,setup.seeds)
    assert.deepEqual(c.hashes,setup.sha256)
    assert.equal(actor.nets.length,models.length)
    assert.deepEqual(models.map(m=>m.seed),c.seeds)
    for(const model of models){
      assert.equal(model.loss.length,c.epochs)
      assert.ok(model.loss.every(x=>Number.isFinite(x)&&x>=0))
      assert.equal(model.parameters,id==='depth'?21415:21223)
    }
    const fn=compileHalyard(actor)
    assert.equal(indices.length,3)
    for(const [i,index] of indices.entries()){
      const pred=fn(dev.history[index])
      assert.ok(pred.every((x,j)=>Math.abs(x-trace[i][j])<2e-6))
    }
    const codes=predict(fn)
    const errors=codes.flatMap((n,i)=>n===choices[i]?[]:[i])
    assert.equal(choices.length,codes.length)
    assert.deepEqual(errors,[])
    games[id]=rows(codes)
    assert.equal(games[id].reduce((s,g)=>s+(g.result+1)/2,0)/tasks.length,score)
  }
  const results={}
  for(const [id,a] of Object.entries(games)){
    const {mean,w,l,d}=estimate(a,null,true,1689000000,1)
    const delta=estimate(games.depth,a,true,1689000000)
    results[id]={mean,w,l,d,delta,different:a.filter((g,i)=>g.code!==games.depth[i].code).length}
  }
  return results
}
export const path=id=>'season7/halyard/'+id+'.json'
if(import.meta.main){
  const freeze=process.argv[2]==='export'
  const fits=Object.fromEntries(readings.map(id=>[id,freeze?exportFit(read('runs/s7/halyard-'+id+'.json')):read(path(id))]))
  const summary=review(fits,read('season7/sextant/scale.json'),read('season7/sextant/scale-dev.json'))
  if(freeze){
    for(const id of readings)save(path(id),fits[id])
    save(path('results'),summary)
  }else assert.deepEqual(summary,read(path('results')))
  console.log(summary)
}
