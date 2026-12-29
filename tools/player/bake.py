import bpy,sys,time
kind=sys.argv[1]; S=int(sys.argv[2])
bpy.ops.wm.open_mainfile(filepath='/home/user/build/asm.blend')
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=1 if kind=='NORMAL' else 32; sc.cycles.use_denoising=False
O=bpy.data.objects; lo=O['LOW']; im=bpy.data.images.new('b',S,S); im.generated_color=(.5,.5,1,1) if kind=='NORMAL' else (1,1,1,1); im.colorspace_settings.name='Non-Color'
m=bpy.data.materials.new('b'); m.use_nodes=True; n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=im; m.node_tree.nodes.active=n
lo.data.materials.clear(); lo.data.materials.append(m)
if kind=='AO': w=bpy.data.worlds.new('w'); sc.world=w; w.light_settings.distance=.22
import bmesh
GR=[([0],['H_jersey']),([1],['H_pants']),([2,3,6,7,10],['H_armL','H_armR','H_sockL','H_sockR','H_head']),([4,5,8,9,11],['H_belt','H_gloveL','H_gloveR','H_shoeL','H_shoeR'])]
for parts,hs in GR:
    o=lo.copy();o.data=lo.data.copy();sc.collection.objects.link(o)
    pa=[a.value for a in o.data.attributes['part'].data]
    bm=bmesh.new();bm.from_mesh(o.data);bm.faces.ensure_lookup_table(); 
    # keep the smooth normals of the whole mesh: parts never share vertices, so removing the others is safe
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if pa[f.index] not in parts],context='FACES');bm.to_mesh(o.data);bm.free()
    for q in O:
        q.select_set(q.name in hs or q==o)
        if q.type=='MESH' and q.name[:2]=='H_': q.hide_render=(q.name not in hs) if kind=='NORMAL' or 8 in parts else False
    lo.hide_render=True; o.hide_render=False
    bpy.context.view_layer.objects.active=o
    bpy.ops.object.bake(type=kind,use_selected_to_active=True,cage_extrusion=.014,max_ray_distance=.04,margin=6,normal_space='TANGENT',use_clear=False)
    bpy.data.objects.remove(o)
im.filepath_raw=f'/home/user/build/{kind}.png'; im.file_format='PNG'; im.save()
