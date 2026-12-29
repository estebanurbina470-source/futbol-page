import sys,re,math
import numpy as np
def load(p):
    t=open(p).read().split(); i=0; J=[];st=[];ch=[]
    while t[i]!='MOTION':
        w=t[i]
        if w in('ROOT','JOINT'):
            J.append(dict(n=t[i+1],p=st[-1] if st else -1,off=None,ch=[])); st.append(len(J)-1); i+=2; continue
        if w=='End': st.append(-2)
        elif w=='OFFSET':
            o=[float(x) for x in t[i+1:i+4]]
            if st[-1]!=-2: J[st[-1]]['off']=o
            else: J[st[-2]]['end']=o
            i+=4; continue
        elif w=='CHANNELS':
            n=int(t[i+1]); J[st[-1]]['ch']=t[i+2:i+2+n]; i+=2+n; continue
        elif w=='}': st.pop()
        i+=1
    n=int(t[i+2]); dt=float(t[i+5]); d=np.array(t[i+6:],float).reshape(n,-1); return J,d,dt
def rot(a,ax):
    c,s=np.cos(a),np.sin(a);o=np.ones_like(a);z=o*0
    m={'X':[o,z,z,z,c,-s,z,s,c],'Y':[c,z,s,z,o,z,-s,z,c],'Z':[c,-s,z,s,c,z,z,z,o]}[ax]
    return np.stack(m,-1).reshape(-1,3,3)
def fk(J,d):
    k=0;W=[];P=[]
    for j in J:
        R=np.tile(np.eye(3),(len(d),1,1)); T=np.tile(np.array(j['off']),(len(d),1))
        for c in j['ch']:
            v=d[:,k];k+=1
            if c.endswith('position'): T[:,'XYZ'.index(c[0])]+=v
            else: R=R@rot(np.radians(v),c[0])
        if j['p']<0: W.append(R);P.append(T)
        else:
            q=W[j['p']]; W.append(q@R); P.append(P[j['p']]+np.einsum('nij,nj->ni',q,T))
    return np.stack(W,1),np.stack(P,1)
if __name__=='__main__':
    for p in sys.argv[1:]:
        J,d,dt=load(p); W,P=fk(J,d); n=[j['n'] for j in J]
        if p==sys.argv[1]: print([(j['n'],j['p'],j['off']) for j in J])
        s=.0254*2.2222  # CMU unit -> m
        h=P[:,0]*s; v=np.linalg.norm(np.diff(h[:,[0,2]],axis=0),axis=1)/dt if len(h)>2 else [0]
        v=np.convolve(v,np.ones(12)/12,'same')
        print(p.split('/')[-1],len(d),round(len(d)*dt,2),'s','v',[round(float(x),1) for x in v[::max(1,len(v)//10)]],'hipy',h[:,1].min().round(2),h[:,1].max().round(2),'rh max',(P[:,n.index('RightHand'),1]*s).max().round(2), (P[:,n.index('RightHand'),1]).argmax(),'lh',(P[:,n.index('LeftHand'),1]*s).max().round(2),(P[:,n.index('LeftHand'),1]).argmax())
