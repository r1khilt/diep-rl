const $=id=>document.getElementById(id)
const num=n=>Math.round(n).toLocaleString('en-US')
const pct=x=>Math.round(x*100)+'%'
const get=async name=>{
  const res=await fetch(name+'.json',{cache:'no-store'})
  if(!res.ok) throw Error(name+' unavailable')
  return res.json()
}
function sum(rows){
  const w=rows.reduce((s,g)=>s+(g.w??Number(g.result>0)),0)
  const l=rows.reduce((s,g)=>s+(g.l??Number(g.result<0)),0)
  const n=rows.reduce((s,g)=>s+(g.games??1),0)
  return {w,l,d:n-w-l,n,score:n?.5+(w-l)/2/n:0}
}
const row=(values,tag='td')=>'<tr>'+values.map(v=>'<'+tag+'>'+v+'</'+tag+'>').join('')+'</tr>'
let history=[],goal,previous=0,reviewAt=0,review=null
const pilot=await get('s6-pilot')
$('pilot').innerHTML=row(['Pilot','W','L','D'],'th')+['Direct','Prior','Rush','Orbit'].map((k,i)=>{
  const v=sum(pilot.filter(g=>g.model===k))
  return row([['Fixed aim','Timed aim','Rush','Circle'][i],v.w,v.l,v.d])
}).join('')
function grid(){
  const end=$('group').value==='latest'?history.length:(Number($('group').value)+1)*6
  const recent=history.slice(Math.max(0,end-6),end)
  const heads=['Vanguard','Challenger','Self','Orbit','Archive']
  const matrix=$('grid')
  matrix.style.gridTemplateColumns='39px repeat(5,1fr)'
  matrix.innerHTML='<span></span>'+['Van','Cap / C','Self','Orbit','Past'].map(s=>'<span>'+s+'</span>').join('')
  recent.forEach(({rivals,gen})=>{
    matrix.insertAdjacentHTML('beforeend','<span>G'+gen+'</span>')
    const groups=[rivals.filter(r=>r.opponent==='Vanguard'),[rivals[1]],[rivals[3]],[rivals[4]],[rivals[5]]]
    groups.forEach((items,j)=>{
      const a=sum(items),b=document.createElement('button')
      b.textContent=pct(a.score)
      b.style.background=a.score>=.5?'hsl(154 50% '+(92-(a.score-.5)*68)+'%)':'hsl(15 90% '+(74+a.score*39)+'%)'
      const label='G'+gen+' vs '+items[0].opponent+' · '+items.map(r=>r.condition).join(' + ')+' · '+a.w+'W / '+a.l+'L / '+a.d+'D'
      b.title=label
      b.setAttribute('aria-label',label)
      b.onclick=()=>{$('summary').textContent=label}
      matrix.append(b)
    })
  })
}
$('group').onchange=grid
function paint(live,log){
  history=log.history;goal=log.goal
  const g=history.length
  const n=history.at(-1)?.games||0,ticks=history.at(-1)?.ticks||0
  const active=live.workers>0 && Date.now()-live.updated<120000
  $('stage').textContent='● '+(live.workers&&!active?'Last update stale':live.stage)
  $('stage').style.color=active?'#8ef0bf':'#b6d5cc'
  $('stats').innerHTML=[['Training games',num(n),'of '+num(goal*264)+' scheduled'],['Generation',g+' / '+goal,'22 candidates per round'],['Simulation ticks',num(ticks),num(ticks/Math.max(1,log.seconds))+' per second in training'],['Workers',active?live.workers:0,active?'Five-worker limit':'Original league']].map(([k,v,t])=>'<div><small>'+k+'</small><b>'+v+'</b><p>'+t+'</p></div>').join('')
  $('fill').style.width=pct(live.target?live.jobs/live.target:g/goal)
  $('batch').textContent=live.phase?'Archived timing check · '+num(live.jobs)+' games':live.stage+(live.target?' · '+num(live.jobs)+' / '+num(live.target)+' games':'')
  $('time').textContent='Updated '+new Date(live.updated).toLocaleTimeString()
  if(g===previous)return
  previous=g
  const prev=$('group').value
  $('group').innerHTML='<option value="latest">Last 6</option>'+Array.from({length:Math.floor(g/6)},(_,k)=>'<option value="'+k+'">G'+(1+6*k)+'–'+(6+6*k)+'</option>').join('')
  $('group').value=prev||'latest'
  $('summary').textContent='Pick a cell for its record. Each row tests the starting policy against Vanguard, Captain2 or Commander, itself, the pilot and an older snapshot.'
  grid()
  $('generation').textContent='G'+g
  const bars=history.map(({population:a,gen})=>{
    const x=40+gen*610/goal-610/goal,w=610/goal-2
    let top=14
    return '<g><title>G'+gen+' · '+a.w+'W / '+a.l+'L / '+a.d+'D</title>'+[['d','#38565d'],['l','#ff966e'],['w','#8ef0bf']].map(([k,c])=>{
      const h=190*a[k]/a.games
      top+=h
      return '<rect x="'+x+'" y="'+(top-h)+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'
    }).join('')+'</g>'
  }).join('')
  $('curve').innerHTML='<svg viewBox="0 0 665 236" font-size="12" fill="#c1d2d2" role="img" aria-label="Wins, losses and draws by generation">'+[0,50,100].map(k=>'<path d="M40 '+(204-1.9*k)+'h610" stroke="#3b5358"/><text x="34" y="'+(208-1.9*k)+'" text-anchor="end">'+k+'%</text>').join('')+bars+[1,10,20,30,40].filter(i=>i<=goal).map(i=>'<text x="'+(40+(i-.5)*610/goal)+'" y="226" text-anchor="middle">'+i+'</text>').join('')+'</svg>'
  const a=sum(history.slice(-5).map(r=>r.population))
  $('window').textContent='Last '+Math.min(5,g)+' generations · '+num(a.w)+' wins, '+num(a.l)+' losses and '+num(a.d)+' draws ('+pct(a.d/a.n)+').'
}
async function refresh(){
  try {
    const [live,log]=await Promise.all([get('s6-live'),get('s6-training')])
    if(reviewAt!==live.updated || !live.review){
      paint(live,log)
      if(live.review)await loadReview(live)
    }else if(live.workers && Date.now()-live.updated>120000) {
      $('stage').textContent='● Last update stale'
      $('stats').children[3].innerHTML='<small>Workers</small><b>—</b><p>No recent report</p>'
    }
  }catch(err){$('stage').textContent='Sync paused · retrying';console.error(err)}
  setTimeout(refresh,document.hidden?20000:5000)
}
refresh()

