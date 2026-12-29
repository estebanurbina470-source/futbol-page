import bpy,sys,math,mathutils
def setup(w=700,h=900,spp=24):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=spp; sc.cycles.use_denoising=True; sc.cycles.device='CPU'
    sc.render.resolution_x=w; sc.render.resolution_y=h
    wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.35,.4,.5,1); wd.node_tree.nodes['Background'].inputs[1].default_value=.6
    for a,e in(((50,0,40),3),((60,0,-120),2.5)):
        l=bpy.data.lights.new('s','SUN'); l.energy=e; l.angle=.1; o=bpy.data.objects.new('s',l); o.rotation_euler=[math.radians(x) for x in a]; sc.collection.objects.link(o)
def shot(path,az,dist=4.2,z=.95,lens=50,el=5):
    sc=bpy.context.scene
    c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); sc.collection.objects.link(o)
    a=math.radians(az);e=math.radians(el); o.location=(dist*math.sin(a)*math.cos(e),-dist*math.cos(a)*math.cos(e),z+dist*math.sin(e))
    o.rotation_euler=(mathutils.Vector((0,0,z))-o.location).to_track_quat('-Z','Y').to_euler(); sc.camera=o; sc.render.filepath=path; bpy.ops.render.render(write_still=True)
