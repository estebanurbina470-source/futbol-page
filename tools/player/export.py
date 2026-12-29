import bpy,numpy as np,json,math,sys
d=np.load('/home/user/build/body.npz'); names=list(map(str,d['names'])); P=dict(zip(names,d['P']))
bpy.ops.wm.open_mainfile(filepath='/home/user/build/asm.blend')
def st(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
o=bpy.data.objects['LOW']; me=o.data; me.calc_loop_triangles()
nv=len(me.vertices); co=np.zeros(nv*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); pos=np.stack([co[:,0],co[:,2],-co[:,1]],1)
no=np.zeros(nv*3,np.float32); me.vertices.foreach_get('normal',no); no=no.reshape(-1,3); nor=np.stack([no[:,0],no[:,2],-no[:,1]],1)
W=np.zeros((nv,len(names))); gn=[g.name for g in o.vertex_groups]
for q in me.vertices:
    for g in q.groups:
        if gn[g.group] in names: W[q.index,names.index(gn[g.group])]+=g.weight
part=np.array([a.value for a in me.attributes['part'].data]); vp=np.zeros(nv,int)
for f in me.polygons:
    for i in f.vertices: vp[i]=part[f.index]
I=lambda n:names.index(n)
# the pads ride on the chest, not on the arm: only the end of the sleeve follows the arm fully
J=vp==0
for s in'LR':
    a=I('arm'+s); f=.12+.88*st(.235,.345,abs(pos[:,0])); m=J&(pos[:,1]>1.40)
    mv=np.where(m,W[:,a]*(1-f),0); W[:,a]-=mv; W[:,I('clav'+s)]+=mv*.55; W[:,I('chest')]+=mv*.45
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
uvl=np.zeros(len(me.loops)*2,np.float32); me.uv_layers['uv'].data.foreach_get('uv',uvl); uvl=uvl.reshape(-1,2)
def tile(u,v,t): return t[0]+np.clip(u,.004,.996)*t[2],1-(t[1]+(1-np.clip(v,.004,.996))*t[3])
def kit(f):
    p=part[f.index]; c=pos[list(f.vertices)]; n=nor[list(f.vertices)].mean(0); m=c.mean(0)
    x,y,z=c.T
    if p==0:
        if n[1]>.66 and abs(m[0])>.10 and m[1]>1.45:
            L=m[0]>0; return tile((.18-z)/.36 if L else (z+.18)/.36,1-(abs(x)-.05)/.36,(0 if L else .25,.5,.25,.25))
        fr=n[2]>0 if abs(n[2])>.12 else m[2]>.02
        return tile((x+.36)/.72 if fr else (.36-x)/.72,(y-1.06)/.72,(0 if fr else .5,0,.5,.5))
    if p==1:
        s=1 if m[0]>0 else -1
        k=np.clip((1.085-y)/(1.085-.591),0,1); cx=.119+(.163-.119)*k; cz=.02+k*.0
        if y.mean()>.98: q=st(.98,1.10,y); cx=cx*(1-q)+.02*q
        a=np.arctan2(z-cz,x*s-cx); a0=math.atan2(m[2]-cz.mean() if hasattr(cz,'mean') else m[2]-cz,m[0]*s-cx.mean()); a=a0+(a-a0+np.pi)%(2*np.pi)-np.pi
        return tile(.5+a/(2*np.pi),(y-.49)/.68,(.5,.5,.5,.5))
    cell=lambda i:(i/16,.75,1/16,.25)
    if p in(2,3): 
        s='L' if p==2 else'R'; A,B=P['arm'+s],P['hand'+s]; t=((c-A)@(B-A))/((B-A)@(B-A)); return tile(.5+0*t,1-t,cell(0))
    if p in(4,5): 
        s='L' if p==4 else'R'; A,B=P['hand'+s],P['fing2'+s]; t=((c-A)@(B-A))/((B-A)@(B-A)); palm=n@np.array([0,-1,0]); return tile(.25+.5*(np.zeros(len(x))+(palm>.2)),1-(t+.6)/2.4,cell(1))
    if p in(6,7): return tile(.5+0*y,(y-.04)/.51,cell(2))
    if p in(8,9): return tile((z+.09)/.36,(y+.01)/.15,(.25,.75,.125,.25))
    if p==11: return tile(.5+0*y,.5+0*y,(.375,.75,1/16,.25))
    return tile(.5+0*y,.5+0*y,cell(3))
K=np.zeros((len(me.loops),2),np.float32)
for f in me.polygons:
    u,v=kit(f); 
    for j,l in enumerate(f.loop_indices): K[l]=(u[j],v[j])
key={};out=[];tri=[]
for t in me.loop_triangles:
    for l in t.loops:
        vi=me.loops[l].vertex_index; k=(vi,*np.round(uvl[l]*8191).astype(int),*np.round(K[l]*4095).astype(int))
        if k not in key: key[k]=len(out); out.append((vi,l))
        tri.append(key[k])
vi=np.array([a for a,_ in out]); li=np.array([b for _,b in out])
top=np.argsort(-W[vi],1)[:,:4]; w=np.take_along_axis(W[vi],top,1); w/=w.sum(1,keepdims=True)
wb=np.round(w*255).astype(int); wb[:,0]+=255-wb.sum(1)
lo_,hi_=np.array([-1,-.1,-1.]),np.array([1,2.1,1.])
body=dict(n=len(vi),t=len(tri)//3,pos=np.round((pos[vi]-lo_)/(hi_-lo_)*65535).astype('<u2'),nor=np.round(nor[vi]*127).astype('i1'),uv=np.round(np.clip(uvl[li],0,1)*65535).astype('<u2'),kit=np.round(K[li]*65535).astype('<u2'),si=top.astype('u1'),sw=wb.astype('u1'),ix=np.array(tri).astype('<u2'))
# helmet, one mesh, part number per vertex, relative to the head joint
bpy.ops.wm.open_mainfile(filepath='/home/user/build/helmetlo.blend')
def helmet(rs):
    hp=[];hn=[];hk=[];hi=[]; dg=bpy.context.evaluated_depsgraph_get()
    for k,nm in enumerate(['shell','cage','visor','chin','lining']):
        o=bpy.data.objects[nm]
        if nm in('shell','cage'): o.modifiers.clear(); m=o.modifiers.new('d','DECIMATE'); m.ratio=rs[0] if nm=='shell' else rs[1]
        if nm in('chin','lining'):
            o.modifiers.clear(); m=o.modifiers.new('d','DECIMATE'); m.ratio=rs[2]
        if nm=='shell': m=o.modifiers.new('wn','WEIGHTED_NORMAL'); m.keep_sharp=True; m.weight=80
        e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=e.to_mesh(); me.calc_loop_triangles(); cn=me.corner_normals; ke={}
        for t in me.loop_triangles:
            for l in t.loops:
                v=me.loops[l].vertex_index; n=cn[l].vector; q=(v,round(n.x,2),round(n.y,2),round(n.z,2))
                if q not in ke:
                    ke[q]=len(hp); c=o.matrix_world@me.vertices[v].co; hp.append((c.x,c.z,-c.y)); hn.append((n.x,n.z,-n.y)); hk.append(k)
                hi.append(ke[q])
    hp=np.array(hp)-P['head']; 
    helm=dict(n=len(hp),t=len(hi)//3,pos=np.round((hp+.4)/.8*65535).astype('<u2'),nor=np.round(np.array(hn)*127).astype('i1'),k=np.array(hk).astype('u1'),ix=np.array(hi).astype('<u2'))
    return helm
helm=helmet((.8,.85,.35)); hlow=helmet((.28,.55,.12))
blob=b'';meta={}
for nm,g in(('body',body),('helm',helm),('hlow',hlow)):
    meta[nm]={'n':g.pop('n'),'t':g.pop('t')}
    for k,a in g.items():
        while len(blob)%4: blob+=b'\0'
        meta[nm][k]=[len(blob),a.size]; blob+=a.tobytes()
meta['bones']=names; meta['par']=[names.index(str(p)) if str(p) else -1 for p in d['par']]; meta['P']=[[round(float(x),4) for x in P[n]] for n in names]
open('model.bin','wb').write(blob); json.dump(meta,open('model.json','w')); print(meta['body']['n'],meta['body']['t'],meta['helm']['n'],meta['helm']['t'],meta['hlow']['t'],len(blob))