async function loadReview(live){
  if(reviewAt===live.updated)return
  if(!review?.[0].complete)review=await Promise.all(['s6-eval','s6-freeze','s6-overtime'].map(get))
  const [data,freeze,extra]=review
  const records=data.records
  $('weights').hidden=false
  const last=history.at(-1)
  const totalGames=last.games+extra.usage.jobs
  $('stats').children[0].innerHTML='<small>Training games</small><b>'+num(totalGames)+'</b><p>League + changes of pace</p>'
  $('stats').children[1].innerHTML='<small>Generations</small><b>'+history.length+' + '+extra.history.length+'</b><p>'+freeze.pick+' · '+freeze.choice+' selected</p>'
  $('stats').children[2].innerHTML='<small>Training ticks</small><b>'+num(last.ticks+extra.usage.ticks)+'</b><p>Both searches combined</p>'
  if(live.counter){
    const c=await get('s6-counter')
    const progress=c.history.length
    $('counter').hidden=false
    $('ctag').textContent='G'+progress+' / '+c.generations
    $('stats').children[0].innerHTML='<small>Training games</small><b>'+num(totalGames+c.usage.jobs)+'</b><p>Across all three searches</p>'
    $('stats').children[1].innerHTML='<small>Generations</small><b>'+(history.length+extra.history.length+progress)+'</b><p>40 league · 20 burst · '+progress+' counter</p>'
    $('stats').children[2].innerHTML='<small>Training ticks</small><b>'+num(last.ticks+extra.usage.ticks+c.usage.ticks)+'</b><p>Across all three searches</p>'
    $('counterstory').textContent='All 24 starts in the first 60-second mirror test ended in draws. A third league adjusts aim separately for each phase of the firing cycle. Each bar covers 200 training games against Tempo, other snapshots and older players.'
    $('duelstrip').innerHTML=c.history.map(({population:v,gen})=>'<div title="G'+gen+' · '+v.w+'W / '+v.l+'L / '+v.d+'D">'+[['d','#dfebe7'],['l','#ff966e'],['w','#178363']].map(([k,col])=>'<i style="flex:'+v[k]+';background:'+col+'"></i>').join('')+'</div>').join('')
    const recent=sum(c.history.slice(-5).map(r=>r.population))
    $('lastgen').textContent='Last five generations · Wins (green) '+recent.w+' · Losses (orange) '+recent.l+' · Draws (gray) '+recent.d
    if(live.long){
      const [long,challenge,phase]=await Promise.all([get('s6-long'),get('s6-challenge'),live.phase?get('s6-phase'):null])
      const stats=long.curve.filter(p=>[60,180,300,600].includes(p.seconds))
      const direct=sum(challenge.records.slice(0,48))
      const extraTest=phase?sum(phase.games.slice(80)):null
      $('claim').innerHTML='<div class="deck"><div><h3>When do mirror games end?</h3>'+
        stats.map(p=>'<div style="display:grid;align-items:center;grid-template-columns:54px 1fr 74px;gap:12px;margin-top:10px"><b>'+p.seconds/60+' min</b><div style="background:#e7efe8;border-radius:6px"><div style="height:10px;background:#047359;border-radius:6px;width:'+pct(p.kos/long.rows.length)+'"></div></div><span class="mono">'+p.kos+' / '+long.rows.length+' KO</span></div>').join('')+
        '<p>64 independent starts, each followed for up to ten minutes. Each bar includes earlier finishes.</p></div>'+
        '<div><h3>What held up?</h3><p>The new challenger faced frozen Tempo for 60 seconds on each start. It went '+direct.w+'W / '+direct.l+'L / '+direct.d+'D. Tempo keeps its place.</p>'+
        (phase?'<p>Waiting '+phase.pick+' ticks before firing gave '+extraTest.w+'W / '+extraTest.l+'L / '+extraTest.d+'D over '+extraTest.n+' fresh games. No improvement.</p>':'')+
        '<p><a class="green" href="s6-long.json" download>↓ Long matches</a> &nbsp; <a class="green" href="s6-challenge.json" download>↓ Challenger</a></p></div></div>'
    }
  }
  $('badge').textContent=data.complete?'Frozen · '+num(records.length)+' games':num(records.length)+' / '+num(data.expected)
  const of=(panel,player,opp,condition)=>records.filter(g=>g.panel===panel&&g.player===player&&(!opp||g.opponent===opp)&&(!condition||g.condition===condition))
  const a=sum(of('league','Tempo')),b=sum(of('league','Vanguard'))
  if(data.complete) $('intro').textContent='Tempo won '+a.w+' of '+a.n+' standard duels against the four earlier bots. Mirror matches are still the hard part.'
  if(live.finished) $('stats').children[3].innerHTML='<small>Workers</small><b>0</b><p>Training finished</p>'
  const wld=xs=>{const v=sum(xs);return v.n?v.w+' / '+v.l+' / '+v.d:'—'}
  const table=(heads,rows)=>'<div class="wrap"><table>'+row(heads,'th')+rows.map(r=>row(r)).join('')+'</table></div>'
  $('decision').textContent=data.complete?
    'Tempo finished '+a.w+' wins, '+a.l+' losses and '+a.d+' draws. Vanguard drew '+b.d+' times. Both faced the same four opponents in 192 games on 24 seeds, with both seats tested. '+(data.promote?'Tempo cleared the level-45 promotion rule.':'Tempo missed the promotion rule.'):
    'Testing frozen weights against the same opponents and starts. Results below are partial.'
  const rivals=['Vanguard','Captain2','Commander','Sentry']
  const table1=table(['60 seconds · W / L / D','Vanguard','Tempo before burst','Tempo'],[...rivals,'All four'].map((opp,i)=>[opp,...['Vanguard','Base','Tempo'].map(name=>wld(of('league',name,i<4?opp:null)))]))
  const table2=table(['Tempo vs.','60 seconds','120 seconds'],['Vanguard','Captain2','Base','Tempo'].map((k,j)=>[k==='Tempo'?'Tempo mirror':k,wld(of(j<2?'league':'mirror','Tempo',k)),wld(of('confirm','Tempo',k))]))
  const table3=table(['Condition','vs Vanguard','vs Captain2'],['lag','physics','wide','arena'].map((cond,i)=>[['Lag + jitter','Physics ±5%','Wide map','Off-center starts'][i],...rivals.slice(0,2).map(k=>wld(of('stress','Tempo',k,cond)))]))
  const ci=k=>{const v=data.analysis[k];return (v.mean*100).toFixed(1)+' pts ['+(v.low*100).toFixed(1)+', '+(v.high*100).toFixed(1)+']'}
  $('panels').innerHTML=table1+
    (data.complete?'<p>Draw rate difference vs. Vanguard · '+ci('draw')+'. Against the same opponents, changing pace moved the draw rate by '+ci('pulseDraw')+' relative to the base pilot. Brackets show 95% bootstrap intervals by seed.</p>':'')+
    '<div class="deck"><div><h3>Pressure tests</h3><p>32 duels per cell, 60 seconds each. The wide map doubles the side length. Off-center starts use the local arena placement rule.</p>'+table3+'</div>'+
    '<div><h3>Does more time help?</h3><p>48 duels per cell, different seeds for the longer test. Each mirror plays both seats on the same seed, so mirrored records repeat each game.</p>'+table2+'</div></div>'+
    '<details><summary>How the specialist was chosen</summary><p>Seven pilots played 60 selection games each. '+freeze.pick+' qualified. The next search trained 20 generations to change pace mid-duel. The finalists played 64 selection games apiece.</p>'+
    table(['Candidate','Games','Wins','Losses','Draws'],freeze.ranks.map(c=>[c.player,c.games,c.w,c.l,c.d]))+
    '<p>Base is '+freeze.pick+' without a change of pace. Pulse variants use a learned burst of movement. '+(data.rule||'')+'</p></details>'+
    '<p><a class="green" href="s6-eval.json" download>↓ Evaluation records</a> &nbsp; <a class="green" href="s6-overtime.json" download>↓ Stalemate search</a></p>'
  reviewAt=live.updated
}

