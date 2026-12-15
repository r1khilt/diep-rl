const el=id=>document.getElementById(id)
const fmt=n=>n.toLocaleString('en-US')
const pct=x=>(100*x).toFixed(1)+'%'
const table=(heads,rows)=>'<table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
const data=await fetch('s7-field.json').then(r=>r.json())
const names=[...new Set(data.round.flatMap(r=>[r.a,r.b]))]
let a='Annihilator',b='Hybrid'
function draw(){
 const mode=el('condition').value
 function record(name,rival){
   let w=0,l=0,d=0,t=0
   for(const r of data.round){
     if(mode&&mode!==r.condition)continue
     if(r.a!==name&&r.b!==name||rival&&r.a!==rival&&r.b!==rival)continue
     w+=r.a===name?r.w:r.l;l+=r.a===name?r.l:r.w;d+=r.d;t+=r.ticks
   }
   const n=w+l+d
   return {name,w,l,d,t,n,p:(w+.5*d)/n}
 }
 const ranks=names.map(n=>record(n)).sort((x,y)=>y.p-x.p)
 el('ladder').innerHTML=table(['Player','W','L','D','Score'],ranks.map(({name,w,l,d,p})=>['<button>'+name+'</button>',w,l,d,'<b class="bar">'+pct(p)+'</b>']))
 el('ladder').querySelectorAll('tbody tr').forEach((tr,i)=>{
   tr.classList.toggle('active',a===ranks[i].name)
   tr.onclick=()=>{a=ranks[i].name;b=names.filter(n=>n!==a).sort((x,y)=>record(a,x).p-record(a,y).p)[0];draw()}
 })
 const grid=el('map')
 grid.style.gridTemplateColumns='89px repeat('+ranks.length+',1fr)'
 grid.replaceChildren(document.createElement('span'))
 for(const [i,x] of ranks.entries()){
   const n=document.createElement('span');n.textContent=i+1;n.title=x.name;grid.append(n)
 }
 for(const [i,x] of ranks.entries()){
   const n=document.createElement('span');n.className='name';n.textContent=(i+1)+' '+x.name;grid.append(n)
   for(const y of ranks){
     if(x===y){grid.append(document.createElement('span'));continue}
     const r=record(x.name,y.name),q=r.p
     const btn=document.createElement('button')
     btn.textContent=Math.round(q*100)
     btn.style.background='color-mix(in srgb,'+(q>.5?'#40d59e':'#ff946e')+' '+100*Math.abs(q*2-1)+'%,#edf0de)'
     btn.style.color='#123336';btn.title=x.name+' vs '+y.name+' · '+r.w+'–'+r.l+'–'+r.d
     btn.setAttribute('aria-label',btn.title);btn.classList.toggle('on',x.name===a&&y.name===b)
     btn.onclick=()=>{a=x.name;b=y.name;draw();grid.querySelector('.on').focus({preventScroll:true})}
     grid.append(btn)
   }
 }
 const r=record(a,b)
 el('detail').innerHTML='<h3>'+a+' vs '+b+' &nbsp; · &nbsp; '+pct(r.p)+'</h3><p>'+r.w+' wins &nbsp; '+r.l+' losses &nbsp; '+r.d+' draws &nbsp; · &nbsp; '+(r.t/r.n/25).toFixed(1)+' s on average</p>'
}
function screen(){
 const list=data.screen.filter(r=>!el('tank').value||el('tank').value===r.name).sort((a,b)=>b.w-b.l-a.w+a.l||a.ticks-b.ticks)
 el('trials').innerHTML=table(['Class','Build','Wins','Losses','Draws','Mean duration'],list.map(r=>[r.name,r.build.stats.toReversed().join(' / '),r.w,r.l,r.d,(r.ticks/16/25).toFixed(1)+' s']))
}
async function refresh(){
 const p=await fetch('s7-progress.json',{cache:'no-store'}).then(r=>r.json())
 const blocks=[['Duels logged',fmt(p.games),'All saved batches'],['Ticks',fmt(p.ticks),'25 per simulated second'],['Classes',new Set(data.screen.map(r=>r.name)).size,'Reachable at level 45'],['Opening builds',data.screen.length,'Tested against Tempo']]
 el('stats').innerHTML=blocks.map(([label,n,note])=>'<div><small>'+label+'</small><b>'+n+'</b><p>'+note+'</p></div>').join('')
 el('log').innerHTML=table(['Run','Workers','Duels','Ticks','Generations'],p.runs.map(r=>[r.id,r.workers,fmt(r.jobs),fmt(r.ticks),r.g??'—']))
}
for(const name of [...new Set(data.screen.map(r=>r.name))].sort())el('tank').add(new Option(name,name))
el('condition').onchange=draw;el('tank').onchange=screen;draw();screen();await refresh();setInterval(refresh,15000)
const {summary,away}=await fetch('s7-trials.json').then(r=>r.json())
for(const name of Object.keys(summary[0].by))el('enemy').add(new Option('Against '+name,name))
function comparison(){
 const opp=el('enemy').value
 const list=summary.map(r=>{const [w,l,d]=r.by[opp];return {...r,w,l,d,score:(w+d/2)/(w+l+d)}})
 list.sort((a,b)=>b.score-a.score)
 el('records').innerHTML=table(['Player','Class','W','L','D','Score'],list.map(r=>[r.name,r.tank,r.w,r.l,r.d,pct(r.score)]))
}
comparison();el('enemy').onchange=comparison
el('away').innerHTML=table(['Player','Win','Loss','Draw','vs Booster'],Object.entries(away).map(([id,r])=>[id==='Reference'?'Booster':id,pct(r.w),pct(r.l),pct(r.d),r.head.games?[r.head.w,r.head.l,r.head.d].join('–'):'—']))
const earlyLeague=await fetch('s7-development.json').then(r=>r.json())
const earlier=await fetch('s7-clips.json').then(r=>r.json())
const [crest,study]=await Promise.all(['crest','kestrel'].map(id=>fetch('s7-'+id+'.json').then(r=>r.json())))
Object.assign(earlyLeague.reports,crest.reports)
const clash=await fetch('s7-clash.json').then(r=>r.json())
const matched=await fetch('s7-sextant-clips.json').then(r=>r.json())
const clips=[...matched,...clash.clips,...crest.clips,...earlyLeague.clips,...earlier.clips]
const palette=['#87efbf','#ff986c'],plot=el('plot'),ctx=plot.getContext('2d')
let clip,playing=false,clock=0,previous,raf,preview=true
for(const [i,r] of clips.entries())el('clip').add(new Option(r.a+' vs '+r.b+' · '+r.condition,i))
function frame(){
 const {trace,ticks,side}=clip,t=Math.round(clock),i=t===ticks||trace.length<2?trace.length-1:Math.min(trace.length-1,Math.floor(t/trace[1][0]))
 const [stamp,left,right,objects]=trace[i]
 const q=678/side,x=u=>540+u*q,y=v=>360+v*q
 ctx.clearRect(0,0,1080,720)
 ctx.fillStyle='#133238';ctx.fillRect(201,21,678,678)
 ctx.lineWidth=1.5;ctx.strokeStyle='#2b494d'
 for(let v=0;v<=10;v++){
   const d=678*v/10
   ctx.beginPath();ctx.moveTo(201+d,21);ctx.lineTo(201+d,699)
   ctx.moveTo(201,21+d);ctx.lineTo(879,21+d);ctx.stroke()
 }
 ctx.strokeStyle='#668481';ctx.strokeRect(201,21,678,678)
 const dot=(a,b,r,c)=>{ctx.beginPath();ctx.arc(x(a),y(b),r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
 ctx.save();ctx.beginPath();ctx.rect(201,21,678,678);ctx.clip()
 for(const [a,b,owner,r] of objects)dot(a,b,Math.max(3,r*q),palette[owner]+'ac')
 for(const k of [0,1]){
   const [u,v,h]=k?right:left,c=palette[k]
   ctx.lineWidth=4;ctx.strokeStyle=c+'78';ctx.beginPath()
   for(let j=Math.max(0,i-85);j<=i;j++){
     const [a,b]=trace[j][k+1]
     ctx.lineTo(x(a),y(b))
   }
   ctx.stroke()
   dot(u,v,20,'#051c22');dot(u,v,16,c)
   ctx.fillStyle='#10272e';ctx.font='bold 20px sans-serif';ctx.textAlign='center';ctx.fillText(k?'B':'A',x(u),y(v)+7)
   el('hp'+k).textContent=h+' HP'
   el('fill'+k).style.width=Math.max(0,Math.min(100,h*100/clip.hp[k]))+'%'
 }
 ctx.restore()
 if(clip.panel){
   el('decision').textContent=clip.at===null?'Equinox follows the original policy.':
     (t<clip.at?'Opening · choice at '+(clip.at/25).toFixed(2)+' s':
      clip.option+' selected at '+(clip.at/25).toFixed(2)+' s')
 }
 el('time').value=t;el('elapsed').textContent=(stamp/25).toFixed(1)+' / '+(ticks/25).toFixed(1)+' s'
}
function play(v){cancelAnimationFrame(raf);playing=v;el('toggle').textContent=v?'Pause':clock===clip.ticks?'Replay':'Play'}
function select(at=0){
 clip=clips[+el('clip').value];clock=preview?Math.floor(clip.ticks*.46):Math.min(clip.ticks,at);play(false)
 el('time').max=clip.ticks
 el('pair').textContent=clip.a+' vs '+clip.b
 el('bars').innerHTML=[clip.a,clip.b].map((v,k)=>'<div><div class="row" style="color:'+palette[k]+'"><b>'+(k?'B':'A')+' · '+v+'</b><span id="hp'+k+'"></span></div><div class="track"><b id="fill'+k+'" style="background:'+palette[k]+'"></b></div></div>').join('')
 el('description').textContent=clip.classes.join(' vs ')+' · Seed '+clip.seed+' · '+clip.a+' in seat '+(clip.seat+1)+' · '+(clip.result===0?'Draw':(clip.result>0?clip.a:clip.b)+' won')
 el('matchedSwitch').hidden=!clip.panel
 if(clip.panel){
   const group=matched.filter(c=>c.seed===clip.seed)
   el('switchBot').replaceChildren(...group.map(c=>{
     const button=document.createElement('button')
     button.textContent=c.a
     button.setAttribute('aria-pressed',String(c===clip))
     button.onclick=()=>{
       const resume=playing
       preview=false
       el('clip').value=String(clips.indexOf(c))
       select(clock)
       el('switchBot').querySelector('[aria-pressed=true]').focus({preventScroll:true})
       if(resume&&clock<clip.ticks)el('toggle').click()
     }
     return button
   }))
   const at=group.find(c=>c.at!==null).at
   el('jumpChoice').onclick=()=>{preview=false;clock=at;play(false);frame()}
 }
 frame()
}
function loop(now){
 if(!playing)return
 const elapsed=Math.min(100,now-previous)
 previous=now
 clock=Math.min(clip.ticks,clock+elapsed*.025*Number(el('rate').value))
 frame()
 if(clock>=clip.ticks)play(false)
 else raf=requestAnimationFrame(loop)
}
el('toggle').onclick=()=>{
 if(preview){preview=false;clock=0}
 play(!playing)
 if(playing){if(clock>=clip.ticks)clock=0;previous=performance.now();raf=requestAnimationFrame(loop)}
}
el('time').oninput=()=>{preview=false;clock=Number(el('time').value);play(false);frame()}
el('clip').onchange=()=>{preview=false;select()};select()

const actors=await fetch('s7-ppo.json').then(r=>r.json())
const rec=r=>[r.w,r.l,r.d].join('–')
const gain=n=>(n>0?'+':'')+(100*n).toFixed(1)
function learned(){
 const id=el('actor').value
 const item=actors.find(r=>r.title===id)
 el('nettable').innerHTML=table(['Player','Tank','Off','On','W–L–D on','Gain in points'],actors.map(r=>[
  '<button>'+r.title+'</button>',r.tank,pct(r.plain.points),pct(r.trained.points),rec(r.trained),
  '<b>'+gain(r.difference.mean)+'</b> &nbsp; ['+gain(r.difference.lo)+', '+gain(r.difference.hi)+']']))
 el('nettable').querySelectorAll('tbody tr').forEach((tr,i)=>{
    tr.classList.toggle('active',actors[i].title===id)
    tr.onclick=()=>{el('actor').value=actors[i].title;learned()}
 })
 el('learning').textContent=id+' · '+item.tank
 el('trainInfo').textContent='Selected update '+item.update+' of 340. The full run sampled '+fmt(item.decisions)+' decisions.'
 el('splits').innerHTML=table(['Enemy','Off · W–L–D','On · W–L–D'],item.splits.map(r=>[r.name,rec(r.before),rec(r.after)]))
}
for(const r of actors)el('actor').add(new Option(r.title,r.title))
el('actor').onchange=learned
learned()


let dev,development,focused
function leagueChoice(){
  const latest=el('devBoard').value==='clash'
  development=latest?clash:earlyLeague
  dev=Object.entries(development.reports).sort((a,b)=>b[1].score.mean-a[1].score.mean)
  el('devCaption').textContent='Development league  /  '+fmt(dev.reduce((sum,[,r])=>sum+r.w+r.l+r.d,0))+' games'
  focused=dev[0][0]
  el('devWeight').value='players'
  el('devWeight').hidden=!latest
  el('devRival').replaceChildren(new Option('All opponents',''))
  for(const enemy of development.enemies)el('devRival').add(new Option('vs '+enemy,enemy))
  el('devRecords').scrollTop=0
  contenders()
}
function devTally(player,enemy,mode){
  const result={w:0,l:0,d:0}
  for(const [them,m,w,l,d] of player.records){
    if(enemy&&enemy!==them||mode&&mode!==m)continue
    result.w+=w;result.l+=l;result.d+=d
  }
  result.score=(result.w+result.d/2)/(result.w+result.l+result.d)
  if(!enemy&&development===clash&&el('devWeight').value==='classes'){
    const classes={}
    for(const [them,m,w,l,d] of player.records){
      if(mode&&mode!==m)continue
      const v=classes[clash.classes[them]]??={points:0,n:0}
      v.points+=w+d/2
      v.n+=w+l+d
    }
    const items=Object.values(classes)
    result.score=items.reduce((a,r)=>a+r.points/r.n,0)/items.length
  }
  return result
}
function contenders(){
  const opponent=el('devRival').value
  el('devWeight').disabled=!!opponent
  const macro=!opponent&&development===clash&&el('devWeight').value==='classes'
  el('devMethod').textContent=development===earlyLeague?'20 opponents, including 8 Overlords. Each played 16 starts per format in both seats.':
    macro?'Eight classes contribute equally to the score. Win, loss and draw counts still show all games.':
    opponent?'Each candidate played this opponent for 20 starts per format in both seats. Draws earn half a point.':
    '20 opponents, including 8 Spread Shots. Each played 20 starts per format in both seats. Draws earn half a point.'
  const scores=dev.map(([name,r])=>({name,...devTally(r,opponent)})).sort((a,b)=>b.score-a.score)
  el('devRecords').innerHTML=table(['Player','Wins','Losses','Draws','Score'],scores.map(r=>[
    '<button type="button" aria-pressed="'+(r.name===focused)+'">'+r.name+'</button>',fmt(r.w),fmt(r.l),fmt(r.d),'<b>'+pct(r.score)+'</b>']))
  el('devRecords').querySelectorAll('tbody tr').forEach((tr,i)=>{
    const id=scores[i].name
    tr.classList.toggle('active',id===focused)
    tr.onclick=()=>{focused=id;contenders();el('devRecords').querySelector('.active button').focus({preventScroll:true})}
  })
  const p=development.reports[focused],a=scores.find(q=>q.name===focused)
  el('devName').textContent=focused+' · '+p.tank
  el('devScore').textContent=pct(a.score)
  el('devBuild').textContent='Build '+p.build.join(' / ')+' · regen to speed'
  el('devBars').replaceChildren()
  const titles={standard:'Center',arena:'Off-center',open:'Open',lag:'Delay',physics:'Physics'}
  for(const mode of development.modes){
    const r=devTally(p,opponent,mode),row=document.createElement('div')
    row.title=rec(r)+' wins, losses and draws'
    row.innerHTML='<span>'+titles[mode]+'</span><i><b style="width:'+pct(r.score)+'"></b></i><b>'+pct(r.score)+'</b>'
    el('devBars').append(row)
  }
  const weak=development.enemies.map(k=>[k,devTally(p,k)]).sort((a,b)=>a[1].score-b[1].score)[0]
  el('devMatch').textContent=opponent?rec(a)+' against '+opponent+' across all five formats.':
    'Hardest matchup was '+weak[0]+' at '+pct(weak[1].score)+' ('+rec(weak[1])+').'
}
el('devRival').onchange=contenders
el('devWeight').onchange=contenders
el('devBoard').onchange=leagueChoice
leagueChoice()
const compat=Object.entries(earlyLeague.reports).sort((a,b)=>b[1].score.mean-a[1].score.mean).filter(([,p])=>p.away)
el('compatCaption').textContent='Second simulator  /  '+fmt(compat.reduce((sum,[,r])=>sum+r.away.head.games+r.away.total.games,0))+' games'
el('devAway').innerHTML=table(['Player','Class mean','Pooled W–L–D','vs Booster'],compat.map(([id,p])=>[
  id,pct(p.away.mean),rec(p.away.total),rec(p.away.head)]))

const [{summary:echo},{results:roles},{summary:pulse},flux]=await Promise.all(['memory','roles','pulse','flux'].map(id=>fetch('s7-'+id+'.json').then(r=>r.json())))
const wld=r=>[r.w,r.l,r.d].join('–')
el('roleTable').innerHTML=table(['Player','First slot','Second slot','All games'],Object.entries(roles).map(([id,{first:f,second:s}])=>
 [id,wld(f),wld(s),wld({w:f.w+s.w,l:f.l+s.l,d:f.d+s.d})]))
const armNames={pilot:'Frozen pilot',control:'Original PPO',mlp:'Residual MLP',attention:'Object attention',
 gru:'GRU',both:'Echo · attention + GRU',depth:'Echo + depth attention'}
const hints={pilot:'The same pilot runs every frame in all seven tests.',control:'Two tanh layers use the same scalar features and corrections as the other models.',
 mlp:'A feed-forward residual network uses 40 features, with no object or recurrent layers.',
 attention:'Two attention heads read a changing set of up to 16 visible objects.',
 gru:'The recurrent state carries information from earlier decisions and resets each game.',
 both:'Two attention heads read visible objects. A GRU remembers earlier decisions.',
 depth:'The model also learns to weight four intermediate representations across layers.'}
const pp=n=>(n>0?'+':'')+(100*n).toFixed(2)
let memChoice='both'
const general={design:el('memDesign').textContent,conclusion:el('memConclusion').textContent}
const fluxLabels={both:'Flux · recurrent PPO',double:'Recurrent Double Q',pulse:'Pulse',ported:'Pulse · retimed'}
const fluxHints={
  control:'The original feed-forward PPO selects the same 11 actions as the new policies.',
  both:'Object attention and a GRU select a correction every 48 ticks. The frozen Summit pilot handles the intervening frames.',
  double:'This network uses the same attention and memory as Flux. It learns action values from a replay buffer of complete games.',
  pulse:'An earlier attention model was transferred to Summit without retraining. It disables aim corrections on sparse camera streams.',
  ported:'The same Pulse weights can adjust aim after five consecutive two-tick frame gaps.'
}
function fluxView(){
  const code=el('memHarness').value,second=code!=='home'
  const key=k=>second?(k==='overall'?code:k+'-'+code):k==='overall'?'all':k
  const data=Object.fromEntries(flux.arms.map(id=>{
    const model=flux.models[id]
    const stats=Object.fromEntries(['overall','seen','held'].map(k=>[k,flux.stats[key(k)][id]]))
    return [id,{...model,stats,latency:second?model.sampled:model.full}]
  }))
  const question='The three new learners each trained for 20,480 games on the same starts. They chose tactics over Summit, a fixed pilot. The two Pulse variants reuse earlier training. '
  return {data,num:6,count:second?3456:17280,
    design:question+(second?'Each controller played 24 layouts in both seats against 12 rivals. Both camera settings use the same layouts and returned identical outcomes.':
      'Each controller played both seats against 12 rivals on 120 new starts across six conditions.'),
    conclusion:second?'Original PPO led with 70.23%. Flux reached 69.53%. This small sample leaves their difference unresolved.':
      'The frozen pilot scored 61.96%. Flux reached 60.92% and beat Double Q by 2.17 points. Its 1.25-point lead over original PPO remains uncertain overall.'}
}
const formats={
 memory:{data:echo,num:8,count:22400,...general},
 pulse:{data:pulse,num:6,count:19200,design:'Four learners played the same 16,384 training games each. They chose among 11 tactics over a fixed pilot. The final policies faced 12 Spread Shot rivals on 160 fresh starts in both seats.',
   conclusion:'Original PPO scored 65.63%. Pulse scored 64.74%. The interval for their difference includes zero. The MLP and GRU matched every outcome of the frozen pilot.'}
}
function architecture(){
 const kind=el('memStudy').value,isFlux=kind==='flux',isPulse=kind==='pulse'
 const {data:memory,num,count,design,conclusion}=isFlux?fluxView():formats[kind]
 const labels={...armNames,...(isFlux?fluxLabels:isPulse?{both:'Pulse · attention + GRU'}:{})}
 el('memHarness').hidden=!isFlux
 el('memRef').options[2].textContent=isFlux?'vs recurrent PPO':'vs residual MLP'
 const opts=el('memSplit').options
 opts[0].textContent='All '+(2*num)+' opponents'
 opts[1].textContent=num+(isFlux?' held out for Flux':' unseen opponents')
 opts[2].textContent=num+' training opponents'
 el('memCount').textContent='Architecture study  /  '+fmt(count)+' test games'
 el('memDesign').textContent=design
 el('memConclusion').textContent=conclusion
 el('memDownload').href='s7-'+kind+'.json'
 const choice=el('memRef').value,ref=isPulse||isFlux?{delta:'vsControl',pilot:'vsPilot',mlp:isFlux?'vsBoth':'vsMLP'}[choice]:choice
 const split=el('memSplit').value
 if(!memory[memChoice])memChoice='both'
 const sorted=Object.entries(memory).sort((a,b)=>b[1].stats[split].score.mean-a[1].stats[split].score.mean)
 el('memTable').innerHTML=table(['Model','W–L–D','Score','Change','95% interval'],sorted.map(([id,s])=>{
   const r=s.stats[split],ci=r[ref],baseline=id===({delta:'control',pilot:'pilot',mlp:isFlux?'both':'mlp'})[choice]
   return ['<button type="button">'+labels[id]+'</button>',wld(r),'<b>'+(100*r.score.mean).toFixed(2)+'%</b>',
    baseline?'Base':pp(ci.mean),baseline?'—':pp(ci.lo)+' to '+pp(ci.hi)]
 }))
 const rows=el('memTable').querySelectorAll('tbody tr')
 const select=i=>{
   memChoice=sorted[i][0]
   rows.forEach((r,j)=>{
     r.classList.toggle('active',i===j)
     r.querySelector('button').setAttribute('aria-pressed',i===j)
   })
   const {latency,time,size,decisions,usage}=memory[memChoice],t=latency??time
   el('memName').textContent=labels[memChoice]
   el('memCost').innerHTML=[['Mean',t.mean],['Median',t.p50],['95th',t.p95],['99th',t.p99]].map(([label,v])=>
     '<span>'+label+'<b>'+v.toFixed(1)+' µs</b></span>').join('')
   el('memStats').textContent=fmt(t.calls)+' timed frames · '+fmt(size)+' parameters · '+pct(t.changed)+' of frames changed.'+
     (usage?' Training used '+fmt(usage.ticks)+' ticks and '+fmt(decisions)+' decisions.':'')
   if(isFlux)el('memStats').textContent+=' Times measure '+(el('memHarness').value==='home'?'full-rate':'every-other-tick')+' camera traces under concurrent load.'
   el('memHint').textContent=memChoice==='pilot'?'The pilot also runs on every frame of each learned controller.':
    isFlux?fluxHints[memChoice]:isPulse&&memChoice==='both'?'Pulse selected its short lead on 44 of 384 decisions on these traces. The deployment variant with Kestrel uses a different pilot.':hints[memChoice]
 }
 rows.forEach((r,i)=>r.onclick=()=>select(i))
 select(sorted.findIndex(([id])=>id===memChoice))
}
el('memStudy').onchange=()=>{memChoice='both';architecture()}
el('memHarness').onchange=architecture
el('memRef').onchange=architecture
el('memSplit').onchange=architecture
architecture()

const {traps:trapResults,away:transferCheck}=study
for(const id of trapResults.enemies)el('trapFilter').add(new Option(id.replace('_',' · build '),id))
function traps(){
 const id=el('trapFilter').value,index=trapResults.enemies.indexOf(id)
 const results=Object.entries(trapResults.results).map(([name,r])=>{
   const g=r.outcomes.filter((_,i)=>!id||Math.floor(i/(2*trapResults.n))%trapResults.enemies.length===index)
   const w=g.filter(v=>v>0).length,l=g.filter(v=>v<0).length,d=g.length-w-l
   return {name,w,l,d,score:(w+.5*d)/g.length}
 })
 el('trapRows').innerHTML=table(['Player','Wins','Losses','Draws','Score'],results.map(r=>[r.name,fmt(r.w),fmt(r.l),fmt(r.d),'<b>'+pct(r.score)+'</b>']))
 const x=trapResults.results.Kestrel.change
 el('trapGain').textContent=id?'Each controller played 12 starts per format, always from both seats.':
   'Kestrel gained '+pp(x.mean)+' points over Rook. The paired 95% interval spans '+pp(x.lo)+' to '+pp(x.hi)+' points across 60 starts.'
}
el('trapFilter').onchange=traps
traps()
for(const [id,player] of [['trapBefore','Rook'],['trapAfter','Kestrel']]){
 el(id).onclick=()=>{
    el('clip').value=String(clips.findIndex(c=>c.a===player&&c.b==='Snare'))
    preview=false;select()
    el('replays').scrollIntoView({block:'start'})
    el('toggle').click()
 }
}
el('kestrelNative').innerHTML=table(['Player','Class mean','Versus scripts','Booster · both slots'],
 Object.entries(transferCheck.results).map(([id,r])=>{
   const [a,b]=r.boosters
   return [id,(100*r.mean).toFixed(2)+'%',wld(r.total),wld({w:a.w+b.w,l:a.l+b.l,d:a.d+b.d})]
 }))
const losses=transferCheck.results.Kestrel.exceptions.filter(g=>g.result<0)
el('nativeExceptions').textContent='Kestrel lost to '+losses.map(g=>g.opponent).join(' and ')+'. It also timed out three times. Both players faced the same 128 starts in each seat against the Booster.'

const {native:cameraStudy,latency:timingStudy}=await fetch('s7-checks.json').then(r=>r.json())
const intervalText=ci=>pp(ci.lo)+' to '+pp(ci.hi)
function meter(label,x){
  return '<div><span>'+label+'</span><i><b style="width:'+pct(x)+'"></b></i><strong>'+pct(x)+'</strong></div>'
}
function interactiveRows(container,keys,active,choose){
  const rows=Array.from(el(container).querySelectorAll('tbody tr'))
  function focus(i){
    rows.forEach((tr,j)=>{
      tr.classList.toggle('active',i===j)
      tr.querySelector('button').setAttribute('aria-pressed',i===j?'true':'false')
    })
    choose(keys[i])
  }
  rows.forEach((row,i)=>row.onclick=()=>focus(i))
  focus(keys.indexOf(active))
}
let fairChoice='Kestrel'
function nativePlayers(){
  const metric=el('fairMetric').value,by=cameraStudy.score
  const ids=cameraStudy.ids.slice().sort((a,b)=>by[b][metric].points-by[a][metric].points)
  el('fairTable').innerHTML=table(['Player','Original','Corrected','Change','95% interval'],ids.map(id=>{
    const {native,settled,delta}=by[id]
    return ['<button>'+id+'</button>',pct(native.points),pct(settled.points),pp(delta.mean),intervalText(delta)]
  }))
  interactiveRows('fairTable',ids,fairChoice,id=>{
    fairChoice=id
    const {native,settled}=by[id]
    el('fairClass').textContent=cameraStudy.tanks[id]+'  /  720 games per setting'
    el('fairName').textContent=id
    el('fairText').textContent='Wins, losses and draws went from '+rec(native)+' to '+rec(settled)+'.'
    el('fairBars').innerHTML=meter('Original',native.points)+meter('Corrected',settled.points)+
      meter('Class mean¹',by[id][metric].classMean)
    const pairs=cameraStudy.pairs.filter(p=>p.id===id||p.enemy===id)
    const weak=pairs.map(p=>{
      const games=p.records[Number(metric==='settled')]
      const score=games.reduce((s,r)=>s+(1+(p.id===id?r:-r))/2,0)/games.length
      return {rival:p.id===id?p.enemy:p.id,score}
    }).sort((a,b)=>a.score-b.score)[0]
    el('fairLoss').textContent='Toughest matchup in this setting · '+weak.rival+' at '+pct(weak.score)+'. ¹ Each opposing class receives equal weight in the class mean.'
  })
}
el('fairMetric').onchange=nativePlayers
nativePlayers()

let timingChoice='fixed'
const timingNames={clean:'Clean',input:'Input delay',view:'View delay',fixed:'Two-way delay',
  jitter:'Jitter',loss:'Packet loss',burst:'Burst loss',combined:'Combined'}
for(const name of timingStudy.rivals)el('timingFilter').add(new Option('vs '+name,name))
function displayTiming(){
  const selected=el('timingFilter').value
  const keys=Object.keys(timingNames),panel=k=>timingStudy.stats[k].panels[selected]
  el('timingTable').innerHTML=table(['Connection','Quest','Sync','Change','± SE'],keys.map(k=>{
    const [a,b]=panel(k)
    return ['<button>'+timingNames[k]+'</button>',pct(a.points),pct(b.points),pp(b.delta.pointsDelta),
      (100*b.delta.seAcrossSeeds).toFixed(2)]
  }))
  interactiveRows('timingTable',keys,timingChoice,k=>{
    timingChoice=k
    const [a,b]=panel(k),d=b.delta
    const {viewTicks:v,inputTicks:i,jitterTicks:j,drop,burst}=timingStudy.profiles[k]
    el('timingName').textContent=timingNames[k]+' · '+fmt(a.games)+' games each'
    el('timingBars').innerHTML=meter('Quest',a.points)+meter('Sync',b.points)
    el('timingScore').textContent='Sync improved '+fmt(d.better)+' outcomes and lost ground on '+fmt(d.worse)+'. Its score changed by '+pp(d.pointsDelta)+' percentage points.'
    el('timingDesc').textContent='View delay '+v+' ticks · input delay '+i+' ticks · jitter '+j+' ticks · target loss '+pct(drop)+(drop&&burst>1?' in bursts.':'.')
  })
}
el('timingFilter').onchange=displayTiming
displayTiming()
