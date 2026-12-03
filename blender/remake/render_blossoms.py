import bpy
import bmesh
import math
import os
import sys
from mathutils import Vector, Euler

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_RAW = os.path.join(REPO_ROOT, "blender", "out", "blossoms_raw")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_cycles(samples=24, width=640, height=640):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.refresh_devices()
    for d in prefs.devices:
        d.use = (d.type == "OPTIX")
    scene.cycles.device = "GPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPTIX"
    scene.cycles.max_bounces = 4
    scene.cycles.transparent_max_bounces = 8

    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.25
    return scene


def make_petal_mat(name, col1=(0.97, 0.72, 0.79, 1.0), col2=(0.99, 0.88, 0.91, 1.0)):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.42
    bsdf.inputs["Subsurface Weight"].default_value = 0.45
    bsdf.inputs["Subsurface Scale"].default_value = 0.02

    tc = nt.nodes.new("ShaderNodeTexCoord")
    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = "SPHERICAL"
    nt.links.new(tc.outputs["Object"], grad.inputs["Vector"])

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs[6].default_value = col2
    mix.inputs[7].default_value = col1
    nt.links.new(grad.outputs["Fac"], mix.inputs[0])
    nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_simple_mat(name, color, roughness=0.7):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = roughness
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def create_branch_curve(name, points, radii, mat):
    curve_data = bpy.data.curves.new(name, type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.bevel_depth = 1.0
    curve_data.bevel_resolution = 4
    spline = curve_data.splines.new("NURBS")
    spline.points.add(len(points) - 1)
    for idx, (pt, rad) in enumerate(zip(points, radii)):
        spline.points[idx].co = (pt[0], pt[1], pt[2], 1.0)
        spline.points[idx].radius = rad
    spline.use_endpoint_u = True
    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def create_blossom(name, loc, rot, scale, petal_mat, center_mat, parent):
    holder = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(holder)
    holder.parent = parent
    holder.location = loc
    holder.rotation_euler = rot
    holder.scale = (scale, scale, scale)

    # 5 cupped cherry blossom petals
    for k in range(5):
        ang = (k / 5.0) * math.pi * 2.0
        bm = bmesh.new()
        v0 = bm.verts.new((0, 0, 0))
        v1 = bm.verts.new((-0.022, 0.032, 0.012))
        v2 = bm.verts.new((-0.012, 0.062, 0.020))
        v3 = bm.verts.new((0.0, 0.056, 0.018))
        v4 = bm.verts.new((0.012, 0.062, 0.020))
        v5 = bm.verts.new((0.022, 0.032, 0.012))
        bm.faces.new([v0, v1, v2, v3])
        bm.faces.new([v0, v3, v4, v5])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        m = bpy.data.meshes.new(f"{name}_P{k}")
        bm.to_mesh(m)
        bm.free()
        po = bpy.data.objects.new(f"{name}_P{k}", m)
        po.data.materials.append(petal_mat)
        sub = po.modifiers.new("Subsurf", "SUBSURF")
        sub.levels = 2
        sub.render_levels = 2
        solid = po.modifiers.new("Solid", "SOLIDIFY")
        solid.thickness = 0.0025
        po.rotation_euler = (0, 0, ang)
        po.parent = holder
        bpy.context.collection.objects.link(po)

    # Center stamens
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.013, location=(0, 0, 0.01))
    ctr = bpy.context.active_object
    ctr.data.materials.append(center_mat)
    ctr.parent = holder


def create_leaf(name, loc, rot, scale, leaf_mat, parent):
    bm = bmesh.new()
    v0 = bm.verts.new((0, 0, 0))
    v1 = bm.verts.new((-0.028, 0.055, 0.008))
    v2 = bm.verts.new((0, 0.115, -0.004))
    v3 = bm.verts.new((0.028, 0.055, 0.008))
    bm.faces.new([v0, v1, v2, v3])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    m = bpy.data.meshes.new(name)
    bm.to_mesh(m)
    bm.free()
    obj = bpy.data.objects.new(name, m)
    obj.data.materials.append(leaf_mat)
    sub = obj.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 1
    sub.render_levels = 1
    obj.location = loc
    obj.rotation_euler = rot
    obj.scale = (scale, scale, scale)
    obj.parent = parent
    bpy.context.collection.objects.link(obj)


