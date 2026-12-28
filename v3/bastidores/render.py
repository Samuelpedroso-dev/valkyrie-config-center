# Roda dentro do Blender, em modo de fundo, com GPU. JOB = lista de tarefas "plano[:cor]" separadas por vírgula
import sys,os,time
HD='/content/cena' if os.path.isdir('/content/cena') else '.'
os.environ.setdefault('NIVEL','2');sys.path.insert(0,HD);exec(open(HD+'/film.py').read())
sc.render.engine='CYCLES';cy=sc.cycles
try:
    p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.get_devices()
    for d in p.devices:d.use=d.type!='CPU';print('DEV',d.name,d.type,d.use)
    cy.device='GPU'
except Exception as e:print('SEM GPU',e)
E=os.environ.get
cy.samples=int(E('SPP','96'));cy.use_adaptive_sampling=True;cy.adaptive_threshold=.012;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.denoising_input_passes='RGB_ALBEDO_NORMAL'
try:cy.denoising_use_gpu=True
except:pass
cy.max_bounces=8;cy.glossy_bounces=5;cy.diffuse_bounces=3;cy.transparent_max_bounces=12;cy.sample_clamp_indirect=6;cy.blur_glossy=.4;cy.use_auto_tile=False;cy.seed=7
r=sc.render;r.resolution_x=int(E('W','1920'));r.resolution_y=int(E('H','804'));r.resolution_percentage=100;r.use_persistent_data=True;r.motion_blur_shutter=.5
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';r.image_settings.file_format='PNG';r.image_settings.color_depth='16';r.image_settings.compression=15
def assa():
    bpy.ops.object.select_all(action='DESELECT'); L=[o for o in bpy.data.objects if o.type=='MESH' and o.modifiers and o.name in bpy.context.view_layer.objects]
    for o in L:
        o.hide_viewport=False; o.hide_set(False); o.select_set(True)
        if o.data.users>1: o.data=o.data.copy()
        for m in o.modifiers:
            if m.type=='SUBSURF': m.levels=min(m.render_levels,int(E('NIVEL','2')))
    bpy.context.view_layer.objects.active=L[0]; bpy.ops.object.convert(target='MESH'); print('ASSADO',len(L),sum(len(o.data.polygons) for o in L))
if E('ASSA','1')=='1': assa()
CORES=dict(papaia=((.74,.055,.004),(.30,.012,.001),(1,.50,.24)),azul=((.006,.085,.42),(.002,.014,.12),(.35,.75,1)),grafite=((.030,.032,.036),(.006,.006,.008),(.75,.82,.95)),prata=((.62,.63,.64),(.20,.21,.23),(1,1,1)))
OUT=E('OUT','/content/q');PASSO=int(E('PASSO','1'))
for j in E('JOB').split(','):
    n,_,c=j.partition(':');fr=n.split('@');n=fr[0];s=next(x for x in SHOTS if x['name']==n)
    look.paint(bpy.data.materials['car paint'],*CORES[c or 'papaia'][:2],tint=CORES[c or 'papaia'][2])
    r.use_motion_blur=not s.get('site') and E('BLUR','1')=='1';d=f'{OUT}/{n}{c}';os.makedirs(d,exist_ok=True)
    L=range(0,s['n'],PASSO) if len(fr)<2 else [int(float(x)*(s['n']-1)) for x in fr[1:]]
    for i in L:
        o=f'{d}/{i:04d}.png'
        if os.path.exists(o) and os.path.getsize(o)>1000:continue
        t=time.time();sc.frame_set(s['a']+i);r.filepath='/tmp/_'+n+c+f'{i}.png';bpy.ops.render.render(write_still=True);os.replace(r.filepath,o);print('QUADRO',n+c,i,round(time.time()-t,1),flush=True)
print('FIM',flush=True)
