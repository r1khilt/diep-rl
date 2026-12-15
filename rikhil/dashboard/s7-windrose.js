// Raw counts from matched terminal records. A draw is worth half a point.
const el=id=>document.getElementById('wr'+id)
const response=await fetch('s7-windrose.json')
if(!response.ok)throw Error('Cannot load Windrose results')
const panels=await response.json()
const titles={short:'48 classes · first comparison',full:'48 classes · expanded',variants:'36 changed rivals',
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
  return {w,l,d,prior,total,delta,rate:delta/total}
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
    ' in '+total+' games. It scored '+(prior+delta)+' points to Orrery’s '+prior+'.'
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
  el('Scale').textContent=sort==='loss'?'Loss count · darker cells show higher loss rates':
    'Score difference in points · green is a gain, orange is a loss'
  const head=node('tr')
  for(const name of ['Opponent',...keys.map(label),'All']){
    const th=node('th',name)
    th.scope='col'
    head.append(th)
  }
  el('Head').replaceChildren(head)
  const groups=Object.entries(rows).map(([k,r])=>({...r,...studyData.classes[k]}))
  const value=r=>sort==='loss'?-r.after.l:sort==='gain'?-r.delta.mean:r.delta.mean
  groups.sort((a,b)=>value(a)-value(b)||a.name.localeCompare(b.name))
  el('Body').replaceChildren()
  const controls=[]
  for(const r of groups){
    const tr=node('tr'),header=node('th',r.name)
    header.scope='row'
    tr.append(header)
    for(const k of [...keys,'all']){
      const s=score(k==='all'?r.grid.flat():r.values[k])
      const amount=sort==='loss'?s.l:s.delta
      const text=sort==='loss'?String(amount):amount>0?'+'+amount:amount<0?'−'+Math.abs(amount):'0'
      const b=node('button',text),td=node('td')
      const fraction=Math.abs(amount)/s.total
      if(amount){
        const rgb=sort!=='loss'&&amount>0?'9,122,89':'191,71,30'
        b.style.background='rgba('+rgb+','+Math.min(1,.16+fraction*.94)+')'
        if(fraction>=.54)b.style.color='white'
      }
      const desc=r.name+' · '+label(k)+' · '+s.l+' losses in '+s.total+
        ' games · '+text+(sort==='loss'?' losses':' points relative to Orrery')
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
