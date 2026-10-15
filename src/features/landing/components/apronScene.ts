/*
 * Cảnh sân đỗ nhìn từ trên xuống, vẽ bằng SVG cho nền hero.
 * Hai bản ngày / đêm dùng CHUNG hình học → khi Hero lan bản đêm đè lên bản ngày, mọi thứ khớp vị trí.
 * Có ảnh chụp thật từ Unity thì thay bằng 2 file ảnh cùng khung hình, không cần sửa Hero.
 */

type Mode = 'day' | 'night';

const W = 1920;
const H = 1080;
const STANDS = [300, 680, 1060, 1440, 1820];
const PUSHBACK_STAND = 1060; // vị trí đang đẩy lùi tàu bay
const AIRCRAFT_SCALE = 2.2;

const PALETTE = {
  day: {
    ground: '#d3d2ce',
    joint: 'rgba(0,0,0,0.045)',
    terminal: '#bdbbb6',
    windows: '#a9a8a3',
    taxiway: '#c8c7c2',
    road: '#dcdbd7',
    grass: '#b9bcab',
    marking: 'rgba(214,166,64,0.85)',
    roadLine: 'rgba(255,255,255,0.9)',
    aircraft: '#f7f7f5',
    aircraftLine: 'rgba(0,0,0,0.1)',
    shadow: 'rgba(0,0,0,0.09)',
    vehicle: '#cf8047',
  },
  night: {
    ground: '#11151a',
    joint: 'rgba(255,255,255,0.025)',
    terminal: '#06080b',
    windows: '#f3c46b',
    taxiway: '#0b0e12',
    road: '#151a20',
    grass: '#07090a',
    marking: 'rgba(184,144,47,0.5)',
    roadLine: 'rgba(255,255,255,0.25)',
    aircraft: '#262d36',
    aircraftLine: 'rgba(255,255,255,0.14)',
    shadow: 'transparent',
    vehicle: '#7a4220',
  },
} as const;

// Tàu bay thân hẹp (A320) trong toạ độ gốc: mũi ở y = -75, đuôi ở y = 76
const AIRCRAFT_BODY = [
  'M0 -75C5 -75 8 -68 8 -58L8 62C8 70 4 75 0 76C-4 75 -8 70 -8 62L-8 -58C-8 -68 -5 -75 0 -75Z',
  'M-7 -12L-78 22L-78 30L-7 16Z',
  'M7 -12L78 22L78 30L7 16Z',
  'M-6 56L-30 68L-30 73L-6 68Z',
  'M6 56L30 68L30 73L6 68Z',
].join('');
const ENGINES =
  '<rect x="-36" y="-10" width="7" height="16" rx="3"/><rect x="29" y="-10" width="7" height="16" rx="3"/>';

function aircraft(mode: Mode, x: number, noseY: number) {
  const p = PALETTE[mode];
  const ty = noseY + 75 * AIRCRAFT_SCALE;
  const at = (dx: number, dy: number) => `translate(${x + dx} ${ty + dy}) scale(${AIRCRAFT_SCALE})`;
  const shadow =
    mode === 'day'
      ? `<g transform="${at(14, 18)}" fill="${p.shadow}"><path d="${AIRCRAFT_BODY}"/>${ENGINES}</g>`
      : '';
  // Đèn hàng hải: đỏ cánh trái, xanh cánh phải, đèn beacon đỏ trên thân (chỉ thấy ban đêm)
  const lights =
    mode === 'night'
      ? `<circle cx="-78" cy="26" r="2.2" fill="#ff4d4f" filter="url(#glow)"/>` +
        `<circle cx="78" cy="26" r="2.2" fill="#2ee59d" filter="url(#glow)"/>` +
        `<circle cx="0" cy="5" r="1.8" fill="#ff4d4f" filter="url(#glow)"/>` +
        `<circle cx="0" cy="75" r="1.6" fill="#ffffff" filter="url(#glow)"/>`
      : '';
  return (
    shadow +
    `<g transform="${at(0, 0)}" fill="${p.aircraft}" stroke="${p.aircraftLine}" stroke-width="0.6">` +
    `<path d="${AIRCRAFT_BODY}"/>${ENGINES}${lights}</g>`
  );
}

function headlights(x: number, y: number, dir: 'up' | 'right') {
  const d =
    dir === 'up' ? `M${x - 10} ${y} L${x - 40} ${y - 120} L${x + 40} ${y - 120} L${x + 10} ${y} Z` : '';
  const r =
    dir === 'right' ? `M${x} ${y - 8} L${x + 140} ${y - 34} L${x + 140} ${y + 34} L${x} ${y + 8} Z` : '';
  return `<path d="${d}${r}" fill="url(#beam${dir === 'up' ? 'Up' : 'Right'})"/>`;
}

