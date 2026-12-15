// Independent parallel islands. Each lineage keeps a frozen ancestor and two
// live challengers. Only the training opponent pool can migrate between epochs.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {withBank,trainingFeeds,handicaps} from './transport.js'
import {withPool} from '../../season4/pool.js'
import {read,save} from '../../season6/common.js'
import {rng} from '../../sim/engine.js'
import {job,summarize,hp} from '../league.js'
import {digest} from '../matched.js'
import {interval} from '../stats.js'
import {mutate,pick} from './mutate.js'

export const conditions=['standard','arena','open','physics','lag','arrival']
export function validate(c,part){
  assert.equal(c.version,1)
  assert.equal(c.bank.lines.length,48)
  assert.ok(Number.isSafeInteger(part)&&part>=0&&part<16)
  assert.ok(Number.isSafeInteger(c.seed)&&c.seed>=1050000000&&c.seed+1000000<=1140000000)
  const {rounds,width,screen,keep,recheck,confirm,limit,cap,seconds}=c
  assert.ok([rounds,width,screen,keep,recheck,confirm,limit,cap,seconds].every(x=>Number.isSafeInteger(x)&&x>0))
  assert.ok(keep>=2&&keep<=width&&width<=100&&cap<=1500&&limit<=cap&&seconds<=3300)
  assert.ok(rounds*(screen+recheck)<16000&&confirm<=3000)
  assert.equal(new Set(c.bank.lines.map(g=>g.id)).size,48)
  assert.ok(c.bank.archive.length&&c.bank.threats.length)
  for(const {actor} of c.bank.lines)assert.ok(actor.build&&!actor.booster)
  return [part,part+16,part+32]
}

export function groups(bank){
  const entries=[...bank.lines.map(({id,actor})=>[id,actor]),...Object.entries(bank.anchors)]
  for(const k of ['archive','threats'])for(const [i,w] of bank[k].entries())entries.push([k+i,w])
  const rivals=Object.fromEntries(entries)
  assert.equal(Object.keys(rivals).length,entries.length)
  const expanded=Object.hasOwn(bank.anchors,'Lumen')
  const recent=expanded?['Vortex','Halo','Strand','Tortoise','Auriga','Lumen','Breakwater','Direct','Flank','School','Haven2']:[]
  const modern=Object.hasOwn(bank.anchors,'HeliosPress')
  if(modern){
    assert.ok(expanded)
    recent.unshift('HeliosPress','HeliosMonte','HeliosFive','Zenith','Juno','Corona','AzimuthLinear','Azimuth')
  }
  for(const k of recent)assert.ok(Object.hasOwn(bank.anchors,k))
  const feeds=expanded?[...conditions,...trainingFeeds,...modern?handicaps:[]]:conditions
  const field={},champions=['Tidal','Squall','Tempest','Flow','Helm',
      ...['Beacon','Forecast','Safe','Still','Flip','Intercept','Current','Meridian','Windrose','Haven2','Plain0','Kitehawk','School'].filter(k=>Object.hasOwn(bank.anchors,k))],
    league=entries.filter(([k])=>k.startsWith('League-')||k.startsWith('threats')).map(([k])=>k)
  for(const [id,p] of entries)(field[p.build.tank]??=[]).push(id)
  return {rivals,classes:Object.values(field),field,champions,league,ids:Object.keys(rivals),feeds,recent}
}

function weighted(draw,ids,weights){
  let q=draw()*weights.reduce((a,b)=>a+b,0)
  for(const [k,id] of ids.entries())if((q-=weights[k])<0)return id
  return ids.at(-1)
}
export function opponent(line,group,draw,ratings){
  const {classes,field,champions,league,ids}=group
  const uniform=()=>pick(draw,pick(draw,classes))
  // Always retain broad class coverage. Prioritize opponents that beat this
  // lineage recently while leaving a floor for opponents it already beats.
  if(draw()<.20)return uniform()
  if(draw()<.35){
    const pool=ids.filter(key=>key!==line.id)
    return weighted(draw,pool,pool.map(key=>.08+(1-(ratings[key]??.5))**2))
  }
  if(line.role==='Champion hunter')return pick(draw,group.recent.length&&draw()<.65?group.recent:champions)
  if(line.role==='League hunter')return pick(draw,league)
  if(line.role==='Class specialist'){
    const peers=field[line.actor.build.tank].filter(id=>id!==line.id)
    if(peers.length)return pick(draw,peers)
  }
  return uniform()
}
function layout(line,group,draw,ratings,seed,n){
  return Array.from({length:n},(_,j)=>({enemy:opponent(line,group,draw,ratings),seed:seed+j,
    condition:pick(draw,group.feeds)}))
}
export function grade(actor,games,plan,group,shape){
  assert.equal(games.length,plan.length*2)
  let delta=0
  for(const [i,g] of games.entries()){
    const row=plan[i>>1]
    assert.equal(g.seat,i%2)
    assert.equal(g.seed,row.seed)
    assert.equal(g.condition,row.condition)
    delta+=g.hp[0]/hp(actor)-g.hp[1]/hp(group.rivals[row.enemy])
  }
  const record=summarize(games)
  return {...record,fitness:record.points+shape*delta/games.length}
}
async function rank(play,pool,plan,group,limit,shape){
  const tasks=pool.flatMap(actor=>plan.flatMap(({enemy,seed,condition})=>
    [0,1].map(seat=>job(actor,group.rivals[enemy],seed,seat,condition,limit))))
  const list=await play(tasks),n=2*plan.length
  assert.equal(list.length,pool.length*n)
  return pool.map((actor,i)=>{
    const games=list.slice(i*n,(i+1)*n)
    return {actor,slot:i,games,score:grade(actor,games,plan,group,shape)}
  }).sort((a,b)=>b.score.fitness-a.score.fitness||a.score.l-b.score.l||a.slot-b.slot)
}
function population(state,c,draw,k){
  const pool=[...state.parents],seen=new Set(pool.map(digest))
  const scale=1.25-.83*k/c.rounds
  let tries=0
  while(pool.length<c.width){
    assert.ok(++tries<100*c.width,'Insufficient distinct mutations')
    const parent=draw()<.1?state.line.actor:pick(draw,state.parents)
    const variant=mutate(parent,draw,scale*(.75+.6*draw())),hash=digest(variant)
    if(!seen.has(hash)){seen.add(hash);pool.push(variant)}
  }
  return pool
}
function planCheck(line,group,seed,n){
  // Independent, equal opponents for the fixed parent and selected challenger.
  // Draw these without any current ratings. No subsequent mutation sees a score.
  const draw=rng(seed^0x42a1ab4d)
  return layout(line,group,draw,{},seed,n)
}
export function total(c){
  return 3*(2*c.rounds*(c.screen*c.width+c.recheck*c.keep)+4*c.confirm)
}