async function replayRoom(){
  const clips=(await Promise.all([get('s6-fusion-clips').catch(()=>[]),get('s6-inside-clips').catch(()=>[]),get('s6-pivot-clips').catch(()=>[]),get('s6-commit-clips').catch(()=>[]),get('s6-overtime-clips').catch(()=>[]),get('s6-replays')])).flat()
  const board=$('board'),ctx=board.getContext('2d'),scrub=$('scrub'),menu=$('game')
  const tint=['#86f7be','#ff977b']
  const drawText=(v,x,y,color,size=24)=>{
    ctx.fillStyle=color
    ctx.font='600 '+size+'px system-ui'
    ctx.fillText(v,x,y)
  }
  let clip,frame,started,playing=false
  for(const item of clips)menu.add(new Option((item.label?item.label+' · ':'')+item.player+' vs '+item.opponent))
  for(const id of ['board','controls','game'])$(id).hidden=false
  $('loading').hidden=true
  function draw(){
    const i=+scrub.value,[tick,a,b,shots]=clip.trace[i]
    const pos=v=>284+v*.156
    ctx.fillStyle='#0b252b';ctx.fillRect(0,0,1040,590)
    ctx.fillStyle='#061c22';ctx.fillRect(8,8,552,552)
    ctx.strokeStyle='#234048';ctx.lineWidth=1
    for(let k=50;k<=520;k+=39){
      ctx.beginPath();ctx.moveTo(k,50);ctx.lineTo(k,518);ctx.moveTo(50,k);ctx.lineTo(518,k);ctx.stroke()
    }
    ctx.lineWidth=2;ctx.strokeStyle='#66878c';ctx.strokeRect(50,50,468,468)
    function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(pos(x),pos(y),r,0,Math.PI*2);ctx.fill()}
    for(const [x,y,k,r] of shots)if(Math.max(Math.abs(x),Math.abs(y))<1710)dot(x,y,Math.max(3,.15*r),tint[k]+'b0')
    for(const [k,[x,y,hp]] of [a,b].entries()){
      ctx.beginPath()
      for(const t of clip.trace.slice(Math.max(0,i-28),i+1))ctx.lineTo(pos(t[k+1][0]),pos(t[k+1][1]))
      ctx.lineWidth=5;ctx.strokeStyle=tint[k]+'77';ctx.stroke()
      dot(x,y,19,tint[k]+'48');dot(x,y,12,tint[k]);dot(x,y,5,'#102c30')
      const yy=120+k*128
      drawText(k?clip.opponent:clip.player,600,yy,tint[k],32)
      drawText(hp+' HP',902,yy,'#efffff',22)
      ctx.fillStyle='#335459';ctx.fillRect(600,yy+18,398,14)
      ctx.fillStyle=tint[k];ctx.fillRect(600,yy+18,398*hp/138,14)
    }
    drawText('LEVEL 45    /    SAME START',600,51,'#b0d0cd',19)
    drawText(tick<clip.ticks?(clip.intervals?clip.intervals.some(([a,b])=>a<=tick&&tick<b)?(clip.player==='Fusion'?'Inside attack':'Committing'):(clip.player==='Fusion'?'Tempo defense':'Guarding'):'In play'):clip.timeout?'Time limit':'Knockout',600,394,'#f4fffa',37)
    drawText('Seed '+clip.seed,600,451,'#b0d0cd')
    drawText('2× playback',600,490,'#b0d0cd')
    if(clip.player==='Fusion')$('fuTick').style.left=100*tick/clip.ticks+'%'
    $('clock').textContent=(tick/25).toFixed(1)+'s'
  }
  function stop(){playing=false;cancelAnimationFrame(frame);$('pause').textContent='▶ Play'}
  function animate(){
    scrub.value=Math.min(+scrub.max,Math.floor((performance.now()-started)/40))
    draw()
    if(+scrub.value>=+scrub.max)stop()
    else frame=requestAnimationFrame(animate)
  }
  $('pause').onclick=()=>{
    if(playing)return stop()
    if(+scrub.value>=+scrub.max)scrub.value=0
    playing=true
    started=performance.now()-+scrub.value*40
    $('pause').textContent='Ⅱ Pause'
    animate()
  }
  scrub.oninput=()=>{stop();draw()}
  menu.onchange=()=>{
    stop()
    clip=clips[menu.selectedIndex]
    scrub.max=clip.trace.length-1
    scrub.value=Math.floor(+scrub.max*.23)
    $('fuModes').hidden=clip.player!=='Fusion'
    if(clip.player==='Fusion'){
      $('fuTrack').innerHTML=modeTrack(clip,clip.ticks)
      $('fuSeek').onclick=e=>{
        const rect=$('fuSeek').getBoundingClientRect()
        scrub.value=Math.round((e.clientX-rect.left)/rect.width*scrub.max)
        scrub.oninput()
      }
    }
    $('caption').textContent='Simulator replay · Selected examples. Drag to inspect any moment.'
    draw()
  }
  menu.onchange()
}
replayRoom().catch(()=>{$('loading').textContent='Replays are still being recorded.'})

