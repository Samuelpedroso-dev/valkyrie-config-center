# Plano a plano. t vai de 0 a 1 dentro do plano, i é o quadro.
W1=(1,1,1); WARM=(1,.80,.60); COOL=(.62,.78,1); FW=V(.637,22.697,.22); RW=V(.645,24.477,.222)
def s_lock(t,i): x=lerp(-1.6,1.5,ease(t)); return dict(pos=(1.42,22.36,.30),tgt=(.655,22.69,.225),fov=95,fs=2.0,spin=-.22*t,la=((2.2,22.7+x,1.0),(.6,22.7,.2),.10,1.6,26,W1),lb=((1.6,21.2,1.9),(.6,22.7,.3),.5,.5,9,W1),hand=.7)
shot('trava',24,'ESTUDIO',s_lock,bw=1)
def s_head(t,i): on=0 if i<7 else (9 if i in(7,8) else 1.2 if i in(9,10) else lerp(8,17,t)); return dict(pos=(1.02+.05*t,21.42,.40),tgt=(.50,22.18,.325),fov=88,fs=1.8,head=on,la=((-1.2,21.6,1.5),(.4,22.2,.35),.12,2.4,12,W1),lb=((2.6,22.2,.9),(.6,22.2,.35),.10,1.4,7,W1),hand=.7)
shot('farol',24,'ESTUDIO',s_head,bw=1)
def s_paint(t,i): y=lerp(20.6,24.9,ease(t)*.92+t*.08); return dict(pos=(1.62-.10*t,22.02+.16*t,.72),tgt=(.545,22.72+.06*t,.415),fov=85,fs=2.4,la=((1.15,y,1.5),(.5,y+.15,.4),.16,2.6,46,W1),lb=((2.7,23.6,.7),(.6,22.8,.35),.12,2.6,16,WARM),lc=((-1.6,23.4,1.7),(.4,22.8,.45),.3,2.2,20,COOL),hand=.5)
shot('tinta',60,'ESTUDIO',s_paint)
def s_disc(t,i): return dict(pos=(1.18,24.12+.05*t,.42),tgt=(.62,24.50,.25),fov=92,fs=1.8,spin=-2.6*in3(t),la=((2.0,25.4-1.2*t,1.2),(.6,24.5,.25),.10,1.4,20,W1),lb=((1.9,23.2,.4),(.6,24.4,.2),.10,1.0,6,W1),hand=.8)
shot('freio',18,'ESTUDIO',s_disc,bw=1)
SUNR=(math.radians(61),0,math.radians(-14)); so.rotation_euler=(math.radians(62),0,math.radians(-12)+math.pi*0)
def s_door(t,i): return dict(pos=(-.55+.35*t,27.9-.55*t,.42),tgt=(.05,22.6,.42),fov=31,fs=4,door=2.05*ease(min(1,t*1.12)),sun=20,saz=255,sel=13,sky=.75,tub=.9,kick=9,hand=.8)
shot('portao',66,'BOX',s_door)
def s_face(t,i): return dict(pos=(-1.05+.22*t,20.75,.13),tgt=(-.05,22.6,.27),fov=38,fs=2.8,foc=(-.42,22.12,.32),door=2.05,sun=7,saz=235,sel=16,sky=.4,tub=7,kick=60,head=lerp(3,14,min(1,max(0,(i-6)/5))),hand=.9)
shot('rosto',36,'BOX',s_face)
def s_cock(t,i): return dict(pos=(-.01+.04*t,23.40,.625),tgt=(-.24,22.90,.46),fov=24,fs=2.2,foc=(-.285,23.0,.50),door=2.05,sun=30,saz=258,sel=14,sky=.9,tub=2,ckp=90,ins=2.2,hand=1.1)
shot('volante',24,'BOX',s_cock)
def s_carb(t,i): x=lerp(-.7,.9,t); return dict(pos=(.98,21.55,.20),tgt=(.42,22.05,.135),fov=90,fs=2.0,la=((1.2+x*.5,21.0,.9),(.45,22.0,.12),.10,1.4,14,W1),lb=((-.6,21.0,.5),(.4,22.0,.15),.2,.5,4,W1),hand=.8)
shot('carbono',12,'ESTUDIO',s_carb,bw=1)
def s_exh(t,i):
    fl=[0,0,0,0,0,0,0,0,5,16,9,3,1,0,0,7,20,12,5,2,1,0,0,0][min(i,23)]; return dict(pos=(-.50+.04*t,25.95,.50),tgt=(.02,24.9,.425),fov=72,fs=2.0,tail=4,fire=fl,la=((-1.4,25.6,1.5),(0,24.9,.45),.12,2.0,11,W1),lb=((1.6,25.8,.9),(0,24.9,.4),.10,1.4,6,COOL),hand=1.6+fl*.08)
