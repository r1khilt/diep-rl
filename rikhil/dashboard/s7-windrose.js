// Raw counts from matched terminal records. A draw is worth half a point.
const el=id=>document.getElementById('wr'+id)
const response=await fetch('s7-windrose.json')
if(!response.ok)throw Error('Cannot load Windrose results')
const panels=await response.json()
const titles={full:'48 classes · expanded',short:'48 classes · first comparison',variants:'36 changed rivals',
  novel:'48 alternative pilots',mixed:'48 classes · scaled selector study',mirror:'Nine mirror opponents'}
const fmt=x=>x.toLocaleString('en-US')
const pct=x=>(100*x+1e-10).toFixed(2)+'%'
const pp=x=>(x>1e-8?'+':x< -1e-8?'−':'')+(100*Math.abs(x)+1e-10).toFixed(2)
const node=(tag,text)=>{
  const n=document.createElement(tag)
  if(text!=null)n.textContent=text
  return n
}
const label=k=>k[0].toUpperCase()+k.slice(1)
const outcomes=q=>[q.w,q.l,q.d].map(fmt).join(' / ')
function score(grid){
  const total=grid.reduce((a,b)=>a+b,0)
  const prior=(grid[3]+grid[4]+grid[5])*.5+grid[6]+grid[7]+grid[8]
  const d=grid[1]+grid[4]+grid[7],w=grid[2]+grid[5]+grid[8],l=total-w-d
  const delta=w+.5*d-prior
  return {w,l,d,prior,total,delta,rate:(w+.5*d)/total}
}
for(const [id,value] of Object.entries(titles))if(panels[id])el('Panel').add(new Option(value,id))
const study=()=>panels[el('Panel').value]
const metric=()=>el('Metric').value
let selected
function describe(row,mode,data,cell){
  const {w,l,d,total,delta,prior}=data
  el('Body').querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false')
  cell.setAttribute('aria-pressed','true')
  selected=row.name+'/'+mode
  el('Detail').textContent=row.name+' · '+label(mode)+' — Windrose won '+w+', lost '+l+' and drew '+d+
    ' in '+total+' games. It scored '+pct(data.rate)+' to Orrery’s '+pct(prior/total)+'.'
}
function render(){
  const studyData=study(),{rows,conditions,whole}=studyData,keys=Object.keys(conditions)
  const sort=metric()
  el('Lead').textContent=pp(whole.delta.mean)+' pp'
  el('Lead').className=whole.delta.lo>0?'wr-up':whole.delta.hi<0?'wr-down':''
  el('Interval').textContent='Paired 95% interval from '+pp(whole.delta.lo)+' to '+pp(whole.delta.hi)+' points'
  el('Pair').textContent='Windrose '+pct(whole.after.mean)+'  ·  Orrery '+pct(whole.base.mean)
  el('Records').textContent=outcomes(whole.after)+' W / L / D for Windrose on '+fmt(whole.starts)+' starts in both seats.'
  el('Change').textContent='Orrery had '+fmt(whole.base.l)+' losses. Windrose converted '+
    fmt(whole.grid[0][2])+' of these to wins. '+fmt(whole.grid[2][0])+' previous wins became losses.'
  const extra=studyData.renewal?.whole
  el('Third').hidden=!extra
  if(extra)el('Third').textContent='Renewal scored '+pct(extra.after.mean)+' with the larger GRU. Its change from Windrose was '+
    pp(extra.delta.mean)+' points (95% interval '+pp(extra.delta.lo)+' to '+pp(extra.delta.hi)+').'
  el('Scale').textContent=sort==='weak'?'Windrose score in % · darker cells show weaker matchups':sort==='loss'?'Loss count · darker cells show higher loss rates':
    'Score difference in points · green is a gain, orange is a loss'
  const head=node('tr')
  for(const name of ['Opponent',...keys.map(label),'All']){
    const th=node('th',name)
    th.scope='col'
    head.append(th)
  }
  el('Head').replaceChildren(head)
  const groups=Object.entries(rows).map(([k,r])=>({...r,...studyData.classes[k]}))
  const value=r=>sort==='weak'?r.after.mean:sort==='loss'?-r.after.l:sort==='gain'?-r.delta.mean:r.delta.mean
  groups.sort((a,b)=>value(a)-value(b)||a.name.localeCompare(b.name))
  el('Body').replaceChildren()
  const controls=[]
  for(const r of groups){
    const tr=node('tr'),header=node('th',r.name)
    header.scope='row'
    tr.append(header)
    for(const k of [...keys,'all']){
      const s=score(k==='all'?r.grid.flat():r.values[k])
      const amount=sort==='weak'?s.total-s.w-s.d*.5:sort==='loss'?s.l:s.delta
      const text=sort==='weak'?String(Math.round(100*s.rate)):sort==='loss'?String(amount):amount>0?'+'+amount:amount<0?'−'+Math.abs(amount):'0'
      const b=node('button',text),td=node('td')
      const fraction=Math.abs(amount)/s.total
      if(amount){
        const rgb=sort!=='loss'&&sort!=='weak'&&amount>0?'9,122,89':'191,71,30'
        b.style.background='rgba('+rgb+','+Math.min(1,.16+fraction*.94)+')'
        if(fraction>=.54)b.style.color='white'
      }
      const desc=r.name+' · '+label(k)+' · '+s.l+' losses in '+s.total+
        ' games · '+(sort==='weak'?pct(s.rate)+' score':text+(sort==='loss'?' losses':' points relative to Orrery'))
      b.title=desc
      b.setAttribute('aria-label',desc)
      b.setAttribute('aria-pressed','false')
      b.onclick=()=>describe(r,k,s,b)
      controls.push({id:r.name+'/'+k,b})
      td.append(b)
      tr.append(td)
    }
    el('Body').append(tr)
  }
  const initial=controls.find(q=>q.id===selected)??controls.find(q=>q.id.endsWith('/all'))
  initial.b.click()
  el('Scroll').scrollTop=el('Scroll').scrollLeft=0
}
el('Metric').onchange=el('Panel').onchange=()=>{selected=null;render()}
render()
const second=await fetch('s7-windrose-away.json')
if(!second.ok)throw Error('Cannot load second simulator results')
const away=await second.json()
function transfer(){
  const q=away.cameras[el('Camera').value][el('Weight').value]
  el('Away').textContent='Windrose '+pct(q.candidate.mean)+' · Orrery '+pct(q.reference.mean)+
    ' · '+pp(q.delta.mean)+' points (paired 95% interval '+pp(q.delta.lo)+' to '+pp(q.delta.hi)+').'
  const {terminal,outcome}=away.changes.Windrose
  el('Caveat').textContent='Both cameras cover the same '+fmt(away.starts)+' starts in both seats against '+
    away.opponents+' pilots from '+away.classes+' classes. Switching cameras changed '+fmt(terminal)+
    ' Windrose match records and '+fmt(outcome)+' win, loss or draw outcomes. These are offline tests.'
}
el('Camera').onchange=el('Weight').onchange=transfer
transfer()
