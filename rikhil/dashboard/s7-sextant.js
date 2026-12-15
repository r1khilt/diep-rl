// Games for the two camera modes use the same starts. Never pool them.
const el=id=>document.getElementById('sx'+id)
const response=await fetch('s7-sextant.json')
if(!response.ok)throw Error('Sextant comparison unavailable')
const {reports,names,pilot,timing,frames}=await response.json()
const label={Sextant:'Sextant',Recurrent:'Sextant GRU'}
const study={fresh:'14 changed rivals',counter:'Auto Gunner stress test',full:'All 48 classes',
  native:'Second simulator · native',settled:'Second simulator · settled'}
const notes={
  fresh:'Two new versions of each of seven rivals, tested in eight conditions. Each uses the same controller family as the training opponents.',
  counter:'The original Wild Auto Gunner and Outlier share their controller. Outlier moved one stat point. This panel tests four conditions without network delay.',
  full:'One opponent per legal class. The first wave supplies 43. Four classes use fixed opening policies, and Equinox plays the Spread Shot mirror.',
  native:'The second simulator uses 15 policies, random shapes and one observation every two ticks. GRU joined this comparison after the first two runs.',
  settled:'The second simulator repeats the native layouts with a camera initialization change. These games share starts with the native panel.'
}
const fmt=n=>n.toLocaleString('en-US')
const pct=n=>(100*n).toFixed(2)+'%'
const points=n=>(n>.000001?'+':n<-.000001?'−':'')+(100*Math.abs(n)).toFixed(2)
const node=(type,value)=>{
  const p=document.createElement(type)
  if(value!=null)p.textContent=value
  return p
}
const count=q=>q.map(fmt).join(' / ')
function tone(target,delta){
  target.className=delta.lo>0?'sx-up':delta.hi<0?'sx-down':'sx-even'
}
for(const key of Object.keys(study))if(reports[key])el('Study').add(new Option(study[key],key))
let selected='Sextant',order='gain'
function render(){
  const key=el('Study').value,data=reports[key]
  const id=data[selected]?selected:'Sextant',q=data[id],s=q.all
  el('Bot').disabled=!data.Recurrent
  el('Bot').value=id
  el('Header').textContent=label[id]+' against Equinox'
  el('Condition').textContent=notes[key]
  el('Starts').textContent=fmt(s.delta.starts)+' paired starts in both seats'
  el('Lead').textContent=points(s.delta.mean)+' pp'
  tone(el('Lead'),s.delta)
  el('Range').textContent='95% paired interval from '+points(s.delta.lo)+' to '+points(s.delta.hi)+' points'
  el('Scores').replaceChildren()
  const rows=[...['Sextant','Recurrent'].filter(k=>data[k]).map(k=>[label[k],data[k].all.score,data[k].all.record,k===id]),
    ['Equinox',s.base,s.prior,false]].sort((a,b)=>b[1]-a[1])
  for(const [name,value,record,on] of rows){
    const tr=node('tr')
    tr.classList.toggle('sx-active',on)
    tr.append(node('td',name),node('td',pct(value)),node('td',count(record)))
    el('Scores').append(tr)
  }
  const duel=data.gap
  el('Gap').textContent='GRU scored '+(100*Math.abs(duel.delta.mean)).toFixed(2)+' points '+
    (duel.delta.mean<0?'below':'above')+' Sextant. The paired interval runs from '+
    points(duel.delta.lo)+' to '+points(duel.delta.hi)+'.'
  el('Rows').replaceChildren()
  const showModes=order==='modes'&&Object.keys(q.conditions).length>1
  const options=Object.entries(showModes?q.conditions:q.classes)
  el('Order').querySelector('option[value=modes]').disabled=Object.keys(q.conditions).length===1
  el('Order').value=showModes?'modes':order==='modes'?'gain':order
  const pretty=k=>showModes?({center:'Center',arena:'Arena',physics:'Varied physics',open:'Open',short:'Short delay',
    burst:'Bursty delivery',half:'Half rate',sampled:'Sampled',uneven:'Uneven delay'}[k]??k):names[k]
  if(!showModes)options.sort(([a,x],[b,y])=>order==='name'?pretty(a).localeCompare(pretty(b)):
    order==='low'?x.score-y.score:y.delta.mean-x.delta.mean||x.score-y.score)
  for(const [k,r] of options){
    const tr=node('tr')
    const gain=node('td',points(r.delta.mean))
    tone(gain,r.delta)
    tr.append(node('td',pretty(k)),node('td',pct(r.base)),node('td',pct(r.score)),gain)
    tr.title=fmt(r.delta.starts)+' starts · 95% interval '+points(r.delta.lo)+' to '+points(r.delta.hi)+' pp'
    el('Rows').append(tr)
  }
  el('Order').closest('.row').querySelector('h3').textContent=showModes?'By condition':'By rival class'
  el('Player').textContent=id==='Recurrent'?'GRU':'Sextant'
  el('Scroll').scrollTop=0
}
el('Bot').onchange=()=>{selected=el('Bot').value;render()}
el('Order').onchange=()=>{order=el('Order').value;render()}
el('Study').onchange=render
el('Evidence').textContent='The first fit used '+fmt(pilot.dev)+' separate development cases to pick between seven selectors. '+
  'One action per observed pattern scored '+pct(pilot.scores.family)+'. Attention with GRU scored '+pct(pilot.scores.full)+
  '. Equinox scored '+pct(pilot.base)+'.'
if(timing)el('Runtime').textContent='Median CPU time per frame across '+fmt(frames)+' shared frames was '+
  timing.Equinox.toFixed(1)+' μs for Equinox, '+timing.Sextant.toFixed(1)+' μs for Sextant and '+timing.Recurrent.toFixed(1)+' μs for GRU.'
render()
