// Đọc vật liệu URP (.mat) của một xe trong project Unity → JSON cho build-glb.py (Blender) dựng lại vật liệu khi xuất GLB.
//   node tools/vehicles-3d/unity-materials.mjs <thư mục Unity Art/Models/Vehicles/<xe>> <out.json>
// Lấy: màu gốc, texture màu (_BaseMap, kèm tiling / offset), kim loại, độ bóng, trong suốt, cắt alpha (_AlphaClip), màu phát sáng. Không đọc normal map (web không cần).
import fs from 'node:fs';
import path from 'node:path';

const [, , vehicleDir, outFile] = process.argv;
if (!vehicleDir || !outFile) {
  console.error('Cách dùng: node unity-materials.mjs <thư mục xe Unity> <out.json>');
  process.exit(1);
}

// guid → đường dẫn file (texture, material) theo file .meta
function guidIndex(dir) {
  const map = new Map();
  if (!fs.existsSync(dir)) return map;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.meta')) continue;
    const m = /guid: ([0-9a-f]{32})/.exec(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (m) map.set(m[1], path.join(dir, f.slice(0, -5)));
  }
  return map;
}

const textures = guidIndex(path.join(vehicleDir, 'Texture'));
const materialsDir = path.join(vehicleDir, 'Material');
const matFiles = guidIndex(materialsDir);

const num = (src, key, def) => {
  const m = new RegExp(`- ${key}: ([-0-9.eE]+)`).exec(src);
  return m ? Number(m[1]) : def;
};
const color = (src, key) => {
  const m = new RegExp(
    `- ${key}: \\{r: ([-0-9.eE]+), g: ([-0-9.eE]+), b: ([-0-9.eE]+), a: ([-0-9.eE]+)\\}`,
  ).exec(src);
  return m ? m.slice(1, 5).map(Number) : null;
};
const texture = (src, key) => {
  const m = new RegExp(`- ${key}:\\s*\\n\\s*m_Texture: \\{fileID: \\d+, guid: ([0-9a-f]{32})`).exec(src);
  return m ? (textures.get(m[1]) ?? null) : null;
};

// tiling / offset của một texture: dòng "- _BaseMap:", rồi m_Texture, m_Scale {x, y}, m_Offset {x, y}
const texST = (src, key) => {
  const m = new RegExp(
    `- ${key}:\\s*\\n\\s*m_Texture: [^\\n]*\\n\\s*m_Scale: \\{x: ([-0-9.eE]+), y: ([-0-9.eE]+)\\}\\s*\\n\\s*m_Offset: \\{x: ([-0-9.eE]+), y: ([-0-9.eE]+)\\}`,
  ).exec(src);
  return m ? m.slice(1, 5).map(Number) : [1, 1, 0, 0];
};

const result = {};
for (const file of fs.readdirSync(materialsDir)) {
  if (!file.endsWith('.mat')) continue;
  const src = fs.readFileSync(path.join(materialsDir, file), 'utf8');
  const name = path.basename(file, '.mat');
  const keywords = /m_ValidKeywords:([\s\S]*?)m_InvalidKeywords/.exec(src)?.[1] ?? '';
  result[name] = {
    baseColor: color(src, '_BaseColor') ?? color(src, '_Color') ?? [0.8, 0.8, 0.8, 1],
    baseMap: texture(src, '_BaseMap') ?? texture(src, '_MainTex'),
    metallic: num(src, '_Metallic', 0),
    smoothness: num(src, '_Smoothness', 0.5),
    transparent: num(src, '_Surface', 0) === 1,
    // Duy 08/12: decal / lưới mái dùng cắt alpha — không đọc thì GLB ra đục, phần trong suốt của texture thành màu đen
    alphaClip: num(src, '_AlphaClip', 0) === 1,
    cutoff: num(src, '_Cutoff', 0.5),
    baseMapST: texST(src, '_BaseMap'),
    emission: keywords.includes('_EMISSION') ? color(src, '_EmissionColor') : null,
  };
}

// FBX của F4D đặt tên material khác tên .mat → bảng remap trong .fbx.meta (externalObjects)
const remap = {};
const srcDir = path.join(vehicleDir, 'Src');
for (const f of fs.existsSync(srcDir) ? fs.readdirSync(srcDir) : []) {
  if (!f.endsWith('.fbx.meta')) continue;
  const meta = fs.readFileSync(path.join(srcDir, f), 'utf8');
  for (const m of meta.matchAll(
    /type: UnityEngine:Material[\s\S]*?name: (.+)\n\s*second: \{fileID: \d+, guid: ([0-9a-f]{32})/g,
  )) {
    const matPath = matFiles.get(m[2]);
    if (matPath) remap[m[1].trim()] = path.basename(matPath, '.mat');
  }
}

fs.writeFileSync(outFile, JSON.stringify({ materials: result, remap }, null, 2));
const withTex = Object.values(result).filter((m) => m.baseMap).length;
console.log(
  `${Object.keys(result).length} vật liệu (${withTex} có texture), ${Object.keys(remap).length} remap → ${outFile}`,
);
