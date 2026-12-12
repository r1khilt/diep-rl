"""Plot verified run telemetry into portable MP4s. One throttled encoder."""
import json, math, os, subprocess, time, wave
from pathlib import Path
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont
import numpy as np
if __name__ == "__main__": os.nice(15)
folder=Path('dashboard/episodes')
folder.mkdir(exist_ok=True)
mint='#82f8c6'
red='#ff8168'
ink='#edf7f3'
gray='#94b0b4'
navy='#0b2029'
names=['First contact','The rematch','A costly delay']
lines=[['Two level 1 starts','One life each','The first knockout wins.'],
       ['Both start at level 45','Same Penta Shot build','Can training beat G00?'],
       ['The same two policies','Delay and jitter added','Watch the health bars.']]
@lru_cache(None)
def font(size,kind):
    name=['Arial','Arial Bold','Courier New Bold','DIN Condensed Bold'][kind]
    return ImageFont.truetype('/System/Library/Fonts/Supplemental/'+name+'.ttf',size)
def sound(i,frames,seconds):
    rate=24000
    mix=np.zeros(round(rate*seconds),np.float32)
    def note(at,f,dur,vol):
        a=int(at*rate)
        n=min(len(mix)-a,int(dur*rate))
        if n<=0:return
        t=np.arange(n)/rate
        mix[a:a+n]+=vol*(np.sin(t*6.283185*f)+.22*np.sin(t*12.56637*f))*np.exp(-t*4/dur)*np.minimum(t*75,1)
    chords=[[110,164.81,220,261.63,329.63],[87.31,130.81,174.61,220,329.63],[130.81,196,246.94,293.66,392],[98,146.83,196,246.94,293.66]]
    for j in range(int(seconds*3)):
        chord=chords[(j//8+i)%4]
        if j%8==0:note(j/3,chord[0],3.6,.17)
        note(j/3,chord[[1,3,2,4,2,3,1,4][j%8]],1.2,.06)
    for j in range(1,len(frames)):
        for k in range(2):
            a,b=frames[j-1]['players'][k],frames[j]['players'][k]
            if b[3]<a[3]-.06:note(j/25,80+40*k,.18,.18)
            if b[6]!=a[6]:note(j/25,660,.6,.1)
    mix[-rate:]*=np.linspace(1,0,rate)
    with wave.open('runs/score.wav','wb') as w:
        w.setparams((1,2,rate,0,'NONE',''))
        w.writeframes((mix*30000).astype('<i2').tobytes())
def export(i):
    data=json.load(open(f'runs/episode{i}.json'))
    frames=data['frames']
    count=len(frames)+65
    slug=f'0{i}'
    sound(i,frames,count/25)
    proc=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-filter_threads','1','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','25','-i','-','-i','runs/score.wav','-c:v','libx264','-threads','1','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',str(folder/(slug+'.mp4'))],stdin=subprocess.PIPE)
    bg=Image.new('RGB',(1280,720),navy)
    d=ImageDraw.Draw(bg)
    def txt(x,y,s,size=20,c=ink,k=1,anchor='la'):
        d.text((x,y),s,font=font(size,k),fill=c,anchor=anchor)
    for x in range(0,905,28):
        for y in range(0,720,28):
            d.ellipse((x-1,y-1,x+1,y+1),'#20404b')
    for radius in [122,244,366]:
        d.ellipse((451-radius,360-radius,451+radius,360+radius),outline='#193945')
    d.line((0,360,902,360),'#193945')
    d.line((451,0,451,720),'#193945')
    d.rectangle((902,0,1280,720),'#112e38')
    txt(937,42,'PENTA   /   FIELD NOTES',19,mint,2)
    txt(937,87,'EP. '+slug,19,gray,2)
    txt(937,123,names[i-1],44,ink,3)
    for y in [184,437,608]:d.line((937,y,1244,y),'#34505b')
    txt(937,642,'SEED  '+str(data['seed']),18,gray,2)
    txt(1244,642,str(data['stride'])+'x',19,mint,2,'ra')
    trails=[[],[]]
    for n in range(count):
        frame=frames[min(n,len(frames)-1)]
        im=bg.copy()
        d=ImageDraw.Draw(im)
        ps=frame['players']
        cx,cy=[(ps[0][q]+ps[1][q])/2 for q in [0,1]]
        if i>1:cx=cy=0
        z=.202 if i>1 else min(.16,720/(abs(ps[0][0]-ps[1][0])+500),520/(abs(ps[0][1]-ps[1][1])+500))
        def pos(x,y):return round(451+(x-cx)*z),round(360+(y-cy)*z)
        for x,y,owner,size in frame['objects']:
            X,Y=pos(x,y)
            if not (10<X<890 and 10<Y<710):continue
            if owner in (0,1):
                c=(mint,red)[owner]
                r=max(3,round(size*z*.88))
                d.ellipse((X-r,Y-r,X+r,Y+r),c)
            else:
                r=max(4,round(size*z))
                c={8:'#ffd878',9:'#fd9370',10:'#a0a6ff',11:'#ff82cc'}.get(owner,gray)
                d.polygon([(X+r,Y),(X,Y+r),(X-r,Y),(X,Y-r)],fill=c)
        for k,(x,y,a,h,l,s,tank) in enumerate(ps):
            X,Y=pos(x,y)
            c=(mint,red)[k]
            trails[k].append((x,y))
            if n:d.line([pos(*p) for p in trails[k][-40:]],('#3e827b','#a05d52')[k],4)
            r=18
            d.ellipse((X-25,Y-25,X+25,Y+25),navy,outline=c,width=2)
            d.polygon([(X+v*math.cos(a+b),Y+v*math.sin(a+b)) for b,v in [(0,22),(2.43,17),(math.pi,9),(-2.43,17)]],c)
            txt(X,Y-50,('TRAINED','BASE')[k],17,c,2,'ma')
            top=210+k*111
            txt(937,top,('TRAINED','BASELINE')[k],20,c,2)
            txt(1244,top,str(round(h*100))+'%',20,ink,2,'ra')
            d.rounded_rectangle((937,top+35,1244,top+43),4,'#37535c')
            if h>0:d.rounded_rectangle((937,top+35,937+307*h,top+43),4,c)
            txt(937,top+55,'LV '+str(l)+'   /   '+{0:'Basic',1:'Twin',3:'Triple Shot',14:'Penta Shot'}[tank],18,gray,1)
        sec=frame['t']/25
        txt(32,30,'T + %02d:%02d'%(sec//60,sec%60),21,ink,2)
        txt(32,664,'SPECTATOR  /  TELEMETRY',17,gray,2)
        if n<len(frames):
            info=lines[i-1]
            if n>len(frames)*.45:
                info=[['Farm or engage?','More XP unlocks','stronger upgrades.'],['The spread matters.','Look for gaps between','the incoming volleys.'],['A moving target','The controller acts on','delayed positions.']][i-1]
            for j,s in enumerate(info):txt(937,474+j*35,s,22,ink if j==0 else gray,1 if j==0 else 0)
        else:
            txt(937,474,'KNOCKOUT',20,gray,2)
            txt(937,518,'Baseline wins' if i==3 else 'Trained wins',40,red if i==3 else mint,3)
        d.rectangle((0,715,1280*(n+1)/count,719),mint)
        if n==len(frames)//2:im.save(folder/(slug+'.jpg'),quality=93)
        proc.stdin.write(im.tobytes())
        time.sleep(.026)
    proc.stdin.close()
    if proc.wait():raise RuntimeError('video encoder')
    print('Saved',slug,flush=True)
if __name__ == "__main__":
    for i in [2,1,3]:export(i)
