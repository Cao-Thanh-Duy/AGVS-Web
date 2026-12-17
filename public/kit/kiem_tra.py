# AGVS — kiểm tra model theo quy ước rồi xuất GLB để tải lên Portal.
#
# Trong Blender (4.4 trở lên):
#   1. Mở file .blend của bạn, sang tab Scripting.
#   2. Text → Open → chọn kiem_tra.py → Run Script.
#   3. Xem kết quả trong cửa sổ hiện ra và trong Text "AGVS_ket_qua".
#   Không có lỗi thì file <tên file>.glb nằm cạnh file .blend, đem tải lên Portal.
#
# Dòng lệnh: blender -b <file.blend> -P kiem_tra.py -- [--ra <file.glb>] [--khong-xuat]
#   Có lỗi thì thoát mã 1.
#
# Luật đọc GLB chép từ máy chủ (AGVS-Backend GlbReader, GlbReader.Parts): file qua đây là qua kiểm tra khi tải lên.
# Sửa luật ở máy chủ thì sửa cả file này.

import json
import os
import re
import struct
import sys
import tempfile

import bpy
from mathutils import Matrix, Quaternion, Vector

MAX_TRIANGLES = 400_000
MAX_TEXTURE = 2048
MAX_UPLOAD_MB = 50
MAX_NODES = 5_000
MAX_NAME = 120
MAX_DEPTH = 3
PREFIX = 'P_'
CODE = re.compile(r'^[a-z0-9_]{2,32}$')
KINDS = {
    'door': 'cửa', 'lever': 'cần, tay gạt', 'pin': 'chốt', 'light': 'đèn',
    'wheel': 'bánh xe', 'group': 'nhóm', 'static': 'cố định',
}
CLIP_KINDS = ('door', 'lever', 'pin')
SUPPORTED_REQUIRED = (
    'KHR_draco_mesh_compression', 'KHR_mesh_quantization', 'KHR_texture_transform',
    'KHR_lights_punctual', 'KHR_materials_unlit',
)


def short(s):
    s = str(s)
    return s if len(s) <= 40 else s[:40] + '…'


def num(n):
    return f'{n:,}'.replace(',', '.')


# ---------------------------------------------------------------- Phần 1: xem trong Blender (lỗi dễ sửa, chỉ đường cụ thể)

def all_fcurves(action):
    # Blender 4.4+ cất F-curve trong layer / strip / channelbag; bản cũ ở action.fcurves.
    if getattr(action, 'layers', None):
        return [fc for layer in action.layers for strip in layer.strips for bag in strip.channelbags for fc in bag.fcurves]
    return list(getattr(action, 'fcurves', []))


def check_blend(errors, warnings):
    objs = bpy.data.objects
    roots = [o for o in objs if o.parent is None and o.type != 'CAMERA' and o.type != 'LIGHT']
    def meta_of(o):
        m = o.get('agvs')
        return m.to_dict() if hasattr(m, 'to_dict') else m if isinstance(m, dict) else {}
    if not any(meta_of(o).get('format') == 1 for o in roots):
        warnings.append('Chưa có node gốc mang agvs = {"format": 1, "name": "<tên xe>"} (xem file mẫu, node BaggageCart)')

    for o in objs:
        if not o.name.startswith(PREFIX):
            continue
        meta = o.get('agvs')
        if meta is None:
            continue
        if isinstance(meta, str):
            errors.append(f'{short(o.name)}: thuộc tính agvs đang là chữ. Xoá đi, tạo lại kiểu Python: '
                          '{"name": "Cửa trái", "kind": "door"}')

    fps = bpy.context.scene.render.fps / bpy.context.scene.render.fps_base
    for action in bpy.data.actions:
        if action.users == 0:
            continue
        curves = all_fcurves(action)
        keys = [k for fc in curves for k in fc.keyframe_points]
        if not keys:
            continue
        first = min(k.co.x for k in keys)
        if abs(first) > 1e-4:
            errors.append(f'Clip "{short(action.name)}" có khoá đầu ở khung {first:g}, phải ở khung 0 (trạng thái 0)')
        if any(k.interpolation != 'LINEAR' for k in keys[:-1]):
            warnings.append(f'Clip "{short(action.name)}" chưa nội suy tuyến tính: chọn hết khoá trong Dope Sheet, phím T → Linear '
                            '(không sửa thì mức 50 % trên Portal lệch giữa hành trình)')
        last = max(k.co.x for k in keys)
        if last > first and (last - first) / fps > 10:
            warnings.append(f'Clip "{short(action.name)}" dài {(last - first) / fps:.1f} s, thường 1 s là đủ (thời lượng đặt lại trên Portal)')


