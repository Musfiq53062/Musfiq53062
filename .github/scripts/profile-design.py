"""Generate the original, dark neural-identity profile artwork."""
from pathlib import Path
from html import escape
import math,random
ROOT=Path(__file__).resolve().parents[2]
ASSETS=ROOT/'assets'
def txt(x,y,s,size=18,fill='#e9f0f8',weight=400,anchor='start'):
    return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}">{escape(s)}</text>'
def wrap(s,maxchars):
    lines=[];line=''
    for word in s.split():
        candidate=(line+' '+word).strip()
        if len(candidate)>maxchars and line:lines.append(line);line=word
        else:line=candidate
    return lines+[line] if line else lines
def svg(w,h,title,desc,body,defs='',style=''):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-labelledby="title desc"><title id="title">{escape(title)}</title><desc id="desc">{escape(desc)}</desc><defs>{defs}</defs><style>text{{font-family:Segoe UI,Inter,system-ui,sans-serif}}{style}</style>{body}</svg>\n'
def rect(x,y,w,h,fill,stroke='none',rx=0):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}"/>'
def line(x1,y1,x2,y2,color,width=1):
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="{width}"/>'
def circle(cx,cy,r,fill,stroke='none',cl=''):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{stroke}" class="{cl}"/>'
def path(d,stroke,width=1,fill='none'):
    return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"/>'
def write(file,s):file.parent.mkdir(parents=True,exist_ok=True);file.write_text(s,encoding='utf-8')
# Header: animated network, restrained color and a single professional identity.
defs='''<linearGradient id="bg" x2="1" y2="0"><stop stop-color="#101925"/><stop offset="1" stop-color="#1e1b37"/></linearGradient><radialGradient id="aura"><stop stop-color="#5940b2" stop-opacity=".32"/><stop offset="1" stop-color="#5940b2" stop-opacity="0"/></radialGradient><clipPath id="frame"><rect width="1036" height="300" rx="16"/></clipPath>'''
style='''.pulse{animation:pulse 5s ease-in-out infinite}.pulse:nth-child(3n){animation-delay:-2s}.pulse:nth-child(4n){animation-delay:-3.6s}@keyframes pulse{0%,100%{opacity:.65}50%{opacity:1}}.orbit{animation:orbit 24s linear infinite;transform-origin:820px 150px}@keyframes orbit{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.pulse,.orbit{animation:none}}'''
b=rect(0,0,1036,300,'url(#bg)','#2b3d50',16)
b+='<g clip-path="url(#frame)"><ellipse cx="824" cy="148" rx="300" ry="230" fill="url(#aura)"/>'
rng=random.Random(21);nodes=[(652+i*61+rng.randint(-13,13),42+j*51+rng.randint(-12,12)) for j in range(5) for i in range(6)]
for i,(x,y) in enumerate(nodes):
    for k in (i+1,i+6,i+7):
        if k<len(nodes) and (k==i+6 or i%6!=5):b+=line(x,y,*nodes[k],'#435472')
for i,(x,y) in enumerate(nodes):
    b+=circle(x,y,5 if i%3==0 else 3,'#68f0d1' if i%3==0 else '#b9a3ff' if i%5==0 else '#7390ac',cl='pulse')