export async function train(name,c,part,workers=14,write=save){
  assert.match(name,/^cohort-[a-z0-9-]+$/)
  const slots=validate(c,part),group=groups(c.bank),source=digest(c),started=performance.now()
  const states=slots.map(index=>{
    const line=c.bank.lines[index],seed=c.seed+index*20000
    return {index,line,seed,draw:rng(seed^0x2198acfe),parents:[line.actor],ratings:{},history:[]}
  })
  const path='runs/s7/'+name+'.json'
  const budget=Math.min(c.seconds,Number(process.env.S7_SECONDS||c.seconds))*1000
  const stop=()=>{if(existsSync('runs/s7/STOP'))throw Error('Training stopped')}
  const runPool=group.recent.length?withBank:withPool
  return runPool(async(play,usage)=>{
    const savePoint=phase=>write(path,{epoch:c.epoch,source,part,phase,usage,lines:states.map(s=>({
      index:s.index,id:s.line.id,actor:s.parents[0],ratings:s.ratings,history:s.history,check:s.check}))})
    for(let k=0;k<c.rounds;k++){
      stop()
      for(const state of states){
        const {line,draw,ratings}=state,offset=state.seed+k*(c.screen+c.recheck)
        const shortlist=layout(line,group,draw,ratings,offset,c.screen)
        const extra=layout(line,group,draw,ratings,offset+c.screen,c.recheck)
        const proposal=population(state,c,draw,k),shaping=.095*(1-k/c.rounds)
        const shallow=await rank(play,proposal,shortlist,group,c.limit,shaping)
        const picks=[proposal[0],...shallow.filter(r=>r.slot!==0).slice(0,c.keep-1).map(r=>r.actor)]
        const deep=await rank(play,picks,extra,group,c.cap,shaping*.33)
        const best=deep[0],before=deep.find(r=>r.slot===0)
        state.parents=deep.slice(0,2).map(q=>q.actor)
        for(const [j,{enemy}] of extra.entries()){
          const g=best.games.slice(2*j,2*j+2)
          ratings[enemy]=.69*(ratings[enemy]??.5)+.31*summarize(g).points
        }
        state.history.push({parent:before.score.points,score:best.score.points,
          hash:digest(best.actor),accepted:best.slot!==0,pressure:extra.map(row=>row.enemy)})
      }
      console.log(k+1,usage.jobs,usage.ticks,Math.round(usage.ms),...states.map(s=>s.history.at(-1).score.toFixed(3)))
      savePoint('training')
      if(performance.now()-started>=budget)break
    }
    for(const state of states){
      stop()
      const {line,parents,seed}=state
      const fresh=planCheck(line,group,seed+16000,c.confirm)
      const checked=await rank(play,[line.actor,parents[0]],fresh,group,c.cap,0)
      const rows=checked.sort((a,b)=>a.slot-b.slot).map(q=>q.games.map(({seat,condition,seed,result,ticks,timeout},j)=>
        ({seed,seat,condition,result,ticks,timeout,enemy:fresh[j>>1].enemy})))
      state.check={records:rows.map(list=>list.map(g=>g.result)),base:summarize(rows[0]),trained:summarize(rows[1]),
        delta:interval(rows[1],rows[0],4000,seed)}
    }
    assert.ok(usage.jobs<=total(c))
    savePoint('complete')
    console.log('complete',usage.jobs,usage.ticks,Math.round(usage.ms))
  },workers,group.rivals)
}
export {planCheck}
if(import.meta.main){
  const [name,path,part]=process.argv.slice(2)
  await train(name,read(path),Number(part),Number(process.env.S4_MAX_WORKERS||2))
}
