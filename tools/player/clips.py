import sys; sys.path.insert(0,'/home/user/build')
import mocap,numpy as np,json
S='/home/user/src/bvh/'; m=json.load(open('model.json')); names=m['bones']; P={n:np.array(p) for n,p in zip(names,m['P'])}
nz=lambda v:v/np.linalg.norm(v)
def frame(a,b): x=nz(np.asarray(a,float)); y=nz(b-x*(np.dot(b,x))); return np.stack([x,y,np.cross(x,y)],1)
def align(a,b,c,d): return frame(c,d)@frame(a,b).T   # turns my rest (a, hint b) into theirs (c, hint d)
X=np.array([1.,0,0]);Y=np.array([0,1.,0]);Z=np.array([0,0,1.])
def table(J):
    off={j['n']:np.array(j['off']) for j in J}; A={}
    for b in('hips','spine','chest','neck','head'): A[b]=np.eye(3)
    for s,t,q in(('L','Left',1),('R','Right',-1)):
        A['clav'+s]=np.eye(3)
        a=P['fore'+s]-P['arm'+s]; f=P['hand'+s]-P['fore'+s]; h=np.cross(a,f)
        A['arm'+s]=align(a,h,X*q,np.cross(X*q,Z)); A['fore'+s]=align(f,h,X*q,np.cross(X*q,Z))
        A['hand'+s]=align(P['fing'+s]-P['hand'+s],P['thumb'+s]-P['hand'+s],X*q,Z)
        A['thigh'+s]=align(P['shin'+s]-P['thigh'+s],X,off[t+'Leg'],X); A['shin'+s]=align(P['foot'+s]-P['shin'+s],X,off[t+'Foot'],X)
        fo=P['toe'+s]-P['foot'+s]; to=off[t+'ToeBase']; fo2=np.array([fo[0],0,fo[2]]); to2=np.array([to[0],0,to[2]])
        A['foot'+s]=align(fo2,Y,to2,Y); A['toe'+s]=A['foot'+s]
    return A
SRC={'hips':'Hips','spine':'Spine','chest':'Spine1','neck':'Neck','head':'Head',**{b+s:t+n for s,t in(('L','Left'),('R','Right')) for b,n in(('clav','Shoulder'),('arm','Arm'),('fore','ForeArm'),('hand','Hand'),('thigh','UpLeg'),('shin','Leg'),('foot','Foot'),('toe','ToeBase'))}}
B=list(SRC)
def get(p): 
    J,d,dt=mocap.load(S+p+'.bvh'); W,Q=mocap.fk(J,d); n=[j['n'] for j in J]; A=table(J)
    R=np.stack([W[:,n.index(SRC[b])]@A[b] for b in B],1); s=1.085/ (17.0/ .05644*.05644 ) if 0 else 1
    Q=Q*.05644; return R,Q,n
def yaw(R): # heading of the hips
    z=R[:,0]@Z; return np.arctan2(z[:,0],z[:,2])
def ry(a): c,s=np.cos(a),np.sin(a); o=np.zeros_like(c); return np.stack([c,o,s,o,o+1,o,-s,o,c],-1).reshape(-1,3,3)
def quat(R):
    R=R.reshape(-1,3,3); q=np.zeros((len(R),4)); t=np.trace(R,axis1=1,axis2=2)
    for i,(M,tr) in enumerate(zip(R,t)):
        if tr>0: s=np.sqrt(tr+1)*2; q[i]=[(M[2,1]-M[1,2])/s,(M[0,2]-M[2,0])/s,(M[1,0]-M[0,1])/s,s/4]
        else:
            a=int(np.argmax(np.diag(M))); b,c=(a+1)%3,(a+2)%3; s=np.sqrt(1+M[a,a]-M[b,b]-M[c,c])*2; q[i,a]=s/4; q[i,b]=(M[b,a]+M[a,b])/s; q[i,c]=(M[c,a]+M[a,c])/s; q[i,3]=(M[c,b]-M[b,c])/s
    return q
def cont(q): # frames x bones x 4, neighbours on the same side
    for i in range(1,len(q)): f=(q[i]*q[i-1]).sum(-1)<0; q[i][f]*=-1
    return q
