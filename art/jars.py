"""Twelve pickle jars, one per month, and eight more (13 to 20) for food cooked all year. Run headless:
blender -b -P art/jars.py -- --months 1,5 --samples 96 --size 640
blender -b -P art/jars.py -- --shelf --samples 96
blender -b -P art/jars.py -- --clip lift --samples 24     the film's jar, frame by frame (lift or shut)
"""
import argparse, math, random, sys
from pathlib import Path
import bpy
from mathutils import Euler, Vector

ap = argparse.ArgumentParser()
ap.add_argument("--months", default="1,2,3,4,5,6,7,8,9,10,11,12")
ap.add_argument("--samples", type=int, default=96)
ap.add_argument("--size", type=int, default=640)
ap.add_argument("--shelf", action="store_true")
ap.add_argument("--open-only", action="store_true")
ap.add_argument("--clip", choices=("lift", "shut"))
ap.add_argument("--frames", default="")
a = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
OUT = Path(__file__).parent / "out"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
for kind in ("OPTIX", "CUDA", "HIP", "ONEAPI"):
    try:
        prefs.compute_device_type = kind
    except TypeError:
        continue
    prefs.get_devices()
    if any(d.type == kind for d in prefs.devices):
        for d in prefs.devices:
            d.use = d.type == kind
        scene.cycles.device = "GPU"
        print("device", kind)
        break
scene.cycles.samples = a.samples
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"

def rgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c], 1)

