import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {play} from './games.js'
import {players} from './evaluate.js'

const signature=g=>[g.ticks,g.result,...g.hp]
export async function controls(c,fit,seed=1284000000){
 const roster={...c.train,...c.held,Blend:read('season7/drift/blend.json'),Apex:read('models/apex.json'),
   Stream:read('season7/flank/wild.json'),Pioneer:read('models/pioneer.json'),
   Sprayer:{build:{tank:29,stats:[5,7,7,7,7,0,0,0]},pilot:{}}}
 const variants=players(c,fit)
 const negative=[],common=[]
 let k=seed
 for(const [enemy,modes] of Object.entries({Northstar:['clean'],Cover:['clean'],Duelist:['clean'],
   Stream:['half','short','jitter','burst'],Pioneer:['half','jitter'],Sprayer:['half','jitter']})){
   for(const condition of modes){
     for(const seat of [0,1])for(const actor of ['Pilot','Squint'])negative.push({seed:k,condition,seat,actor,enemy})
     k++
   }
 }
 const enemies=['Northstar','Tidal','Still','Cover','Blend','Apex','Duelist','Echo']
 const conditions=['half','short','jitter','burst','fixed','loss','uneven','sparse']
 for(const condition of conditions){
   for(const seat of [0,1])for(const enemy of enemies)common.push({seed:k,condition,seat,actor:'Pilot',enemy})
   k++
 }
 const jobs=[...negative,...common],games=[]
 const usage=await play(variants,roster,750,jobs,(g,i,u)=>{
   games[i]=g
   if(u.jobs%64===0||u.jobs===jobs.length)console.log(u.jobs,u.ticks,u.ms)
 })
 const checks=[]
 for(let i=0;i<negative.length;i+=2){
   const a=games[i],b=games[i+1]
   checks.push({...negative[i],pilot:signature(a),squint:signature(b),...b.sample})
 }
 const results=games.slice(negative.length).map(signature)
 // Count the modes where both seat outcomes, durations and terminal health
 // coincide under a shared start. Matching terminals are a warning only.
 const pairs=[]
 for(let i=0;i<enemies.length;i++)for(let j=i+1;j<enemies.length;j++){
   const matches=conditions.filter((_,a)=>[0,1].every(seat=>{
     const row=(2*a+seat)*enemies.length
     return JSON.stringify(results[row+i])===JSON.stringify(results[row+j])
   }))
   if(matches.length)pairs.push({a:enemies[i],b:enemies[j],matches})
 }
 return {seed,end:k,usage,limit:750,checks,enemies,conditions,results,pairs}
}
if(import.meta.main){
 const [name,input,model]=process.argv.slice(2)
 assert.match(name,/^squint-[a-z0-9-]+$/)
 const data=await controls(read(input),read(model))
 save('runs/s7/'+name+'.json',data)
 console.log(data.pairs,data.checks.filter(q=>q.changed))
}