OUT={}
def cycle(name,p,a,N=24):
    R,Q,n=get(p); lf=Q[:,n.index('LeftFoot')]-Q[:,0]; 
    # the stride repeats: find the length that matches the pose best
    best=None
    for st in range(a,a+30,3):
        for L in range(60,min(120,len(R)-st-2)):
            e=((R[st]-R[st+L])**2).sum()+((R[st+3]-R[min(st+L+3,len(R)-1)])**2).sum()
            if best is None or e<best[0]: best=(e,st,L)
    e,st,L=best; mv=Q[st+L,0]-Q[st,0]; h=np.arctan2(mv[0],mv[2]); R=ry(np.full(len(R),-h))@R.transpose(1,0,2,3); R=R.transpose(1,0,2,3)
    q=[];hip=[];sw=[]
    qq=cont(quat(R).reshape(len(R),-1,4)); H=Q[:,0]; perp=np.array([np.cos(h),0,-np.sin(h)])
    drift=qq[st+L]*np.sign((qq[st+L]*qq[st]).sum(-1,keepdims=True))-qq[st]
    for k in range(N):
        x=st+L*k/N; i=int(x); u=x-i; v=qq[i]*(1-u)+qq[i+1]*u-drift*(k/N-.5); q.append(v/np.linalg.norm(v,axis=1,keepdims=True)); hip.append(H[i,1]*(1-u)+H[i+1,1]*u); s=(H[i]-H[st])@perp-(H[st+L]-H[st])@perp*k/N; sw.append(s)
    q=np.array(q); fw=[2*(a[1]*a[2]-a[3]*a[0]) for a in q[:,B.index('thighL')]]; r=int(np.argmax(np.array(fw)*-1)); print('roll',r)
    hip=np.array(hip)-(H[st+L,1]-H[st,1])*(np.arange(N)/N-.5)
    # phase 0 where the left foot is furthest ahead
    print(name,p,'start',st,'len',L,'err',round(e,3),'stride m',round(float(np.linalg.norm(mv[[0,2]])),2),'hips',hip.min().round(3),hip.max().round(3))
    q=np.roll(q,-r,0);hip=np.roll(hip,-r)
    for i in range(1,N): f=(q[i]*q[i-1]).sum(-1)<0; q[i][f]*=-1
    OUT[name]=dict(q=q,hip=hip,stride=float(np.linalg.norm(mv[[0,2]])),loop=1,dur=L/120)
def piece(name,p,a,b,step,head):
    R,Q,n=get(p); f=np.arange(a,b+1,step); R=R[f]; h=head(Q,n) if callable(head) else yaw(R).mean() if head is None else head
    R=ry(np.full(1,-h))@R.reshape(-1,3,3); q=cont(quat(R).reshape(len(f),-1,4)); H=Q[f,0]; 
    OUT[name]=dict(q=q,hip=H[:,1],stride=0,loop=0,dur=(b-a)/120); print(name,len(f),H[:,1].round(2)[::4])
cycle('run','09_02',8); cycle('jog','16_35',30)
piece('guard','78_25',300,348,12,None); piece('stand','33_01',1440,1560,6,None)
import base64,struct
blob=open('model.bin','rb').read(); m['clips']={}; m['cb']=B
for k,c in OUT.items():
    while len(blob)%4: blob+=b'\0'
    q=np.round(np.array(c['q'])*32767).astype('<i2'); m['clips'][k]=dict(o=len(blob),n=len(q),hip=[round(float(x),4) for x in c['hip']],stride=c['stride'],loop=c['loop'],dur=c['dur']); blob+=q.tobytes()
b=lambda x:base64.b64encode(x).decode()
js='/* The player model, for js/players.js. Body: MakeHuman base mesh (CC0). Uniform, pads and helmet: made for this site. Movement: CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu, created with funding from NSF EIA-0196217. */\nwindow.PLAYER='+json.dumps({**m,'bin':b(blob),'normal':'data:image/webp;base64,'+b(open('n.webp','rb').read()),'ao':'data:image/webp;base64,'+b(open('ao.webp','rb').read())},separators=(',',':'))+';\n'
open('/home/user/futbol-page/js/vendor/player-1.js','w').write(js); print(len(js),len(blob))