# ---------------------------------------------------------------- Phần 2: xuất GLB đúng cài đặt quy ước

def export_glb(path):
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        export_extras=True,               # giữ Custom Properties (agvs)
        export_animations=True,
        export_animation_mode='ACTIONS',  # mỗi action một clip, tên = tên action
        export_force_sampling=False,      # giữ khoá tuyến tính, không lấy mẫu lại
        export_draco_mesh_compression_enable=True,
        export_apply=False,
        export_image_format='AUTO',       # PNG / JPEG, không WebP
    )


# ---------------------------------------------------------------- Phần 3: đọc GLB như máy chủ

def split_glb(data):
    if len(data) < 20:
        return None
    magic, version, length = struct.unpack_from('<III', data, 0)
    if magic != 0x46546C67 or version != 2 or length != len(data):
        return None
    js, bin_ = None, b''
    at = 12
    while at + 8 <= len(data):
        n, kind = struct.unpack_from('<II', data, at)
        at += 8
        if at + n > len(data):
            return None
        if kind == 0x4E4F534A and js is None:
            js = data[at:at + n]
        elif kind == 0x004E4942 and not bin_:
            bin_ = data[at:at + n]
        at += n
    return (js, bin_) if js else None


def image_size(b):
    if len(b) >= 24 and b[:8] == b'\x89PNG\r\n\x1a\n':
        return struct.unpack_from('>ii', b, 16)
    if len(b) < 4 or b[0] != 0xFF or b[1] != 0xD8:
        return None
    at = 2
    while at + 9 < len(b):
        if b[at] != 0xFF:
            return None
        marker = b[at + 1]
        if marker == 0xFF:
            at += 1
            continue
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            h, w = struct.unpack_from('>HH', b, at + 5)
            return w, h
        at += 2 + struct.unpack_from('>H', b, at + 2)[0]
    return None


def local_matrix(node):
    if 'matrix' in node:
        m = node['matrix']  # theo cột
        return Matrix([[m[0], m[4], m[8], m[12]], [m[1], m[5], m[9], m[13]], [m[2], m[6], m[10], m[14]], [m[3], m[7], m[11], m[15]]])
    t = node.get('translation', [0, 0, 0])
    r = node.get('rotation', [0, 0, 0, 1])
    s = node.get('scale', [1, 1, 1])
    return Matrix.LocRotScale(Vector(t), Quaternion((r[3], r[0], r[1], r[2])), Vector(s))


