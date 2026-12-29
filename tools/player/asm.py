# builds the high detail outfit and the light game version, lays out the texture, saves asm.blend
import bpy,sys,math,bmesh,numpy as np
from mathutils import Vector as V, Matrix, noise
src=open('/home/user/build/kit1.py').read()
exec(src[:src.index("# --- what the cloth rests on")])
def add(f,names):
    with bpy.data.libraries.load(f) as (a,b): b.objects=[n for n in a.objects if n in names]
    r=list(b.objects)
    for o in r: link(o)
    return r[0] if len(r)==1 else r
jh=add('s_jersey.blend',['jersey']); jh.name='H_jersey'; ph=add('s_pants.blend',['pants']); ph.name='H_pants'
jl=add('k0.blend',['jersey']); jl.name='L_jersey'; pl=add('k0.blend',['pants']); pl.name='L_pants'
def each(o,fn):
    for q in o.data.vertices: q.co=fn(q.co.copy(),q.normal.copy())
st=lambda a,b,x: (lambda t:t*t*(3-2*t))(max(0,min(1,(x-a)/(b-a))))
def tuck(c,n): 
    k=1-st(1.118,1.168,c.z) if abs(c.x)<.26 else 0; return c-n*(.013*k)
def belt(c,n):
    k=st(1.085,1.105,c.z); b=.004*(st(1.094,1.098,c.z)-st(1.130,1.134,c.z)); return c+n*(.007*k+b+.0015)
each(jh,tuck); each(ph,belt)
def arc(p,a,b): A,B=V(b2(P[a])),V(b2(P[b])); return (p-A).dot(B-A)/(B-A).length_squared
low=v[:,1]; H=[jh,ph];L=[]
def off(o,d): 
    m=o.modifiers.new('d','DISPLACE'); m.strength=d; m.mid_level=0; app(o,m)
def shr(o,t,off_=0):
    m=o.modifiers.new('w','SHRINKWRAP'); m.target=t; m.wrap_method='NEAREST_SURFACEPOINT'; m.offset=off_; app(o,m)
shr(jl,jh); shr(pl,ph); L+=[jl,pl]
# the hem of the light jersey goes well inside the pants, and a belt covers the join
def hem(c,n):
    k=(1-st(1.112,1.150,c.z)) if abs(c.x)<.26 else 0; q=c.copy(); r=V((c.x,c.y+.02,0)); return c-r*(.13*k)
each(jl,hem)
def ptop(c,n):
    k=st(1.098,1.116,c.z); r=V((c.x,c.y+.02,0)); return c-r*(.09*k)
each(pl,ptop)
seg=72; bins=[[] for _ in range(seg)]
for o in(ph,):
    for q in o.data.vertices:
        if 1.106<q.co.z<1.128 and abs(q.co.x)<.26:
            a=math.atan2(q.co.x,q.co.y+.02); i=int((a/(2*math.pi)%1)*seg); bins[i].append(math.hypot(q.co.x,q.co.y+.02))
rad=[sorted(b)[int(len(b)*.6)] if b else 0 for b in bins]
for i in range(seg): rad[i]=(rad[i] or max(rad[i-1],rad[(i+1)%seg])+.009)-.009
for _ in range(6): rad=[max(rad[i]*.0,(rad[i-1]+2*rad[i]+rad[(i+1)%seg])/4) for i in range(seg)]
bm=bmesh.new(); prof=[(-.010,1.104),(-.002,1.106),(.002,1.110),(.002,1.134),(-.001,1.138),(-.014,1.140)]; R=[]
uvl=bm.loops.layers.uv.new('uv')
for dr,z in prof: R.append([bm.verts.new((math.sin((i+.5)/seg*2*math.pi)*(rad[i]+dr),math.cos((i+.5)/seg*2*math.pi)*(rad[i]+dr)-.02,z)) for i in range(seg)])
for j in range(len(R)-1):
    for i in range(seg):
        f=bm.faces.new((R[j][i],R[j+1][i],R[j+1][(i+1)%seg],R[j][(i+1)%seg]))
        for l,(a,b) in zip(f.loops,((i,j),(i,j+1),(i+1,j+1),(i+1,j))): l[uvl].uv=(a/seg*.4,b/5*.012)
bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
me=bpy.data.meshes.new('belt');bm.to_mesh(me);bm.free(); bl=link(bpy.data.objects.new('L_belt',me)); gh=bl.vertex_groups.new(name='hips');gs_=bl.vertex_groups.new(name='spine')
for q in me.vertices: gh.add([q.index],.8,'REPLACE');gs_.add([q.index],.2,'REPLACE')
hb=bl.copy();hb.data=me.copy();link(hb);hb.name='H_belt';H.append(hb);L.append(bl)
# arms: tight long sleeves with creases at the elbow; gloves from the wrist
for s in'LR':
    sg=1 if s=='L' else -1
    A,Fo,T,Hn=[V(b2(P[k+s])) for k in('arm','fore','twist','hand')]
    a1=sel([k+s for k in('arm','fore','twist','hand','fing','fing2','thumb')])
    cutA=A+(Fo-A)*.38; dA=(Fo-A).normalized(); cw=T+(Hn-T)*.72; dw=(Hn-T).normalized()
    side=lambda p,sg=sg:p.x*sg>.2
    armr=region('arm'+s,a1>.5,[(cutA,-dA,side),(cw,dw,side)])
    glo=region('glove'+s,a1>.5,[(cw-dw*.022,-dw,side)])
    for o,n in((armr,'arm'),(glo,'glove')):
        h=o.copy();h.data=o.data.copy();link(h);h.name=f'H_{n}{s}'; o.name=f'L_{n}{s}'
        sub(h,2); 
        if n=='arm':
            off(h,.0035); 
            def cr(c,nn):
                d=(c-Fo).length; k=math.exp(-(d/.055)**2)+.55*math.exp(-((c-cw).length/.035)**2)+.35*math.exp(-((c-(cutA)).length/.07)**2)
                ax=(Hn-Fo).normalized(); t=(c-Fo).dot(ax); w=noise.noise(V((c.x*18,c.y*18,c.z*18)))
                return c+nn*(k*.0042*math.sin(t*330+w*5)*(.6+.8*noise.noise(c*30))+.0012*w)
            each(h,cr); shr(o,h)
        else:
            off(h,.0028); each(h,lambda c,nn:c+nn*(.0011*noise.noise(c*120)+(.004*(math.exp(-(((c-(cw-dw*.022)).dot(dw)-.004)/.004)**2)))))
            m=o.modifiers.new('dc','DECIMATE'); m.ratio=.36; app(o,m); shr(o,h)
        H.append(h);L.append(o)
    # socks
    so=region('sock'+s,(sel(['shin'+s,'foot'+s,'thigh'+s])>.6)&(low<.62),[((0,0,.545),(0,0,1),lambda p:True),((0,0,.055),(0,0,-1),lambda p:True)])
    h=so.copy();h.data=so.data.copy();link(h);h.name='H_sock'+s;so.name='L_sock'+s; sub(h,2);off(h,.003)
    an=V(b2(P['foot'+s]))
    def sk(c,n):
        k=math.exp(-((c.z-.135)/.05)**2); return c+n*(k*(.004+.004*math.sin(c.z*260+4*noise.noise(c*14)))+.0010*noise.noise(V((c.x*40,c.y*40,c.z*9))))
    each(h,sk); shr(so,h); H.append(h);L.append(so)
    # cleats: the foot, closed over the toes, on a sole
    f=region('H_shoe'+s,(sel(['foot'+s,'toe'+s,'shin'+s])>.6)&(low<.135)); 
    bm=bmesh.new();bm.from_mesh(f.data); bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary]);bm.to_mesh(f.data);bm.free()
    off(f,.007)
    m=f.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=.004;app(f,m)
    m=f.modifiers.new('s','SMOOTH');m.factor=.7;m.iterations=22;app(f,m); off(f,.004)
    ta=V(b2(P['toe'+s])); ax=V((ta.x-an.x,ta.y-an.y,0)).normalized(); lat=V((-ax.y,ax.x,0))
    def shoe(c,n):
        t=(c-an).dot(ax)
        if c.z<.026: 
            c=c.copy(); k=st(.026,.016,c.z) ; c.z=c.z*(1-k)+(-.006+.010*st(.20,.27,t)+.004*st(.02,.07,t)*(1-st(.09,.14,t)))*k
            nn=V((n.x,n.y,0)); 
            if nn.length>.3: c+=nn.normalized()*.0035*st(.026,.020,c.z+.0)
        lace=(abs((c-an).dot(lat))<.020 and .045<t<.150 and n.z>.45)
        if lace: c=c+n*(.0028*max(0,math.sin(t*330))+.001)
        return c
    each(f,shoe)
    m=f.modifiers.new('cut','BOOLEAN') if 0 else None
    bm=bmesh.new();bm.from_mesh(f.data); r=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=an+V((0,0,.028)),plane_no=(0.0,0,1),clear_outer=True)
    bm.to_mesh(f.data);bm.free()
    l=f.copy();l.data=f.data.copy();link(l);l.name='L_shoe'+s; m=l.modifiers.new('dc','DECIMATE');m.ratio=560/len(l.data.polygons)*1.0;app(l,m)
    for o in(f,l):
        o.vertex_groups.clear()
        gs={k:o.vertex_groups.new(name=k+s) for k in('foot','toe','shin')}
        for q in o.data.vertices:
            t=(q.co-an).dot(ax); ta_=(ta-an).dot(ax); k=st(ta_-.03,ta_+.03,t); sh=st(.085,.13,q.co.z)*.5*(1-k)
            gs['toe'].add([q.index],k,'REPLACE');gs['shin'].add([q.index],sh,'REPLACE');gs['foot'].add([q.index],1-k-sh,'REPLACE')
    act(l); bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(75),island_margin=.01);bpy.ops.object.mode_set(mode='OBJECT')
    l.data.uv_layers[0].name='uv'
    H.append(f);L.append(l)
