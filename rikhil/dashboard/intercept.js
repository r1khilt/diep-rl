const el=id=>document.getElementById('ic'+id)
const [data,demos]=await Promise.all(['intercept','paired'].map(key=>fetch('s7-'+key+'.json').then(r=>r.json())))
const fmt=x=>x.toLocaleString('en-US'),format=x=>(x*100).toFixed(2)+'%'
const change=x=>(x>0?'+':'')+(100*x).toFixed(2)
const modeLabels={standard:'Center',arena:'Off-center',open:'Open',physics:'Altered physics'}
const names={overall:'All eight rivals',held:'Four held out',seen:'Four in training'}
for(const id of Object.keys(data.groups))el('Rival').add(new Option(names[id]??'vs '+id,id))
function update(){
  const group=el('Rival').value,mode=el('Mode').value
  const {counts,matrix,gain,vsCoast}=data.groups[group][mode]
  const headers=['Controller','W–L–D','Score','CPU / frame']
  const rows=['Intercept','SafeStill','Coast'].map(id=>{
    const {w,l,d,points}=counts[id]
    const cpu=data.cost.costs[id].medianRunCPU
    return '<tr class="'+(id==='Intercept'?'fav':'')+'"><td>'+id+'</td><td>'+[w,l,d].map(fmt).join('–')+
      '</td><td>'+format(points)+'</td><td>'+cpu.toFixed(1)+' µs</td></tr>'
  })
  el('Table').innerHTML='<table><thead><tr>'+headers.map(k=>'<th>'+k+'</th>').join('')+
    '</tr></thead><tbody>'+rows.join('')+'</tbody></table>'
  el('Gain').textContent=change(gain.mean)+' pp'
  el('Gain').style.color=gain.mean<0?'#a44825':''
  el('Recovery').textContent=fmt(matrix[2][0])
  el('Backfire').textContent=fmt(matrix[0][2])
  el('Note').textContent=fmt(gain.starts)+' starts per controller, both seats. A draw earns half a point. CPU time uses the same 6,400 camera frames for all filters.'
  const range=ci=>change(ci.lo)+' to '+change(ci.hi)
  el('CI').textContent='Paired 95% interval vs SafeStill is '+range(gain)+' percentage points. Against Coast, Intercept changes the score by '+
    change(vsCoast.mean)+' points ('+range(vsCoast)+').'
  const labels=['Win','Draw','Loss']
  el('Matrix').innerHTML='<table aria-label="Same games, SafeStill in rows and Intercept in columns"><thead><tr><th>From / to</th>'+
    labels.map(t=>'<th scope="col">'+t+'</th>').join('')+'</tr></thead><tbody>'+matrix.map((row,i)=>
      '<tr><th scope="row">'+labels[i]+'</th>'+row.map((v,j)=>'<td class="'+(i>j?'better':i<j?'worse':'')+'">'+fmt(v)+'</td>').join('')+'</tr>'
    ).join('')+'</tbody></table>'
}
el('Rival').onchange=update
el('Mode').onchange=update
update()

const colors=['#87efbf','#ff986c']
const result=n=>['loss','draw','win'][n+1]
for(const [i,d] of demos.entries()){
  el('Example').add(new Option(d.enemy+' · '+result(d.runs.SafeStill.result)+' → '+result(d.runs.Intercept.result),i))
}
const contexts=['Before','After'].map(id=>el(id).getContext('2d'))
let time=0,max=0,clip,frame,last,playing=false,preview=true
function paint(ctx,id){
  const {trace,ticks,result:out}=clip.runs[id]
  const t=Math.min(ticks,Math.floor(time)),i=t===ticks?trace.length-1:Math.floor(t/4)
  const [,me,foe,objects]=trace[i],scale=446/clip.side
  const x=n=>330+n*scale,y=n=>243+n*scale
  ctx.clearRect(0,0,660,486)
  ctx.fillStyle='#0d2a31';ctx.fillRect(107,20,446,446)
  ctx.lineWidth=1.2;ctx.strokeStyle='#25454d'
  for(let j=0;j<=10;j++){
    const u=446*j/10
    ctx.beginPath();ctx.moveTo(107+u,20);ctx.lineTo(107+u,466)
    ctx.moveTo(107,20+u);ctx.lineTo(553,20+u);ctx.stroke()
  }
  ctx.strokeStyle='#547275';ctx.strokeRect(107,20,446,446)
  function dot(a,b,r,c){
    ctx.fillStyle=c;ctx.beginPath();ctx.arc(x(a),y(b),r,0,Math.PI*2);ctx.fill()
  }
  for(const [a,b,k,r] of objects)dot(a,b,Math.max(2.5,r*scale),colors[k]+'b3')
  for(const [k,[a,b,h]] of [me,foe].entries()){
    ctx.lineWidth=3.5;ctx.strokeStyle=colors[k]+'80';ctx.beginPath()
    for(let j=Math.max(0,i-21);j<=i;j++){
      const [u,v]=trace[j][k+1]
      ctx.lineTo(x(u),y(v))
    }
    ctx.stroke()
    dot(a,b,13,'#081e25');dot(a,b,9,h>0?colors[k]:'#6c8381')
    const bx=x(a)-23,by=y(b)>420?y(b)-23:y(b)+17
    ctx.fillStyle='#06181d';ctx.fillRect(bx-2,by-2,50,9)
    ctx.fillStyle=colors[k];ctx.fillRect(bx,by,Math.max(0,Math.min(46,46*h/trace[0][k+1][2])),5)
  }
  const health=h=>Math.max(0,h)
  el(id).textContent=t>=ticks?result(out).toUpperCase()+' · '+(ticks/25).toFixed(1)+' s':health(me[2])+' vs '+health(foe[2])+' HP'
}
function draw(){
  paint(contexts[0],'SafeStill')
  paint(contexts[1],'Intercept')
  el('Time').value=Math.floor(time)
  el('Stamp').textContent=(time/25).toFixed(1)+' / '+(max/25).toFixed(1)+' s'
}
function play(flag){
  playing=flag
  cancelAnimationFrame(frame)
  el('Play').textContent=playing?'Pause':time>=max?'Replay':'Play'
}
function advance(now){
  if(!playing)return
  time=Math.min(max,time+Math.min(100,now-last)*.025*Number(el('Rate').value))
  last=now
  draw()
  if(time<max)frame=requestAnimationFrame(advance)
  else play(false)
}
function load(){
  clip=demos[Number(el('Example').value)]
  max=Math.max(clip.runs.SafeStill.ticks,clip.runs.Intercept.ticks)
  el('Time').max=max
  el('Source').textContent=modeLabels[clip.condition]+' · Seed '+clip.seed+' · Seat '+(clip.seat+1)
  el('Enemy').textContent=clip.enemy
  preview=true
  time=Math.floor(Math.min(clip.runs.SafeStill.ticks,clip.runs.Intercept.ticks)*.55)
  play(false)
  draw()
}
el('Play').onclick=()=>{
  if(preview||time>=max){time=0;preview=false}
  play(!playing)
  if(playing){last=performance.now();frame=requestAnimationFrame(advance)}
}
el('Time').oninput=()=>{preview=false;time=Number(el('Time').value);play(false);draw()}
el('Example').onchange=load
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)})
load()
