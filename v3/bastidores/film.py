# 765, o filme. Cenários, 17 planos, câmera na mão, tudo em um único arquivo de cena.
import bpy, math, os, sys, random
from mathutils import Vector, noise, Matrix
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import look
from look import N,S,simple,emit
HERE=look.HERE; FPS=24; G=0.   # altura do chão
O=look.load(); sc=bpy.context.scene; CAR=O['car controller']; Y0=CAR.location.y
sc.render.fps=FPS
mo=bpy.data.objects.get('mirror object')
if mo: bpy.context.view_layer.update(); mw=mo.matrix_world.copy(); mo.parent=CAR; mo.matrix_parent_inverse=CAR.matrix_world.inverted(); mo.matrix_world=mw
def coll(n):
    c=bpy.data.collections.new(n); sc.collection.children.link(c); return c
STU,BOX,TRK,DSK=[coll(n) for n in('ESTUDIO','BOX','PISTA','FINAL')]
MT={}
def mat(n,f,*a,**k):
    if n not in MT: MT[n]=bpy.data.materials.new(n); f(MT[n],*a,**k)
    return MT[n]
def mesh(c,name,verts,faces,m,smooth=False):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.materials.append(m); o=bpy.data.objects.new(name,me); c.objects.link(o)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    return o
def box(c,name,x0,x1,y0,y1,z0,z1,m,bev=0):
    v=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]; o=mesh(c,name,v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],m)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=2
    return o
