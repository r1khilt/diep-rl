import {breakdown,score} from './study-score.js'
import {picker} from './study-index.js'

const el=id=>document.getElementById(id)
const node=(tag,text,style)=>{
  const n=document.createElement(tag)
  if(text!==undefined)n.textContent=text
  if(style)n.className=style
  return n
}
const sign=v=>v>1e-8?'gain':v< -1e-8?'loss':''
const pp=v=>(v>1e-8?'+':v< -1e-8?'−':'')+(100*Math.abs(v)+1e-10).toFixed(2)
const pct=v=>(100*v+1e-10).toFixed(2)+'%'
const fmt=x=>x.toLocaleString('en-US')
const title=x=>x.replace(/([a-z])([A-Z0-9])/g,'$1 $2').replace(/^./,c=>c.toUpperCase())
const names={center:'Standard',physics:'Physics shift',jitter:'Jitter',burst:'Burst loss',
  near:'Near + delay',far:'Far + delay',short:'Short delay',clean:'Clean large map',
  sampled:'Sampled large map',half:'Half rate',uneven:'Uneven',loss:'Frame loss'}
const label=(k,id)=>k==='condition'?(names[id]||title(id)):title(id)
const outcomes={L:'Loss',D:'Draw',W:'Win'}
const params=new URLSearchParams(location.search)
let study,loadStudy,shown,axis=params.get('axis')==='enemy'?'enemy':'condition'
function options(key,items,value){
  const e=el(key)
  e.replaceChildren(...items.map(([k,v])=>new Option(v,k)))
  if(items.some(([id])=>id===value))e.value=value
}
function select(id,value){
  const e=el(id)
  if([...e.options].some(o=>o.value===value))e.value=value
}
async function choose(initial=false){
  const id=el('study').value
  el('message').textContent='Loading the paired records…'
  el('message').hidden=false
  let next
  try{
    next=await loadStudy(id)
  }catch(error){
    if(!shown)throw error
    el('study').value=shown
    el('message').textContent='Could not open that comparison. The previous study is still selected.'
    return
  }
  if(!next)return
  study=next
  shown=id
  const players=study.players.map(k=>[k,title(k)])
  options('candidate',players,study.after)
  options('reference',players,study.base)
  for(const id of ['enemy','condition']){
    const keys=[...new Set(study.cells.map(c=>c[id]))].sort((a,b)=>label(id,a).localeCompare(label(id,b)))
    options(id,[['',id==='enemy'?'All opponents':'All settings'],...keys.map(k=>[k,label(id,k)])],'')
  }
  if(initial){
    for(const key of ['candidate','reference','enemy','condition'])select(key,params.get(key))
    if(el('candidate').value===el('reference').value){
      el('candidate').value=study.after
      el('reference').value=study.base
    }
  }
  el('note').textContent=study.note
  el('studySource').href='https://github.com/r1khilt/diep-rl/tree/main/rikhil/season7/'+study.family
  el('plotRows').scrollTop=0
  render()
  el('message').hidden=true
}
function drawScores(candidate,prior,r){
  el('sample').textContent=fmt(r.starts*2)+' games each · '+fmt(r.starts)+' paired starts'
  el('lead').textContent=pp(r.delta)+' pp'
  el('lead').className=sign(r.delta)
  el('interval').textContent='95% interval from '+pp(r.lo)+' to '+pp(r.hi)+' points'
  el('interpret').textContent=r.starts<20?'Small sample. Inspect more opponents or settings before drawing a conclusion.':
    r.lo<=0&&r.hi>=0?'The interval includes zero. This selection has no clear winner.':
    title(r.delta>0?candidate:prior)+' scored higher on these starts.'
  const scores=el('scores')
  scores.replaceChildren()
  for(const [name,total,counts] of [[candidate,r.av,r.after],[prior,r.bv,r.base]]){
    const box=node('div'),row=node('div',undefined,'score'),bar=node('div',undefined,'bar')
    const [l,d,w]=counts
    row.append(node('b',title(name)),node('span',fmt(w)+' W  /  '+fmt(l)+' L  /  '+fmt(d)+' D'),node('strong',pct(total)))
    for(const v of [w,d,l]){
      const item=node('i')
      item.style.width=(100*v/(r.starts*2))+'%'
      bar.append(item)
    }
    box.append(row,bar)
    scores.append(box)
  }
  el('seats').textContent=r.seats.map(([x,y],i)=>'Seat '+(i+1)+'  '+pct(x)+' vs '+pct(y)).join(' · ')
}
function chart(candidate,prior,filter){
  const rows=breakdown(study,candidate,prior,filter,axis)
    .sort((a,b)=>b.delta-a.delta||a.id.localeCompare(b.id))
  const bound=Math.max(.01,Math.ceil(100*Math.max(...rows.map(q=>Math.abs(q.delta)))-1e-9)/100)
  el('negative').textContent='−'+Math.round(bound*100)+' pp'
  el('positive').textContent='+'+Math.round(bound*100)+' pp'
  el('axisLabel').textContent=axis==='enemy'?'Opponent':'Setting'
  el('scope').textContent=fmt(rows[0].starts*2)+' games per row'
  el('hint').textContent='Each row compares '+title(candidate)+' with '+title(prior)+'. Select a row to filter. Select it again to clear.'
  el('byCondition').setAttribute('aria-pressed',axis==='condition')
  el('byEnemy').setAttribute('aria-pressed',axis==='enemy')
  const plot=el('plotRows'),top=plot.scrollTop,buttons=[]
  for(const r of rows){
    const b=node('button',undefined,'gridRow')
    const name=label(axis,r.id)
    b.title=name+' · '+pct(r.av)+' versus '+pct(r.bv)+' · '+fmt(2*r.starts)+' games'
    b.setAttribute('aria-label',b.title)
    b.setAttribute('aria-pressed',r.id===filter[axis])
    const left=node('span',undefined,'track left'),right=node('span',undefined,'track'),bar=node('i')
    bar.style.width=Math.min(100,100*Math.abs(r.delta)/bound)+'%'
    if(Math.abs(r.delta)>1e-8)bar.style.minWidth='1px'
    ;(r.delta<0?left:right).append(bar)
    b.append(node('span',name),left,right,node('strong',pp(r.delta),sign(r.delta)))
    b.onclick=()=>{
      el(axis).value=filter[axis]===r.id?'':r.id
      render()
      el('plotRows').children[buttons.indexOf(b)]?.focus({preventScroll:true})
    }
    buttons.push(b)
  }
  plot.replaceChildren(...buttons)
  plot.scrollTop=top
}
function* selected(candidate,prior,filter){
  const a=study.players.indexOf(candidate),b=study.players.indexOf(prior)
  for(const c of study.cells){
    if(filter.condition&&filter.condition!==c.condition||filter.enemy&&filter.enemy!==c.enemy)continue
    for(let i=0;i<study.n*2;i++)
      yield [c.seed+(i>>1)*(c.step??1),i%2,c.enemy,c.condition,c.values[a][i],c.values[b][i]]
  }
}
function matrix(candidate,prior,filter,r){
  const mat=el('matrix'),keys='WDL'
  el('conversions').textContent=fmt(r.positive)+' improved, '+fmt(r.negative)+' worsened and '+
    fmt(2*r.starts-r.negative-r.positive)+' stayed the same. Rows show '+title(prior)+', columns show '+title(candidate)+'.'
  mat.replaceChildren(node('span','From ↓ / To →'))
  for(const k of keys)mat.append(node('span',outcomes[k]))
  let first,changed
  for(const x of keys){
    mat.append(node('span',outcomes[x]))
    for(const y of keys){
      const j='LDW'.indexOf(x),k='LDW'.indexOf(y),n=r.grid[j][k]
      const btn=node('button',fmt(n),sign(k-j))
      btn.disabled=!n
      btn.setAttribute('aria-label',outcomes[x]+' to '+outcomes[y]+', '+n+' games')
      btn.setAttribute('aria-pressed','false')
      btn.onclick=()=>{
        for(const b of mat.querySelectorAll('button'))b.setAttribute('aria-pressed',b===btn)
        el('pairTitle').textContent=outcomes[x]+' → '+outcomes[y]+' · '+Math.min(n,3)+' of '+fmt(n)+' games'
        const box=el('matches')
        box.replaceChildren()
        for(const [seed,seat,e,c,u,v] of selected(candidate,prior,filter)){
          if(u!==y||v!==x)continue
          const row=node('div')
          row.append(node('span',seed+' / seat '+(seat+1)),node('span',title(e)+' · '+label('condition',c)))
          box.append(row)
          if(box.childElementCount===3)break
        }
      }
      mat.append(btn)
      if(n&&!first)first=btn
      if(n&&j!==k&&(!changed||k>j&&changed.className!=='gain'))changed=btn
    }
  }
  ;(changed||first).click()
}
const filters=()=>({enemy:el('enemy').value,condition:el('condition').value})
function render(){
  const a=el('candidate').value,b=el('reference').value,filter=filters(),r=score(study,a,b,filter)
  for(const id of ['candidate','reference'])for(const option of el(id).options)
    option.disabled=option.value===(id==='candidate'?b:a)
  drawScores(a,b,r)
  chart(a,b,filter)
  matrix(a,b,filter,r)
  const url=new URL(location.href)
  url.search=''
  url.searchParams.set('study',shown)
  for(const id of ['candidate','reference','condition','enemy'])if(el(id).value)url.searchParams.set(id,el(id).value)
  if(axis==='enemy')url.searchParams.set('axis',axis)
  history.replaceState(null,'',url)
}
function download(){
  const a=el('candidate').value,b=el('reference').value
  const rows=[['seed','seat_zero_based','opponent','condition',a,b],...selected(a,b,filters())]
  const csv=rows.map(row=>row.join(',')).join('\r\n')+'\r\n'
  const link=node('a')
  link.download=shown+'-'+a+'-vs-'+b+'.csv'
  link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1500)
}
async function loadFile(path){
  const req=await fetch(path)
  if(!req.ok)throw Error('No paired results')
  return req.json()
}
try{
  const index=await loadFile('studies.json')
  loadStudy=picker(index,loadFile)
  options('study',Object.entries(index.studies).map(([k,v])=>[k,v.title]),params.get('study'))
  await choose(true)
  el('study').onchange=()=>choose()
  for(const k of ['reference','candidate','enemy','condition'])el(k).onchange=render
  el('swap').onclick=()=>{
    const a=el('candidate'),b=el('reference'),before=a.value
    a.value=b.value
    b.value=before
    render()
  }
  el('clear').onclick=()=>{
    el('enemy').value=el('condition').value=''
    render()
  }
  el('byCondition').onclick=()=>{axis='condition';el('plotRows').scrollTop=0;render()}
  el('byEnemy').onclick=()=>{axis='enemy';el('plotRows').scrollTop=0;render()}
  el('download').onclick=download
  el('app').hidden=false
}catch(error){
  el('message').textContent='Could not read the paired records. Reload the local dashboard to try again.'
  throw error
}
