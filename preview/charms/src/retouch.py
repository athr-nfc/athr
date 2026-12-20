from PIL import Image, ImageFilter
import numpy as np

def retouch_peg(im):
    base=np.array(im.convert('RGB')).astype(np.float32)
    h,w,_=base.shape
    cx=w//2; lo=max(0,cx-int(w*0.26)); hi=min(w,cx+int(w*0.26))
    rows=[]
    for y in range(int(h*0.80), h):
        r,g,b=base[y,:,0],base[y,:,1],base[y,:,2]
        wood=(r>190)&(g>135)&(b<185)&((r-b)>35)
        seg=np.where(wood[lo:hi])[0]
        if len(seg)>=3: rows.append((y,lo+int(seg.min()),lo+int(seg.max())))
    if not rows: return im
    widest=max(rows,key=lambda t:t[2]-t[1]); W=widest[2]-widest[1]
    if W<14: return im
    first=[t for t in rows if t[2]-t[1]>=0.5*W][0]
    y_from=max(0,first[0]-8)
    x0,x1=widest[1]-9,widest[2]+9
    r,g,b=base[:,:,0],base[:,:,1],base[:,:,2]
    wood=(r>190)&(g>135)&(b<185)&((r-b)>35)
    dark=(r<190)&(g<115)&(b<125)
    m=np.zeros((h,w),np.uint8)
    m[y_from:,max(0,x0):min(w,x1+1)]=((wood|dark)[y_from:,max(0,x0):min(w,x1+1)]).astype(np.uint8)*255
    m=Image.fromarray(m).filter(ImageFilter.MaxFilter(9))
    mm=np.array(m)>0
    out=base.copy()
    for y in range(y_from,h):
        cl=base[y,max(0,x0-22):x0-4].mean(axis=0); cr=base[y,x1+5:min(w,x1+23)].mean(axis=0)
        n=x1-x0; t=(np.arange(n+1))/max(1,n)
        out[y,x0:x1+1]=cl[None,:]*(1-t[:,None])+cr[None,:]*t[:,None]
    res=Image.fromarray(np.clip(out,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.4))
    msk=Image.fromarray((mm*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3.0))
    return Image.composite(res, Image.fromarray(np.clip(base,0,255).astype(np.uint8)), msk)