b+='<g fill="none" stroke="#50628a" stroke-width=".8" stroke-dasharray="65 15 9 18" class="orbit"><circle cx="820" cy="150" r="69"/><circle cx="820" cy="150" r="105"/><circle cx="820" cy="150" r="136"/></g></g>'
b+=txt(29,42,'AI / ML  ·  RESEARCH  ·  SOFTWARE',15,'#68f0d1',650)
b+=txt(27,124,'Md. Musfiqur',54,'#f4f7ff',700)
b+=txt(27,190,'Rahman',68,'#b9a3ff',700)
b+=txt(30,230,'CSE undergraduate  /  AIUB  /  Dhaka',18,'#b6c6d9',550)
b+=rect(30,252,224,31,'#14292b','#37665f',7)+circle(45,267,4,'#68f0d1')+txt(58,272,'OPEN TO INTERNSHIPS',13,'#90f3df',650)
write(ASSETS/'hero.svg',svg(1036,300,'Md. Musfiqur Rahman','AI/ML engineering, applied research and software engineering. CSE undergraduate at AIUB, open to internships.',b,defs,style))
def art(kind,x,y,w,h,c):
    dark='#304456';cx=x+w/2;cy=y+h/2
    if kind=='grid':
        s=''
        for i in range(6):s+=line(x+i*w/5,y,x+i*w/5,y+h,dark)
        for j in range(4):s+=line(x,y+j*h/3,x+w,y+j*h/3,dark)
        # A clearly abstract signal, not experimental data.
        points=[(x+i*w/9,y+h*(.54+.2*math.sin(i*1.3)-.17*math.cos(i*.8))) for i in range(10)]
        s+=path('M '+' L '.join(f'{a:.2f} {b:.2f}' for a,b in points),c,2.5)
        for a,b in points[::2]:s+=circle(a,b,2.8,c)
        return s
    if kind=='eye':
        s=path(f'M {x} {cy} Q {cx} {y-h*.17} {x+w} {cy} Q {cx} {y+h*1.17} {x} {cy}',c,2)
        s+=circle(cx,cy,h*.27,'none',c)+circle(cx,cy,h*.11,c)
        for k in range(8):
            a=k*math.pi/4;s+=circle(cx+h*.39*math.cos(a),cy+h*.39*math.sin(a),2,c)
        return s
    if kind=='modules':
        return ''.join(rect(x+i*w/3+3,y+j*h/2+3,w/3-6,h/2-6,'none',c if (i+j)%2==0 else dark,5) for i in range(3) for j in range(2))
    if kind=='window':
        s=rect(x+3,y+3,w-6,h-6,'none',c,6)+line(x+4,y+17,x+w-4,y+17,c)
        s+=''.join(circle(x+11+i*7,y+10,1.6,c) for i in range(3))+line(x+w*.32,y+18,x+w*.32,y+h-4,dark,2)
        return s+''.join(line(x+w*.43,y+28+i*10,x+w*.86,y+28+i*10,dark,2) for i in range(3))
    if kind=='route':
        pts=[(x+8,y+h-9),(x+w*.32,y+h*.35),(x+w*.65,y+h*.72),(x+w-10,y+8)]
        return path('M '+' L '.join(f'{a} {b}' for a,b in pts),c,2.5)+''.join(circle(a,b,4,'#111a26',c) for a,b in pts)
    if kind=='cross':
        return rect(cx-h*.4,cy-h*.4,h*.8,h*.8,'none',c,8)+line(cx-h*.22,cy,cx+h*.22,cy,c,3)+line(cx,cy-h*.22,cx,cy+h*.22,c,3)+''.join(line(x+w*.79,y+16+i*13,x+w*.98,y+16+i*13,dark,2) for i in range(3))
    raise ValueError(kind)
# Project cards use descriptive decorations, not faux screenshots or synthetic charts.
projects=[
('regional','Regional Load-Shedding','Severity classification using supply-side constraints in nine regions.','PYTHON · SHAP · ML','92.2%','Voting ensemble accuracy','grid','#68f0d1','#174b47','Repository'),
('pawsight','PawSight','Few-shot canine eye image classification with ResNet-18.','PYTORCH · COMPUTER VISION','91.69%','50-shot mean · not clinically validated','eye','#b9a3ff','#342659','Repository'),
('lifeos','LifeOS','Private research and productivity workspace.','SUPABASE · JAVASCRIPT','','','modules','#8bccff','#183852','Live overview'),
('cms','Portfolio CMS & Résumé Builder','Authenticated content management and document export.','REACT · SUPABASE','','','window','#b9a3ff','#342659','Live portfolio'),
('car-rental','Car Rental Management','Java reservation system with browser simulation.','JAVA · SWING','','','route','#ffd099','#3b3125','Live demo'),
('pharmacy','Pharmacy Management','Database-backed inventory and billing.','C# · SQL','','','cross','#68f0d1','#174b47','Repository')]
for slug,title,desc,tag,metric,metriclabel,kind,c,glow,cta in projects:
    w,h=510,225 if metric else 145
    defs=f'<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#101b27"/><stop offset="1" stop-color="#141a2b"/></linearGradient><radialGradient id="accent"><stop stop-color="{glow}" stop-opacity=".76"/><stop offset="1" stop-color="{glow}" stop-opacity="0"/></radialGradient>'
    body=rect(0,0,w,h,'url(#bg)','#2b3d50',13)+f'<ellipse cx="429" cy="{h*.38}" rx="81" ry="{h*.35}" fill="url(#accent)"/>'
    body+=txt(16,25,tag,12,c,650)
    title_size=26 if metric else 21
    title_lines=wrap(title,26 if metric else 31)
    yy=55
    for row in title_lines:body+=txt(16,yy,row,title_size,'#eff5fc',700);yy+=title_size+2
    yy+=3
    for row in wrap(desc,40 if metric else 42):body+=txt(16,yy,row,15,'#b3c0d1');yy+=20
    body+=art(kind,343 if metric else 399,48 if metric else 36,150 if metric else 95,90 if metric else 72,c)
    if metric:body+=txt(16,180,metric,36,c,700)+txt(16,201,metriclabel,12,'#aab8ca')
    body+=txt(494,h-15,cta+'  →',13,c,650,'end')
    description=f'{desc} {metric} {metriclabel}. Decorative icon; not a data visualization.' if metric else desc
    write(ASSETS/'projects'/f'{slug}.svg',svg(w,h,title,description,body,defs))
