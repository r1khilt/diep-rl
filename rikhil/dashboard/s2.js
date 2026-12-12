const $=id=>document.getElementById(id)
const load=async file=>(await fetch(file+'.json')).json()
const [d,log,fresh,response]=await Promise.all(['s2','training','fresh','response'].map(load))
const names=['Legacy','G12','Scout'],palette=['#ff9479','#b7acfc','#7affbd']
const format=t=>[Math.floor(t/1500),Math.floor(t/25)%60].map(n=>String(n).padStart(2,'0')).join(':')
const count=games=>games.filter(g=>g.players[0].tank===14).length
const won=[...d.solo.Scout,...fresh].filter(g=>g.players[0].tank===14).map(r=>r.ticks).sort((a,b)=>a-b)
const median=(won[Math.floor((won.length-1)/2)]+won[Math.floor(won.length/2)])/2
$('stats').innerHTML=[
 ['Scout · level 45',won.length+'/10','Full-size solo runs'],
 ['Median unlock',format(median),'Simulation time · mm:ss'],
 ['Series 02 training',log.games+response.games,'480 curriculum · 280 response'],
 ['League matches',d.matches.length,'4 policies · seats swapped']
].map(([k,v,s])=>'<div><small>'+k+'</small><b>'+v+'</b><p>'+s+'</p></div>').join('')
$('status').textContent='● LOCAL  /  SERIES 02'
const trials=d.solo.Legacy.map((g,i)=>({seed:g.seed,runs:names.map(n=>d.solo[n][i])}))
const label=p=>p.tank===14?'Penta':p.alive?'Time limit':'KO'
$('trial').innerHTML='<thead><tr><th>Seed</th>'+names.map(n=>'<th>'+n+'</th>').join('')+'</tr></thead><tbody>'+
trials.map(({seed,runs},i)=>'<tr><td><button>'+seed+'</button></td>'+runs.map(({players:[p],ticks})=>
  '<td class="'+(p.tank===14?'green':!p.alive?'bad':'')+'">'+(p.tank===14?'<b>'+format(ticks)+'</b>':'Lv '+p.level+(p.alive?'':' KO'))+'</td>').join('')+'</tr>').join('')+'</tbody>'
