# Xuất model xe của Unity sang GLB nhẹ cho landing (Blender 4+ / 5):
#   blender -b -P tools/vehicles-3d/build_glb.py -- <xe.fbx> <xe.materials.json> <out.glb> [max_texture=2048] [ratio=1.0]
# - Vật liệu dựng lại từ JSON do unity-materials.mjs trích (màu, texture màu + tiling, kim loại, độ bóng, trong suốt,
#   cắt alpha → alphaMode MASK, phát sáng).
# - Texture thu về tối đa max_texture px, lưu WebP; mesh nén Draco; ratio < 1 thì giảm tam giác (Decimate).
# - Đưa xe về gốc toạ độ: tâm đáy ở (0, 0, 0), đầu xe hướng +Z của glTF (cùng hướng trong Unity).
import json
import os
import re
import sys

import bpy

args = sys.argv[sys.argv.index("--") + 1:]
fbx_path, mat_json, out_path = args[0], args[1], args[2]
max_tex = int(args[3]) if len(args) > 3 else 2048
ratio = float(args[4]) if len(args) > 4 else 1.0

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=fbx_path)

with open(mat_json, encoding="utf-8") as f:
    data = json.load(f)
unity_mats = data["materials"]
remap = data["remap"]
json_dir = os.path.dirname(os.path.abspath(mat_json))


def find_unity_mat(name):
    base = re.sub(r"\.\d{3}$", "", name)  # Blender thêm .001 khi trùng tên
    if base in remap:
        return unity_mats.get(remap[base])
    if base in unity_mats:
        return unity_mats[base]
    for key, val in unity_mats.items():  # F16D: FBX "Body_Main" ↔ Unity "M_F16D_Body_Main"
        if key.endswith("_" + base):
            return val
    return None


loaded = {}


def load_image(path):
    if not path:
        return None
    full = path if os.path.isabs(path) else os.path.normpath(os.path.join(os.getcwd(), path))
    if not os.path.exists(full):
        print("THIẾU texture:", full)
        return None
    if full in loaded:
        return loaded[full]
    img = bpy.data.images.load(full)
    w, h = img.size
    scale = min(1.0, max_tex / max(w, h, 1))
    if scale < 1.0:
        img.scale(max(1, int(w * scale)), max(1, int(h * scale)))
    loaded[full] = img
    return img


missing = []
for mat in bpy.data.materials:
    um = find_unity_mat(mat.name)
    if um is None:
        missing.append(mat.name)
        continue
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    r, g, b, a = um["baseColor"]
    bsdf.inputs["Base Color"].default_value = (r, g, b, 1.0)
    bsdf.inputs["Metallic"].default_value = float(um["metallic"])
    bsdf.inputs["Roughness"].default_value = max(0.05, 1.0 - float(um["smoothness"]))
    img = load_image(um["baseMap"])
    if img is not None:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        sx, sy, ox, oy = um.get("baseMapST", [1, 1, 0, 0])
        if (sx, sy, ox, oy) != (1, 1, 0, 0):
            # tiling / offset của Unity → Mapping node, exporter ghi thành KHR_texture_transform
            uv = nt.nodes.new("ShaderNodeTexCoord")
            mapping = nt.nodes.new("ShaderNodeMapping")
            mapping.inputs["Scale"].default_value = (sx, sy, 1.0)
            mapping.inputs["Location"].default_value = (ox, oy, 0.0)
            nt.links.new(uv.outputs["UV"], mapping.inputs["Vector"])
            nt.links.new(mapping.outputs["Vector"], tex.inputs["Vector"])
        if um.get("alphaClip") and not um["transparent"]:
            # cắt alpha như Unity: alpha = 1 - (alpha texture < cutoff) — mẫu exporter glTF nhận ra là alphaMode MASK
            lt = nt.nodes.new("ShaderNodeMath")
            lt.operation = "LESS_THAN"
            nt.links.new(tex.outputs["Alpha"], lt.inputs[0])
            lt.inputs[1].default_value = float(um.get("cutoff", 0.5))
            inv = nt.nodes.new("ShaderNodeMath")
            inv.operation = "SUBTRACT"
            inv.inputs[0].default_value = 1.0
            nt.links.new(lt.outputs[0], inv.inputs[1])
            nt.links.new(inv.outputs[0], bsdf.inputs["Alpha"])
            mat.surface_render_method = "DITHERED"
        if (r, g, b) != (1, 1, 1):
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            mix.blend_type = "MULTIPLY"
            mix.inputs["Factor"].default_value = 1.0
            nt.links.new(tex.outputs["Color"], mix.inputs[6])
            mix.inputs[7].default_value = (r, g, b, 1.0)
            nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
        else:
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if um["transparent"]:
        bsdf.inputs["Alpha"].default_value = float(a)
        mat.surface_render_method = "BLENDED"
    if um["emission"]:
        er, eg, eb, _ = um["emission"]
        if er + eg + eb > 0.01:
            bsdf.inputs["Emission Color"].default_value = (er, eg, eb, 1.0)
            bsdf.inputs["Emission Strength"].default_value = 1.0

# Bỏ những thứ web không cần
for obj in list(bpy.data.objects):
    if obj.type in {"LIGHT", "CAMERA"}:
        bpy.data.objects.remove(obj, do_unlink=True)

meshes = [o for o in bpy.data.objects if o.type == "MESH"]
if ratio < 1.0:
    for o in meshes:
        tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
        if tris > 2000:  # chi tiết nhỏ giữ nguyên để khỏi vỡ hình
            mod = o.modifiers.new("Decimate", "DECIMATE")
            mod.ratio = ratio

# Đưa tâm đáy xe về gốc toạ độ (đơn vị mét như Unity)
deps = bpy.context.evaluated_depsgraph_get()
xs, ys, zs = [], [], []
for o in meshes:
    for corner in o.bound_box:
        wc = o.matrix_world @ __import__("mathutils").Vector(corner)
        xs.append(wc.x); ys.append(wc.y); zs.append(wc.z)
cx, cy, minz = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, min(zs)
roots = [o for o in bpy.data.objects if o.parent is None]
for o in roots:
    o.location.x -= cx
    o.location.y -= cy
    o.location.z -= minz

total = 0
for o in meshes:
    total += sum(len(p.vertices) - 2 for p in o.evaluated_get(deps).data.polygons)
print(f"Mesh: {len(meshes)}, tam giác ~{total}, vật liệu thiếu bảng Unity: {missing}")
print(f"Kích thước (m): {max(xs) - min(xs):.2f} x {max(ys) - min(ys):.2f} x {max(zs) - min(zs):.2f}")

bpy.ops.export_scene.gltf(
    filepath=out_path,
    export_format="GLB",
    export_apply=True,
    export_image_format="WEBP",
    export_image_quality=90,
    export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=7,
    # Lượng tử hoá cao hơn mặc định (14 / 10 / 12): bề mặt cong không gợn, chữ / logo trên texture không lệch UV
    export_draco_position_quantization=16,
    export_draco_normal_quantization=12,
    export_draco_texcoord_quantization=14,
    export_yup=True,
)
print("Đã xuất", out_path, os.path.getsize(out_path) // 1024, "KB")
