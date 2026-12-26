"""Render a faithful default static fallback; use the HTML for live motion."""
import base64, bisect, io, json, math, re, subprocess, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
ROOT=Path(__file__).resolve().parents[1]
brand=json.loads((ROOT/'data/brand.js').read_text().split('const BRAND=',1)[1].strip().rstrip(';'))
def bytes_of(uri):return base64.b64decode(uri.split(',',1)[1])
def svg_image(src,w,h):
    with tempfile.TemporaryDirectory() as t:
        p=Path(t)/'in.svg';p.write_bytes(src); q=Path(t)/'out.png'
        subprocess.run(['inkscape',str(p),'--export-filename='+str(q),'--export-width='+str(w),'--export-height='+str(h)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        return Image.open(q).convert('RGBA')
W,H=1920,1080; left,top=250,138; zoom=1.34
ox=left+(W-left-1600*zoom)/2;oy=top+(H-top-900*zoom)/2
im=Image.new('RGB',(W,H),'black')
mapim=svg_image((ROOT/'data/map.svg').read_bytes(),round(1600*zoom),round(900*zoom))
im.paste(mapim,(round(ox),round(oy)),mapim);d=ImageDraw.Draw(im)
d.rectangle((0,0,W,top-1),fill='black');d.rectangle((0,0,left-1,H),fill='black')
fontroot=ROOT/'assets/fonts'
def f(size,style='regular'):
    return ImageFont.truetype(str(fontroot/({'regular':'Manrope_400Regular.ttf','bold':'Manrope_700Bold.ttf','lap':'Jost_700Bold_Italic.ttf'}[style])),size)
def text(t,x,y,size,color='#f1e6cc',style='regular',anchor='ls'):
    d.text((x,y),t,font=f(size,style),fill=color,anchor=anchor)
titleW=round(79*brand['title']['ratio'])
title=svg_image(bytes_of(brand['title']['src']),titleW,79)
im.paste(title,(279,11),title)
text('Y A S   M A R I N A   C I R C U I T',281,123,19,style='bold')
text('50',1739,95,112,'#ff321b','lap','rs');text('/ 58',1894,91,60,'#f1e6cc','lap','rs')
start=279+titleW+30; end=1739-d.textlength('50',font=f(112,'lap'))-34; step=(end-start)/58
d.line((start,48,end,48),fill='#242426',width=7)
for i in range(49):
    d.line((start+i*step,48,start+(i+1)*step,48),fill='#dba54d' if i+1 in (14,15,16,31,32) else '#f33c24',width=7)
for i in range(1,58):d.line((start+i*step,45,start+i*step,51),fill=('#c12f1d' if i<49 else '#1b1b1d'),width=1)
d.polygon([(1590,H),(1680,H),(W,840),(W,750)],fill='#ef321f')
d.polygon([(1760,H),(1825,H),(W,985),(W,920)],fill='#eee3cc')
d.line((246,12,246,1065),fill='#d2c7ad',width=2);d.line((23,19,226,19),fill='#d2c7ad',width=1)
teams=json.loads(re.search(r'const teams=(.*?);', (ROOT/'src/studio.js').read_text()).group(1).replace("'",'"'))
route=[(ox+x*zoom,oy+y*zoom) for x,y in json.loads((ROOT/'data/route.json').read_text())['route']]
dist=[0.]
for a,b in zip(route,route[1:]):dist.append(dist[-1]+math.dist(a,b))
total=dist[-1]
def at(v):
    v%=total;i=max(0,min(len(route)-2,bisect.bisect_right(dist,v)-1));a,b=route[i:i+2];k=(v-dist[i])/(dist[i+1]-dist[i] or 1)
    return (a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k)
for i,(abbr,color,mark) in enumerate(teams):
    y=53+i*43
    if i==0:
        d.rectangle((15,y-28,232,y+10),fill='#111b25');d.rectangle((15,y-28,18,y+10),fill=color)
    text(str(i+1),24,y,19,'#f0ece4','bold' if i==0 else 'regular')
    asset=brand['logos'][mark];logo=Image.open(io.BytesIO(bytes_of(asset['src']))).convert('RGBA');scale=min(33/logo.width,24/logo.height)
    logo=logo.resize((max(1,round(logo.width*scale)),max(1,round(logo.height*scale))),Image.Resampling.LANCZOS)
    im.paste(logo,(round(71-logo.width/2),round(y-8-logo.height/2)),logo)
    text(abbr,103,y,20,'#f0ece4','bold')
    text('LEADER' if i==0 else f'+{88*(i/22-math.sin(i*2.1)*25/total):.3f}',227,y,14 if i==0 else 18,'#f0ece4','bold' if i==0 else 'regular','rs')
    d.line((24,y+11,226,y+11),fill='#1b1b1c',width=1)
d.line((23,1007,226,1007),fill='#d2c7ad',width=1);text('18:30:15 GST',24,1052,25,style='bold')
text('© OpenStreetMap',1560,H-12,11,'#6c6c6c','regular','rs')
for i,(abbr,color,_mark) in enumerate(teams):
    pos=total*.8-total*i/22+math.sin(i*2.1)*25
    speed=total/88*(.95+(.5+.5*math.sin(i*2.39996))*.1)
    rgb=tuple(bytes.fromhex(color[1:]));trail=Image.new('RGBA',im.size);td=ImageDraw.Draw(trail)
    for k in range(24):
        t0=-1.5*(1-k/24);t1=-1.5*(1-(k+1)/24);a,b=at(pos+speed*t0),at(pos+speed*t1)
        td.line((a,b),fill=(*rgb,round(230*((k+1)/24)**1.75)),width=2)
    im.paste(trail,(0,0),trail)
    px,py=at(pos);a=at(pos-2.1);b=at(pos+2.1);ang=math.atan2(b[1]-a[1],b[0]-a[0])
    def pt(x,y):return (px+(x*math.cos(ang)-y*math.sin(ang))*.5,py+(x*math.sin(ang)+y*math.cos(ang))*.5)
    d=ImageDraw.Draw(im);d.polygon([pt(*p) for p in [(-8.5,-.8),(-4,-2),(2,-1.45),(8.8,0),(2,1.45),(-4,2),(-8.5,.8)]],fill=color)
    for x,span,hook in [(-9,4.6,1.8),(9,5.4,-1.2)]:d.line([pt(x+hook,-span),pt(x,-span),pt(x,span),pt(x+hook,span)],fill=color,width=1)
    d.line([pt(-3,0),pt(4,0)],fill='#f4e9d2',width=1)
px,py=at(total*.8);a=at(total*.8-2.1);b=at(total*.8+2.1);ang=math.atan2(b[1]-a[1],b[0]-a[0]);nx=-math.sin(ang);ny=math.cos(ang)
d=ImageDraw.Draw(im);d.ellipse((px-10,py-10,px+10,py+10),outline='#f4e9d2',width=2)
candidates=[]
for u,v in [(nx,ny),(-nx,-ny),(math.cos(ang),math.sin(ang)),(-math.cos(ang),-math.sin(ang))]:
    offset=19+abs(u)*40+abs(v)*12.5
    candidates.append((px+u*offset-40,py+v*offset-12.5))
x,y=next(((x,y) for x,y in candidates if x>=left+8 and x+80<=W-8 and y>=top+8 and y+25<=H-8),candidates[0])
x=max(left+8,min(W-88,x));y=max(top+8,min(H-33,y))
d.line((px,py,max(x,min(x+80,px)),max(y,min(y+25,py))),fill='#c8bda6')
d.rectangle((x,y,x+80,y+25),fill='#090b0d',outline='#c8bda6');d.rectangle((x,y,x+3,y+25),fill=teams[0][1]);text('P1  '+teams[0][0],x+41,y+17,14,'#f4e9d2','bold','ms')
im.save(ROOT/'assets/preview.jpg',quality=94,subsampling=0)
print('Rendered assets/preview.jpg')
