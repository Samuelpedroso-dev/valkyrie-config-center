# Monta o carro: escala real, materiais fisicamente corretos. Usado por todos os planos.
import bpy, math, glob, os
from mathutils import Vector
LEVEL=int(os.environ.get('NIVEL','2'))
HERE=os.path.dirname(os.path.abspath(__file__))
def N(nt,t,**k):
    n=nt.nodes.new(t)
    for a,b in k.items():
        if a in n.inputs: n.inputs[a].default_value=b
        else: setattr(n,a,b)
    return n
def S(n,**k):
    for a,b in k.items():
        a=a.replace('_',' ')
        if a in n.inputs: n.inputs[a].default_value=b
def reset(m):
    m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); o=nt.nodes.new('ShaderNodeOutputMaterial'); b=nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(b.outputs[0],o.inputs[0]); return nt,b,o
def paint(m,base=(.74,.055,.004),deep=(.30,.012,.001),flake=.34,tint=(1,.50,.24)):
    """Pintura automotiva em três camadas: base metálica com desvio de cor pelo ângulo, flocos de alumínio com orientação própria e verniz com casca de laranja."""
    nt,b,o=reset(m); L=nt.links.new; tc=N(nt,'ShaderNodeTexCoord')
    lw=N(nt,'ShaderNodeLayerWeight',Blend=.32); mix=N(nt,'ShaderNodeMix',data_type='RGBA'); mix.inputs[6].default_value=(*base,1); mix.inputs[7].default_value=(*deep,1); L(lw.outputs['Facing'],mix.inputs[0])
    # flocos
    v=N(nt,'ShaderNodeTexVoronoi',feature='F1'); S(v,Scale=8200.0,Randomness=1.0); L(tc.outputs['Object'],v.inputs['Vector'])
    sep=N(nt,'ShaderNodeSeparateColor'); L(v.outputs['Color'],sep.inputs[0])
    geo=N(nt,'ShaderNodeNewGeometry'); sub=N(nt,'ShaderNodeVectorMath',operation='SUBTRACT'); L(v.outputs['Color'],sub.inputs[0]); sub.inputs[1].default_value=(.5,.5,.5)
    sc=N(nt,'ShaderNodeVectorMath',operation='SCALE'); L(sub.outputs[0],sc.inputs[0]); sc.inputs['Scale'].default_value=flake
    ad=N(nt,'ShaderNodeVectorMath',operation='ADD'); L(geo.outputs['Normal'],ad.inputs[0]); L(sc.outputs[0],ad.inputs[1]); nm=N(nt,'ShaderNodeVectorMath',operation='NORMALIZE'); L(ad.outputs[0],nm.inputs[0])
    # casca de laranja muito leve só no verniz
    ns=N(nt,'ShaderNodeTexNoise'); S(ns,Scale=260.0,Detail=1.0); L(tc.outputs['Object'],ns.inputs['Vector']); bp=N(nt,'ShaderNodeBump'); S(bp,Strength=.016,Distance=.002); L(ns.outputs[0],bp.inputs['Height'])
    # camada de flocos
    fl=N(nt,'ShaderNodeBsdfPrincipled'); S(fl,Metallic=1.0,Roughness=.24,Coat_Weight=1.0,Coat_Roughness=.012,Coat_IOR=1.55); fc=N(nt,'ShaderNodeMix',data_type='RGBA'); fc.inputs[0].default_value=.24; L(mix.outputs[2],fc.inputs[6]); fc.inputs[7].default_value=(*tint,1); L(fc.outputs[2],fl.inputs['Base Color']); L(nm.outputs[0],fl.inputs['Normal']); L(bp.outputs[0],fl.inputs['Coat Normal'])
    S(b,Metallic=.88,Roughness=.27,Coat_Weight=1.0,Coat_Roughness=.012,Coat_IOR=1.55); L(mix.outputs[2],b.inputs['Base Color']); L(bp.outputs[0],b.inputs['Coat Normal'])
    th=N(nt,'ShaderNodeMath',operation='GREATER_THAN'); L(sep.outputs[0],th.inputs[0]); th.inputs[1].default_value=.74
    ms=N(nt,'ShaderNodeMixShader'); L(th.outputs[0],ms.inputs[0]); L(b.outputs[0],ms.inputs[1]); L(fl.outputs[0],ms.inputs[2]); L(ms.outputs[0],o.inputs[0])
