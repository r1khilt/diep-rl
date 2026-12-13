import {withPool} from '../season4/pool.js'
import {read,save} from './common.js'
import {dot} from './opening.js'
import assert from 'node:assert/strict'
const trap=read('models/trap.json'),tempo=read('models/tempo.json')
const rows=[],history=[]
const value=g=>g.result*2+(g.hp[0]-g.hp[1])/138+.4*Math.tanh((g.hurt[1]-g.hurt[0])/100)
await withPool(async(play,usage)=>{
 for(let b=0;b<40;b++){
  const games=await play(Array.from({length:80},(_,i)=>{
    const n=20*b+(i>>2),at=40+(n*137)%400
    return {kind:'endgame',policies:[{...trap,opening:{at,choice:i%4-1}},n%5?tempo:trap],
      seed:13000000+n,seat:n%2,limit:at+200}
  }))
  for(let i=0;i<games.length;i+=4){
    const block=games.slice(i,i+4),base=block[0]
    if(!base.sample)continue
    for(const r of block)assert.deepEqual(r.sample,base.sample)
    rows.push({x:base.sample,y:block.slice(1).map(r=>value(r)-value(base))})
  }
  history.push({n:rows.length,means:[0,1,2].map(k=>rows.reduce((s,r)=>s+r.y[k],0)/rows.length)})
  save('dashboard/s6-pairs.json',{history,usage,stage:'Sampling',updated:Date.now()})
 }
 const weights=[0,1,2].map(k=>{
  const w=rows[0].x.map(()=>0)
  for(let t=0;t<400;t++){
   const grad=w.map(v=>-40*v)
   for(const {x,y} of rows){
    const delta=y[k]-dot(x,w)
    for(let j=0;j<w.length;j++)grad[j]+=delta*x[j]
   }
   for(let j=0;j<w.length;j++)w[j]+=.02*grad[j]/rows.length
  }
  return w
 })
 const options=[-.04,0,.04,.08,.12,.18].map(threshold=>({...trap,opening:{weights,threshold,wait:24}}))
 const selection=[],results={}
 const panel=(p,n,seed,q=tempo)=>Array.from({length:n},(_,i)=>({kind:'endgame',policies:[p,q],seed:seed+(i>>1),seat:i%2,limit:1500}))
 const log=(stage,extra={})=>save('dashboard/s6-pairs.json',{history,usage,stage,updated:Date.now(),selection,results,...extra})
 for(const p of options){
  const games=await play(panel(p,48,13100000))
  selection.push({threshold:p.opening.threshold,w:games.filter(g=>g.result>0).length,l:games.filter(g=>g.result<0).length})
  log('Selection')
 }
 const best=selection.map((_,i)=>i).sort((a,b)=>selection[b].w-selection[b].l-selection[a].w+selection[a].l)[0]
 const pick=options[best]
 save('models/pivot.json',pick)
 for(const [key,p] of Object.entries({Pivot:pick,Trap:trap})){
  results[key]=await play(panel(p,192,13200000))
  log('Evaluation',{best})
  results[key+' mirror']=await play(panel(p,192,13200000,p).filter(g=>!g.seat))
  log('Evaluation',{best})
 }
 log('Complete',{best})
},5)
