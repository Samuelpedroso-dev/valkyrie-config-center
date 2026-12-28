# Correção de cor, lente e montagem final do filme
import cv2,numpy as np,subprocess,sys,re,os
from PIL import Image,ImageDraw,ImageFont
from multiprocessing import Pool
cv2.setNumThreads(1)
HD='./'; IN=os.environ.get('IN',HD+'q/'); W,H=1920,804
SH=[(a,int(b),'bw=1' in l) for l in open(HD+'shots.py') for a,b in re.findall(r"shot\('(\w+)',(\d+),",l) if 'site=1' not in l]
CUT={};k=24
for a,n,b in SH: CUT[a]=(k,n,b);k+=n
TOT=k+24
yy,xx=np.mgrid[0:H,0:W].astype('f4'); rr=((xx-W/2)/(W/2))**2+((yy-H/2)/(H/2)*.62)**2
VIG=(1-.30*np.clip(rr,0,2)**1.35)[...,None].astype('f4')
rng=np.random.default_rng(5); GR=[]
for i in range(9):
    g=rng.normal(size=(H,W,1)).astype('f4'); g=cv2.GaussianBlur(g,(0,0),.75); g/=g.std(); GR.append(g[...,None])
HIT={'trava':1.2,'tinta':.3,'freio':.8,'rosto':1.2,'escape':.6,'saida':1.3,'passagem':.7,'colado':.8,'olho':1,'zebra':1.2,'espelho':1.4,'heroi':1.8,'fuga':1,'fim':.6}
FT=lambda w,s,wd=100:(lambda f:(f.set_variation_by_axes([wd,w]),f)[1])(ImageFont.truetype(HD+'any.ttf',s))
def text(img,items):
    """items: (texto, tamanho, x, y, alfa, espaçamento, peso)"""
    L=Image.new('L',(W,H),0); d=ImageDraw.Draw(L)
    for t,s,x,y,a,tr,w in items:
        f=FT(w,s); tot=sum(d.textlength(c,font=f)+tr for c in t)-tr; X=W/2-tot/2 if x is None else x
        for c in t: d.text((X,y),c,font=f,fill=int(255*a)); X+=d.textlength(c,font=f)+tr
    m=np.asarray(L,'f4')[...,None]/255; g=cv2.GaussianBlur(m,(0,0),9)[...,None]; return img*(1-m)+m*.93+g*.10
