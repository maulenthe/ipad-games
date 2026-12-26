import cv2, numpy as np
from scipy import ndimage as nd
rng=np.random.default_rng(7)
W,H=2360,1320; X0,Y0,CW=90,225,1330; k=W/CW
def crop(f):
    im=cv2.imread(f); c=im[Y0:Y0+round(H/k),X0:X0+CW]
    return cv2.resize(c,(W,H),interpolation=cv2.INTER_LANCZOS4)
def kuwahara(im,r):
    f=im.astype(np.float32); g=f.mean(2); s=2*r+1
    m=cv2.blur(f,(r+1,r+1)); v=cv2.blur(g*g,(r+1,r+1))-cv2.blur(g,(r+1,r+1))**2
    h=r//2+1; best=np.full(g.shape,1e9,np.float32); out=f.copy()
    for dy in(-h,h):
        for dx in(-h,h):
            M=np.float32([[1,0,dx],[0,1,dy]]); vv=cv2.warpAffine(v,M,(W,H),borderMode=1); mm=cv2.warpAffine(m,M,(W,H),borderMode=1)
            p=vv<best; best[p]=vv[p]; out[p]=mm[p]
    return out
def landmask(im):
    b,g,r=[im[...,i].astype(np.float32) for i in range(3)]
    return cv2.GaussianBlur((r>b+4).astype(np.float32),(0,0),1.6)