def carbon(m,scale=230.0):
    nt,b,o=reset(m); L=nt.links.new; tc=N(nt,'ShaderNodeTexCoord'); geo=N(nt,'ShaderNodeNewGeometry')
    # sarja 2x2 real: escolhe o plano dominante e alterna trama e urdidura
    def mth(op,a,b=None):
        n=N(nt,'ShaderNodeMath',operation=op)
        for i,x in enumerate((a,b)):
            if x is None: continue
            if isinstance(x,(int,float)): n.inputs[i].default_value=x
            else: L(x,n.inputs[i])
        return n.outputs[0]
    p=N(nt,'ShaderNodeSeparateXYZ'); L(tc.outputs['Object'],p.inputs[0]); ax=N(nt,'ShaderNodeSeparateXYZ'); L(geo.outputs['Normal'],ax.inputs[0])
    top=mth('GREATER_THAN',mth('ABSOLUTE',ax.outputs[2]),.62); u=mth('MULTIPLY',mth('ADD',p.outputs[1],mth('MULTIPLY',p.outputs[0],.35)),scale)
    vv=N(nt,'ShaderNodeMix',data_type='FLOAT'); L(top,vv.inputs[0]); L(p.outputs[2],vv.inputs[2]); L(p.outputs[0],vv.inputs[3]); w=mth('MULTIPLY',vv.outputs[0],scale)
    fu,fw=mth('FLOOR',u),mth('FLOOR',w); k=mth('GREATER_THAN',mth('FLOORED_MODULO',mth('SUBTRACT',fu,fw),4.0),1.5)
    cu=mth('SINE',mth('MULTIPLY',mth('FRACT',u),math.pi)); cw=mth('SINE',mth('MULTIPLY',mth('FRACT',w),math.pi)); h=N(nt,'ShaderNodeMix',data_type='FLOAT'); L(k,h.inputs[0]); L(cu,h.inputs[2]); L(cw,h.inputs[3])
    col=N(nt,'ShaderNodeMix',data_type='RGBA'); L(k,col.inputs[0]); col.inputs[6].default_value=(.012,.012,.013,1); col.inputs[7].default_value=(.045,.045,.048,1); L(col.outputs[2],b.inputs['Base Color'])
    bp=N(nt,'ShaderNodeBump'); S(bp,Strength=.35,Distance=.0008); L(h.outputs[0],bp.inputs['Height']); L(bp.outputs[0],b.inputs['Normal'])
    S(b,Metallic=.35,Roughness=.38,Coat_Weight=.9,Coat_Roughness=.04,Coat_IOR=1.5)
def simple(m,col,metal=0,rough=.5,coat=0,**k):
    nt,b,o=reset(m); S(b,Base_Color=(*col,1),Metallic=float(metal),Roughness=float(rough),Coat_Weight=float(coat),**k); return nt,b
def glass(m,tint=(.02,.022,.025),alpha=.55):
    # vidro fino: reflexo físico com transparência tingida, sem refração cara
    nt,b,o=reset(m); L=nt.links.new; g=N(nt,'ShaderNodeBsdfGlossy'); S(g,Roughness=.004); t=N(nt,'ShaderNodeBsdfTransparent'); t.inputs[0].default_value=(*[1-alpha*(1-c) for c in tint],1); f=N(nt,'ShaderNodeFresnel'); S(f,IOR=1.52); x=N(nt,'ShaderNodeMixShader'); L(f.outputs[0],x.inputs[0]); L(t.outputs[0],x.inputs[1]); L(g.outputs[0],x.inputs[2]); L(x.outputs[0],o.inputs[0]); nt.nodes.remove(b)
def emit(m,col,k):
    nt,b,o=reset(m); e=N(nt,'ShaderNodeEmission'); e.name='E'; e.inputs[0].default_value=(*col,1); e.inputs[1].default_value=k; nt.links.new(e.outputs[0],o.inputs[0]); nt.nodes.remove(b)
def rubber(m):
    nt,b=simple(m,(.012,.012,.0125),0,.62); L=nt.links.new; tc=N(nt,'ShaderNodeTexCoord'); n=N(nt,'ShaderNodeTexNoise'); S(n,Scale=22.0,Detail=6.0); L(tc.outputs['Object'],n.inputs['Vector']); r=N(nt,'ShaderNodeMapRange'); S(r,To_Min=.45,To_Max=.85); L(n.outputs[0],r.inputs[0]); L(r.outputs[0],b.inputs['Roughness']); n2=N(nt,'ShaderNodeTexNoise'); S(n2,Scale=420.0,Detail=3.0); L(tc.outputs['Object'],n2.inputs['Vector']); bp=N(nt,'ShaderNodeBump'); S(bp,Strength=.18,Distance=.001); L(n2.outputs[0],bp.inputs['Height']); L(bp.outputs[0],b.inputs['Normal'])
