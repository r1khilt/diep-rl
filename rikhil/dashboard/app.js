const $ = id => document.getElementById(id)
const d = await fetch('data.json').then(r=>r.json())
const fmt = n => n.toLocaleString('en-US')
const gen = n => 'G'+String(n).padStart(2,'0')
const eps = [
 ['First contact','Level 1 starts at 6× speed. The trained player farms toward Penta Shot while the baseline closes in.'],
 ['The rematch','Generation 14 takes on the starting policy. Both have the same level 45 build.'],
 ['A costly delay','A loss under randomized delay, jitter and physics. The replay alone can’t isolate the cause.']
]
function show(i,play){
 const url='episodes/0'+(i+1)
 $('title').textContent='0'+(i+1)+' / '+eps[i][0]
 $('caption').textContent=eps[i][1]
 $('video').poster=url+'.jpg'
 $('download').href=$('video').src=url+'.mp4'
 $('video').load()
 Array.from($('playlist').children).forEach((b,j)=>b.className=i===j?'active':'')
 if(play)$('video').play().catch(()=>{})
}
eps.forEach(([name],i)=>{
 const b=document.createElement('button')
 b.textContent='0'+(i+1)+'  '+name
 b.onclick=()=>show(i,true)
 $('playlist').append(b)
})
show(1,false)
function record(a,b,mode=0){
 const pair=d.matrix.find(r=>r.a===Math.max(a,b)&&r.b===Math.min(a,b))
 if(!pair)return null
 const games=pair.games.filter(g=>!mode||g.stress===(mode===2))
 const results=games.map(g=>a===pair.a?g.kill:-g.kill)
 const w=results.filter(n=>n>0).length,l=results.filter(n=>n<0).length,t=results.length-w-l
 return {w,l,t,n:results.length,score:(w+.5*t)/results.length}
}
const last=record(14,0)
$('stats').innerHTML=[
 ['Training matches',fmt(d.combat.games+d.farm.games),'2,688 combat · 480 farming'],
 ['Simulation ticks',fmt(d.combat.ticks+d.farm.ticks),'Training only · 25 ticks/s'],
 ['Generations',d.combat.gen+d.farm.history.length-1,'14 combat · 10 farming'],
 ['G14 vs. G00',Math.round(100*last.w/last.n)+'%',last.w+' wins · '+last.l+' losses · '+last.t+' draws']
].map(([k,v,s])=>'<div><small>'+k+'</small><b>'+v+'</b><p>'+s+'</p></div>').join('')
let a=14,b=0
function matrix(){
 const mode=$('mode').selectedIndex
 const m=$('cells')
 m.innerHTML='<span>↘</span>'+d.gens.map(n=>'<span>'+gen(n)+'</span>').join('')
 for(const x of d.gens){
  m.insertAdjacentHTML('beforeend','<span>'+gen(x)+'</span>')
  for(const y of d.gens){
   const btn=document.createElement('button'),r=record(x,y,mode)
   if(!r){btn.disabled=true;btn.textContent='—'}
   else{
    btn.textContent=Math.round(100*r.score)+'%'
    btn.style.background=r.score>.5?'hsl(158 51% '+(92-115*(r.score-.5))+'%)':r.score===.5?'#e8f0ea':'hsl(15 85% '+(95-49*(.5-r.score))+'%)'
    if(r.score>.8)btn.style.color='white'
    btn.title=gen(x)+' vs '+gen(y)+' · '+r.w+'W '+r.l+'L '+r.t+'D'
    btn.setAttribute('aria-label',btn.title)
    btn.onclick=()=>{a=x;b=y;matrix();$( 'cells').querySelector('.selected').focus({preventScroll:true})}
    if(a===x&&b===y)btn.className='selected'
   }
   m.append(btn)
  }
 }
 const r=record(a,b,mode)
 $('detail').innerHTML='<div class="row"><b>'+gen(a)+' vs. '+gen(b)+'</b><span class="tag mono">'+r.n+' matches</span></div><p><strong class="green">'+r.w+' wins</strong> &nbsp; · &nbsp; <strong class="bad">'+r.l+' losses</strong> &nbsp; · &nbsp; '+r.t+' draws</p><p>Each seed runs twice with seats swapped. Timeouts count as draws.</p>'
}
$('mode').onchange=matrix
matrix()
const labels={range:'Combat · Preferred range',dodge:'Combat · Dodge weight',orbit:'Combat · Orbit weight',avoid:'Farming · Avoidance radius',novelty:'Farming · Exploration weight',engage:'Farming · Engagement range'}
for(const [key,label] of Object.entries(labels))$('param').add(new Option(label,key))
function chart(){
 const k=$('param').value, run=k in d.combat.mu?d.combat:d.farm
 const vals=run.history.map(h=>h[k]), min=Math.min(...vals),max=Math.max(...vals)
 const coords=vals.map((v,i)=>[48+i*580/(vals.length-1),130-110*(v-min)/(max-min||1)])
 const line=coords.map(p=>p.join(',')).join(' ')
 $('description').textContent='Policy parameter by generation · '+vals[0].toFixed(2)+' → '+vals.at(-1).toFixed(2)
 $('plot').innerHTML='<svg class="chart" viewBox="0 0 655 166" font-size="11" fill="#507064">'+[0,.5,1].map(t=>'<path d="M48 '+(20+110*t)+'h580" stroke="#e0eae5"/><text y="'+(24+t*110)+'">'+(max-t*(max-min)).toFixed(2)+'</text>').join('')+'<polygon points="48,130 '+line+' 628,130" fill="#e0f7ec"/><polyline points="'+line+'" fill="none" stroke="#11795d" stroke-width="3"/>'+coords.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="#0a7557"><title>'+gen(i)+' · '+vals[i].toFixed(3)+'</title></circle><text x="'+x+'" y="153" text-anchor="middle">'+gen(i)+'</text>').join('')+'</svg>'
}
$('param').onchange=chart
chart()
$('runs').innerHTML='<tr><th>Stage</th><th>Generations</th><th>Matches</th><th>Ticks</th></tr>'+[d.combat,d.farm].map((r,i)=>'<tr><td>'+(i?'Level 1 farming':'Penta Shot duels')+'</td><td>'+(r.history.length-1)+'</td><td>'+fmt(r.games)+'</td><td>'+fmt(r.ticks)+'</td></tr>').join('')
$('solo').innerHTML='<tr><th>Seed</th><th>Baseline</th><th>Trained</th></tr>'+[0,2,4].map(i=>'<tr><td>'+(65001+i/2)+'</td>'+d.solo.slice(i,i+2).map(g=>'<td class="'+(g.players[0].alive?'':'bad')+'">Lv '+g.players[0].level+(g.players[0].alive?'':' · KO')+'</td>').join('')+'</tr>').join('')
$('finding').textContent='The trained player died early in two runs. Neither policy reached level 45 in these trials.'
const results=d.progression.map((r,i)=>Number(r.players[i%2].alive)-Number(r.players[1-i%2].alive))
$('versus').textContent=results.filter(x=>x===1).length+' wins · '+results.filter(x=>x===-1).length+' losses · '+results.filter(x=>!x).length+(results.filter(x=>!x).length===1?' draw':' draws')+' against the starting controller. Smaller map with 100 shapes and a 3-minute limit.'
