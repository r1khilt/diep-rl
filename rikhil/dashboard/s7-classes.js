const $=id=>document.getElementById(id)
const reply=await fetch('s7-classes.json')
if(!reply.ok)throw Error('Could not read class scores')
const {rows,conditions,control}=await reply.json()
const labels={all:'All eight conditions',center:'Center',open:'Open',physics:'Altered physics',short:'Short delay',
  sampled:'Delayed half rate',burst:'Burst loss',uneven:'Uneven delay',half:'Half rate'}
for(const k of conditions)$('classMode').add(new Option(labels[k],k))
const pct=x=>(x*100).toFixed(2)+'%'
const signed=x=>(x>0?'+':x<0?'−':'')+(Math.abs(x)*100).toFixed(2)
const average=([w,l,d])=>(w+d/2)/(w+l+d)
const total=([w,l,d])=>w+l+d
const format=s=>s.replace(/([a-z])([A-Z])/g,'$1 $2')
function render(){
  const {byEnemy,total:table}=rows[$('classMode').value]
  const rank=$('classRank'),body=$('classBody'),sort=$('classOrder').value
  rank.replaceChildren()
  body.replaceChildren()
  for(const id of ['Solstice','Facets','Polar']){
    const row=document.createElement('div'),title=document.createElement('strong')
    const rate=document.createElement('b'),line=document.createElement('i')
    const {mean,w,l,d}=table[id].score
    title.textContent=id
    rate.textContent=pct(mean)
    line.style.width=pct(mean)
    row.title=[w,l,d].join(' / ')+' W / L / D'
    row.append(title,rate,line)
    rank.append(row)
  }
  const s=table.Solstice,d=s.Polar
  $('classSummary').textContent=s.score.starts.toLocaleString('en-US')+' paired starts. Solstice vs Polar '+signed(d.mean)+
    ' percentage points, with a paired interval from '+signed(d.lo)+' to '+signed(d.hi)+'.'
  $('classDetail').textContent=$('classMode').value==='all'?
    'On the 14-class subset, the simpler forecast scored '+pct(control.Center.score.mean)+' and Solstice scored '+pct(control.Solstice.score.mean)+'.':
    'The gain column compares Solstice with Polar. Select a rival to see wins, losses and draws.'
  const rivals=Object.entries(byEnemy).map(([name,counts])=>{
    const values=counts.map(average)
    return {name,counts,values,delta:values[2]-values[0]}
  })
  rivals.sort((a,b)=>(sort==='impact'?Math.abs(b.delta)-Math.abs(a.delta):sort==='weak'?a.values[2]-b.values[2]:0)||
    a.name.localeCompare(b.name))
  for(const {name,counts,values,delta} of rivals){
    const line=body.insertRow(),button=document.createElement('button')
    button.textContent=format(name)
    line.insertCell().append(button)
    for(const v of values)line.insertCell().textContent=(v*100).toFixed(1)+'%'
    const gain=line.insertCell()
    gain.textContent=signed(delta)
    if(delta)gain.className=delta>0?'green':'bad'
    button.onclick=()=>{
      body.querySelector('.active')?.classList.remove('active')
      line.classList.add('active')
      $('classDetail').textContent=format(name)+' · '+total(counts[0])+' games per policy. Wins / losses / draws for '+
        ['Polar','Facets','Solstice'].map((k,i)=>k+' '+counts[i].join('/')).join(', ')+'.'
    }
    line.onclick=e=>{if(e.target!==button)button.click()}
  }
  $('classRows').scrollTop=0
}
$('classMode').onchange=$('classOrder').onchange=render
render()