def load():
    f=glob.glob(HERE+'/src/mc/**/*.blend',recursive=True)[0]; bpy.ops.wm.open_mainfile(filepath=f,load_ui=False)
    for o in list(bpy.data.objects):
        if o.type in('CAMERA','LIGHT'): bpy.data.objects.remove(o)
    sc=bpy.context.scene; sc.render.use_compositing=False; sc.render.use_sequencer=False; sc.world=bpy.data.worlds.new('noite'); sc.world.use_nodes=True; sc.view_settings.exposure=0; sc.view_settings.gamma=1; sc.view_settings.use_curve_mapping=False; sc.render.film_transparent=False; sc.view_layers[0].material_override=None
    print('VS',sc.view_settings.view_transform,[l.name for l in sc.view_layers],[o.name for o in bpy.data.objects if o.type not in('MESH','EMPTY')])
    for o in bpy.data.objects:
        o.animation_data_clear()
        if o.data and hasattr(o.data,'animation_data_clear'): o.data.animation_data_clear()
        for c in list(o.constraints): o.constraints.remove(c)
    sc.render.use_motion_blur=False; sc.frame_set(1); bpy.data.objects['car controller'].location=(0,22.9795,0)
    for n in ('front wheels','rear wheels'): bpy.data.objects[n].rotation_euler=(0,0,0)
    M=bpy.data.materials; paint(M['car paint']); carbon(M['carbon fiber'])
    simple(M['black'],(.006,.006,.0065),0,.42); simple(M['black matte'],(.011,.011,.012),0,.55); simple(M['rims'],(.022,.022,.024),1,.27,.4); simple(M['calipers'],(.72,.05,.006),.1,.32,1); simple(M['exhaust'],(.42,.36,.31),1,.24); simple(M['metal'],(.55,.55,.56),1,.28); simple(M['seats'],(.014,.013,.013),0,.86,Sheen_Weight=.35)
    simple(M['interior'],(.013,.013,.014),0,.8,Sheen_Weight=.2); simple(M['headlights'],(.7,.7,.72),1,.12); simple(M['logo'],(.02,.02,.021),.6,.3,1); simple(M['logo outline'],(.6,.6,.62),1,.22)
    simple(M['grille'],(.012,.012,.013),.6,.4); simple(M['headlight grille'],(.02,.02,.022),.7,.35); simple(M['engine'],(.03,.03,.032),.8,.4); nt,b=simple(M['tablet'],(.01,.01,.012),0,.08,1)
    nt,b=simple(M['brake disc'],(.30,.295,.29),1,.34); S(b,Anisotropic=.7)
    glass(M['glass'],alpha=.42); glass(M['glass (black)'],alpha=.97); nt,b=simple(M['taillight glass'],(.35,.01,.008),0,.08,1)
    glass(M['taillight glass'],tint=(.9,.05,.04),alpha=.75); emit(M['headlight emissive material'],(.93,.96,1),14); emit(M['taillight emissive material'],(1,.035,.012),7); rubber(M['tyre'])
    # rodas viram malha final e ganham um eixo de giro
    for ax,pre in (('front wheels','front'),('rear wheels','rear')):
        obs=[bpy.data.objects[f'{pre} {k}'] for k in ('rims','tyres','brake discs','brake calipers')]
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs: o.hide_viewport=False; o.hide_set(False); o.select_set(True)
        bpy.context.view_layer.objects.active=obs[0]
        for o in obs:
            for md in o.modifiers:
                if md.type=='SUBSURF': md.levels=min(md.render_levels,LEVEL)
        bpy.ops.object.convert(target='MESH')
        c=bpy.data.objects['car controller']; e=bpy.data.objects.new('eixo '+pre,None); sc.collection.objects.link(e); y=22.697 if pre=='front' else 24.477; e.parent=c; e.matrix_parent_inverse=c.matrix_world.inverted(); e.location=(0,y,.2205); bpy.context.view_layer.update()
        for o in obs[:3]: mw=o.matrix_world.copy(); o.parent=e; o.matrix_parent_inverse=e.matrix_world.inverted(); o.matrix_world=mw
        mw=obs[3].matrix_world.copy(); obs[3].parent=c; obs[3].matrix_parent_inverse=c.matrix_world.inverted(); obs[3].matrix_world=mw
    return bpy.data.objects