function scene(mode: Mode) {
  const p = PALETTE[mode];
  const night = mode === 'night';
  const parts: string[] = [];

  parts.push(`<rect width="${W}" height="${H}" fill="${p.ground}"/>`);
  for (let x = 120; x < W; x += 120)
    parts.push(`<path d="M${x} 120V690" stroke="${p.joint}" stroke-width="2"/>`);
  for (let y = 240; y < 690; y += 120)
    parts.push(`<path d="M0 ${y}H${W}" stroke="${p.joint}" stroke-width="2"/>`);

  // Vũng sáng đèn pha sân đỗ
  if (night) {
    for (const x of STANDS) parts.push(`<circle cx="${x}" cy="360" r="300" fill="url(#pool)"/>`);
  }

  // Nhà ga + dải cửa kính
  parts.push(`<rect width="${W}" height="120" fill="${p.terminal}"/>`);
  parts.push(
    `<rect y="92" width="${W}" height="10" fill="${p.windows}" ${night ? 'opacity="0.6" filter="url(#glow)"' : ''}/>`,
  );

  // Vạch dẫn vào vị trí đỗ + vạch dừng
  for (const x of STANDS) {
    parts.push(
      `<path d="M${x} 140V600Q${x} 760 ${x + 160} 760" fill="none" stroke="${p.marking}" stroke-width="5"/>`,
      `<path d="M${x - 26} 150H${x + 26}" stroke="${p.marking}" stroke-width="6"/>`,
    );
  }

  // Đường lăn: nền, vạch tim, vạch mép kép
  parts.push(`<rect y="690" width="${W}" height="140" fill="${p.taxiway}"/>`);
  parts.push(`<path d="M0 760H${W}" stroke="${p.marking}" stroke-width="5"/>`);
  for (const y of [696, 704, 816, 824])
    parts.push(`<path d="M0 ${y}H${W}" stroke="${p.marking}" stroke-width="3"/>`);
  if (night) {
    for (let x = 24; x < W; x += 48)
      parts.push(`<circle cx="${x}" cy="760" r="3.2" fill="#2ee59d" filter="url(#glow)"/>`);
    for (let x = 48; x < W; x += 96) {
      parts.push(`<circle cx="${x}" cy="684" r="3.4" fill="#4c7dff" filter="url(#glow)"/>`);
      parts.push(`<circle cx="${x}" cy="836" r="3.4" fill="#4c7dff" filter="url(#glow)"/>`);
    }
  }

  // Đường công vụ + bãi cỏ
  parts.push(`<rect y="850" width="${W}" height="${H - 850}" fill="${p.grass}"/>`);
  parts.push(`<rect y="860" width="${W}" height="64" fill="${p.road}"/>`);
  parts.push(`<path d="M0 892H${W}" stroke="${p.roadLine}" stroke-width="3" stroke-dasharray="28 22"/>`);

  // Tàu bay đỗ + 1 chiếc đang được đẩy lùi
  for (const x of STANDS) parts.push(aircraft(mode, x, x === PUSHBACK_STAND ? 250 : 160));

  // Xe kéo đẩy (F16D) + towbar trước mũi tàu bay đang đẩy lùi
  const tugY = 176;
  if (night) parts.push(headlights(PUSHBACK_STAND, tugY - 26, 'up'));
  parts.push(
    `<path d="M${PUSHBACK_STAND} ${tugY + 26}V250" stroke="${night ? '#6b7480' : '#7d7b76'}" stroke-width="4"/>`,
    `<rect x="${PUSHBACK_STAND - 18}" y="${tugY - 26}" width="36" height="52" rx="6" fill="${p.vehicle}"/>`,
    `<rect x="${PUSHBACK_STAND - 12}" y="${tugY - 18}" width="24" height="14" rx="3" fill="rgba(0,0,0,0.25)"/>`,
  );

  // Xe đầu kéo (F4D) kéo 3 dolly trên đường công vụ
  const trainY = 892;
  const head = 640;
  if (night) parts.push(headlights(head + 22, trainY, 'right'));
  parts.push(`<rect x="${head - 22}" y="${trainY - 15}" width="44" height="30" rx="6" fill="${p.vehicle}"/>`);
  for (let i = 0; i < 3; i++) {
    const x = head - 40 - i * 66;
    parts.push(
      `<path d="M${x} ${trainY}H${x + 18}" stroke="${night ? '#6b7480' : '#7d7b76'}" stroke-width="3"/>`,
      `<rect x="${x - 50}" y="${trainY - 18}" width="50" height="36" rx="4" fill="${night ? '#1f252d' : '#efeeea'}" stroke="${p.aircraftLine}"/>`,
    );
  }

  const defs =
    `<defs>` +
    `<filter id="glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
    `<radialGradient id="pool"><stop offset="0" stop-color="#ffd696" stop-opacity="0.2"/><stop offset="1" stop-color="#ffd696" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="beamUp" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff3d6" stop-opacity="0.45"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="beamRight" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff3d6" stop-opacity="0.45"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></linearGradient>` +
    `</defs>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs}${parts.join('')}</svg>`;
}

/** data: URL của cảnh sân đỗ — dùng được cho cả <img> lẫn canvas.drawImage. */
export function apronSceneUrl(mode: Mode): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(scene(mode))}`;
}
