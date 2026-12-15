// Frozen development screen. Replay from the archived seed, never a hand-made trajectory.
import {read,save,count} from '../season6/common.js'
import {opponents} from './league.js'
import {types} from './builds.js'
import {film} from './film.js'
import {interval} from './stats.js'
import assert from 'node:assert/strict'

export function board(source,native,recipe){
  const {players,bench,modes}=recipe
  const names=Object.keys(players),enemies=Object.keys(bench)
  const rows=source.rows.map(r=>({...r,id:r.id==='dance'?'Dance':r.id}))
  const normalize=id=>id==='dance'?'Dance':id
  const reports={}
  const samples=Object.fromEntries(names.map(name=>[normalize(name),rows.filter(r=>r.id===normalize(name)).flatMap(r=>r.rows.map(g=>({...g,enemy:r.enemy})))]))
  const roster=Object.fromEntries([...Object.entries(bench),...Object.entries(players)].map(([k,w])=>[normalize(k),typeof w==='string'?opponents[w]:w]))
  assert.equal(source.usage.jobs,2*source.n*names.length*modes.length*enemies.length)
  for(const name of names){
    const id=normalize(name),g=samples[id],away=native.results[name]
    assert.equal(g.length,2*source.n*modes.length*enemies.length)
    const {w,l,d}=count(g),model=players[name]
    const records=rows.filter(r=>r.id===id).map(r=>{
      const {w,l,d}=count(r.rows)
      assert.deepEqual([w,l,d],[r.w,r.l,r.d])
      assert.equal(w+l+d,source.n*2)
      return [r.enemy,r.m,w,l,d]
    })
    const {head,total}=away
    assert.equal(total.games,59*native.per)
    assert.equal(head.games,native.versus)
    reports[id]={w,l,d,score:interval(g),delta:interval(g,samples.Sieve),build:model.build.stats.slice().reverse(),
      tank:types[model.build.tank].name,records,
      away:{mean:away.w,head,total,weak:away.by.map(r=>[types[r.tank].name,r.w,r.l,r.d])
        .sort((a,b)=>a[1]/(a[1]+a[2]+a[3])-b[1]/(b[1]+b[2]+b[3])).slice(0,3)}}
  }
  const picks=[['Dance','Bastion','standard',1],['Dance','Sparrow','lag',-1],
    ['Dance','Tempo','physics',1],['Bolt','Factory','arena',1],['Oracle','Talon','arena',1],['Dance','Sparrow','arena',0]]
  return {modes,enemies,n:source.n,seed:source.seed,limit:source.limit,reports,clips:film(roster,rows,picks)}
}
if(import.meta.main){
  const [first='climb',away='climb-away']=process.argv.slice(2)
  const data=board(read('runs/s7/'+first+'.json'),read('runs/s7/'+away+'.json'),read('season7/recipes/elite.json'))
  for(const [id,r] of Object.entries(data.reports))console.log(id,r.w,r.l,r.d,r.score.mean.toFixed(4),'vs Sieve',r.delta.lo.toFixed(3),r.delta.hi.toFixed(3))
  save('dashboard/s7-development.json',data)
}
