import {interval} from '../stats.js'
import {read} from '../../season6/common.js'
import assert from 'node:assert/strict'
export function summarize(data){
 const {seed,n,conditions,enemies,rows,usage,limit,variants}=data
 const slots=[]
 let next=seed
 for(const mode of conditions)for(const enemy of enemies)for(let j=0;j<n;j++,next++)
   for(const seat of [0,1])slots.push({seed:next,seat,mode,enemy,condition:mode+'/'+enemy})
 assert.ok(seed>=1590000000&&next<=1600000000)
 assert.deepEqual(Object.keys(variants),Object.keys(rows))
 assert.equal(usage.jobs,Object.keys(variants).length*slots.length)
 let ticks=0
 const table={}
 for(const [id,list] of Object.entries(rows)){
   assert.equal(list.length,slots.length)
   table[id]=list.map(([result,t,hp,other,changes,windows],i)=>{
     assert.ok(t>0&&t<=limit&&Number.isInteger(t))
     assert.equal(result,Number(hp>0)-Number(other>0))
     assert.ok(changes>=0&&changes<=windows&&windows<=t)
     ticks+=t
     return {...slots[i],result,changes,windows}
   })
 }
 assert.equal(usage.ticks,ticks)
 const out={}
 for(const group of ['all',...enemies,...conditions]){
   const select=list=>list.filter(r=>group==='all'||r.enemy===group||r.mode===group)
   const b=select(table.Baseline)
   const counts=items=>[1,0,-1].map(v=>items.filter(r=>r.result===v).length)
   const binary=(list,k)=>list.map(r=>({...r,result:r.result===k?1:-1}))
   out[group]={}
   for(const [id,list] of Object.entries(table)){
     const g=select(list),[w,d,l]=counts(g)
     const delta=interval(g,b,4000,seed)
     const loss=interval(binary(g,-1),binary(b,-1),4000,seed)
     const draws=counts(g.filter((_,i)=>b[i].result===0))
     const active=g.filter(q=>q.changes>0).length
     out[group][id]={wdl:[w,d,l],score:(w+d/2)/g.length,delta,loss,draws,active}
   }
 }
 return out
}
if(import.meta.main)for(const stage of process.argv.slice(2)){
 const data=read('season7/mainsail/'+stage+'.json')
 console.log(stage,data.usage)
 const result=summarize(data)
 const pct=v=>(100*v).toFixed(2)
 const ci=q=>[q.mean,q.lo,q.hi].map(pct).join('/')
 for(const [k,v] of Object.entries(result.all))
   console.log(k,v.wdl.join('/'),pct(v.score),ci(v.delta),ci(v.loss),v.draws.join('/'),v.active)
 for(const [k,g] of Object.entries(result))if(k!=='all')
   console.log(k,...Object.entries(g).map(([name,q])=>name+' '+pct(q.score)))
}
