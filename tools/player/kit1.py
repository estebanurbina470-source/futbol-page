import bpy,bmesh,numpy as np,sys,math
from mathutils import Vector as V, Matrix
sys.path.insert(0,'/home/user/build'); import look
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
d=np.load('body.npz'); v=d['v'];names=list(map(str,d['names']));ix={n:i for i,n in enumerate(names)};W=d['W'];P={n:p for n,p in zip(names,d['P'])}
b2=lambda p:(p[0],-p[2],p[1])
def link(o): sc.collection.objects.link(o); return o
def act(o):
    for q in sc.objects:q.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active=o
def app(o,m): act(o); bpy.ops.object.modifier_apply(modifier=m.name)
me=bpy.data.meshes.new('body'); me.from_pydata([b2(p) for p in v],[],d['F'].tolist())
uv=me.uv_layers.new(name='uv'); fl=d['FT'].reshape(-1); uv.data.foreach_set('uv',d['uv'][fl].astype(np.float32).reshape(-1))
body=link(bpy.data.objects.new('body',me))
for i,n in enumerate(names):
    g=body.vertex_groups.new(name=n)
    nz=np.nonzero(W[:,i]>1e-4)[0]
    for k in nz: g.add([int(k)],float(W[k,i]),'REPLACE')
for p in me.polygons:p.use_smooth=True
def sel(a): return W[:,[ix[x] for x in a]].sum(1)
def along(a,b): 
    A,B=P[a],P[b]; return ((v-A)@(B-A))/((B-A)@(B-A))
arm=np.maximum(sel(['armL','foreL','twistL','handL','fingL','fing2L','thumbL']),sel(['armR','foreR','twistR','handR','fingR','fing2R','thumbR']))
def region(name,keep,cuts=()):
    """copy the faces whose vertices are all in keep; cuts: (point,normal,side test) clean planes, removing the normal side"""
    o=body.copy(); o.data=body.data.copy(); o.name=name; link(o)
    bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if not all(keep[q.index] for q in f.verts)],context='FACES')
    for co,no,test in cuts:
        gf=[f for f in bm.faces if test(f.calc_center_median())]
        ge={e for f in gf for e in f.edges}; gv={q for f in gf for q in f.verts}
        r=bmesh.ops.bisect_plane(bm,geom=gf+list(ge)+list(gv),plane_co=co,plane_no=no,dist=1e-5)
        co=V(co);no=V(no)
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if test(f.calc_center_median()) and (f.calc_center_median()-co).dot(no)>0],context='FACES')
    bmesh.ops.delete(bm,geom=[q for q in bm.verts if not q.link_faces],context='VERTS')
    bm.to_mesh(o.data); bm.free(); return o
def sub(o,n):
    m=o.modifiers.new('s','SUBSURF'); m.levels=n; m.render_levels=n; m.boundary_smooth='PRESERVE_CORNERS'; app(o,m)
def ell(c,r,rx=0,ry=0,rz=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24); o=bpy.context.object
    o.matrix_world=Matrix.Translation(b2(c))@Matrix.Rotation(math.radians(rz),4,'Z')@Matrix.Rotation(math.radians(ry),4,'Y')@Matrix.Rotation(math.radians(rx),4,'X')@Matrix.Diagonal((r[0],r[2],r[1],1)); return o
# --- what the cloth rests on: body plus pads
def solid(name,parts,infl,vox):
    b=body.copy(); b.data=body.data.copy(); link(b); m=b.modifiers.new('d','DISPLACE'); m.strength=infl; m.mid_level=0; app(b,m)
    for q in sc.objects:q.select_set(False)
    for p in parts:p.select_set(True)
    b.select_set(True); bpy.context.view_layer.objects.active=b; bpy.ops.object.join(); b.name=name
    m=b.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=vox; app(b,m)
    m=b.modifiers.new('s','SMOOTH'); m.factor=.6; m.iterations=6; app(b,m); return b
