// Dựng 2 trailer nền hero (ngày/đêm) từ clip Pexels bằng ffmpeg — xem public/media/README.md.
// Cần ffmpeg trong PATH + font Segoe UI (Windows). Clip nguồn 1080p tải về <srcDir> với tên d1..d5, n1..n3 (link: public/media/README.md).
// node tools/build-hero-trailers.mjs <srcDir> <outDir>  → <outDir>/apron-day.mp4, apron-night.mp4
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [srcDir, outDir] = process.argv.slice(2).map((d) => resolve(d));
const tmp = join(srcDir, 'tmp');
mkdirSync(tmp, { recursive: true });
mkdirSync(outDir, { recursive: true });

const W = 1920,
  H = 1080,
  FPS = 25,
  XF = 0.6; // XF = thời gian chuyển cảnh
// Chép font vào thư mục tạm + chạy ffmpeg tại đó → đường dẫn tương đối, khỏi escape dấu ':' của Windows
for (const f of ['seguisb.ttf', 'segoeui.ttf', 'segoeuib.ttf'])
  copyFileSync(`C:/Windows/Fonts/${f}`, join(tmp, f));
const FONT_B = 'seguisb.ttf';
const FONT_R = 'segoeui.ttf';
const FONT_I = 'segoeuib.ttf';
const ACCENT = '0xCF8047';

// Mỗi trailer = 5 chương theo hành trình học trên AGVS: Giảng dạy → Tìm hiểu → Giới thiệu → Thực hành → Xem kết quả.
// result = bảng điểm minh hoạ (số đếm lên) ở chương cuối.
const TRAILERS = {
  day: {
    dur: 3.6,
    shots: [
      { src: 'd4', ss: 1, title: 'Giảng dạy', sub: 'Instructor soạn bài, chạy mẫu kịch bản cho cả lớp' },
      { src: 'd2', ss: 6, title: 'Tìm hiểu', sub: 'Xoay mô hình 3D, xem tên và chức năng từng bộ phận' },
      {
        src: 'd5',
        ss: 1,
        title: 'Giới thiệu',
        sub: 'Xe kéo đẩy towbar và xe đầu kéo, mô phỏng theo xe thật',
      },
      { src: 'd3', ss: 0.5, title: 'Thực hành', sub: 'Đẩy lùi A320 theo bài được giao, nhắc từng bước' },
      {
        src: 'd1',
        ss: 1,
        title: 'Xem kết quả',
        sub: 'Chấm theo vi phạm, thời gian, độ chính xác khi dừng',
        result: { score: 92, faults: 0, time: '02:41' },
      },
    ],
  },
  night: {
    dur: 3.6,
    shots: [
      { src: 'n1', ss: 24, title: 'Giảng dạy', sub: 'Instructor chạy mẫu nối towbar trong ca đêm' },
      {
        src: 'n1',
        ss: 1,
        title: 'Tìm hiểu',
        sub: 'Đèn pha, đèn cảnh báo, cabin — xem từng chi tiết trên xe',
      },
      { src: 'n1', ss: 60, title: 'Giới thiệu', sub: 'Kịch bản đêm: A320 ở vị trí đỗ, tầm nhìn hạn chế' },
      { src: 'n2', ss: 4, title: 'Thực hành', sub: 'Đẩy lùi ban đêm, khi trời mưa hay sương mù' },
      {
        src: 'n3',
        ss: 12,
        title: 'Xem kết quả',
        sub: 'Biết ngay mình sai ở đâu để tập lại cho chuẩn',
        result: { score: 88, faults: 1, time: '03:12' },
      },
    ],
  },
};

const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit', cwd: tmp });

// Chữ hiện dần + trượt lên (ease-out cubic), mờ đi cuối cảnh
// Biểu thức nằm trong '...' nên dấu phẩy không cần escape
const p = (start, len) => `min(1,max(0,(t-${start})/${len}))`;
const ease = (start, len) => `(1-pow(1-${p(start, len)},3))`;
const alpha = (start, d) => `'${ease(start, 0.6)}*min(1,max(0,(${d}-0.25-t)/0.45))'`;

// x mặc định: căn phải, cách mép 120px
function drawText(file, font, size, color, y, start, d, x = 'w-120-text_w') {
  return (
    `drawtext=fontfile=${font}:textfile=${file}:` +
    `fontsize=${size}:fontcolor=${color}:x=${x}:y='${y}+24*(1-${ease(start, 0.6)})':` +
    `alpha=${alpha(start, d)}:shadowcolor=black@0.55:shadowx=0:shadowy=3`
  );
}