hexc=lambda h:np.float32([int(h[i:i+2],16) for i in(5,3,1)])
# ---- A: calmer gouache: flatten relief, sage and hay land, milky sea
a=crop('look-atlas.png'); land=landmask(a)[...,None]
p=kuwahara(a,5)*.35+cv2.edgePreservingFilter(a,flags=1,sigma_s=30,sigma_r=.36).astype(np.float32)*.65
lab=cv2.cvtColor(np.clip(p,0,255).astype(np.uint8),cv2.COLOR_BGR2LAB).astype(np.float32)
L,A,B=lab[...,0],lab[...,1]-128,lab[...,2]-128
lo=cv2.GaussianBlur(L,(0,0),60)
Ll=188+(lo-150)*.4+(L-lo)*.66; Ls=184+(lo-120)*.28+(L-lo)*.5
sn=np.clip((L-B*1.6-165)/40,0,1)*land[...,0]; sn[:520]=0; sn[880:]=0; sn[:,1500:]=0; Ll=Ll*(1-sn)+238*sn; B=B*(1-sn)
m=land[...,0]
out=np.dstack([Ll*m+Ls*(1-m),(A*.70*m+A*.66*(1-m))+128,(B*.60*m+(B*.70)*(1-m))+128])
A_=cv2.cvtColor(np.clip(out,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR)
cv2.imwrite('bg-A.jpg',A_,[1,92])
# ---- B: only soften and lift a little
b=crop('look-model.png').astype(np.float32)
hsv=cv2.cvtColor(b.astype(np.uint8),cv2.COLOR_BGR2HSV).astype(np.float32); hsv[...,1]*=.82; hsv[...,2]=np.clip(hsv[...,2]*1.03,0,255)
cv2.imwrite('bg-B.jpg',cv2.cvtColor(hsv.astype(np.uint8),cv2.COLOR_HSV2BGR),[1,92])

# ---- C: the same painting as a moonlit relief, tilted towards a horizon, lights by population
src=cv2.imread('look-atlas.png'); lm=(src[...,2].astype(int)>src[...,0]+4).astype(np.float32); lm[:480,:150]=0; lm[:230,:275]=0
lm=cv2.GaussianBlur(cv2.morphologyEx(lm,cv2.MORPH_OPEN,np.ones((3,3))),(0,0),1)
SY,SX=src.shape[:2]
P=cv2.getPerspectiveTransform(np.float32([[0,20],[1536,20],[1330,985],[150,985]]),np.float32([[-60,175],[W+60,175],[W,H],[0,H]]))
wp=lambda x:cv2.warpPerspective(x,P,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
g=cv2.cvtColor(src,cv2.COLOR_BGR2GRAY).astype(np.float32); hp=g-cv2.GaussianBlur(g,(0,0),22)
M=np.clip(wp(lm),0,1); R=cv2.GaussianBlur(wp(hp),(0,0),1.6)
yy=np.linspace(0,1,H)[:,None]*np.ones((1,W))
sea=hexc('#0b1a30')*(1-yy[...,None])+hexc('#071225')*yy[...,None]
lnd=hexc('#1d3350')*(1-yy[...,None])+hexc('#152640')*yy[...,None]
shore=np.clip(cv2.GaussianBlur(M,(0,0),16)-.05,0,1)*(1-M)
im=sea+hexc('#16405c')[None,None]*shore[...,None]*.45
im=im*(1-M[...,None])+(lnd*(1+np.clip(R,-40,60)[...,None]*.012))*M[...,None]
im+=(np.clip(R,-20,40)*.12*(1-M))[...,None]
# population
an={'mad':(-3.7,40.4,195,775),'par':(2.35,48.9,440,490),'ber':(13.4,52.5,735,395),'vie':(16.4,48.2,815,545),'rom':(12.5,41.9,700,735),'ist':(29,41,1165,755),'lon':(-.1,51.5,398,405),'dub':(-6.3,53.3,255,315),'lis':(-9.1,38.7,48,825),'kop':(12.5,55.7,728,315),'bcn':(2.2,41.4,378,728),'ath':(23.7,38,1008,880),'pal':(13.4,38.1,720,895),'ode':(30.7,46.5,1215,590),'edi':(-3.2,55.9,350,235)}
v=np.array(list(an.values())); Q=lambda lo,la:np.stack([np.ones_like(lo),lo,la,lo*la,lo**2,la**2],-1)
C,*_=np.linalg.lstsq(Q(v[:,0],v[:,1]),v[:,2:],rcond=None)
towns=[(-.1,51.5,9),(-1.9,52.5,5),(-2.2,53.5,6),(-1.5,53.8,4),(-4.2,55.9,3),(-6.3,53.3,3),(2.35,48.9,9),(4.8,45.7,4),(5.4,43.3,4),(1.4,43.6,3),(-.6,44.8,2),(-1.5,47.2,2),(3,50.6,5),(4.4,50.8,6),(4.6,52.1,8),(5.1,52,5),(6.9,51.4,9),(7.1,51.6,7),(8.6,50.1,5),(9.2,48.8,4),(11.6,48.1,4),(10,53.5,4),(13.4,52.5,6),(12.4,51.3,3),(14.4,50.1,4),(16.4,48.2,5),(19,47.5,5),(21,52.2,5),(19,50.2,6),(19.9,50,3),(16.9,52.4,2),(17,51.1,3),(8.5,47.4,3),(9.2,45.5,9),(7.7,45.1,5),(11.3,44.5,4),(12,45.4,4),(8.9,44.4,2),(11.2,43.8,3),(12.5,41.9,7),(14.3,40.9,7),(16.9,41.1,3),(15,37.5,2),(13.4,38.1,2),(-3.7,40.4,8),(2.2,41.4,7),(-.4,39.5,4),(-5.9,37.4,3),(-4.4,36.7,2),(-9.1,38.7,5),(-8.6,41.2,5),(-2.9,43.2,3),(-1,38,2),(23.7,38,6),(23,40.6,3),(29,41,9),(27.1,38.4,4),(32.9,39.9,5),(30.7,36.9,2),(26.1,44.4,5),(23.3,42.7,3),(20.5,44.8,4),(16,45.8,3),(30.5,50.4,5),(27.6,53.9,3),(30.7,46.5,3),(24,49.8,2),(12.5,55.7,4),(18,59.3,4),(10.7,59.9,3),(12,57.7,2),(24.9,60.2,3),(24.1,56.9,2),(3,36.8,5),(10.2,36.8,4),(-7.6,33.6,4),(36.2,50,3),(35,48.5,3)]
glow=np.zeros((H,W),np.float32); spk=np.zeros((H,W),np.float32)
def put(sx,sy,a):
    if not(0<=sx<SX-1 and 0<=sy<SY-1) or lm[int(sy),int(sx)]<.6: return
    q=P@[sx,sy,1]; x,y=int(q[0]/q[2]),int(q[1]/q[2])
    if 0<=x<W and 0<=y<H: spk[y,x]+=a
loc=[]
for lo,la,w in towns:
    x,y=(Q(np.array([lo*1.]),np.array([la*1.]))@C)[0]; loc.append((x,y,w))
    for i in range(int(w*w*5)):
        r=rng.exponential(2.2+w*.75); t=rng.uniform(0,6.283); put(x+r*np.cos(t),y+r*np.sin(t)*.85,rng.uniform(.4,1.3))
# threads between neighbours, then scattered villages
for i,(x,y,w) in enumerate(loc):
    d=sorted(((x-a)**2+(y-b)**2,j) for j,(a,b,_) in enumerate(loc) if j!=i)[:3]
    for dd,j in d:
        L_=dd**.5
        if L_>150: continue
        a,b,_=loc[j]; nx,ny=-(b-y)/L_,(a-x)/L_; bow=rng.uniform(-.1,.1)*L_
        for t in rng.uniform(0,1,int(L_*.3)):
            o=bow*4*t*(1-t)+rng.normal(0,2.6); put(x+(a-x)*t+nx*o,y+(b-y)*t+ny*o,rng.uniform(.05,.28))
for x,y in zip(rng.uniform(0,SX,11000),rng.uniform(0,SY,11000)):
    den=sum(w/((x-a)**2+(y-b)**2+900) for a,b,w in loc)
    if rng.uniform()<den*28: put(x,y,rng.uniform(.12,.5))
f=cv2.GaussianBlur(spk,(0,0),1.15)*9; g1=cv2.GaussianBlur(spk,(0,0),6)*26; g2=cv2.GaussianBlur(spk,(0,0),26)*60
im+=np.clip(f,0,1.25)[...,None]*hexc('#ffd9a0')*.92+(1-np.exp(-g1))[...,None]*hexc('#e8954a')*.42+(1-np.exp(-g2))[...,None]*hexc('#9a5a3a')*.30
# horizon haze and sky
xx=np.arange(W); hy=172+((xx-W/2)/W)**2*150
dy=(np.arange(H)[:,None]-hy[None,:])
sky=np.exp(np.minimum(dy,0)/60)[...,None]*hexc('#234f6d')+hexc('#050c1c')+np.exp(np.minimum(dy,0)/16)[...,None]*hexc('#50707c')*.35
st=np.zeros((H,W),np.float32)
for _ in range(170): st[rng.integers(0,165),rng.integers(0,W)]=rng.uniform(.3,1.6)
sky+=(cv2.GaussianBlur(st,(0,0),1)*6*np.clip(-dy/60,0,1))[...,None]*hexc('#dfe9f5')
hz=np.exp(-np.maximum(dy,0)/85)[...,None]; im=im*(1-hz*.92)+hexc('#2b5872')*hz*.92
e=np.clip(dy/3+.5,0,1)[...,None]; im=im*e+sky*(1-e)
im+=rng.normal(0,1.1,(H,W,1))
cv2.imwrite('bg-C.jpg',np.clip(im,0,255).astype(np.uint8),[1,94])
for n,lo,la in(('mad',-3.7,40.4),('par',2.35,48.9),('ber',13.4,52.5),('vie',16.4,48.2),('rom',12.5,41.9),('ist',29.,41.)):
    x,y=(Q(np.array([lo]),np.array([la]))@C)[0]; q=P@[x,y,1]; print(n,round(q[0]/q[2]/2),round(q[1]/q[2]/2))
for n in('mad','par','ber','vie','rom','ist'):
    q=P@[an[n][2],an[n][3],1]; print(n,'A',(round((an[n][2]-X0)*k/2),round((an[n][3]-Y0)*k/2)),'C',(round(q[0]/q[2]/2),round(q[1]/q[2]/2)))
