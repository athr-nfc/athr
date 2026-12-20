import io, os
from PIL import Image
os.makedirs('/downloads/ca',exist_ok=True)
def b64(path, h=None, name=None):
    im=Image.open(path).convert('RGBA')
    if h:
        w=int(im.width*h/im.height); im=im.resize((w,h),Image.LANCZOS)
    if name:
        im.save('/downloads/ca/'+name+'.png','PNG',optimize=True); return 'ca/'+name+'.png'
    buf=io.BytesIO(); im.save(buf,'PNG',optimize=True)
    return 'data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()
import base64
KEYS=('happy','laugh','biglaugh','calm','squee')
PLANTS={k:b64('/tmp/shot/plant_%s.png'%k, 760, 'plant_'+k) for k in KEYS}
CAMEOS={k:b64('/tmp/shot/cameo_%s.png'%k, 340, 'cameo_'+k) for k in KEYS}

def chain(x, y0, y1, w=9, col='#8A6A4A'):
    out=[]; n=max(3,int((y1-y0)/(w*1.05)))
    for i in range(n):
        cy=y0+(i+0.5)*(y1-y0)/n; rot=0 if i%2==0 else 90
        out.append(f'<ellipse cx="{x}" cy="{cy:.1f}" rx="{w*0.60:.1f}" ry="{w*0.33:.1f}" transform="rotate({rot} {x} {cy:.1f})" fill="none" stroke="{col}" stroke-width="2.6"/>')
    return ''.join(out)

def glasses_abs(cx,ey,dx,rad,sw):
    return f"""<g fill="none" stroke="#3F2A26" stroke-width="{sw:.1f}" stroke-linecap="round">
  <circle cx="{cx-dx:.1f}" cy="{ey:.1f}" r="{rad:.1f}"/><circle cx="{cx+dx:.1f}" cy="{ey:.1f}" r="{rad:.1f}"/>
  <path d="M{cx-dx+rad:.1f} {ey:.1f} Q{cx:.1f} {ey-rad*0.5:.1f} {cx+dx-rad:.1f} {ey:.1f}"/>
  <path d="M{cx-dx-rad:.1f} {ey-rad*0.18:.1f} L{cx-dx-rad*1.7:.1f} {ey-rad*0.45:.1f}"/>
  <path d="M{cx+dx+rad:.1f} {ey-rad*0.18:.1f} L{cx+dx+rad*1.7:.1f} {ey-rad*0.45:.1f}"/>
</g>"""

def glasses_svg(cx,cy,r):
    ey=cy-r*0.13; dx=r*0.33; rad=r*0.225
    return f"""<g fill="none" stroke="#3F2A26" stroke-width="{max(2.0,r*0.048):.1f}" stroke-linecap="round">
  <circle cx="{cx-dx:.1f}" cy="{ey:.1f}" r="{rad:.1f}"/><circle cx="{cx+dx:.1f}" cy="{ey:.1f}" r="{rad:.1f}"/>
  <path d="M{cx-dx+rad:.1f} {ey:.1f} Q{cx:.1f} {ey-r*0.11:.1f} {cx+dx-rad:.1f} {ey:.1f}"/>
  <path d="M{cx-dx-rad:.1f} {ey-r*0.04:.1f} L{cx-r*0.93:.1f} {ey-r*0.10:.1f}"/>
  <path d="M{cx+dx+rad:.1f} {ey-r*0.04:.1f} L{cx+r*0.93:.1f} {ey-r*0.10:.1f}"/>
</g>"""

def book_svg(cx,cy,r):
    by=cy+r*1.52; bw=r*0.92; bh=r*0.50
    return f"""<g>
  {chain(cx, cy+r*0.99, by-bh*0.55, 6.5)}
  <rect x="{cx-bw/2:.1f}" y="{by-bh:.1f}" width="{bw:.1f}" height="{bh:.1f}" rx="{bh*0.16:.1f}" fill="#E7C79F" stroke="#6E4136" stroke-width="2"/>
  <line x1="{cx:.1f}" y1="{by-bh+2:.1f}" x2="{cx:.1f}" y2="{by-2:.1f}" stroke="#6E4136" stroke-opacity=".55" stroke-width="1.8"/>
  <line x1="{cx-bw/2+5:.1f}" y1="{by-bh*0.56:.1f}" x2="{cx-5:.1f}" y2="{by-bh*0.56:.1f}" stroke="#6E4136" stroke-opacity=".30" stroke-width="1.6"/>
  <line x1="{cx+5:.1f}" y1="{by-bh*0.56:.1f}" x2="{cx+bw/2-5:.1f}" y2="{by-bh*0.56:.1f}" stroke="#6E4136" stroke-opacity=".30" stroke-width="1.6"/>
</g>"""

