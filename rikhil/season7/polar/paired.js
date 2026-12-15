import assert from 'node:assert/strict'
import {check} from './bench.js'
import {estimate} from './score.js'
import {conversion} from '../orrery/report.js'
import {digest} from '../matched.js'

export function table(a,b,seed){
  function tally(rows){
    const {mean,w,l,d}=estimate(rows,null,true,seed,1)
    return {mean,w,l,d}
  }
  const count=conversion(a,b)
  return {base:tally(b),after:tally(a),delta:estimate(a,b,true,seed),...count}
}
export function paired(c,q,after,base,split=true){
  const rows=check(c,q)
  assert.ok(Object.hasOwn(rows,base)&&Object.hasOwn(rows,after)&&after!==base)
  const chosen=rows[after],old=rows[base]
  function cell(f){
    return table(chosen.filter(f),old.filter(f),c.seed)
  }
  const result={hash:q.hash,usage:q.usage,after,base,weights:digest(c.players[after]),
    prior:digest(c.players[base]),whole:cell(()=>true)}
  if(!split)return result
  const groups=key=>Object.fromEntries([...new Set(chosen.map(q=>q[key]))]
    .map(k=>[k,cell(q=>q[key]===k)]))
  const seats=[0,1].map(seat=>{
    const total=x=>{
      const seatRows=x.filter(r=>r.seat===seat)
      return {games:seatRows.length,w:seatRows.filter(r=>r.result>0).length,
        d:seatRows.filter(r=>r.result===0).length,l:seatRows.filter(r=>r.result<0).length}
    }
    return {base:total(old),after:total(chosen)}
  })
  return {...result,classes:groups('tank'),conditions:groups('condition'),seats}
}
export function brief(q){
  const {base:b,after:a,delta}=q.whole
  const pct=x=>(x*100).toFixed(3)
  console.log(q.after,q.base,[a.w,a.l,a.d].join('/'),[b.w,b.l,b.d].join('/'),
    ...[a.mean,b.mean,delta.mean,delta.lo,delta.hi].map(pct),delta.starts,'pairs')
}
