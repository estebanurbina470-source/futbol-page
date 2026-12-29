import bpy,bmesh,math,sys,numpy as np
from mathutils import Vector as V
sys.path.insert(0,'/home/user/build'); import look
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
def link(o): sc.collection.objects.link(o); return o
def act(o):
    for q in sc.objects:q.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active=o
def app(o,m): act(o); bpy.ops.object.modifier_apply(modifier=m.name)
# helmet frame: centre of skull, x right, f forward, u up (metres)
C=V((0,-.062,1.846)); LO=len(sys.argv)>1
def w(x,f,u): return V((x,-f,u))+C
def shellp(th,ph,g=0):
    """th: 0 front .. pi back; ph: -90..90"""
    cx,sx=math.cos(th),math.sin(th); cp,sp=math.cos(ph),math.sin(ph)
    a=.121+g; bF=.150+g; bB=.152+g; c=.139+g
    e=2.25
    fx,ff,fu=cp*sx,cp*cx,sp
    b=bF if ff>0 else bB
    r=(abs(fx/a)**e+abs(ff/b)**e+abs(fu/c)**e)**(-1/e)
    x,f,u=r*fx,r*ff,r*fu
    # back of the helmet curls in towards the neck, forehead a little fuller, jaw slightly narrower
    if u<0:
        k=min(1,-u/.13); x*=1-.10*k*k; 
        if f<0: f*=1-.13*k*k
    if u>0 and f<0: f*=1+.03*math.sin(min(1,u/.1)*math.pi)
    return x,f,u
bm=bmesh.new(); NU,NV=(60,34) if LO else (144,84); R=[]
for j in range(NV+1):
    ph=-math.pi/2*.93+(math.pi/2*1.93)*j/NV; ph=min(ph,math.pi/2*.999); R.append([bm.verts.new(w(*shellp(2*math.pi*i/NU,ph))) for i in range(NU)])
for j in range(NV):
    for i in range(NU): bm.faces.new((R[j][i],R[j][(i+1)%NU],R[j+1][(i+1)%NU],R[j+1][i]))
me=bpy.data.meshes.new('shell'); bm.normal_update(); bm.to_mesh(me); shell=link(bpy.data.objects.new('shell',me))
def smooth_poly(pts,rad=.012,n=5):
    out=[]
    for i,p in enumerate(pts):
        a,b,c=map(V,(pts[i-1],p,pts[(i+1)%len(pts)])); r=min(rad if len(p)<3 else 1,(a-b).length*.45,(c-b).length*.45)
        A=b+(a-b).normalized()*r;Bb=b+(c-b).normalized()*r
        for k in range(n+1): t=k/n; out.append(A*(1-t)**2+b*2*t*(1-t)+Bb*t*t)
    return out