async function pressUpdate(){
  try {
    const [press,trap,rally]=await Promise.all([get('s6-press'),get('s6-trap').catch(()=>null),get('s6-rally').catch(()=>null)])
    const {history,stage,usage,updated,selection=[],best}=trap||press
    const name=trap?'Trap':'Press'
    const status=stage==='Complete'?'Complete':Date.now()-updated>120000?'Last update stale':stage

    if(rally){
      const recent=rally.history.at(-1)
      const state=rally.stage!=='Complete'&&Date.now()-rally.updated>120000?'Last update stale':rally.stage

      $('rallyState').textContent=state+' · Generation '+rally.history.length+' / 20 · '+num(rally.usage.jobs)+' games · '+num(rally.usage.ticks)+' ticks'+(rally.best!=null?' · Selected G'+(rally.best+1)*4:'')
      const panels=rally.games?[['Rally vs Tempo',rally.vs],['Rally mirror',rally.mirror],['Tempo mirror',sum(rally.reference)]]:[['Latest round vs Tempo',recent.vs],['Latest round mirrors',recent.mirror]]
      $('rallyTable').innerHTML='<tr><th>Matchup</th><th>Wins</th><th>Losses</th><th>Draws</th><th>Decisive</th></tr>'+panels.map(([label,r])=>'<tr><td>'+label+'</td><td>'+r.w+'</td><td>'+r.l+'</td><td>'+r.d+'</td><td>'+pct((r.w+r.l)/(r.w+r.l+r.d))+'</td></tr>').join('')
    }
    $('pressState').textContent=name+' · '+status+' · Generation '+history.length+' / 48 · '+num(usage.jobs)+' games including tests · '+num(usage.ticks)+' ticks · '+new Date(updated).toLocaleTimeString()
    $('pressBars').innerHTML=history.map(({g,tempo:r})=>
      '<div style="width:2%;background:linear-gradient(to top,#168569 '+pct(r.w/80)+',#ff966e 0 '+pct((r.w+r.l)/80)+',#dce7de 0)" title="G'+g+' · '+r.w+' wins / '+r.l+' losses / '+r.d+' draws"></div>').join('')
    const final=(data,label)=>Object.entries(data.results||{}).map(([key,r])=>[label+' · '+key,r])
    const rows=[...(trap?final(trap,'B'):[]),...final(press,'A'),...selection.map((r,i)=>['Selection G'+6*(i+1)+(i===best?' ✓':''),r]),...history.slice(-3).reverse().map(({g,tempo})=>['Training G'+g,tempo])]
    $('pressTable').innerHTML='<tr><th>Panel</th><th>Wins</th><th>Losses</th><th>Draws</th><th>Timeouts</th></tr>'+rows.map(([name,r])=>'<tr><td>'+name+'</td><td>'+r.w+'</td><td>'+r.l+'</td><td>'+r.d+'</td><td>'+r.timeouts+'</td></tr>').join('')
  }catch{ $('pressState').textContent='Waiting for results…' }
}
pressUpdate()
setInterval(pressUpdate,4000)