def read_glb(data, errors, warnings):
    """Trả danh sách bộ phận (dict) để in tóm tắt."""
    parts_out = []
    sp = split_glb(data)
    if not sp:
        errors.append('File không phải GLB 2.0')
        return parts_out, 0, 0
    js, bin_ = sp
    root = json.loads(js.decode('utf-8'))

    if not str(root.get('asset', {}).get('version', '')).startswith('2.'):
        errors.append('Chỉ nhận glTF phiên bản 2')
    used = set(root.get('extensionsUsed', []))
    if 'EXT_texture_webp' in used:
        errors.append('Ảnh trong model là WebP, bản mô phỏng không đọc được. Material → Images chọn Automatic (PNG / JPEG)')
    for name in root.get('extensionsRequired', []):
        if name != 'EXT_texture_webp' and name not in SUPPORTED_REQUIRED and not name.startswith('KHR_materials_'):
            errors.append(f'Model dùng phần mở rộng {name} mà bản mô phỏng không đọc được')
    if any('uri' in b for b in root.get('buffers', [])) or any('uri' in i for i in root.get('images', [])):
        errors.append('Model trỏ tới file bên ngoài. Xuất dạng glTF Binary (.glb)')

    views = root.get('bufferViews', [])
    for i, image in enumerate(root.get('images', [])):
        v = image.get('bufferView')
        if v is None or not 0 <= v < len(views):
            continue
        start = views[v].get('byteOffset', 0)
        size = image_size(bin_[start:start + views[v].get('byteLength', 0)])
        name = image.get('name') or f'#{i + 1}'
        if size is None:
            if image.get('mimeType') != 'image/webp' or not errors:
                errors.append(f'Ảnh {name} không phải PNG hoặc JPEG')
        elif size[0] > MAX_TEXTURE or size[1] > MAX_TEXTURE:
            errors.append(f'Ảnh {name} có kích thước {size[0]} × {size[1]}, tối đa {MAX_TEXTURE} × {MAX_TEXTURE} điểm ảnh '
                          '(Image → Resize, hoặc thu nhỏ ảnh gốc)')

    nodes = root.get('nodes', [])
    meshes = root.get('meshes', [])
    accessors = root.get('accessors', [])
    scenes = root.get('scenes', [])
    triangles = 0
    mesh_nodes = 0
    lo = Vector((float('inf'),) * 3)
    hi = Vector((float('-inf'),) * 3)
    if len(nodes) > MAX_NODES:
        errors.append(f'Model có {num(len(nodes))} mảnh, tối đa {num(MAX_NODES)}')
    elif not scenes:
        errors.append('Model không có cảnh (scene) nào')
    else:
        seen = set()
        names = set()
        stack = [(r, Matrix.Identity(4)) for r in reversed(scenes[root.get('scene', 0)].get('nodes', []))]
        while stack:
            index, parent_world = stack.pop()
            if index in seen:
                raise ValueError('Cây node sai')
            seen.add(index)
            node = nodes[index]
            name = node.get('name')
            if not name or not name.strip():
                errors.append(f'Có mảnh không tên (số {index}). Đặt tên cho mọi mảnh')
            elif len(name) > MAX_NAME or '/' in name:
                errors.append(f'Tên mảnh "{short(name)}" không hợp lệ: tối đa {MAX_NAME} ký tự, không có dấu /')
            elif name in names:
                errors.append(f'Trùng tên mảnh "{name}"')
            else:
                names.add(name)
            world = parent_world @ local_matrix(node)
            if 'mesh' in node:
                mesh_nodes += 1
                for prim in meshes[node['mesh']].get('primitives', []):
                    pos = accessors[prim['attributes']['POSITION']]
                    count = accessors[prim['indices']].get('count', 0) if 'indices' in prim else pos.get('count', 0)
                    mode = prim.get('mode', 4)
                    triangles += count // 3 if mode == 4 else max(0, count - 2) if mode in (5, 6) else 0
                    if 'min' in pos and 'max' in pos:
                        a, b = pos['min'], pos['max']
                        for c in range(8):
                            p = world @ Vector((b[0] if c & 1 else a[0], b[1] if c & 2 else a[1], b[2] if c & 4 else a[2]))
                            lo = Vector(map(min, lo, p))
                            hi = Vector(map(max, hi, p))
            for child in reversed(node.get('children', [])):
                stack.append((child, world))
            if len(errors) > 20:
                break

    clip_names = set()
    for anim in root.get('animations', []):
        name = anim.get('name')
        if not name or not name.strip() or len(name) > MAX_NAME:
            errors.append('Có animation không tên hoặc tên quá dài')
        elif name in clip_names:
            errors.append(f'Trùng tên animation "{name}"')
        else:
            clip_names.add(name)

    parts_out = read_parts(root, errors, warnings)

    if triangles == 0 and not errors:
        errors.append('Model không có hình khối nào')
    if triangles > MAX_TRIANGLES:
        errors.append(f'Model có {num(triangles)} tam giác, tối đa {num(MAX_TRIANGLES)}. Giảm lưới (modifier Decimate) rồi chạy lại')
    if mesh_nodes == 1:
        warnings.append('Model gộp thành một khối: chỉ xem được, không chia được bộ phận. Tách các mảnh (P → By Loose Parts) nếu cần bộ phận')
    if lo.x <= hi.x:
        size = max(hi[i] - lo[i] for i in range(3))
        if not errors and (size > 60 or size < 0.1):
            warnings.append(f'Cạnh dài nhất là {size:.3f} m, kiểm tra lại đơn vị (phải là mét, Scene → Units → Unit Scale 1)')
    return parts_out, triangles, len(clip_names)


