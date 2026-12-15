const $=id=>document.getElementById(id)
const put=(id,value)=>{$(id).textContent=value}
const percent=x=>(100*x).toFixed(1)+'%'
const points=x=>(x>0?'+':'')+(100*x).toFixed(1)
const interval=r=>points(r.lo)+' to '+points(r.hi)
const tally=r=>[r.w,r.l,r.d].join('–')
const bar=(name,score,extra='')=>`<div class="bar"><div class="row"><b>${name}</b><span>${extra}</span><em>${percent(score)}</em></div><div class="track"><i style="width:${100*score}%"></i></div></div>`
const captions={
  historical:['How far have we come?','The same opponents and starts used for the day’s Tempo comparison. The original scores stay fixed. Only the new challenger needed a replay.'],
  evolving:['Who handles the new opponents?','One opponent per tank class, selected after training. The entrants play identical starts. The field changes each cycle.'],
  blind:['Do new tactics carry over?','After the entrants were frozen, six opponents received new rules for switching tactics. They played on three unfamiliar maps with different delays. This test is retired after scoring.']
}
const settings={standard:'Centered',arena:'Off-center',lag:'Lag',open:'Open',physics:'Varied physics',crowded:'Shapes',slow:'Fixed delay',gust:'Jitter and faster movement'}
const controls=document.querySelectorAll('[data-panel]')
let data,panel
function show(id){
  panel=data.panels[id]
  controls.forEach(b=>b.setAttribute('aria-pressed',b.dataset.panel===id))
  const {n,modes}=panel.schedule,starts=n*modes.length
  put('schedule',panel.opponents.length+' opponents · '+starts+' starts · '+panel.ranking[0].games.toLocaleString('en-US')+' games per bot')
  put('purpose',captions[id][0]);put('explain',captions[id][1])
  $('ranking').innerHTML=panel.ranking.map(r=>bar(r.name,r.score,tally(r)+' W–L–D')).join('')
  const d=panel.ranking.find(r=>r.name==='Challenger').delta
  put('margin','Challenger ('+data.challenger+') vs. Tidal  ·  '+points(d.mean)+' points. The paired 95% interval runs from '+interval(d)+' points.'+(d.lo<=0&&d.hi>=0?' No clear lead.':''))
  $('setting').replaceChildren(new Option('All settings',''),...modes.map(m=>new Option(settings[m],m)))
  put('detail','The rows show opponents. Scores are from the column player’s perspective. Filtering changes the table below.'+(id==='evolving'?' A dot marks an opponent whose policy changed during training.':''))
  matrix()
}
function matrix(){
  const {ranking,opponents,schedule:{n,modes}}=panel
  const k=modes.indexOf($('setting').value)
  const stats=(r,j)=>{
    if(k<0)return r.by[j]
    const index=(k*opponents.length+j)*2*n
    const a=r.outcomes.slice(index,index+2*n),w=a.filter(v=>v===1).length,d=a.filter(v=>!v).length
    return {w,d,l:a.length-w-d,score:(w+d/2)/a.length}
  }
  $('heads').innerHTML='<tr><th>Opponent</th>'+ranking.map(r=>'<th>'+r.name+'</th>').join('')+'</tr>'
  $('matrix').innerHTML=opponents.map((o,j)=>'<tr><td>'+o.id+(o.changed?' •':'')+'<span>'+o.tank+'</span></td>'+ranking.map((r,i)=>{
    const {score}=stats(r,j),shade=score>=.5?'150,47%,'+(96-40*(score-.5))+'%':'18,82%,'+(83+25*score)+'%'
    return `<td><button data-row="${j}" data-col="${i}" aria-label="${r.name} against ${o.id}, ${percent(score)}" style="background:hsl(${shade})">${percent(score)}</button></td>`
  }).join('')+'</tr>').join('')
  for(const button of $('matrix').querySelectorAll('button')){
    button.onclick=()=>{
      $('matrix').querySelector('.chosen')?.classList.remove('chosen')
      button.classList.add('chosen')
      const {row,col}=button.dataset,r=ranking[+col],s=stats(r,+row)
      put('cell',r.name+' vs. '+opponents[row].id+'  ·  '+s.w+' wins, '+s.l+' losses, '+s.d+' draws  ·  '+percent(s.score)+' score')
    }
  }
  $('matrix').querySelector('button').click()
}
function training(){
  const j=+$('generation').value,r=data.rounds[j]
  $('lineages').innerHTML=data.roles.map(role=>'<div class="line"><b>'+role+'</b>'+data.lines.filter(l=>l.role===role).map((l,i)=>
    `<button class="${l.rounds[j]?'filled':''}" data-id="${l.id}" title="${l.id}" aria-label="${l.id}, ${l.rounds[j]?'accepted':'kept parent'}">${i+1}</button>`).join('')+'</div>').join('')
  for(const button of $('lineages').querySelectorAll('button')){
    button.onclick=()=>{
      $('lineages').querySelector('.chosen')?.classList.remove('chosen')
      button.classList.add('chosen')
      const line=data.lines.find(l=>l.id===button.dataset.id)
      put('agent',[line.id,line.tank,line.ppo?'PPO':'Parameter search',line.rounds.filter(Boolean).length+' changes in '+data.rounds.length+' rounds','Round '+(j+1)+' '+(line.rounds[j]?'accepted':'kept parent')].join('  ·  '))
    }
  }
  $('lineages').querySelector('[data-id="'+r.challenger+'"]').click()
  put('round',r.accepted+' of '+data.lines.length+' agents improved on their training games. '+r.challenger+' scored '+percent(r.after)+' against the training pool. The incumbent scored '+percent(r.before)+'. '+(r.promoted?'The challenger became the training leader.':'The incumbent stayed in place.'))
}
function selection(q){
  const d=q.score.delta
  const average=a=>a.reduce((s,v)=>s+(1+v)/2,0)/a.length
  put('gateSummary',q.candidates+' candidates competed for eight places against Tidal, Pioneer and Orbit. Each winner then faced Tempo, Pulse and Tidal on fresh starts. The table shows those confirmation scores, from the opponents’ perspective.')
  $('gateRows').innerHTML=q.cells.map(c=>{
    const a=average(c.before),b=average(c.after)
    return `<tr><td>${c.tank}</td><td>${c.index?'Replace':'Keep'}</td><td>${percent(a)}</td><td>${percent(b)}</td><td class="${b<a?'bad':'green'}">${points(b-a)} pp</td></tr>`
  }).join('')
  put('gateNote','The field went from '+percent(q.score.before.score)+' to '+percent(q.score.after.score)+'. The change was '+points(d.mean)+' points, with a paired 95% interval of '+interval(d)+'. Unchanged entries reuse their results. '+(d.lo>0?'The new group qualified.':'The original group stays in training.'))
  $('selection').hidden=false
}
async function start(){
  const response=await fetch('population.json')
  if(!response.ok)throw Error('Results unavailable')
  data=await response.json()
  put('cycle','Series 07  /  Cycle '+data.epoch)
  for(const b of controls)b.onclick=()=>show(b.dataset.panel)
  $('setting').onchange=matrix
  const {after,before,delta}=data.pressure
  put('change',points(delta.mean)+' points')
  $('strength').innerHTML=bar('Starting opponents',before.score)+bar('Evolved opponents',after.score)
  put('uncertainty','Opponent scores against Tempo, Pulse and Tidal across '+before.games.toLocaleString('en-US')+' games per group. Higher means a tougher field. The paired 95% interval runs from '+interval(delta)+' points.'+(delta.lo<=0&&delta.hi>=0?' The direction is uncertain.':''))
  put('trainingTitle',data.lines.length+' agents · '+data.training.jobs.toLocaleString('en-US')+' games')
  $('generation').replaceChildren(...data.rounds.map((r,i)=>new Option(String(i+1),String(i))))
  $('generation').value=String(data.rounds.length-1)
  $('generation').onchange=training
  put('freeze','Entrant and schedule fingerprint  ·  '+data.lock)
  show('evolving');training()
  $('app').hidden=false
  const check=await fetch('population-selection.json')
  if(check.ok)selection(await check.json())
}
start().catch(error=>{$('error').hidden=false;put('error','Could not load the league. '+error.message)})
