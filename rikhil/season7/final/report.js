// Matched cluster inference on a fixed roster. External held-out benchmarks
// use other timing and observations and do not enter any of these estimates.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {rng} from '../../sim/engine.js'
import {types} from '../builds.js'
import {collect} from './records.js'
import {digest} from './protocol.js'

const sum=a=>a.reduce((s,x)=>s+x,0)
const avg=a=>sum(a)/a.length
const point=r=>(r+1)/2
const map=(obj,fn)=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,fn(v,k)]))

function summary(blocks,profile,side){
  const results=[0,1].map(()=>({w:0,d:0,l:0,timeouts:0,ticks:0}))
  const table=Array.from({length:3},()=>[0,0,0])
  let games=0
  for(const {games:g} of blocks)for(let seat=0;seat<2;seat++){
    if(side!=null&&seat!==side)continue
    const from=profile*4+seat
    for(let player=0;player<2;player++){
      const a=results[player],[,,,r,t,timeout]=g[from+2*player]
      a.w+= +(r===1);a.d+= +(r===0);a.l+= +(r===-1)
      a.timeouts+=timeout;a.ticks+=t
    }
    table[1-g[from+2][3]][1-g[from][3]]++
    games++
  }
  for(const q of results){
    q.score=(q.w+q.d/2)/games
    q.loss=q.l/games
  }
  return {games,results,delta:results[0].score-results[1].score,table}
}
export function descriptive(blocks,profile){
  const by=key=>map(Object.groupBy(blocks,b=>key(b)),a=>summary(a,profile))
  const byClass=by(b=>types[b.tank].name)
  const classes=Object.values(byClass)
  const score=[0,1].map(i=>avg(classes.map(c=>c.results[i].score)))
  const loss=[0,1].map(i=>avg(classes.map(c=>c.results[i].loss)))
  return {classWeighted:{score,loss,delta:score[0]-score[1],lossDelta:loss[0]-loss[1]},
    equalOpponent:summary(blocks,profile),byClass,byRival:by(b=>b.enemy),byMode:by(b=>b.condition),
    bySeat:[summary(blocks,profile,0),summary(blocks,profile,1)]}
}
function interval(est,draws){
  const sorted=Array.from(draws).sort((a,b)=>a-b)
  return {estimate:est,lo:sorted[Math.floor(sorted.length*.025)],hi:sorted[Math.ceil(sorted.length*.975)-1]}
}

// Each stratum has one opponent and mode. Results from every seat, both
// players and all timing profiles of a start share the same multiplier.
export function inference(blocks,reps,random){
  const labels=blocks[0].links,k=labels.length*5
  const counts=Object.groupBy(blocks,b=>b.tank),classes=Object.keys(counts).length
  const by=Object.groupBy(blocks,b=>b.enemy+'/'+b.condition)
  const strata=Object.values(by).map(list=>{
    const v=new Float64Array(list.length*k)
    const weight=1/(classes*counts[list[0].tank].length)
    for(const [i,g] of list.entries())for(let j=0;j<labels.length;j++){
      const a=g.games[4*j][3],b=g.games[4*j+1][3],c=g.games[4*j+2][3],d=g.games[4*j+3][3]
      const x=(point(a)+point(b))/2,y=(point(c)+point(d))/2
      const loss=(+(a===-1)+(b===-1)-(c===-1)-(d===-1))/2
      v.set([x*weight,y*weight,(x-y)*weight,loss*weight,(x-y)/blocks.length],k*i+5*j)
    }
    return v
  })
  const observed=new Float64Array(k),draws=Array.from({length:k},()=>new Float64Array(reps))
  for(const v of strata)for(let i=0;i<v.length;i++)observed[i%k]+=v[i]
  for(let rep=0;rep<reps;rep++){
    const s=new Float64Array(k)
    for(const v of strata)for(let a=0;a<v.length;a+=k){
      const pos=k*Math.floor(random()*(v.length/k))
      for(let j=0;j<k;j++)s[j]+=v[pos+j]
    }
    for(let j=0;j<k;j++)draws[j][rep]=s[j]
  }
  const entries={},primary=[]
  for(const [j,id] of labels.entries()){
    const base=5*j,t={}
    for(const [i,key] of ['candidate','reference','delta','lossDelta','equalOpponentDelta'].entries())
      t[key]=interval(observed[base+i],draws[base+i])
    primary.push({item:t.delta,draws:draws[base+2]})
    if(j){
      const diff=i=>interval(observed[base+i]-observed[i],draws[base+i].map((v,r)=>v-draws[i][r]))
      t.changeFromClean={candidate:diff(0),reference:diff(1),difference:diff(2)}
    }
    entries[id]=t
  }
  return {entries,primary}
}
export function analyze(lock,pieces,reps=4000){
  assert.ok(Number.isInteger(reps)&&reps>=100)
  const {assembled,usage}=collect(lock,pieces)
  const {spec,hash}=lock,random=rng(0x55cd2651),primary=[]
  const panels=map(Object.groupBy(assembled,g=>g.panel),blocks=>{
    const {entries,primary:targets}=inference(blocks,reps,random)
    primary.push(...targets)
    const links=Object.fromEntries(blocks[0].links.map((link,j)=>{
      const q=descriptive(blocks,j)
      assert.ok(Math.abs(q.classWeighted.delta-entries[link].delta.estimate)<1e-10)
      assert.ok(Math.abs(q.equalOpponent.delta-entries[link].equalOpponentDelta.estimate)<1e-10)
      return [link,{...q,intervals:entries[link]}]
    }))
    return {starts:blocks.length,links}
  })
  const maxima=new Float64Array(reps)
  for(const {item,draws} of primary)for(let k=0;k<reps;k++)
    maxima[k]=Math.max(maxima[k],Math.abs(draws[k]-item.estimate))
  const halfWidth=maxima.sort()[Math.ceil(reps*.95)-1]
  for(const {item} of primary)
    item.simultaneous=[Math.max(-1,item.estimate-halfWidth),Math.min(1,item.estimate+halfWidth)]
  const checksums=pieces.map(p=>[p.part,p.checksum]).sort((a,b)=>a[0]-b[0])
  return {kind:spec.kind,hash,players:spec.players.map(p=>({id:p.id,sha256:digest(p.policy)})),
    archive:digest(checksums),checksums,runtime:pieces[0].runtime,usage,reps,halfWidth,panels}
}
if(import.meta.main){
  const [file,expected,output,...paths]=process.argv.slice(2)
  const load=p=>JSON.parse(readFileSync(p)),lock=load(file)
  assert.equal(lock.hash,expected,'Wrong pinned digest')
  const report=analyze(lock,paths.map(load))
  writeFileSync(output,JSON.stringify(report),{flag:'wx'})
  for(const [key,panel] of Object.entries(report.panels))
    for(const [name,q] of Object.entries(panel.links))
      console.log(key,name,panel.starts,q.classWeighted.score,q.intervals.delta)
}
