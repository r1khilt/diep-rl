// Scores always use the entrant's perspective, including when a rival is selected.
const $=id=>document.getElementById(id)
const put=(id,text)=>{$(id).textContent=text}
const fmt=n=>n.toLocaleString('en-US')
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const percent=x=>(100*x).toFixed(1)+'%'
const signed=x=>(x<-.0005?'−':x>=.0005?'+':'')+(100*Math.abs(x)).toFixed(1)
const record=a=>[a.w,a.l,a.d].map(fmt).join('–')
const full=a=>fmt(a.w)+' wins, '+fmt(a.l)+' losses, '+fmt(a.d)+' draws'
const track=score=>`<span class="track" aria-hidden="true"><b style="width:${score*100}%"></b></span>`

function pool(rows){
  let w=0,l=0,d=0
  for(const row of rows){
    if(![row.w,row.l,row.d].every(v=>Number.isInteger(v)&&v>=0))throw Error('Invalid outcomes')
    w+=row.w;l+=row.l;d+=row.d
  }
  const games=w+l+d
  if(!games)throw Error('Missing games')
  return {w,l,d,games,score:(w+.5*d)/games}
}

let data,player,reference
let lane='all'
const active=c=>lane==='all'||lane==='cross'||c.specialty===lane
const condition=c=>lane==='cross'?(c.specialty==='normal'?'pressure':'normal'):c.specialty
const laneName=c=>data.lanes.find(s=>s.id===condition(c)).name
function applies(row){
  const c=data.challenges.find(c=>c.name===row.enemy)
  return c&&active(c)&&row.lane===condition(c)
}
const results=(name,enemy)=>pool(data.rows.filter(r=>r.player===name&&(!enemy||r.enemy===enemy)&&applies(r)))

function comparison(){
  const before=pool(data.baseline.filter(r=>r.player===player&&applies(r)))
  const after=results(player)
  const diff=after.score-before.score
  put('comparisonType',player==='Tidal'?'Matched benchmark':'Matched benchmark · Follow-up')
  put('comparisonTitle',player+'’s score change')
  put('score',signed(diff))
  put('summary','percentage points')
  $('comparison').innerHTML=[['Original pool',before],['Gauntlet',after]].map(([label,a])=>
    `<div><div class="row"><strong>${label}</strong><small aria-label="${full(a)}">${record(a)} W–L–D</small><strong>${percent(a.score)}</strong></div>${track(a.score)}</div>`
  ).join('')
  const {lo,hi,starts}=data.intervals[player][lane]
  put('context',`${player} faced both fields on the same ${fmt(starts)} starts, playing both sides. A lower score means a harder field. The paired 95% interval spans ${signed(lo)} to ${signed(hi)} points. The specialists originally targeted Tidal.`)
}

function rank(){
  const standings=data.players.map(name=>({name,...results(name)})).sort((a,b)=>b.score-a.score)
  const sizes=standings.map(x=>x.games)
  const coverage=Math.min(...sizes)===Math.max(...sizes)?fmt(sizes[0])+' games per bot':fmt(sizes.reduce((a,b)=>a+b,0))+' games'
  put('schedule',data.challenges.filter(active).length+' opponents · '+coverage)
  const columns='<small class="ranks"><span>Bot</span><span>W–L–D</span><span></span><span>Score</span></small>'
  $('ranking').innerHTML=columns+standings.map(a=>`
    <button class="ranks" aria-pressed="${a.name===player}" aria-label="Inspect ${escape(a.name)}, ${full(a)}, score ${percent(a.score)}">
      <span>${escape(a.name)}</span><span>${record(a)}</span>${track(a.score)}<span>${percent(a.score)}</span>
    </button>`).join('')
  $('ranking').querySelectorAll('button').forEach((b,i)=>{b.onclick=()=>choose(standings[i].name)})
}

