const get=id=>document.getElementById(id)
const list=get('list'),input=get('find'),play=get('play')
const filters=[...document.querySelectorAll('button[data-mode]')]
const limited=r=>r.inputTicks>0||r.stride>1||r.drop>0
const tag=r=>r.mirror?'Mirror':limited(r)?'Delayed':r.featured?'Quick play':'Full speed'
const modes={all:()=>true,limited,mirror:r=>r.mirror,native:r=>!limited(r)}
let roster=[],rows=[],mode='all',selected
function pick(row,scroll=false){
  const old=selected&&get('option-'+selected.id)
  old?.setAttribute('aria-selected','false')
  selected=row
  const current=get('option-'+row.id)
  current.setAttribute('aria-selected','true')
  list.setAttribute('aria-activedescendant',current.id)
  if(scroll){
    if(current.offsetTop<list.scrollTop)list.scrollTop=current.offsetTop
    else if(current.offsetTop+current.offsetHeight>list.scrollTop+list.clientHeight)
      list.scrollTop=current.offsetTop+current.offsetHeight-list.clientHeight
  }
  const [caption,...details]=row.description.split(' · ')
  get('edition').textContent=(details.length?caption:'Local arena')+(row.mirror?' · Mirror match':'')
  get('chosen').textContent=row.name
  get('about').textContent=details.length?details.join(' · '):caption
  get('build').textContent=row.human??(row.mirror?'Spread Shot':'Penta Shot')
  get('frames').textContent=row.drop?Math.round(row.drop*100)+'% loss':(25/row.stride)+' Hz'
  get('delay').textContent=row.inputTicks?row.inputTicks*40+' ms':'None added'
  get('go').textContent='Play '+row.name
  play.href='/play/'+row.id+'/'
  history.replaceState(null,'','/bots/?opponent='+row.id)
}
function filter(prefer){
  const words=input.value.toLowerCase().trim().split(/\s+/)
  rows=roster.filter(r=>modes[mode](r)&&words.every(w=>
    [r.name,r.id,r.description,tag(r)].join(' ').toLowerCase().includes(w)))
  get('count').textContent=rows.length+' of '+roster.length
  get('message').hidden=!!rows.length
  get('message').textContent='No match. Try a shorter search or select All bots.'
  play.hidden=!rows.length
  list.hidden=!rows.length
  list.removeAttribute('aria-activedescendant')
  list.replaceChildren(...rows.map(row=>{
    const element=document.createElement('button'),label=document.createElement('span')
    element.type='button'
    element.tabIndex=-1
    element.id='option-'+row.id
    element.setAttribute('role','option')
    element.setAttribute('aria-selected','false')
    label.className='tag'
    label.textContent=tag(row)
    element.append(row.name,label)
    element.addEventListener('click',()=>{
      pick(row)
      list.focus({preventScroll:true})
    })
    return element
  }))
  list.scrollTop=0
  if(rows.length)pick(rows.find(r=>r.id===prefer)??rows[0],true)
  else{
    get('chosen').textContent='No opponent selected'
    for(const id of ['about','edition','build','frames','delay'])get(id).textContent='—'
    play.removeAttribute('href')
  }
}
function navigate(e){
  if(e.altKey||e.metaKey||e.ctrlKey||!rows.length)return
  const i=rows.indexOf(selected)
  if(e.key==='Enter'){
    e.preventDefault()
    play.click()
    return
  }
  const move={ArrowDown:i+1,ArrowUp:i-1}
  if(e.target===list)Object.assign(move,{Home:0,End:rows.length-1})
  if(Object.hasOwn(move,e.key)){
    e.preventDefault()
    pick(rows[Math.max(0,Math.min(rows.length-1,move[e.key]))],true)
  }
}
try{
  const res=await fetch('/api/opponents')
  if(!res.ok)throw Error('Could not load rooms')
  roster=await res.json()
  filter(new URL(location.href).searchParams.get('opponent'))
  input.addEventListener('input',()=>filter(selected?.id))
  for(const button of filters)button.addEventListener('click',()=>{
    mode=button.dataset.mode
    for(const other of filters)other.setAttribute('aria-pressed',String(other===button))
    filter(selected?.id)
  })
  for(const node of [input,list])node.addEventListener('keydown',navigate)
  document.addEventListener('keydown',e=>{
    if(e.key==='/'&&!e.metaKey&&!e.altKey&&!e.ctrlKey&&e.target!==input){
      e.preventDefault()
      input.focus()
      input.select()
    }
  })
}catch{
  get('chosen').textContent='Unable to load opponents'
  get('about').textContent='Reload this page or return to Quick play.'
  input.disabled=true
  filters.forEach(q=>q.disabled=true)
  play.hidden=true
}