def read_parts(root, errors, warnings):
    nodes = root.get('nodes', [])
    names = [n.get('name') or f'node {i}' for i, n in enumerate(nodes)]
    parent = {}
    for i, n in enumerate(nodes):
        for c in n.get('children', []):
            if 0 <= c < len(nodes):
                parent.setdefault(c, i)

    parts = {}
    codes = {}
    for i, n in enumerate(nodes):
        if not names[i].startswith(PREFIX):
            continue
        code = names[i][len(PREFIX):]
        extras = n.get('extras')
        meta = extras.get('agvs') if isinstance(extras, dict) else None
        meta = meta if isinstance(meta, dict) else {}
        if not CODE.match(code):
            errors.append(f'{short(names[i])}: mã chỉ gồm chữ thường không dấu, số, gạch dưới (2–32 ký tự)')
        if code in codes:
            errors.append(f'{short(names[i])}: trùng mã với một bộ phận khác')
        else:
            codes[code] = i
        name = meta.get('name').strip() if isinstance(meta.get('name'), str) else ''
        if not name:
            warnings.append(f'{short(names[i])}: chưa có tên (agvs.name), tạm dùng mã')
        kind = meta.get('kind') if isinstance(meta.get('kind'), str) else 'static'
        if kind not in KINDS:
            errors.append(f'{short(names[i])}: loại "{short(kind)}" không có trong danh sách ({", ".join(KINDS)})')
        axis = meta.get('axis') if isinstance(meta.get('axis'), str) else None
        parts[i] = {'code': code, 'name': name or code, 'kind': kind, 'axis': axis, 'parent': None,
                    'meshes': [], 'clip': None}
    if not parts:
        warnings.append('Model chưa có bộ phận nào (node P_<mã>): chỉ xem được, không có hoạt động')
        return []

    def nearest(i):
        guard = 0
        while i in parent and guard < MAX_NODES:
            i = parent[i]
            if i in parts:
                return parts[i]
            guard += 1
        return None

    def inside(node, part_node):
        for _ in range(MAX_NODES + 1):
            if node == part_node:
                return True
            if node not in parent:
                return False
            node = parent[node]
        return False

    for i, p in parts.items():
        p['parent'] = nearest(i)
    unassigned = []
    for i, n in enumerate(nodes):
        if 'mesh' not in n:
            continue
        owner = parts.get(i) or nearest(i)
        if owner is None:
            unassigned.append(names[i])
        else:
            owner['meshes'].append(names[i])
    if unassigned:
        more = '…' if len(unassigned) > 6 else ''
        warnings.append(f'{len(unassigned)} mảnh chưa thuộc bộ phận nào: {", ".join(short(x) for x in unassigned[:6])}{more}')
    for p in parts.values():
        depth, q = 1, p['parent']
        while q is not None and depth <= MAX_DEPTH:
            depth += 1
            q = q['parent']
        if depth > MAX_DEPTH:
            errors.append(f'P_{p["code"]}: cây bộ phận sâu quá {MAX_DEPTH} cấp')

    accessors = root.get('accessors', [])
    for anim in root.get('animations', []):
        clip = anim.get('name') or ''
        if clip not in codes:
            warnings.append(f'Clip "{short(clip)}" không trùng mã bộ phận nào nên bị bỏ qua (đặt tên action = mã, vd. cua_trai)')
            continue
        node = codes[clip]
        part = parts[node]
        if any(c.get('target', {}).get('node') is None or not inside(c['target']['node'], node) for c in anim.get('channels', [])):
            errors.append(f'Clip "{short(clip)}" làm động mảnh ngoài bộ phận {short(part["name"])}: chỉ đặt khoá trên P_{clip} '
                          'hoặc mảnh nằm dưới nó')
        inputs = [accessors[s['input']] for s in anim.get('samplers', [])]
        start = min((a.get('min', [0])[0] for a in inputs), default=0)
        end = max((a.get('max', [0])[0] for a in inputs), default=0)
        if start != 0:
            errors.append(f'Clip "{short(clip)}" phải bắt đầu ở giây 0 (đang {round(start, 3)})')
        if not end > 0:
            errors.append(f'Clip "{short(clip)}" không có độ dài (cần ít nhất 2 khoá: khung 0 và khung cuối)')
        part['clip'] = round(end, 3)
    for p in parts.values():
        if p['kind'] in CLIP_KINDS and p['clip'] is None:
            errors.append(f'{short(p["name"])}: loại {KINDS[p["kind"]]} cần clip "{p["code"]}" (action tên {p["code"]})')
        if p['kind'] == 'wheel' and p['axis'] not in ('x', 'y', 'z'):
            errors.append(f'{short(p["name"])}: bánh xe cần agvs.axis là "x", "y" hoặc "z"')
    return list(parts.values())


