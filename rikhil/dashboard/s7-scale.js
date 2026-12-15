const el=id=>document.getElementById('scale'+id)
const response=await fetch('s7-scale.json')
if(!response.ok)throw Error('Unable to load the expanded Sextant study')
const {summary,latency,train,dev,selected}=await response.json()
const labels={Equinox:'Frozen pilot',OldTable:'Pilot table',OldGRU:'Pilot GRU',family:'Pattern table',
  scalar:'Last frame',mean:'Mean objects',attention:'Object attention',recurrent:'Motion GRU',
  mean_gru:'Mean + GRU',full:'Attention + GRU'}
const ids=['family','scalar','mean','attention','recurrent','mean_gru','full']
const fmt=n=>n.toLocaleString('en-US')
const pct=x=>(100*x+1e-10).toFixed(2)+'%'
const pp=x=>(x>1e-9?'+':x< -1e-9?'−':'')+(100*Math.abs(x)+1e-10).toFixed(2)
const node=(name,text)=>{
  const el=document.createElement(name)
  if(text!=null)el.textContent=text
  return el
}
const record=v=>[v.w,v.l,v.d].map(fmt).join(' / ')
for(const k of ['mean_gru','OldGRU','family','Equinox',...ids.filter(k=>k!==selected&&k!=='mean_gru')])
  el('Compare').add(new Option('vs '+labels[k],k))
const evidence=summary[selected]
el('Count').textContent=fmt(train.jobs+dev.jobs)+' simulations'
el('Name').textContent=labels[selected]+' led on development'
el('Note').textContent='All seven selectors learned from the same 24,192 cases across both seats. '+
  'Each could keep the pilot or switch to one of six tactics. The scores use 3,584 separate cases on 28 new variants.'
function render(){
  const base=el('Compare').value,b=summary[base],d=b.compared
  el('Lead').textContent=pp(d.mean)+' pp'
  el('Lead').className=d.lo>0?'sx-up':d.hi<0?'sx-down':'sx-even'
  el('Interval').textContent='Paired 95% interval from '+pp(d.lo)+' to '+pp(d.hi)+' points'
  el('Difference').textContent=labels[selected]+' scored '+pct(evidence.mean)+' against '+pct(b.mean)+' for '+labels[base]+
    '. Their choices differed in '+fmt(b.disagreed)+' cases.'+
    (d.lo<=0&&d.hi>=0?' The interval includes a tie.':'')
  const grid=el('Rows')
  grid.replaceChildren()
  const rows=ids.includes(base)?ids:[base,...ids]
  for(const k of rows){
    const tr=node('tr'),r=summary[k],timing=latency?.records[k]
    tr.title=labels[k]+' · wins / losses / draws · '+record(r)
    if(k===selected)tr.className='sx-active'
    if(k===base)tr.className='selected-control'
    const first=node('td',labels[k])
    if(k===selected)first.setAttribute('aria-label',labels[k]+', selected')
    tr.append(first,node('td',pct(r.mean)),node('td',timing?timing.medianCPU.toFixed(1):'—'),
      node('td',timing?timing.p95.toFixed(1):'—'))
    grid.append(tr)
  }
  el('Match').textContent=labels[selected]+' · '+record(evidence)+' W / L / D'
}
if(latency)el('Cost').textContent='Time in µs per decision on '+fmt(latency.n)+' shared camera histories. CPU is the median of '+
  latency.rounds+' passes. The last column shows the 95th percentile of elapsed times. A duel uses this selector at most once.'
el('Compare').onchange=render
render()
