# Desenho de som do filme: só gravações reais CC0 do Freesound, montadas no tempo dos cortes
import numpy as np, subprocess, sys
from scipy.signal import butter, sosfiltfilt, sosfilt, fftconvolve, resample_poly
SR=48000; DUR=30.0; N=int(SR*DUR); D='./snd/'; C={}
def src(i):
    if i not in C:
        a=np.frombuffer(subprocess.run(['ffmpeg','-v','0','-i',f'{D}{i}.mp3','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout,'f4').reshape(-1,2).astype('f8'); C[i]=a
    return C[i]
def filt(a,lo=None,hi=None):
    if lo: a=sosfiltfilt(butter(2,lo,'high',fs=SR,output='sos'),a,axis=0)
    if hi: a=sosfiltfilt(butter(2,hi,'low',fs=SR,output='sos'),a,axis=0)
    return a
BUS={k:np.zeros((N,2)) for k in('fx','car','mus','sub','wet')}
def put(bus,i,at,off=0,dur=None,db=-18,fi=.004,fo=.08,lo=None,hi=None,sp=1.,sp2=None,pan=0,pan2=None,wet=0,wide=1.,rms=True):
    """db = nível RMS do trecho mais forte (200 ms), sp→sp2 = velocidade variando (doppler)"""
    a=src(i); n=int((dur or (len(a)/SR-off)/sp)*SR); n=min(n,N-int(at*SR))
    v=np.linspace(sp,sp2 if sp2 else sp,n); pos=off*SR+np.cumsum(v)-v[0]; n=int(np.searchsorted(pos,len(a)-2)); pos=pos[:n]
    if n<50: print('curto',i,at); return
    x=np.stack([np.interp(pos,np.arange(len(a)),a[:,c]) for c in(0,1)],1); x=filt(x,lo,hi)
    w=min(n,int(.2*SR)); p=np.convolve((x**2).mean(1),np.ones(w)/w,'valid').max()**.5; x*=10**(db/20)/(p+1e-9)
    m=x.mean(1,keepdims=True); x=m+(x-m)*wide
    e=np.ones(n); k=min(n,int(fi*SR)); e[:k]*=np.sin(np.linspace(0,np.pi/2,k))**2; k=min(n,int(fo*SR)); e[-k:]*=np.cos(np.linspace(0,np.pi/2,k))**2; x*=e[:,None]
    q=np.linspace(pan,pan if pan2 is None else pan2,n); x=x*np.stack([np.cos((q+1)*np.pi/4),np.sin((q+1)*np.pi/4)],1)*1.414
    s=int(at*SR); BUS[bus][s:s+n]+=x
    if wet: BUS['wet'][s:s+n]+=x*wet
# ---------------------------------------------------------- ambiente e tensão
put('mus',623061,0.0,off=6,dur=13.0,db=-31,fi=1.5,fo=.05,hi=900)
put('fx',386997,0.0,dur=12.9,db=-36,fi=.4,fo=.05,lo=50)
put('sub',701100,0.0,off=0,dur=2.6,db=-21,fo=.4,hi=140)
# trava da roda
put('fx',349398,.18,off=1.95,dur=.8,db=-26,fo=.05,wet=.5,hi=5000,pan=.3)
put('fx',466716,.98,off=0,dur=.85,db=-19,fo=.06,wet=.4,hi=4200,wide=.45); put('sub',359140,1.0,dur=2.6,db=-14,fo=1.2,wet=.25)
# farol: relé, falha, acende
put('fx',480869,2.0,dur=.35,db=-22,wet=.4); put('fx',872341,2.27,db=-20,wet=.35); put('fx',872341,2.40,db=-23,sp=1.3,wet=.35); put('fx',736852,2.52,dur=1.4,db=-20,hi=3500,fo=.8,wet=.3); put('sub',212768,2.5,dur=1.5,db=-17,fo=.8)
# tinta: a luz corre na lataria
put('fx',558827,3.05,dur=2.4,db=-17,fo=.7,sp=.85,pan=-.7,pan2=.7,wet=.3); put('sub',165109,.0+3.0,off=5.6,dur=2.6,db=-17,fo=.9); put('fx',569568,3.7,off=.1,dur=1.5,db=-29,fo=.3,wet=.2)
put('fx',608217,4.75,off=.05,dur=.78,db=-24,fi=.2,fo=.02,wet=.3)
# freio girando
put('fx',459463,5.5,off=1,dur=.75,db=-20,sp=.9,sp2=2.6,fo=.02,wet=.35,pan=-.3,pan2=.3); put('fx',719831,5.5,dur=1.4,db=-18,hi=2600,fo=.8,wet=.2); put('sub',359140,5.5,dur=1.4,db=-17,fo=.7)
# portão
put('fx',383772,5.95,off=1.0,dur=1.1,db=-22,wet=.4); put('fx',414820,6.25,off=.6,dur=2.75,db=-17,wide=.5,hi=6500,fi=.05,fo=.06,wet=.45,lo=45); put('mus',177242,6.4,dur=2.65,db=-17.5,fo=.04,wet=.3); put('mus',789102,5.0,off=4.2,dur=4.0,db=-25,fi=1.4,fo=.03)
# rosto
put('sub',408141,9.0,dur=3.0,db=-11.5,fo=1.2); put('mus',647712,9.0,dur=2.6,db=-16,fo=1.4,wet=.25); put('fx',480869,9.22,off=1.75,dur=.4,db=-24,wet=.4); put('fx',736852,9.27,dur=1.3,db=-22,fo=.7,wet=.3)
# cabine e partida
put('fx',488052,10.48,db=-14,wet=.12); put('sub',539968,10.5,dur=1.2,db=-20,fo=.7); put('fx',383801,10.86,off=.6,dur=.5,db=-24); put('fx',676298,10.95,off=.15,dur=.6,db=-27,fo=.2)
put('car',659560,11.42,off=20.25,dur=.70,db=-15,fo=.06,hi=6000)
# escape
put('car',659560,12.0,off=26.0,dur=1.15,db=-10.5,fi=.01,fo=.12,wet=.16); put('car',273334,12.0,off=9.5,dur=1.1,db=-13,hi=260,fo=.1)
for t in(12.35,12.65): put('fx',719831,t,dur=.5,db=-13,fo=.35,hi=5000,wet=.25); put('sub',177242*0+359140,t,dur=.5,db=-13,fo=.3)
put('mus',383903,11.1,off=6.25,dur=1.93,db=-19,fi=.8,fo=.02)
# saída
put('car',127980,13.0,off=0,dur=1.75,db=-10.5,sp=.92,sp2=1.18,fo=.2,wet=.1); put('car',478756,13.0,off=5.7,dur=1.6,db=-13,sp=1,sp2=1.25,fo=.15); put('fx',233558,13.55,off=.2,dur=.95,db=-21,fo=.3,pan=-.2,pan2=.4,wet=.2); put('sub',408141,13.0,dur=1.6,db=-12,fo=.9)
put('fx',523978,14.0,off=.2,dur=1.0,db=-15,fo=.35)
# passagem com doppler
put('car',14833,13.85,off=1.85,dur=2.3,db=-11,sp=1.03,sp2=.95,fi=.4,fo=.15,pan=.85,pan2=-.85,wet=.12); put('car',556039,14.5,off=5.0,dur=1.55,db=-13,sp=1.12,sp2=.9,fi=.05,fo=.1,pan=.7,pan2=-.8); put('fx',118934,14.75,off=.55,dur=1.2,db=-16,fo=.6,pan=.6,pan2=-.6)
# colado na roda
put('car',18896,16.0,off=4.7,dur=1.02,db=-10.5,sp=1.1,sp2=1.22,fo=.03); put('car',333320,16.0,off=3.4,dur=1.02,db=-14,sp=1.15,fo=.03); put('sub',165109,16.0,off=5.7,dur=1.0,db=-15,fo=.1)
# drone: o ar engole tudo
put('car',18896,17.0,off=9.6,dur=1.5,db=-25,hi=420,fi=.02,fo=.1); put('sub',165109,17.0,off=5.7,dur=1.7,db=-12.5,fo=.5); put('mus',623061,17.0,off=40,dur=1.55,db=-27,fo=.05,hi=1500); put('fx',569568,17.3,off=4.6,dur=1.0,db=-28,fo=.3)
put('mus',383903,17.42,off=5.9,dur=2.08,db=-16,fi=1.2,fo=.02); put('mus',334525,17.0,off=5.45,dur=2.5,db=-23,fi=1.0,fo=.02)
# rajada de três
for k,t in enumerate((18.5,18.8333,19.1667)): put('fx',719831,t,dur=.33,db=-15+k,fo=.12,hi=4500+k*2000); put('sub',359140,t,dur=.33,db=-13+k,fo=.1); put('car',478546,t,off=2.0+k*2.4,dur=.325,db=-14.5+k*1.2,sp=1+.1*k,fo=.012,pan=(-.4,.4,0)[k])
# herói
put('sub',408141,19.5,dur=3.0,db=-10,fo=1.4); put('mus',431316,18.88,dur=4.2,db=-14,fo=1.6,wet=.15)
put('car',478546,19.5,off=4.0,dur=2.55,db=-10.5,sp=.98,sp2=1.16,fo=.06,wet=.07); put('car',127980,19.5,off=1.6,dur=1.5,db=-15,hi=700,fo=.5)
put('car',14833,19.95,off=9.0,dur=2.05,db=-17.5,lo=500,sp=1.08,sp2=.96,fi=.3,fo=.25,pan=-.6,pan2=.7,wet=.15); put('car',556039,19.5,off=16.4,dur=2.5,db=-18.5,lo=700,sp=1.05,sp2=1.12,fo=.05)
# fuga
put('car',556039,22.0,off=30.4,dur=1.98,db=-16.5,lo=600,sp=1.1,sp2=.94,fo=.03,wet=.1)
put('car',18896,22.0,off=4.9,dur=2.02,db=-10.5,sp=1.18,sp2=1.02,fo=.02,wet=.12); put('car',273334,22.0,off=23,dur=2.0,db=-15,hi=300,fo=.05); put('fx',736852,21.95,dur=1.1,db=-17,fo=.6)
for t in(23.25,23.5): put('fx',719831,t,dur=.45,db=-11.5,fo=.3,wet=.3); put('sub',359140,t,dur=.45,db=-11.5,fo=.3)
for k,t in enumerate((20.0,20.5,21.0,21.5,9.833,22.5)): put('fx',719831,t,dur=.3,db=-18.5 if k<4 else -22,fo=.2,hi=5200); put('sub',359140,t,dur=.32,db=-17 if k<4 else -21,fo=.2)
# percussão no compasso de 120 bpm, os cortes caem no tempo
put('mus',491277,13.0,off=0,dur=4.0,db=-17,fo=.04,wet=.1); put('mus',491277,19.5,off=0,dur=4.5,db=-14.5,fo=.03,wet=.12); put('mus',491278,8.0,off=6.0,dur=1.0,db=-24,fi=.3,fo=.05)
# final: silêncio, água e título
put('sub',428073,24.0,dur=3.6,db=-13,fi=.01,fo=1.6); put('sub',408141,24.0,dur=4.5,db=-11,fo=2.5,wet=.35); put('mus',633956,24.0,off=60,dur=5.0,db=-30,fi=1.0,fo=.03); put('fx',705240,24.0,off=2,dur=5.0,db=-40,fi=.3,fo=.03)
put('car',14833,24.6,off=8.4,dur=3.2,db=-31,hi=1500,fi=.3,fo=1.5,pan=.2,pan2=-.6,wet=.9)
put('mus',688793,25.5,dur=3.2,db=-19,fo=1.6,wet=.35); put('sub',701100,26.2,off=0,dur=2.7,db=-22,fi=.4,fo=.05,hi=120); put('fx',569568,27.3,off=4.7,dur=1.5,db=-29,fo=.4)
put('fx',556690,28.97,off=4.42,dur=1.0,db=-13,fo=.7,wet=.3)
# ---------------------------------------------------------- mesa
rng=np.random.default_rng(3); L=int(2.2*SR); tt=np.arange(L)/SR; ir=rng.normal(size=(L,2))*(np.exp(-tt*3.1)*(1-np.exp(-tt*160)))[:,None]; ir=filt(ir,180,5200); ir/=np.sqrt((ir**2).sum(0))
rev=np.stack([fftconvolve(BUS['wet'][:,c],ir[:,c])[:N] for c in(0,1)],1)
# a música e o ambiente abrem espaço para o motor
env=np.sqrt(np.maximum(fftconvolve((BUS['car']**2).mean(1),np.ones(4800)/4800,'same'),0)); duck=1/(1+(env/.16)**1.2*.55)
sub=BUS['sub'].mean(1,keepdims=True)*np.ones((1,2))
m=BUS['fx']+BUS['car']+BUS['mus']*duck[:,None]+filt(sub,24,None)+rev*.8
m=filt(m,22,None)
# cola suave, limitador e saída
def lim(x,th):
    p=np.abs(x).max(1); w=int(.004*SR); from_=np.lib.stride_tricks.sliding_window_view(np.pad(p,(w,w)),2*w+1).max(1); g=np.minimum(1,th/np.maximum(from_,1e-9)); k=np.hanning(2*w+1); k/=k.sum(); g=np.convolve(np.pad(g,(w,w),'edge'),k,'valid'); return x*g[:,None]
e=np.sqrt(np.convolve((m**2).mean(1),np.ones(int(.12*SR))/int(.12*SR),'same')); th=10**(-14/20); g=np.where(e>th,(e/th)**-.22,1); m*=g[:,None]; m=np.tanh(m*1.15)/1.0
G=float(sys.argv[1]) if len(sys.argv)>1 else .80; m=lim(m*G,.89)
f=int(.35*SR); m[-f:]*=np.linspace(1,0,f)[:,None]
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','pcm_s24le','./som.wav'],input=m.astype('f4').tobytes())
S='▁▂▃▄▅▆▇█'
r=[20*np.log10(np.sqrt((x**2).mean())+1e-6) for x in np.array_split(m,60)]; print('RMS/0,5 s'); print(' '.join(f'{x:.0f}' for x in r))
for k,b in BUS.items(): print(k,' '.join(f'{20*np.log10(np.sqrt((x**2).mean())+1e-6):.0f}' for x in np.array_split(b,30)))