def render_branch(variant=1, frames=48):
    clear_scene()
    scene = setup_cycles(samples=24, width=640, height=640)

    bark = make_simple_mat("Bark", (0.09, 0.055, 0.045, 1.0), roughness=0.82)
    petal_a = make_petal_mat("BlossomPink", (0.97, 0.68, 0.77, 1.0), (0.99, 0.89, 0.92, 1.0))
    petal_b = make_petal_mat("BlossomSoft", (0.95, 0.75, 0.83, 1.0), (1.0, 0.94, 0.95, 1.0))
    center_m = make_simple_mat("Stamen", (0.94, 0.76, 0.34, 1.0), roughness=0.5)
    leaf_m = make_simple_mat("Leaf", (0.16, 0.28, 0.14, 1.0), roughness=0.55)

    root = bpy.data.objects.new("BranchRoot", None)
    bpy.context.collection.objects.link(root)

    if variant == 1:
        main_pts = [(-0.75, 0, -0.45), (-0.35, 0.03, -0.15), (0.05, -0.02, 0.12), (0.45, 0.04, 0.32), (0.72, 0.0, 0.45)]
        main_rad = [0.028, 0.022, 0.016, 0.011, 0.006]
        twig1 = [(-0.22, 0.02, -0.05), (-0.05, 0.08, 0.28), (0.12, 0.12, 0.52)]
        twig1_r = [0.012, 0.008, 0.004]
        twig2 = [(0.18, -0.01, 0.18), (0.38, -0.08, 0.02), (0.58, -0.12, -0.10)]
        twig2_r = [0.010, 0.007, 0.004]
        blossom_spots = [
            ((-0.28, 0.04, -0.08), (0.2, 0.1, 0.4), 1.45),
            ((-0.05, 0.09, 0.26), (-0.3, 0.2, 0.9), 1.65),
            ((0.10, 0.12, 0.50), (0.1, -0.2, 1.6), 1.35),
            ((0.06, -0.02, 0.14), (-0.2, 0.3, 2.2), 1.75),
            ((0.35, 0.04, 0.28), (0.3, -0.1, 0.6), 1.55),
            ((0.68, 0.01, 0.43), (-0.1, 0.2, 1.1), 1.40),
            ((0.40, -0.08, 0.00), (0.2, 0.2, 2.7), 1.50),
            ((0.56, -0.12, -0.09), (-0.2, -0.3, 0.3), 1.25),
        ]
    else:
        main_pts = [(0.75, 0, -0.40), (0.38, 0.02, -0.12), (-0.04, -0.03, 0.15), (-0.42, 0.05, 0.36), (-0.70, 0.0, 0.52)]
        main_rad = [0.028, 0.021, 0.016, 0.010, 0.005]
        twig1 = [(0.24, 0.02, -0.02), (0.04, 0.09, 0.32), (-0.14, 0.11, 0.55)]
        twig1_r = [0.012, 0.008, 0.004]
        twig2 = [(-0.18, -0.02, 0.22), (-0.40, -0.09, 0.06), (-0.60, -0.10, -0.08)]
        twig2_r = [0.010, 0.007, 0.004]
        blossom_spots = [
            ((0.26, 0.03, -0.04), (0.2, -0.1, 0.5), 1.50),
            ((0.06, 0.09, 0.30), (-0.2, 0.2, 1.3), 1.70),
            ((-0.12, 0.11, 0.52), (0.1, 0.2, 2.1), 1.35),
            ((-0.05, -0.03, 0.16), (-0.3, -0.1, 0.8), 1.80),
            ((-0.36, 0.05, 0.33), (0.2, 0.3, 1.7), 1.50),
            ((-0.68, 0.01, 0.50), (-0.1, -0.2, 2.5), 1.35),
            ((-0.38, -0.09, 0.06), (0.3, -0.2, 0.2), 1.45),
            ((-0.56, -0.10, -0.06), (-0.2, 0.2, 1.0), 1.25),
        ]

    b0 = create_branch_curve("MainBranch", main_pts, main_rad, bark)
    b1 = create_branch_curve("Twig1", twig1, twig1_r, bark)
    b2 = create_branch_curve("Twig2", twig2, twig2_r, bark)
    for b in (b0, b1, b2):
        b.parent = root

    for idx, (loc, rot, sc) in enumerate(blossom_spots):
        create_blossom(f"Blossom_{idx}", loc, (math.radians(75) + rot[0], rot[1], rot[2]), sc, petal_a if idx % 2 == 0 else petal_b, center_m, root)
        if idx % 2 == 0:
            create_leaf(f"Leaf_{idx}", (loc[0], loc[1] - 0.02, loc[2] - 0.02), (math.radians(65), rot[1], rot[2] + 0.9), 0.95, leaf_m, root)

    # Camera & lighting
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.lens = 35.0
    cam = bpy.data.objects.new("Cam", cam_data)
    bpy.context.collection.objects.link(cam)
    cam.location = Vector((0, -2.15, 0.12))
    cam.rotation_euler = (Vector((0, 0, 0.08)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam

    for name, loc, energy, color in [
        ("Key", (-1.5, -1.8, 2.2), 90.0, (1.0, 0.95, 0.92)),
        ("Fill", (1.6, -1.4, 0.8), 45.0, (0.92, 0.94, 1.0)),
        ("Rim", (0.2, 1.8, 1.5), 60.0, (1.0, 0.86, 0.90)),
    ]:
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = 2.0
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        bpy.context.collection.objects.link(lo)
        lo.location = Vector(loc)
        lo.rotation_euler = (Vector((0, 0, 0.08)) - lo.location).to_track_quat("-Z", "Y").to_euler()

    out_dir = os.path.join(OUT_RAW, f"blossom-{variant}")
    os.makedirs(out_dir, exist_ok=True)
    scene.frame_start = 1
    scene.frame_end = frames

    # Seamless periodic breeze sway (frame 1 == frame frames+1)
    for f in range(1, frames + 1):
        t = (f - 1) / float(frames) * math.pi * 2.0
        root.rotation_euler = (
            math.sin(t) * math.radians(2.2),
            math.sin(t + 1.1) * math.radians(3.4) + math.sin(2 * t) * math.radians(1.0),
            math.cos(t) * math.radians(2.8),
        )
        scene.frame_set(f)
        scene.render.filepath = os.path.join(out_dir, f"f_{f:03d}.png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    v = int(sys.argv[sys.argv.index("--") + 1]) if "--" in sys.argv else 0
    if v in (0, 1):
        render_branch(1, 36)
    if v in (0, 2):
        render_branch(2, 36)
    print("DONE render_blossoms")
