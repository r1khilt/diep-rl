import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {bytes} from '../intercept/shard.js'
import {clip,compile} from '../intercept/network.js'
import {utility} from '../intercept/index.js'

// Reconstruct only the held split. This is a geometric check of the measured
// miss at the scheduled crossing, independent of depletion and shot scatter.
export function diagnose(fit,parts){
 const net=compile(fit.net),by={},games=new Set()
 for(const part of parts){
   assert.ok(part.done&&part.hash===fit.hash&&part.bytes===bytes)
   for(const [i,g] of part.games.entries()){
     const start=part.start+(i>>1)
     if(Math.floor(start/16)%8!==7)continue
     const key=[start,g.seat].join('/')
     assert.ok(!games.has(key))
     games.add(key)
     const data=Buffer.from(g.data,'base64'),marks=Buffer.from(g.marks,'base64')
     for(let k=0;k<data.length;k+=bytes){
       const x=Array.from({length:36},(_,i)=>data.readInt8(k+i))
       const obs=data.readInt16LE(k+36)/16,scale=data.readUInt16LE(k+38)/256
       const r=data.readUInt16LE(k+40)/16,base=data.readInt16LE(k+42)/8192
       const group=data[k+44],h=data[k+45]
       const probs=net(x),geo={scale,r,g:group}
       let learned=0,best=-1
       for(const shift of [0,-10,10,-20,20,-30,30,-44,44,-60,60,-80,80]){
         const angle=clip(shift/r,.32),value=utility(geo,probs,angle)
         if(value>best){learned=angle;best=value}
       }
       // A simple extra lead along the visible transverse velocity. Its
       // velocity quantization and body axis are shared with Glint.
       const lead=Math.atan2(x[7]/10*(h-9*(1-.9**h)),r)
       for(const key of ['all',g.condition,['visible','hidden','cropped'][marks[k/bytes]]]){
         const row=by[key]??={n:0,miss:{},overlap:{}}
         row.n++
         for(const [name,angle] of Object.entries({learned,coast:0,lead,pilot:base})){
           const error=Math.cos(angle)>0?Math.abs(obs*Math.cos(angle)-r*Math.sin(angle)):r
           row.miss[name]=(row.miss[name]??0)+error
           row.overlap[name]=(row.overlap[name]??0)+Number(error<(group?44:48))
         }
       }
     }
   }
 }
 assert.equal(by.all.n,fit.report.sizes.test)
 for(const q of Object.values(by))for(const metric of [q.miss,q.overlap])
   for(const name of Object.keys(metric))metric[name]/=q.n
 return by
}
if(import.meta.main){
 const [name,source,...paths]=process.argv.slice(2)
 assert.match(name,/^glint-[a-z0-9-]+$/)
 const {net,...fit}=read(source)
 const by=diagnose({...fit,net},paths.map(read))
 save('runs/s7/'+name+'.json',{...fit,by})
 console.log(by)
}