function choose(id){
  if(id===reference)reference=player
  player=id
  $('player').value=player
  $('reference').replaceChildren(...data.players.filter(p=>p!==player).map(name=>new Option(name,name)))
  $('reference').value=reference
  for(const b of $('ranking').querySelectorAll('button'))b.setAttribute('aria-pressed',b.firstElementChild.textContent===player)
  comparison()
  matchups()
}

function matchupResult(a){
  return `<span class="result"><strong>${percent(a.score)}</strong><span aria-label="${full(a)}">${record(a)}</span>${track(a.score)}</span>`
}
function breakdown(c,a,b){
  const settings=`<span><strong>${escape(laneName(c))}</strong><em>${escape(c[condition(c)])}</em></span>`
  const scores=[[player,a],[reference,b]].map(([name,stats])=>
    `<span><strong>${escape(name)} · ${percent(stats.score)}</strong><em>${full(stats)}</em></span>`
  ).join('')
  return '<div class="lane">'+settings+scores+'</div>'
}

function matchups(){
  const rows=data.challenges.filter(active).map(c=>{
    const a=results(player,c.name),b=results(reference,c.name)
    return {c,a,b,gap:a.score-b.score}
  })
  const order={
    tough:(a,b)=>a.a.score-b.a.score,
    gain:(a,b)=>b.gap-a.gap,
    loss:(a,b)=>b.a.l-a.a.l,
    name:(a,b)=>a.c.name.localeCompare(b.c.name)
  }
  rows.sort(order[$('sort').value])
  put('versus',player+' vs. '+reference)
  put('subtitle','Each bot faced the opponents below. Scores and win–loss–draw records use the named bot’s perspective. The gap is '+player+'’s score minus '+reference+'’s.')
  const labels=`<div class="match labels mono"><span>Opponent</span><span>${escape(player)}</span><span>${escape(reference)}</span><span>Gap</span></div>`
  $('table').innerHTML=labels+rows.map(({c,a,b,gap})=>`
    <details>
      <summary class="match">
        <span class="opponent"><strong>${escape(c.name)}</strong><span>${escape(c.tank)} · ${escape(laneName(c))}</span></span>
        ${matchupResult(a)}${matchupResult(b)}
        <span class="${gap>0?'green':gap<0?'bad':''}">${signed(gap)} pp</span>
      </summary>
      <p class="reason">${escape(c.reason)}</p>
      ${breakdown(c,a,b)}
    </details>`).join('')
}

function changeLane(id){
  lane=id
  for(const b of $('lanes').children)b.setAttribute('aria-pressed',b.dataset.id===id)
  if(lane==='all')put('conditions','Each opponent plays in its specialty. Four use clean controls and four use delayed controls.')
  else if(lane==='cross')put('conditions','Same opponents and starts, reversed conditions. Clean specialists now play with delay and delay specialists play clean.')
  else put('conditions',data.lanes.find(s=>s.id===lane).description)
  rank()
  choose(player)
}

function targetCard(t){
  const reduction=t.lossReduction===null?'No baseline losses':
    percent(Math.abs(t.lossReduction))+(t.lossReduction<0?' more losses':t.lossReduction>0?' fewer losses':' change in losses')
  $('riptide-target').innerHTML=`
    <div><small>Gauntlet · ${t.passed?'Target met':'Target missed'}</small>
      <strong>${reduction}</strong></div>
    <div><b>Riptide lost ${fmt(t.riptideLosses)} of ${fmt(t.games)} games. Jetty lost ${fmt(t.jettyLosses)}.</b>
      <p>The target was at least 90% fewer losses, or ${fmt(t.maxLosses)} at most, plus a higher score than Jetty.</p></div>`
}

