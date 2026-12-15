import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {digest} from '../matched.js'
import {audit,inspect} from '../tandem/data.js'
import {verify as network} from '../tandem/archive.js'
import {config,tag} from './recipe.js'
import {names} from './index.js'
import {examples,forest} from './fit.js'
import {state,values} from './tree.js'
import {unpack} from '../tandem/archive.js'

export const source={config,tag,names,seed:1959000000,
  epochs:{smoke:2,pilot:18,train:10,scale:8,heavy:10,long:10}}
const local=k=>read('runs/s7/luff-'+k+'.json')
const path=k=>'season7/luff/'+k+'.json'
export function verify(stage,p){
  assert.ok(Object.hasOwn(source.epochs,stage))
  const counts=audit(stage,p.manifest,source)
  const result=network(stage,p,'both',source)
  assert.equal(p.forest.length,96)
  assert.equal(p.probes.length,Math.min(counts.active,12))
  const width=state(unpack(p.probes[0].history)).length
  function node(tree,depth=0){
    assert.ok(Array.isArray(tree)&&depth<=6)
    if(tree.length===10){
      assert.ok(tree.every(v=>Number.isInteger(v)&&Math.abs(v)<=8192))
      return
    }
    const [k,t,l,r]=tree
    assert.ok(tree.length===4&&Number.isInteger(k)&&k>=0&&k<width&&Number.isInteger(t))
    node(l,depth+1)
    node(r,depth+1)
  }
  for(const tree of p.forest)node(tree)
  for(const probe of p.probes)assert.equal(digest(values(p.forest,unpack(probe.history))),probe.hash)
  return {...result,forest:p.forest}
}

export function extract(stage,count=2){
  const manifest=inspect(stage,source)
  assert.deepEqual(manifest,local(stage+'-manifest'))
  const raw=manifest.shards.flatMap(s=>read('runs/s7/'+s.name+'.json').records)
  const data=examples(raw)
  assert.equal(data.length,manifest.counts.active)
  const trees=forest(data)
  const probes=raw.filter(r=>r.at!==null).slice(0,12).map(({history})=>({
    history,hash:digest(values(trees,unpack(history)))
  }))
  const fits=Object.fromEntries(['paired','raw','centered'].map(key=>[key,
    Array.from({length:count},(_,i)=>local([stage,'both',key,i].join('-')))]))
  return {manifest,fits,forest:trees,probes}
}
export function controllers(stage,p=read(path(stage))){
  const {nets,forest}=verify(stage,p)
  const active=(weights,margin=0,penalty=0)=>({...weights,margin,penalty})
  return {
    Pilot:{constant:0},Inside:{constant:3},Hook:{constant:6},Coast:{constant:9},
    Raw:active({nets:nets.raw}),Centered:active({nets:nets.centered}),Paired:active({nets:nets.paired}),
    Margin:active({nets:nets.paired},.08,.5),Forest:active({forest}),Careful:active({forest},.03,.2)
  }
}
if(import.meta.main){
  const [op,stage]=process.argv.slice(2)
  assert.ok(Object.hasOwn(source.epochs,stage))
  if(op==='prepare'){
    const m=inspect(stage,source)
    save('runs/s7/luff-'+stage+'-manifest.json',m)
    console.log(m.counts,m.scores,m.upper)
  }else{
    assert.ok(['verify','export'].includes(op))
    const q=op==='export'?extract(stage):read(path(stage)),v=verify(stage,q)
    if(op==='export')save(path(stage),q)
    console.log(v.counts,v.parity,q.forest.length)
  }
}
