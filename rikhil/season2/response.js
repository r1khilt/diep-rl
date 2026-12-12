import {readFileSync,writeFileSync} from 'node:fs'
import {rng} from '../sim/engine.js'
import {withPool} from '../duel/pool.js'

const scout=JSON.parse(readFileSync('dashboard/farmer.json'))
const {roster,weights}=JSON.parse(readFileSync('models/league.json'))
const random=rng(15027)
const normal=()=>Math.cos(2*Math.PI*random())*Math.sqrt(-2*Math.log(1-random()))
const opp=()=>{
  let v=random()
  for (const [i,weight] of weights.entries()) if((v-=weight)<=0)return Object.values(roster)[i]
  return roster.Legacy
}
// best response to the empirical mixture, with one round against a recent self
const search={
  scout:{roam:[.42,.12,1,.21],safety:[.9,.15,2.4,.48],chase:[.65,.25,1.7,.29],
    earlySpeed:[1,0,5,1.4],avoidCenter:[.25,0,1.3,.38],inward:[.65,0,1.8,.45],
    standoff:[95,10,200,49],engage:[700,350,1000,150],retreat:[.4,.1,.8,.16]},
  combat:{range:[365,120,670,120],orbit:[.55,-1.4,1.4,.52],pressure:[.96,.2,2,.45],
    center:[.25,0,.8,.2],lead:[.8,.15,1.45,.3],pursuit:[.3,-.5,1.2,.38]}
}
function param(fn){
  return Object.fromEntries(Object.entries(search).map(([key,group])=>[key,
    Object.fromEntries(Object.entries(group).map(([id,b])=>[id,fn(key,id,b)]))]))
}
let compact=param((k,id,[start])=>start)
const history=[]
await withPool(async play=>{
  for(let g=0;g<7;g++){
    const samples=[compact,...Array.from({length:9},()=>param((k,id,[,lo,hi,sd])=>
      Math.max(lo,Math.min(hi,compact[k][id]+normal()*sd*(1-g*.07)))))]
    const opponents=[opp(),opp(),opp(),{...scout,compact}]
    const jobs=samples.flatMap(c=>opponents.map((other,i)=>{
      const p={...scout,compact:c},options={seed:54000+g*6+i,shapes:100,side:7000}
      if(i===2) Object.assign(options,{inputTicks:1,viewTicks:1,jitterTicks:1})
      return ['farm',options,i%2?[other,p]:[p,other],2200]
    }))
    const results=await play(jobs)
    const scores=samples.map((c,j)=>results.slice(j*4,j*4+4).reduce((s,r,i)=>{
      const a=r.players[i%2],b=r.players[1-i%2]
      return s+4*(Number(a.alive)-Number(b.alive))+.1*(a.level-b.level)+.5*(a.hp-b.hp)
    },0))
    const top=samples.map((_,i)=>i).sort((a,b)=>scores[b]-scores[a]).slice(0,3)
    compact=param((k,id)=>.25*compact[k][id]+.25*top.reduce((a,i)=>a+samples[i][k][id],0))
    history.push({compact,scores,ticks:results.reduce((a,r)=>a+r.ticks,0)})
    console.log(g+1,history.at(-1).ticks,scores[0],scores[top[0]])
  }
  const relay={...scout,compact}
  writeFileSync('models/response.json',JSON.stringify(history))
  writeFileSync('dashboard/relay.json',JSON.stringify(relay,null,2))
  const matches=[]
  const profiles=[scout,{...scout,compact:{scout:{},combat:{}}},relay]
  for (const [i,p] of profiles.entries()){
    const jobs=Array.from({length:20},(_,k)=>{
      const opts={seed:85001+Math.floor(k/2),side:7000,shapes:100}
      if(k>=10)Object.assign(opts,{inputTicks:1,viewTicks:1,jitterTicks:1})
      return ['farm',opts,k%2?[roster.Legacy,p]:[p,roster.Legacy],4500]
    })
    const batch=await play(jobs)
    matches.push(batch.map(({ticks,players},k)=>{
      const ordered=k%2?[...players].reverse():players
      return {seed:jobs[k][1].seed,seat:k%2,ticks,players:ordered,result:Number(ordered[0].alive)-Number(ordered[1].alive),stress:k>=10}
    }))
    console.log(i, matches[i].map(m=>m.result).join(','))
  }
  writeFileSync('dashboard/response.json',JSON.stringify({matches,ticks:history.reduce((a,h)=>a+h.ticks,0),games:history.length*40}))
})
