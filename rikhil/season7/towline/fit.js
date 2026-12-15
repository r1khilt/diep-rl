import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {inputs,training,menu} from './data.js'
import {compile,names} from './policy.js'

const hp={units:32,epochs:12,repeats:2,batch:192,rate:.003,margin:.035}
export const label={flat:'Flat',mean:'Mean',attention:'Attention',memory:'Memory',both:'Towline',direct:'Direct',clone:'Clone'}
export function inspect(fit,source='published'){
  const {stage,seed}=fit
  assert.ok(training.includes(stage))
  const data=inputs(stage,source)
  assert.equal(digest(data),fit.source)
  assert.deepEqual(fit.parts,data.parts)
  assert.deepEqual(fit.usage,data.usage)
  assert.equal(seed,1797770000)
  assert.deepEqual(fit.hp,hp)
  assert.deepEqual(fit.actions,menu)
  assert.deepEqual(Object.keys(fit.models),names)
  assert.deepEqual(fit.assignments,[0,1,2].map(i=>data.samples.filter(r=>r[0]===i).length))
  assert.equal(fit.choices.reduce((s,v)=>s+v,0),fit.usage.secondCount)
  assert.ok(fit.choices.every(n=>Number.isSafeInteger(n)&&n>=0)&&fit.choices.length===menu.length)
  const models={}
  let probes=0,worst=0
  for(const [mode,arm] of Object.entries(fit.models)){
    const entry=models[label[mode]]={mode,margin:hp.margin}
    for(const [phase,name] of ['early','late'].entries()){
      const {x,nets}=arm[name]??(mode==='direct'&&name==='late'?fit.models.both.late:{})
      assert.equal(nets.length,hp.repeats)
      assert.equal(x.length,11)
      assert.ok(x.every(row=>row.length===phase+1&&row[0][0]===0&&(!phase||row[1][0]===63)))
      entry[name]=nets.map((net,j)=>{
        assert.equal(net.seed,seed+10*phase+j)
        assert.equal(net.loss.length,hp.epochs)
        assert.ok(net.loss.every(n=>Number.isFinite(n)&&n>=0))
        assert.equal(net.probes.length,x.length)
        const f=compile(net.w,mode)
        for(const [i,row] of x.entries()){
          const actual=f(row)
          assert.equal(net.probes[i].length,menu.length)
          for(const [j,v] of actual.entries())worst=Math.max(worst,Math.abs(v-net.probes[i][j]))
          probes++
        }
        return net.w
      })
    }
  }
  assert.ok(worst<.00002)
  return {models,probes,worst}
}
export const load=stage=>inspect(read('season7/towline/fit-'+stage+'.json'))
if(import.meta.main){
  const [op,stage,source]=process.argv.slice(2)
  assert.ok(['verify','export'].includes(op)&&training.includes(stage))
  const q=read(op==='export'?'runs/s7/towline-fit-'+stage+'.json':'season7/towline/fit-'+stage+'.json')
  const {probes,worst}=inspect(q,source)
  assert.equal(q.stage,stage)
  if(op==='export')save('season7/towline/fit-'+stage+'.json',q)
  console.log(stage,q.source,probes,worst,q.assignments,q.choices)
}