import math
def tap_marks(cx,cy,r,card_dx=1.89, arc_r=(0.09,0.175), cwf=0.86):
    cw=r*cwf; chh=cw*0.65
    ccx=cx-r*card_dx; ccy=cy+r*0.02
    x=ccx-cw/2; y=ccy-chh/2
    ex=x+cw
    arcs=''
    for i,fr in enumerate(arc_r):
        rr=r*fr; op=0.70-i*0.26
        a1=math.radians(-44); a2=math.radians(44)
        x1=ex+rr*math.cos(a1); y1=ccy+rr*math.sin(a1)
        x2=ex+rr*math.cos(a2); y2=ccy+rr*math.sin(a2)
        arcs+=f'<path d="M{x1:.1f} {y1:.1f} A{rr:.1f} {rr:.1f} 0 0 1 {x2:.1f} {y2:.1f}" fill="none" stroke="#121820" stroke-opacity="{op:.2f}" stroke-width="{max(1.8,r*0.044):.1f}" stroke-linecap="round"/>'
    return f"""{arcs}<g transform="rotate(-18 {ccx:.1f} {ccy:.1f})">
  <rect x="{x:.1f}" y="{y:.1f}" width="{cw:.1f}" height="{chh:.1f}" rx="{chh*0.16:.1f}" fill="#FBF4E6" stroke="#121820" stroke-width="2.6"/>
  <rect x="{x+cw*0.13:.1f}" y="{ccy-chh*0.19:.1f}" width="{cw*0.24:.1f}" height="{chh*0.38:.1f}" rx="{chh*0.09:.1f}" fill="none" stroke="#121820" stroke-width="1.9"/>
  <line x1="{x+cw*0.45:.1f}" y1="{ccy-chh*0.14:.1f}" x2="{x+cw*0.86:.1f}" y2="{ccy-chh*0.14:.1f}" stroke="#121820" stroke-opacity=".55" stroke-width="2"/>
  <line x1="{x+cw*0.45:.1f}" y1="{ccy+chh*0.13:.1f}" x2="{x+cw*0.72:.1f}" y2="{ccy+chh*0.13:.1f}" stroke="#121820" stroke-opacity=".30" stroke-width="1.7"/>
</g>"""

def book_chain(cx,cy,r):
    rx=cx; ry=cy-r-int(r*0.22)
    bx=cx+r*1.34; by=cy+r*0.92; bh=r*0.74
    return f"""<path d="M{rx} {ry+r*0.10} C{rx+r*0.95} {ry+r*0.55} {bx} {by-bh*1.55} {bx} {by-bh*0.66}" fill="none" stroke="#8A6A4A" stroke-width="2.2"/>
  <circle cx="{bx}" cy="{by-bh*0.70:.1f}" r="{r*0.10:.1f}" fill="none" stroke="#8A6A4A" stroke-width="2.2"/>"""

def book_body(cx,cy,r):
    bx=cx+r*1.34; by=cy+r*0.92
    bw=r*0.58; bh=r*0.74
    return f"""<g transform="rotate(8 {bx} {by})">
    <rect x="{bx-bw/2:.1f}" y="{by-bh/2:.1f}" width="{bw:.1f}" height="{bh:.1f}" rx="{bw*0.10:.1f}" fill="#E9C89E" stroke="#6E4136" stroke-width="2.2"/>
    <rect x="{bx-bw/2+bw*0.22:.1f}" y="{by-bh/2+bh*0.055:.1f}" width="{bw*0.62:.1f}" height="{bh*0.89:.1f}" rx="{bw*0.06:.1f}" fill="#FDF8EE" stroke="#6E4136" stroke-width="1.4"/>
    <line x1="{bx-bw*0.06:.1f}" y1="{by-bh*0.34:.1f}" x2="{bx+bw*0.22:.1f}" y2="{by-bh*0.34:.1f}" stroke="#6E4136" stroke-opacity=".35" stroke-width="1.3"/>
    <line x1="{bx-bw*0.06:.1f}" y1="{by-bh*0.18:.1f}" x2="{bx+bw*0.22:.1f}" y2="{by-bh*0.18:.1f}" stroke="#6E4136" stroke-opacity=".35" stroke-width="1.3"/>
</g>"""