// Bảng điểm kiểu giao diện mô phỏng: khung tối + 3 chỉ số, điểm đếm từ 0 lên
const CARD = { x: W - 120 - 600, y: 372, w: 600, h: 150 };
function resultCard(id, r, d) {
  const cols = [
    { label: 'ĐIỂM', value: `%{eif:min(${r.score},${r.score}*max(0,(t-0.9)/1.1)):d}/100` },
    { label: 'VI PHẠM', value: String(r.faults) },
    { label: 'THỜI GIAN', value: r.time },
  ];
  const on = `enable='between(t,0.7,${d - 0.3})'`;
  const parts = [
    `drawbox=x=${CARD.x}:y=${CARD.y}:w=${CARD.w}:h=${CARD.h}:color=black@0.5:t=fill:${on}`,
    `drawbox=x=${CARD.x}:y=${CARD.y}:w=${CARD.w}:h=4:color=${ACCENT}@0.95:t=fill:${on}`,
  ];
  cols.forEach((c, k) => {
    const x = CARD.x + 36 + k * 200;
    writeFileSync(join(tmp, `${id}-l${k}.txt`), c.label);
    writeFileSync(join(tmp, `${id}-v${k}.txt`), c.value);
    parts.push(drawText(`${id}-l${k}.txt`, FONT_I, 22, 'white@0.6', CARD.y + 30, 0.8, d, String(x)));
    parts.push(
      drawText(`${id}-v${k}.txt`, FONT_B, 50, k === 0 ? ACCENT : 'white', CARD.y + 64, 0.9, d, String(x)),
    );
  });
  return parts.join(',');
}

// Lớp tối mờ dần ở góc trên phải (sau chữ) — tạo 1 lần thành PNG rồi phủ lên mọi cảnh
ff([
  '-f',
  'lavfi',
  '-i',
  `color=black:s=${W}x${H}`,
  '-vf',
  "format=rgba,geq=r=0:g=0:b=0:a='170*pow(clip((X-760)/1160,0,1),0.7)*clip(1-abs(Y-250)/300,0,1)'",
  '-frames:v',
  '1',
  'shade.png',
]);

const CLEAN = process.env.CLEAN === '1';

for (const [name, { dur: d, shots }] of Object.entries(TRAILERS)) {
  const segs = shots.map((s, i) => {
    const id = `${name}-${i}`;
    const base = join(tmp, id);
    writeFileSync(
      `${base}-idx.txt`,
      `${String(i + 1).padStart(2, '0')}  —  ${String(shots.length).padStart(2, '0')}`,
    );
    writeFileSync(`${base}-title.txt`, s.title);
    writeFileSync(`${base}-sub.txt`, s.sub);
    const look = [
      `fps=${FPS}`,
      `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H}`,
      // zoom chậm vào giữa khung (Ken Burns)
      `scale=w='trunc(${W}*(1+0.07*t/${d})/2)*2':h=-2:eval=frame,crop=${W}:${H}`,
      'eq=contrast=1.08:saturation=1.12:gamma=0.98',
      'unsharp=5:5:0.7:5:5:0',
      'vignette=PI/5',
    ].join(',');
    const text = [
      drawText(`${id}-idx.txt`, FONT_I, 28, ACCENT, 164, 0.15, d),
      drawText(`${id}-title.txt`, FONT_B, 76, 'white', 200, 0.3, d),
      drawText(`${id}-sub.txt`, FONT_R, 34, 'white@0.88', 298, 0.45, d),
      ...(s.result ? [resultCard(id, s.result, d)] : []),
    ].join(',');
    const out = `${base}.mp4`;
    ff([
      '-ss',
      String(s.ss),
      '-t',
      String(d),
      '-i',
      join(srcDir, `${s.src}.mp4`),
      '-loop',
      '1',
      '-i',
      'shade.png',
      '-filter_complex',
      // CLEAN=1 → bản nền hero: chỉ footage đã chỉnh màu, không chữ (chữ/bảng nằm trong trailer demo)
      CLEAN ? `[0:v]${look},null[v]` : `[0:v]${look}[b];[b][1:v]overlay=shortest=1,${text}[v]`,
      '-map',
      '[v]',
      '-an',
      '-c:v',
      'libx264',
      '-crf',
      '14',
      '-preset',
      'fast',
      '-pix_fmt',
      'yuv420p',
      out,
    ]);
    return out;
  });

  // Nối các cảnh bằng chuyển cảnh mờ chéo
  const inputs = segs.flatMap((s) => ['-i', s]);
  let chain = '';
  let prev = '[0:v]';
  segs.slice(1).forEach((_, k) => {
    const offset = ((k + 1) * (d - XF)).toFixed(3);
    const label = `[x${k}]`;
    chain += `${prev}[${k + 1}:v]xfade=transition=fade:duration=${XF}:offset=${offset}${label};`;
    prev = label;
  });
  const total = segs.length * d - (segs.length - 1) * XF;
  chain += `${prev}fade=t=in:st=0:d=0.5,fade=t=out:st=${(total - 0.5).toFixed(3)}:d=0.5,format=yuv420p[v]`;

  const out = join(outDir, `apron-${name}.mp4`);
  ff([
    ...inputs,
    '-filter_complex',
    chain,
    '-map',
    '[v]',
    '-an',
    '-c:v',
    'libx264',
    '-crf',
    '25',
    '-preset',
    'slow',
    '-profile:v',
    'high',
    '-movflags',
    '+faststart',
    '-r',
    String(FPS),
    out,
  ]);
  console.log(`${out}  ${total.toFixed(1)}s`);
}
