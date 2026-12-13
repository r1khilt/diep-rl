"""Render the dashboard's matched telemetry as a silent 2x comparison."""
import json, sys, subprocess
sys.path.insert(0,'duel')
from export import font, folder, ink, gray, navy, mint, red
from PIL import Image,ImageDraw
clips=json.load(open('dashboard/s6-replays.json'))
a,b,c=clips
assert a['result']==1 and b['timeout'] and c['timeout'] and a['seed']==b['seed']==c['seed']
base=Image.new('RGB',(1280,720),navy)
pen=ImageDraw.Draw(base)
def label(x,y,t,sz,color=ink,kind=1,anchor='la'):
    pen.text((x,y),t,font=font(sz,kind),fill=color,anchor=anchor)
label(40,24,'PENTA LAB     /     07     •     LEVEL 45',18,mint,2)
label(38,54,'Break the draw',43)
label(1240,31,'SEED 8300000    /    SAME START    /    2x',17,gray,2,'ra')
for j,clip in enumerate([b,a,c]):
    left=40+409*j
    label(left,133,clip['player'],22,mint)
    label(left+382,133,clip['opponent'],22,red,1,'ra')
    pen.rounded_rectangle([left,196,left+382,578],10,fill='#061c22')
    for k in range(13):
        val=29+27*k
        pen.line([(left+29,196+val),(left+353,196+val)],fill='#153038')
        pen.line([(left+val,225),(left+val,549)],fill='#153038')
    pen.rectangle((left+29,225,left+353,549),outline='#48636b')
p=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-filter_threads','1','-f','rawvideo','-pix_fmt','rgb24',
    '-s','1280x720','-r','25','-i','-','-an','-c:v','libx264','-threads','1','-preset','veryfast',
    '-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',str(folder/'07.mp4')],stdin=subprocess.PIPE)
for i in range(826):
    img=base.copy()
    pen=ImageDraw.Draw(img)
    time=min(i,750)*.08
    label(1240,60,'%05.2f s'%time,32,ink,2,'ra')
    for j,clip in enumerate([b,a,c]):
        left=40+409*j
        raw=clip['trace']
        n=min(i,len(raw)-1)
        tick,one,two,shots=raw[n]
        def xy(x,y):return (left+191+.108*x,387+.108*y)
        def disc(x,y,r,color):
            u,v=xy(x,y)
            pen.ellipse([u-r,v-r,u+r,v+r],fill=color)
        for x,y,k,r in shots:
            if max(abs(x),abs(y))<1730:disc(x,y,max(2,r*.095),('#57a48f','#cb6956')[k])
        for k,(x,y,hp) in enumerate([one,two]):
            color=[mint,red][k]
            trail=[xy(*frame[k+1][:2]) for frame in raw[max(0,n-28):n+1]]
            if len(trail)>1:pen.line(trail,fill=color,width=2)
            disc(x,y,9,color)
            disc(x,y,4,navy)
            at=left+k*198
            pen.rounded_rectangle((at,171,at+184,179),4,fill='#2f474d')
            if hp>0:pen.rounded_rectangle((at,171,at+max(1,round(184*hp/138)),179),4,fill=color)
        done=tick==clip['ticks']
        note=('60 s    /    DRAW' if clip['timeout'] else '26.4 s    /    TEMPO WINS') if done else 'IN PLAY'
        label(left+191,590,note,18,mint if done and not clip['timeout'] else gray,2,'ma')
    pen.line((40,631,1240,631),fill='#36565e')
    caption='The same starting position, three different matchups.'
    if time>=11:caption='Watch the center match. Tempo redirects its spread as it moves.'
    if time>=26.4:caption='Tempo beats Vanguard in 26.4 seconds. The mirror matches continue.'
    if time>=60:caption='Both mirrors time out. Beating an older player leaves a harder problem.'
    label(640,655,caption,24,ink,1,'ma')
    if i==148:img.save(folder/'07.jpg',quality=92)
    p.stdin.write(img.tobytes())
p.stdin.close()
if p.wait():raise SystemExit('encoder failed')