def prism(name,pts,x0,x1,rad=.012):
    """side-view outline (f,u) pushed through in x"""
    P=smooth_poly(pts,rad); bm=bmesh.new(); A=[bm.verts.new(w(x0,p.x,p.y)) for p in P]; B=[bm.verts.new(w(x1,p.x,p.y)) for p in P]
    n=len(P); bm.faces.new(A);bm.faces.new(B[::-1])
    for i in range(n): bm.faces.new((A[i],B[i],B[(i+1)%n],A[(i+1)%n]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); m=bpy.data.meshes.new(name); bm.to_mesh(m); return link(bpy.data.objects.new(name,m))
def cut(o,c):
    m=o.modifiers.new('b','BOOLEAN'); m.operation='DIFFERENCE'; m.object=c; m.solver='EXACT'; app(o,m); bpy.data.objects.remove(c)
m=shell.modifiers.new('so','SOLIDIFY'); m.thickness=.011; m.offset=-1; app(shell,m)
# face opening and lower edge, seen from the side
face=[(.30,.047),(.135,.047),(.100,.036),(.080,.004),(.074,-.030),(.092,-.056),(.106,-.080),(.100,-.30),(.30,-.30)]
cut(shell,prism('face',face,-.3,.3,.016))
low=[(.30,-.112),(.060,-.110),(.020,-.088),(-.035,-.080),(-.085,-.098),(-.30,-.108),(-.30,-.40),(.30,-.40)]
cut(shell,prism('low',low,-.3,.3,.02))
ear=[(math.cos(t)*.0165+.012,math.sin(t)*.0195-.022) for t in np.linspace(0,2*math.pi,18,endpoint=False)]
cut(shell,prism('ear',ear,-.3,.3,.002))
# vents: slots on the crown and the back
def slot(x,f,u,l,wd,rx,rz):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; o.scale=(wd,l,.05); o.location=w(x,f,u); o.rotation_euler=(math.radians(rx),0,math.radians(rz)); 
    act(o); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    m=o.modifiers.new('b','BEVEL'); m.width=wd*.45; m.segments=3; app(o,m); return o
for s in(1,-1):
    cut(shell,slot(s*.046,.045,.128,.034,.0085,18,s*-6)); cut(shell,slot(s*.046,-.045,.128,.034,.0085,-16,s*6))
    cut(shell,slot(s*.036,-.146,.030,.026,.008,-82,0))
bm=bmesh.new(); bm.from_mesh(shell.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=2e-4); bm.to_mesh(shell.data); bm.free()
m=shell.modifiers.new('bv','BEVEL'); m.width=.0028; m.segments=1 if LO else 2; m.limit_method='ANGLE'; m.angle_limit=math.radians(48); app(shell,m)
for p in shell.data.polygons:p.use_smooth=True
# raised centre panel (the ridge modern shells have)
def panel(name,x0,x1,t0,t1,g,taper=0,n=60):
    bm=bmesh.new(); R=[]
    for k in range(n+1):
        t=t0+(t1-t0)*k/n; row=[]
        for i in range(9):
            q=i/8*2-1; hw=x1*(1-taper*k/n); x=q*hw
            # find point on shell surface at this x along the great arc t (0 forehead .. pi nape)
            th=math.atan2(x,abs(math.cos(t))*.15+1e-6); ff=math.cos(t); 
            thh=th if ff>=0 else math.pi-th; ph=math.asin(max(-1,min(1,math.sin(t))))*(1-0*abs(q)); 
            p=shellp(thh,ph,g if abs(q)<.95 else -.002); s=x/p[0] if abs(p[0])>1e-6 and abs(x)>1e-6 else 1
            row.append(bm.verts.new(w(x,p[1],p[2])))
        R.append(row)
    for a,b in zip(R,R[1:]):
        for i in range(8): bm.faces.new((a[i],a[i+1],b[i+1],b[i]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new(name); bm.to_mesh(me); o=link(bpy.data.objects.new(name,me))
    for p in me.polygons:p.use_smooth=True
    return o
# --- face mask: bent steel bars
def bar(pts,r=.0042,name='cage',cyc=False):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=0 if LO else 3; cu.resolution_u=3 if LO else 6
    s=cu.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1); s.use_cyclic_u=cyc
    for b,p in zip(s.bezier_points,pts): b.co=w(*p); b.handle_left_type=b.handle_right_type='AUTO'
    o=link(bpy.data.objects.new(name,cu)); act(o); bpy.ops.object.convert(target='MESH'); return o
def sweep(f0,u0,f1,u1,xw,fr,ur,bow=.0):
    """one horizontal bar from the left shell to the right, bulging forward to (fr,ur)"""
    return [(-xw,f0,u0),(-xw*1.0,(f0+fr)*.5+.006,(u0+ur)*.5),(-xw*.62,fr-.016,ur+.001),(0,fr,ur),(xw*.62,fr-.016,ur+.001),(xw*1.0,(f0+fr)*.5+.006,(u0+ur)*.5),(xw,f0,u0)]
cg=[bar(sweep(.076,-.012,0,0,.117,.188,-.022)),bar(sweep(.080,-.040,0,0,.115,.192,-.052)),bar(sweep(.088,-.076,0,0,.108,.186,-.088)),bar(sweep(.090,-.090,0,0,.100,.172,-.112))]
# frame round the opening and the uprights
cg.append(bar([(-.112,.092,.030),(-.119,.078,-.004),(-.117,.076,-.036),(-.110,.088,-.074)]));cg.append(bar([(.112,.092,.030),(.119,.078,-.004),(.117,.076,-.036),(.110,.088,-.074)]))
for s in(1,-1):
    cg.append(bar([(s*.030,.186,-.0215),(s*.030,.190,-.052),(s*.028,.184,-.088),(s*.026,.170,-.112)]))
    cg.append(bar([(s*.082,.158,-.019),(s*.082,.162,-.050),(s*.076,.160,-.086)]))
    cg.append(bar([(s*.112,.092,.030),(s*.090,.128,.036),(s*.045,.151,.040),(0,.157,.041)][:4],.0036))
for q in sc.objects:q.select_set(False)
for o in cg:o.select_set(True)
bpy.context.view_layer.objects.active=cg[0]; bpy.ops.object.join(); cage=bpy.context.object; cage.name='cage'
for p in cage.data.polygons:p.use_smooth=True
# --- visor
bm=bmesh.new();R=[]
for j in range(9):
    row=[]
    for i in range(25):
        t=(i/24*2-1)*1.13; q=j/8; ph=.33-.52*q; x,f,u=shellp(t,ph,-.004+.004*q); row.append(bm.verts.new(w(x*(1-.0*q),f+(.006+.026*q)*max(0,math.cos(t))**.5,u)))
    R.append(row)
for a,b in zip(R,R[1:]):
    for i in range(24): bm.faces.new((a[i],b[i],b[i+1],a[i+1]))
bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
me=bpy.data.meshes.new('visor'); bm.to_mesh(me); visor=link(bpy.data.objects.new('visor',me))
for p in me.polygons:p.use_smooth=True
# --- chin cup and straps, ear pads, bumper
def strap(a,b,c,wd=.014):
    bm=bmesh.new(); R=[]
    for k in range(13):
        t=k/12; p=V(a)*(1-t)**2+V(b)*2*t*(1-t)+V(c)*t*t; tn=(V(b)-V(a))*(1-t)+(V(c)-V(b))*t; out=V((p.x,p.y*.6,0)).normalized(); up=tn.cross(out).normalized()*wd/2
        R.append([bm.verts.new(w(*(p+up))),bm.verts.new(w(*(p-up)))])
    for r,q in zip(R,R[1:]): bm.faces.new((r[0],r[1],q[1],q[0]))
    me=bpy.data.meshes.new('strap'); bm.to_mesh(me); o=link(bpy.data.objects.new('strap',me)); m=o.modifiers.new('s','SOLIDIFY'); m.thickness=.003; m.offset=0; app(o,m); return o
st=[]
for s in(1,-1): st+=[strap((s*.022,.128,-.098),(s*.075,.125,-.09),(s*.119,.062,-.050)),strap((s*.022,.124,-.106),(s*.07,.10,-.115),(s*.114,.034,-.082))]
bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12); cup=bpy.context.object; cup.scale=(.034,.020,.022); cup.location=w(0,.116,-.100); act(cup); bpy.ops.object.transform_apply(location=False,rotation=False)
for q in sc.objects:q.select_set(False)
for o in st+[cup]:o.select_set(True)
bpy.context.view_layer.objects.active=cup; bpy.ops.object.join(); cup.name='chin'
for p in cup.data.polygons:p.use_smooth=True
# lining
bm=bmesh.new(); R=[]
for j in range(31):
    ph=-math.pi/2*.52+(math.pi/2*1.519)*j/30; R.append([bm.verts.new(w(*shellp(2*math.pi*i/48,ph,-.0135))) for i in range(48)])
for a,b in zip(R,R[1:]):
    for i in range(48): bm.faces.new((a[i],b[i],b[(i+1)%48],a[(i+1)%48]))
me=bpy.data.meshes.new('lining'); bm.to_mesh(me); lin=link(bpy.data.objects.new('lining',me)); cut2=prism('f2',[(.3,.034),(.10,.034),(.062,.0),(.056,-.04),(.066,-.30),(.3,-.3)],-.3,.3)
m=lin.modifiers.new('b','BOOLEAN'); m.operation='DIFFERENCE'; m.object=cut2; m.solver='EXACT'; app(lin,m); bpy.data.objects.remove(cut2)
for p in lin.data.polygons:p.use_smooth=True
for o in sc.objects: print(o.name,len(o.data.polygons))
bpy.ops.wm.save_as_mainfile(filepath='/home/user/build/helmet%s.blend'%('lo' if LO else ''))
