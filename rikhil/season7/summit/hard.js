// Challenge the anti-mirror adaptation on a new camera-only panel.
import {read,save} from '../../season6/common.js'
import {modes,Kestrel} from '../nettle/recipe.js'
import {interval} from '../stats.js'
import {summarize} from '../league.js'
import {Summit} from './recipe.js'
import assert from 'node:assert/strict'
const model=id=>read('models/'+id+'.json')
const Duelist=read('season7/duelist/local.json'),Surge=read('season7/duelist/surge.json')
const {Sparrow,Bow}=read('season7/recipes/elite.json').bench
export const Ridge={...Summit,duelist:Duelist.duelist}
export const players={Kestrel,Surge,Duelist,Summit,Ridge}
export const mirror={Kestrel,Surge,Sparrow,Bow,Cover:read('season7/phase/cover.json'),
  Echo:model('echo'),Bolt:model('bolt'),Breach:model('breach')}
export const other={Gale:read('season7/wild/gale.json'),Formation:read('season7/formation/local.json'),
  Snare:read('season7/exploiters/snare.json'),Maple:model('maple')}
export const bench={...mirror,...other}
export const spec={players,bench,modes,detail:true}
export const seed=631000000,n=20,limit=1500
export function evaluate(run){
  assert.deepEqual([run.seed,run.n,run.limit],[seed,n,limit])
  const groups={},summary={}
  for(const id of Object.keys(players)){
    const rows=run.rows.filter(r=>r.id===id)
    if(!rows.length)continue
    const names=Object.keys(bench)
    assert.equal(rows.length,names.length*modes.length)
    const g=groups[id]=rows.flatMap(({enemy,m,rows},j)=>{
      assert.equal(rows.length,2*n)
      const k=Math.floor(j/names.length)
      assert.deepEqual([m,enemy],[modes[k],names[j%names.length]])
      return rows.map((r,i)=>{
        assert.deepEqual([r.condition,r.seed,r.seat],[m,seed+k*10000+(i>>1),i%2])
        return {...r,enemy}
      })
    })
    const stats={}
    for(const [label,list] of Object.entries({whole:bench,mirror,other,...Object.fromEntries(names.map(x=>[x,{[x]:1}]))})){
      const sel=arr=>arr.filter(x=>Object.hasOwn(list,x.enemy))
      const a=sel(g),b=sel(groups.Kestrel)
      const same=rows=>rows.map(r=>({...r,result:r.result===-1?1:-1}))
      stats[label]={...summarize(a),delta:interval(a,b),loss:interval(same(a),same(b))}
    }
    summary[id]={stats,outcomes:g.map(x=>x.result)}
    console.log(id,stats.whole.points,stats.mirror.w,stats.mirror.l,stats.mirror.d,stats.mirror.delta,stats.other.delta.mean)
  }
  return summary
}
if(import.meta.main){
  if(process.argv[2]==='prepare')save('runs/s7/summit-hard-in.json',spec)
  else{
    assert.deepEqual(read('runs/s7/summit-hard-in.json'),spec)
    const r=read('runs/s7/summit-hard.json'),summary=evaluate(r)
    if(Object.keys(summary).length===Object.keys(players).length){
      save('season7/summit/hard.json',{seed,n,limit,modes,rivals:Object.keys(bench),usage:r.usage,summary})
    }
  }
}
