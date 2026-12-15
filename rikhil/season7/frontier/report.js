import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {unpack,families,variants} from './panel.js'
import {bootstrap,compare,standing,intervals} from './inference.js'
import {population} from './population.js'

export function evaluate(input,reference='Kestrel',reps=4000,mixReps=300){
  const p=unpack(input),f=families(p)
  const ref=f.canonical[p.ids.indexOf(reference)]
  assert.ok(ref!==undefined,'Missing reference')
  const boot=bootstrap(p.n,p.seed,reps),panels={},contrasts=[]
  for(const [v,label] of [...variants,'combined'].entries()){
    const standings={},paired={}
    for(const i of f.unique){
      const id=p.ids[i]
      standings[id]=standing(p,f,v,i,boot)
      if(i===ref)continue
      const q=compare(p,f,v,i,ref,boot)
      paired[id]=q
      contrasts.push(q)
    }
    const leaders={}
    for(const metric of ['league','classes','balanced','clusterBalanced']){
      const top=Math.max(...Object.values(standings).map(q=>q[metric].mean))
      leaders[metric]=Object.keys(standings).filter(id=>standings[id][metric].mean>=top-1e-12)
    }
    panels[label]={leaders,standings,paired,population:population(p,f,v,mixReps)}
  }
  const critical=boot.critical()
  intervals(contrasts,critical)
  return {reference:p.ids[ref],seed:p.seed,starts:p.n,players:p.ids.length,distinct:f.unique.length,
    aliases:f.aliases,clusters:f.clusters,cut:f.cut,resamples:reps,simultaneousCritical:critical,panels}
}

export const bundled=()=>JSON.parse(readFileSync(new URL('../../dashboard/s7-checks.json',import.meta.url)))
if(import.meta.main){
  const [source='-',ref='Kestrel',flag]=process.argv.slice(2)
  const input=source==='-'?bundled():JSON.parse(readFileSync(source,'utf8'))
  const report=evaluate(input,ref)
  if(flag==='--json')console.log(JSON.stringify(report))
  else{
    console.log('Reference',report.reference,'starts',report.starts,'aliases',report.aliases,'clusters',report.clusters)
    for(const [id,p] of Object.entries(report.panels)){
      console.log(id,p.leaders,'mixture',p.population.mix,'cross-fitted reply',p.population.crossfit.fixedReply)
      console.table(Object.entries(p.standings).map(([name,q])=>({name,
        league:q.league.mean,classes:q.classes.mean,balanced:q.balanced.mean,clustered:q.clusterBalanced.mean,
        paired:p.paired[name]?.balanced.delta.mean,risk:q.risk})).sort((a,b)=>b.balanced-a.balanced))
    }
  }
  if(flag==='--save'){
    assert.equal(source,'-')
    assert.equal(ref,'Kestrel')
    writeFileSync(new URL('./results.json',import.meta.url),JSON.stringify(report))
  }
}
