import bpy,math,random,sys
from mathutils import Vector
random.seed(7)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.use_denoising=True
    p=bpy.context.preferences.addons['cycles'].preferences
    try:
        p.compute_device_type='OPTIX';p.get_devices()
        for d in p.devices:d.use=True
        s.cycles.device='GPU'
    except Exception as e:print('GPU?',e)
    s.view_settings.view_transform='AgX'
    try:s.view_settings.look='AgX - Medium High Contrast'
    except Exception:pass
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True
    return s
def world(c,st):
    b=bpy.context.scene.world.node_tree.nodes['Background'];b.inputs[0].default_value=(*c,1);b.inputs[1].default_value=st
def mat(n,c,r=.5,metal=0,coat=0,sss=0,emit=0,bump=None):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat;b.inputs['Subsurface Weight'].default_value=sss
    if emit:b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=emit
    if bump:
        k,sc,st=bump;x=t.nodes.new('ShaderNodeTexNoise' if k=='noise' else 'ShaderNodeTexVoronoi' if k=='vor' else 'ShaderNodeTexWave');x.inputs['Scale'].default_value=sc
        co=t.nodes.new('ShaderNodeTexCoord');t.links.new(co.outputs['Object'],x.inputs['Vector'])
        bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=st;bp.inputs['Distance'].default_value=.05
        t.links.new(x.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],b.inputs['Normal'])
    return m
def fin(o,m,sub=0,bev=0):
    if m:o.data.materials.clear();o.data.materials.append(m)
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=4
    if sub:
        b=o.modifiers.new('s','SUBSURF');b.levels=sub;b.render_levels=sub
    for p in o.data.polygons:p.use_smooth=True
    return o
def sph(l,s,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,location=l,rotation=rot);o=bpy.context.object;o.scale=(s,s,s) if not hasattr(s,'__len__') else s;return fin(o,m)
def box(l,s,m,rot=(0,0,0),bev=.05):
    bpy.ops.mesh.primitive_cube_add(size=1,location=l,rotation=rot);o=bpy.context.object;o.scale=s;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);return fin(o,m,0,bev)
def cyl(l,r,d,m,rot=(0,0,0),bev=.02,r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=64,radius1=r,radius2=r if r2 is None else r2,depth=d,location=l,rotation=rot);return fin(bpy.context.object,m,0,bev)
def tor(l,R,r,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,major_segments=64,location=l,rotation=rot);return fin(bpy.context.object,m)
def tube(pts,r,m,radii=None):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=10;c.use_fill_caps=True
    s=c.splines.new('NURBS');s.points.add(len(pts)-1);s.use_endpoint_u=True;s.order_u=3
    for i,p in enumerate(pts):s.points[i].co=(*p,1);s.points[i].radius=radii[i] if radii else 1
    o=bpy.data.objects.new('t',c);bpy.context.collection.objects.link(o);c.materials.append(m);c.resolution_u=24;return o
def area(l,to,size,e,c=(1,1,1)):
    d=bpy.data.lights.new('a','AREA');d.size=size;d.energy=e;d.color=c;o=bpy.data.objects.new('a',d);bpy.context.collection.objects.link(o);o.location=l;o.rotation_euler=(Vector(to)-Vector(l)).to_track_quat('-Z','Y').to_euler();return o
def cam(l,to,lens):
    d=bpy.data.cameras.new('c');d.lens=lens;o=bpy.data.objects.new('c',d);bpy.context.collection.objects.link(o);o.location=l;o.rotation_euler=(Vector(to)-Vector(l)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.camera=o;return o
def render(path,w,h,sm,alpha=False):
    s=bpy.context.scene;s.render.resolution_x=w;s.render.resolution_y=h;s.cycles.samples=sm;s.render.film_transparent=alpha
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA' if alpha else 'RGB';s.render.filepath=path;bpy.ops.render.render(write_still=True)
def join_remesh(objs,m,vox=.035,smooth=8):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        if o.type=='MESH':o.data=o.data.copy()
        o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.convert(target='MESH');bpy.ops.object.join();o=bpy.context.object
    r=o.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=vox;r.use_smooth_shade=True
    s=o.modifiers.new('sm','SMOOTH');s.factor=.6;s.iterations=smooth;o.data.materials.clear();o.data.materials.append(m);return o
# versi cepat: tanpa bpy.ops, mesh dasar dipakai ulang
import bmesh
_C={}
def _new(key,make,l,rot,m):
    k=(key,m.name if m else None)
    if k not in _C:
        me=bpy.data.meshes.new('q');bm=bmesh.new();make(bm);bm.to_mesh(me);bm.free()
        for p in me.polygons:p.use_smooth=True
        if m:me.materials.append(m)
        _C[k]=me
    o=bpy.data.objects.new('o',_C[k]);bpy.context.collection.objects.link(o);o.location=l;o.rotation_euler=rot;return o
def sph(l,s,m,rot=(0,0,0)):
    o=_new('s',lambda b:bmesh.ops.create_uvsphere(b,u_segments=48,v_segments=24,radius=1),l,rot,m);o.scale=(s,s,s) if not hasattr(s,'__len__') else s;return o
def _bev(o,b):
    if b:
        x=o.modifiers.new('b','BEVEL');x.width=b;x.segments=4
    return o
def box(l,s,m,rot=(0,0,0),bev=.05):
    from mathutils import Matrix
    return _bev(_new(('b',tuple(round(x,4) for x in s)),lambda b:bmesh.ops.create_cube(b,size=1,matrix=Matrix.Diagonal((*s,1))),l,rot,m),bev)
def cyl(l,r,d,m,rot=(0,0,0),bev=.02,r2=None):
    return _bev(_new(('c',round(r,4),round(d,4),r2),lambda b:bmesh.ops.create_cone(b,cap_ends=True,segments=64,radius1=r,radius2=r if r2 is None else r2,depth=d),l,rot,m),bev)
