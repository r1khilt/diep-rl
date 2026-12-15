import test from 'node:test'
import assert from 'node:assert/strict'
import {read} from '../season6/common.js'
import {choose,observe} from '../season7/compassaim/index.js'
import {panels,Compass,Guarded} from '../season7/compassaim/bench.js'
import {fields} from '../season7/gust/field.js'
import {check,plan,match} from '../season7/polar/bench.js'
import {paired} from '../season7/polar/paired.js'
import {score} from '../dashboard/study-score.js'

test('The guarded forecast uses only the observed gaps in earlier frames',()=>{
  const q={gridX:0,gridY:0,entities:[]}
  const moves=[0,1,2].map(i=>({aimX:i/2,aimY:.7}))
  const model={weights:[[1,...Array(37).fill(0)]],margin:0,irregularOnly:true}
  const predict=ticks=>{
    const history=observe(3000)
    for(const tick of ticks.slice(0,-1))history({...q,tick})
    return choose(model,history({...q,tick:ticks.at(-1)},moves))
  }
  assert.equal(predict([0,1,2,3]),0)
  assert.equal(predict([0,2,4,6]),0)
  assert.equal(predict([0,2,3,5]),1)
  assert.equal(predict([0,2,5,7]),1)
  assert.deepEqual(Guarded.compassAim,{...Compass.compassAim,irregularOnly:true})
})

test('Windrose forecast and Gust controls replay the published schedules',()=>{
  const used=new Set()
  for(const [group,cases,keys] of [['gust',fields,['probe','fresh','alt','controls']],['compass',panels,['smoke','preflight','transfer','field','interaction']]]){
    for(const key of keys){
      const c=cases[key],q=read('season7/'+group+'/'+key+'.json')
      check(c,q)
      const tasks=plan(c)
      for(const t of tasks)if(t.seat===0){
        assert.ok(!used.has(t.seed))
        used.add(t.seed)
      }
      if(c.n>1)continue
      for(const id of Object.keys(q.records))for(const i of [tasks.length-2,tasks.length-1])
        assert.deepEqual(match(c,tasks[i],id),q.records[id][i])
    }
  }
})

test('Paired viewer puts the combined policy against Align and retains the large field gain',()=>{
  const summaries=read('dashboard/studies.json')
  for(const k of ['field','transfer','interaction']){
    const {base,after}=summaries['compass'+k]
    const q=read('season7/compass/'+k+'.json')
    const p=paired(panels[k],q,after,base,false).whole
    const s=score(summaries['compass'+k],after,base)
    assert.ok(Math.abs(p.delta.mean-s.delta)<1e-10)
    assert.ok(Math.abs(p.delta.lo-s.lo)<1e-10)
    assert.ok(Math.abs(p.delta.hi-s.hi)<1e-10)
    if(k==='interaction'){
      assert.equal(base,'Align')
      assert.ok(p.delta.lo<0&&p.delta.hi>0)
    }else{
      assert.equal(base,'Windrose')
      assert.ok(p.delta.lo>0)
    }
    if(k==='field')assert.deepEqual([p.after.w,p.after.l,p.after.d],[5691,342,111])
  }
  const g=score(summaries.gustpilot,'DoubleQ','Align')
  assert.equal(g.starts,144)
  assert.ok(g.hi<0)
})

test('Align improves the full field while preserving every regular-feed result exactly',()=>{
  const spec=fields.fresh,q=read('season7/gust/fresh.json')
  const p=paired(spec,q,'Align','Windrose',false).whole
  assert.deepEqual([p.after.w,p.after.l,p.after.d],[12508,677,255])
  assert.equal(p.starts,6720)
  assert.ok(p.delta.lo>.008)
  const rows=plan(spec)
  const irregular=new Set(['jitter','short','uneven','loss','burst'])
  for(const [i,t] of rows.entries())if(!irregular.has(t.condition))
    assert.deepEqual(q.records.Align[i],q.records.Windrose[i])
  const s=score(read('dashboard/studies.json').align,'Align','Windrose')
  assert.ok(Math.abs(s.delta-p.delta.mean)<1e-10)
})

test('Compass preserves its improvement on 75 changed opponents',()=>{
  const c=panels.shift,q=read('season7/compass/shift.json')
  const p=paired(c,q,'Compass','Windrose',false).whole
  assert.deepEqual([p.after.w,p.after.l,p.after.d],[13871,327,502])
  assert.ok(p.delta.lo>.006)
  assert.equal(Object.keys(c.bench).length,75)
  const s=score(read('dashboard/studies.json').compassshift,'Compass','Windrose')
  assert.equal(s.starts,7350)
  assert.ok(Math.abs(s.delta-p.delta.mean)<1e-10)
  const i=q.records.Compass.findIndex((r,i)=>r[0]!==q.records.Windrose[i][0])
  assert.ok(i>=0)
  const tasks=plan(c)
  for(const j of [i,i^1]){
    const g=match(c,tasks[j],'Compass')
    assert.deepEqual(g.slice(0,3),q.records.Compass[j].slice(0,3))
  }
})
