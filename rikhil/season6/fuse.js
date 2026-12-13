import {withPool} from '../season4/pool.js'
import {read,save,file,count} from './common.js'
import {rng} from '../sim/engine.js'
import {existsSync} from 'node:fs'
import {setTimeout as sleep} from 'node:timers/promises'
const tempo=read('models/tempo.json'),inside=read('models/inside.json')
const rand=rng(16000000)
const limits={
 base:[.8,-1,3,.6],edge:[1,-2,4,1],escape:[.4,-1.5,1.5,.6],range:[.1,-1,1,.55],
 late:[.45,-1,2,.6],risk:[.3,.01,1,.25],floor:[.25,.02,.6,.12],
 cool:[18,1,65,14],hold:[26,5,85,18],stop:[3,1,6,1.4],rest:[10,1,40,10],
 drive:[.9,0,2,.5],gap:[95,0,220,52],cut:[.095,-.18,.2,.07],
 bend0:[-.227,-.45,.2,.08],inner:[.26,.12,.5,.07],outer:[.846,.56,1,.08],
 sweep:[.08,-.15,.23,.06],aim0:[.7,.1,1.4,.23],aim1:[.09,-.5,1,.3],aim2:[.75,.1,1.4,.22],
 margin:[11,0,24,5],evasion:[2.2,1,4,.65],distance:[285,170,400,55],
 anchor:[2.5,.6,4,.65],switchTicks:[10,4,38,6]}
const vec=f=>Object.fromEntries(Object.entries(limits).map(([k,v])=>[k,f(k,v)]))
function policy({base,edge,escape,range,late,risk,floor,cool,hold,stop,rest,drive,gap,cut,...tuning}){
 return {...inside,tempo:{...inside.tempo,...tuning,pin:{drive,gap,cut}},
   fusion:{defense:tempo.tempo,rules:{base,edge,escape,range,late,risk,floor,cool,hold,stop,rest}}}
}
const path='dashboard/s6-fuse.json',history=[],archive=[],selection=[],panels={}
const generations=36,population=16,planned=generations*population*6+6*72+768
const job=(a,b,seed,seat,limit=1500)=>({kind:'endgame',policies:[a,b],seed,seat,limit})
let mean=vec((k,[a])=>a),sd=vec((k,[,,,s])=>s)
const start=Date.now()
await withPool(async(play,usage)=>{
 const log=(stage,extra={})=>save(path,{stage,planned,history,selection,panels,usage,updated:Date.now(),elapsed:Date.now()-start,...extra})
 async function batch(jobs){
   const rows=[]
   for(let i=0;i<jobs.length;i+=12){
     if(existsSync(file('runs/STOP-FUSE'))){log('Stopped');throw Error('STOP-FUSE')}
     const t=performance.now()
     rows.push(...await play(jobs.slice(i,i+12)))
     await sleep(Math.max(90,(performance.now()-t)*.29))
   }
   return rows
 }
 for(let g=1;g<=generations;g++){
  const variants=Array.from({length:population},(_,i)=>i===0?mean:vec((k,[,a,b])=>Math.max(a,Math.min(b,mean[k]+sd[k]*Math.sqrt(-2*Math.log(1-rand()))*Math.cos(2*Math.PI*rand())))))
  const games=await batch(variants.flatMap(v=>{
    const p=policy(v)
    return Array.from({length:6},(_,i)=>job(p,i<4?tempo:i===4?p:g%2?inside:policy(mean),16000000+10*g+(i>>1)+(i===5?1:0),i%2,g<=18?475:875))
  }))
  const score=variants.map((_,i)=>games.slice(i*6,i*6+6).reduce((s,r,j)=>{
    if(j===4)return s+.4*Math.abs(r.result)
    return s+(j===5?.4:1)*(r.result*(3.2-.4*r.ticks/r.limit)+
     (r.hp[0]-r.hp[1])/138+.8*Math.tanh((r.hurt[1]-r.hurt[0])/100)+.55*Math.min(1,r.hurt[1]/138))
  },0))
  const top=variants.map((_,i)=>i).sort((a,b)=>score[b]-score[a]).slice(0,4)
  mean=vec(k=>top.reduce((s,i)=>s+variants[i][k],0)/4)
  sd=vec((k,[,,,s])=>Math.max(.12*s,Math.sqrt(.6*sd[k]**2+.4*top.reduce((a,i)=>a+(variants[i][k]-mean[k])**2,0)/4)))
  if(g%6===0)archive.push(policy(mean))
  history.push({g,tempo:count(games.filter((_,i)=>i%6<4)),mirror:count(games.filter((_,i)=>i%6===4)),other:count(games.filter((_,i)=>i%6===5))})
  save('runs/fusion-state.json',{archive,mean,sd,history})
  log('Search')
 }
 const panel=(a,b,n,seed)=>Array.from({length:n},(_,i)=>job(a,b,seed+(a===b?i:i>>1),a===b?0:i%2))
 for(const p of archive){
   const vs=count(await batch(panel(p,tempo,48,16100000)))
   const mirror=count(await batch(panel(p,p,24,16100000)))
   selection.push({vs,mirror,score:vs.w-vs.l+.2*(mirror.w+mirror.l)})
   log('Selection')
 }
 const best=selection.map((_,i)=>i).sort((a,b)=>selection[b].score-selection[a].score)[0]
 const pick=archive[best]
 save('models/fusion.json',pick)
 for(const [label,a,b,n] of [['Fusion vs Tempo',pick,tempo,256],['Inside vs Tempo',inside,tempo,256],['Fusion mirror',pick,pick,128],['Tempo mirror',tempo,tempo,128]]){
   for(let i=0;i<n;i+=32){
     const rows=await batch(panel(a,b,n,16200000).slice(i,i+32))
     ;(panels[label]??=[]).push(...rows)
     log('Evaluation',{best})
   }
 }
 log('Complete',{best})
},2)
