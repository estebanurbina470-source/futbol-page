import sys,time,bpy
src=open('/home/user/build/kit1.py').read()
which=sys.argv[1]; Q=int(sys.argv[2]) if len(sys.argv)>2 else 4
exec(src[:src.index("d=np.load")].replace("bpy.ops.wm.read_factory_settings(use_empty=True)","bpy.ops.wm.open_mainfile(filepath='/home/user/build/k0.blend')"))
exec(src[src.index("def act(o)"):src.index("me=bpy.data.meshes.new")]); exec(src[src.index("def sub(o,n)"):src.index("def ell(")]); exec(src[src.index("def wrap("):src.index("print('built')")])
form=bpy.data.objects['form']; o=bpy.data.objects[which]; other=bpy.data.objects['pants' if which=='jersey' else 'jersey']
form.modifiers.new('c','COLLISION'); form.collision.thickness_outer=.003; form.collision.cloth_friction=12
t=time.time(); N=30
if which=='jersey':
    sub(o,2); wrap(o,form,.008)
    c=cloth(o,-.085,N,lambda c:1 if (abs(c.x)<.24 and c.z<1.13) else (.8 if c.z>1.60 and abs(c.x)<.10 else 0))
else:
    sub(o,2); wrap(o,form,.004,4)
    c=cloth(o,-.035,N,lambda c:1 if c.z>1.125 or c.z<.512 else 0,bend=.15)
c.settings.quality=Q; c.collision_settings.use_self_collision=False; c.collision_settings.collision_quality=2
for f in range(1,N+1):
    sc.frame_set(f)
    if f%5==0: print(which,f,round(time.time()-t,1),flush=True)
app(o,c); m=o.modifiers.new('s','SMOOTH'); m.factor=.4;m.iterations=1; app(o,m)
for q in list(sc.objects):
    if q!=o: bpy.data.objects.remove(q)
bpy.ops.wm.save_as_mainfile(filepath=f'/home/user/build/s_{which}.blend')
