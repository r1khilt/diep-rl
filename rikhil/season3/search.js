// Enumerate decisions, then spend additional paired games on the finalists.
// Search seeds, finalist seeds and two evaluation panels are disjoint.
import { readFileSync, writeFileSync } from 'node:fs'
import { withPool } from '../duel/pool.js'
const load = n => JSON.parse(readFileSync('dashboard/'+n+'.json'))
const relay = load('relay'), legacy = load('penta')
const opening = process.argv.includes('--opening')
const programs = []
for(const harvest of ['relay','close','sweep','race'])
  for(const contact of ['engage','gather'])
    for(const travel of ['roam','follow'])
      programs.push({harvest,contact,travel})
if (opening) {
  const winner = load('search')
  const prior = winner.programs[winner.choice]
  programs.splice(1)
  for (const cap of [400,1000,2500]) programs.push({...prior,opening:cap})
}
const participant = i => i===0 ? relay : {...relay,compact:{...relay.compact,program:programs[i]}}
const report={programs,stages:[]}
const sum=(a,fn)=>a.reduce((s,x)=>s+fn(x),0)
function summarize(games) {
  const n=games.length
  const win=sum(games,g=>Number(g.result===1)), loss=sum(games,g=>Number(g.result===-1))
  const lead=sum(games,g=>Number(g.xp[0]>g.xp[1]))
  const first=sum(games,g=>Number((g.race[0]??Infinity)<(g.race[1]??Infinity)))
  const xp=sum(games,g=>g.xp[0]-g.xp[1])/n
  const utility=sum(games,g=>g.result+.55*Math.tanh((g.xp[0]-g.xp[1])/600))/n
  return {n,win,loss,draw:n-win-loss,lead,first,xp,utility}
}
function score(games) {
  const versus=['Legacy','Relay'].map(name=>summarize(games.filter(g=>g.opponent===name)))
  const overall=summarize(games)
  return {overall,versus,score:.5*overall.utility+.5*Math.min(...versus.map(v=>v.utility))}
}
await withPool(async play=>{
  async function stage(name, ids, seed, pairs, limit) {
    const jobs=[], meta=[]
    for(const id of ids) for(let i=0;i<pairs;i++) for(const seat of [0,1]) {
      const opts={seed:seed+i,side:7000,shapes:100}
      if(i%4>=2) Object.assign(opts,{inputTicks:1,viewTicks:1,jitterTicks:1})
      const opp=i%2 ? relay : legacy
      const agents=[participant(id),opp]
      if(seat) agents.reverse()
      jobs.push(['farm',opts,agents,limit,false,0,true])
      meta.push({id,seed:seed+i,seat,opponent:i%2?'Relay':'Legacy',delay:!!opts.inputTicks})
    }
    const games=(await play(jobs)).map(({players,farming,ticks},i)=>{
      if(meta[i].seat){players.reverse();farming.reverse()}
      return {...meta[i],ticks,result:Number(players[0].alive)-Number(players[1].alive),
        levels:players.map(p=>p.level),xp:farming.map(f=>f.polygonXP),race:farming.map(f=>f.first1000)}
    })
    const ranks=ids.map(id=>({id,...score(games.filter(g=>g.id===id))})).sort((a,b)=>b.score-a.score||a.id-b.id)
    report.stages.push({name,limit,ranks,games,ticks:sum(games,g=>g.ticks)})
    console.log(name,games.length,ranks.map(r=>[r.id,r.score.toFixed(2),r.overall.win,r.overall.loss,r.overall.first]))
    return ranks
  }
  let choice
  if (opening) {
    const compare=await stage('Openings',[0,1,2,3],58001,8,3000)
    choice=compare.find(r=>r.id!==0).id
  } else {
    const screen=await stage('Screen',programs.map((_,i)=>i),56001,4,1500)
    const finalists=[0,...screen.map(r=>r.id).filter(id=>id!==0).slice(0,4)]
    const select=await stage('Selection',finalists,57001,8,2500)
    choice=select.find(r=>r.id!==0).id
  }
  report.choice=choice
  const holdout=await stage('Holdout',[0,choice],opening?88001:87001,20,4500)
  const candidate=holdout.find(r=>r.id===choice),base=holdout.find(r=>r.id===0)
  report.promote=candidate.score>base.score && candidate.overall.win>base.overall.win &&
    candidate.overall.xp>base.overall.xp && candidate.versus.every((v,i)=>v.win-v.loss>=base.versus[i].win-base.versus[i].loss)
  writeFileSync(opening?'models/opening.json':'models/challenger.json',JSON.stringify(participant(choice),null,2))
  writeFileSync(opening?'dashboard/openings.json':'dashboard/search.json',JSON.stringify(report))
  if (!opening || report.promote) writeFileSync('dashboard/candidate.json',JSON.stringify(participant(report.promote?choice:0),null,2))
  console.log({choice,program:programs[choice],promote:report.promote})
})