def book_charm_old(cx,cy,r):
    rx=cx; ry=cy-r-int(r*0.22)
    bx=cx+r*1.34; by=cy+r*0.92
    bw=r*0.58; bh=r*0.74
    return f"""<g>
  <path d="M{rx} {ry+r*0.10} C{rx+r*0.95} {ry+r*0.55} {bx} {by-bh*1.55} {bx} {by-bh*0.66}" fill="none" stroke="#8A6A4A" stroke-width="2.2"/>
  <circle cx="{bx}" cy="{by-bh*0.70:.1f}" r="{r*0.10:.1f}" fill="none" stroke="#8A6A4A" stroke-width="2.2"/>
  <g transform="rotate(8 {bx} {by})">
    <rect x="{bx-bw/2:.1f}" y="{by-bh/2:.1f}" width="{bw:.1f}" height="{bh:.1f}" rx="{bw*0.10:.1f}" fill="#E9C89E" stroke="#6E4136" stroke-width="2.2"/>
    <rect x="{bx-bw/2+bw*0.22:.1f}" y="{by-bh/2+bh*0.055:.1f}" width="{bw*0.62:.1f}" height="{bh*0.89:.1f}" rx="{bw*0.06:.1f}" fill="#FDF8EE" stroke="#6E4136" stroke-width="1.4"/>
    <line x1="{bx-bw*0.06:.1f}" y1="{by-bh*0.36:.1f}" x2="{bx+bw*0.24:.1f}" y2="{by-bh*0.36:.1f}" stroke="#6E4136" stroke-opacity=".35" stroke-width="1.3"/>
    <line x1="{bx-bw*0.06:.1f}" y1="{by-bh*0.20:.1f}" x2="{bx+bw*0.24:.1f}" y2="{by-bh*0.20:.1f}" stroke="#6E4136" stroke-opacity=".35" stroke-width="1.3"/>
  </g>
</g>"""

def charm(cx,cy,r,face,uid,glasses=False):
    return f"""
<defs><linearGradient id="rim{uid}" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#FFF6E2"/><stop offset=".35" stop-color="#D7B279"/>
  <stop offset=".62" stop-color="#A9834F"/><stop offset="1" stop-color="#EFD9AE"/>
</linearGradient></defs>
<g>
  <circle cx="{cx}" cy="{cy-r-int(r*0.22)}" r="{r*0.155:.1f}" fill="none" stroke="#8A6A4A" stroke-width="2.8"/>
  <circle cx="{cx}" cy="{cy}" r="{r+8}" fill="#FBF1DE" stroke="url(#rim{uid})" stroke-width="{max(3.0,r*0.075):.1f}"/>
  <circle cx="{cx}" cy="{cy}" r="{r+3}" fill="none" stroke="#FFFFFF" stroke-opacity=".85" stroke-width="{max(1.4,r*0.030):.1f}"/>
  <clipPath id="cp{uid}"><circle cx="{cx}" cy="{cy}" r="{r}"/></clipPath>
  <g clip-path="url(#cp{uid})"><image x="{cx-r}" y="{cy-r}" width="{2*r}" height="{2*r}" href="{face}"/></g>
  <circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="#6E4136" stroke-opacity=".55" stroke-width="1.8"/>
  {glasses_svg(cx,cy,r) if glasses else ''}
</g>"""

