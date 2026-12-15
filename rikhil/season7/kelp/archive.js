// All four fits reuse the same trajectories and the two frozen Trim clones.
import assert from 'node:assert/strict'
import {read,save,file} from '../../season6/common.js'
import {parity} from '../gust/panel.js'
import {verify,negative,path} from '../expectile/archive.js'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

export const fileName='season7/kelp/fits.json'
export const variants=['sum','mean']
const settings={epochs:8,batch:48,rate:.0012,beta:.6,anchor:.025,smoothing:.04}
const source=()=>createHash('sha256').update(readFileSync(file(path('trimlarge')))).digest('hex')
export function extract(){
  return variants.flatMap(mode=>[0,1].map(i=>read('runs/s7/kelp-'+mode+'-'+i+'.json')))
}
export function audit(records=read(fileName)){
  const parent=read(path('trimlarge')),hash=source()
  const {arms,counts}=verify('trimlarge',parent)
  assert.equal(records.length,4)
  let probes=0,worst=0
  const actors={},seen=new Set()
  for(const [j,r] of records.entries()){
    const {fit,history,mode}=r,i=j%2,ref=parent.pairs[i]
    assert.deepEqual([mode,r.source,r.manifest,r.seed,r.settings],
      [variants[j>>1],hash,ref.manifest,1789300000+i,settings])
    assert.equal(history.length,settings.epochs)
    for(const {rank,kl,pairs} of history){
      assert.equal(pairs,30997)
      assert.ok(Number.isFinite(rank)&&rank>=0&&Number.isFinite(kl)&&kl>=0)
    }
    const {net}=fit
    assert.deepEqual([net.attention,net.recurrent,net.depth,net.stride,net.hidden],[true,true,false,96,32])
    assert.deepEqual(fit.probe.map(r=>r.x),ref.fits.clone.probe.map(r=>r.x))
    assert.deepEqual(Object.keys(net.weights),Object.keys(ref.fits.clone.net.weights))
    for(const [k,w] of Object.entries(net.weights)){
      assert.equal(w.length,ref.fits.clone.net.weights[k].length)
      assert.ok(w.every(Number.isFinite))
    }
    const id=JSON.stringify(net.weights)
    assert.ok(!seen.has(id))
    seen.add(id)
    const q=parity(fit)
    probes+=q.count
    worst=Math.max(worst,q.worst)
    const k=mode==='sum'?'Sum':'Mean'
    const spec=actors[k]??={stride:96,margin:0,nets:[]}
    spec.nets.push(net)
  }
  for(const k of ['Sum','Mean']){
    const nets=[...actors[k].nets,...arms.Clone.nets.map(negative)]
    actors[k+'Ratio']={stride:96,margin:0,nets}
    actors[k+'Safe']={stride:96,margin:.1,nets}
  }
  return {counts,probes,worst,actors}
}
if(import.meta.main){
  const op=process.argv[2]
  assert.ok(['verify','export'].includes(op))
  const packets=op==='export'?extract():read(fileName)
  const {counts,probes,worst}=audit(packets)
  if(op==='export')save(fileName,packets)
  console.log('Kelp',counts,probes,worst)
}