def grade(x,name,i,n,bw,F):
    x=x.astype('f4')/65535.; h=HIT.get(name,0)
    # soco de câmera no corte, com leve oscilação de janela de projeção
    z=1.012+.045*h*np.exp(-i/2.2); sx=np.sin(F*1.7)*.5+h*9*np.exp(-i/2.5)*np.sin(i*2.4+len(name)); sy=np.cos(F*2.3)*.5+h*7*np.exp(-i/2.5)*np.cos(i*2.9)
    ch=[]
    for c,k in((0,1.0011),(1,1.0),(2,.9991)): # aberração: vermelho e azul com escalas levemente diferentes
        q=z*k; ch.append(cv2.warpAffine(x[...,c],np.float32([[q,0,W/2*(1-q)+sx],[0,q,H/2*(1-q)+sy]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT))
    x=np.clip(np.stack(ch,2),0,1)
    if name in('espelho','fuga'): # lanterna estourada volta a ser vermelha
        B,V,R=x[...,0],x[...,1],x[...,2]; m=np.clip((R-.80)/.10,0,1)*np.clip((R-V-.09)/.07,0,1)*np.clip((.13-(V-B))/.05,0,1); m=cv2.GaussianBlur(m,(0,0),1.2); k=1-m*.80; x=np.stack([B*k,V*k,R],2)
    lin=x**2.2
    # brilho de lente em quarto de tela: difuso, halação e risco anamórfico
    s=cv2.resize(lin,(W//4,H//4),interpolation=cv2.INTER_AREA); l=s.max(2,keepdims=True); hi=s*np.clip((l-.55)/.35,0,1); hot=s*np.clip((l-.86)/.10,0,1)
    if name in('colado','fuga','heroi','portao','fim','passagem'): hot=hot*np.clip(1-cv2.blur(hot.max(2),(41,41))*2.2,0,1)[...,None] # céu claro não vira risco
    if name=='portao': hot=hot*.10
    if name in('espelho','fuga'): hot=np.maximum(hot,s*np.clip((s[...,2:]-.70)/.15,0,1)*np.clip((s[...,2:]-s[...,1:2]*2.2)/.3,0,1))
    b=cv2.GaussianBlur(hi,(0,0),5)*.10+cv2.GaussianBlur(hi,(0,0),26)*.13; ha=cv2.GaussianBlur(hi,(0,0),2.2)*np.float32([.10,.22,1.])*.10
    st=cv2.GaussianBlur(hot,(0,0),sigmaX=58,sigmaY=.8)*np.float32([1.35,.85,.50])*1.7+cv2.GaussianBlur(hot,(0,0),sigmaX=14,sigmaY=.7)*.8
    lin=lin+cv2.resize(b+ha+st,(W,H),interpolation=cv2.INTER_LINEAR)
    lin*=VIG; x=np.clip(lin,0,None); x=x/(1+np.clip(x-.8,0,None)*.6); x=np.clip(x,0,1)**(1/2.2)
    B,G,R=x[...,0],x[...,1],x[...,2]
    if bw:
        y=.42*R+.46*G+.12*B; y=np.clip((y-.018)*1.10,0,1); y=y*y*(3-2*y)*.62+y*.38; x=np.stack([y*1.0,y*.992,y*.975],2); ga=.034
    else:
        # o rosa do céu na lataria volta a ser laranja
        red=np.clip((R-G-.10)/.18,0,1); d=np.clip(B-G*.62,0,1)*red; B=B-d*.62; G=G+red*.012; x=np.stack([B,G,R],2)
        y=(.0722*B+.7152*G+.2126*R)[...,None]; x=y+(x-y)*1.14
        x=np.clip(x,0,1); x=x*x*(3-2*x)*.50+x*.50
        sh=(1-y)**3; lt=y**1.5; x=x+sh*np.float32([.016,.008,-.006])+lt*np.float32([-.040,-.004,.018]); ga=.021
    y=x.mean(2,keepdims=True); x=x+GR[(F*5)%9][::1 if F%2 else -1]*ga*(.35+1.3*np.sqrt(np.clip(y,0,1))*(1-np.clip(y,0,1)))
    return x
def credits(x,name,i,n):
    f=lambda a,b:float(np.clip((i-a)/7,0,1)*np.clip((b-i)/7,0,1))
    if name=='tinta': x=text(x,[('McLAREN 765LT',30,1180,640,f(10,54),9,620),('MODELO 3D  ZAIN JAFAR',17,1181,688,f(14,54)*.72,5,430)])
    if name=='portao': x=text(x,[('SOM REAL, LUZ TRAÇADA RAIO A RAIO',17,None,712,f(14,60)*.75,6,430)])
    return x
# relâmpagos: poucos quadros de outro plano, em cima da batida
REL={'heroi':[(12,4,'zebra',2,1),(24,4,'colado',10,1),(36,4,'escape',8,0),(48,4,'olho',2,0)],'rosto':[(20,3,'farol',14,1)],'fuga':[(12,3,'freio',8,1)]}
def frame(F):
    if F<24:
        i=F; x=np.zeros((H,W,3),'f4'); x=text(x,[('SAMUEL PEDROSO',27,None,388,float(np.clip((i-3)/6,0,1)*np.clip((22-i)/3,0,1)),16,560)])+GR[F%9]*.008; return (np.clip(x,0,1)*255+.5).astype('u1')[...,::-1].tobytes()
    if F>=TOT-24: return (np.clip(GR[F%9]*.006+np.zeros((H,W,3),'f4'),0,1)*255).astype('u1').tobytes()
    for a,(s,n,bw) in CUT.items():
        if s<=F<s+n: i=F-s; break
    a0,i0,seg=a,i,0
    for q,(p,m,b,j,w) in enumerate(REL.get(a,[])):
        if i>=p: seg=q+1
        if p<=i<p+m: a,i,bw,seg=b,j+i-p,bool(w),-1; break
    im=cv2.imread(f'{IN}{a}/{i:04d}.png',cv2.IMREAD_UNCHANGED)
    if im is None:
        d=f'{IN}{a}'; L=sorted(os.listdir(d)) if os.path.isdir(d) else []
        if not L: return bytes(W*H*3)
        im=cv2.imread(d+'/'+min(L,key=lambda x:abs(int(x[:4])-i)),cv2.IMREAD_UNCHANGED)
    if im.dtype==np.uint8: im=im.astype('u2')*257
    if im.shape[:2]!=(H,W): im=cv2.resize(im,(W,H),interpolation=cv2.INTER_CUBIC)
    im=im[...,:3]
    if a0=='heroi' and seg>0: # reenquadra a cada batida
        k=(1,1.13,1.28,1.46,1.0)[seg]; cx,cy=(960,430) if seg<3 else (900,440); im=cv2.warpAffine(im,np.float32([[k,0,cx*(1-k)],[0,k,cy*(1-k)]]),(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
    ii=i if seg==0 else (i0-REL[a0][seg-1][0]-REL[a0][seg-1][1] if seg>0 else i0-[p for p,m,*_ in REL[a0] if p<=i0<p+m][0])
    x=credits(grade(im,a,ii if a0 in REL else i,n,bw,F),a if seg>=0 else '',i,n)
    if a=='heroi' and i==0: x=x*.4+.62
    if a in('saida','fuga') and i==0: x=x*1.35
    return (np.clip(x,0,1)*255+.5).astype('u1')[...,::-1].tobytes()
if __name__=='__main__':
    if sys.argv[1]=='foto':
        for a in sys.argv[2:]:
            n,i=a.split('@'); F=CUT[n][0]+int(i) if n!='preto' else int(i); im=np.frombuffer(frame(F),'u1').reshape(H,W,3); cv2.imwrite(f'/tmp/g_{n}_{i}.jpg',im[...,::-1],[1,90])
    else:
        out=sys.argv[1]; r=range(TOT)
        ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-i',HD+'som.wav','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-b:v','11M','-maxrate','18M','-bufsize','24M','-g','48','-c:a','aac','-b:a','256k','-movflags','+faststart','-t',str(TOT/24),out],stdin=subprocess.PIPE)
        with Pool(2) as p:
            for b in p.imap(frame,r,chunksize=4): ff.stdin.write(b)
        ff.stdin.close(); print('ok',ff.wait(),TOT/24)
