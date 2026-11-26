// Bước 2 của bản đồ sân đỗ (W-13): PNG do ExportApronMaps.cs chụp trong Unity → WebP cho Web.
// node tools/apron-maps/build.mjs   (cần ffmpeg trong PATH)
// Đọc tools/apron-maps/out/apron-maps.json, ghi public/media/images/results/maps/<cảnh>.webp + apron-maps.json,
// xoá WebP của cảnh không còn trong danh sách (bài đã bỏ / đổi tên).
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, 'out');
const dest = join(here, '../../public/media/images/results/maps');
const manifest = JSON.parse(readFileSync(join(src, 'apron-maps.json'), 'utf8'));
mkdirSync(dest, { recursive: true });

const keys = Object.keys(manifest.maps);
let total = 0;
for (const key of keys) {
  const png = join(src, `${key}.png`);
  if (!existsSync(png)) throw new Error(`Thiếu ${png} — chạy lại ExportApronMaps.cs trong Unity`);
  const webp = join(dest, `${key}.webp`);
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-i',
    png,
    '-c:v',
    'libwebp',
    '-quality',
    '78',
    '-compression_level',
    '6',
    webp,
  ]);
  total += statSync(webp).size;
}
for (const f of readdirSync(dest))
  if (f.endsWith('.webp') && !keys.includes(f.slice(0, -5))) rmSync(join(dest, f));
copyFileSync(join(src, 'apron-maps.json'), join(dest, 'apron-maps.json'));
console.log(
  `${keys.length} bản đồ, ${manifest.scenarios.length} bài, ${(total / 1024 / 1024).toFixed(1)} MB → ${dest}`,
);