async function commitUpdate(){
  try{
    const [first,second,control]=await Promise.all([get('s6-commit'),get('s6-hunt').catch(()=>null),get('s6-schedule').catch(()=>null)])
    if(control&&second?.stage==='Complete'&&control.games[0].seed===second.results.Hunt[0].seed){
      second.results['Shifted schedule']=control.games
    }
    const name=second?'Hunt':'Commit'
    const {stage,history,usage,updated,selection,best}=second||first
    const status=stage!=='Stopped'&&stage!=='Complete'&&Date.now()-updated>120000?'Stale':stage

    $('commitState').textContent=name+' · '+status+' · Generation '+history.length+' / 40 · '+num(usage.jobs)+' games including tests · '+num(usage.ticks)+' ticks · '+new Date(updated).toLocaleTimeString()+(best!=null?' · Selected G'+5*(best+1):'')
    $('commitBars').innerHTML=history.map(({g,tempo:r})=>{
      const v=(100*r.committed/r.ticks).toFixed(1)+'%'
      return '<div style="width:2.5%;background:linear-gradient(to top,#168569 '+v+',#dce7de 0)" title="G'+g+' · '+v+' attacking"></div>'
    }).join('')
    const compare=(label,{results})=>{
      if(!results.Guard)return ''
      const rows=results[label]
      const changed=(a,b)=>a.filter((g,i)=>g.result>0&&b[i].result<=0).length
      const pushes=rows.filter(g=>g.intervals.length).length
      const gain=changed(rows,results.Guard)
      return label+' pushed in '+pushes+' of '+rows.length+' games. Compared with Guard, it gained '+gain+(gain===1?' win':' wins')+' and gave up '+changed(results.Guard,rows)+' on the same starts.'
    }
    $('commitCompare').textContent=[compare('Commit',first),second&&compare('Hunt',second)].filter(Boolean).join(' ')
    const panels=(results,id)=>Object.entries(results).map(([name,games])=>{
      const ticks=games.reduce((s,g)=>s+g.ticks,0)
      const committed=games[0].intervals?games.reduce((s,g)=>s+g.intervals.reduce((a,[x,y])=>a+y-x,0),0):null
      return [id+' · '+(name.includes('mirror')?name:name+' vs Tempo'),{...sum(games),ticks,committed}]
    })
    const rows=[...(second?panels(second.results,'Hunt'):[]),...panels(first.results,'Commit'),...selection.map((r,i)=>['Selection G'+5*(i+1),r]),...history.slice(-3).reverse().map(({g,tempo})=>['Training G'+g,tempo])]
    $('commitTable').innerHTML='<tr><th>Panel</th><th>Wins</th><th>Losses</th><th>Draws</th><th>Attacking</th></tr>'+rows.map(([label,r])=>'<tr><td>'+label+'</td><td>'+r.w+'</td><td>'+r.l+'</td><td>'+r.d+'</td><td>'+(r.committed==null?'—':r.committed>0&&r.committed/r.ticks<.001?'&lt;0.1%':(100*r.committed/r.ticks).toFixed(1)+'%')+'</td></tr>').join('')
  }catch{ $('commitState').textContent='Waiting for training data…' }
}
commitUpdate()
setInterval(commitUpdate,5000)

