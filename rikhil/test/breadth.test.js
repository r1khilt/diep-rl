import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {checkCell,roster,unpack,input,validateInputs} from '../season7/breadth/audit.js'
import {report,interval,sensitivity} from '../season7/breadth/report.js'

const read=name=>JSON.parse(readFileSync(new URL('../season7/breadth/'+name+'.json',import.meta.url)))
const source=read('paired'),published=read('results')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10)

test('Recipes independently reproduce both archived hashes and legal coverage counts',()=>{
  const a=input(source,'Kestrel'),b=input(source,'Rook')
  for(const [name,x] of [['field-in',a],['fieldref-in',b]]){
    assert.equal(createHash('sha256').update(JSON.stringify(x)).digest('hex'),source.sha256[name])
  }
  const grouped=Object.groupBy(Object.values(a.bench),v=>v.build.tank)
  assert.equal(Object.keys(grouped).length,48)
  assert.equal(Object.values(grouped).filter(g=>g.length===5).length,45)
  assert.deepEqual(Object.keys(grouped).filter(k=>grouped[k].length===1),['36','38','51'])
  for(const choices of Object.values(grouped)){
    assert.equal(new Set(choices.map(q=>q.build.stats.join())).size,choices.length)
    for(const q of choices)assert.equal(q.build.stats.reduce((a,b)=>a+b,0),33)
  }
  assert.equal(Object.values(roster()).filter(q=>q.pilot.gap===175).length,45)
  b.bench.Tank_0.build.stats[0]--
  assert.throws(()=>validateInputs(a,b))
})

test('Game checks reject seed drift, swapped seats, misreported results, early timeouts and bad totals',()=>{
  const rows=Array.from({length:32},(_,i)=>({seed:68520000+(i>>1),seat:i%2,condition:'lag',
    hp:[100,0],hurt:[10,178],result:1,ticks:80,timeout:false}))
  const cell={rows,id:'Rook',enemy:'Tank_0',m:'lag',games:32,w:32,l:0,d:0,ticks:2560,timeouts:0,points:1,sec:3.2}
  const check=c=>checkCell(c,'Rook','Tank_0',2)
  assert.equal(check(cell).length,32)
  for(const patch of [{seat:1},{seed:68520001},{result:-1},{timeout:true,hp:[1,1],result:0},{condition:'open'}]){
    const copy=structuredClone(cell)
    Object.assign(copy.rows[0],patch)
    assert.throws(()=>check(copy))
  }
  assert.throws(()=>check({...cell,ticks:2559}))
  assert.throws(()=>check({...cell,rows:rows.slice(1)}))
})

test('Independent byte census verifies headline scores and all 36,480 transitions',()=>{
  const data=gunzipSync(Buffer.from(source.data,'base64'))
  assert.equal(data.length,36480)
  const transition=Array.from({length:3},()=>[0,0,0])
  const points=[0,.5,1,.5],index=[2,1,0,1]
  let delta=0,target=0,changes=0
  const keys=Object.keys(roster())
  const chosen=/^(Trapper|Overtrapper|Tri-Trapper|AutoTrapper|Battleship|Rocketeer)_/
  for(const [i,packed] of data.entries()){
    const k=packed%4,r=Math.floor(packed/4)
    transition[index[r]][index[k]]++
    delta+=points[k]-points[r]
    if(chosen.test(keys[Math.floor(i/32)%228]))target+=points[k]-points[r]
    else if(points[k]!==points[r])changes++
  }
  assert.deepEqual(transition,[[34673,1,8],[180,138,0],[1317,0,163]])
  assert.equal(delta,1398.5)
  assert.equal(target,1393)
  assert.equal(changes,7)
  assert.deepEqual(transition,published.comparison.all.matrix)
  near(published.comparison.remaining.delta,5.5/31680)
})

test('Bootstrap holds strata fixed and the rare-event sensitivity counts whole starts',()=>{
  const blocks=new Map([['a',[[2,-1,3,4],[2,-1,3,4]]],['b',[[-1,1,0,4],[-1,1,0,4]]]])
  assert.deepEqual(interval(blocks,200).points,{mean:.125,lo:.125,hi:.125})
  assert.equal(sensitivity(blocks).nonzeroStarts,4)
  const small=new Map([['x',[1,1,2,2,-.5,0].map(x=>[x,0,0,1])]])
  assert.deepEqual(sensitivity(small),{nonzeroStarts:5,signFlipTail:.125})
  assert.equal(published.comparison.remaining.nonzeroStarts,5)
})

test('The published report regenerates without raw files and detects corrupt inputs',()=>{
  assert.deepEqual(report(source),published)
  const classes=Object.values(published.classes)
  for(const id of ['Kestrel','Rook']){
    near(classes.reduce((s,q)=>s+q[id].points,0)/48,published.equalClass[id])
  }
  assert.throws(()=>unpack({...source,digest:'bad'}))
  const corrupt=structuredClone(source)
  corrupt.players.Kestrel.transfer.after++
  assert.throws(()=>unpack(corrupt))
})
