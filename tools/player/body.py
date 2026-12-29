import json,numpy as np,sys
S='/home/user/src/'
def obj():
    v=[];uv=[];g=None;F=[];FT=[];G=[]
    for l in open(S+'base.obj'):
        a=l.split()
        if not a: continue
        if a[0]=='v': v.append([float(x) for x in a[1:4]])
        elif a[0]=='vt': uv.append([float(x) for x in a[1:3]])
        elif a[0]=='g': g=a[1]
        elif a[0]=='f' and g=='body':
            q=[x.split('/') for x in a[1:]]
            F.append([int(x[0])-1 for x in q]); FT.append([int(x[1])-1 for x in q])
    return np.array(v),np.array(uv),F,FT
def tgt(v,f,w):
    for l in open(S+f+'.target'):
        if l[0]=='#' or not l.strip(): continue
        a=l.split(); v[int(a[0])]+=w*np.array([float(x) for x in a[1:4]])
def build(muscle=.75,tall=.35,prop=.6):
    v,uv,F,FT=obj()
    for r in('caucasian','african','asian'): tgt(v,r+'-male-young',1/3)
    tgt(v,'universal-male-young-maxmuscle-averageweight',muscle)
    tgt(v,'universal-male-young-averagemuscle-averageweight',1-muscle)
    tgt(v,'h',tall); tgt(v,'prop',prop)
    sk=json.load(open(S+'default.mhskel')); J={k:v[i].mean(0) for k,i in sk['joints'].items()}
    B=sk['bones']; head=lambda b:J[B[b]['head']]
    gy=v[[i for f in F for i in f],1].min()
    T=lambda p:(np.asarray(p)-[0,gy,0])*.1
    M={}   # their bone -> mine
    for b in B:
        s=b[-1] if b[-2:] in('.L','.R') else ''
        n=b[:-2] if s else b
        if n.startswith('finger1'): m='thumb'
        elif n.startswith('finger'): m='fing' if n.endswith('-1') else 'fing2'
        elif n.startswith('metac'): m='hand'
        elif n.startswith('toe'): m='toe'
        elif n in('breast',): m='chest';s=''
        else:
            m={'root':'hips','pelvis':'hips','spine05':'hips','spine04':'spine','spine03':'spine','spine02':'chest','spine01':'chest','neck01':'neck','neck02':'neck','neck03':'neck','clavicle':'clav','shoulder01':'clav','upperarm01':'arm','upperarm02':'arm','lowerarm01':'fore','lowerarm02':'twist','wrist':'hand','upperleg01':'thigh','upperleg02':'thigh','lowerleg01':'shin','lowerleg02':'shin','foot':'foot'}.get(n,'head')
            if m in('hips','spine','chest','neck','head'): s=''
        M[b]=m+s
    P={'hips':(head('upperleg01.L')+head('upperleg01.R'))/2,'spine':head('spine04'),'chest':head('spine02'),'neck':head('neck01'),'head':head('head')}
    PAR={'hips':None,'spine':'hips','chest':'spine','neck':'chest','head':'neck'}
    for s in'LR':
        o='.'+s
        for m,b,p in[('clav','clavicle','chest'),('arm','upperarm01','clav'),('fore','lowerarm01','arm'),('twist','lowerarm02','fore'),('hand','wrist','twist'),('thigh','upperleg01','hips'),('shin','lowerleg01','thigh'),('foot','foot','shin')]:
            P[m+s]=head(b+o); PAR[m+s]=p if p in('chest','hips') else p+s
        P['toe'+s]=np.mean([head(f'toe{i}-1'+o) for i in range(1,6)],0); PAR['toe'+s]='foot'+s
        P['fing'+s]=np.mean([head(f'finger{i}-1'+o) for i in range(2,6)],0); PAR['fing'+s]='hand'+s
        P['fing2'+s]=np.mean([head(f'finger{i}-2'+o) for i in range(2,6)],0); PAR['fing2'+s]='fing'+s
        P['thumb'+s]=head('finger1-2'+o); PAR['thumb'+s]='hand'+s
    names=list(P); ix={n:i for i,n in enumerate(names)}
    W=np.zeros((len(v),len(names)))
    for b,l in json.load(open(S+'default_weights.mhw'))['weights'].items():
        for i,w in l: W[i,ix[M[b]]]+=w
    n=max(i for f in F for i in f)+1
    W=W[:n]; W/=np.maximum(W.sum(1,keepdims=True),1e-9)
    v=v[:n].copy(); D=-.42
    v[:,1]+=D*(W[:,ix['head']]+.5*W[:,ix['neck']]); P['head']=P['head']+[0,D,0]; P['neck']=P['neck']+[0,D*.25,0]
    k=W[:,ix['neck']]; v[:,0]*=1+.16*k; v[:,2]=(v[:,2]-.25)*(1+.12*k)+.25
    return T(v),uv,F,FT,W,names,PAR,{k:T(p) for k,p in P.items()}
if __name__=='__main__':
    v,uv,F,FT,W,names,PAR,P=build()
    np.savez('/home/user/build/body.npz',v=v,uv=uv,F=np.array(F),FT=np.array(FT),W=W,names=names,par=[PAR[n] or '' for n in names],P=np.array([P[n] for n in names]))
    print(v.min(0),v.max(0),len(v),len(F))
    for n in names: print(n,P[n].round(3),end=' | ')
