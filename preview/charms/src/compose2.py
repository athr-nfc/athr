from PIL import Image, ImageDraw, ImageFilter
import numpy as np, json, math
from retouch import retouch_peg
P='/downloads/zekra/plant/'
FACES={
 'happy':   ('7-full.png',  (319,672,513,763)),
 'laugh':   ('4-buds.png',  (296,742,516,834)),
 'biglaugh':('6-fuller.png',(209,679,412,800)),
 'calm':    ('3-bud.png',   (146,696,378,790)),
 'squee':   ('5-blooms.png',(175,599,350,663)),
}
POTS={
 '7-full.png':(188,431,650,947),'4-buds.png':(178,500,634,1035),'6-fuller.png':(120,445,501,972),
 '3-bud.png':(9,467,513,1027),'5-blooms.png':(82,451,443,887),'7-full-noface.png':(94,216,324,473),
}
TP=(188,432,648,946)
tgt=Image.open(P+'7-full-noface.png').convert('RGBA').resize((830,956),Image.LANCZOS)
tw,th=TP[2]-TP[0],TP[3]-TP[1]
tgt_a=np.array(tgt).astype(float)
tgt_rgb=tgt_a[:,:,:3]
# happy relative centre in its own pot
hp=POTS['7-full.png']; hf=FACES['happy'][1]
rcx=((hf[0]+hf[2])/2-hp[0])/(hp[2]-hp[0]); rcy=((hf[1]+hf[3])/2-hp[1])/(hp[3]-hp[1])
tcx=TP[0]+rcx*tw; tcy=TP[1]+rcy*th
FACE_W=0.42*tw
print('rel centre',round(rcx,3),round(rcy,3),'target centre',round(tcx,1),round(tcy,1),'face_w',round(FACE_W,1))

def pink_mask(arr):
    r,g,b=arr[:,:,0],arr[:,:,1],arr[:,:,2]
    return (r>195)&(g>115)&(g<205)&(b>120)&(b<210)&((r-g)>40)

out={}
for k,(fn,fb) in FACES.items():
    src=Image.open(P+fn).convert('RGBA'); sa=np.array(src).astype(float)
    fw=fb[2]-fb[0]; fh=fb[3]-fb[1]; fcx=(fb[0]+fb[2])/2; fcy=(fb[1]+fb[3])/2
    side=max(fw,fh)*1.45
    box=(int(fcx-side/2),int(fcy-side/2),int(fcx+side/2),int(fcy+side/2))
    # clamp inside pot
    pb=POTS[fn]
    box=(max(box[0],pb[0]+2),max(box[1],pb[1]+2),min(box[2],pb[2]-2),min(box[3],pb[3]-2))
    sq=src.crop(box); sa_sq=np.array(sq).astype(float)
    # target paste square
    tside=FACE_W*(box[2]-box[0])/fw
    px=int(tcx-tside/2); py=int(tcy-tside/2); px2=px+int(tside); py2=py+int(tside)
    # brightness match
    m_src=pink_mask(sa_sq.astype(np.uint8)); m_tgt=pink_mask(tgt_a[py:py2,px:px2].astype(np.uint8))
    if m_src.sum()>50 and m_tgt.sum()>50:
        a_s=sa_sq[:,:,:3][m_src].mean(axis=0); a_t=tgt_a[py:py2,px:px2,:3][m_tgt].mean(axis=0)
        scale=np.clip(a_t/np.maximum(a_s,1),0.85,1.18)
    else: scale=np.array([1.,1.,1.])
    sa_sq[:,:,:3]=np.clip(sa_sq[:,:,:3]*scale,0,255)
    sq=Image.fromarray(sa_sq.astype(np.uint8),'RGBA').resize((px2-px,py2-py),Image.LANCZOS)
    # feathered mask
    mw,mh=sq.size
    yy,xx=np.mgrid[0:mh,0:mw]
    e=np.minimum(np.minimum(xx,mw-1-xx),np.minimum(yy,mh-1-yy)).astype(float)
    a=np.clip(e/(min(mw,mh)*0.18),0,1)
    mask=Image.fromarray((a*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))
    comp=tgt.copy(); comp.paste(sq,(px,py),mask)
    # cameo crop: square around face centre, bottom above peg
    peg_top=TP[1]+0.82*th
    ch=1.25*FACE_W
    cy=tcy
    bottom=cy+ch/2
    if bottom>peg_top-2: cy=peg_top-2-ch/2
    cb=(int(tcx-ch/2),int(cy-ch/2),int(tcx+ch/2),int(cy+ch/2))
    cameo=retouch_peg(comp.crop(cb))
    out[k]=(comp,cameo,cb)
    comp.save('/tmp/shot/plant_%s.png'%k); cameo.save('/tmp/shot/cameo_%s.png'%k)
    print(k,'box',box,'paste',(px,py,px2,py2),'scale',np.round(scale,3),'cameo',cb)

W=300
ims=[out[k][0] for k in FACES]; h=int(W*ims[0].height/ims[0].width)
sheet=Image.new('RGB',(W*5,h),(251,244,230))
for i,im in enumerate(ims):
    bg=Image.new('RGB',(W,h),(251,244,230)); t=im.resize((W,h),Image.LANCZOS)
    bg.paste(t,(0,0),t); sheet.paste(bg,(i*W,0))
sheet.save('/tmp/shot/sheet_plants.png')
print('ok')