pads=[ell((0,1.52,.108),(.17,.13,.066)),ell((0,1.55,-.055),(.18,.15,.062))]
for s in(1,-1):
    pads+=[ell((s*.165,1.622,.012),(.135,.050,.118),ry=s*10),ell((s*.262,1.578,.020),(.085,.066,.105),ry=s*30),
           ell((s*.085,1.50,.112),(.105,.125,.052),rz=s*-10),ell((s*.095,1.53,-.062),(.12,.135,.055),rz=s*8),
           ell((s*.150,.80,.092),(.062,.12,.032),rz=s*-10),ell((s*.158,.592,.066),(.052,.066,.032))]
form=solid('form',pads,.003,.0065)
g=form.vertex_groups.new(name='up')
for q in form.data.vertices:
    z=q.co.z
    if 1.28<z<1.70 and abs(q.co.x)<.36: g.add([q.index],min(1,(z-1.28)/.1,(1.70-z)/.02),'REPLACE')
m=form.modifiers.new('s','SMOOTH'); m.factor=.6;m.iterations=45;m.vertex_group='up'; app(form,m)
form.modifiers.new('c','COLLISION'); form.collision.thickness_outer=.003; form.collision.cloth_friction=12
torso=sel(['hips','spine','chest','clavL','clavR','neck'])+arm
low=v[:,1]
isleg=sel(['thighL','thighR','shinL','shinR','hips','footL','footR'])
# jersey: down to below the belt (tucked), up to the collar, sleeves to mid upper arm
aL,aR=V(b2(P['armL'])),V(b2(P['armR'])); fL,fR=V(b2(P['foreL'])),V(b2(P['foreR']))
dL=(fL-aL).normalized();dR=(fR-aR).normalized()
hemL=aL+(fL-aL)*.62; hemR=aR+(fR-aR)*.62
headw=sel(['head'])
kj=(low>1.02)&(headw<.5)&(low<1.76)
isarm=lambda p:abs(p.x)>.24
nk=V(b2(P['neck'])); nn=V((0,-.42,1)).normalized()
jersey=region('jersey',kj,[(hemL,dL,lambda p:p.x>.24),(hemR,dR,lambda p:p.x<-.24),((0,0,1.112),(0,0,-1),lambda p:abs(p.x)<.24 and p.z<1.3),(nk+V((0,.0,-.022)),nn,lambda p:abs(p.x)<.2 and p.z>1.5)])
kp=(isleg>.3)&(low>.3)&(low<1.3)|((low>1.0)&(low<1.3)&(arm<.05))
pants=region('pants',kp,[((0,0,1.138),(0,0,1),lambda p:p.z>.95),((0,0,.505),(0,0,-1),lambda p:p.z<.7)])
for o in(jersey,pants): print(o.name,len(o.data.vertices),len(o.data.polygons))
bpy.ops.wm.save_as_mainfile(filepath='/home/user/build/k0.blend')
def wrap(o,tg,off,it=8):
    m=o.modifiers.new('w','SHRINKWRAP'); m.target=tg; m.wrap_method='NEAREST_SURFACEPOINT'; m.wrap_mode='OUTSIDE_SURFACE'; m.offset=off; app(o,m)
    if it: m=o.modifiers.new('s','SMOOTH'); m.factor=.5; m.iterations=it; app(o,m); m=o.modifiers.new('w','SHRINKWRAP'); m.target=tg; m.wrap_mode='OUTSIDE_SURFACE'; m.offset=off; app(o,m)
def cloth(o,shr,frames,pin,mass=.25,bend=.35,tens=18):
    g=o.vertex_groups.new(name='pin')
    for q in o.data.vertices:
        w=pin(q.co)
        if w>0: g.add([q.index],w,'REPLACE')
    c=o.modifiers.new('cl','CLOTH'); s=c.settings; s.quality=8; s.mass=mass; s.tension_stiffness=tens;s.compression_stiffness=tens; s.shear_stiffness=6; s.bending_stiffness=bend; s.shrink_min=shr; s.vertex_group_mass='pin'; s.pin_stiffness=1
    s.air_damping=2
    cs=c.collision_settings; cs.use_collision=True; cs.distance_min=.003; cs.collision_quality=4; cs.use_self_collision=True; cs.self_distance_min=.002
    c.point_cache.frame_end=frames
    return c
print('built')
