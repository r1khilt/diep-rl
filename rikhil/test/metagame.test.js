import test from 'node:test'
import assert from 'node:assert/strict'
import {rng} from '../sim/engine.js'
import {read} from '../season6/common.js'
import {digest} from '../season7/matched.js'
import {plan} from '../season7/polar/bench.js'
import {evaluate,minimax,doubleOracle,soften,symmetric} from '../season7/metagame/solve.js'
import {panels,pool,expanded,bins} from '../season7/metagame/recipe.js'
import {families,compare,train,testPolicy} from '../season7/metagame/fit.js'

const near=(x,y,eps=1e-7)=>assert.ok(Math.abs(x-y)<eps,x+' vs '+y)
test('Finite game certificates agree for mixed, dominated, tied and asymmetric policies',()=>{
  const games=[
    [[[1,0],[0,1]],.5],
    [[[.5,0,1],[1,.5,0],[0,1,.5]],.5],
    [[[.75,.25,1],[.75,.25,1],[.6,.1,.8]],.25],
    [[[0,0,0]],0],[[[1],[1]],1],
    [[[.9,.8],[.7,.1],[.6,.5]],.8],
    [[[1,0],[0,.5]],1/3]
  ]
  for(const [a,expected] of games)for(const result of [minimax(a),doubleOracle(a)]){
    const {p,q,value}=result
    near(value,expected)
    const {lower,upper}=evaluate(a,p,q)
    near(lower,expected);near(upper,expected)
  }
  const {p,q}=minimax(games[1][0])
  for(const w of [...p,...q])near(w,1/3)
  const {p:pair}=minimax(games.at(-1)[0])
  near(pair[0],1/3);near(pair[1],2/3)
  for(const bad of [[],[[]],[[1],[0,1]],[[NaN]],[[-.1]],[[1.01]]])assert.throws(()=>minimax(bad))
  assert.throws(()=>doubleOracle([[.5]],[1]))
  assert.throws(()=>evaluate([[.5]],[.5]))
  assert.throws(()=>soften([[.5]],2))
  assert.throws(()=>symmetric([[.4,.6]]))
})

test('Restricted best responses converge to the full linear program on discrete and continuous games',()=>{
  const draw=rng(2029561500)
  for(let k=0;k<100;k++){
    const n=2+Math.floor(draw()*20)
    const a=Array.from({length:n},()=>Array.from({length:n},()=>k%2?draw():Math.round(4*draw())/4))
    for(const b of [a,symmetric(a),soften(a,.65)]){
      const ref=minimax(b),d=doubleOracle(b)
      near(ref.value,d.value)
      assert.ok(d.gap<1e-7&&d.steps.length<=2*n)
      for(const [j,s] of d.steps.entries())if(j){
        const prev=d.steps[j-1]
        assert.ok(s.rows.length+s.cols.length>prev.rows.length+prev.cols.length)
      }
    }
    near(minimax(symmetric(a)).value,.5)
  }
})

test('Every training and follow-up comparison has independent starts and complete legal lineups',()=>{
  const seeds=new Set()
  assert.equal(Object.keys(pool).length,8)
  assert.equal(Object.keys(expanded).length,21)
  for(const [k,c] of Object.entries(panels)){
    const rows=plan(c)
    for(const r of rows)if(!r.seat){
      assert.ok(!seeds.has(r.seed)&&r.seed>=2029500000&&r.seed<2029560000,k)
      seeds.add(r.seed)
    }
    for(const [id,a] of Object.entries(c.players))assert.equal(digest(expanded[id]),digest(a))
  }
  for(const [id,v] of Object.entries(families)){
    const training=v.fit.flatMap(k=>Object.keys(panels[k].bench))
    assert.deepEqual(training,Object.keys(id==='full'?expanded:pool))
    assert.ok(v.tests.every(k=>!v.fit.includes(k)))
  }
  assert.deepEqual(bins.flatMap(k=>Object.keys(panels['next'+k].bench)),Object.keys(expanded))
})

test('Mixture estimates integrate policy randomness and keep both seats together',()=>{
  const make=(v,i)=>({result:v,seat:i%2,seed:10+(i>>1),condition:'arena',enemy:'Example'})
  const g={A:[1,0,1,0].map(make),B:[-1,1,1,-1].map(make)}
  const compareToB=()=>compare(g,['A','B'],[.75,.25],[0,1],100)
  const r=compareToB()
  assert.equal(r.starts,2)
  near(r.wins,.5);near(r.losses,.125)
  for(const k of ['delta','lo','hi'])near(r[k],.1875)
  g.B[2].seat=1
  assert.throws(compareToB)
})

test('The frozen pilot game solves without retest data and the retest does not inherit its guarantee',()=>{
  const fit=train('pilot',key=>{
    assert.equal(key,'fit')
    return read('season7/metagame/fit.json')
  })
  assert.deepEqual(fit,read('season7/metagame/pilot-policy.json'))
  assert.equal(fit.jobs,1152)
  assert.deepEqual(fit.strategies.Nash.map(v=>Math.round(22*v)),[0,0,5,0,0,4,13,0])
  near(fit.training.Nash.lower,.5)
  const repeat=testPolicy('pilot','repeat',fit)
  assert.deepEqual(repeat,read('season7/metagame/pilot-repeat.json'))
  assert.equal(repeat.jobs,1920)
  assert.ok(repeat.scores.Nash.hi<0&&repeat.scores.Nash.lower<repeat.scores.Press.lower)
  assert.equal(repeat.scores.Nash.worst,'Five')
  assert.ok(repeat.scores.BestAverage.average>repeat.scores.Press.average)
  fit.strategies.Nash.reverse()
  assert.throws(()=>testPolicy('pilot','repeat',fit))
})
