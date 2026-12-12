"""Series 02 route comparison using recorded positions sampled every 40 ticks."""
import os, json, subprocess,time
from PIL import Image, ImageDraw
from export import folder, font, sound, mint, ink, gray, red, navy
os.nice(15)
data=json.load(open('dashboard/s2.json'))['solo']
runs=[data[name][0] for name in ['Legacy','G12','Scout']]
assert all(r['seed']==81001 for r in runs)
colors=[red,'#baaeff',mint]
count=665
sound(4,[],count/25)
proc=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-filter_threads','1','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','25','-i','-','-i','runs/score.wav','-c:v','libx264','-threads','1','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',str(folder/'04.mp4')],stdin=subprocess.PIPE)
bg=Image.new('RGB',(1280,720),navy)
pen=ImageDraw.Draw(bg)
def t(x,y,title,size=20,c=ink,face=1,align='la'):
    pen.text((x,y),title,font=font(size,face),fill=c,anchor=align)
t(48,33,'PENTA LAB   /   FIELD NOTES    +    EP. 04',20,mint,2)
t(48,69,'Beyond the center',54,ink,3)
t(1230,40,'SEED 81001    /    SOLO    /    40x',18,gray,2,'ra')
for j,title in enumerate(['LEGACY','GENERATION 12','SCOUT']):
    x=48+400*j
    t(x,150,title,23,colors[j],2)
    pen.rounded_rectangle((x,188,x+380,568),10,fill='#071c23',outline='#294550',width=2)
    for sx in range(x+10,x+380,20):
        for sy in range(198,568,20):
            pen.point((sx,sy),fill='#4e7578')
    pen.line((x+190,189,x+190,567),'#193944')
    pen.line((x+1,378,x+379,378),'#193944')
    pen.rounded_rectangle((x,587,x+380,594),3,fill='#294550')
for i in range(count):
    im=bg.copy()
    pen=ImageDraw.Draw(im)
    clock=min(i,600)*40//25
    t(1230,80,'%02d:%02d'%(clock//60,clock%60),33,ink,2,'ra')
    for j,r in enumerate(runs):
        c=colors[j]
        x=48+400*j
        path=r['path'][:i+1]
        pts=[(x+190+a*.016,378+b*.016) for _,(a,b,*_) in path]
        if len(pts)>1:
            pen.line(pts,fill=c,width=2,joint='curve')
        xx,yy=pts[-1]
        pen.ellipse((xx-6,yy-6,xx+6,yy+6),fill=c,outline=ink,width=2)
        _,(_,_,level,xp,hp)=path[-1]
        t(x+380,150,'LV '+str(level),23,ink,2,'ra')
        pen.rounded_rectangle((x,587,x+380*min(1,xp/23537),594),3,fill=c)
        t(x,609,f'{xp:,} XP',18,gray,2)
        if level==45:t(x+380,609,'PENTA SHOT',18,c,2,'ra')
    note='Three solo runs start at level 1 on the same map.'
    if i>=105:note='The short training rounds reward quick trips toward the center.'
    if i>=240:note='Scout keeps exploring as the central area runs out of shapes.'
    if i>=411:note='Scout unlocks Penta Shot at 10:56. The other two keep farming.'
    if i>=600:note='Five paired trials. Scout reached level 45 in all five. The others reached it in none.'
    t(48,659,note,24)
    if i==460:im.save(folder/'04.jpg',quality=94)
    proc.stdin.write(im.tobytes())
    time.sleep(.026)
proc.stdin.close()
if proc.wait():raise RuntimeError('encoding failed')