def plane(c,name,x0,x1,y0,y1,z,m): return mesh(c,name,[(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],[(0,1,2,3)],m)
def area(c,name,loc,tgt,sx,sy,e,col=(1,1,1),spread=180,cam=False):
    l=bpy.data.lights.new(name,'AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=e; l.color=col; l.spread=math.radians(spread); o=bpy.data.objects.new(name,l); c.objects.link(o); o.location=loc; aim(o,tgt); o.visible_camera=cam; return o
def aim(o,t): o.rotation_euler=(Vector(t)-Vector(o.location)).to_track_quat('-Z','Y').to_euler()

# ---------------------------------------------------------------- materiais de cenário
def m_floor(m,col=(.045,.044,.043),wet=.5,scale=1.0,seam=0):
    nt,b=simple(m,col,0,.3); L=nt.links.new; tc=N(nt,'ShaderNodeTexCoord')
    n=N(nt,'ShaderNodeTexNoise'); S(n,Scale=1.1*scale,Detail=9.0,Roughness=.62); L(tc.outputs['Object'],n.inputs['Vector']); r=N(nt,'ShaderNodeMapRange'); S(r,From_Min=.42,From_Max=.60,To_Min=.52,To_Max=.06 if wet>.4 else .22); L(n.outputs[0],r.inputs[0])
    f=N(nt,'ShaderNodeTexNoise'); S(f,Scale=38.0*scale,Detail=8.0,Roughness=.7); L(tc.outputs['Object'],f.inputs['Vector']); ad=N(nt,'ShaderNodeMath',operation='MULTIPLY_ADD'); L(f.outputs[0],ad.inputs[0]); ad.inputs[1].default_value=.16; L(r.outputs[0],ad.inputs[2]); L(ad.outputs[0],b.inputs['Roughness'])
    cr=N(nt,'ShaderNodeMix',data_type='RGBA'); L(f.outputs[0],cr.inputs[0]); cr.inputs[6].default_value=(*[c*.45 for c in col],1); cr.inputs[7].default_value=(*[c*1.7 for c in col],1); L(cr.outputs[2],b.inputs['Base Color'])
    bp=N(nt,'ShaderNodeBump'); S(bp,Strength=.12,Distance=.004); L(f.outputs[0],bp.inputs['Height']); L(bp.outputs[0],b.inputs['Normal'])
def m_asphalt(m,wet=0.):
    nt,b=simple(m,(.05,.05,.051),0,.7); L=nt.links.new; tc=N(nt,'ShaderNodeTexCoord')
    v=N(nt,'ShaderNodeTexVoronoi'); S(v,Scale=70.0); L(tc.outputs['Object'],v.inputs['Vector']); g=N(nt,'ShaderNodeTexNoise'); S(g,Scale=130.0,Detail=6.0,Roughness=.75); L(tc.outputs['Object'],g.inputs['Vector'])
    mp=N(nt,'ShaderNodeMapping'); S(mp,Scale=(1.6,.035,1.)); L(tc.outputs['Object'],mp.inputs['Vector']); st=N(nt,'ShaderNodeTexNoise'); S(st,Scale=2.2,Detail=7.0,Roughness=.6); L(mp.outputs[0],st.inputs['Vector'])
    big=N(nt,'ShaderNodeTexNoise'); S(big,Scale=.35,Detail=6.0); L(tc.outputs['Object'],big.inputs['Vector'])
    c1=N(nt,'ShaderNodeMix',data_type='RGBA'); L(g.outputs[0],c1.inputs[0]); c1.inputs[6].default_value=(.014,.014,.015,1); c1.inputs[7].default_value=(.062,.060,.058,1)
    rr=N(nt,'ShaderNodeMapRange'); S(rr,From_Min=.50,From_Max=.66,To_Min=0.0,To_Max=.8); L(st.outputs[0],rr.inputs[0]); c2=N(nt,'ShaderNodeMix',data_type='RGBA'); L(rr.outputs[0],c2.inputs[0]); L(c1.outputs[2],c2.inputs[6]); c2.inputs[7].default_value=(.011,.011,.012,1); L(c2.outputs[2],b.inputs['Base Color'])
    r=N(nt,'ShaderNodeMapRange'); S(r,From_Min=.40,From_Max=.58,To_Min=.72,To_Max=.72-wet*.68); L(big.outputs[0],r.inputs[0]); L(r.outputs[0],b.inputs['Roughness'])
    bs=N(nt,'ShaderNodeMapRange'); S(bs,From_Min=.40,From_Max=.58,To_Min=.55,To_Max=.55*(1-wet*.93)); L(big.outputs[0],bs.inputs[0]); bp=N(nt,'ShaderNodeBump'); S(bp,Distance=.006); L(bs.outputs[0],bp.inputs['Strength']); L(v.outputs[0],bp.inputs['Height']); L(bp.outputs[0],b.inputs['Normal'])
def m_grass(m):
    nt,b=simple(m,(.04,.06,.015),0,.9); L=nt.links.new; tc=N(nt,'ShaderNodeTexCoord'); n=N(nt,'ShaderNodeTexNoise'); S(n,Scale=9.0,Detail=12.0,Roughness=.8); L(tc.outputs['Object'],n.inputs['Vector']); c=N(nt,'ShaderNodeMix',data_type='RGBA'); L(n.outputs[0],c.inputs[0]); c.inputs[6].default_value=(.012,.022,.005,1); c.inputs[7].default_value=(.14,.13,.035,1); L(c.outputs[2],b.inputs['Base Color']); bp=N(nt,'ShaderNodeBump'); S(bp,Strength=1.0,Distance=.05); L(n.outputs[0],bp.inputs['Height']); L(bp.outputs[0],b.inputs['Normal'])
def m_worn(m,col,rough=.42):
    nt,b=simple(m,col,0,rough); L=nt.links.new; tc=N(nt,'ShaderNodeTexCoord'); n=N(nt,'ShaderNodeTexNoise'); S(n,Scale=7.0,Detail=10.0,Roughness=.75); L(tc.outputs['Object'],n.inputs['Vector']); r=N(nt,'ShaderNodeMapRange'); S(r,From_Min=.50,From_Max=.72,To_Min=0.0,To_Max=.75); L(n.outputs[0],r.inputs[0]); c=N(nt,'ShaderNodeMix',data_type='RGBA'); L(r.outputs[0],c.inputs[0]); c.inputs[6].default_value=(*col,1); c.inputs[7].default_value=(.02,.019,.018,1); L(c.outputs[2],b.inputs['Base Color']); bp=N(nt,'ShaderNodeBump'); S(bp,Strength=.25,Distance=.01); L(n.outputs[0],bp.inputs['Height']); L(bp.outputs[0],b.inputs['Normal'])
def m_wall(m):
    nt,b=simple(m,(.06,.06,.063),0,.75); L=nt.links.new; tc=N(nt,'ShaderNodeTexCoord'); br=N(nt,'ShaderNodeTexBrick'); S(br,Scale=2.4,Mortar_Size=.012,Color1=(.075,.075,.08,1),Color2=(.055,.056,.06,1),Mortar=(.02,.02,.02,1)); mp=N(nt,'ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(math.pi/2,0,0); L(tc.outputs['Object'],mp.inputs['Vector'])
    cx=N(nt,'ShaderNodeSeparateXYZ'); L(tc.outputs['Object'],cx.inputs[0]); cb=N(nt,'ShaderNodeCombineXYZ'); a=N(nt,'ShaderNodeMath',operation='ADD'); L(cx.outputs[0],a.inputs[0]); L(cx.outputs[1],a.inputs[1]); L(a.outputs[0],cb.inputs[0]); L(cx.outputs[2],cb.inputs[1]); L(cb.outputs[0],br.inputs['Vector']); L(br.outputs[0],b.inputs['Base Color']); bp=N(nt,'ShaderNodeBump'); S(bp,Strength=.5,Distance=.01); L(br.outputs[1],bp.inputs['Height']); bp.invert=True; L(bp.outputs[0],b.inputs['Normal'])

# ---------------------------------------------------------------- estúdio de macros
plane(STU,'piso',-20,20,3,43,G,mat('piso_estudio',m_floor,(.018,.018,.019),.6,.8))
ST={k:area(STU,'e_'+k,(0,23.5,3),(0,23.5,0),1,1,0) for k in('a','b','c')}
# ---------------------------------------------------------------- box da equipe
W=mat('parede',m_wall); D=mat('grafite',simple,(.02,.021,.023),.3,.42); AL=mat('aluminio',simple,(.55,.56,.58),1,.33); OR=mat('faixa',m_worn,(.62,.11,.008),.4); WH=mat('tinta branca',m_worn,(.62,.62,.6),.45)
plane(BOX,'piso_box',-5,5,20.2,30,G,mat('epoxi',m_floor,(.055,.056,.058),.6,1.0))
plane(BOX,'patio',-160,160,-260,20.2,G-.002,mat('patio',m_asphalt,.25))
box(BOX,'esq',-5.1,-5,20.2,30,G,3.2,W); box(BOX,'dir',5,5.1,20.2,30,G,3.2,W); box(BOX,'fundo',-5,5,30,30.1,G,3.2,W); box(BOX,'teto',-5.1,5.1,20.1,30.1,3.2,3.3,D)
box(BOX,'v_esq',-5,-1.75,20.1,20.3,G,3.2,D); box(BOX,'v_dir',1.75,5,20.1,20.3,G,3.2,D); box(BOX,'verga',-1.75,1.75,20.1,20.3,1.85,3.2,D)
for i in range(5): box(BOX,f'viga{i}',-5,5,21.6+i*1.9,21.75+i*1.9,2.95,3.2,D)
for x in(-1.68,1.68): plane(BOX,'fx',x-.035,x+.035,20.6,28,G+.001,OR)
box(BOX,'faixa_e',-4.995,-4.98,20.3,30,.75,.95,OR); box(BOX,'faixa_d',4.98,4.995,20.3,30,.75,.95,OR)
TUB=mat('tubo',emit,(.80,.90,1),9.0)
for x in(-2.3,2.3):
    for y in(22.3,25.2,28.1): box(BOX,'cal',x-.10,x+.10,y-.72,y+.72,2.78,2.84,AL); box(BOX,'tubo',x-.025,x+.025,y-.68,y+.68,2.755,2.78,TUB)
random.seed(4)
for x,s in((-4.6,1),(4.6,-1)): # carrinhos de ferramentas e armários
    for k in range(3):
        y=23.4+k*2.1; box(BOX,'arm',x-.32,x+.32,y-.5,y+.5,G+.06,.62,D,.012)
        for j in range(5): z=G+.12+j*.115; box(BOX,'gav',x+s*.322,x+s*.334,y-.47,y+.47,z,z+.1,D,.004); box(BOX,'pux',x+s*.336,x+s*.352,y-.3,y+.3,z+.074,z+.086,AL)
        box(BOX,'tampo',x-.34,x+.34,y-.52,y+.52,.62,.645,AL,.006)
import bmesh
def half_tyre():
    o=O['front tyres']; bm=bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.x<0],context='VERTS'); c=sum((v.co for v in bm.verts),Vector())/len(bm.verts); bm.transform(Matrix.Translation(-c)); me=bpy.data.meshes.new('pneu'); bm.to_mesh(me); bm.free(); me.materials.append(bpy.data.materials['tyre']); return me
TY=half_tyre(); TWD=max(v.co.x for v in TY.vertices)-min(v.co.x for v in TY.vertices)
def stack(x,y,n):
    for i in range(n):
        o=bpy.data.objects.new('pilha',TY); BOX.objects.link(o); o.matrix_world=Matrix.Translation((x+random.uniform(-.012,.012),y+random.uniform(-.012,.012),G+TWD*(i+.5)))@Matrix.Rotation(random.random()*6,4,'Z')@Matrix.Rotation(math.pi/2,4,'Y')
for x,y,n in((-3.9,21.3,4),(-3.2,21.15,3),(3.9,21.4,4),(4.0,22.15,2),(3.3,21.2,3)): stack(x,y,n)
SLATS=[]
door=bpy.data.objects.new('porta',None); BOX.objects.link(door)
for i in range(22):
    o=box(BOX,'lamina',-1.75,1.75,20.19,20.215,G+i*.0885,G+i*.0885+.083,AL,.006); o.parent=door
SOL=bpy.data.lights.new('sol','SUN'); SOL.angle=math.radians(.6); SOL.color=(1,.80,.58); SOL.energy=0; so=bpy.data.objects.new('sol',SOL); BOX.objects.link(so)
FILL=area(BOX,'ceu_porta',(0,18.5,2.2),(0,23,.4),4,3,0,(.62,.76,1))
INS=area(BOX,'dentro',(-.02,23.25,.735),(-.27,22.9,.45),.30,.10,0,(.75,.85,1)); CKP=area(BOX,'cabine',(.5,22.2,1.35),(-.2,22.95,.42),.5,.5,0,(1,.84,.66)); CKP2=area(BOX,'cabine2',(-1.2,22.6,.9),(-.25,22.95,.45),.6,.3,0,(.6,.78,1))
KICK=area(BOX,'recorte',(0,29.2,2.4),(0,24,.4),3.4,.5,0,(.65,.80,1))
# ---------------------------------------------------------------- pista
Ya,Yb=-420,60
plane(TRK,'asfalto',-4.2,4.2,Ya,Yb,G,mat('asfalto',m_asphalt,0.))
for s in(-1,1):
    a,b=sorted((s*3.86,s*3.98)); plane(TRK,'linha',a,b,Ya,Yb,G+.0015,WH)
    v=[];f=[];mi=[]; n=300; L0=1.15; y0=42
    for i in range(n): # zebra com dente de serra
        y=y0-i*L0; k=len(v); x1,x2=s*4.2,s*5.05; v+=[(x1,y,G),(x2,y,G+.035),(x2,y-L0,G+.075),(x1,y-L0,G+.012),(x2,y-L0,G)]; f.append((k,k+1,k+2,k+3) if s>0 else (k+3,k+2,k+1,k)); mi.append(i%2); 
    o=mesh(TRK,'zebra',v,f,OR); o.data.materials.append(WH)
    for p,q in zip(o.data.polygons,mi): p.material_index=q
    a,b=sorted((s*5.05,s*60)); plane(TRK,'grama',a,b,Ya,Yb,G-.004,mat('grama',m_grass))
    for z in(.10,.34): box(TRK,'guard',*sorted((s*9.0,s*9.05)),Ya,Yb,z,z+.19,AL,.02)
    me=None
    for i in range(110):
        y=45-i*2.8; o=box(TRK,'poste',*sorted((s*9.06,s*9.12)),y,y+.07,G,.6,D) if me is None else bpy.data.objects.new('poste',me); 
        if me is None: me=o.data
        else: TRK.objects.link(o); o.location=(0,-i*2.8,0)
    FN=mat('tela',simple,(.12,.12,.125),.9,.4); me=None
    for i in range(70):
        o=box(TRK,'mastro',*sorted((s*10.6,s*10.68)),45,45.08,G,3.1,D) if me is None else bpy.data.objects.new('mastro',me)
        if me is None: me=o.data
        else: TRK.objects.link(o); o.location=(0,-i*5.6,0)
    for j in range(7): box(TRK,'cabo',*sorted((s*10.62,s*10.635)),Ya,Yb,.8+j*.33,.812+j*.33,FN)
random.seed(9)
TREE=mat('mata',simple,(.006,.009,.004),0,1.)
for s in(-1,1): # linha de mata ao fundo
    v=[];f=[]; n=700
    for i in range(n+1): y=Yb-i*(Yb-Ya)/n; h=2.6+2.6*noise.fractal(Vector((y*.11,s*7,0)),.8,2.1,6)+.8*noise.noise(Vector((y*2.3,s,3))); v+=[(s*34,y,G),(s*34,y,max(.8,h))]
    for i in range(n): f.append((i*2,i*2+1,i*2+3,i*2+2))
    mesh(TRK,'mata',v,f,TREE)
for y in(-40,-150,-260): # pórticos
    for x in(-6.2,6.2): box(TRK,'port',x-.12,x+.12,y-.12,y+.12,G,3.7,D)
    box(TRK,'port',-6.3,6.3,y-.25,y+.25,3.4,4.1,D); box(TRK,'portf',-6.32,6.32,y-.26,y+.26,3.55,3.68,OR)
TS=bpy.data.lights.new('sol_pista','SUN'); TS.angle=math.radians(1.2); TS.color=(1,.60,.32); TS.energy=0; to=bpy.data.objects.new('sol_pista',TS); TRK.objects.link(to)
# ---------------------------------------------------------------- final molhado
plane(DSK,'agua',-120,120,-100,140,G,mat('molhado',m_asphalt,1.))
DR=area(DSK,'aro',(0,28.2,3.2),(0,23.4,.3),5,.5,0,(1,.62,.40)); DF=area(DSK,'frente',(-4.6,20,1.6),(0,23.2,.3),.5,5,0,(.55,.70,1))

TX=mat('letreiro',emit,(1,.90,.80),0.)
def titulo(txt,cx,cy,z,cap,alvo):
    c=bpy.data.curves.new('titulo','FONT'); c.body=txt; c.font=bpy.data.fonts.load(HERE+'/titulo.ttf'); c.align_x='CENTER'; c.size=cap/.70; c.extrude=.03; c.materials.append(TX); o=bpy.data.objects.new('titulo',c); DSK.objects.link(o); d=Vector(alvo)-Vector((cx,cy,0)); o.location=(cx,cy,z); o.rotation_euler=(math.pi/2,0,math.atan2(d.y,d.x)+math.pi/2); return o
TT=titulo('765LT',3.55,28.65,1.20,1.22,(-3.3,18.35,0))
# ---------------------------------------------------------------- mundo: céu real e escuro
w=sc.world; nt=w.node_tree; nt.nodes.clear(); out=nt.nodes.new('ShaderNodeOutputWorld'); bg=nt.nodes.new('ShaderNodeBackground'); bg2=nt.nodes.new('ShaderNodeBackground'); mx=nt.nodes.new('ShaderNodeMixShader'); env=nt.nodes.new('ShaderNodeTexEnvironment'); mp=nt.nodes.new('ShaderNodeMapping'); tc=nt.nodes.new('ShaderNodeTexCoord')
import glob
lerp0=lambda a,b,t:a+(b-a)*t
h=sorted(glob.glob(HERE+'/hdri/belfast*'),key=os.path.getsize); 
if h: env.image=bpy.data.images.load(h[-1])
else: # céu provisório só para prévia
    im=bpy.data.images.new('ceu',512,256,float_buffer=True); px=[]
    for j in range(256):
        for i in range(512):
            el=(j/255-.5)*math.pi; az=(i/511-.5)*2*math.pi; k=max(0,math.cos(az))**6*math.exp(-abs(el)*5); u=max(0,min(1,el/1.1)); base=[lerp0(.42,.10,u),lerp0(.34,.14,u),lerp0(.40,.26,u)] if el>0 else [.03,.03,.035]
            px+=[base[0]+k*7,base[1]+k*3.2,base[2]+k*1.2,1]
    im.pixels=px; env.image=im
L=nt.links.new; L(tc.outputs['Generated'],mp.inputs['Vector']); L(mp.outputs[0],env.inputs[0]); hs=nt.nodes.new('ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value=.86; L(env.outputs[0],hs.inputs['Color']); L(hs.outputs[0],bg.inputs[0]); bg2.inputs[0].default_value=(.35,.45,.6,1); lp=nt.nodes.new('ShaderNodeLightPath'); cm=nt.nodes.new('ShaderNodeMix'); cm.data_type='RGBA'; cm.inputs[6].default_value=(.35,.45,.6,1); cm.inputs[7].default_value=(0,0,0,1); nt.links.new(lp.outputs['Is Camera Ray'],cm.inputs[0]); nt.links.new(cm.outputs[2],bg2.inputs[0]); L(bg2.outputs[0],mx.inputs[1]); L(bg.outputs[0],mx.inputs[2]); L(mx.outputs[0],out.inputs[0])

# ---------------------------------------------------------------- câmera e chaves
cd=bpy.data.cameras.new('cam'); cam=bpy.data.objects.new('cam',cd); sc.collection.objects.link(cam); sc.camera=cam; cd.dof.use_dof=True; cd.sensor_width=36; cd.dof.aperture_blades=9; cd.dof.aperture_ratio=1.6; cd.clip_start=.01
def lerp(a,b,t): return a+(b-a)*t
def V(*a): return Vector(a)
ease=lambda t:t*t*(3-2*t); out3=lambda t:1-(1-t)**3; in3=lambda t:t**3
KEYS={}
def put(ob,path,idx,f,v):
    KEYS.setdefault((ob,path,idx),[]).append((f,v))
def flush():
    for (ob,path,idx),ks in KEYS.items():
        idb,p=ob if isinstance(ob,tuple) else (ob,''); full=p+path
        for f,v in ks:
            tgt=idb.path_resolve(p[:-1]) if p else idb
            if idx is None: setattr(tgt,path,v)
            else: getattr(tgt,path)[idx]=v
            (idb.keyframe_insert(full,frame=f) if idx is None else idb.keyframe_insert(full,index=idx,frame=f))
    # movimento linear entre quadros e degrau nos cortes
    cuts=set(s['a']+s['n']-1 for s in SHOTS)
    for idb in set((o[0] if isinstance(o,tuple) else o) for (o,_,_) in KEYS):
        ad=idb.animation_data
        if not ad or not ad.action: continue
        act=ad.action; cbs=[cb for l in act.layers for st in l.strips for cb in st.channelbags]
        for cb in cbs:
            for fc in cb.fcurves:
                for k in fc.keyframe_points: k.interpolation='CONSTANT' if int(round(k.co[0])) in cuts else 'LINEAR'
AMB={}
SHOTS=[]
def shot(name,n,sett,fn,**k):
    a=1+sum(s['n'] for s in SHOTS); SHOTS.append(dict(name=name,n=n,set=sett,fn=fn,a=a,**k))
E_HEAD=(bpy.data.materials['headlight emissive material'].node_tree,'nodes["E"].inputs[1].'); E_TAIL=(bpy.data.materials['taillight emissive material'].node_tree,'nodes["E"].inputs[1].')
EXH=bpy.data.lights.new('fogo','POINT'); EXH.color=(1,.36,.08); EXH.shadow_soft_size=.05; EXH.energy=0; ex=bpy.data.objects.new('fogo',EXH); sc.collection.objects.link(ex); ex.parent=CAR; ex.matrix_parent_inverse=CAR.matrix_world.inverted(); ex.location=(0,25.08,.43)
FL={'ESTUDIO':STU,'BOX':BOX,'PISTA':TRK,'FINAL':DSK}
SWITCH={k:[o for o in c.objects] for k,c in FL.items()}
def build():
    f0=1
    for s in SHOTS:
        for i in range(s['n']):
            f=s['a']+i; t=i/max(1,s['n']-1); d=s['fn'](t,i)
            # valores padrão
            g=dict(carY=0,carX=0,yaw=0,spin=0,head=0,tail=0,sun=0,fill=0,kick=0,tub=0,saz=None,sel=8,ins=0,door=0,sky=0,skyr=0,amb=0,tsun=0,ring=0,front=0,fire=0,ckp=0,tit=0,fov=40,foc=None,fs=2.8,roll=0,hand=1,expo=0,la=None,lb=None,lc=None); g.update(d)
            if g['saz'] is not None:
                g['skyr']=-37.6-g['saz']; a_,e_=math.radians(g['saz']),math.radians(g['sel']); sd=Vector((math.cos(a_)*math.cos(e_),math.sin(a_)*math.cos(e_),math.sin(e_))); se=(-sd).to_track_quat('-Z','Y').to_euler()
                for k in range(3): put(to,'rotation_euler',k,f,se[k]); put(so,'rotation_euler',k,f,se[k])
            y=Y0+g['carY']; put(CAR,'location',0,f,g['carX']); put(CAR,'location',1,f,y); put(CAR,'rotation_euler',2,f,g['yaw'])
            for e in('eixo front','eixo rear'): put(bpy.data.objects[e],'rotation_euler',0,f,g['spin'] if 'spinr' not in g or e.endswith('front') else g['spinr'])
            p,q=Vector(g['pos']),Vector(g['tgt'])
            if g.get('follow'): p=p+V(g['carX'],g['carY'],0); q=q+V(g['carX'],g['carY'],0)
            hh=g['hand']; T=f/24+s['a']*3.7; dist=(q-p).length; sh=lambda sd,k,am:noise.noise(Vector((T*k,sd,s['a']*1.3)))*am
            q=q+V(sh(1,1.1,.010)+sh(4,5.5,.0022),sh(2,1.0,.010),sh(3,1.3,.010)+sh(5,6.1,.0026))*hh*dist; p=p+V(sh(6,.9,.012),sh(7,.8,.012),sh(8,1.0,.010))*hh*dist*.5
            dr=(q-p).normalized(); quat=dr.to_track_quat('-Z','Y'); e=(quat.to_matrix().to_4x4()@Matrix.Rotation(math.radians(g['roll']+sh(9,1.2,1.0)*hh),4,'Z')).to_euler('XYZ')
            if s.get('_e'): e=(quat.to_matrix().to_4x4()@Matrix.Rotation(math.radians(g['roll']+sh(9,1.2,1.0)*hh),4,'Z')).to_euler('XYZ',s['_e'])
            s['_e']=e
            for k in range(3): put(cam,'location',k,f,p[k]); put(cam,'rotation_euler',k,f,e[k])
            put(cd,'lens',None,f,g['fov']); fo=g['foc']; fo=dist if fo is None else (Vector(fo)+(V(g['carX'],g['carY'],0) if g.get('follow') else V(0,0,0))-p).length; put((cd,'dof.'),'focus_distance',None,f,fo); put((cd,'dof.'),'aperture_fstop',None,f,g['fs'])
            put(E_HEAD,'default_value',None,f,g['head']); put(E_TAIL,'default_value',None,f,g['tail']); put(SOL,'energy',None,f,g['sun']); put(FILL.data,'energy',None,f,g['fill']); put(KICK.data,'energy',None,f,g['kick']); put(TS,'energy',None,f,g['tsun']); put(DR.data,'energy',None,f,g['ring']); put(DF.data,'energy',None,f,g['front']); put(EXH,'energy',None,f,g['fire']); put(CKP.data,'energy',None,f,g['ckp']); put(CKP2.data,'energy',None,f,g['ckp']*.4); put(INS.data,'energy',None,f,g['ins']); put((TX.node_tree,'nodes["E"].inputs[1].'),'default_value',None,f,g['tit'])
            put((MT['tubo'].node_tree,'nodes["E"].inputs[1].'),'default_value',None,f,g['tub']); put(door,'location',2,f,g['door'])
            put((nt,'nodes["Background"].inputs[1].'),'default_value',None,f,g['sky']); put((nt,'nodes["Background.001"].inputs[1].'),'default_value',None,f,g['amb']); put((nt,'nodes["Mix Shader"].inputs[0].'),'default_value',None,f,1 if g['sky']>0 else 0); put((nt,'nodes["Mapping"].inputs[2].'),'default_value',2,f,math.radians(g['skyr']))
            put(sc.view_settings,'exposure',None,f,g['expo']) if False else None
            for k in('a','b','c'):
                l=g['l'+k]; o=ST[k]
                if l:
                    lp,lt,sx,sy,en,co=l; m=(Vector(lt)-Vector(lp)).to_track_quat('-Z','Y').to_euler()
                    for j in range(3): put(o,'location',j,f,lp[j]); put(o,'rotation_euler',j,f,m[j]); put(o.data,'color',j,f,co[j])
                    put(o.data,'size',None,f,sx); put(o.data,'size_y',None,f,sy); put(o.data,'energy',None,f,en)
                elif i==0: put(o.data,'energy',None,f,0)
        for k,c in FL.items():
            for o in SWITCH[k]: put(o,'hide_render',None,s['a'],k!=s['set'])
    flush()
    sc.frame_start=1; sc.frame_end=sum(s['n'] for s in SHOTS)
exec(open(HERE+'/shots.py').read())
build()
