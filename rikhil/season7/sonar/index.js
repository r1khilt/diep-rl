export function tokens(f){
 const enemy=f.entities.filter(q=>!q.self&&q.color===15)
 const body=enemy.find(q=>q.radius===34&&q.sides===1)
 const shots=enemy.filter(q=>q!==body)
 const rays=shots.map(q=>{
   const x=q.x-(body?.x??0),y=q.y-(body?.y??0),d=Math.hypot(x,y)||1
   return {x:x/d,y:y/d,d,q}
 }).sort((a,b)=>a.d-b.d).slice(0,12)
 return rays.map(({x,y,d,q})=>{
   const dots=rays.map(a=>x*a.x+y*a.y)
   return [Math.min(shots.length,16)/8,+!!body,Math.min(d,800)/400,
     +(d>=82&&d<=92),q.radius/20,+(q.sides!==1),Math.min(...dots),
     dots.filter(v=>Math.abs(v)<.24).length/4,dots.filter(v=>v>.92).length/4,
     x,y]
 })
}
function logger(base){
 const rows=[]
 let last
 const act=f=>{
   if(f?.alive&&last!==f.tick&&rows.length<12){
     last=f.tick
     const row=tokens(f)
     if(row.length)rows.push(row)
   }
   return base(f)
 }
 act.sample=()=>rows
 return act
}

import {detector} from '../facets/detector.js'
import {createGlint} from '../glint/index.js'
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
export function router({model:m,mode}){
 let h=Array(10).fill(0)
 return row=>{
   const values=row.map(x=>m['encode.weight'].map((w,i)=>Math.tanh(dot(w,x)+m['encode.bias'][i])))
   const scores=values.map(v=>mode==='mean'?0:dot(m['key.weight'][0],v))
   const max=Math.max(...scores),a=scores.map(s=>Math.exp(s-max)),z=a.reduce((s,v)=>s+v,0)
   const pooled=h.map((_,i)=>values.reduce((s,v,j)=>s+a[j]*v[i],0)/z)
   h=m['hidden.weight_ih_l0'].map((w,i)=>Math.tanh(dot(w,pooled)+m['hidden.bias_ih_l0'][i]+
     m['hidden.bias_hh_l0'][i]+(mode==='frame'?0:dot(m['hidden.weight_hh_l0'][i],h))))
   return 1/(1+Math.exp(-dot(m['out.weight'][0],h)-m['out.bias'][0]))
 }
}
export function createSonar(weights,side,base){
 const {sonar}=weights
 if(sonar?.record)return logger(base)
 if(weights.glint?.steer!==false||!sonar?.model)throw Error('Expected Sonar with aim-only Glint')
 const predict=router(sonar),fallback=detector()
 let raw,last,command,count=0,selected
 const aim=createGlint(weights,side,f=>(raw=base(f)))
 return f=>{
   if(!f?.alive)return base(f)
   if(last===f.tick)return command
   last=f.tick
   const adjusted=aim(f)
   if(selected===undefined){
     const cue=fallback(f)!=='base',row=tokens(f)
     if(row.length){
       const p=predict(row)
       count++
       if(p>=.88)selected=true
       else if(count>=4&&p<=.12)selected=false
       else if(count>=12)selected=cue
     }
     return command=(selected??cue)?adjusted:raw
   }
   return command=selected?adjusted:raw
 }
}