$('summary').textContent='Times show the Penta Shot unlock. Other cells show the final level. Pick a seed to compare the routes.'
$('fresh').textContent='Fresh check · Scout reached Penta Shot on '+count(fresh)+' of '+fresh.length+' additional seeds.'
let index=0,playing=false,start,elapsed
const slider=$('scrub')
function draw(){
  const tick=Number(slider.value)
  $('clock').textContent=format(tick)+' / 16:00'
  const routes=trials[index].runs.map(({path,ticks,players:[p]},i)=>{
    const points=path.slice(0,1+Math.min(path.length-1,Math.floor(tick/40)+(tick>=ticks&&ticks%40?1:0)))
    const [,[x,y,level,score]]=points.at(-1)
    const px=u=>123+u/101
    const color=palette[i]
    const text=tick>=ticks?label(p):'LV '+level
    const trail=points.map(([,[a,b]])=>px(a).toFixed(1)+','+px(b).toFixed(1)).join(' ')
    return '<g transform="translate('+i*248+',0)"><text x="10" y="22" font-weight="bold" fill="'+color+'">'+names[i]+'</text><text x="235" y="22" text-anchor="end" font-size="14" fill="white">'+text+'</text>'+
    '<rect x="8" y="36" width="230" height="230" rx="8" fill="#081e24" stroke="#315058"/>'+
    '<rect x="12" y="40" width="222" height="222" fill="url(#grid)"/><path d="M123 40V262M12 151H234" stroke="#1c3941"/>'+
    '<polyline transform="translate(0,28)" points="'+trail+'" fill="none" stroke="'+color+'" stroke-width="1.35" opacity=".75"/>'+
    '<circle cx="'+px(x)+'" cy="'+(px(y)+28)+'" r="7" fill="'+color+'" opacity=".25"/><circle cx="'+px(x)+'" cy="'+(px(y)+28)+'" r="3.7" fill="'+color+'" stroke="white"/>'+
    '<text x="10" y="293" font-family="monospace" font-size="15">'+score.toLocaleString('en-US')+' XP</text><text x="235" y="293" text-anchor="end" fill="'+color+'">Lv '+level+'</text></g>'
  })
  $('field').innerHTML='<svg viewBox="0 0 742 309" fill="#e0ebea" font-size="17" role="img" aria-label="Three farming routes and current levels"><defs><pattern id="grid" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#25434e"/></pattern></defs>'+routes.join('')+'</svg>'
}
function pause(){
  playing=false
  cancelAnimationFrame(elapsed)
  $('play').textContent=+slider.value===24000?'↺ Replay':'▶ Play'
}
function advance(){
  if(!playing)return
  slider.value=Math.min(24000,(performance.now()-start)*.8)
  draw()
  if(+slider.value>=24000)pause()
  else elapsed=requestAnimationFrame(advance)
}
$('play').onclick=()=>{
  if(playing)return pause()
  if(+slider.value===24000)slider.value=0
  playing=true
  $('play').textContent='Ⅱ Pause'
  start=performance.now()-slider.value/.8
  advance()
}
slider.oninput=()=>{pause();draw()}
function choose(i){
  index=i
  $('pick').selectedIndex=i
  slider.value=24000
  pause()
  document.querySelectorAll('#trial tbody tr').forEach((row,j)=>row.classList.toggle('chosen',i===j))
  draw()
}
trials.forEach((t,i)=>{
  $('pick').add(new Option('Seed '+t.seed,i))
  $('trial').tBodies[0].rows[i].onclick=()=>choose(i)
})
$('pick').onchange=()=>choose($('pick').selectedIndex)
choose(0)
const roster=Object.keys(d.roster)
let a=1,b=0
function tally(results){
  const w=results.filter(v=>v>0).length,l=results.filter(v=>v<0).length,n=results.length
  return {w,l,t:n-w-l,n,score:.5+(w-l)/(2*n)}
}
function record(i,j){
  const mode=$('mode').selectedIndex
  return tally(d.matches.filter(r=>r.a===Math.max(i,j)&&r.b===Math.min(i,j)&&(!mode||r.stress===(mode===2))).map(g=>g.a===i?g.result:-g.result))
}
function matrix(){
  const m=$('league')
  m.innerHTML='<span>↘</span>'+roster.map(n=>'<span>'+n+'</span>').join('')
  roster.forEach((name,i)=>{
    m.insertAdjacentHTML('beforeend','<span>'+name+'</span>')
    roster.forEach((other,j)=>{
      const btn=document.createElement('button')
      const r=record(i,j)
      if(!r.n){btn.disabled=true;btn.textContent='—'}
      else{
        btn.textContent=Math.round(100*r.score)+'%'
        btn.style.background=r.score>.5?'hsl(157 55% '+(90-160*(r.score-.5))+'%)':r.score===.5?'#e8f0ea':'hsl(13 88% '+(94-100*(.5-r.score))+'%)'
        btn.title=name+' vs '+other+' · '+r.w+'W '+r.l+'L '+r.t+'D'
        btn.setAttribute('aria-label',btn.title)
        btn.onclick=()=>{a=i;b=j;matrix();m.querySelector('.selected').focus({preventScroll:true})}
        if(a===i&&b===j)btn.className='selected'
      }
      m.append(btn)
    })
  })
  const r=record(a,b)
  $('breakdown').innerHTML='<div class="row"><b>'+roster[a]+' vs. '+roster[b]+'</b><span class="tag mono">'+r.n+' games</span></div><div class="meters">'+[r.w,r.t,r.l].map(n=>'<div style="flex:'+n+'"></div>').join('')+'</div><p>'+r.w+' W &nbsp; / &nbsp; '+r.t+' D &nbsp; / &nbsp; '+r.l+' L · Time limits count as draws.</p>'
}
$('mode').onchange=matrix
matrix()
$('mix').innerHTML=d.meta.weights.map((w,i)=>'<span class="tag">'+roster[i]+' '+(w*100).toFixed(2)+'%</span>').join('')
$('stages').innerHTML='<table style="margin-bottom:24px"><tr><th>Stage</th><th>Starts</th><th>Runs</th><th>Ticks</th></tr>'+[[0,3],[3,6],[6,12]].map(([lo,hi])=>
  '<tr><td>G'+(lo+1)+'–'+hi+'</td><td>Lv '+log.history[lo].stage+'</td><td>'+((hi-lo)*40)+'</td><td>'+(log.history[hi-1].ticks-(log.history[lo-1]?.ticks??0)).toLocaleString('en-US')+'</td></tr>').join('')+'</table>'
