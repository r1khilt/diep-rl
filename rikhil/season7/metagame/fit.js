import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {read,file,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {digest} from '../matched.js'
import {check} from '../polar/bench.js'
import {doubleOracle,evaluate,minimax,soften,symmetric} from './solve.js'
import {panels,bins} from './recipe.js'

export const families={
  pilot:{fit:['fit'],tests:['repeat','change','base','speed']},
  main:{fit:['core'],tests:['verify','opponents','open','league','longer','classic','jitter','handicap']},
  full:{fit:bins.map(q=>'round'+q),tests:['joined','subset']}
}
const path=k=>'season7/metagame/'+k+'.json'
const raw=k=>read(path(k))
const mean=q=>q.reduce((a,b)=>a+b,0)/q.length
const unit=(n,k)=>Array.from({length:n},(_,i)=>+(k===i))
export function assemble(keys,load=raw){
  assert.ok(keys.length&&new Set(keys).size===keys.length)
  const first=panels[keys[0]],ids=Object.keys(first.players),enemies=[],trace=[],starts=new Set()
  const games=Object.fromEntries(ids.map(id=>[id,[]]))
  let jobs=0,ticks=0
  for(const key of keys){
    const spec=panels[key],out=load(key)
    for(const name of ['n','limit','conditions','players'])assert.equal(digest(spec[name]),digest(first[name]))
    const parsed=check(spec,out)
    for(const enemy of Object.keys(spec.bench)){
      assert.ok(!enemies.includes(enemy))
      enemies.push(enemy)
    }
    for(const row of parsed[ids[0]])if(row.seat===0){
      assert.ok(!starts.has(row.seed))
      starts.add(row.seed)
    }
    for(const id of ids)games[id].push(...parsed[id])
    trace.push([key,out.hash,digest(out.records)])
    jobs+=out.usage.jobs;ticks+=out.usage.ticks
  }
  const a=ids.map(id=>{
    const scores=new Map(enemies.map(k=>[k,[]]))
    for(const g of games[id])scores.get(g.enemy).push((1+g.result)/2)
    return enemies.map(k=>{
      const row=scores.get(k)
      assert.equal(row.length,first.n*2*first.conditions.length)
      return mean(row)
    })
  })
  const policies=Object.fromEntries(ids.map(id=>[id,digest(first.players[id])]))
  const rivals=Object.fromEntries(keys.flatMap(k=>Object.entries(panels[k].bench).map(([id,w])=>[id,digest(w)])))
  return {ids,enemies,games,policies,rivals,trace,jobs,ticks,a}
}

export function train(id,load=raw){
  assert.ok(Object.hasOwn(families,id))
  const {fit}=families[id]
  const {ids,enemies,policies,rivals,trace,jobs,ticks,a}=assemble(fit,load)
  assert.deepEqual(ids,enemies)
  assert.deepEqual(policies,rivals)
  // The reverse match uses fresh starts for the other column. Equal
  // weighting only makes sense when the two seats have identical timing.
  for(const key of fit)assert.deepEqual(panels[key].conditions,['arena','near','burst'])
  const matrix=symmetric(a),means=matrix.map(mean)
  const best=means.indexOf(Math.max(...means))
  const game=doubleOracle(matrix)
  const optimum=minimax(matrix)
  assert.ok(Math.abs(optimum.value-.5)<1e-7&&Math.abs(game.value-.5)<1e-7)
  const blend=minimax(soften(matrix,.65))
  const strategies={
    Press:unit(ids.length,ids.indexOf('Press')),BestAverage:unit(ids.length,best),
    Uniform:ids.map(()=>1/ids.length),Nash:game.p,Balanced:blend.p
  }
  const training=Object.fromEntries(Object.entries(strategies).map(([k,p])=>[k,evaluate(matrix,p)]))
  return {version:1,id,ids,policies,trace,jobs,ticks,matrix,game,blend,strategies,training}
}

// A complete policy can be sampled before a game. For
// evaluation integrate out that random draw, using all results from a
// matched start, rather than adding noise by sampling just one outcome.
export function compare(games,ids,p,q,draws=4000){
  const groups=new Map(),rows=games[ids[0]]
  assert.ok(Number.isInteger(draws)&&draws>0&&draws<=10000)
  assert.ok(p.length===ids.length&&q.length===ids.length)
  for(const weights of [p,q])assert.ok(weights.every(w=>w>=0)&&Math.abs(weights.reduce((a,b)=>a+b,0)-1)<1e-8)
  const seen=new Set()
  let wins=0,losses=0
  for(let j=0;j<rows.length;j+=2){
    const {seed,enemy,condition}=rows[j],key=enemy+'/'+condition
    assert.ok(!seen.has(seed))
    seen.add(seed)
    let delta=0
    for(let seat=0;seat<2;seat++)for(const [i,id] of ids.entries()){
      const v=games[id][j+seat]
      assert.equal(games[id].length,rows.length)
      assert.ok(v.seed===seed&&v.enemy===enemy&&v.condition===condition&&v.seat===seat&&[-1,0,1].includes(v.result))
      if(v.result===1)wins+=p[i]
      if(v.result===-1)losses+=p[i]
      delta+=.25*(p[i]-q[i])*v.result
    }
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(delta)
  }
  const blocks=[...groups.values()],starts=seen.size
  const random=rng(2029560000),sample=[]
  for(let i=0;i<draws;i++){
    let sum=0
    for(const group of blocks)for(let j=0;j<group.length;j++)sum+=group[Math.floor(random()*group.length)]
    sample.push(sum/starts)
  }
  sample.sort((a,b)=>a-b)
  return {starts,wins:wins/rows.length,losses:losses/rows.length,
    delta:mean(blocks.flat()),lo:sample[Math.floor(.025*draws)],hi:sample[Math.floor(.975*draws)]}
}
export function testPolicy(id,key,model=raw(id+'-policy'),load=raw){
  const config=families[id]
  assert.ok(config?.tests.includes(key))
  assert.equal(digest(train(id,load)),digest(model))
  const names=key==='joined'?bins.map(q=>'next'+q):[key]
  const {a,jobs,ticks,games,policies,ids,enemies,trace}=assemble(names,load)
  assert.deepEqual(ids,model.ids)
  assert.deepEqual(policies,model.policies)
  const scores={}
  for(const [k,p] of Object.entries(model.strategies)){
    const e=evaluate(a,p)
    const v=compare(games,ids,p,model.strategies.Press)
    assert.ok(Math.abs(.5+.5*(v.wins-v.losses)-e.average)<1e-8)
    scores[k]={...e,...v,worst:enemies[e.scores.indexOf(e.lower)]}
  }
  return {id,key,policy:digest(model),trace,jobs,ticks,enemies,scores}
}

if(import.meta.main){
  const [op,id,...keys]=process.argv.slice(2)
  assert.ok(['fit','verify','report'].includes(op))
  const model=train(id)
  if(op==='fit'&&!existsSync(file(path(id+'-policy'))))save(path(id+'-policy'),model)
  assert.deepEqual(raw(id+'-policy'),model)
  for(const [k,p] of Object.entries(model.strategies)){
    const active=p.flatMap((v,i)=>v>1e-8?[model.ids[i]+' '+(v*100).toFixed(1)]:[])
    console.log(k,'worst',(100*model.training[k].lower).toFixed(2),active.join(', '))
  }
  for(const key of keys){
    const q=testPolicy(id,key,model)
    if(op==='fit'&&!existsSync(file(path(id+'-'+key))))save(path(id+'-'+key),q)
    if(op==='verify')assert.deepEqual(raw(id+'-'+key),q)
    for(const [k,{average,lower,worst,delta,lo,hi}] of Object.entries(q.scores))
      console.log(key,k,...[average,lower,delta,lo,hi].map(x=>(100*x).toFixed(2)),worst)
  }
}
