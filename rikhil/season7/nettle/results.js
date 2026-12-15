import assert from 'node:assert/strict'
import {read,save,count} from '../../season6/common.js'
import {Rook,Nettle,Kestrel,challenge,raid,modes} from './recipe.js'
import {interval} from '../stats.js'
import {classes,fastClasses} from '../away.js'
import {types} from '../builds.js'

export function summarizeTrap(run){
  const {seed,n,limit,rows}=run
  assert.deepEqual([seed,n,limit],[68400000,12,1500])
  const enemies=Object.keys({...challenge(),...raid()})
  const results={},games={}
  for(const id of ['Rook','Nettle','Kestrel']){
    const records=rows.filter(r=>r.id===id)
    assert.equal(records.length,modes.length*enemies.length)
    const sample=[]
    for(const [i,cell] of records.entries()){
      const j=Math.floor(i/enemies.length)
      assert.equal(cell.enemy,enemies[i%enemies.length])
      assert.equal(cell.m,modes[j])
      assert.equal(cell.rows.length,n*2)
      for(const [k,g] of cell.rows.entries()){
        assert.equal(g.seed,seed+10000*j+(k>>1))
        assert.equal(g.seat,k%2)
        assert.equal(g.condition,modes[j])
        sample.push({...g,enemy:cell.enemy})
      }
    }
    games[id]=sample
    const {w,l,d}=count(sample)
    results[id]={w,l,d,score:interval(sample),change:interval(sample,games.Rook),outcomes:sample.map(r=>r.result)}
  }
  return {seed,n,limit,modes,enemies,results}
}

export function summarizeAway(run){
  const {seed,per,versus,bothSeats,delay,settle,rows}=run
  assert.deepEqual([seed,per,versus,bothSeats,delay,settle],[76000000,48,128,true,2,false])
  const results={}
  const builds=classes.flatMap(t=>fastClasses.includes(t)?[[t,false],[t,true]]:[[t,false]])
  const first=rows.filter(g=>g.id==='Rook')
  for(const id of ['Rook','Kestrel']){
    const all=rows.filter(g=>g.id===id)
    assert.equal(all.length,per*builds.length+2*versus)
    const panel=all.filter(g=>g.mode==='script')
    assert.equal(panel.length,per*builds.length)
    const exceptions=[]
    for(const [i,g] of all.entries()){
      const home=first[i]
      assert.ok([-1,0,1].includes(g.result))
      assert.equal(g.delay,2)
      assert.equal(g.settle,false)
      for(const k of ['side','enemy','fast','seed','mode'])assert.equal(g[k],home[k])
      if(i<panel.length){
        const [tank,fast]=builds[i%builds.length]
        assert.equal(g.mode,'script')
        assert.equal(g.enemy,tank)
        assert.equal(g.fast,fast)
        assert.equal(g.seed,seed+tank*2000+1000*Number(fast)+Math.floor(i/builds.length))
      }else{
        const j=i-panel.length
        assert.equal(g.mode,j%2?'reverse':'final')
        assert.equal(g.seed,seed+150000+Math.floor(j/2))
      }
      if(g.result!==1)exceptions.push({seed:g.seed,opponent:types[g.enemy]?.name??'Booster',fast:g.fast,result:g.result,ticks:g.ticks})
    }
    const by=classes.map(t=>({name:types[t].name,...count(panel.filter(g=>g.enemy===t))}))
    const mean=by.reduce((s,c)=>s+c.w/c.games,0)/by.length
    const boosters=['final','reverse'].map(m=>count(all.filter(r=>r.mode===m)))
    results[id]={total:count(panel),mean,by,boosters,exceptions}
  }
  return {seed,per,versus,delay,results}
}

if(import.meta.main){
  assert.deepEqual(read('runs/s7/thorns-in.json'),{players:{Rook,Nettle,Kestrel},bench:{...challenge(),...raid()},modes,detail:true})
  assert.deepEqual(read('runs/s7/kestrel-away-in.json').roster,{Rook,Kestrel})
  const traps=summarizeTrap(read('runs/s7/thorns.json'))
  const away=summarizeAway(read('runs/s7/kestrel-away.json'))
  save('dashboard/s7-kestrel.json',{traps,away})
  console.log(traps.results.Kestrel.change,away.results.Kestrel.total)
}