const duels=await load('duels')
const duel=tally(duels.map(r=>r.result))
$('duelSummary').textContent=duel.w+' wins, '+duel.l+' losses and '+duel.t+' draw against Legacy in full-map duels. Four seeds, two seats each, normal XP and a 16-minute cap.'
const rows=(matches,i)=>{
  const {w,l,t}=tally(matches.map(r=>r.result))
  return '<tr><td>'+['Scout','Scaled map','Relay'][i]+'</td><td>'+w+'</td><td>'+l+'</td><td>'+t+'</td></tr>'
}
{
  const {matches}=response
  $('ablation').innerHTML='<tr><th>vs Legacy</th><th>Wins</th><th>Losses</th><th>Draws</th></tr>'+matches.map(rows).join('')
  $('compact').textContent='Fresh small-map test · 10 seeds, both seats. Scaled map adjusts Scout’s boundary and center distances. Relay also tunes the combat and farming parameters against the league leader.'
}

const contest = await load('contest')
const number = n => Math.round(n).toLocaleString('en-US')
const row = cells => '<tr>' + cells.map(c=>'<td>'+c+'</td>').join('') + '</tr>'
const header = cells => '<thead><tr>' + cells.map(c=>'<th>'+c+'</th>').join('') + '</tr></thead>'
function race() {
  const key = $('fixture').value
  const records = contest[key]
  const labels = key === 'mirror' ? ['Relay A','Relay B'] : ['Relay','Legacy']
  const n = records.length
  const sum = fn => records.reduce((s,g)=>s+Number(fn(g)),0)
  const unique = new Set(records.map(g=>g.seed)).size
  const who = key === 'mirror' ? 'Two copies of Relay, one run per seed' : 'Seats swapped on every seed'
  const limit = key === 'small' ? '100 shapes · 3-minute limit' : '1,000 shapes · 16-minute limit'
  $('raceSummary').textContent = n+' games on '+unique+' seeds · '+who+' · '+limit
  $('race').innerHTML = header(['Player','First to 1k XP','More shape XP','Avg. shape XP','Penta Shot','Wins'])+
    labels.map((name,i)=>{
      const first = sum(({farming:f})=>(f[i].first1000??Infinity)<(f[1-i].first1000??Infinity))
      const lead = sum(({farming:f})=>f[i].polygonXP>f[1-i].polygonXP)
      const penta = sum(g=>!!g.players[i].milestones[14])
      const wins = sum(g=>g.players[i].alive && !g.players[1-i].alive)
      return row(['<b>'+name+'</b>',first+'/'+n,lead+'/'+n,number(sum(g=>g.farming[i].polygonXP)/n),penta+'/'+n,wins+'/'+n])
    }).join('')
  const total = sum(({farming:[a,b]})=>a.polygons+b.polygons)
  const shared = sum(({farming:[a,b]})=>a.shared+b.shared)
  $('overlap').textContent = 'Both players damaged '+number(shared)+' of the '+number(total)+' shapes they collected. A tie or an unreached milestone gives neither player a lead.'
  $('raceLog').innerHTML = header(['Seed · seat','Time to 1k','Shape XP','Final level','Penta Shot','Winner'])+
    records.map(({seed,seat,players,farming})=>{
      const pair = xs=>xs.join(' / ')
      const winner = players[0].alive===players[1].alive ? 'Draw' : labels[players[0].alive?0:1]
      return row([seed+' · '+(seat+1),pair(farming.map(f=>f.first1000?format(f.first1000):'—')),
        pair(farming.map(f=>number(f.polygonXP))),pair(players.map(p=>p.level)),
        pair(players.map(p=>p.milestones[14]?format(p.milestones[14]):'—')),winner])
    }).join('')
}
$('fixture').onchange = race
race()

