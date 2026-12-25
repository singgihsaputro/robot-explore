"""Pratinjau robot dengan Cycles (CPU)."""
import bpy, math
from mathutils import Vector
from meshlib import mesh_arrays
PAL = [[(.55,.16,.03),(.035,.035,.045)],[(.02,.14,.16),(.62,.56,.44)]]
def render(asm, path, pal, view=None, res=(900, 640), spp=12):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 3
    A, B = PAL[pal]; g = (.1, 1, .8) if pal == 0 else (1, .55, .1); defs = [(A,.35,.42),(B,.35,.42),((.05,.055,.065),.85,.45),((.62,.4,.13),1,.3),((.55,.56,.58),1,.28),(g,0,.5),((.015,.015,.017),0,.75),(g,0,.5)]; mats = []
    for i, (c, m, r) in enumerate(defs):
        k = bpy.data.materials.new(str(i)); k.use_nodes = True; b = k.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Metallic"].default_value = m; b.inputs["Roughness"].default_value = r
        if i in (5, 7): b.inputs["Emission Color"].default_value = (*c, 1); b.inputs["Emission Strength"].default_value = 5
        mats.append(k)
    for n, (p, o) in enumerate(asm):
        me = bpy.data.meshes.new(str(n)); me.from_pydata([(v[0] + o[0], -(v[2] + o[2]), v[1] + o[1]) for v in p.v], [], p.f)
        for k in mats: me.materials.append(k)
        me.polygons.foreach_set("material_index", p.m); me.update(); me.shade_auto_smooth() if hasattr(me, "shade_auto_smooth") else None; sc.collection.objects.link(bpy.data.objects.new(str(n), me))
    bpy.ops.mesh.primitive_plane_add(size=300); 
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.55, .65, .8, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .7
    l = bpy.data.lights.new("s", 'SUN'); l.energy = 4; l.angle = .05; l.color = (1, .88, .72); s = bpy.data.objects.new("s", l); s.rotation_euler = (.75, .25, .6); sc.collection.objects.link(s)
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 50
    t = Vector((0, 1.5, 7) if pal == 0 else (0, 0, 9.8)); cam.location = view or ((24, -34, 15) if pal == 0 else (18, -42, 15)); cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = path; sc.view_settings.view_transform = 'AgX'; bpy.ops.render.render(write_still=True)
