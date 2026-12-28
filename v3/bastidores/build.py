# Gera tudo que o site usa a partir dos quadros renderizados
import cv2,numpy as np,subprocess,os,sys,json,re
from multiprocessing import Pool
import grade as G
cv2.setNumThreads(1); Q=G.IN; M='../midia/'
NOMES=dict(trava='Trava',farol='Farol',tinta='Tinta',freio='Freio',portao='Portão',rosto='Rosto',volante='Volante',carbono='Carbono',escape='Escape',saida='Saída',passagem='Passagem',colado='Colado na roda',drone='Do alto',olho='Olho',zebra='Zebra',espelho='Lanterna',heroi='De frente',fuga='Fuga',fim='Fim')
def le(p):
    im=cv2.imread(p,cv2.IMREAD_UNCHANGED)
    if im is None:
        d=os.path.dirname(p); L=sorted(os.listdir(d)); k=int(os.path.basename(p)[:4]); im=cv2.imread(d+'/'+min(L,key=lambda x:abs(int(x[:4])-k)),cv2.IMREAD_UNCHANGED)
    im=im[...,:3]; return im.astype('f4')/(65535. if im.dtype==np.uint16 else 255.)
def suave(x,q=1.):
    h,w=x.shape[:2]; lin=x**2.2; lm=lin.max(2,keepdims=True); lin=lin*(1-.42*q*np.clip((cv2.GaussianBlur(lm,(0,0),18)[...,None]-.30)/.5,0,1))*.94; s=cv2.resize(lin,(w//4,h//4),interpolation=cv2.INTER_AREA); l=s.max(2,keepdims=True); hi=s*np.clip((l-.6)/.35,0,1); hot=s*np.clip((l-.9)/.08,0,1)
    lin+=cv2.resize(cv2.GaussianBlur(hi,(0,0),4)*.09+cv2.GaussianBlur(hi,(0,0),20)*(.05+.05*(1-q))+cv2.GaussianBlur(hot,(0,0),sigmaX=40,sigmaY=.8)*np.float32([1.3,.85,.5])*.9,(w,h)); x=np.clip(lin,0,1)**(1/2.2)
    B,g,R=x[...,0],x[...,1],x[...,2]; red=np.clip((R-g-.035-.05*(1-q))/.16,0,1); B=B-np.clip(B-g*.62,0,1)*red*.62; g=g*(1-.10*red); x=np.stack([B,g,R],2); y=x.mean(2,keepdims=True); x=np.clip(y+(x-y)*1.10,0,1); x=x*x*(3-2*x)*.32+x*.68
    return x
def grava(p,x,q): cv2.imwrite(p,(np.clip(x,0,1)*255+.5).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,q])
def seq(a):
    tipo,i,c=a
    if tipo=='passeio':
        x=le(f'{Q}passeio/{i:04d}.png'); x=cv2.resize(x,(1600,670),interpolation=cv2.INTER_AREA) if x.shape[1]!=1600 else x; x=suave(x,.30); grava(f'{M}passeio/g/{i:03d}.webp',x,74); grava(f'{M}passeio/p/{i:03d}.webp',x[:,360:1240],66)
    else:
        x=le(f'{Q}giro{c}/{i:04d}.png'); x=cv2.resize(x,(1600,900)) if x.shape[1]!=1600 else x; x=suave(x); grava(f'{M}giro/{c}/g{i:03d}.webp',x,72); grava(f'{M}giro/{c}/p{i:03d}.webp',cv2.resize(x,(960,540),interpolation=cv2.INTER_AREA),68)
def plano(a):
    n,F=a; x=np.frombuffer(G.frame(F),'u1').reshape(G.H,G.W,3)[...,::-1]; cv2.imwrite(f'{M}planos/{n}.webp',cv2.resize(x,(480,201),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,76])
def par(a):
    n,i=a; x=le(f'{Q}{n}/{i:04d}.png'); x=cv2.resize(x,(1920,804),interpolation=cv2.INTER_CUBIC) if x.shape[1]!=1920 else x; z=1.012; x=cv2.warpAffine(x,np.float32([[z,0,960*(1-z)],[0,z,402*(1-z)]]),(1920,804)); grava(f'{M}cor/{n}-antes.webp',x,80)
    y=G.grade((np.clip(x,0,1)*65535).astype('u2'),'neutro' if n!='fim' else 'neutro',99,120,False,0) ; grava(f'{M}cor/{n}-depois.webp',y,82)
if __name__=='__main__':
    for d in('passeio/g','passeio/p','planos','cor','giro/papaia','giro/grafite','giro/azul','giro/prata'): os.makedirs(M+d,exist_ok=True)
    o=sys.argv[1:] or ['passeio','giro','planos','cor','js','video']
    with Pool(2) as p:
        if 'passeio' in o: p.map(seq,[('passeio',i,'') for i in range(144)])
        if 'giro' in o: p.map(seq,[('giro',i,c) for c in('papaia','grafite','azul','prata') for i in range(72)])
        if 'planos' in o: p.map(plano,[(n,s+int(k*(.8 if n in('farol','portao','escape') else .55))) for n,(s,k,b) in G.CUT.items()])
        if 'cor' in o: p.map(par,[('heroi',40),('rosto',28),('tinta',34),('fim',90)])
    if 'js' in o:
        a=np.frombuffer(subprocess.run(['ffmpeg','-v','0','-i','./som.wav','-f','f32le','-ac','1','-ar','24000','-'],capture_output=True).stdout,'f4'); r=np.array([np.sqrt((x**2).mean()) for x in np.array_split(a,600)]); r=(r/r.max())**.8*99
        P=[dict(nome='Abertura',n=24)]+[dict(id=n,nome=NOMES[n],n=k) for n,(s,k,b) in G.CUT.items()]+[dict(nome='Preto',n=24)]
        open('../js/corte.js','w').write('// Lista de cortes do filme e envelope do som, gerados na montagem\nexport const PLANOS = '+json.dumps(P,ensure_ascii=False)+'\nexport const ONDA = '+json.dumps([int(x) for x in r])+'\n')
    if 'video' in o:
        f=lambda *a:subprocess.run(['ffmpeg','-v','error','-y',*a],check=True); F='./filme_master.mp4'
        c709=['-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-pix_fmt','yuv420p','-movflags','+faststart']
        f('-i',F,'-c','copy','-movflags','+faststart',M+'filme.mp4')
        f('-i',F,'-vf','scale=1280:536:flags=lanczos','-c:v','libx264','-b:v','4500k','-maxrate','7M','-bufsize','9M','-c:a','aac','-b:a','192k',*c709,M+'filme-1280.mp4')
        f('-i',F,'-an','-vf','scale=960:402:flags=lanczos','-c:v','libx264','-b:v','2800k','-g','3','-bf','0',*c709,M+'corte.mp4')
        # abertura muda em laço: planos de pista e final
        T={n:(s/24,(s+k)/24) for n,(s,k,b) in G.CUT.items()}
        L=['drone','heroi','passagem','fuga','colado']; fc=''.join(f"[0:v]trim={T[n][0]+.05}:{T[n][1]-.02},setpts=PTS-STARTPTS[{n}];" for n in L)+''.join(f'[{n}]' for n in L)+f'concat=n={len(L)}:v=1:a=0[v]'
        f('-i',F,'-filter_complex',fc,'-map','[v]','-an','-c:v','libx264','-b:v','5000k','-maxrate','8M','-bufsize','9M',*c709,M+'abertura.mp4')
        f('-ss',str(T['heroi'][0]+.9),'-i',F,'-frames:v','1','-q:v','3',M+'capa.jpg')