const [search,openings,fork] = await Promise.all(['search','openings','branch'].map(load))
$('status').textContent='● LOCAL  /  SERIES 03'
function comparison(){
  const quick=$('searchMode').selectedIndex===1
  const experiment=quick?openings:search
  const program=experiment.programs[experiment.choice]
  const title=quick?'Opening':'Sweep'
  $('strategy').textContent=quick
    ?'The opening uses Sweep until the first visible rival or '+program.opening+' score, whichever comes first. Then Relay takes over.'
    :'Sweep looks for clusters of shapes along one heading and follows its target. It keeps farming when a rival is still far away, up to level 30.'
  const results=experiment.stages.at(-1).ranks
  const table=[0,experiment.choice].map(id=>results.find(r=>r.id===id).overall)
  $('comparison').innerHTML=header(['Player','First to 1k','More shape XP','Wins','Losses','Draws'])+table.map((v,i)=>
    row(['<b>'+(i?title:'Relay')+'</b>',v.first+'/'+v.n,v.lead+'/'+v.n,v.win,v.loss,v.draw])).join('')
  $('decision').textContent=experiment.promote ? title+' qualified for a separate head-to-head test.' :
    title+' did not qualify for the final test. The challenger needs more wins, better average shape XP margin and a higher combined score, without a worse win–loss balance against either opponent.'
  const describe=id=>{
    if(!id) return 'Relay'
    const p=experiment.programs[id]
    return p.opening ? 'Stop at '+p.opening+' or contact' : [p.harvest,p.contact,p.travel].join(' · ')
  }
  $('ranked').innerHTML=header(['Strategy','Games','Wins','Losses','Score'])+experiment.stages.at(-2).ranks.map(({id,overall:v,score})=>
    row([describe(id),v.n,v.win,v.loss,score.toFixed(3)])).join('')
}
$('searchMode').onchange=comparison
comparison()
$('forkInfo').textContent='Selection seed '+fork.seed+' · Branch at '+format(fork.pivot)+' · Shape XP at game end'
$('fork').innerHTML='<svg viewBox="0 0 430 284" role="img" aria-label="Relay and Sweep paths from the same checkpoint">'+
  [fork.base,fork.alternative].map(({path,result,xp,ticks},i)=>{
    const xy=p=>[105+p[0]/36,134+p[1]/36]
    return '<g transform="translate('+i*218+',0)" fill="white" font-size="14">'+
      '<text x="6" y="24">'+(i?'Sweep':'Relay')+'</text><text text-anchor="end" x="204" y="24">'+(result>0?'Win':result<0?'Loss':'Draw')+' · '+format(ticks)+'</text>'+
      '<rect x="6" y="35" width="198" height="198" fill="#081e24" stroke="#315058" rx="8"/>'+
      '<path d="M6 134H204 M105 35V233" stroke="#25434e"/>'+
      [1,2].map((k,j)=>{
        const color=j?'#ff9479':'#7affbd'
        const line=path.map(p=>xy(p[k]).join(',')).join(' ')
        const [x,y]=xy(path[0][k]),[ex,ey]=xy(path.at(-1)[k])
        return '<polyline points="'+line+'" fill="none" stroke="'+color+'" stroke-width="2"/>'+
          '<circle cx="'+x+'" cy="'+y+'" r="4" fill="none" stroke="white"/><circle cx="'+ex+'" cy="'+ey+'" r="4" fill="'+color+'"/>'+
          '<text x="'+(j?204:6)+'" text-anchor="'+(j?'end':'start')+'" y="257" fill="'+color+'">'+number(xp[j])+' XP</text>'
      }).join('')+'</g>'
  }).join('')+'</svg>'

const verify=await load('verification')
const checkLine = games => {
  const r=tally(games.map(g=>g.result))
  return r.w+'W / '+r.l+'L / '+r.t+'D'
}
$('verify').textContent='Opening vs. Relay on 24 new seeds, both seats. Standard physics · '+checkLine(verify.filter(g=>!g.options.damageScale))+
  '. Randomized physics (±5%) · '+checkLine(verify.filter(g=>g.options.damageScale))+'. Half of each group includes lag. The opening had 21 wins and 23 losses overall, so Relay remains the default.'