shot('escape',24,'ESTUDIO',s_exh)
def s_go(t,i): d=5.4*in3(t); return dict(carY=-d,spin=-d/.223,spinr=-d/.223*2,pos=(.95,17.6,.16),tgt=(.12-.1*t,22.4-d,.28),fov=52,fs=2.8,foc=(.3,22.1-d,.3),door=2.05,sun=11,saz=228,sel=14,sky=.4,tub=5,kick=50,head=34,hand=1.3)
shot('saida',36,'BOX',s_go)
# pista: o carro anda de verdade, 40 unidades por segundo
VEL=1.62; R=.223; to.rotation_euler=(math.radians(79),0,math.radians(152)); SK=dict(sky=.42,tsun=7)
def trk(i,base=0,saz=230,sel=8,v=VEL,**k): y=-base-v*i; return {**dict(carY=y,spin=y/R,saz=saz,sel=sel),**SK,**k}
def s_pass(t,i): b=trk(i,-14,222,9,sky=.4); y=b['carY']; return dict(b,pos=(8.2,2.6,.62),tgt=(.3,23.2+y+.25*math.sin(t*3),.34),fov=88,fs=4,head=40,tail=3,hand=.9)
shot('passagem',36,'PISTA',s_pass)
def s_rodinha(t,i): return dict(trk(i,60,284,6,sky=.34),follow=1,pos=(1.30,23.75,.13),tgt=(.72,22.35,.24),fov=26,fs=4,foc=(.66,22.75,.25),carX=1.9+.35*math.sin(t*2.2),head=40,hand=1.6,roll=-3)
shot('colado',24,'PISTA',s_rodinha)
def s_top(t,i): return dict(trk(i,120,205,13,sky=.36),follow=1,pos=(-.5+.5*t,24.6-.5*t,6.1-.5*t),tgt=(.35,23.0,.1),fov=34,fs=5.6,carX=2.0-.6*t,head=40,tail=3,hand=.8,roll=lerp(-14,-6,t))
shot('drone',36,'PISTA',s_top)
def s_eye(t,i): return dict(trk(i,190,300,12),follow=1,pos=(-1.02,21.35,.36),tgt=(-.45,22.25,.33),fov=70,fs=2.0,head=40,hand=2.2)
shot('olho',8,'PISTA',s_eye)
def s_kerb(t,i): return dict(trk(i,230,300,10),follow=1,pos=(2.5,22.2,.15),tgt=(.7,23.4,.12),fov=30,fs=2.8,carX=3.1,head=40,hand=2.6,roll=5)
shot('zebra',8,'PISTA',s_kerb,bw=1)
def s_mir(t,i): return dict(trk(i,260,250,5,sky=.34),follow=1,pos=(-1.05,26.1,.66),tgt=(-.33,24.95,.46),fov=62,fs=2.4,tail=20,head=40,hand=2.0)
shot('espelho',8,'PISTA',s_mir)
def s_hero(t,i): return dict(trk(i,40,112,8,sky=.25,tsun=8),follow=1,pos=(-1.75+.75*t,18.6+.25*t,.15+.10*t),tgt=(-.02,22.9,.27),fov=44,fs=3.2,foc=(-.3,22.1,.3),head=40,carX=.4*math.sin(t*1.6),hand=1.1,roll=lerp(3,-1.5,t))
shot('heroi',60,'PISTA',s_hero)
def s_chase(t,i): return dict(trk(i,150,259,5,sky=.33),follow=1,pos=(.72-.4*t,29.0-.7*t,.30+.18*t),tgt=(0,23.6,.36),fov=36,fs=4,tail=lerp(3,3,t) if i<30 else 22,fire=(18 if i in(30,31,36,37) else 5 if i in(32,38) else 0),carX=-.5+.9*ease(t),hand=1.4,roll=lerp(-2,3,t))
shot('fuga',48,'PISTA',s_chase)
def s_end(t,i):
    on=0 if i<36 else (4 if i in(36,37) else .25 if i in(38,39,40) else 3.4 if i==41 else .8 if i in(42,43) else lerp(2.2,3.2,min(1,(i-44)/20)))
    return dict(tit=on,pos=(-3.3+.35*ease(t),18.35+.35*ease(t),.16+.05*t),tgt=(-.10,23.15,.36),fov=47,fs=3.2,foc=(-.3,22.2,.3),sky=.06,saz=96,head=40,tail=5,ring=34,front=12,hand=.45)