PW=232; PH=760*232/ (760*830/956) # keep aspect: width = 760 * 830/956
PW=760*830/956; PH=760
def unit(face,uid,w=196,glasses=False,book=False,nfc_on=False,card_on=False):
    # canvas 250 x 470 ; plant scaled to 232 wide
    s=232/ (760*830/956)  # not used
    vb = "-6 0 262 500" if nfc_on else "0 0 250 500"
    return f"""<svg viewBox="{vb}" width="{w}" height="{int(w*500/250)}">
  <image x="9" y="0" width="232" height="{232*956/830:.1f}" href="{PLANTS[face]}"/>
  {chain(125, 244, 348, 10)}
  {glasses_abs(125,198.9,20.9,11.6,2.4) if glasses else ''}
  {tap_marks(125, 400, 52, card_dx=1.89, arc_r=(0.10,0.20), cwf=0.86) if nfc_on else ''}
  {charm(125, 400, 52, CAMEOS[face], uid, glasses)}
</svg>"""

def tap_unit(face,uid,w=660):
    # close crop around charm: viewBox 30 320 190 190
    return f"""<svg viewBox="0 236 250 226" width="{w}" height="{int(w*226/250)}">
  <image x="9" y="0" width="232" height="{232*956/830:.1f}" href="{PLANTS[face]}"/>
  {chain(125, 244, 348, 10)}
  {tap_marks(125, 400, 52, card_dx=1.89, arc_r=(0.10,0.20), cwf=0.86)}
  {charm(125, 400, 52, CAMEOS[face], uid)}
</svg>"""

SERIES=[('happy','a',{}),('laugh','b',{}),('biglaugh','c',{}),('calm','d',{}),('squee','e',dict(glasses=True)),('happy','f',dict(nfc_on=True))]

def page():
    secs=[]
    for ground,bg in (('cream','#FBF4E6'),('nile','#A9C6D8')):
        row=''.join(unit(f,u,**o) for f,u,o in SERIES)
        secs.append(f'<section><h2>The series · on {ground}</h2><div class="row">{row}</div></section>'.replace('<div class="row">',f'<div class="row" style="background:{bg}">'))
        secs.append(f'<section><h2>The tap · close · on {ground}</h2><div class="row tap" style="background:{bg}">{tap_unit("happy","t"+ground)}</div></section>')
    return f"""<!doctype html><html><head><meta charset="utf-8">
<style>
 body{{margin:0;background:#fff;font-family:'DejaVu Sans',sans-serif;padding:20px 24px 34px;color:#121820}}
 h1{{font-size:18px;margin:0 0 4px}}
 p.sub{{margin:0 0 6px;color:#5d6670;font-size:12.5px;max-width:1180px;line-height:1.5}}
 h2{{font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:#3C434B;margin:20px 0 7px}}
 .row{{display:flex;align-items:flex-end;gap:6px;padding:10px 12px;border-radius:6px;width:max-content}}
 .row.tap{{padding:6px 22px}}
 .row svg{{display:block;flex:none}}
</style></head><body>
<h1>Charm series</h1>
<p class="sub">His plant, untouched, in her happy state. A chain drops from the pot to a charm whose face is her own, cropped from his own drawings. Six of them: everyday, laughing, big laugh, glasses, a book, and the last one is the tap.</p>
{''.join(secs)}
</body></html>"""

# four standalone pages, one frame each
def one(bg, body, flex=False):
    return f"""<!doctype html><html><head><meta charset="utf-8">
<style>
 html,body{{margin:0;padding:0;background:#fff}}
 .frame{{background:{bg};padding:16px 18px;width:max-content;display:block}}
 .frame svg{{display:block}}
 .frame.flex{{display:flex;align-items:flex-end;gap:6px}}
</style></head><body><div class="frame {'flex' if flex else ''}">{body}</div></body></html>"""

row_c=''.join(unit(f,u,**o) for f,u,o in SERIES)
row_n=row_c
open('/downloads/f-series-cream.html','w').write(one('#FBF4E6',row_c,flex=True))
open('/downloads/f-series-nile.html','w').write(one('#A9C6D8',row_n,flex=True))
open('/downloads/f-tap-cream.html','w').write(one('#FBF4E6',tap_unit('happy','tc')))
open('/downloads/f-tap-nile.html','w').write(one('#A9C6D8',tap_unit('happy','tn')))
open('/downloads/charms.html','w').write(page()); print('ok')
