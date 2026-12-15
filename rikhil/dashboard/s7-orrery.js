const el=k=>document.getElementById('or'+k)
const response=await fetch('s7-orrery.json')
if(!response.ok)throw Error('Unable to load Orrery comparisons')
const {studies,names,detector}=await response.json()
const num=x=>x.toLocaleString('en-US')
const pp=x=>(x>.000001?'+':x<-.000001?'−':'')+(100*Math.abs(x)+1e-10).toFixed(2)
const pct=x=>(100*x+1e-10).toFixed(2)+'%'
const node=(tag,value)=>{
  const n=document.createElement(tag)
  if(value!=null)n.textContent=value
  return n
}
const label={Reference:'Sextant GRU',Equinox:'Equinox'}
const titles={field:'48 classes · fresh',alternate:'48 alternate pilots',changed:'20 variants',mirror:'Spread Shot mirrors',
  native:'Second simulator · native',settled:'Second simulator · settled',stress:'Six extra conditions',transfer:'Streams and traps',regression:'48 classes · repeat',leeward:'Rocketeer and Hybrid'}
const outcomes=['lost','drew','won']
const study=()=>studies[el('Study').value]
function render(){
  const s=study(),prior=el('Prior').value
  const [key,id]=el('Slice').value.split('/')
  const {base,after,grid,delta}=(id?s[key][id]:s.whole)[prior]
  const before=label[prior],now=s.label
  el('Design').textContent=now+' against '+before+' · '+s.source+'.'
  el('Lead').textContent=pp(delta.mean)+' pp'
  el('Lead').className=delta.lo>0?'or-up':delta.hi<0?'or-down':'or-even'
  el('Interval').textContent='Paired 95% interval from '+pp(delta.lo)+' to '+pp(delta.hi)+' points'
  const scores=el('Scores')
  scores.replaceChildren()
  for(const [name,q] of [[before,base],[now,after]]){
    const row=node('div'),bar=node('i')
    bar.style.width=pct(q.mean)
    row.append(node('strong',name),bar,node('b',pct(q.mean)))
    scores.append(row)
  }
  el('From').textContent=before+' ↓'
  el('Along').textContent='Each column shows how '+now+' finished'
  const body=el('Grid')
  body.replaceChildren()
  let better=0,worse=0
  const choices=[]
  for(const [i,row] of grid.entries()){
    const tr=node('tr'),name=node('th',['Lost','Drew','Won'][i])
    name.scope='row'
    tr.append(name)
    for(const [j,n] of row.entries()){
      if(i<j)better+=n
      if(i>j)worse+=n
      const cell=node('td'),pick=node('button',num(n))
      const text=before+' '+outcomes[i]+' and '+now+' '+outcomes[j]+' in '+num(n)+(n===1?' game':' games')+'.'
      pick.setAttribute('aria-label',text)
      pick.className=n===0?'empty':i<j?'better':i>j?'worse':'flat'
      pick.setAttribute('aria-pressed','false')
      pick.onclick=()=>{
        for(const p of body.querySelectorAll('button'))p.setAttribute('aria-pressed',String(p===pick))
        el('Detail').textContent=text
      }
      choices.push({pick,change:i!==j&&n>0,n})
      cell.append(pick)
      tr.append(cell)
    }
    body.append(tr)
  }
  choices.sort((a,b)=>Number(b.change)-Number(a.change)||b.n-a.n)[0].pick.click()
  el('Summary').textContent='Both bots played '+num(delta.starts)+' starts in both seats. '+now+
    ' improved '+num(better)+' results, did worse in '+num(worse)+' and matched the other '+num(2*delta.starts-better-worse)+'.'
}
function select(){
  const s=study(),prior=el('Prior').value
  el('Prior').replaceChildren(...Object.keys(s.whole).map(k=>new Option('vs '+label[k],k)))
  if(s.whole[prior])el('Prior').value=prior
  el('Prior').disabled=Object.keys(s.whole).length<2
  el('Slice').replaceChildren(new Option('All matchups','whole'))
  for(const [key,heading] of [['classes','Opponent class'],['conditions','Condition']]){
    const group=node('optgroup')
    group.label=heading
    const pretty=k=>key==='classes'?names[k]:k[0].toUpperCase()+k.slice(1)
    const ids=Object.keys(s[key]).sort((a,b)=>pretty(a).localeCompare(pretty(b)))
    if(ids.length<=1)continue
    for(const id of ids)group.append(new Option(pretty(id),key+'/'+id))
    el('Slice').append(group)
  }
  render()
}
for(const [k,t] of Object.entries(titles))if(studies[k])el('Study').add(new Option(t,k))
el('Study').onchange=select
el('Slice').onchange=el('Prior').onchange=render
const {SpreadShot:mirror,Sprayer:hit}=detector[1]
el('Detector').textContent='Sextant GRU mistook Spread Shot for Sprayer in '+num(mirror.old)+' of '+num(mirror.n)+
  ' new openings. Checking the spacing of nearby shots cut this to '+num(mirror.strict)+
  '. Both versions recognized Sprayer in '+num(hit.strict)+' of '+num(hit.n)+
  ' openings. These short observations ended before the duels were scored.'
select()