async function pivotUpdate(){
  try{
    const {history,usage,stage,updated,results={},selection=[],best}=await get('s6-pairs')
    const status=stage!=='Stopped'&&stage!=='Complete'&&Date.now()-updated>120000?'Stale':stage
    const last=history.at(-1)

    $('pairState').textContent=status+' · '+num(usage.jobs)+' / 4,064 simulations · '+num(usage.ticks)+' ticks · '+last.n+' usable positions out of '+history.length*20+' sampled · '+new Date(updated).toLocaleTimeString()
    $('pairProgress').style.width=pct(usage.jobs/4064)
    $('pairQuality').textContent='Average change from normal play · '+last.means.map((x,i)=>['Direct','Circle left','Circle right'][i]+' '+x.toFixed(3)).join('   /   ')
    const rows=Object.entries(results).map(([key,games])=>[key.includes('mirror')?key:key+' vs Tempo',sum(games)])
    for(const [i,r] of selection.entries())rows.push(['Threshold '+r.threshold+(i===best?' ✓':''),{...r,d:48-r.w-r.l}])
    $('pairTable').innerHTML=rows.length?'<tr><th>Panel</th><th>Wins</th><th>Losses</th><th>Draws</th></tr>'+rows.map(([label,r])=>'<tr><td>'+label+'</td><td>'+r.w+'</td><td>'+r.l+'</td><td>'+r.d+'</td></tr>').join(''):''
  }catch{$('pairState').textContent='Waiting for paired results…'}
}
pivotUpdate()
setInterval(pivotUpdate,4000)

async function horizonUpdate(){
  try{
    const {history,usage,stage,updated,fit,league=[],best,selection=[],results={}}=await get('s6-horizon')
    const status=stage!=='Stopped'&&stage!=='Complete'&&Date.now()-updated>120000?'Stale':stage

    $('hStatus').textContent=status+' · '+num(usage.jobs)+' games · '+num(history.reduce((n,r)=>n+r.choices,0))+' exploratory decisions · '+num(usage.ticks)+' ticks · '+new Date(updated).toLocaleTimeString()
    $('hChart').innerHTML=history.map((r,i)=>'<div title="Batch '+(i+1)+' · '+r.w+' wins, '+r.l+' losses, '+r.d+' draws" style="width:2.08%;background:linear-gradient(to top,#168569 '+pct(r.w/50)+',#ff966e 0 '+pct((r.w+r.l)/50)+',#dce7de 0)"></div>').join('')
    if(league.length){
      const vs=sum(league.map(r=>r.vs)),m=sum(league.map(r=>r.mirror))
      $('hLeague').textContent='League · '+league.length+' / 20 generations · vs Tempo '+vs.w+' wins, '+vs.l+' losses, '+vs.d+' draws · '+(m.w+m.l)+' / '+m.n+' mirrors resolved'+(best?' · Selected '+best:'')
      $('hLeagueBars').innerHTML=league.map(({gen,vs:r})=>'<div title="G'+gen+' vs Tempo · '+r.w+' wins / '+r.l+' losses / '+r.d+' draws" style="width:5%;height:52px;background:linear-gradient(to top,#168569 '+pct(r.w/48)+',#ff966e 0 '+pct((r.w+r.l)/48)+',#dce7de 0)"></div>').join('')
    }
    $('hModel').textContent=fit?fit.length+' neural networks trained · Scores combine future damage and match outcomes.': (stage==='Stopped'?'Training stopped. Saved games are available.':'Collecting 2,400 full games.')+' The player chooses among seven moves every 56 ticks when the opponent is visible.'
    const rows=Object.entries(results).map(([k,g])=>[k,sum(g)])
    for(const r of selection)rows.push(['Selection · '+r.name,r])
    $('hTable').innerHTML=rows.length?'<tr><th>Matchup</th><th>Wins</th><th>Losses</th><th>Draws</th><th>Decisive</th></tr>'+rows.map(([k,r])=>'<tr><td>'+k+'</td><td>'+r.w+'</td><td>'+r.l+'</td><td>'+r.d+'</td><td>'+pct((r.w+r.l)/(r.w+r.l+r.d))+'</td></tr>').join(''):''
  }catch{$('hStatus').textContent='Waiting for self-play results…'}
}
horizonUpdate()
setInterval(horizonUpdate,4000)