function opponentTable(title,rows,players){
  const head=players.map(name=>`<th scope="col">${escape(name)}</th>`).join('')
  const body=Object.entries(rows).map(([enemy,scores])=>{
    const cells=players.map(name=>{
      const a=scores[name]
      return `<td><b>${percent(a.score)}</b><span aria-label="${full(a)}">${record(a)}</span></td>`
    }).join('')
    return `<tr><th scope="row">${escape(enemy)}</th>${cells}</tr>`
  }).join('')
  return `<table><caption>${title}</caption><thead><tr><th scope="col">Opponent</th>${head}</tr></thead><tbody>${body}</tbody></table>`
}

// Both follow-ups use their own starts, separate from the standings above.
async function showPanel(primary,rivals){
  const id=primary.toLowerCase(),players=[primary,...rivals]
  const response=await fetch(id+'.json')
  if(!response.ok)return
  const {boards,direct,matchups,outsiders,target}=await response.json()
  const outside=boards.outside?['outside','Outside eight']:['extra','Outside six']
  const fields=[['all','Gauntlet'],['normal','Clean'],['pressure','Delay'],['cross','Cross-check'],outside]
  const table=render=>fields.map(([key,label])=>
    `<tr><th scope="row">${label}</th>${render(boards[key])}</tr>`
  ).join('')
  $(id+'-scores').innerHTML=table(({scores})=>players.map(name=>
    `<td title="${full(scores[name])}">${percent(scores[name].score)}</td>`
  ).join(''))
  $(id+'-gaps').innerHTML=table(({delta})=>rivals.map(name=>{
    const {mean,lo,hi}=delta[name]
    return `<td><strong>${signed(mean)}</strong> <span>[${signed(lo)}, ${signed(hi)}]</span></td>`
  }).join(''))
  $(id+'-direct').innerHTML=rivals.map(name=>{
    const row=direct[name]
    return `<div><strong>vs. ${name}</strong><span aria-label="${full(row)}">${record(row)}</span><b>${percent(row.score)}</b></div>`
  }).join('')
  const starts=boards.all.delta[rivals[0]].starts
  put(id+'-schedule',`Each bot faced the same eight specialists on ${fmt(starts)} fresh starts, playing both sides. The Gauntlet score combines the clean and delay rows.`)
  if(id==='riptide'){
    targetCard(target)
    $('riptide-opponents').innerHTML=opponentTable('Gauntlet specialists',matchups,players)+
      (outsiders?opponentTable('Outside opponents',outsiders,players):'')
  }
  $(id).hidden=false
  $(id+'-link').hidden=false
}

async function init(){
  const response=await fetch('gauntlet.json')
  if(!response.ok)throw Error('No results available')
  data=await response.json()
  if(!data.players.includes('Tidal')||data.players.length<2||!data.challenges.length)throw Error('Missing players')
  for(const [id,name] of [['all','Specialists'],['normal','Clean specialists'],['pressure','Delay specialists'],['cross','Cross-check']]){
    const button=document.createElement('button')
    button.textContent=name
    button.dataset.id=id
    button.onclick=()=>changeLane(id)
    $('lanes').append(button)
  }
  $('player').replaceChildren(...data.players.map(name=>new Option(name,name)))
  $('player').onchange=e=>choose(e.target.value)
  $('reference').onchange=e=>{reference=e.target.value;matchups()}
  $('sort').onchange=matchups
  player='Tidal'
  reference=data.players.filter(p=>p!==player).sort((a,b)=>results(b).score-results(a).score)[0]
  changeLane('all')
  put('method',fmt(data.totalGames)+' simulated duels across both conditions, including each bot’s games against the original eight opponents from the Adversarial league. Scores here may differ against unfamiliar strategies or in live play.')
  put('lock','Schedule fingerprint · '+data.lock)
  $('message').hidden=true
  $('app').hidden=false
  await Promise.allSettled([showPanel('Jetty',['Squall','Beacon']),showPanel('Riptide',['Jetty','Beacon'])])
  if(['#jetty','#riptide'].includes(location.hash))$(location.hash.slice(1)).scrollIntoView()
}
init().catch(error=>{
  console.error(error)
  put('message','Could not load the duel results. Refresh after the benchmark finishes.')
})