# ---------------------------------------------------------------- Chạy

def run(out_path=None, export=True):
    errors, warnings = [], []
    check_blend(errors, warnings)

    blend = bpy.data.filepath
    if out_path is None:
        out_path = os.path.splitext(blend)[0] + '.glb' if blend else os.path.join(tempfile.gettempdir(), 'agvs_model.glb')
    tmp = os.path.join(tempfile.gettempdir(), 'agvs_kiem_tra.glb')
    export_glb(tmp)
    with open(tmp, 'rb') as f:
        data = f.read()
    parts, triangles, clips = [], 0, 0
    try:
        parts, triangles, clips = read_glb(data, errors, warnings)
    except (ValueError, KeyError, IndexError, TypeError, struct.error):
        errors.append('File GLB xuất ra bị hỏng, xem lại cây node (có vòng tròn cha / con?)')
    if len(data) > MAX_UPLOAD_MB * 1024 * 1024:
        errors.append(f'File {len(data) / 1048576:.1f} MB, tối đa {MAX_UPLOAD_MB} MB: giảm lưới hoặc thu nhỏ ảnh')

    lines = ['AGVS — KIỂM TRA MODEL', f'File: {blend or "(chưa lưu)"}',
             f'{len(parts)} bộ phận · {clips} clip · {num(triangles)} tam giác · {len(data) / 1048576:.2f} MB', '']
    if errors:
        lines.append(f'LỖI ({len(errors)}) — sửa hết rồi chạy lại:')
        lines += [f'  ✗ {e}' for e in errors]
        lines.append('')
    if warnings:
        lines.append(f'Cảnh báo ({len(warnings)}) — vẫn tải lên được:')
        lines += [f'  ! {w}' for w in warnings]
        lines.append('')
    if parts:
        lines.append('Bộ phận:')

        def tree(parent, depth):
            for p in sorted((p for p in parts if p['parent'] is parent), key=lambda p: p['code']):
                extra = f' · clip {p["clip"]:g} s' if p['clip'] is not None else ''
                extra += f' · trục {p["axis"]}' if p['kind'] == 'wheel' and p['axis'] else ''
                lines.append(f'  {"   " * depth}P_{p["code"]} — {p["name"]} ({KINDS.get(p["kind"], p["kind"])}){extra} · {len(p["meshes"])} mảnh')
                if depth < 5:
                    tree(p, depth + 1)
        tree(None, 0)
        lines.append('')

    if errors:
        lines.append('KẾT QUẢ: CHƯA ĐẠT — chưa xuất file.')
    elif export:
        os.replace(tmp, out_path)
        lines.append(f'KẾT QUẢ: ĐẠT — đã xuất {out_path}. Tải file này lên Portal.')
    else:
        lines.append('KẾT QUẢ: ĐẠT.')
    if os.path.exists(tmp):
        os.remove(tmp)
    return not errors, '\n'.join(lines)


def show(text, ok):
    t = bpy.data.texts.get('AGVS_ket_qua') or bpy.data.texts.new('AGVS_ket_qua')
    t.clear()
    t.write(text)
    if bpy.app.background:
        return

    def draw(self, _context):
        for line in text.splitlines()[:40]:
            self.layout.label(text=line)
    bpy.context.window_manager.popup_menu(draw, title='AGVS: ĐẠT' if ok else 'AGVS: CHƯA ĐẠT', icon='CHECKMARK' if ok else 'ERROR')


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    out = args[args.index('--ra') + 1] if '--ra' in args else None
    ok, text = run(out, export='--khong-xuat' not in args)
    print(text)
    show(text, ok)
    if bpy.app.background and not ok:
        sys.exit(1)


if __name__ == '__main__':
    main()