async function pinUpdate(){
  try{
    const {history,winner,stage,updated,panels={}}=await get('s6-pin')
    const n=history.length*14+Object.values(panels).reduce((a,r)=>a+r.games,0)
    const state=stage!=='Complete'&&Date.now()-updated>120000?'Last update stale':stage

    $('pinState').textContent=state+(winner?' · '+winner:'')+' · '+n+' / 340 games · '+new Date(updated).toLocaleTimeString()
    $('pinFill').style.width=pct(n/340)
    const rows=[...Object.entries(panels),...history.map(r=>['Screen · '+r.name,r])]
    $('pinTable').innerHTML='<tr><th>Matchup</th><th>Wins</th><th>Losses</th><th>Draws</th><th>Dealt</th><th>Taken</th></tr>'+rows.map(([name,r])=>'<tr><td>'+name+'</td><td>'+r.w+'</td><td>'+r.l+'</td><td>'+r.d+'</td><td>'+Math.round(r.dealt)+'</td><td>'+Math.round(r.taken)+'</td></tr>').join('')
  }catch{$('pinState').textContent='Waiting for results…'}
}
pinUpdate()
setInterval(pinUpdate,5000)

async function cornerUpdate(){
  try{
    const {stage,updated,panels}=await get('s6-corner')
    const n=Object.values(panels).reduce((a,r)=>a+r.games,0)
    const state=stage!=='Complete'&&Date.now()-updated>120000?'Last update stale':stage

    $('cornerState').textContent=state+' · '+n+' / 192 games · '+new Date(updated).toLocaleTimeString()
    $('cornerTable').innerHTML='<tr><th>Matchup</th><th>Wins</th><th>Losses</th><th>Draws</th><th>Decisive</th></tr>'+Object.entries(panels).map(([name,r])=>'<tr><td>'+name+'</td><td>'+r.w+'</td><td>'+r.l+'</td><td>'+r.d+'</td><td>'+pct((r.w+r.l)/r.games)+'</td></tr>').join('')
  }catch{$('cornerState').textContent='Waiting for results…'}
}
cornerUpdate()
setInterval(cornerUpdate,5000)

