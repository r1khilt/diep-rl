// Replay the non-wins of a published run. These are diagnostics only.
// The simulation counter already includes every game in the parent panel.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {game} from '../spindle/game.js'
import {observe} from './index.js'
import {combine} from '../sundial/field.js'
import {digest} from '../matched.js'

export function replay(spec,g){
  const {seed,seat,enemy,condition:mode}=g
  const see=observe()
  let previous=1,first=null,last=null,seen=0,frames=0,firstTrack=null,opportunities=0
  let firstHit=null,damage=0,lateDamage=0,unseenDamage=0,prev
  const histogram={}
  const [result,ticks]=game(spec.players.Rapid5,spec.bench[enemy],{seed,seat,enemy,mode},spec.limit,f=>{
    if(!f?.alive||prev===f.tick)return
    prev=f.tick
    const s=see(f)
    frames++
    if(s.visible){first??=s.t;last=s.t;seen++}
    else if(last===null||s.t-last>=20){
      const found=new Set()
      for(const a of s.row){
        if(a.count<2)continue
        const x=a.x-s.x,y=a.y-s.y,v=Math.hypot(a.u,a.v),r=Math.hypot(x,y)
        if(v>=5&&v<=55&&r>120&&x*a.u+y*a.v<-.55*r*v){
          found.add(a.r)
          firstTrack??=s.t
        }
      }
      if(found.size)opportunities++
      for(const r of found)histogram[r]=(histogram[r]??0)+1
    }
    const d=Math.max(0,previous-f.healthFraction)
    if(d>.01){
      firstHit??=s.t
      damage+=d
      if(first===null)unseenDamage+=d
      else if(s.t-last>=20)lateDamage+=d
    }
    previous=f.healthFraction
  })
  assert.deepEqual([result,ticks],[g.result,g.ticks])
  const hp=x=>Math.round(1000*x)
  return {seed,seat,enemy,mode,result,ticks,first,last,seen,frames,firstTrack,opportunities,histogram,
    firstHit,damage:hp(damage),unseenDamage:hp(unseenDamage),lateDamage:hp(lateDamage)}
}
export function summarize(rows){
  const counts={nonwins:rows.length,losses:0,never:0,neverLost:0,hitBefore:0,hitAfter:0,track:0,trackEarly:0,gap:0}
  for(const q of rows){
    counts.losses+=+(q.result<0)
    counts.never+=+(q.first===null)
    counts.neverLost+=+(q.first===null&&q.result<0)
    counts.hitBefore+=+(q.unseenDamage>0)
    counts.hitAfter+=+(q.lateDamage>0)
    counts.track+=+(q.opportunities>=2)
    counts.trackEarly+=+(q.firstTrack!==null&&(q.first===null||q.firstTrack+8<q.first))
    counts.gap+=+(q.last!==null&&q.last+20<q.ticks)
  }
  return counts
}
export function audit(q,data=combine()){
  const {spec,games}=data
  assert.equal(q.source,digest(spec))
  const tasks=games.Rapid5.filter(r=>r.result!==1)
  assert.equal(tasks.length,q.rows.length)
  for(const [i,g] of tasks.entries()){
    const r=q.rows[i]
    assert.deepEqual([r.seed,r.seat,r.enemy,r.mode,r.result,r.ticks],[g.seed,g.seat,g.enemy,g.condition,g.result,g.ticks])
    assert.ok([r.first,r.last,r.firstTrack,r.firstHit].every(k=>k===null||Number.isInteger(k)&&k>=0&&k<g.ticks))
    assert.ok(r.seen<=r.frames&&r.frames<=g.ticks&&r.frames>0)
    assert.equal(r.seen===0,r.first===null)
    assert.equal(r.seen===0,r.last===null)
    assert.ok(r.damage>=r.lateDamage+r.unseenDamage-1)
  }
  return summarize(q.rows)
}
if(import.meta.main){
  const [op]=process.argv.slice(2)
  assert.ok(['run','report'].includes(op))
  const data=combine(),path='season7/overlook/nonwins.json'
  const q=op==='report'?read(path):{source:digest(data.spec),rows:[]}
  if(op==='run')for(const g of data.games.Rapid5.filter(x=>x.result!==1)){
    q.rows.push(replay(data.spec,g))
    if(q.rows.length%40===0)console.log(q.rows.length,summarize(q.rows))
  }
  const totals=audit(q,data)
  if(op==='run')save(path,q)
  console.log(totals)
  for(const k of ['enemy','mode']){
    const values=Object.entries(Object.groupBy(q.rows,x=>x[k])).map(([key,g])=>[key,summarize(g)])
    values.sort((a,b)=>b[1].trackEarly-a[1].trackEarly)
    for(const [key,s] of values)if(s.track||s.never)console.log(key,...Object.values(s))
  }
}