shot('fim',120,'FINAL',s_end)

# ------------------------------ materiais do site: travelling de rolagem e giro 360
KP=[((1.95,20.1,.50),(.10,22.3,.30),46),((1.08,21.32,.42),(.50,22.2,.33),58),((1.78,22.30,.32),(.62,22.74,.24),62),((1.95,23.40,.40),(.60,23.62,.29),50),((1.80,24.75,.52),(.60,24.46,.31),56),((.95,26.25,.56),(.02,24.95,.41),58),((-1.25,27.5,.66),(0,24.3,.33),50)]
def cat(vals,t):
    n=len(vals)-1; x=min(t*n,n-1e-6); k=int(x); u=x-k; g=lambda j:vals[max(0,min(n,j))]
    f=lambda a,b,c,d:.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3)
    A=[g(k-1),g(k),g(k+1),g(k+2)]; return tuple(f(*[q[j] for q in A]) for j in range(len(A[0])))
def s_tour(t,i):
    p=cat([k[0] for k in KP],t); q=cat([k[1] for k in KP],t); fv=cat([(k[2],) for k in KP],t)[0]
    return dict(pos=p,tgt=q,fov=fv,fs=3.2,head=15,tail=5,la=((.75,q[1]-.5+math.sin(t*9)*.5,1.9),(.2,q[1],.3),.34,3.0,120,W1),lb=((2.7,p[1]+1.0*math.cos(t*7),.75),(.6,q[1],.26),.40,2.4,75,WARM),lc=((-2.2,q[1]+.6,1.9),(0,q[1],.4),.4,3.4,60,COOL),amb=.05,hand=0)
shot('passeio',144,'ESTUDIO',s_tour,site=1)
def s_spin(t,i): a=2*math.pi*i/72; return dict(yaw=a,carX=.52*math.sin(a),carY=.52-.52*math.cos(a),pos=(0,16.9,.86),tgt=(0,23.5,.27),fov=60,fs=11,head=12,tail=4,la=((0,23.2,3.0),(0,23.5,0),4.6,1.5,420,W1),lb=((-3.6,20.4,1.1),(0,23.4,.3),.9,3.0,260,(.80,.89,1)),lc=((3.6,20.8,1.5),(0,23.5,.35),.5,3.0,170,(1,.86,.72)),amb=.07,hand=0)
shot('giro',72,'ESTUDIO',s_spin,site=1)
