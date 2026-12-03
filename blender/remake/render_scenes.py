import bpy
import bmesh
import math
import os
import sys
import json
from mathutils import Vector, Euler
from bpy_extras.object_utils import world_to_camera_view

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_RAW = os.path.join(REPO_ROOT, "blender", "out", "scenes_raw")
WORK_IMG_DIR = os.path.join(REPO_ROOT, "public", "images", "work")
os.makedirs(OUT_RAW, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_cycles(samples=64, width=1440, height=1080, transparent=False):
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
    scene.cycles.adaptive_threshold = 0.02
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPTIX"
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 3
    scene.cycles.transmission_bounces = 4
    scene.cycles.transparent_max_bounces = 8
    scene.cycles.volume_bounces = 2
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False

    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = transparent
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA" if transparent else "RGB"

    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.0
    return scene


def make_material(name, base_color=(0.8, 0.8, 0.8, 1.0), roughness=0.5, metallic=0.0,
                  noise_scale=0.0, bump_strength=0.0, color_var=0.04, emission=None, emission_strength=0.0,
                  wood_stretch=1.0):
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    if noise_scale > 0.0:
        tex_coord = nt.nodes.new("ShaderNodeTexCoord")
        mapping = nt.nodes.new("ShaderNodeMapping")
        mapping.inputs["Scale"].default_value = (1.0, wood_stretch, 1.0)
        nt.links.new(tex_coord.outputs["Object"], mapping.inputs["Vector"])

        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = noise_scale
        noise.inputs["Detail"].default_value = 9.0
        noise.inputs["Roughness"].default_value = 0.62
        nt.links.new(mapping.outputs["Vector"], noise.inputs["Vector"])

        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        c1 = (max(0.0, base_color[0] - color_var), max(0.0, base_color[1] - color_var), max(0.0, base_color[2] - color_var), 1.0)
        c2 = (min(1.0, base_color[0] + color_var), min(1.0, base_color[1] + color_var), min(1.0, base_color[2] + color_var), 1.0)
        mix.inputs[6].default_value = c1
        mix.inputs[7].default_value = c2
        nt.links.new(noise.outputs["Fac"], mix.inputs[0])
        nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])

        rough_map = nt.nodes.new("ShaderNodeMapRange")
        rough_map.inputs["To Min"].default_value = max(0.05, roughness - 0.12)
        rough_map.inputs["To Max"].default_value = min(0.98, roughness + 0.12)
        nt.links.new(noise.outputs["Fac"], rough_map.inputs["Value"])
        nt.links.new(rough_map.outputs["Result"], bsdf.inputs["Roughness"])

        if bump_strength > 0.0:
            bump = nt.nodes.new("ShaderNodeBump")
            bump.inputs["Strength"].default_value = bump_strength
            bump.inputs["Distance"].default_value = 0.02
            nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
            nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_screen_material(name, img_filename, emission_strength=1.35):
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.16
    bsdf.inputs["Specular IOR Level"].default_value = 0.55
    bsdf.inputs["Coat Weight"].default_value = 0.45
    bsdf.inputs["Coat Roughness"].default_value = 0.06
    img_path = os.path.join(WORK_IMG_DIR, img_filename)
    if os.path.exists(img_path):
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(img_path)
        tex.extension = "CLIP"
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    else:
        bsdf.inputs["Base Color"].default_value = (0.12, 0.16, 0.25, 1.0)
        bsdf.inputs["Emission Color"].default_value = (0.2, 0.28, 0.42, 1.0)
        bsdf.inputs["Emission Strength"].default_value = 0.8
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def add_box(name, loc, size, rot=(0, 0, 0), mat=None, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        b = obj.modifiers.new("Bevel", "BEVEL")
        b.width = bevel
        b.segments = 3
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_screen_quad(name, loc, width, height, facing_y=-1, rot_euler=(0, 0, 0), mat=None):
    """Create a quad with guaranteed upright, un-mirrored UVs facing the viewer along -Y (when rot_euler=0)."""
    bm = bmesh.new()
    hw, hh = width / 2.0, height / 2.0
    # Facing -Y: bottom-left (-hw, 0, -hh), bottom-right (+hw, 0, -hh), top-right (+hw, 0, +hh), top-left (-hw, 0, +hh)
    if facing_y == -1:
        v0 = bm.verts.new((-hw, 0, -hh))
        v1 = bm.verts.new((hw, 0, -hh))
        v2 = bm.verts.new((hw, 0, hh))
        v3 = bm.verts.new((-hw, 0, hh))
    else:
        v0 = bm.verts.new((hw, 0, -hh))
        v1 = bm.verts.new((-hw, 0, -hh))
        v2 = bm.verts.new((-hw, 0, hh))
        v3 = bm.verts.new((hw, 0, hh))
    face = bm.faces.new([v0, v1, v2, v3])
    uv_layer = bm.loops.layers.uv.new("UVMap")
    uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for loop, uv in zip(face.loops, uvs):
        loop[uv_layer].uv = uv
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot_euler
    bpy.context.collection.objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_arch_wall(name, width, height, depth, arch_w, arch_h, loc, mat):
    bm = bmesh.new()
    segs = 32
    half_w = width / 2.0
    aw = arch_w / 2.0
    spring_z = arch_h - aw
    outer = [
        bm.verts.new((-half_w, 0, 0)),
        bm.verts.new((half_w, 0, 0)),
        bm.verts.new((half_w, 0, height)),
        bm.verts.new((-half_w, 0, height)),
    ]
    arch_verts = [
        bm.verts.new((-aw, 0, 0)),
        bm.verts.new((-aw, 0, spring_z)),
    ]
    for i in range(1, segs):
        ang = math.pi * (1.0 - i / segs)
        arch_verts.append(bm.verts.new((math.cos(ang) * aw, 0, spring_z + math.sin(ang) * aw)))
    arch_verts.append(bm.verts.new((aw, 0, spring_z)))
    arch_verts.append(bm.verts.new((aw, 0, 0)))

    lv_top = bm.verts.new((-half_w, 0, spring_z))
    bm.faces.new([outer[0], arch_verts[0], arch_verts[1], lv_top])
    mid_idx = len(arch_verts) // 2
    bm.faces.new([lv_top, arch_verts[1], outer[3]])
    for i in range(1, mid_idx):
        bm.faces.new([outer[3], arch_verts[i], arch_verts[i + 1]])
    bm.faces.new([outer[3], arch_verts[mid_idx], outer[2]])
    rv_top = bm.verts.new((half_w, 0, spring_z))
    for i in range(mid_idx, len(arch_verts) - 2):
        bm.faces.new([outer[2], arch_verts[i], arch_verts[i + 1]])
    bm.faces.new([outer[2], arch_verts[-2], rv_top])
    bm.faces.new([arch_verts[-1], outer[1], rv_top, arch_verts[-2]])

    ret = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    verts_ext = [g for g in ret["geom"] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=verts_ext, vec=(0, depth, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    bpy.context.collection.objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_camera(loc, target, lens=32.0):
    cam_data = bpy.data.cameras.new("Camera")
    cam_data.lens = lens
    cam_data.clip_start = 0.05
    cam_data.clip_end = 500.0
    cam = bpy.data.objects.new("Camera", cam_data)
    bpy.context.collection.objects.link(cam)
    cam.location = Vector(loc)
    direction = Vector(target) - Vector(loc)
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    return cam


def add_area_light(name, loc, target, energy, size, color=(1, 1, 1)):
    ld = bpy.data.lights.new(name, type="AREA")
    ld.energy = energy
    ld.size = size
    ld.color = color[:3]
    lo = bpy.data.objects.new(name, ld)
    bpy.context.collection.objects.link(lo)
    lo.location = Vector(loc)
    lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    lo.visible_camera = False
    return lo


def build_terrain_ridge(name, y_dist, width, depth, base_z, amp, seed, mat, pine_skirt=True):
    """Smooth terrain ridge with deep front/back skirt so it never floats."""
    bm = bmesh.new()
    nx, ny = 96, 32
    verts = []
    for j in range(ny):
        row = []
        v = j / (ny - 1)
        # Taper down at front/back edges so ridges blend smoothly into valley fog
        taper = math.sin(v * math.pi) ** 0.55 if pine_skirt else 1.0
        for i in range(nx):
            u = i / (nx - 1)
            x = (u - 0.5) * width
            y = y_dist + v * depth
            h = (
                math.sin(u * 5.0 + seed) * 0.50
                + math.sin(u * 12.3 + seed * 1.7 + v * 2.5) * 0.25
                + math.cos(u * 27.0 + seed * 2.3) * 0.12
                + math.sin(u * 61.0 + v * 19.0 + seed) * 0.04  # micro pine canopy texture
            )
            z = base_z - 6.0 * (1.0 - taper) + (h * 0.5 + 0.5) * amp * taper
            row.append(bm.verts.new((x, y, z)))
        verts.append(row)
    for j in range(ny - 1):
        for i in range(nx - 1):
            bm.faces.new([verts[j][i], verts[j][i + 1], verts[j + 1][i + 1], verts[j + 1][i]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    # Smooth shading for organic hills
    for p in obj.data.polygons:
        p.use_smooth = True
    if mat:
        obj.data.materials.append(mat)
    return obj


def build_laptop(loc, rot_z, screen_img, body_mat, dark_mat, emission_strength=1.2):
    """Laptop facing -Y when rot_z=0. Lid opens UPWARD toward viewer."""
    parent = bpy.data.objects.new("LaptopRig", None)
    bpy.context.collection.objects.link(parent)
    parent.location = loc
    parent.rotation_euler = (0, 0, rot_z)

    # Base deck: front edge at -Y, hinge at +Y = +0.115
    base = add_box("LaptopBase", (0, 0, 0.008), (0.34, 0.24, 0.014), mat=body_mat, bevel=0.003)
    base.parent = parent
    kb = add_box("LaptopKB", (0, 0.025, 0.0155), (0.29, 0.11, 0.002), mat=dark_mat)
    kb.parent = parent
    tp = add_box("LaptopTP", (0, -0.065, 0.0155), (0.11, 0.065, 0.0015), mat=dark_mat)
    tp.parent = parent

    # Hinge at rear (+Y = +0.115, z = 0.015). Lean backward +14 deg around X so screen faces -Y slightly upward.
    lid_pivot = bpy.data.objects.new("LidPivot", None)
    bpy.context.collection.objects.link(lid_pivot)
    lid_pivot.parent = parent
    lid_pivot.location = (0, 0.115, 0.015)
    lid_pivot.rotation_euler = (math.radians(16), 0, 0)

    lid = add_box("LaptopLid", (0, 0.0, 0.115), (0.34, 0.006, 0.23), mat=body_mat, bevel=0.002)
    lid.parent = lid_pivot
    bezel = add_box("LaptopBezel", (0, -0.003, 0.115), (0.328, 0.002, 0.215), mat=dark_mat)
    bezel.parent = lid_pivot

    scr_mat = make_screen_material(f"Screen_{screen_img}", screen_img, emission_strength=emission_strength)
    scr = add_screen_quad("LaptopScreen", (0, -0.0046, 0.115), 0.312, 0.195, facing_y=-1, mat=scr_mat)
    scr.parent = lid_pivot
    return parent, scr


def build_monitor(loc, rot_z, width, height, screen_img, frame_mat, dark_mat, emission_strength=1.3):
    """Monitor facing -Y when rot_z=0."""
    parent = bpy.data.objects.new("MonitorRig", None)
    bpy.context.collection.objects.link(parent)
    parent.location = loc
    parent.rotation_euler = (0, 0, rot_z)

    stand_base = add_box("MonFoot", (0, 0, 0.008), (0.24, 0.18, 0.014), mat=frame_mat, bevel=0.004)
    stand_base.parent = parent
    neck = add_box("MonNeck", (0, 0.05, 0.21), (0.045, 0.025, 0.40), mat=frame_mat, bevel=0.004)
    neck.parent = parent
    body = add_box("MonBody", (0, -0.01, 0.34), (width + 0.026, 0.022, height + 0.026), mat=dark_mat, bevel=0.005)
    body.parent = parent
    scr_mat = make_screen_material(f"Screen_{screen_img}", screen_img, emission_strength=emission_strength)
    scr = add_screen_quad("MonScreen", (0, -0.022, 0.34), width, height, facing_y=-1, mat=scr_mat)
    scr.parent = parent
    return parent, scr


def build_phone(loc, rot_xyz, screen_img, frame_mat, dark_mat, emission_strength=1.3, stand_z=None):
    """Phone facing -Y when rot_xyz=(0,0,0). Optionally sits on a docked stand at stand_z."""
    parent = bpy.data.objects.new("PhoneRig", None)
    bpy.context.collection.objects.link(parent)
    parent.location = loc
    parent.rotation_euler = rot_xyz

    body = add_box("PhoneBody", (0, 0, 0), (0.082, 0.010, 0.172), mat=frame_mat, bevel=0.004)
    body.parent = parent
    bezel = add_box("PhoneBezel", (0, -0.0048, 0), (0.076, 0.002, 0.165), mat=dark_mat, bevel=0.002)
    bezel.parent = parent
    scr_mat = make_screen_material(f"Screen_{screen_img}", screen_img, emission_strength=emission_strength)
    scr = add_screen_quad("PhoneScreen", (0, -0.0062, 0), 0.072, 0.156, facing_y=-1, mat=scr_mat)
    scr.parent = parent

    if stand_z is not None:
        dz = stand_z - loc[2]
        dock_foot = add_box("PhoneDockFoot", (loc[0], loc[1] + 0.018, stand_z + 0.006), (0.095, 0.095, 0.012), rot=(0, 0, rot_xyz[2]), mat=frame_mat, bevel=0.004)
        arm_h = max(0.04, abs(dz) - 0.005)
        add_box("PhoneDockArm", (loc[0], loc[1] + 0.016, stand_z + arm_h * 0.5 + 0.006), (0.024, 0.014, arm_h), rot=(0, 0, rot_xyz[2]), mat=frame_mat, bevel=0.003)
    return parent, scr


def build_vase(loc, radius=0.06, height=0.22, mat=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=radius, depth=height, location=(loc[0], loc[1], loc[2] + height / 2))
    obj = bpy.context.active_object
    for p in obj.data.polygons:
        p.use_smooth = True
    if mat:
        obj.data.materials.append(mat)
    return obj


def set_world_sky(is_night=False, day_strength=0.22):
    world = bpy.data.worlds.new("SkyWorld")
    bpy.context.scene.world = world
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    if is_night:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.0
        ramp.color_ramp.elements[0].color = (0.025, 0.038, 0.075, 1.0)
        ramp.color_ramp.elements[1].position = 0.55
        ramp.color_ramp.elements[1].color = (0.007, 0.012, 0.028, 1.0)
        nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
        nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
        bg.inputs["Strength"].default_value = 0.85
    else:
        # Calibrated muted twilight-blue / warm horizon gradient so white text over sky ALWAYS pops cleanly
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.05
        ramp.color_ramp.elements[0].color = (0.58, 0.52, 0.48, 1.0)  # warm misty horizon
        e_mid = ramp.color_ramp.elements.new(0.22)
        e_mid.color = (0.34, 0.44, 0.54, 1.0)  # calm slate-sky mid
        ramp.color_ramp.elements[-1].position = 0.60
        ramp.color_ramp.elements[-1].color = (0.16, 0.24, 0.36, 1.0)  # deep zenith blue for white H1 legibility
        nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
        nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
        bg.inputs["Strength"].default_value = day_strength
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])


def render_hero_studio():
    clear_scene()
    scene = setup_cycles(samples=72, width=1440, height=1296)

    plaster_mat = make_material("Plaster", (0.26, 0.24, 0.21, 1.0), roughness=0.84, noise_scale=18.0, bump_strength=0.06, color_var=0.035)
    dark_oak = make_material("DarkOak", (0.08, 0.058, 0.042, 1.0), roughness=0.45, noise_scale=14.0, bump_strength=0.04, color_var=0.02, wood_stretch=6.0)
    walnut = make_material("Walnut", (0.13, 0.082, 0.052, 1.0), roughness=0.36, noise_scale=12.0, bump_strength=0.035, color_var=0.025, wood_stretch=7.0)
    stone_mat = make_material("Travertine", (0.48, 0.44, 0.39, 1.0), roughness=0.58, noise_scale=24.0, bump_strength=0.08, color_var=0.05)
    ceramic_mat = make_material("Ceramic", (0.85, 0.82, 0.77, 1.0), roughness=0.30, noise_scale=30.0, bump_strength=0.015)
    brass_mat = make_material("Brass", (0.72, 0.56, 0.31, 1.0), roughness=0.28, metallic=0.92)
    screen_dark = make_material("ScreenFrame", (0.025, 0.028, 0.034, 1.0), roughness=0.25, metallic=0.3)
    aluminum = make_material("Aluminum", (0.64, 0.65, 0.67, 1.0), roughness=0.26, metallic=0.88)
    hill_near = make_material("HillNear", (0.038, 0.068, 0.048, 1.0), roughness=0.92, noise_scale=8.0, bump_strength=0.22, color_var=0.02)
    hill_mid = make_material("HillMid", (0.055, 0.085, 0.095, 1.0), roughness=0.95, noise_scale=6.0, bump_strength=0.14)
    hill_far = make_material("HillFar", (0.11, 0.16, 0.22, 1.0), roughness=0.98)

    add_box("Floor", (0, 0, -0.05), (9.0, 7.0, 0.1), mat=dark_oak)
    add_box("Ceiling", (0, 0, 5.2), (9.0, 7.0, 0.15), mat=plaster_mat)
    add_box("WallLeft", (-3.8, 0, 2.5), (0.3, 7.0, 5.4), mat=plaster_mat)
    add_box("WallRight", (3.8, 0, 2.5), (0.3, 7.0, 5.4), mat=plaster_mat)
    add_arch_wall("StudioArchWall", width=8.0, height=5.5, depth=0.38, arch_w=3.8, arch_h=4.35, loc=(0, 2.4, 0), mat=plaster_mat)
    for x in (-1.2, 0.0, 1.2):
        add_box(f"Mullion_{x}", (x, 2.58, 2.1), (0.055, 0.06, 4.2), mat=dark_oak)
    for z in (1.1, 2.35):
        add_box(f"Transom_{z}", (0, 2.58, z), (3.8, 0.06, 0.055), mat=dark_oak)

    # Studio desk
    add_box("DeskTop", (0, 0.55, 0.76), (3.0, 0.95, 0.055), mat=walnut, bevel=0.008)
    add_box("DeskLegL", (-1.28, 0.55, 0.37), (0.08, 0.72, 0.74), mat=dark_oak, bevel=0.004)
    add_box("DeskLegR", (1.28, 0.55, 0.37), (0.08, 0.72, 0.74), mat=dark_oak, bevel=0.004)

    # 3 real Jeremy project displays facing camera (-Y, small inward toe-in)
    _, scr_left = build_monitor((-0.74, 0.72, 0.79), math.radians(-16), 0.72, 0.42, "the-ark-music-shillong.webp", aluminum, screen_dark, emission_strength=1.15)
    _, scr_mid = build_laptop((0.02, 0.46, 0.79), math.radians(3), "ri-and-last.webp", aluminum, screen_dark, emission_strength=1.15)
    _, scr_right = build_monitor((0.76, 0.68, 0.79), math.radians(18), 0.36, 0.50, "robert-junior-patisserie.webp", brass_mat, screen_dark, emission_strength=1.15)

    # Desk objects
    add_box("BookStack1", (-1.22, 0.46, 0.805), (0.22, 0.28, 0.032), mat=stone_mat, bevel=0.003)
    add_box("BookStack2", (-1.20, 0.45, 0.835), (0.20, 0.25, 0.025), mat=ceramic_mat, bevel=0.003)
    build_vase((-0.36, 0.42, 0.79), radius=0.042, height=0.105, mat=ceramic_mat)
    add_box("LampBase", (1.18, 0.52, 0.80), (0.14, 0.14, 0.022), mat=brass_mat, bevel=0.005)
    add_box("LampStem", (1.18, 0.56, 1.02), (0.018, 0.018, 0.44), mat=brass_mat)
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.14, radius2=0.05, depth=0.14, location=(1.12, 0.50, 1.24), rotation=(math.radians(15), math.radians(-12), 0))
    bpy.context.active_object.data.materials.append(brass_mat)

    # Continuous Khasi Hills ridges (overlapping skirts so zero floating gap)
    build_terrain_ridge("Ridge1", 9.0, 48.0, 16.0, -1.6, 2.8, 1.1, hill_near)
    build_terrain_ridge("Ridge2", 22.0, 90.0, 26.0, -0.6, 4.4, 2.7, hill_mid)
    build_terrain_ridge("Ridge3", 44.0, 150.0, 36.0, 0.5, 6.2, 4.3, hill_far)

    cam = add_camera((0.0, -2.05, 1.56), (0.0, 1.4, 1.42), lens=28.0)

    def get_pin_pct(obj):
        bpy.context.view_layer.update()
        world_center = obj.matrix_world @ Vector((0, 0, 0))
        co = world_to_camera_view(scene, cam, world_center)
        return {"leftPct": round(co.x * 100.0, 2), "topPct": round((1.0 - co.y) * 100.0, 2)}

    pins = {
        "pin1": {"project": "the-ark-music-shillong", **get_pin_pct(scr_left)},
        "pin2": {"project": "ri-and-last", **get_pin_pct(scr_mid)},
        "pin3": {"project": "robert-junior-patisserie", **get_pin_pct(scr_right)},
    }
    pins_path = os.path.join(REPO_ROOT, "public", "images", "scenes", "hero-pins.json")
    os.makedirs(os.path.dirname(pins_path), exist_ok=True)
    with open(pins_path, "w") as f:
        json.dump(pins, f, indent=2)
    print("Hero pins:", pins)

    # ---- DAY PASS ----
    set_world_sky(is_night=False, day_strength=0.9)
    sun_d = bpy.data.lights.new("SunDay", type="SUN")
    sun_d.energy = 3.2
    sun_d.angle = math.radians(2.2)
    sun_d.color = (1.0, 0.90, 0.76)
    sun_o = bpy.data.objects.new("SunDay", sun_d)
    bpy.context.collection.objects.link(sun_o)
    sun_o.rotation_euler = (math.radians(58), math.radians(15), math.radians(-35))

    fill_d = add_area_light("FillDay", (-2.2, -0.8, 2.2), (0, 0.6, 0.9), 36.0, 2.0, (0.78, 0.88, 1.0))
    desk_rim = add_area_light("DeskBounce", (0.4, 1.8, 2.6), (0, 0.6, 0.8), 24.0, 1.8, (1.0, 0.95, 0.86))
    scene.view_settings.exposure = -0.35
    scene.render.filepath = os.path.join(OUT_RAW, "hero-day.png")
    bpy.ops.render.render(write_still=True)

    # ---- NIGHT PASS ----
    bpy.data.objects.remove(sun_o, do_unlink=True)
    bpy.data.objects.remove(fill_d, do_unlink=True)
    bpy.data.objects.remove(desk_rim, do_unlink=True)
    set_world_sky(is_night=True)

    lamp_pt = bpy.data.lights.new("LampGlow", type="SPOT")
    lamp_pt.energy = 75.0
    lamp_pt.spot_size = math.radians(88)
    lamp_pt.spot_blend = 0.65
    lamp_pt.color = (1.0, 0.66, 0.32)
    lamp_o = bpy.data.objects.new("LampGlow", lamp_pt)
    bpy.context.collection.objects.link(lamp_o)
    lamp_o.location = Vector((1.10, 0.48, 1.18))
    lamp_o.rotation_euler = (Vector((0.78, 0.55, 0.78)) - lamp_o.location).to_track_quat("-Z", "Y").to_euler()

    add_area_light("MoonFill", (-1.5, 4.5, 3.8), (0, 0.6, 0.9), 18.0, 3.5, (0.45, 0.62, 0.95))
    add_area_light("NightFill", (-1.8, -1.2, 2.2), (0, 0.6, 0.9), 14.0, 2.2, (0.95, 0.75, 0.55))

    em_city = make_material("CityLight", (1, 0.78, 0.45, 1), emission=(1.0, 0.72, 0.35, 1.0), emission_strength=9.0)
    for k in range(22):
        lx = -4.5 + k * 0.44
        ly = 11.0 + (k % 3) * 1.4
        lz = -0.35 + math.sin(k * 1.3) * 0.25
        add_box(f"ValLight_{k}", (lx, ly, lz), (0.055, 0.055, 0.04), mat=em_city)

    scene.view_settings.exposure = -0.1
    scene.render.filepath = os.path.join(OUT_RAW, "hero-night.png")
    bpy.ops.render.render(write_still=True)

    # ---- MOBILE PORTRAIT HERO PASSES (780x1688 matching 390x844 phone aspect 1:1) ----
    scene.render.resolution_x = 780
    scene.render.resolution_y = 1688
    cam.data.lens = 19.0
    cam.location = Vector((0.0, -2.55, 1.48))
    cam.rotation_euler = (Vector((0.0, 1.2, 1.18)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.view_layer.update()

    def get_mob_pin_pct(obj):
        bpy.context.view_layer.update()
        co = world_to_camera_view(scene, cam, obj.matrix_world @ Vector((0, 0, 0)))
        return {"leftPct": round(co.x * 100.0, 2), "topPct": round((1.0 - co.y) * 100.0, 2)}

    pins["pin1Mob"] = get_mob_pin_pct(scr_left)
    pins["pin2Mob"] = get_mob_pin_pct(scr_mid)
    pins["pin3Mob"] = get_mob_pin_pct(scr_right)
    with open(pins_path, "w") as f:
        json.dump(pins, f, indent=2)
    print("Hero pins (+mobile):", pins)

    scene.view_settings.exposure = -0.05
    scene.render.filepath = os.path.join(OUT_RAW, "hero-night-m.png")
    bpy.ops.render.render(write_still=True)

    # Restore daylight for mobile day portrait pass
    for ob_n in ("LampGlow", "MoonFill", "NightFill"):
        o = bpy.data.objects.get(ob_n)
        if o:
            bpy.data.objects.remove(o, do_unlink=True)
    for ob in list(bpy.data.objects):
        if ob.name.startswith("ValLight_"):
            bpy.data.objects.remove(ob, do_unlink=True)
    set_world_sky(is_night=False, day_strength=0.9)
    sun_d2 = bpy.data.lights.new("SunDayM", type="SUN")
    sun_d2.energy = 3.2
    sun_d2.angle = math.radians(2.2)
    sun_d2.color = (1.0, 0.90, 0.76)
    so2 = bpy.data.objects.new("SunDayM", sun_d2)
    bpy.context.collection.objects.link(so2)
    so2.rotation_euler = (math.radians(58), math.radians(15), math.radians(-35))
    add_area_light("FillDayM", (-2.2, -0.8, 2.2), (0, 0.6, 0.9), 36.0, 2.0, (0.78, 0.88, 1.0))
    scene.view_settings.exposure = -0.35
    scene.render.filepath = os.path.join(OUT_RAW, "hero-day-m.png")
    bpy.ops.render.render(write_still=True)


def render_quote_and_process():
    clear_scene()
    scene = setup_cycles(samples=56, width=1440, height=1080)
    set_world_sky(is_night=False, day_strength=0.7)
    plaster = make_material("WarmPlaster", (0.24, 0.22, 0.20, 1.0), roughness=0.85, noise_scale=16.0, bump_strength=0.06, color_var=0.03)
    stone = make_material("Stone", (0.45, 0.41, 0.36, 1.0), roughness=0.55, noise_scale=20.0, bump_strength=0.07)
    brass = make_material("Brass", (0.72, 0.56, 0.31, 1.0), roughness=0.3, metallic=0.9)
    add_box("BackWall", (0, 2.0, 1.5), (8.0, 0.3, 6.0), mat=plaster)
    add_box("Ledge", (0, 1.4, 0.5), (5.5, 0.9, 0.12), mat=stone, bevel=0.01)
    build_vase((-1.25, 1.35, 0.56), radius=0.11, height=0.34, mat=stone)
    build_vase((1.3, 1.42, 0.56), radius=0.08, height=0.22, mat=brass)
    add_camera((0, -1.8, 1.35), (0, 1.8, 1.32), lens=38.0)
    sun = bpy.data.lights.new("SunQ", type="SUN")
    sun.energy = 2.6
    sun.angle = math.radians(3.5)
    sun.color = (1.0, 0.88, 0.72)
    so = bpy.data.objects.new("SunQ", sun)
    bpy.context.collection.objects.link(so)
    so.rotation_euler = (math.radians(52), 0, math.radians(-42))
    add_area_light("FillQ", (1.6, -0.5, 2.0), (0, 1.6, 1.2), 20.0, 2.5, (0.85, 0.9, 1.0))
    scene.view_settings.exposure = -0.35
    scene.render.filepath = os.path.join(OUT_RAW, "quote-bg.png")
    bpy.ops.render.render(write_still=True)

    # Process studio (1080x1350)
    clear_scene()
    scene = setup_cycles(samples=56, width=1080, height=1350)
    set_world_sky(is_night=False, day_strength=0.8)
    oak = make_material("OakDesk", (0.24, 0.155, 0.095, 1.0), roughness=0.42, noise_scale=12.0, bump_strength=0.04, color_var=0.03, wood_stretch=8.0)
    paper = make_material("Paper", (0.91, 0.89, 0.84, 1.0), roughness=0.88, noise_scale=30.0)
    ink = make_material("Ink", (0.09, 0.14, 0.23, 1.0), roughness=0.6)
    alum = make_material("Alum", (0.68, 0.69, 0.71, 1.0), roughness=0.25, metallic=0.9)
    dark = make_material("Dark", (0.04, 0.04, 0.05, 1.0), roughness=0.25)
    brass = make_material("Brass", (0.76, 0.58, 0.32, 1.0), roughness=0.28, metallic=0.92)
    plaster_w = make_material("Wall", (0.18, 0.17, 0.16, 1.0), roughness=0.85, noise_scale=14.0, bump_strength=0.04)

    add_box("Desk", (0, 0, -0.05), (4.0, 4.0, 0.1), mat=oak)
    add_box("Wall", (0, 0.95, 0.6), (4.0, 0.2, 2.5), mat=plaster_w)
    add_box("Pad", (-0.26, -0.04, 0.01), (0.24, 0.32, 0.018), rot=(0, 0, math.radians(-11)), mat=paper, bevel=0.002)
    for k in range(5):
        add_box(f"Line_{k}", (-0.26, -0.10 + k * 0.045, 0.020), (0.16, 0.004, 0.001), rot=(0, 0, math.radians(-11)), mat=ink)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.006, depth=0.16, location=(-0.10, -0.14, 0.025), rotation=(math.radians(90), 0, math.radians(28)))
    bpy.context.active_object.data.materials.append(brass)
    build_laptop((0.14, 0.08, 0.0), math.radians(16), "the-ark-music-shillong.webp", alum, dark, emission_strength=1.2)

    add_camera((0.0, -0.82, 0.44), (0.02, 0.06, 0.10), lens=38.0)
    add_area_light("KeyP", (-0.9, -0.4, 1.2), (0.05, 0.05, 0.05), 44.0, 1.1, (1.0, 0.94, 0.86))
    add_area_light("FillP", (0.9, -0.6, 0.9), (0, 0, 0.05), 14.0, 1.5, (0.82, 0.9, 1.0))
    scene.view_settings.exposure = -0.1
    scene.render.filepath = os.path.join(OUT_RAW, "process-studio.png")
    bpy.ops.render.render(write_still=True)


def render_khasi_hills_and_clouds():
    clear_scene()
    scene = setup_cycles(samples=56, width=1440, height=1260)
    set_world_sky(is_night=False, day_strength=1.05)

    pine1 = make_material("Khasi1", (0.04, 0.08, 0.055, 1.0), roughness=0.92, noise_scale=10.0, bump_strength=0.28, color_var=0.02)
    pine2 = make_material("Khasi2", (0.065, 0.11, 0.10, 1.0), roughness=0.94, noise_scale=7.0, bump_strength=0.18, color_var=0.02)
    pine3 = make_material("Khasi3", (0.12, 0.19, 0.22, 1.0), roughness=0.96, noise_scale=5.0, bump_strength=0.10)
    pine4 = make_material("Khasi4", (0.22, 0.31, 0.37, 1.0), roughness=0.98)

    build_terrain_ridge("K1", 6.0, 48.0, 14.0, -1.2, 2.6, 0.4, pine1)
    build_terrain_ridge("K2", 18.0, 82.0, 22.0, -0.3, 4.2, 1.9, pine2)
    build_terrain_ridge("K3", 36.0, 130.0, 28.0, 0.7, 6.0, 3.2, pine3)
    build_terrain_ridge("K4", 62.0, 190.0, 36.0, 1.8, 7.8, 5.0, pine4)

    add_camera((0, -2.0, 2.2), (0, 24.0, 1.8), lens=26.0)
    sun = bpy.data.lights.new("SunH", type="SUN")
    sun.energy = 3.2
    sun.angle = math.radians(3.0)
    sun.color = (1.0, 0.92, 0.80)
    so = bpy.data.objects.new("SunH", sun)
    bpy.context.collection.objects.link(so)
    so.rotation_euler = (math.radians(66), 0, math.radians(-30))
    scene.view_settings.exposure = 0.05
    scene.render.filepath = os.path.join(OUT_RAW, "khasi-hills.png")
    bpy.ops.render.render(write_still=True)

    # 3 bright sunlit wispy cloud PNGs (RGBA)
    for idx, (seed, puff_count) in enumerate([(11, 9), (29, 11), (47, 8)], start=1):
        clear_scene()
        scene = setup_cycles(samples=40, width=1200, height=620, transparent=True)
        vol_mat = bpy.data.materials.new(f"CloudVol_{idx}")
        nt = vol_mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        pv = nt.nodes.new("ShaderNodeVolumePrincipled")
        pv.inputs["Color"].default_value = (1.0, 0.99, 0.98, 1.0)
        pv.inputs["Emission Color"].default_value = (0.96, 0.97, 0.99, 1.0)
        pv.inputs["Emission Strength"].default_value = 0.25
        pv.inputs["Anisotropy"].default_value = 0.55

        tc = nt.nodes.new("ShaderNodeTexCoord")
        grad = nt.nodes.new("ShaderNodeTexGradient")
        grad.gradient_type = "QUADRATIC_SPHERE"
        nt.links.new(tc.outputs["Object"], grad.inputs["Vector"])

        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 2.4 + idx * 0.35
        noise.inputs["Detail"].default_value = 6.0
        noise.inputs["Roughness"].default_value = 0.65
        nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

        mult = nt.nodes.new("ShaderNodeMath")
        mult.operation = "MULTIPLY"
        nt.links.new(grad.outputs["Fac"], mult.inputs[0])
        nt.links.new(noise.outputs["Fac"], mult.inputs[1])

        gain = nt.nodes.new("ShaderNodeMath")
        gain.operation = "MULTIPLY"
        gain.inputs[1].default_value = 1.65
        nt.links.new(mult.outputs["Value"], gain.inputs[0])
        nt.links.new(gain.outputs["Value"], pv.inputs["Density"])
        nt.links.new(pv.outputs["Volume"], out.inputs["Volume"])

        for k in range(puff_count):
            ang = (k / puff_count) * math.pi * 2 + seed
            px = (k - puff_count / 2.0) * 0.58
            pz = math.sin(ang) * 0.22
            sx = 1.45 + (k % 3) * 0.3
            sy = 0.95
            sz = 0.55 + ((k + 1) % 2) * 0.2
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1.0, location=(px, 0, pz))
            ob = bpy.context.active_object
            ob.scale = (sx, sy, sz)
            bpy.ops.object.transform_apply(scale=True)
            ob.data.materials.append(vol_mat)

        add_camera((0, -8.5, 0.15), (0, 0, 0.04), lens=32.0)
        sun = bpy.data.lights.new("CloudSun", type="SUN")
        sun.energy = 6.0
        sun.color = (1.0, 0.98, 0.96)
        so = bpy.data.objects.new("CloudSun", sun)
        bpy.context.collection.objects.link(so)
        so.rotation_euler = (math.radians(38), 0, math.radians(-25))
        add_area_light("CloudFill", (0, -5, 3), (0, 0, 0), 140.0, 8.0, (0.95, 0.97, 1.0))
        scene.view_settings.exposure = 0.45
        scene.render.filepath = os.path.join(OUT_RAW, f"cloud-{idx}.png")
        bpy.ops.render.render(write_still=True)


def render_categories():
    cats = [
        ("cat-store", "ri-and-last.webp", (0.16, 0.13, 0.12, 1), (0.85, 0.76, 0.66, 1), "monitor"),
        ("cat-food", "robert-junior-patisserie.webp", (0.20, 0.10, 0.14, 1), (0.95, 0.78, 0.80, 1), "laptop"),
        ("cat-brand", "artha-equities.webp", (0.09, 0.12, 0.18, 1), (0.75, 0.84, 0.94, 1), "monitor"),
        ("cat-learn", "the-ark-music-shillong.webp", (0.14, 0.13, 0.11, 1), (0.98, 0.88, 0.74, 1), "laptop"),
        ("cat-portfolio", "kiki-garod-portfolio.webp", (0.08, 0.08, 0.09, 1), (0.92, 0.92, 0.95, 1), "monitor"),
        ("cat-app", "aliquot-lab-manager.webp", (0.10, 0.14, 0.18, 1), (0.72, 0.85, 0.96, 1), "phone_pair"),
    ]
    for slug, img_file, wall_col, light_col, mode in cats:
        clear_scene()
        scene = setup_cycles(samples=52, width=1440, height=1120)
        set_world_sky(is_night=True)
        wall_m = make_material("CatWall", wall_col, roughness=0.78, noise_scale=15.0, bump_strength=0.05, color_var=0.03)
        desk_m = make_material("CatDesk", (0.11, 0.08, 0.06, 1), roughness=0.4, noise_scale=12.0, bump_strength=0.03, wood_stretch=6.0)
        alum = make_material("Alum", (0.65, 0.66, 0.68, 1), roughness=0.25, metallic=0.88)
        dark = make_material("Dark", (0.03, 0.03, 0.04, 1), roughness=0.25)
        stone = make_material("Stone", (0.42, 0.39, 0.35, 1), roughness=0.55)

        add_box("Floor", (0, 0, -0.05), (12.0, 12.0, 0.1), mat=desk_m)
        add_box("Wall", (0, 1.35, 1.5), (14.0, 0.2, 8.0), mat=wall_m)
        add_box("CeilingC", (0, 0.5, 4.8), (14.0, 8.0, 0.2), mat=wall_m)
        add_box("Plinth", (0, 0.35, 0.25), (2.4, 0.95, 0.5), mat=desk_m, bevel=0.008)

        if mode == "monitor":
            build_monitor((0.18, 0.42, 0.50), math.radians(12), 0.86, 0.52, img_file, alum, dark, emission_strength=1.2)
            add_box("SlateTray", (-0.62, 0.36, 0.515), (0.28, 0.22, 0.025), rot=(0, 0, math.radians(-8)), mat=stone, bevel=0.004)
        elif mode == "laptop":
            build_laptop((0.14, 0.30, 0.50), math.radians(16), img_file, alum, dark, emission_strength=1.2)
            add_box("ArtBook", (-0.48, 0.34, 0.516), (0.24, 0.30, 0.028), rot=(0, 0, math.radians(10)), mat=stone, bevel=0.004)
        else:
            build_monitor((0.26, 0.46, 0.50), math.radians(12), 0.72, 0.44, img_file, alum, dark, emission_strength=1.2)
            build_phone((-0.34, 0.22, 0.625), (math.radians(10), 0, math.radians(-12)), img_file, alum, dark, emission_strength=1.2, stand_z=0.50)

        add_camera((0.0, -1.15, 0.96), (0.05, 0.42, 0.78), lens=36.0)
        add_area_light("Key", (-1.1, -0.4, 1.8), (0.1, 0.4, 0.75), 42.0, 1.4, light_col)
        add_area_light("Rim", (1.2, 0.8, 1.7), (0.1, 0.4, 0.75), 24.0, 1.2, (0.85, 0.92, 1.0))
        scene.view_settings.exposure = -0.35
        scene.render.filepath = os.path.join(OUT_RAW, f"{slug}.png")
        bpy.ops.render.render(write_still=True)


def render_arch_craft_closing():
    for name, w, h, img_file, rot_z in [
        ("arch-showcase-1", 1080, 1440, "dream-craft.webp", 12),
        ("arch-showcase-2", 1080, 1350, "meghalaya-mun.webp", -12),
    ]:
        clear_scene()
        scene = setup_cycles(samples=52, width=w, height=h)
        set_world_sky(is_night=False, day_strength=0.7)
        plaster = make_material("Plaster", (0.74, 0.71, 0.66, 1), roughness=0.82, noise_scale=18.0, bump_strength=0.05)
        oak = make_material("Oak", (0.26, 0.18, 0.12, 1), roughness=0.42, noise_scale=12.0, wood_stretch=6.0)
        alum = make_material("Alum", (0.68, 0.69, 0.71, 1), roughness=0.25, metallic=0.88)
        dark = make_material("Dark", (0.04, 0.04, 0.05, 1), roughness=0.25)
        add_box("Wall", (0, 1.2, 1.2), (5.0, 0.2, 4.0), mat=plaster)
        add_box("Table", (0, 0.2, 0.0), (2.2, 1.0, 0.08), mat=oak, bevel=0.008)
        build_monitor((0.0, 0.30, 0.04), math.radians(rot_z), 0.76, 0.48, img_file, alum, dark, emission_strength=1.15)
        add_camera((0, -1.05, 0.56), (0, 0.3, 0.36), lens=42.0)
        add_area_light("Sun", (-1.0, -0.5, 1.4), (0, 0.3, 0.35), 48.0, 1.3, (1.0, 0.94, 0.85))
        scene.view_settings.exposure = -0.1
        scene.render.filepath = os.path.join(OUT_RAW, f"{name}.png")
        bpy.ops.render.render(write_still=True)

    # Craftsmanship Two-Window Zoom: craft-laptop, craft-phone, craft-full
    clear_scene()
    scene = setup_cycles(samples=56, width=1440, height=1080)
    set_world_sky(is_night=True)
    walnut = make_material("Walnut", (0.14, 0.095, 0.065, 1.0), roughness=0.38, noise_scale=12.0, bump_strength=0.03, wood_stretch=6.0)
    plaster = make_material("PlasterDark", (0.12, 0.14, 0.19, 1.0), roughness=0.82, noise_scale=16.0, bump_strength=0.05)
    alum = make_material("Alum", (0.68, 0.69, 0.72, 1.0), roughness=0.24, metallic=0.9)
    brass = make_material("Brass", (0.76, 0.58, 0.32, 1.0), roughness=0.26, metallic=0.92)
    dark = make_material("Dark", (0.03, 0.035, 0.045, 1.0), roughness=0.22)

    add_box("Wall", (0, 1.1, 0.9), (6.0, 0.2, 4.0), mat=plaster)
    add_box("Desk", (0, 0.25, 0.0), (3.0, 1.1, 0.06), mat=walnut, bevel=0.008)
    build_laptop((-0.24, 0.26, 0.03), math.radians(-8), "ri-and-last.webp", alum, dark, emission_strength=1.2)
    build_phone((0.26, 0.14, 0.155), (math.radians(10), 0, math.radians(10)), "ri-and-last-m.webp", brass, dark, emission_strength=1.2, stand_z=0.03)
    cam = add_camera((0.0, -0.88, 0.36), (0.0, 0.22, 0.16), lens=36.0)
    add_area_light("KeyC", (-1.1, -0.4, 1.2), (0, 0.2, 0.15), 42.0, 1.3, (1.0, 0.92, 0.82))
    add_area_light("RimC", (1.2, 0.6, 1.1), (0, 0.2, 0.15), 22.0, 1.2, (0.74, 0.86, 1.0))
    scene.view_settings.exposure = -0.15
    scene.render.filepath = os.path.join(OUT_RAW, "craft-full.png")
    bpy.ops.render.render(write_still=True)

    cam.data.lens = 50.0
    cam.location = Vector((-0.24, -0.62, 0.24))
    cam.rotation_euler = (Vector((-0.24, 0.26, 0.14)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(OUT_RAW, "craft-laptop.png")
    bpy.ops.render.render(write_still=True)

    cam.location = Vector((0.26, -0.48, 0.20))
    cam.rotation_euler = (Vector((0.26, 0.14, 0.14)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(OUT_RAW, "craft-phone.png")
    bpy.ops.render.render(write_still=True)

    # Portrait mobile Craftsmanship pass framing BOTH laptop and docked phone together
    scene.render.resolution_x = 780
    scene.render.resolution_y = 1040
    cam.data.lens = 22.0
    cam.location = Vector((0.0, -1.18, 0.34))
    cam.rotation_euler = (Vector((0.02, 0.22, 0.14)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(OUT_RAW, "craft-full-m.png")
    bpy.ops.render.render(write_still=True)

    # Closing studio veranda at twilight (1440x1800)
    clear_scene()
    scene = setup_cycles(samples=64, width=1440, height=1800)
    set_world_sky(is_night=True)
    plaster_d = make_material("PlasterTw", (0.20, 0.15, 0.17, 1.0), roughness=0.84, noise_scale=15.0, bump_strength=0.05)
    oak_d = make_material("OakTw", (0.14, 0.095, 0.070, 1.0), roughness=0.45, wood_stretch=6.0)
    stone_tw = make_material("StoneTw", (0.48, 0.44, 0.39, 1.0), roughness=0.45, noise_scale=22.0, bump_strength=0.04)
    hill_tw = make_material("HillTw", (0.045, 0.065, 0.095, 1.0), roughness=0.95)
    brass_tw = make_material("BrassTw", (0.78, 0.58, 0.32, 1.0), roughness=0.28, metallic=0.9)
    cer_tw = make_material("CerTw", (0.86, 0.83, 0.78, 1.0), roughness=0.28)
    em_valley = make_material("ValTw", (1.0, 0.76, 0.44, 1.0), emission=(1.0, 0.70, 0.32, 1.0), emission_strength=8.0)

    add_box("Floor", (0, 0, -0.05), (8.0, 6.0, 0.1), mat=oak_d)
    add_arch_wall("VerandaArch", width=8.0, height=6.0, depth=0.35, arch_w=3.4, arch_h=4.6, loc=(0, 2.2, 0), mat=plaster_d)
    build_terrain_ridge("ClosingHill", 12.0, 60.0, 22.0, -1.8, 3.8, 2.2, hill_tw)
    for k in range(18):
        add_box(f"CL_{k}", (-3.4 + k * 0.40, 10.8 + (k % 3) * 1.1, -0.35 + math.sin(k) * 0.2), (0.05, 0.05, 0.04), mat=em_valley)

    add_box("TablePedestal", (0, 1.0, 0.38), (1.36, 0.70, 0.76), mat=oak_d, bevel=0.01)
    add_box("TableSlab", (0, 1.0, 0.79), (1.52, 0.80, 0.055), mat=stone_tw, bevel=0.01)
    add_box("StudioBook", (-0.30, 0.92, 0.835), (0.28, 0.36, 0.036), rot=(0, 0, math.radians(-14)), mat=cer_tw, bevel=0.004)
    build_vase((-0.02, 0.86, 0.818), radius=0.042, height=0.10, mat=cer_tw)
    add_box("LampBaseC", (0.42, 0.94, 0.828), (0.16, 0.16, 0.022), mat=brass_tw, bevel=0.005)
    add_box("LampStemC", (0.42, 0.96, 1.03), (0.018, 0.018, 0.40), mat=brass_tw)
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.15, radius2=0.05, depth=0.15, location=(0.38, 0.92, 1.24), rotation=(math.radians(12), math.radians(-10), 0))
    bpy.context.active_object.data.materials.append(brass_tw)

    add_camera((0.0, -2.2, 1.45), (0.0, 1.8, 1.55), lens=26.0)
    add_area_light("WarmWash", (-1.5, -0.2, 2.2), (0, 1.0, 0.9), 55.0, 2.0, (1.0, 0.74, 0.46))
    add_area_light("LampSpot", (0.36, 0.88, 1.18), (0.05, 0.95, 0.82), 38.0, 0.35, (1.0, 0.68, 0.36))
    add_area_light("SkyRim", (0.0, 5.0, 4.0), (0, 1.5, 1.5), 24.0, 4.0, (0.48, 0.62, 0.94))
    scene.view_settings.exposure = 0.15
    scene.render.filepath = os.path.join(OUT_RAW, "closing-studio.png")
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    mode = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "all"
    if mode in ("all", "hero"):
        render_hero_studio()
    if mode in ("all", "quote"):
        render_quote_and_process()
    if mode in ("all", "hills"):
        render_khasi_hills_and_clouds()
    if mode in ("all", "cats"):
        render_categories()
    if mode in ("all", "craft"):
        render_arch_craft_closing()
    print("DONE render_scenes:", mode)
