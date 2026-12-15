// Compact public summaries. Raw evaluations and provisional weights stay under runs.
import {existsSync} from 'node:fs'
import {read,save,file} from '../season6/common.js'
import {types} from './builds.js'
export const get=name=>existsSync(file('runs/s7/'+name+'.json'))?read('runs/s7/'+name+'.json'):null
export function report(){
  const screen=get('screen'),round=get('round')
  const rows=round.rows.map(({a,b,w,l,d,condition,ticks,games})=>({a,b,w,l,d,condition,ticks,games}))
  const trials=screen.rows.map(({policy,name,w,l,d,ticks})=>({name,build:policy.build,w,l,d,ticks}))
  save('dashboard/s7-field.json',{round:rows,screen:trials,usage:[screen.usage,round.usage]})
}
export function status(){
  const jobs=['screen','round','valley','ridge','gale','rain','stone','light','surge','dusk',
    'first','trial-r','second','arm','visit1','baseline1','glass',
    'pioneer2','bolt2','breeze2','comet2','wing2','forge2','halo2','flare2',
    'north','west','south','east','wind','earth','ice','fire','ppoeval','away2','home2','curve','fit',
    'talon','frost','ember','grove','sun','ocean','snow','moon',
    'kite','curl','echo','wave','boltair','cliff','bloom','spire','third','away3','armor','shell',
    'escape','esc-away','cut','kite-away','team-test','ring-test','heavy','mix','voyage','duofit','elite','elite-away',
    'nebula','reef','crane','dawn','rainbow','mist','spruce','beech','drake','heron','striker-scale','striker-wide',
    'flock-mirror','flock-wall','flock-mixed','oracle-a','oracle-b','oracle-c','atlas00','atlas01','atlas02',
    'oracle-q','oracle-qt','oracle-qc','climb','climb-away','oracle-local','oracle-local-test','oracle-local-recheck',
    'oracle-mini','oracle-mini-test','flock-panel','student-local','student-followup','citadel-confirm','citadel-adaptive',
    ...Array.from({length:7},(_,i)=>'zenith'+i),
    ...['control','mlp','attention','gru','both','depth'].flatMap(a=>['echo-'+a,'ablate-'+a]),'ablate-pilot',
    'vtrace-confirm','vtrace-pilot','sight-confirm','sight-final','crush-confirm','role','synthesis',
    'sight-lanes','sight-main','student-scale','student-duel','crush-main','crush-lag','crush-stock',
    'citadel-shooters','citadel-mixed','citadel-swarm','citadel-escort','vtrace-plate','vtrace-crossfit',
    'vtrace-bolt','vtrace-runner','vtrace-crossbolt']
  const runs=[]
  for(const id of jobs){
    const r=get(id)
    if(!r)continue
    if(!Number.isSafeInteger(r.usage?.jobs)||!Number.isFinite(r.usage?.ticks))throw Error('Unknown run counters: '+id)
    runs.push({id,g:r.g??r.iter,classes:r.tanks?.map(t=>types[t].name),...r.usage})
  }
  const games=runs.reduce((s,r)=>s+r.jobs,0),ticks=runs.reduce((s,r)=>s+r.ticks,0)
  save('dashboard/s7-progress.json',{runs,games,ticks})
}
if(import.meta.main){report();status()}