function modeTrack(game,limit=1500){
  const bars=game.intervals.map(([a,b])=>'<rect x="'+a+'" width="'+(b-a)+'" height="12" fill="#f7ce77"/>').join('')
  return '<svg style="display:block;width:100%;height:12px;margin-bottom:6px;background:#24424a" viewBox="0 0 '+limit+' 12" preserveAspectRatio="none"><rect width="'+game.ticks+'" height="12" fill="#88d0ff"/>'+bars+'</svg>'
}
let fusionData
const colors=['#ff966e','#46656a','#8ef0bf']
function renderFusion(){
  const {stage,updated,usage,history,selection,panels,best,planned,elapsed}=fusionData
  const stale=!['Complete','Stopped'].includes(stage)&&Date.now()-updated>120000
  const current=stale?'Last update stale':stage
  $('stage').textContent='● Fusion · '+current
  $('fuState').textContent=current+' · '+(best!=null?'G'+(best+1)*6+' selected':selection.length?selection.length+' / 6 finalists':'Generation '+history.length+' / 36')
  $('fuTotal').textContent=num(usage.jobs)+' / '+num(planned)+' games'
  $('fuFill').style.width=pct(usage.jobs/planned)
  $('fuUsage').textContent=num(usage.ticks)+' ticks · '+(elapsed/60000).toFixed(1)+' min · '+(stage==='Complete'||stage==='Stopped'?'Workers idle':usage.workers+' workers configured')+' · '+new Date(updated).toLocaleTimeString()
  const finals=Object.entries(panels)
  const mode=$('fuView').value==='auto'?(finals.length?'final':selection.length?'select':'search'):$('fuView').value
  const box=$('fuChart')
  box.replaceChildren()
  const button=(text,bg,height)=>{
    const b=document.createElement('button')
    b.title=text
    b.setAttribute('aria-label',text)
    b.style.background=bg
    b.style.height=height+'px'
    b.onfocus=b.onclick=b.onmouseenter=()=>{$('fuDetail').textContent=text}
    box.append(b)
    return b
  }
  $('fuTimeline').hidden=true
  const final=mode==='final'
  const selecting=mode==='select'
  $('fuTitle').textContent=final?'Fusion vs Tempo · paired starts':selecting?'Checkpoint selection':'Search against Tempo'
  $('fuDetail').textContent='Waiting for this stage.'
  if(final){
    const rows=panels['Fusion vs Tempo']||[]
    box.style.gridTemplateColumns='repeat(16,1fr)'
    for(let i=0;i<rows.length;i+=2){
      const a=rows[i],b=rows[i+1]
      const desc=g=>(g.result>0?'win':g.result<0?'loss':'draw')+' '+(g.ticks/25).toFixed(2)+'s'
      const tile=button('Seed '+a.seed+' · Seat 1 '+desc(a)+' · Seat 2 '+desc(b),
        'linear-gradient(110deg,'+colors[a.result+1]+' 49%,#0b252b 49% 51%,'+colors[b.result+1]+' 51%)',23)
      tile.onfocus=tile.onmouseenter=tile.onclick=()=>{
        $('fuDetail').textContent=tile.title
        $('fuTimeline').hidden=false
        $('fuTracks').innerHTML=modeTrack(a)+modeTrack(b)
      }
    }
  }else{
    box.style.gridTemplateColumns='repeat('+(selecting?6:36)+',1fr)'
    const data=selecting?selection:history
    for(const [i,r] of data.entries()){
      const v=r.vs||r.tempo
      const desc='G'+(selecting?(i+1)*6:r.g)+' · '+v.w+' wins, '+v.l+' losses, '+v.d+' draws · '+(r.mirror.w+r.mirror.l)+' / '+r.mirror.games+' mirrors resolved'
      const b=button(desc,'linear-gradient(to top,#8ef0bf '+pct(v.w/v.games)+',#ff966e 0 '+pct((v.w+v.l)/v.games)+',#46656a 0)',105)
      if(selecting){b.textContent='G'+(i+1)*6;b.style.color='white'}
    }
  }
  if(box.lastChild)box.lastChild.onmouseenter()
  $('fuNote').textContent=final?'One tile per start. The left and right halves show Fusion in the two seats. Select a tile for times.':selecting?'Each checkpoint plays 48 duels against Tempo and 24 mirrors. Select a bar for its record.':'Each generation tests 16 variants in 96 duels. Bars show the 64 against Tempo. Games last up to 19 seconds for G1–18 and 35 seconds for G19–36.'
  $('fuResults').hidden=!finals.length
  $('fuTable').innerHTML=row(['Matchup','Games','Wins','Losses','Draws','Decisive','Median win'],'th')+finals.map(([label,games])=>{
    const {n,w,l,d}=sum(games),wins=games.filter(g=>g.result>0).map(g=>g.ticks).sort((a,b)=>a-b)
    const median=w?((wins[Math.floor((w-1)/2)]+wins[Math.floor(w/2)])/50).toFixed(2)+'s':'—'
    return row([label,n,w,l,d,pct((w+l)/n),median])
  }).join('')
  $('fuSummary').textContent='Each player faces Tempo on the same 128 fresh starts in both seats. Each mirror counts a start once. Mirror wins and losses refer to seat one.'
}
async function fusionUpdate(){
  try{
    const d=await get('s6-fuse')
    if(d.updated!==fusionData?.updated){fusionData=d;renderFusion()}
    else if(!['Complete','Stopped'].includes(d.stage)&&Date.now()-d.updated>120000)renderFusion()
    if(!['Complete','Stopped'].includes(d.stage))setTimeout(fusionUpdate,5000)
    else if(d.stage==='Complete')fusionSummary()
  }catch{ $('fuState').textContent='Waiting for the latest batch…';setTimeout(fusionUpdate,5000) }
}
$('fuView').onchange=()=>{if(fusionData)renderFusion()}
fusionUpdate()

async function fusionSummary(){
  const r=await get('s6-fusion-analysis').catch(()=>null)
  if(!r)return
  const points=n=>(100*n).toFixed(1)
  $('fuSummary').textContent='On the same starts and seats, Fusion drew '+r.insideLossesToDraws+' games Inside lost and '+r.insideWinsToDraws+' games Inside won. Mirrors count each start once, with results from seat one.'
  $('fuStats').textContent='Fusion used Inside’s pressure for '+pct(r.attackShare)+' of the fight time. It won in both seats on '+r.winsInBothSeats+' of '+r.winRate.seeds+' starts. Its win rate against Tempo changed by '+points(r.vsInsideWins.mean)+' percentage points compared with Inside (95% paired bootstrap interval from '+points(r.vsInsideWins.low)+' to '+points(r.vsInsideWins.high)+').'
}
