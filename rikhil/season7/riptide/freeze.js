// Only development starts are used here. The reference runs for panel 2
// and the candidate's evaluation logs are never read during selection.
import assert from 'node:assert/strict'
import {read,save} from '../../season6/common.js'
import {hash} from '../population/population.js'
import {rank} from '../jetty/search.js'
import {manifest} from './evaluate.js'
import {choices} from './pair.js'
import {Squall,options} from './screen.js'
import {patch} from './pressure.js'
import {variants} from './factory/screen.js'

const path='season7/riptide/'
const scratch=id=>read('runs/s7/riptide-'+id+'.json')
const files=['aim-screen','aim-check','builds','combine-mirror','combine-pressure','pair','pressure-Gale','pressure-Snow']
const collect=()=>Object.fromEntries(files.map(k=>[k,scratch(k)]))

export function review(log){
  assert.deepEqual(Object.keys(log),files)
  let games=0
  function readTable(table,n,actors,cap=1500){
    assert.equal(Object.keys(table).length,actors)
    return rank(Object.fromEntries(Object.entries(table).map(([name,rows])=>{
      assert.equal(rows.length,n)
      games+=n
      return [name,rows.map(([result,ticks,...hp])=>{
        assert.ok([-1,0,1].includes(result)&&Number.isInteger(ticks)&&ticks>0&&ticks<=cap)
        assert.ok(hp.length===2&&hp.every(Number.isFinite))
        return {result,hp}
      })]
    })))
  }
  const first=readTable(log['aim-screen'],24,8,1050)
  assert.deepEqual(Object.keys(log['aim-check']),['Beacon',...first.filter(r=>options[r.name]).slice(0,2).map(r=>r.name)])
  const aim=readTable(log['aim-check'],56,3)
  assert.equal(aim[0].name,'Guard')
  const stats=readTable(log.builds.records,40,7)
  const mirror=readTable(log['combine-mirror'],56,6)
  const pressure=readTable(log['combine-pressure'],48,2)
  assert.deepEqual(Object.keys(log.pair),Object.keys(choices))
  const pair=readTable(log.pair,80,4)
  function finalists(id){
    const {trials,screen,check}=log[id]
    const top=readTable(screen,24,7).filter(r=>trials[r.name]).slice(0,2)
    assert.deepEqual(Object.keys(check),['Squall',...top.map(r=>r.name)])
    return readTable(check,80,3)
  }
  const gale=finalists('pressure-Gale'),snow=finalists('pressure-Snow')
  assert.equal(games,2208)
  return {games,aim,stats,mirror,pressure,pair,gale,snow}
}

export function candidate(log){
  const {pair,snow}=review(log)
  const actor=structuredClone(Squall)
  actor.riptide={...choices[pair[0].name],
    stream:{catchup:1,fixed:7.8,motion:6,margin:8,danger:8},
    factory:variants.Echo}
  assert.equal(actor.vtrace.constant,21)
  assert.ok(!actor.vtrace.weights)
  const winner=snow[0]
  const baseline=snow.find(r=>r.name==='Squall')
  if(winner.score>=baseline.score+.05&&winner.l<baseline.l)
    return patch(actor,'Snow',log['pressure-Snow'].trials[winner.name])
  return actor
}
if(import.meta.main){
  const freeze=process.argv[2]==='publish',log=freeze?collect():read(path+'selection.json')
  const actor=candidate(log),lock=manifest('Riptide',actor)
  if(freeze){
    save(path+'selection.json',log)
    save(path+'lock.json',lock)
    save('models/riptide.json',actor)
  }else{
    assert.deepEqual(actor,read('models/riptide.json'))
    assert.deepEqual(lock,read(path+'lock.json'))
    if(process.argv[2]==='replay')assert.deepEqual(log,collect())
  }
  console.log('Development archive',hash(log))
  for(const [key,table] of Object.entries(review(log))){
    console.log(key)
    console.table(table)
  }
  console.log(actor.riptide,lock.player)
}
