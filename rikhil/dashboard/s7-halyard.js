const el=id=>document.getElementById('hy'+id)
const response=await fetch('s7-halyard.json')
if(!response.ok)throw Error('Unable to load the Halyard comparison')
const {latency,tests}=await response.json()
const names={Depth:'Attention Residuals',GRU:'Attention + GRU',Skip:'Ordinary skips',
  Uniform:'Equal layer weights',Orrery:'Original Orrery'}
const panels={main:'Fresh starts',shift:'New conditions',repeat:'New opponents',development:'Development'}
const fmt=x=>x.toLocaleString('en-US')
const pct=x=>(100*x+1e-10).toFixed(2)+'%'
const pp=x=>(x>0?'+':x<0?'−':'')+(Math.abs(x)*100+1e-10).toFixed(2)
for(const [id,title] of Object.entries(panels))if(tests[id])el('Panel').add(new Option(title,id))
function render(){
  const {summary,rivals,games,conditions}=tests[el('Panel').value],id=el('Control').value
  const test=summary.Depth,base=summary[id],delta=base.compared
  el('Lead').textContent=pp(delta.mean)+' pp'
  el('Lead').className=delta.lo>0?'sx-up':delta.hi<0?'sx-down':'sx-even'
  el('Interval').textContent='Paired 95% interval from '+pp(delta.lo)+' to '+pp(delta.hi)+' points'
  el('Context').textContent=fmt(games)+' games per selector · '+rivals+' opponents · '+conditions.length+' conditions'
  const difference=base.changed!==undefined?fmt(base.changed)+' outcomes changed.':fmt(base.disagreed)+' decisions differed.'
  el('Changes').textContent='Attention Residuals scored '+pct(test.mean)+' versus '+pct(base.mean)+' for '+names[id]+'. '+
    difference+(delta.lo<=0&&delta.hi>=0?' The interval includes zero.':'')
  el('Method').textContent=el('Panel').value==='development'?
    'These scores come from the original seven continuations for each opening.':'Each model replayed the full duel on the same starts, with each seat played once.'
  el('Body').replaceChildren()
  for(const [k,r] of Object.entries(summary)){
    const tr=document.createElement('tr'),timing=latency.records[k]
    if(k==='Depth')tr.className='sx-active'
    if(k===id)tr.className='selected-control'
    for(const text of [names[k],pct(r.mean),[r.w,r.l,r.d].map(fmt).join(' / '),
      timing?fmt(Math.round(timing.medianCPU)):'—']){
      const td=document.createElement('td')
      td.textContent=text
      tr.append(td)
    }
    el('Body').append(tr)
  }
}
function panel(){
  el('Control').replaceChildren()
  for(const k of Object.keys(tests[el('Panel').value].summary))
    if(k!=='Depth')el('Control').add(new Option('vs '+names[k],k))
  el('Control').value='GRU'
  render()
}
el('Panel').onchange=panel
el('Control').onchange=render
el('Timing').textContent='Median CPU time per decision on '+fmt(latency.n)+' shared histories. '+
  'The deeper model used '+(latency.records.Depth.medianCPU/latency.records.GRU.medianCPU).toFixed(1)+
  '× as much CPU time as the GRU. Each bot makes at most one such decision per duel.'
panel()