def mat(name, color, rough=.45, coat=0., bump=0., scale=8., sub=0., color2=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgb(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = .08
    b.inputs["Subsurface Weight"].default_value = sub
    b.inputs["Subsurface Radius"].default_value = (.12, .06, .03)
    if bump or color2:
        co = nt.nodes.new("ShaderNodeTexCoord")
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = 6
        nt.links.new(co.outputs["Object"], n.inputs["Vector"])
        if bump:
            bm = nt.nodes.new("ShaderNodeBump")
            bm.inputs["Strength"].default_value = bump
            bm.inputs["Distance"].default_value = .05
            nt.links.new(n.outputs["Fac"], bm.inputs["Height"])
            nt.links.new(bm.outputs["Normal"], b.inputs["Normal"])
        if color2:
            r = nt.nodes.new("ShaderNodeValToRGB")
            r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .42, .58
            r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = rgb(color), rgb(color2)
            nt.links.new(n.outputs["Fac"], r.inputs["Fac"])
            nt.links.new(r.outputs["Color"], b.inputs["Base Color"])
    return m

def glaze(name, dark, line):
    """Dipped glaze: dark above a wandering line, speckled cream below."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes.new, nt.links.new
    b = nt.nodes["Principled BSDF"]
    co, sep = N("ShaderNodeTexCoord"), N("ShaderNodeSeparateXYZ")
    L(co.outputs["Object"], sep.inputs[0])
    wob = N("ShaderNodeTexNoise"); wob.inputs["Scale"].default_value = 1.7; wob.inputs["Detail"].default_value = 1.5
    L(co.outputs["Object"], wob.inputs["Vector"])
    mul = N("ShaderNodeMath"); mul.operation = "MULTIPLY_ADD"; mul.inputs[1].default_value = .55; mul.inputs[2].default_value = -.27 - line
    L(wob.outputs["Fac"], mul.inputs[0])
    add = N("ShaderNodeMath"); add.operation = "ADD"
    L(sep.outputs["Z"], add.inputs[0]); L(mul.outputs[0], add.inputs[1])
    edge = N("ShaderNodeValToRGB")
    edge.color_ramp.elements[0].position, edge.color_ramp.elements[1].position = .0, .035
    L(add.outputs[0], edge.inputs["Fac"])
    sp = N("ShaderNodeTexNoise"); sp.inputs["Scale"].default_value = 38; sp.inputs["Detail"].default_value = 2
    L(co.outputs["Object"], sp.inputs["Vector"])
    cream = N("ShaderNodeValToRGB")
    cream.color_ramp.elements[0].position, cream.color_ramp.elements[1].position = .28, .36
    cream.color_ramp.elements[0].color, cream.color_ramp.elements[1].color = rgb("#A98D66"), rgb("#EFE6D2")
    L(sp.outputs["Fac"], cream.inputs["Fac"])
    dk = N("ShaderNodeValToRGB")
    dk.color_ramp.elements[0].position, dk.color_ramp.elements[1].position = .33, .72
    c = rgb(dark)
    dk.color_ramp.elements[0].color, dk.color_ramp.elements[1].color = (*[x * .55 for x in c[:3]], 1), (*[min(1, x * 1.25) for x in c[:3]], 1)
    n2 = N("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 11; n2.inputs["Detail"].default_value = 5
    L(co.outputs["Object"], n2.inputs["Vector"]); L(n2.outputs["Fac"], dk.inputs["Fac"])
    mix = N("ShaderNodeMix"); mix.data_type = "RGBA"
    L(edge.outputs["Color"], mix.inputs["Factor"]); L(cream.outputs["Color"], mix.inputs["A"]); L(dk.outputs["Color"], mix.inputs["B"])
    L(mix.outputs["Result"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = .28
    b.inputs["Coat Weight"].default_value = .7
    b.inputs["Coat Roughness"].default_value = .06
    bp = N("ShaderNodeBump"); bp.inputs["Strength"].default_value = .22; bp.inputs["Distance"].default_value = .03
    L(add.outputs[0], bp.inputs["Height"]); L(bp.outputs["Normal"], b.inputs["Normal"])
    return m

def lathe(name, pts, m, seg=96):
    v = [(r * math.cos(2 * math.pi * j / seg), r * math.sin(2 * math.pi * j / seg), z) for r, z in pts for j in range(seg)]
    f = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(len(pts) - 1) for j in range(seg)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f)
    me.polygons.foreach_set("use_smooth", [True] * len(f))
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    me.materials.append(m)
    s = o.modifiers.new("s", "SUBSURF"); s.levels = 1; s.render_levels = 2
    return o

BODY = [(.001, 0), (.6, 0), (.66, .03), (.7, .1), (.86, .45), (.96, .85), (.95, 1.2), (.84, 1.48), (.72, 1.6), (.7, 1.7), (.76, 1.77), (.78, 1.82), (.74, 1.86), (.68, 1.84), (.64, 1.7), (.66, 1.55), (.8, 1.35), (.8, .5), (.001, .4)]
LID = [(.001, .46), (.1, .46), (.16, .42), (.17, .35), (.12, .29), (.1, .25), (.2, .22), (.45, .17), (.66, .08), (.78, .0), (.79, -.05), (.74, -.06), (.6, -.03), (.001, -.02)]

def link(o, m=None):
    if o.name not in scene.collection.objects:
        scene.collection.objects.link(o)
    if m:
        o.data.materials.clear(); o.data.materials.append(m)
    return o

def shape(kind, m):
    if kind in ("cube", "brick"):
        bpy.ops.mesh.primitive_cube_add(size=1)
        o = bpy.context.object
        bv = o.modifiers.new("b", "BEVEL"); bv.width = .16; bv.segments = 3
        if kind == "brick": o.scale = (1.3, .9, .45)
    elif kind in ("disc", "chip"):
        bpy.ops.mesh.primitive_cylinder_add(radius=.5, depth=.2 if kind == "disc" else .05, vertices=40)
        o = bpy.context.object
        bv = o.modifiers.new("b", "BEVEL"); bv.width = .07 if kind == "disc" else .015; bv.segments = 3
        if kind == "chip":
            sd = o.modifiers.new("d", "SIMPLE_DEFORM"); sd.deform_method = "BEND"; sd.angle = .5; sd.deform_axis = "X"
    elif kind == "chilli":
        cu = bpy.data.curves.new("ch", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = .13; cu.bevel_resolution = 5
        sp = cu.splines.new("BEZIER"); sp.bezier_points.add(2)
        for p, co, r in zip(sp.bezier_points, [(-.8, 0, 0), (0, .16, .05), (.85, -.12, 0)], [.8, 1.05, .06]):
            p.co, p.radius, p.handle_left_type, p.handle_right_type = co, r, "AUTO", "AUTO"
        o = bpy.data.objects.new("ch", cu); link(o)
        bpy.context.view_layer.objects.active = o; o.select_set(True)
        bpy.ops.object.convert(target="MESH"); o = bpy.context.object
    elif kind == "shred":
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.5, segments=12, ring_count=8); o = bpy.context.object; o.scale = (1.7, .3, .26)
    else:
        bpy.ops.mesh.primitive_ico_sphere_add(radius=.5, subdivisions=4); o = bpy.context.object
        if kind == "mango": o.scale = (1.25, .95, .85)
        if kind in ("lump", "puff", "slice"):
            t = bpy.data.textures.new("t", "CLOUDS"); t.noise_scale = {"lump": .45, "puff": .3, "slice": .5}[kind]
            d = o.modifiers.new("d", "DISPLACE"); d.texture = t; d.strength = {"lump": .45, "puff": .55, "slice": .6}[kind]
            if kind == "slice": o.scale = (1.1, .8, .28)
    bpy.ops.object.select_all(action="DESELECT")
    for md in list(o.modifiers):
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=md.name)
    o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
    o.data.materials.clear(); o.data.materials.append(m)
    me = o.data
    bpy.data.objects.remove(o)
    return me

def heap(parent, layers, base, rng, rim=.6, level=1.66, dome=.42):
    o = lathe("base", [(.001, level + dome * .72), (rim * .45, level + dome * .58), (rim * .8, level + dome * .28), (rim + .05, level - .12)], base, 48)
    o.parent = parent
    for me, n, s, flat in layers:
        for i in range(n):
            r = rim * math.sqrt((i + .5) / n) * .86
            t = i * 2.39996 + rng.random() * .5
            z = level + dome * (1 - (r / rim) ** 2) * .85 + rng.uniform(-.02, .06)
            p = bpy.data.objects.new("p", me); scene.collection.objects.link(p)
            k = s * rng.uniform(.85, 1.15)
            p.scale = (k, k, k); p.location = (r * math.cos(t), r * math.sin(t), z)
            tilt = flat * math.pi
            p.rotation_euler = Euler((rng.uniform(-tilt, tilt), rng.uniform(-tilt, tilt), rng.uniform(0, 6.28)))
            p.parent = parent

def filling(month, parent):
    rng = random.Random(month)
    M, S = mat, shape
    if month == 1:   # ariselu
        d = M("ari", "#9A4F16", .38, .3, .5, 14, 0, "#B86A22"); w = M("til", "#EAD9B0", .5)
        heap(parent, [(S("disc", d), 22, .5, .22), (S("ball", w), 150, .03, 1)], d, rng)
    elif month == 2:  # nolen gur
        g = M("gur", "#5A2408", .16, .8, .25, 5, .15, "#7A3A10")
        heap(parent, [(S("lump", g), 24, .4, 1)], g, rng)
    elif month == 3:  # byadagi chilli
        c = M("mir", "#8E0F12", .3, .5, .7, 9, 0, "#5E0A10")
        heap(parent, [(S("chilli", c), 60, .42, .16)], c, rng)
    elif month == 4:  # kokum
        k = M("kok", "#3E0D24", .3, .5, .6, 7, .1, "#5E1532")
        heap(parent, [(S("slice", k), 60, .34, .4)], k, rng)
    elif month == 5:  # avakaya
        m1 = M("mng", "#D9711A", .22, .7, .3, 6, .15, "#C2440F"); m2 = M("skin", "#6E8A24", .25, .6, .3, 6, .1, "#A06A18"); s = M("rai", "#2A140C", .4); oil = M("oil", "#8F240A", .12, .9)
        heap(parent, [(S("cube", m1), 40, .26, 1), (S("cube", m2), 14, .25, 1), (S("ball", s), 150, .034, 1)], oil, rng)
    elif month == 6:  # alphonso
        m1 = M("aam", "#F0A012", .34, .25, .06, 5, .1, "#E87A10")
        heap(parent, [(S("mango", m1), 7, .56, .25)], m1, rng, dome=.36)
    elif month == 7:  # gongura
        g = M("gon", "#3D4A14", .25, .7, .7, 9, .05, "#5A3A12"); c = M("mir", "#A01512", .28, .6)
        heap(parent, [(S("lump", g), 40, .27, 1), (S("chilli", c), 7, .3, .12)], g, rng)
    elif month == 8:  # makhana
        p = M("mak", "#F3EBDA", .7, 0, .5, 12, .2, "#E2D0B0")
        heap(parent, [(S("puff", p), 52, .27, 1)], p, rng, dome=.5)
    elif month == 9:  # banana chips
        c = M("chi", "#EDB21C", .35, .3, .25, 9, .1, "#F2C64A")
        heap(parent, [(S("chip", c), 66, .42, .3)], c, rng, dome=.48)
    elif month == 10:  # thekua
        t = M("the", "#8A4A18", .45, .15, .8, 16, 0, "#A8621F")
        heap(parent, [(S("disc", t), 26, .42, .3)], t, rng)
    elif month == 11:  # til ladoo
        t = M("lad", "#D8B476", .5, .15, 1., 26, .05, "#B98845")
        heap(parent, [(S("ball", t), 16, .37, 1)], t, rng, dome=.46)
    elif month == 13:  # pootharekulu
        w = M("rek", "#F6F0E2", .55, 0, .5, 16, .25, "#E9DCC0"); g = M("bel", "#A8682A", .5)
        heap(parent, [(S("brick", w), 20, .34, .35), (S("ball", g), 40, .03, 1)], w, rng, dome=.46)
    elif month == 14:  # palkova
        k = M("kov", "#E9CFA0", .5, .2, .9, 14, .2, "#C99B5E")
        heap(parent, [(S("lump", k), 46, .27, 1)], k, rng)
    elif month == 15:  # lakadong turmeric
        t = M("hal", "#E58A06", .95, 0, .5, 40, 0, "#D97703")
        heap(parent, [(S("ball", t), 420, .035, 1)], t, rng, dome=.5)
    elif month == 16:  # mysore pak
        m1 = M("pak", "#DFA33A", .6, .1, 1., 30, .05, "#C07F22")
        heap(parent, [(S("brick", m1), 22, .33, .5)], m1, rng, dome=.46)
    elif month == 17:  # kahwa
        l = M("tea", "#4B5A2A", .7, 0, .6, 18, 0, "#2F3A1A"); r = M("ros", "#A8415A", .7); sf = M("kes", "#C43A08", .5); b = M("alm", "#E8D3AC", .5)
        heap(parent, [(S("shred", l), 330, .13, .5), (S("slice", r), 16, .16, .5), (S("shred", sf), 34, .09, .4), (S("shred", b), 24, .12, .4)], l, rng)
    elif month == 18:  # filter coffee
        c = M("kap", "#3A1B0C", .35, .3, .4, 20, 0, "#26100A")
        heap(parent, [(S("mango", c), 210, .115, 1)], c, rng)
    elif month == 19:  # bhujia
        b = M("bhu", "#E0A024", .5, .15, .5, 20, 0, "#C9801A")
        heap(parent, [(S("shred", b), 620, .15, .5)], b, rng, dome=.5)
    elif month == 20:  # peda
        d = M("ped", "#B9773A", .6, .1, .7, 24, .05, "#8F5522"); s2 = M("sug", "#F4ECDC", .7)
        heap(parent, [(S("disc", d), 26, .36, .25), (S("ball", s2), 160, .018, 1)], d, rng)
    else:             # gajar halwa
        g = M("gaj", "#C93A0C", .25, .6, .3, 8, .2, "#E0561A"); b = M("bad", "#F2E2C0", .5); p = M("pis", "#7E9A3A", .5)
        heap(parent, [(S("shred", g), 330, .13, .5), (S("shred", b), 22, .1, .4), (S("shred", p), 18, .09, .4)], g, rng)

GLAZE = ["#8A4A14", "#3A1C0E", "#5C1012", "#3A1030", "#6A2C10", "#B8820C", "#24401C", "#1D3A58", "#76660F", "#54280F", "#9A641C", "#64140F",
         "#7D6A12", "#5A2A14", "#234A2C", "#8C5A10", "#1F4038", "#2E140C", "#A05A12", "#6B3A1A"]

def jar(month, opened, x=0., y=0., lid_off=True):
    e = bpy.data.objects.new("jar", None); scene.collection.objects.link(e)
    g = glaze(f"g{month}", GLAZE[month - 1], .92 + .1 * math.sin(month * 2.1))
    lathe("body", BODY, g).parent = e
    lg = mat(f"l{month}", GLAZE[month - 1], .26, .7, .15, 7)
    lid = lathe("lid", LID, lg); lid.parent = e
    if opened:
        filling(month, e)
        lid.hide_render = not lid_off
        lid.location = (1.06, -.64, .735); lid.rotation_euler = (math.radians(62), math.radians(8), math.radians(38))
    else:
        lid.location = (0, 0, 1.86)
    e.location = (x, y, 0); e.rotation_euler = (0, 0, month * 1.3 if not opened else 0)
    return e

def light(loc, power, size, color, aim=(0, 0, .9)):
    d = bpy.data.lights.new("a", "AREA"); d.energy, d.size, d.color = power, size, color
    o = bpy.data.objects.new("a", d); scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

def stage(width):
    w = bpy.data.worlds.new("w"); scene.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (.9, .93, 1, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .35
    light((-3.0, -2.6, 6.4), 480, 4.2, (1, .93, .82)); light((4.2, -2, 2.6), 90, 3, (.86, .92, 1)); light((1, 4.5, 3.6), 130, 3, (1, .9, .78))
    me = bpy.data.meshes.new("floor"); s = 30; me.from_pydata([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [], [(0, 1, 2, 3)])
    f = bpy.data.objects.new("floor", me); scene.collection.objects.link(f); f.is_shadow_catcher = True

def camera(loc, look, lens):
    c = bpy.data.cameras.new("c"); c.lens = lens
    o = bpy.data.objects.new("c", c); scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); scene.camera = o

def render(name, w, h):
    scene.render.resolution_x, scene.render.resolution_y = w, h
    scene.render.image_settings.file_format = "PNG"; scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = str(OUT / name); bpy.ops.render.render(write_still=True)

def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for col in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.textures, bpy.data.curves):
        for d in list(col): col.remove(d)

def ease(x):
    x = min(1, max(0, x))
    return x * x * (3 - 2 * x)

CLIPS = {"lift": 45, "shut": 24}
FALL = 9

def pose(clip, i, lid, food):
    """Lid height, tilt and the camera for one frame. The two clips meet: lift ends where shut starts."""
    if clip == "lift":
        p = ease(i / 40)
        up, turn = .42 + .86 * p, 0
        lean = math.radians(5 + 13 * p)
    else:
        up = 1.28 + .1 * math.sin(min(1, i / 4) * math.pi) if i < 4 else 1.28 * (1 - ((i - 4) / (FALL - 4)) ** 2)
        lean = math.radians(18) * min(1, up / 1.28)
        after = i - FALL
        if after >= 0:
            up = .1 * abs(math.sin(after * .75)) * math.exp(-after * .42)
            lean = math.radians(3) * math.exp(-after * .5) * math.cos(after * 1.3)
        p, turn = 1, ease((i - FALL) / 14)
    lid.location = (.1 * up, -.08 * up, 1.86 + up)
    lid.rotation_euler = (lean * .55, lean, .5 * p)
    squash = min(1, .5 + up * 3)
    food.scale.z, food.location.z = squash, 1.5 * (1 - squash)
    around, high = math.radians(-24 + 24 * p), 2.35 + 1.75 * p - .9 * turn
    c = scene.camera
    c.location = (6.4 * math.sin(around), -6.4 * math.cos(around), high)
    c.rotation_euler = (Vector((0, 0, 1.72)) - c.location).to_track_quat("-Z", "Y").to_euler()

if a.clip:
    scene.render.use_persistent_data = True
    stage(4)
    body = jar(12, False)
    lid = next(o for o in body.children if o.name.startswith("lid"))
    food = bpy.data.objects.new("food", None); scene.collection.objects.link(food); food.parent = body
    filling(12, food)
    camera((0, -6.4, 4), (0, 0, 1.72), 50)
    for i in map(int, a.frames.split(",")) if a.frames else range(CLIPS[a.clip]):
        if (OUT / a.clip / f"{i:04d}.png").exists() and not a.frames:
            continue
        pose(a.clip, i, lid, food)
        render(f"{a.clip}/{i:04d}.png", a.size, round(a.size * 1.25))
elif a.shelf:
    stage(20)
    for x in (-10, 10):
        light((x - 3, -2.6, 6.4), 480, 4.2, (1, .93, .82), (x, 0, .9))
    for m in range(1, 13):
        jar(m, m in (1, 3, 5, 8, 10, 12), (m - 6.5) * 2.2, .5 * (m % 2), lid_off=False)
    camera((0, -30, 8.4), (0, 0, 1.15), 38)
    render("shelf.png", 2400, 420)
else:
    for m in map(int, a.months.split(",")):
        for opened in ((True,) if a.open_only else (False, True)):
            clear(); stage(4); jar(m, opened)
            camera((.26, -9.2, 5.1), (.26, 0, 1.1), 112)
            render(f"{m:02d}-{'open' if opened else 'shut'}.png", a.size, a.size)