# head and neck under a dark hood
hd=region('head',(sel(['head','neck'])>.45)&(low>1.60)); h=hd.copy();h.data=hd.data.copy();link(h);h.name='H_head';hd.name='L_head'
off(h,.003);m=h.modifiers.new('s','SMOOTH');m.factor=.5;m.iterations=25;app(h,m)
m=hd.modifiers.new('dc','DECIMATE');m.ratio=.16;app(hd,m);shr(hd,h);H.append(h);L.append(hd)
for o in H+L:
    for p in o.data.polygons:p.use_smooth=True
tri=lambda o:sum(len(p.vertices)-2 for p in o.data.polygons)
print({o.name:tri(o) for o in L},sum(map(tri,L)))
# one texture layout for the light version; the jersey gets the most room
for o in L:
    n=o.name[2:]; k={'jersey':1.0,'pants':.95,'head':.35,'belt':.3}.get(n,.8 if n[:3]=='arm' else .75)
    o['k']=k
    a=o.data.attributes.new('part','INT','FACE'); i=['jersey','pants','armL','armR','gloveL','gloveR','sockL','sockR','shoeL','shoeR','head','belt'].index(n)
    a.data.foreach_set('value',[i]*len(o.data.polygons))
for q in sc.objects:q.select_set(False)
for o in L:o.select_set(True)
bpy.context.view_layer.objects.active=jl; bpy.ops.object.join(); jl.name='LOW'
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.uv.pack_islands(margin=.004,rotate=True);bpy.ops.object.mode_set(mode='OBJECT')
print([u.name for u in jl.data.uv_layers],len(jl.data.vertices))
bpy.data.objects.remove(body)
bpy.ops.wm.save_as_mainfile(filepath='/home/user/build/asm.blend')
