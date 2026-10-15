// Render trailer demo AGVS: scene.html (motion graphics, nền trong suốt) chồng lên footage sân đỗ.
//   node tools/trailer/render.mjs <day|night> <srcDir> <out.mp4> <puppeteerDir>
// - srcDir: clip Pexels đặt tên d1..d5, n1..n3 (nguồn: public/media/README.md)
// - puppeteerDir: thư mục có node_modules/puppeteer-core (không cài vào project, chỉ dùng khi dựng video)
// Cần ffmpeg trong PATH và Microsoft Edge (hoặc đặt BROWSER=<đường dẫn chrome/edge>).
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [theme, srcDirArg, outArg, pptrDir] = process.argv.slice(2);
if (!['day', 'night'].includes(theme) || !srcDirArg || !outArg || !pptrDir) {
  console.error('Cách dùng: node tools/trailer/render.mjs <day|night> <srcDir> <out.mp4> <puppeteerDir>');
  process.exit(1);
}
const srcDir = resolve(srcDirArg);
const out = resolve(outArg);
const here = dirname(fileURLToPath(import.meta.url));
const puppeteer = createRequire(join(resolve(pptrDir), 'package.json'))('puppeteer-core');

const FPS = 25;
const W = 1920;
const H = 1080;
const BROWSER = process.env.BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

// Footage nền cho từng đoạn (khớp TIMELINE trong scene.html): intro, 5 chương, outro
const FOOTAGE = {
  day: [
    ['d3', 0.5],
    ['d4', 1],
    ['d2', 6],
    ['d5', 1],
    ['d3', 4],
    ['d1', 1],
    ['d3', 7],
  ],
  night: [
    ['n1', 60],
    ['n1', 24],
    ['n1', 1],
    ['n1', 66],
    ['n2', 4],
    ['n3', 12],
    ['n2', 14],
  ],
};

const browser = await puppeteer.launch({
  executablePath: BROWSER,
  headless: true,
  args: ['--hide-scrollbars', '--force-color-profile=srgb', '--allow-file-access-from-files'],
});
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
await page.goto(`${pathToFileURL(join(here, 'scene.html')).href}?theme=${theme}`, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
const tl = await page.evaluate(() => window.TIMELINE);
const durations = [tl.intro, ...Array(tl.chapters).fill(tl.chapter), tl.outro];

// 1) Nền: cắt các đoạn footage, phủ màu tối nhẹ + mờ chút để chữ/bảng nổi, nối cắt thẳng theo nhịp chương
const bg = out.replace(/\.mp4$/, '.bg.mp4');
const inputs = FOOTAGE[theme].flatMap(([src, ss], i) => [
  '-ss',
  String(ss),
  '-t',
  String(durations[i]),
  '-i',
  join(srcDir, `${src}.mp4`),
]);
const prep = FOOTAGE[theme]
  .map(
    (_, i) =>
      `[${i}:v]fps=${FPS},scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,` +
      `scale=w='trunc(${W}*(1+0.05*t/${durations[i]})/2)*2':h=-2:eval=frame,crop=${W}:${H},` +
      `eq=contrast=1.06:saturation=1.05:brightness=-0.03,boxblur=2:1[v${i}]`,
  )
  .join(';');
const concat = FOOTAGE[theme].map((_, i) => `[v${i}]`).join('') + `concat=n=${durations.length}:v=1:a=0[bg]`;
execFileSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-y',
    ...inputs,
    '-filter_complex',
    `${prep};${concat}`,
    '-map',
    '[bg]',
    '-an',
    '-c:v',
    'libx264',
    '-crf',
    '14',
    '-preset',
    'fast',
    '-pix_fmt',
    'yuv420p',
    bg,
  ],
  { stdio: 'inherit' },
);

// 2) Chồng motion graphics: chụp từng khung PNG (nền trong suốt) đẩy thẳng vào ffmpeg qua stdin
const ff = spawn(
  'ffmpeg',
  [
    '-v',
    'error',
    '-y',
    '-i',
    bg,
    '-f',
    'image2pipe',
    '-framerate',
    String(FPS),
    '-c:v',
    'png',
    '-i',
    '-',
    '-filter_complex',
    '[0:v][1:v]overlay=0:0:format=auto,format=yuv420p[v]',
    '-map',
    '[v]',
    '-an',
    '-c:v',
    'libx264',
    '-crf',
    '22',
    '-preset',
    'slow',
    '-profile:v',
    'high',
    '-movflags',
    '+faststart',
    '-r',
    String(FPS),
    out,
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
);
const done = new Promise((ok, fail) =>
  ff.on('close', (c) => (c === 0 ? ok() : fail(new Error(`ffmpeg ${c}`)))),
);

const frames = Math.round(tl.total * FPS);
for (let f = 0; f < frames; f++) {
  await page.evaluate((t) => window.render(t), f / FPS);
  const png = await page.screenshot({ type: 'png', omitBackground: true });
  if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
  if (f % 50 === 0) process.stdout.write(`\r${theme}: ${f}/${frames}`);
}
ff.stdin.end();
await done;
await browser.close();
console.log(`\n${out}  ${tl.total.toFixed(1)}s`);
