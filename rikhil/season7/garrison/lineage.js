// Recover the complete evolutionary lineage using sufficient statistics.
// The original checkpoint contains aggregates, not individual training games.
import assert from 'node:assert/strict'
import {rng} from '../../sim/engine.js'
import {build} from '../builds.js'
import {formation} from '../formation/index.js'
import {cohort,genetics} from '../formation/evolve.js'

export const home=['standard','sampled','burst']
export const training=['Kestrel','Bolt','Snow','Forge','Gale','Citadel','Ram']
export const benchmark=['Kestrel','Breach','Sparrow','Maple','Atlas','Snare','Pulse']
export const config={seed:881000000,generations:48,width:56,sizes:[20,36],conditions:home}
const {seed,generations,width,sizes}=config
const near=(a,b)=>assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-12,'Inconsistent training statistic')
// Box-Muller sampling uses Math.cos and Math.log. Their last few bits
// can differ across V8 platforms. Compare persisted identities exactly and
// allow only negligible error when regenerating continuous parameters.
export function sameLineage(a,b){
  if(typeof a==='number')return near(a,b)
  if(!a||typeof a!=='object')return assert.equal(a,b)
  assert.equal(Array.isArray(a),Array.isArray(b))
  assert.deepEqual(Object.keys(a),Object.keys(b))
  for(const key of Object.keys(a))sameLineage(a[key],b[key])
}
const legal=n=>Number.isInteger(n)&&n>=0
function panel(draw,gen,stage){
  const extras=training.slice(1),offset=Math.floor(draw()*extras.length)
  const jobs=[]
  for(let i=0;i<sizes[stage];i++){
    const condition=home[(gen*2+stage*3+i)%home.length]
    const enemy=i%3===0?'Kestrel':extras[(offset+i-Math.floor(i/3))%extras.length]
    for(const seat of [0,1])jobs.push({condition,enemy,seed:seed+20000*gen+stage*10000+i,seat,limit:stage?1250:740})
  }
  return jobs
}
export function packTraining(raw){
  assert.equal(raw.history.length,generations)
  for(const k of Object.keys(config))assert.deepEqual(raw[k],config[k])
  assert.deepEqual(Object.keys(raw.roster),training)
  const draw=rng(seed)
  return raw.history.map((h,gen)=>{
    assert.equal(h.gen,gen)
    return [h.ranks,h.results].map((list,stage)=>{
      const jobs=panel(draw,gen,stage)
      assert.deepEqual(stage?h.finalJobs:h.jobs,jobs)
      const n=jobs.filter(g=>g.enemy==='Kestrel').length
      return list.map(r=>{
        const {i,w,d,timeouts,ticks,counter,fitness,field,points,games}=r
        assert.equal(games,jobs.length)
        assert.equal(r.l,games-w-d)
        near(points,(w+.5*d)/games)
        near(r.home,points);near(r.away,points);near(r.sec,ticks/games/25)
        near(field,(games*points-counter*n)/(games-n))
        near(counter*2*n,Math.round(counter*2*n))
        if(stage)near(r.combined,.72*fitness+.28*h.ranks.find(q=>q.i===i).fitness)
        const base=.38*points+.22*counter+.22*field+.18*points
        // Sum of signed lengths recovered from the signed speed bonus.
        const signed=(w-r.l-(fitness-base)*games/.025)*jobs[0].limit
        assert.ok(Math.abs(signed-Math.round(signed))<1e-6)
        return [i,w,d,timeouts,ticks,Math.round(counter*2*n),Math.round(signed)]
      })
    })
  })
}

function unpack(list,jobs,ids,previous){
  const games=jobs.length,n=jobs.filter(g=>g.enemy==='Kestrel').length,cap=jobs[0].limit
  assert.equal(list.length,ids.size)
  let last=Infinity
  return list.map(entry=>{
    assert.equal(entry.length,7)
    const [i,w,d,timeouts,ticks,credit,signed]=entry,l=games-w-d
    assert.ok(ids.delete(i)&&[w,l,d,timeouts,ticks,credit].every(legal)&&Number.isInteger(signed))
    assert.ok(timeouts<=d&&ticks<=games*cap&&ticks>=timeouts*cap+games-timeouts)
    assert.ok(signed>=w-l*cap&&signed<=w*cap-l&&Math.abs(signed)<=ticks-timeouts*cap)
    const points=(w+.5*d)/games,counter=credit/(2*n),field=(2*w+d-credit)/(2*(games-n))
    assert.ok(counter<=1&&field>=0&&field<=1)
    const fitness=.38*points+.22*counter+.22*field+.18*points+.025*(w-l-signed/cap)/games
    const score=previous ? .72*fitness+.28*previous.find(r=>r.i===i).fitness : fitness
    // Preserve stored tie order when reconstructing a floating-point sum.
    assert.ok(score<=last+1e-12,'Invalid rank order')
    last=score
    return {i,fitness,counter,field,ticks,games}
  })
}
export function lineage(history,raw){
  assert.equal(history.length,generations)
  const initial=cohort(),draw=rng(seed),mutate=genetics(seed+1)
  const archive=[]
  let elite=[],jobs=0,ticks=0,finalists=0
  for(const [gen,stages] of history.entries()){
    assert.equal(stages.length,2)
    const population=gen?[...elite]:[...initial]
    while(population.length<width)population.push(mutate(gen?elite:initial,1-.48*gen/generations))
    for(const p of population)assert.deepEqual(p.build,build(52,p.build.stats))
    const first=unpack(stages[0],panel(draw,gen,0),new Set(population.keys()))
    const best=(list,key)=>list.reduce((a,b)=>b[key]>a[key]?b:a).i
    const picks=new Set(first.slice(0,Math.ceil(width/5)).map(r=>r.i))
    picks.add(0).add(best(first,'counter')).add(best(first,'field'))
    const final=unpack(stages[1],panel(draw,gen,1),picks,first)
    const keep=new Set(final.slice(0,Math.ceil(width/10)).map(r=>r.i))
    keep.add(best(final,'counter'))
    elite=[...keep].map(i=>population[i])
    archive.push(elite[0])
    finalists+=final.length
    for(const r of [...first,...final]){jobs+=r.games;ticks+=r.ticks}
  }
  if(raw){
    assert.equal(raw.usage.jobs,jobs);assert.equal(raw.usage.ticks,ticks)
    sameLineage(archive,raw.archive);sameLineage(elite,raw.elite)
  }
  const pool=raw?.elite??elite,champions=raw?.archive??archive
  const players={Aim:formation(undefined,{steer:false}),Champion:pool[0]}
  const seen=new Set(Object.values(players).map(p=>JSON.stringify(p)))
  for(const [i,p] of [...pool.slice(1),...champions.toReversed()].entries()){
    if(seen.has(JSON.stringify(p)))continue
    players['Alt'+i]=p
    seen.add(JSON.stringify(p))
    if(seen.size===6)break
  }
  return {jobs,ticks,screened:width*generations,finalists,players}
}
