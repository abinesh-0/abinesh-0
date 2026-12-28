import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(ROOT, 'assets');
const PROJECTS_DIR = path.join(ASSETS, 'projects');
const PHOTO_PATH = path.join(ASSETS, 'photo', 'profile.jpg');

fs.mkdirSync(PROJECTS_DIR, { recursive: true });

function esc(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function writeSvg(relPath, content) {
  const fullPath = path.join(ASSETS, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content.trimStart(), 'utf8');
  console.log(`wrote assets/${relPath} (${Buffer.byteLength(content, 'utf8')} bytes)`);
}

// ---------------------------------------------------------------------------
// 1. CINEMATIC PIXEL PARTICLE PORTRAIT HERO BANNER (1200 x 450)
//    Phase A (0.00s - 1.25s): Holographic Initialization (36-seg HUD + glow)
//    Phase B (1.00s - 2.45s): Pixel Particle Formation (~256 RGB tiles)
//    Phase C (2.85s - 4.35s): Cinematic Radial Disintegration
//    Phase D (4.45s - 6.25s): Outside-In Particle Reconstruction + Pulse
//    Phase E (6.25s+):        Sharp Locked Portrait Idle + Gentle HUD Motion
//    Name Reveal (5.65s+):    ABINESH S slide/wipe/sweep + staggered identity
//    Pure SMIL — zero JS, zero external URLs, 100% GitHub Camo compatible.
// ---------------------------------------------------------------------------
function buildHeroBanner() {
  const photoBase64 = fs.readFileSync(PHOTO_PATH).toString('base64');
  const photoDataUri = `data:image/jpeg;base64,${photoBase64}`;
  const gridData = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'portrait-grid.json'), 'utf8').replace(/^\uFEFF/, ''));
  const N = gridData.size;
  const grid = gridData.grid;

  const PX = 216;
  const PY = 224;
  const R = 96;
  const DIAM = R * 2;
  const CELL = DIAM / N; // 192 / 18 = 10.6667
  const EASE = '0.16 1 0.3 1';
  const T = 10; // Master choreography timeline (seconds) for one-shot reveal
  const kt = (s) => {
    const v = Math.max(0, Math.min(T, s)) / T;
    return v === 0 ? '0' : v === 1 ? '1' : v.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
  };
  const f1 = (v) => (Math.round(v * 10) / 10).toString();

  // Deterministic pseudo-random helper (reproducible art direction, no chaos)
  function hash(r, c, salt = 0) {
    const x = Math.sin((r + 1) * 127.1 + (c + 1) * 311.7 + salt * 74.7) * 43758.5453;
    return x - Math.floor(x);
  }

  // -------------------------------------------------------------------------
  // Build ~256 circular grid cells with real sampled RGB from profile.jpg
  // -------------------------------------------------------------------------
  const maskRects = [];
  const particleRects = [];
  let tileCount = 0;

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const cx = -R + (c + 0.5) * CELL;
      const cy = -R + (r + 0.5) * CELL;
      const dist = Math.hypot(cx, cy);
      if (dist > R + CELL * 0.28) continue;

      tileCount++;
      const normDist = Math.min(1, dist / R); // 0 = center, 1 = rim
      const angle = Math.atan2(cy, cx);
      const jitter = hash(r, c, 1);
      const jitter2 = hash(r, c, 2);
      const jitter3 = hash(r, c, 3);

      const x = -R + c * CELL;
      const y = -R + r * CELL;
      const color = grid[r][c];

      // Phase B: Formation (spiral wave from rim & diagonal toward face center)
      const bStart = 0.85 + normDist * 0.42 + ((angle + Math.PI) / (2 * Math.PI)) * 0.28 + jitter * 0.14;
      const bEnd = bStart + 0.58;

      // Phase C: Disintegration (outer rim & right edge peel outward first)
      const cStart = 2.82 + (1 - normDist) * 0.42 + (1 - (cx + R) / DIAM) * 0.18 + jitter2 * 0.12;
      const cMid = cStart + 0.78;

      // Phase D: Reconstruction (outside -> center convergence!)
      const dStart = 4.48 + (1 - normDist) * 0.62 + jitter3 * 0.16;
      const dEnd = dStart + 0.78;

      // Mask tile controls visibility of the real sharp photograph underneath
      const mKt = `0;${kt(bStart)};${kt(bStart + 0.22)};${kt(cStart)};${kt(cStart + 0.28)};${kt(dStart + 0.18)};${kt(dEnd)};1`;
      const mVals = '0;0;1;1;0;0;1;1';
      maskRects.push(
        `<rect x="${f1(x - 0.3)}" y="${f1(y - 0.3)}" width="${f1(CELL + 0.6)}" height="${f1(CELL + 0.6)}" fill="#fff" opacity="0"><animate attributeName="opacity" values="${mVals}" keyTimes="${mKt}" dur="${T}s" fill="freeze"/></rect>`
      );

      // Choreographed radial + gentle upward/rightward drift vector for Phase C
      const ux = dist > 0.1 ? cx / dist : Math.cos(jitter * Math.PI * 2);
      const uy = dist > 0.1 ? cy / dist : Math.sin(jitter * Math.PI * 2);
      const burst = 30 + normDist * 44 + jitter2 * 20;
      const dx = Math.round(ux * burst + 12 + jitter * 16); // slight magnetic pull toward ABINESH S
      const dy = Math.round(uy * burst - 6 - jitter3 * 10); // gentle lift while clearing top HUD bar

      // Initial spawn offset for Phase B formation
      const sx = Math.round(ux * (18 + jitter * 24));
      const sy = Math.round(uy * (18 + jitter2 * 24) - 8);

      // Particle color: real photo RGB, with subtle cyan/purple holographic tint
      // on selected outer tiles for an unmistakable futuristic edge.
      const isEnergyGlint = normDist > 0.76 && jitter > 0.72;
      const pFill = isEnergyGlint ? (jitter2 > 0.5 ? '#00f0ff' : '#c084fc') : color;
      const tileSize = CELL - 1.3;

      const pKt = `0;${kt(bStart)};${kt(bEnd)};${kt(cStart)};${kt(cMid)};${kt(dStart)};${kt(dEnd)};1`;
      const pTrans = `${sx} ${sy};${sx} ${sy};0 0;0 0;${dx} ${dy};${dx} ${dy};0 0;0 0`;
      const pOp = `0;0;0.95;0;0;0.92;0.88;0.95;0;0`;
      const pOpKt = `0;${kt(bStart)};${kt(bStart + 0.1)};${kt(bEnd)};${kt(cStart)};${kt(cStart + 0.18)};${kt(dStart)};${kt(dEnd - 0.1)};${kt(dEnd + 0.08)};1`;

      // Build compact non-decreasing keyTimes for opacity (ensure final <= 1)
      particleRects.push(
        `<rect x="${f1(x + 0.65)}" y="${f1(y + 0.65)}" width="${f1(tileSize)}" height="${f1(tileSize)}" fill="${pFill}" opacity="0"><animateTransform attributeName="transform" type="translate" values="${pTrans}" keyTimes="${pKt}" dur="${T}s" fill="freeze"/><animate attributeName="opacity" values="${pOp}" keyTimes="${pOpKt}" dur="${T}s" fill="freeze"/></rect>`
      );
    }
  }

  // -------------------------------------------------------------------------
  // 36-Segment Radial HUD Indicator Ring (Phase A sequential activation)
  // -------------------------------------------------------------------------
  const segCount = 36;
  const hudSegments = [];
  for (let i = 0; i < segCount; i++) {
    const deg = i * (360 / segCount);
    const isMajor = i % 9 === 0;
    const isMid = i % 3 === 0;
    const rIn = isMajor ? 139 : 142;
    const rOut = isMajor ? 154 : isMid ? 150 : 147;
    const strokeCol = isMajor ? '#00f0ff' : i % 4 === 0 ? '#c084fc' : i % 2 === 0 ? '#22d3ee' : '#a855f7';
    const sw = isMajor ? 2.4 : isMid ? 1.8 : 1.3;
    const beg = (0.12 + i * 0.026).toFixed(2);
    const targetOp = isMajor ? '0.96' : isMid ? '0.72' : '0.45';
    hudSegments.push(
      `<line x1="0" y1="-${rIn}" x2="0" y2="-${rOut}" transform="rotate(${deg})" stroke="${strokeCol}" stroke-width="${sw}" stroke-linecap="round" opacity="0"><animate attributeName="opacity" values="0;1;${targetOp}" keyTimes="0;0.4;1" begin="${beg}s" dur="0.45s" fill="freeze"/></line>`
    );
  }

  // -------------------------------------------------------------------------
  // Holographic Cyan / Purple / Platinum Energy Sparks (Phases C, D & Idle)
  // -------------------------------------------------------------------------
  const sparkCount = 32;
  const sparkRects = [];
  for (let i = 0; i < sparkCount; i++) {
    const ang = (i / sparkCount) * Math.PI * 2 + hash(i, 9, 4) * 0.2;
    const r0 = 84 + hash(i, 2, 5) * 18;
    const r1 = 122 + hash(i, 5, 6) * 44;
    const sx = Math.round(Math.cos(ang) * r0);
    const sy = Math.round(Math.sin(ang) * r0);
    const ex = Math.round(Math.cos(ang) * r1 + 12);
    const ey = Math.round(Math.sin(ang) * r1 - 6);
    const sz = (2.1 + hash(i, 7, 7) * 2.4).toFixed(1);
    const sc = i % 4 === 0 ? '#f8fafc' : i % 3 === 0 ? '#00f0ff' : i % 2 === 0 ? '#a855f7' : '#c084fc';
    const b1 = (2.9 + hash(i, 3, 8) * 0.55).toFixed(2);
    const m1 = (3.95 + hash(i, 4, 8) * 0.35).toFixed(2);
    const e1 = (5.45 + hash(i, 6, 8) * 0.5).toFixed(2);
    sparkRects.push(
      `<rect x="-${(sz / 2).toFixed(1)}" y="-${(sz / 2).toFixed(1)}" width="${sz}" height="${sz}" rx="0.7" fill="${sc}" opacity="0"><animateTransform attributeName="transform" type="translate" values="${sx} ${sy};${ex} ${ey};${sx} ${sy}" keyTimes="0;0.5;1" begin="${b1}s" dur="${(parseFloat(e1) - parseFloat(b1)).toFixed(2)}s" fill="freeze"/><animate attributeName="opacity" values="0;0.95;0.85;0" keyTimes="0;0.25;0.75;1" begin="${b1}s" dur="${(parseFloat(m1) - parseFloat(b1) + parseFloat(e1) - parseFloat(m1)).toFixed(2)}s" fill="freeze"/></rect>`
    );
  }

  // Subtle ambient orbital dust particles around the completed portrait
  const idleDust = [];
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + 0.25;
    const rad = 118 + (i % 3) * 18;
    const dx = Math.round(Math.cos(ang) * rad);
    const dy = Math.round(Math.sin(ang) * rad);
    const col = i % 3 === 0 ? '#f8fafc' : i % 2 === 0 ? '#00f0ff' : '#c084fc';
    const dur = (4.2 + (i % 4) * 0.9).toFixed(1);
    const beg = (6.3 + i * 0.25).toFixed(2);
    idleDust.push(
      `<circle cx="${dx}" cy="${dy}" r="${i % 3 === 0 ? 1.5 : 1.1}" fill="${col}" opacity="0"><animate attributeName="opacity" values="0;0.85;0.15;0.85;0" dur="${dur}s" begin="${beg}s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;0 -8;0 0" dur="${dur}s" begin="${beg}s" repeatCount="indefinite"/></circle>`
    );
  }

  // Perspective cyber grid floor
  const vLines = [];
  for (let i = -8; i <= 8; i++) {
    vLines.push(`<line x1="${600 + i * 24}" y1="302" x2="${600 + i * 118}" y2="450"/>`);
  }
  const hLines = [312, 326, 344, 366, 392, 422, 448].map((y) => `<line x1="0" y1="${y}" x2="1200" y2="${y}"/>`);

  // Neural constellation (right background atmosphere)
  const nodes = [
    { x: 460, y: 74, r: 2.8, c: '#a855f7' },
    { x: 585, y: 50, r: 2.4, c: '#00f0ff' },
    { x: 735, y: 66, r: 2.8, c: '#c084fc' },
    { x: 878, y: 48, r: 2.5, c: '#00f0ff' },
    { x: 1002, y: 88, r: 3.4, c: '#a855f7' },
    { x: 1118, y: 64, r: 2.6, c: '#00f0ff' },
    { x: 1152, y: 162, r: 3.2, c: '#c084fc' },
    { x: 1068, y: 214, r: 2.9, c: '#00f0ff' },
    { x: 1126, y: 288, r: 2.4, c: '#a855f7' },
    { x: 1006, y: 294, r: 2.7, c: '#00f0ff' },
    { x: 82, y: 72, r: 2.4, c: '#00f0ff' },
    { x: 46, y: 220, r: 2.8, c: '#a855f7' },
    { x: 96, y: 374, r: 2.4, c: '#00f0ff' },
    { x: 378, y: 108, r: 2.2, c: '#c084fc' },
    { x: 386, y: 348, r: 2.5, c: '#a855f7' },
  ];
  const edges = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [7, 9],
    [4, 7], [4, 6], [10, 13], [10, 11], [11, 12], [13, 0], [12, 14], [14, 9],
  ];
  const edgeSvg = edges
    .map(([a, b], idx) => {
      const n1 = nodes[a];
      const n2 = nodes[b];
      const len = Math.ceil(Math.hypot(n2.x - n1.x, n2.y - n1.y));
      const col = idx % 2 === 0 ? '#a855f7' : '#00f0ff';
      const beg = (5.9 + idx * 0.08).toFixed(2);
      return `<line x1="${n1.x}" y1="${n1.y}" x2="${n2.x}" y2="${n2.y}" stroke="${col}" stroke-opacity="0.24" stroke-width="1" stroke-dasharray="${len}" stroke-dashoffset="${len}"><animate attributeName="stroke-dashoffset" values="${len};0" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="${beg}s" dur="0.9s" fill="freeze"/></line>`;
    })
    .join('\n      ');

  const pulsePaths = [
    { d: `M${nodes[0].x},${nodes[0].y} L${nodes[1].x},${nodes[1].y} L${nodes[2].x},${nodes[2].y} L${nodes[3].x},${nodes[3].y} L${nodes[4].x},${nodes[4].y}`, dur: '6.8s', beg: '7.2s', color: '#00f0ff' },
    { d: `M${nodes[5].x},${nodes[5].y} L${nodes[6].x},${nodes[6].y} L${nodes[7].x},${nodes[7].y} L${nodes[9].x},${nodes[9].y}`, dur: '5.6s', beg: '7.8s', color: '#c084fc' },
    { d: `M${nodes[10].x},${nodes[10].y} L${nodes[11].x},${nodes[11].y} L${nodes[12].x},${nodes[12].y} L${nodes[14].x},${nodes[14].y}`, dur: '7.4s', beg: '8.4s', color: '#00f0ff' },
    { d: `M${nodes[4].x},${nodes[4].y} L${nodes[7].x},${nodes[7].y} L${nodes[8].x},${nodes[8].y}`, dur: '5.2s', beg: '8.8s', color: '#a855f7' },
  ];
  const pulseSvg = pulsePaths
    .map(
      (p) =>
        `<circle r="2.6" fill="${p.color}" opacity="0" filter="url(#heroGlowSoft)"><animateMotion dur="${p.dur}" begin="${p.beg}" repeatCount="indefinite" path="${p.d}"/><animate attributeName="opacity" values="0;0.95;0.95;0" keyTimes="0;0.15;0.82;1" dur="${p.dur}" begin="${p.beg}" repeatCount="indefinite"/></circle>`
    )
    .join('\n      ');

  const nodeSvg = nodes
    .map((n, i) => {
      const beg = (6.0 + i * 0.07).toFixed(2);
      return `<circle cx="${n.x}" cy="${n.y}" r="${n.r}" fill="${n.c}" opacity="0"><animate attributeName="opacity" values="0;0.85" keyTimes="0;1" begin="${beg}s" dur="0.5s" fill="freeze"/><animate attributeName="opacity" values="0.85;0.42;0.96;0.85" dur="${(3.2 + (i % 5) * 0.65).toFixed(2)}s" begin="${(7.2 + i * 0.2).toFixed(2)}s" repeatCount="indefinite"/></circle>`;
    })
    .join('\n      ');

  // Verified skill chips (staggered entrance after tagline)
  const chips = [
    { label: 'PYTHON', w: 74, c: '#00f0ff' },
    { label: 'FLASK', w: 68, c: '#a855f7' },
    { label: 'SQL', w: 52, c: '#22d3ee' },
    { label: 'ARTIFICIAL INTELLIGENCE', w: 176, c: '#c084fc' },
    { label: 'ML (BEGINNER)', w: 114, c: '#00f0ff' },
  ];
  let chipX = 416;
  const chipSvg = chips
    .map((ch, idx) => {
      const x = chipX;
      chipX += ch.w + 10;
      const beg = (7.45 + idx * 0.09).toFixed(2);
      return `
    <g transform="translate(${x}, 334)">
      <g opacity="0">
        <animate attributeName="opacity" values="0;1" keyTimes="0;1" begin="${beg}s" dur="0.48s" fill="freeze"/>
        <animateTransform attributeName="transform" type="translate" values="0 10;0 0" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="${beg}s" dur="0.55s" fill="freeze"/>
        <rect width="${ch.w}" height="26" rx="6" fill="#0b091a" fill-opacity="0.9" stroke="${ch.c}" stroke-opacity="0.48" stroke-width="1"/>
        <circle cx="11" cy="13" r="2.2" fill="${ch.c}" fill-opacity="0.95"/>
        <text x="${ch.w / 2 + 5}" y="16.5" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9.5" font-weight="600" letter-spacing="0.9" fill="#e2e8f0">${esc(ch.label)}</text>
      </g>
    </g>`;
    })
    .join('');

  console.log(`hero pixel engine: ${tileCount} real RGB tiles (${N}x${N} circle grid), ${segCount} HUD segments, ${sparkCount} energy sparks`);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="450" viewBox="0 0 1200 450" role="img" aria-label="Abinesh S - AI and Data Science Student - Pixel Particle Portrait Reveal">
  <defs>
    <!-- Deep obsidian studio backdrop -->
    <radialGradient id="heroBg" cx="46%" cy="46%" r="76%">
      <stop offset="0%" stop-color="#0d0922"/>
      <stop offset="52%" stop-color="#05040f"/>
      <stop offset="100%" stop-color="#020205"/>
    </radialGradient>
    <radialGradient id="nebulaPurple" cx="18%" cy="42%" r="46%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.32"/>
      <stop offset="58%" stop-color="#581c87" stop-opacity="0.09"/>
      <stop offset="100%" stop-color="#020205" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="nebulaCyan" cx="84%" cy="68%" r="50%">
      <stop offset="0%" stop-color="#00f0ff" stop-opacity="0.24"/>
      <stop offset="58%" stop-color="#0e7490" stop-opacity="0.07"/>
      <stop offset="100%" stop-color="#020205" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="portraitAura" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#00f0ff" stop-opacity="0.44"/>
      <stop offset="48%" stop-color="#a855f7" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="coreChamber" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#0e1430"/>
      <stop offset="72%" stop-color="#060512"/>
      <stop offset="100%" stop-color="#020206"/>
    </radialGradient>
    <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#00f0ff"/>
      <stop offset="50%" stop-color="#a855f7"/>
      <stop offset="100%" stop-color="#00f0ff"/>
    </linearGradient>
    <linearGradient id="borderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.82"/>
      <stop offset="50%" stop-color="#00f0ff" stop-opacity="0.86"/>
      <stop offset="100%" stop-color="#a855f7" stop-opacity="0.72"/>
    </linearGradient>
    <linearGradient id="gridFade" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#00f0ff" stop-opacity="0"/>
      <stop offset="38%" stop-color="#a855f7" stop-opacity="0.17"/>
      <stop offset="100%" stop-color="#00f0ff" stop-opacity="0.28"/>
    </linearGradient>
    <linearGradient id="energyLine" gradientUnits="userSpaceOnUse" x1="416" y1="0" x2="956" y2="0">
      <stop offset="0%" stop-color="#a855f7"/>
      <stop offset="52%" stop-color="#00f0ff"/>
      <stop offset="100%" stop-color="#a855f7" stop-opacity="0.12"/>
    </linearGradient>
    <linearGradient id="portraitScanGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#00f0ff" stop-opacity="0"/>
      <stop offset="48%" stop-color="#00f0ff" stop-opacity="0.45"/>
      <stop offset="52%" stop-color="#f8fafc" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#a855f7" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="portraitVignette" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="74%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#050412" stop-opacity="0.32"/>
    </linearGradient>
    <linearGradient id="nameBaseGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="72%" stop-color="#f1f5f9"/>
      <stop offset="100%" stop-color="#e0f9ff"/>
    </linearGradient>
    <linearGradient id="nameLastGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#67e8f9"/>
      <stop offset="55%" stop-color="#00f0ff"/>
      <stop offset="100%" stop-color="#c084fc"/>
    </linearGradient>
    <linearGradient id="nameSweepGrad" gradientUnits="userSpaceOnUse" x1="200" y1="0" x2="380" y2="90">
      <stop offset="0%" stop-color="#00f0ff" stop-opacity="0"/>
      <stop offset="35%" stop-color="#c084fc" stop-opacity="0.32"/>
      <stop offset="50%" stop-color="#ffffff" stop-opacity="0.92"/>
      <stop offset="65%" stop-color="#00f0ff" stop-opacity="0.58"/>
      <stop offset="100%" stop-color="#00f0ff" stop-opacity="0"/>
      <animate attributeName="x1" values="240;960;960" keyTimes="0;0.24;1" dur="8s" begin="6.7s" repeatCount="indefinite"/>
      <animate attributeName="x2" values="400;1120;1120" keyTimes="0;0.24;1" dur="8s" begin="6.7s" repeatCount="indefinite"/>
    </linearGradient>
    <linearGradient id="bgBeamGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#00f0ff" stop-opacity="0"/>
      <stop offset="50%" stop-color="#a855f7" stop-opacity="0.055"/>
      <stop offset="100%" stop-color="#00f0ff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="wipeEdgeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#00f0ff" stop-opacity="0"/>
      <stop offset="50%" stop-color="#e0f9ff" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#a855f7" stop-opacity="0"/>
    </linearGradient>

    <filter id="heroGlowSoft" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="3.2" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="heroGlowText" x="-16%" y="-36%" width="132%" height="172%">
      <feGaussianBlur stdDeviation="4.5" result="blur"/>
      <feColorMatrix in="blur" type="matrix" values="0.38 0 0 0 0.22  0 0.72 0 0 0.14  0 0 1 0 0.44  0 0 0 0.42 0" result="glow"/>
      <feMerge><feMergeNode in="glow"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>

    <clipPath id="heroFrameClip"><rect x="2" y="2" width="1196" height="446" rx="20"/></clipPath>
    <clipPath id="portraitClip"><circle cx="0" cy="0" r="${R}"/></clipPath>
    <clipPath id="nameRevealClip">
      <rect x="410" y="130" width="0" height="90">
        <animate attributeName="width" values="0;450" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="5.75s" dur="0.95s" fill="freeze"/>
      </rect>
    </clipPath>

    <!-- PIXEL RECONSTRUCTION MASK: ${tileCount} real circular grid tiles -->
    <mask id="pxMask" maskUnits="userSpaceOnUse" x="-100" y="-100" width="200" height="200">
      <rect x="-100" y="-100" width="200" height="200" fill="#000"/>
      ${maskRects.join('')}
    </mask>

    <style>
      .status-blink { animation: statusPulse 2.4s ease-in-out infinite; }
      @keyframes statusPulse { 0%, 100% { opacity: 0.42; } 50% { opacity: 1; } }
    </style>
  </defs>

  <g clip-path="url(#heroFrameClip)">
    <rect width="1200" height="450" fill="url(#heroBg)"/>
    <rect width="1200" height="450" fill="url(#nebulaPurple)" opacity="0">
      <animate attributeName="opacity" values="0;1" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="0s" dur="1.4s" fill="freeze"/>
    </rect>
    <rect width="1200" height="450" fill="url(#nebulaCyan)" opacity="0">
      <animate attributeName="opacity" values="0;1" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="0.45s" dur="1.6s" fill="freeze"/>
    </rect>

    <!-- Perspective Cyber Grid Floor -->
    <g stroke="url(#gridFade)" stroke-width="0.85" opacity="0">
      <animate attributeName="opacity" values="0;0.9" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="5.8s" dur="1.4s" fill="freeze"/>
      ${vLines.join('\n      ')}
      ${hLines.join('\n      ')}
    </g>

    <g opacity="0">
      <animate attributeName="opacity" values="0;1" begin="5.9s" dur="1.2s" fill="freeze"/>
      <line x1="0" y1="302" x2="1200" y2="302" stroke="#a855f7" stroke-opacity="0.2" stroke-width="1"/>
      <line x1="260" y1="302" x2="940" y2="302" stroke="#00f0ff" stroke-opacity="0.32" stroke-width="1.2">
        <animate attributeName="opacity" values="0.22;0.72;0.22" dur="4.6s" begin="7.1s" repeatCount="indefinite"/>
      </line>
    </g>

    <!-- Neural Network Constellation -->
    <g>
      ${edgeSvg}
      ${pulseSvg}
      ${nodeSvg}
    </g>

    <!-- Subtle Ambient Diagonal Sheen -->
    <g opacity="0">
      <animate attributeName="opacity" values="0;1" begin="7.4s" dur="1s" fill="freeze"/>
      <polygon points="0,0 210,0 80,450 -130,450" fill="url(#bgBeamGrad)">
        <animateTransform attributeName="transform" type="translate" values="-300 0;1400 0" dur="12s" begin="7.6s" repeatCount="indefinite"/>
      </polygon>
    </g>
  </g>

  <!-- Outer Viewport Border & Corner Reticles -->
  <rect x="1.5" y="1.5" width="1197" height="447" rx="20" fill="none" stroke="url(#borderGrad)" stroke-width="1.3" stroke-opacity="0.22">
    <animate attributeName="stroke-opacity" values="0.18;0.64" begin="5.6s" dur="1.2s" fill="freeze"/>
  </rect>
  <path d="M26 2 H62 M2 26 V62 M1174 2 H1138 M1198 26 V62 M26 448 H62 M2 424 V388 M1174 448 H1138 M1198 424 V388" stroke="#00f0ff" stroke-width="1.8" stroke-linecap="round" fill="none" stroke-opacity="0">
    <animate attributeName="stroke-opacity" values="0;0.76" begin="5.8s" dur="0.9s" fill="freeze"/>
  </path>

  <!-- Top HUD Telemetry Strip -->
  <g transform="translate(36, 36)" opacity="0">
    <animate attributeName="opacity" values="0;1" begin="0.3s" dur="0.7s" fill="freeze"/>
    <circle class="status-blink" cx="6" cy="0" r="3.4" fill="#00f0ff"/>
    <text x="18" y="3.5" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10.2" letter-spacing="2" fill="#94a3b8">IDENTITY.LOCK  //  <tspan fill="#67e8f9">ABINESH-0</tspan></text>
  </g>
  <g transform="translate(1164, 36)" opacity="0">
    <animate attributeName="opacity" values="0;1" begin="6.1s" dur="0.8s" fill="freeze"/>
    <text text-anchor="end" y="3.5" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" letter-spacing="1.6" fill="#94a3b8">AI &amp; DATA SCIENCE  ·  <tspan fill="#d8b4fe">PORTFOLIO NODE 01</tspan></text>
  </g>

  <!-- ======================================================================= -->
  <!-- HOLOGRAPHIC PIXEL PARTICLE PORTRAIT HUB (Centered at 216, 224)          -->
  <!-- ======================================================================= -->
  <g clip-path="url(#heroFrameClip)">
  <g transform="translate(${PX}, ${PY})">
    <!-- Central Energy Glow -->
    <circle r="164" fill="url(#portraitAura)" opacity="0">
      <animate attributeName="opacity" values="0;0.88" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="0s" dur="1.1s" fill="freeze"/>
      <animate attributeName="opacity" values="0.88;0.66;1;0.82" dur="3.4s" begin="4.4s" fill="freeze"/>
      <animate attributeName="opacity" values="0.82;0.64;0.94;0.82" dur="5.2s" begin="7.8s" repeatCount="indefinite"/>
    </circle>

    <!-- 36-Segment Radial HUD Indicator Ring (Phase A) -->
    <g>
      ${hudSegments.join('\n      ')}
    </g>

    <!-- Outer Rotating Telemetry Ring -->
    <g opacity="0">
      <animate attributeName="opacity" values="0;1" begin="0.55s" dur="0.75s" fill="freeze"/>
      <g>
        <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="36s" repeatCount="indefinite"/>
        <circle r="130" fill="none" stroke="#00f0ff" stroke-opacity="0.52" stroke-width="1.4" stroke-dasharray="58 20 14 20 82 22"/>
        <circle cx="0" cy="-130" r="2.8" fill="#00f0ff" filter="url(#heroGlowSoft)"/>
        <circle cx="130" cy="0" r="2.2" fill="#c084fc"/>
        <circle cx="0" cy="130" r="2.6" fill="#00f0ff"/>
      </g>
    </g>

    <!-- Middle Counter-Rotating Purple Precision Ring -->
    <g opacity="0">
      <animate attributeName="opacity" values="0;1" begin="0.4s" dur="0.7s" fill="freeze"/>
      <g>
        <animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="24s" repeatCount="indefinite"/>
        <circle r="116" fill="none" stroke="#a855f7" stroke-opacity="0.75" stroke-width="1.9" stroke-dasharray="92 32 30 22"/>
        <path d="M0 -122 V-110 M0 110 V122 M-122 0 H-110 M110 0 H122" stroke="#e0f9ff" stroke-width="1.5" stroke-linecap="round"/>
      </g>
    </g>

    <!-- Dark Holographic Core Chamber (visible during initialization & disintegration) -->
    <circle r="${R + 1}" fill="url(#coreChamber)"/>
    <g stroke="#00f0ff" stroke-opacity="0.16" stroke-width="0.7" fill="none">
      <circle r="72" stroke-dasharray="4 6"/>
      <circle r="44" stroke-dasharray="3 5"/>
      <line x1="-92" y1="0" x2="92" y2="0"/>
      <line x1="0" y1="-92" x2="0" y2="92"/>
    </g>

    <!-- Inner Precision Circular Border (draws in Phase A) -->
    <circle r="101" fill="none" stroke="url(#ringGrad)" stroke-width="2.4" stroke-dasharray="635" stroke-dashoffset="635" filter="url(#heroGlowSoft)">
      <animate attributeName="stroke-dashoffset" values="635;0" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="0.18s" dur="1.05s" fill="freeze"/>
    </circle>

    <!-- PHASE B/C/D: REAL PHOTOGRAPH REVEALED THROUGH PIXEL MASK (shares single embedded image) -->
    <g clip-path="url(#portraitClip)">
      <use href="#realPortrait" mask="url(#pxMask)"/>
    </g>

    <!-- PHASE E (AND 100% COMPATIBILITY FALLBACK): RAZOR-SHARP FINAL PORTRAIT -->
    <g opacity="0">
      <animate attributeName="opacity" values="0;1" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="5.92s" dur="0.48s" fill="freeze"/>
      <g clip-path="url(#portraitClip)">
        <image id="realPortrait" href="${photoDataUri}" x="-98" y="-98" width="196" height="196" preserveAspectRatio="xMidYMid slice"/>
        <circle r="${R}" fill="url(#portraitVignette)"/>
        <!-- Occasional Subtle Idle Scanning Highlight -->
        <rect x="-98" y="-120" width="196" height="20" fill="url(#portraitScanGrad)" opacity="0">
          <animate attributeName="opacity" values="0;0.24;0;0" keyTimes="0;0.1;0.22;1" dur="10s" begin="8.2s" repeatCount="indefinite"/>
          <animate attributeName="y" values="-120;108;108;108" keyTimes="0;0.22;0.23;1" dur="10s" begin="8.2s" repeatCount="indefinite"/>
        </rect>
      </g>
      <circle r="${R}" fill="none" stroke="#00f0ff" stroke-opacity="0.34" stroke-width="1.3"/>
    </g>

    <!-- RGB-SAMPLED DISINTEGRATING & RECONSTRUCTING PIXEL PARTICLES -->
    <g>
      ${particleRects.join('')}
    </g>

    <!-- Holographic Energy Sparks (Phases C & D) -->
    <g>
      ${sparkRects.join('\n      ')}
    </g>

    <!-- PHASE D: Reconstruction Lock-In Shockwave Pulse -->
    <circle r="${R}" fill="none" stroke="#00f0ff" stroke-width="2.6" opacity="0" filter="url(#heroGlowSoft)">
      <animate attributeName="r" values="${R};166" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="6.08s" dur="0.95s" fill="freeze"/>
      <animate attributeName="opacity" values="0;0.95;0" keyTimes="0;0.12;1" begin="6.08s" dur="0.95s" fill="freeze"/>
      <animate attributeName="stroke-width" values="3.2;0.6" begin="6.08s" dur="0.95s" fill="freeze"/>
    </circle>
    <circle r="${R}" fill="none" stroke="#f8fafc" stroke-width="1.4" opacity="0">
      <animate attributeName="r" values="${R};152" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="6.16s" dur="0.72s" fill="freeze"/>
      <animate attributeName="opacity" values="0;0.78;0" keyTimes="0;0.15;1" begin="6.16s" dur="0.72s" fill="freeze"/>
    </circle>

    <!-- Restrained Ambient Floating Dust (Phase E Idle) -->
    <g>
      ${idleDust.join('\n      ')}
    </g>

    <!-- Minimal Holographic Identity Badge below Portrait -->
    <g transform="translate(-60, 162)" opacity="0">
      <animate attributeName="opacity" values="0;1" begin="6.25s" dur="0.55s" fill="freeze"/>
      <animateTransform attributeName="transform" type="translate" values="-60 170;-60 162" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="6.25s" dur="0.6s" fill="freeze"/>
      <rect width="120" height="24" rx="12" fill="#050510" stroke="#00f0ff" stroke-opacity="0.62" stroke-width="1.1"/>
      <circle class="status-blink" cx="16" cy="12" r="3" fill="#00f0ff"/>
      <text x="66" y="15.5" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9.2" font-weight="600" letter-spacing="1.4" fill="#e0f9ff">VERIFIED ID</text>
    </g>
  </g>
  </g>

  <!-- ======================================================================= -->
  <!-- NAME, IDENTITY, HEADLINE & TAGLINE REVEAL (Synced with Reconstruction)  -->
  <!-- ======================================================================= -->
  <g>
    <!-- Role Eyebrow Pill -->
    <g transform="translate(416, 96)" opacity="0">
      <animate attributeName="opacity" values="0;1" begin="6.55s" dur="0.55s" fill="freeze"/>
      <animateTransform attributeName="transform" type="translate" values="416 108;416 96" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="6.55s" dur="0.62s" fill="freeze"/>
      <rect width="272" height="28" rx="14" fill="#a855f7" fill-opacity="0.14" stroke="#c084fc" stroke-opacity="0.58" stroke-width="1"/>
      <circle class="status-blink" cx="16" cy="14" r="3" fill="#00f0ff"/>
      <text x="29" y="18" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10.5" font-weight="600" letter-spacing="1.6" fill="#f3e8ff">AI &amp; DATA SCIENCE STUDENT</text>
    </g>

    <!-- ABINESH S — Smooth Side Entry + Progressive Wipe + Specular Sweep -->
    <g opacity="0">
      <animate attributeName="opacity" values="0;1" begin="5.68s" dur="0.32s" fill="freeze"/>
      <animateTransform attributeName="transform" type="translate" values="38 0;0 0" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="5.68s" dur="1.05s" fill="freeze"/>
      <g clip-path="url(#nameRevealClip)">
        <text x="414" y="204" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="72" font-weight="800" letter-spacing="2.5" fill="url(#nameBaseGrad)" filter="url(#heroGlowText)">ABINESH <tspan fill="url(#nameLastGrad)">S</tspan></text>
        <text x="414" y="204" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="72" font-weight="800" letter-spacing="2.5" fill="url(#nameSweepGrad)" pointer-events="none">ABINESH S</text>
      </g>
      <rect x="410" y="140" width="24" height="72" fill="url(#wipeEdgeGrad)" opacity="0">
        <animate attributeName="x" values="402;842" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="5.75s" dur="0.95s" fill="freeze"/>
        <animate attributeName="opacity" values="0;0.9;0.9;0" keyTimes="0;0.1;0.82;1" begin="5.75s" dur="0.95s" fill="freeze"/>
      </rect>
    </g>

    <!-- Glowing Underline Light Trail -->
    <g>
      <line x1="416" y1="224" x2="956" y2="224" stroke="url(#energyLine)" stroke-width="2" stroke-linecap="round" stroke-dasharray="540" stroke-dashoffset="540">
        <animate attributeName="stroke-dashoffset" values="540;0" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="6.25s" dur="0.88s" fill="freeze"/>
      </line>
      <line x1="416" y1="224" x2="956" y2="224" stroke="#00f0ff" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="110 540" opacity="0" filter="url(#heroGlowSoft)">
        <animate attributeName="opacity" values="0;0.95" begin="7.1s" dur="0.4s" fill="freeze"/>
        <animate attributeName="stroke-dashoffset" from="650" to="0" dur="4.2s" begin="7.1s" repeatCount="indefinite"/>
      </line>
    </g>

    <!-- Handle & Public Location -->
    <g transform="translate(416, 252)" opacity="0">
      <animate attributeName="opacity" values="0;1" begin="6.76s" dur="0.55s" fill="freeze"/>
      <animateTransform attributeName="transform" type="translate" values="416 262;416 252" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="6.76s" dur="0.62s" fill="freeze"/>
      <text font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="13" letter-spacing="1.2" fill="#94a3b8">
        <tspan fill="#00f0ff">@abinesh-0</tspan>
        <tspan fill="#475569">  //  </tspan>
        <tspan fill="#cbd5e1">Coimbatore, Tamil Nadu, India</tspan>
      </text>
    </g>

    <!-- Supporting Headline -->
    <g transform="translate(416, 286)" opacity="0">
      <animate attributeName="opacity" values="0;1" begin="7.0s" dur="0.58s" fill="freeze"/>
      <animateTransform attributeName="transform" type="translate" values="416 298;416 286" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="7.0s" dur="0.65s" fill="freeze"/>
      <text font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="19.5" font-weight="600" letter-spacing="0.2" fill="#f8fafc">Exploring AI, ML &amp; Software Development</text>
    </g>

    <!-- Tagline -->
    <g transform="translate(416, 312)" opacity="0">
      <animate attributeName="opacity" values="0;1" begin="7.22s" dur="0.58s" fill="freeze"/>
      <animateTransform attributeName="transform" type="translate" values="416 324;416 312" keyTimes="0;1" calcMode="spline" keySplines="${EASE}" begin="7.22s" dur="0.65s" fill="freeze"/>
      <text font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" font-size="16" font-weight="400" fill="#cbd5e1">Building the Future, One Project at a Time.</text>
    </g>

    <!-- Verified Skill Chips -->
    ${chipSvg}
  </g>

  <g transform="translate(1164, 424)" opacity="0">
    <animate attributeName="opacity" values="0;0.7" begin="7.6s" dur="0.8s" fill="freeze"/>
    <text text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" letter-spacing="1.6" fill="#64748b">HOLOGRAPHIC IDENTITY INTERFACE  //  GITHUB.COM/ABINESH-0</text>
  </g>
</svg>`;
}

// ---------------------------------------------------------------------------
// 2. ANIMATED TYPING HEADLINE (960 x 72) — Pure SVG clipPath + gliding caret
// ---------------------------------------------------------------------------
function buildTypingHeadline() {
  const lines = [
    { text: 'AI & Data Science Student', w: 295 },
    { text: 'Exploring AI, ML & Software Development', w: 460 },
    { text: 'Python · Flask · SQL · Artificial Intelligence', w: 540 },
    { text: 'Building the Future, One Project at a Time.', w: 505 },
  ];
  const n = lines.length;
  const totalDur = 16; // 4s per line

  const defs = lines
    .map((ln, i) => {
      const start = i / n;
      const typeEnd = start + 0.11;
      const holdEnd = start + 0.215;
      const fadeEnd = start + 0.24;
      const kt = `0;${start.toFixed(4)};${typeEnd.toFixed(4)};${holdEnd.toFixed(4)};${fadeEnd.toFixed(4)};1`;
      const vals = `0;0;${ln.w};${ln.w};0;0`;
      return `    <clipPath id="typClip${i}">
      <rect x="64" y="16" width="0" height="40">
        <animate attributeName="width" values="${vals}" keyTimes="${kt}" dur="${totalDur}s" repeatCount="indefinite"/>
      </rect>
    </clipPath>`;
    })
    .join('\n');

  const textEls = lines
    .map((ln, i) => {
      const start = i / n;
      const onStart = start + 0.002;
      const holdEnd = start + 0.215;
      const fadeEnd = start + 0.24;
      const kt = `0;${start.toFixed(4)};${onStart.toFixed(4)};${holdEnd.toFixed(4)};${fadeEnd.toFixed(4)};1`;
      return `    <g clip-path="url(#typClip${i})">
      <text x="64" y="43" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="18.5" font-weight="600" letter-spacing="0.3" fill="#e0f9ff">${esc(ln.text)}</text>
      <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="${kt}" dur="${totalDur}s" repeatCount="indefinite"/>
    </g>`;
    })
    .join('\n');

  // Synchronized gliding caret x-position
  const caretTimes = ['0'];
  const caretXs = ['68'];
  lines.forEach((ln, i) => {
    const start = i / n;
    const typeEnd = start + 0.11;
    const holdEnd = start + 0.215;
    const fadeEnd = start + 0.24;
    if (i > 0) {
      caretTimes.push(start.toFixed(4));
      caretXs.push('68');
    }
    caretTimes.push(typeEnd.toFixed(4), holdEnd.toFixed(4), fadeEnd.toFixed(4));
    caretXs.push(String(64 + ln.w + 6), String(64 + ln.w + 6), '68');
  });
  caretTimes.push('1');
  caretXs.push('68');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="72" viewBox="0 0 960 72" role="img" aria-label="Animated role headline">
  <defs>
    <linearGradient id="typBg" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#05050d"/>
      <stop offset="50%" stop-color="#0c0820"/>
      <stop offset="100%" stop-color="#05050d"/>
    </linearGradient>
    <linearGradient id="typBorder" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.25"/>
      <stop offset="25%" stop-color="#a855f7" stop-opacity="0.8"/>
      <stop offset="50%" stop-color="#00f0ff" stop-opacity="0.95"/>
      <stop offset="75%" stop-color="#a855f7" stop-opacity="0.8"/>
      <stop offset="100%" stop-color="#a855f7" stop-opacity="0.25"/>
    </linearGradient>
${defs}
    <style>
      .caret-blink { animation: cBlink 0.75s step-end infinite; }
      @keyframes cBlink { 0%, 100% { opacity: 1; } 50% { opacity: 0.15; } }
    </style>
  </defs>

  <rect x="8" y="8" width="944" height="56" rx="14" fill="url(#typBg)" stroke="url(#typBorder)" stroke-width="1.2"/>
  <path d="M22 8 H42 M8 22 V42 M938 8 H918 M952 22 V42 M22 64 H42 M938 64 H918" stroke="#00f0ff" stroke-width="1.5" stroke-opacity="0.65" stroke-linecap="round" fill="none"/>

  <text x="32" y="43" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="19" font-weight="700" fill="#00f0ff">&gt;_</text>
${textEls}
  <rect class="caret-blink" x="68" y="25" width="9" height="22" rx="1.5" fill="#00f0ff" fill-opacity="0.95">
    <animate attributeName="x" values="${caretXs.join(';')}" keyTimes="${caretTimes.join(';')}" dur="${totalDur}s" repeatCount="indefinite"/>
  </rect>

  <g transform="translate(918, 36)">
    <circle cx="-54" cy="0" r="3" fill="#00f0ff">
      <animate attributeName="opacity" values="0.3;1;0.3" dur="1.8s" repeatCount="indefinite"/>
    </circle>
    <text x="0" y="3.5" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9.5" letter-spacing="1.4" fill="#c084fc">ACTIVE</text>
  </g>
</svg>`;
}

// ---------------------------------------------------------------------------
// 3. ANIMATED DIVIDER (1200 x 26)
// ---------------------------------------------------------------------------
function buildDivider() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="26" viewBox="0 0 1200 26" role="presentation">
  <defs>
    <linearGradient id="divTrack" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0"/>
      <stop offset="30%" stop-color="#a855f7" stop-opacity="0.45"/>
      <stop offset="50%" stop-color="#00f0ff" stop-opacity="0.9"/>
      <stop offset="70%" stop-color="#a855f7" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#a855f7" stop-opacity="0"/>
    </linearGradient>
    <filter id="divGlow" x="-40%" y="-100%" width="180%" height="300%">
      <feGaussianBlur stdDeviation="2.5" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <line x1="60" y1="13" x2="1140" y2="13" stroke="url(#divTrack)" stroke-width="1.2"/>
  <line x1="600" y1="13" x2="1100" y2="13" stroke="#00f0ff" stroke-width="2" stroke-linecap="round" stroke-dasharray="60 500" filter="url(#divGlow)">
    <animate attributeName="stroke-dashoffset" from="60" to="-500" dur="3.4s" repeatCount="indefinite"/>
  </line>
  <line x1="600" y1="13" x2="100" y2="13" stroke="#c084fc" stroke-width="2" stroke-linecap="round" stroke-dasharray="60 500" filter="url(#divGlow)">
    <animate attributeName="stroke-dashoffset" from="60" to="-500" dur="3.4s" repeatCount="indefinite"/>
  </line>
  <g transform="translate(600, 13)">
    <rect x="-5" y="-5" width="10" height="10" transform="rotate(45)" fill="#05050d" stroke="#00f0ff" stroke-width="1.4"/>
    <circle r="2" fill="#c084fc">
      <animate attributeName="opacity" values="0.35;1;0.35" dur="2.2s" repeatCount="indefinite"/>
    </circle>
  </g>
</svg>`;
}

// ---------------------------------------------------------------------------
// 4. SECTION HEADERS (1100 x 52)
// ---------------------------------------------------------------------------
function buildSectionHeader(file, index, title, subtitle, accent = '#00f0ff') {
  const sec = accent === '#00f0ff' ? '#a855f7' : '#00f0ff';
  const id = file.replaceAll(/[^a-z0-9]/gi, '');
  writeSvg(
    file,
    `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="52" viewBox="0 0 1100 52" role="img" aria-label="${esc(title)}">
  <defs>
    <linearGradient id="sh${id}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.9"/>
      <stop offset="45%" stop-color="${sec}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${sec}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="4" y="10" width="48" height="28" rx="6" fill="#0b091c" stroke="${accent}" stroke-opacity="0.65" stroke-width="1.1"/>
  <text x="28" y="28.5" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="12" font-weight="700" letter-spacing="1.2" fill="${accent}">${esc(index)}</text>
  <text x="66" y="27" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="18" font-weight="800" letter-spacing="2" fill="#f8fafc">${esc(title)}</text>
  <text x="66" y="42" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" letter-spacing="1.4" fill="#94a3b8">${esc(subtitle)}</text>
  <line x1="4" y1="49" x2="1096" y2="49" stroke="url(#sh${id})" stroke-width="1.2"/>
  <line x1="4" y1="49" x2="1096" y2="49" stroke="${accent}" stroke-width="2" stroke-linecap="round" stroke-dasharray="110 1100">
    <animate attributeName="stroke-dashoffset" from="110" to="-1100" dur="4.8s" repeatCount="indefinite"/>
  </line>
  <circle cx="1086" cy="24" r="3" fill="${accent}">
    <animate attributeName="opacity" values="0.3;1;0.3" dur="2.2s" repeatCount="indefinite"/>
  </circle>
</svg>`
  );
}

// ---------------------------------------------------------------------------
// 5. ABOUT PANEL WITH NEURAL TOPOLOGY (1100 x 236)
// ---------------------------------------------------------------------------
function buildAboutPanel() {
  // Neural network mini-topology on the right side
  const layers = [
    [ { x: 752, y: 66 }, { x: 752, y: 118 }, { x: 752, y: 170 } ],
    [ { x: 858, y: 50 }, { x: 858, y: 95 }, { x: 858, y: 141 }, { x: 858, y: 186 } ],
    [ { x: 964, y: 74 }, { x: 964, y: 118 }, { x: 964, y: 162 } ],
    [ { x: 1044, y: 118 } ],
  ];
  const nnEdges = [];
  for (let l = 0; l < layers.length - 1; l++) {
    for (const a of layers[l]) {
      for (const b of layers[l + 1]) {
        const col = (l + Math.round(a.y + b.y)) % 2 === 0 ? '#a855f7' : '#00f0ff';
        nnEdges.push(`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${col}" stroke-opacity="0.28" stroke-width="1"/>`);
      }
    }
  }
  const nnSignals = [
    { d: 'M752,66 L858,95 L964,74 L1044,118', c: '#00f0ff', dur: '3.2s', beg: '0s' },
    { d: 'M752,118 L858,141 L964,162 L1044,118', c: '#c084fc', dur: '3.8s', beg: '0.8s' },
    { d: 'M752,170 L858,50 L964,118 L1044,118', c: '#00f0ff', dur: '4.1s', beg: '1.6s' },
  ];
  const sigSvg = nnSignals
    .map(
      (s) =>
        `<circle r="2.8" fill="${s.c}" filter="url(#abGlow)">
      <animateMotion dur="${s.dur}" begin="${s.beg}" repeatCount="indefinite" path="${s.d}"/>
    </circle>`
    )
    .join('\n    ');

  const nnNodes = layers
    .flat()
    .map(
      (n, i) =>
        `<circle cx="${n.x}" cy="${n.y}" r="${i === 10 ? 9 : 6}" fill="#080616" stroke="${i === 10 ? '#00f0ff' : i % 2 === 0 ? '#a855f7' : '#00f0ff'}" stroke-width="1.8"/>
    <circle cx="${n.x}" cy="${n.y}" r="${i === 10 ? 3.5 : 2.3}" fill="${i % 2 === 0 ? '#c084fc' : '#00f0ff'}">
      <animate attributeName="opacity" values="0.35;1;0.35" dur="${(2.2 + (i % 4) * 0.45).toFixed(2)}s" repeatCount="indefinite"/>
    </circle>`
    )
    .join('\n    ');

  writeSvg(
    'about-panel.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="236" viewBox="0 0 1100 236" role="img" aria-label="About Abinesh S - Developer Profile Terminal">
  <defs>
    <linearGradient id="abBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#05050d"/>
      <stop offset="55%" stop-color="#0a071c"/>
      <stop offset="100%" stop-color="#040711"/>
    </linearGradient>
    <linearGradient id="abBorder" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.75"/>
      <stop offset="50%" stop-color="#00f0ff" stop-opacity="0.8"/>
      <stop offset="100%" stop-color="#a855f7" stop-opacity="0.75"/>
    </linearGradient>
    <filter id="abGlow" x="-80%" y="-80%" width="260%" height="260%">
      <feGaussianBlur stdDeviation="2.8" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <radialGradient id="abOrb" cx="85%" cy="50%" r="35%">
      <stop offset="0%" stop-color="#00f0ff" stop-opacity="0.16"/>
      <stop offset="60%" stop-color="#a855f7" stop-opacity="0.1"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect x="1" y="1" width="1098" height="234" rx="16" fill="url(#abBg)" stroke="url(#abBorder)" stroke-width="1.2"/>
  <rect x="1" y="1" width="1098" height="234" rx="16" fill="url(#abOrb)"/>

  <!-- Terminal Top Bar -->
  <line x1="1" y1="38" x2="690" y2="38" stroke="#1f1c3a" stroke-width="1"/>
  <line x1="690" y1="1" x2="690" y2="235" stroke="#1f1c3a" stroke-width="1" stroke-dasharray="4 4"/>
  <circle cx="24" cy="20" r="4.5" fill="#a855f7"/>
  <circle cx="40" cy="20" r="4.5" fill="#00f0ff"/>
  <circle cx="56" cy="20" r="4.5" fill="#475569"/>
  <text x="74" y="24" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11" letter-spacing="1.2" fill="#94a3b8">abinesh-0@neural-core  //  profile.json</text>

  <!-- Terminal Content (Strictly Verified Facts) -->
  <g font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="13.5">
    <text x="28" y="66" fill="#64748b">{</text>
    <text x="48" y="92"><tspan fill="#c084fc">"name"</tspan><tspan fill="#64748b">:</tspan>        <tspan fill="#e0f9ff">"Abinesh S"</tspan><tspan fill="#64748b">,</tspan></text>
    <text x="48" y="116"><tspan fill="#c084fc">"github"</tspan><tspan fill="#64748b">:</tspan>      <tspan fill="#67e8f9">"@abinesh-0"</tspan><tspan fill="#64748b">,</tspan></text>
    <text x="48" y="140"><tspan fill="#c084fc">"role"</tspan><tspan fill="#64748b">:</tspan>        <tspan fill="#e0f9ff">"AI &amp; Data Science Student"</tspan><tspan fill="#64748b">,</tspan></text>
    <text x="48" y="164"><tspan fill="#c084fc">"location"</tspan><tspan fill="#64748b">:</tspan>    <tspan fill="#e2e8f0">"Coimbatore, Tamil Nadu, India"</tspan><tspan fill="#64748b">,</tspan></text>
    <text x="48" y="188"><tspan fill="#c084fc">"mission"</tspan><tspan fill="#64748b">:</tspan>     <tspan fill="#a5f3fc">"Building the Future, One Project at a Time."</tspan></text>
    <text x="28" y="212" fill="#64748b">}</text>
  </g>

  <!-- Right Panel: Animated Neural Network Topology -->
  <text x="896" y="26" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" letter-spacing="1.8" fill="#94a3b8">NEURAL PIPELINE TOPOLOGY</text>
  <g>
    ${nnEdges.join('\n    ')}
    ${sigSvg}
    ${nnNodes}
  </g>
  <text x="752" y="212" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" letter-spacing="1" fill="#64748b">INPUT</text>
  <text x="858" y="212" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" letter-spacing="1" fill="#64748b">HIDDEN</text>
  <text x="964" y="212" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" letter-spacing="1" fill="#64748b">MODEL</text>
  <text x="1044" y="212" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" letter-spacing="1" fill="#00f0ff">BUILD</text>

  <!-- HUD Corner Brackets -->
  <path d="M18 1 H34 M1 18 V34 M1082 1 H1066 M1099 18 V34 M18 235 H34 M1 218 V202 M1082 235 H1066 M1099 218 V202" stroke="#00f0ff" stroke-opacity="0.6" stroke-width="1.6" stroke-linecap="round" fill="none"/>
</svg>`
  );
}

// ---------------------------------------------------------------------------
// 6. FLOATING TECHNOLOGY ICON CONSTELLATION (1100 x 284) — EXACT 9 SKILLS
// ---------------------------------------------------------------------------
function skillIcon(key, c) {
  switch (key) {
    case 'python':
      return `<path d="M-8,-10 h10 a5,5 0 0 1 5,5 v5 h-10 a4,4 0 0 1 -4,-4 v-2 a4,4 0 0 1 -1,-4 z" fill="none" stroke="${c}" stroke-width="1.8"/>
              <path d="M8,10 h-10 a5,5 0 0 1 -5,-5 v-5 h10 a4,4 0 0 1 4,4 v2 a4,4 0 0 1 1,4 z" fill="none" stroke="#c084fc" stroke-width="1.8"/>
              <circle cx="-3" cy="-6" r="1.4" fill="${c}"/><circle cx="3" cy="6" r="1.4" fill="#c084fc"/>`;
    case 'html':
      return `<path d="M-5,-6 l-6,6 l6,6 M5,-6 l6,6 l-6,6 M2,-8 l-4,16" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'css':
      return `<path d="M-9,-10 h18 l-2,17 l-7,3 l-7,-3 z" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>
              <path d="M-5,-4 h10 l-1,5 h-7 l0.5,4 l3.5,1.5 l3.5,-1.5" fill="none" stroke="#e0f9ff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'sql':
      return `<ellipse cx="0" cy="-7" rx="9" ry="3.8" fill="none" stroke="${c}" stroke-width="1.7"/>
              <path d="M-9,-7 v14 c0,2.1 4,3.8 9,3.8 s9,-1.7 9,-3.8 v-14" fill="none" stroke="${c}" stroke-width="1.7"/>
              <path d="M-9,0 c0,2.1 4,3.8 9,3.8 s9,-1.7 9,-3.8" fill="none" stroke="#c084fc" stroke-width="1.4"/>`;
    case 'flask':
      return `<path d="M-4,-10 h8 M-3,-10 v5 l-7,12 a2.5,2.5 0 0 0 2.2,3.7 h15.6 a2.5,2.5 0 0 0 2.2,-3.7 l-7,-12 v-5" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
              <line x1="-6.2" y1="4" x2="6.2" y2="4" stroke="#00f0ff" stroke-width="1.5"/>`;
    case 'ai':
      return `<circle cx="0" cy="0" r="3.5" fill="${c}"/>
              <circle cx="-9" cy="-6" r="2.2" fill="#c084fc"/><circle cx="9" cy="-6" r="2.2" fill="#00f0ff"/>
              <circle cx="-9" cy="6" r="2.2" fill="#00f0ff"/><circle cx="9" cy="6" r="2.2" fill="#c084fc"/>
              <path d="M-7,-5 l5,3.5 M7,-5 l-5,3.5 M-7,5 l5,-3.5 M7,5 l-5,-3.5" stroke="${c}" stroke-width="1.3" stroke-opacity="0.8"/>`;
    case 'ml':
      return `<polyline points="-10,7 -4,2 2,4 9,-7" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="-4" cy="2" r="2" fill="#c084fc"/><circle cx="2" cy="4" r="2" fill="#c084fc"/><circle cx="9" cy="-7" r="2.3" fill="${c}"/>`;
    case 'oop':
      return `<polygon points="0,-10 9,-5 9,5 0,10 -9,5 -9,-5" fill="none" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>
              <polyline points="-9,-5 0,0 9,-5 M0,0 v10" fill="none" stroke="#c084fc" stroke-width="1.4" stroke-linejoin="round"/>`;
    case 'git':
      return `<circle cx="-6" cy="-7" r="2.6" fill="none" stroke="${c}" stroke-width="1.7"/>
              <circle cx="-6" cy="7" r="2.6" fill="none" stroke="${c}" stroke-width="1.7"/>
              <circle cx="7" cy="-2" r="2.6" fill="none" stroke="#c084fc" stroke-width="1.7"/>
              <path d="M-6,-4.4 v8.8 M-3.4,-7 c5,0 6,2 7.8,3.6" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`;
    default:
      return `<circle cx="0" cy="0" r="6" fill="none" stroke="${c}" stroke-width="1.8"/>`;
  }
}

function buildSkillsMatrix() {
  const row1 = [
    { name: 'Python', tag: 'LANGUAGE', key: 'python', c: '#00f0ff' },
    { name: 'HTML', tag: 'MARKUP', key: 'html', c: '#a855f7' },
    { name: 'CSS', tag: 'STYLING', key: 'css', c: '#22d3ee' },
    { name: 'SQL', tag: 'DATABASE', key: 'sql', c: '#c084fc' },
    { name: 'Flask', tag: 'FRAMEWORK', key: 'flask', c: '#00f0ff' },
  ];
  const row2 = [
    { name: 'Artificial Intelligence', tag: 'FOCUS', key: 'ai', c: '#00f0ff', w: 244 },
    { name: 'Machine Learning', sub: '(Beginner)', tag: 'LEARNING', key: 'ml', c: '#a855f7', w: 238 },
    { name: 'Object-Oriented', sub: 'Programming', tag: 'CONCEPT', key: 'oop', c: '#22d3ee', w: 238 },
    { name: 'Git & GitHub', tag: 'WORKFLOW', key: 'git', c: '#c084fc', w: 224 },
  ];

  // Row 1 layout: 5 tiles of width 196, gap 16 -> 5*196 + 4*16 = 1044 -> startX = 28
  const r1Nodes = row1.map((s, i) => {
    const x = 28 + i * 212;
    const y = 34;
    const dur = (3.4 + (i % 3) * 0.6).toFixed(1);
    const amp = i % 2 === 0 ? -5 : 5;
    return `
    <g transform="translate(${x}, ${y})">
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 ${amp}; 0 0" dur="${dur}s" begin="${(i * 0.35).toFixed(2)}s" repeatCount="indefinite" calcMode="spline" keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"/>
        <rect width="196" height="94" rx="14" fill="#080716" fill-opacity="0.94" stroke="${s.c}" stroke-opacity="0.48" stroke-width="1.2"/>
        <rect x="0" y="14" width="3" height="66" rx="1.5" fill="${s.c}" fill-opacity="0.9"/>
        <g transform="translate(36, 47)">
          <circle r="21" fill="#0d0b22" stroke="${s.c}" stroke-opacity="0.55" stroke-width="1.2"/>
          ${skillIcon(s.key, s.c)}
        </g>
        <text x="70" y="45" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="16" font-weight="700" fill="#f8fafc">${esc(s.name)}</text>
        <text x="70" y="63" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9.5" letter-spacing="1.4" fill="${s.c}">${esc(s.tag)}</text>
      </g>
    </g>`;
  });

  // Row 2 layout: total width = 244+238+238+224 + 3*20 = 1004 -> startX = 48
  let r2x = 48;
  const r2Nodes = row2.map((s, i) => {
    const x = r2x;
    r2x += s.w + 20;
    const y = 158;
    const dur = (3.8 + (i % 3) * 0.55).toFixed(1);
    const amp = i % 2 === 0 ? 5 : -5;
    const labelSvg = s.sub
      ? `<text x="68" y="41" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="14.5" font-weight="700" fill="#f8fafc">${esc(s.name)}</text>
         <text x="68" y="59" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="13.5" font-weight="600" fill="#cbd5e1">${esc(s.sub)}</text>
         <text x="68" y="76" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" letter-spacing="1.4" fill="${s.c}">${esc(s.tag)}</text>`
      : `<text x="68" y="46" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="14.5" font-weight="700" fill="#f8fafc">${esc(s.name)}</text>
         <text x="68" y="65" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9.5" letter-spacing="1.4" fill="${s.c}">${esc(s.tag)}</text>`;
    return `
    <g transform="translate(${x}, ${y})">
      <g>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 ${amp}; 0 0" dur="${dur}s" begin="${(i * 0.4 + 0.2).toFixed(2)}s" repeatCount="indefinite" calcMode="spline" keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"/>
        <rect width="${s.w}" height="96" rx="14" fill="#080716" fill-opacity="0.94" stroke="${s.c}" stroke-opacity="0.48" stroke-width="1.2"/>
        <rect x="0" y="14" width="3" height="68" rx="1.5" fill="${s.c}" fill-opacity="0.9"/>
        <g transform="translate(36, 48)">
          <circle r="21" fill="#0d0b22" stroke="${s.c}" stroke-opacity="0.55" stroke-width="1.2"/>
          ${skillIcon(s.key, s.c)}
        </g>
        ${labelSvg}
      </g>
    </g>`;
  });

  writeSvg(
    'skills-matrix.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="284" viewBox="0 0 1100 284" role="img" aria-label="Confirmed skills and technologies for Abinesh S">
  <defs>
    <linearGradient id="skBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#04040b"/>
      <stop offset="50%" stop-color="#09071a"/>
      <stop offset="100%" stop-color="#04060f"/>
    </linearGradient>
    <radialGradient id="skGlow1" cx="20%" cy="25%" r="55%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#04040b" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="skGlow2" cx="82%" cy="78%" r="55%">
      <stop offset="0%" stop-color="#00f0ff" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#04040b" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect x="1" y="1" width="1098" height="282" rx="16" fill="url(#skBg)" stroke="#242046" stroke-width="1"/>
  <rect x="1" y="1" width="1098" height="282" rx="16" fill="url(#skGlow1)"/>
  <rect x="1" y="1" width="1098" height="282" rx="16" fill="url(#skGlow2)"/>

  <!-- Animated Circuit Backbone connecting both rows -->
  <g fill="none" stroke-width="1.2">
    <path d="M126 81 H974" stroke="#00f0ff" stroke-opacity="0.22" stroke-dasharray="6 8">
      <animate attributeName="stroke-dashoffset" from="0" to="-28" dur="2.6s" repeatCount="indefinite"/>
    </path>
    <path d="M170 206 H940" stroke="#a855f7" stroke-opacity="0.22" stroke-dasharray="6 8">
      <animate attributeName="stroke-dashoffset" from="0" to="28" dur="2.8s" repeatCount="indefinite"/>
    </path>
    <path d="M338 128 V158 M550 128 V158 M762 128 V158" stroke="#00f0ff" stroke-opacity="0.2" stroke-dasharray="3 5"/>
  </g>

  ${r1Nodes.join('')}
  ${r2Nodes.join('')}

  <text x="550" y="272" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9.5" letter-spacing="1.6" fill="#64748b">CONFIRMED TOOLKIT &amp; FOUNDATIONS  ·  NO ARTIFICIAL PROFICIENCY METRICS</text>
</svg>`
  );
}

// ---------------------------------------------------------------------------
// 7. SIX CUSTOM ANIMATED PROJECT CARDS (540 x 244 each)
// ---------------------------------------------------------------------------
function projectIcon(key, accent, sec) {
  switch (key) {
    case 'macrosnap':
      return `<rect x="-11" y="-8" width="22" height="16" rx="3.5" fill="none" stroke="${accent}" stroke-width="1.7"/>
              <circle cx="0" cy="0" r="4.5" fill="none" stroke="${sec}" stroke-width="1.6"/>
              <path d="M-5,-8 l1.8,-3 h6.4 l1.8,3" fill="none" stroke="${accent}" stroke-width="1.5" stroke-linejoin="round"/>
              <circle cx="7.5" cy="-4.5" r="1.2" fill="${accent}"/>`;
    case 'resume':
      return `<path d="M-8,-11 h11 l5,5 v17 h-16 z" fill="none" stroke="${accent}" stroke-width="1.7" stroke-linejoin="round"/>
              <path d="M3,-11 v5 h5" fill="none" stroke="${sec}" stroke-width="1.5"/>
              <line x1="-4.5" y1="-1" x2="4.5" y2="-1" stroke="${sec}" stroke-width="1.5" stroke-linecap="round"/>
              <line x1="-4.5" y1="3.5" x2="4.5" y2="3.5" stroke="${accent}" stroke-width="1.5" stroke-linecap="round"/>
              <line x1="-4.5" y1="8" x2="1.5" y2="8" stroke="${sec}" stroke-width="1.5" stroke-linecap="round"/>`;
    case 'paddy':
      return `<path d="M0,12 C-1,4 -7,-4 -1,-12 C6,-5 8,4 0,12 z" fill="none" stroke="${accent}" stroke-width="1.7" stroke-linejoin="round"/>
              <path d="M0,12 C0,4 0,-2 -1,-10" fill="none" stroke="${sec}" stroke-width="1.4" stroke-linecap="round"/>
              <path d="M-9,5 C-5,4 -3,6 0,8 M9,2 C5,2 3,4 0,6" fill="none" stroke="${accent}" stroke-width="1.5" stroke-linecap="round"/>`;
    case 'studylens':
      return `<circle cx="-2" cy="-2" r="8" fill="none" stroke="${accent}" stroke-width="1.8"/>
              <line x1="4" y1="4" x2="11" y2="11" stroke="${sec}" stroke-width="2.2" stroke-linecap="round"/>
              <path d="M-5.5,-2 h7 M-2,-5.5 v7" stroke="${sec}" stroke-width="1.3" stroke-linecap="round"/>`;
    case 'mystery':
      return `<circle cx="-3" cy="-3" r="6" fill="none" stroke="${accent}" stroke-width="1.8"/>
              <path d="M2,1 l8,8 M7,6 l3,-3 M4.5,3.5 l2.5,-2.5" fill="none" stroke="${sec}" stroke-width="1.8" stroke-linecap="round"/>
              <circle cx="-3" cy="-3" r="1.8" fill="${sec}"/>`;
    case 'medikiosk':
      return `<rect x="-10" y="-10" width="20" height="20" rx="5" fill="none" stroke="${accent}" stroke-width="1.7"/>
              <path d="M0,-5.5 v11 M-5.5,0 h11" stroke="${sec}" stroke-width="2.3" stroke-linecap="round"/>`;
    default:
      return `<circle cx="0" cy="0" r="8" fill="none" stroke="${accent}" stroke-width="1.7"/>`;
  }
}

const PROJECTS = [
  {
    file: 'projects/macrosnap-ai-vision-chatbot.svg',
    title: 'MacroSnap AI Vision',
    badge: 'VISION AI',
    repoLabel: 'macrosnap-ai-vision-chatbot',
    line1: 'AI vision chatbot analyzing food images for estimated',
    line2: 'calories and macronutrient insights (protein, carbs, fat).',
    tags: ['Python', 'Streamlit', 'Gemini API'],
    icon: 'macrosnap',
    accent: '#00f0ff',
    sec: '#a855f7',
    delay: '0s',
  },
  {
    file: 'projects/ai-resume-analyzer.svg',
    title: 'AI Resume Analyzer',
    badge: 'WEB / NLP',
    repoLabel: 'ai-resume-analyzer',
    line1: 'Resume analysis platform with OTP auth, career matching,',
    line2: 'skill-gap analysis, roadmaps, and OCR PDF handling.',
    tags: ['Flask', 'PostgreSQL', 'Tesseract', 'Docker'],
    icon: 'resume',
    accent: '#a855f7',
    sec: '#00f0ff',
    delay: '1.1s',
  },
  {
    file: 'projects/PaddyCare-Chatbot.svg',
    title: 'PaddyCare Chatbot',
    badge: 'AGRITECH AI',
    repoLabel: 'PaddyCare-Chatbot',
    line1: 'Agricultural assistant analyzing paddy crop & field photos',
    line2: 'with guidance in Tamil, Tanglish, and English.',
    tags: ['Python', 'Streamlit', 'Gemini Vision'],
    icon: 'paddy',
    accent: '#22d3ee',
    sec: '#c084fc',
    delay: '2.2s',
  },
  {
    file: 'projects/StudyLens_AI.svg',
    title: 'StudyLens AI',
    badge: 'EDTECH AI',
    repoLabel: 'StudyLens_AI',
    line1: 'Multimodal study assistant reading notes, diagrams &',
    line2: 'question papers for exam-oriented explanations.',
    tags: ['Python', 'Streamlit', 'Gemini'],
    icon: 'studylens',
    accent: '#c084fc',
    sec: '#00f0ff',
    delay: '3.1s',
  },
  {
    file: 'projects/AI-Mystery-Room.svg',
    title: 'AI Mystery Room',
    badge: 'FULL-STACK AI',
    repoLabel: 'AI-Mystery-Room',
    line1: 'Evidence-driven detective game with Gemini-generated',
    line2: 'cases, suspects & timelines; solutions stay server-side.',
    tags: ['React', 'Express', 'MongoDB', 'Gemini'],
    icon: 'mystery',
    accent: '#00f0ff',
    sec: '#a855f7',
    delay: '4.0s',
  },
  {
    file: 'projects/Medikiosk.svg',
    title: 'MediKiosk (SIH 26047)',
    badge: 'MEDTECH AI',
    repoLabel: 'Medikiosk',
    line1: 'Multilingual (English/Tamil) patient case-taking prototype',
    line2: 'with adaptive questioning, voice & local-first AI.',
    tags: ['Python', 'Flask', 'SQLAlchemy', 'Ollama'],
    icon: 'medikiosk',
    accent: '#a855f7',
    sec: '#22d3ee',
    delay: '5.0s',
  },
];

function buildProjectCards() {
  for (const p of PROJECTS) {
    const id = p.icon;
    let tx = 24;
    const tagSvg = p.tags
      .map((tag) => {
        const w = Math.max(58, tag.length * 7.4 + 20);
        const x = tx;
        tx += w + 8;
        return `
    <g transform="translate(${x}, 158)">
      <rect width="${w}" height="24" rx="6" fill="#0d0b20" stroke="${p.accent}" stroke-opacity="0.42" stroke-width="0.9"/>
      <text x="${w / 2}" y="15.5" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" font-weight="600" fill="#e2e8f0">${esc(tag)}</text>
    </g>`;
      })
      .join('');

    writeSvg(
      p.file,
      `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="242" viewBox="0 0 540 242" role="img" aria-label="${esc(p.title)} - ${esc(p.line1)} ${esc(p.line2)}">
  <defs>
    <linearGradient id="bg_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#05050d"/>
      <stop offset="55%" stop-color="#0a081e"/>
      <stop offset="100%" stop-color="#040712"/>
    </linearGradient>
    <linearGradient id="bd_${id}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${p.accent}" stop-opacity="0.82"/>
      <stop offset="55%" stop-color="#1e1b3a" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="${p.sec}" stop-opacity="0.72"/>
    </linearGradient>
    <radialGradient id="gl_${id}" cx="12%" cy="8%" r="65%">
      <stop offset="0%" stop-color="${p.accent}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#05050d" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="sh_${id}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${p.accent}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${p.accent}" stop-opacity="0.09"/>
      <stop offset="100%" stop-color="${p.accent}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="cl_${id}"><rect x="1" y="1" width="538" height="240" rx="15"/></clipPath>
    <style>
      .sheen_${id} { animation: sheenMove_${id} 7.2s ease-in-out infinite; animation-delay: ${p.delay}; }
      @keyframes sheenMove_${id} {
        0%, 62% { transform: translateX(-200px); }
        100% { transform: translateX(640px); }
      }
    </style>
  </defs>

  <g clip-path="url(#cl_${id})">
    <rect width="540" height="242" fill="url(#bg_${id})"/>
    <rect width="540" height="242" fill="url(#gl_${id})"/>
    <!-- subtle tech grid dots -->
    <g fill="${p.accent}" fill-opacity="0.16">
      <circle cx="482" cy="120" r="1"/><circle cx="500" cy="120" r="1"/><circle cx="518" cy="120" r="1"/>
      <circle cx="482" cy="138" r="1"/><circle cx="500" cy="138" r="1"/><circle cx="518" cy="138" r="1"/>
    </g>
    <!-- holographic sweep -->
    <polygon class="sheen_${id}" points="0,0 110,0 40,242 -70,242" fill="url(#sh_${id})"/>
  </g>

  <!-- Outer neon border -->
  <rect x="0.8" y="0.8" width="538.4" height="240.4" rx="15" fill="none" stroke="url(#bd_${id})" stroke-width="1.3"/>
  <!-- Top energy bar -->
  <rect x="24" y="0.5" width="96" height="2.4" rx="1.2" fill="${p.accent}">
    <animate attributeName="opacity" values="0.5;1;0.5" dur="3.2s" begin="${p.delay}" repeatCount="indefinite"/>
  </rect>
  <!-- HUD Corner brackets -->
  <path d="M16 1 H30 M1 16 V30 M524 1 H510 M539 16 V30 M16 241 H30 M1 226 V212 M524 241 H510 M539 226 V212" stroke="${p.sec}" stroke-opacity="0.55" stroke-width="1.4" stroke-linecap="round" fill="none"/>

  <!-- Domain Vector Icon -->
  <g transform="translate(50, 50)">
    <rect x="-26" y="-26" width="52" height="52" rx="13" fill="#0d0b22" stroke="${p.accent}" stroke-opacity="0.5" stroke-width="1.2"/>
    ${projectIcon(p.icon, p.accent, p.sec)}
  </g>

  <!-- Title & Repo Subtitle -->
  <text x="90" y="45" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="18.5" font-weight="800" letter-spacing="0.3" fill="#f8fafc">${esc(p.title)}</text>
  <text x="90" y="64" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10.5" fill="#94a3b8">abinesh-0/${esc(p.repoLabel)}</text>

  <!-- Category Pill -->
  <g transform="translate(412, 26)">
    <rect width="104" height="23" rx="11.5" fill="${p.accent}" fill-opacity="0.12" stroke="${p.accent}" stroke-opacity="0.5" stroke-width="0.9"/>
    <text x="52" y="15" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="700" letter-spacing="1.1" fill="${p.accent}">${esc(p.badge)}</text>
  </g>

  <!-- Verified Description -->
  <text x="24" y="112" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="13.5" fill="#cbd5e1">${esc(p.line1)}</text>
  <text x="24" y="133" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="13.5" fill="#cbd5e1">${esc(p.line2)}</text>

  <!-- Verified Tech Tags -->
  ${tagSvg}

  <!-- Bottom Action Strip -->
  <line x1="24" y1="199" x2="516" y2="199" stroke="#1e1b3a" stroke-width="1"/>
  <circle cx="30" cy="218" r="3.4" fill="${p.accent}">
    <animate attributeName="opacity" values="0.35;1;0.35" dur="2.1s" begin="${p.delay}" repeatCount="indefinite"/>
  </circle>
  <text x="42" y="222" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" letter-spacing="1.1" fill="#94a3b8">PUBLIC REPOSITORY</text>
  <text x="516" y="222" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10.5" font-weight="700" letter-spacing="1.2" fill="${p.accent}">EXPLORE REPO  →</text>
</svg>`
    );
  }
}

// ---------------------------------------------------------------------------
// 8. CUSTOM ANIMATED FOOTER (1200 x 192)
// ---------------------------------------------------------------------------
function buildFooter() {
  const dots = [
    [120, 148], [240, 126], [360, 152], [490, 134], [600, 156],
    [710, 132], [840, 150], [960, 124], [1080, 146],
  ];
  const risingDots = dots
    .map(
      ([x, y], i) =>
        `<circle cx="${x}" cy="${y}" r="${i % 2 === 0 ? 1.8 : 1.3}" fill="${i % 2 === 0 ? '#00f0ff' : '#c084fc'}" opacity="0.6">
      <animate attributeName="cy" values="${y};${y - 54};${y}" dur="${(5 + (i % 4) * 1.1).toFixed(1)}s" repeatCount="indefinite"/>
      <animate attributeName="opacity" values="0;0.85;0" dur="${(5 + (i % 4) * 1.1).toFixed(1)}s" repeatCount="indefinite"/>
    </circle>`
    )
    .join('\n    ');

  writeSvg(
    'footer.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="192" viewBox="0 0 1200 192" role="img" aria-label="Abinesh S - Footer">
  <defs>
    <linearGradient id="ftBg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#030309"/>
      <stop offset="100%" stop-color="#09061b"/>
    </linearGradient>
    <linearGradient id="ftWave1" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.18"/>
      <stop offset="50%" stop-color="#00f0ff" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#a855f7" stop-opacity="0.18"/>
    </linearGradient>
    <linearGradient id="ftWave2" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#00f0ff" stop-opacity="0.12"/>
      <stop offset="50%" stop-color="#a855f7" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#00f0ff" stop-opacity="0.12"/>
    </linearGradient>
    <linearGradient id="ftWaveStroke" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.1"/>
      <stop offset="50%" stop-color="#00f0ff" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#a855f7" stop-opacity="0.1"/>
    </linearGradient>
    <clipPath id="ftClip"><rect x="1" y="1" width="1198" height="190" rx="18"/></clipPath>
  </defs>

  <g clip-path="url(#ftClip)">
    <rect width="1200" height="192" fill="url(#ftBg)"/>

    <!-- Morphing Neon Wave Layers -->
    <path fill="url(#ftWave2)">
      <animate attributeName="d" dur="9s" repeatCount="indefinite"
        values="M0,126 C220,90 420,162 640,124 C860,86 1040,152 1200,118 L1200,192 L0,192 Z;
                M0,112 C240,156 440,86 640,130 C840,170 1030,96 1200,126 L1200,192 L0,192 Z;
                M0,126 C220,90 420,162 640,124 C860,86 1040,152 1200,118 L1200,192 L0,192 Z"/>
    </path>

    <path fill="url(#ftWave1)">
      <animate attributeName="d" dur="7s" repeatCount="indefinite"
        values="M0,138 C200,172 400,104 620,140 C840,176 1020,106 1200,136 L1200,192 L0,192 Z;
                M0,146 C210,108 420,174 620,130 C820,90 1020,164 1200,134 L1200,192 L0,192 Z;
                M0,138 C200,172 400,104 620,140 C840,176 1020,106 1200,136 L1200,192 L0,192 Z"/>
    </path>

    <!-- Crisp Glowing Crest Line -->
    <path fill="none" stroke="url(#ftWaveStroke)" stroke-width="1.8">
      <animate attributeName="d" dur="7s" repeatCount="indefinite"
        values="M0,138 C200,172 400,104 620,140 C840,176 1020,106 1200,136;
                M0,146 C210,108 420,174 620,130 C820,90 1020,164 1200,134;
                M0,138 C200,172 400,104 620,140 C840,176 1020,106 1200,136"/>
    </path>

    <!-- Rising micro-particles -->
    ${risingDots}
  </g>

  <rect x="0.8" y="0.8" width="1198.4" height="190.4" rx="18" fill="none" stroke="#242048" stroke-width="1.1"/>
  <path d="M22 1 H54 M1 22 V48 M1178 1 H1146 M1199 22 V48" stroke="#00f0ff" stroke-opacity="0.55" stroke-width="1.5" stroke-linecap="round" fill="none"/>

  <!-- Center Signature -->
  <g transform="translate(600, 56)">
    <line x1="-190" y1="0" x2="-46" y2="0" stroke="#a855f7" stroke-opacity="0.45" stroke-width="1"/>
    <line x1="46" y1="0" x2="190" y2="0" stroke="#00f0ff" stroke-opacity="0.45" stroke-width="1"/>
    <rect x="-8" y="-8" width="16" height="16" rx="3" transform="rotate(45)" fill="#070514" stroke="#00f0ff" stroke-width="1.5"/>
    <circle r="3" fill="#c084fc">
      <animate attributeName="opacity" values="0.35;1;0.35" dur="2s" repeatCount="indefinite"/>
    </circle>
  </g>

  <text x="600" y="92" text-anchor="middle" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="16" font-weight="800" letter-spacing="3" fill="#f8fafc">ABINESH S  <tspan fill="#00f0ff">·</tspan>  <tspan fill="#c084fc">@ABINESH-0</tspan></text>
  <text x="600" y="114" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11.5" letter-spacing="0.8" fill="#cbd5e1">Exploring AI, ML &amp; Software Development  |  Building the Future, One Project at a Time.</text>

  <g transform="translate(495, 160)">
    <circle cx="0" cy="0" r="3" fill="#00f0ff">
      <animate attributeName="opacity" values="0.35;1;0.35" dur="1.8s" repeatCount="indefinite"/>
    </circle>
    <text x="12" y="3.5" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9.5" letter-spacing="1.8" fill="#94a3b8">END OF TRANSMISSION  //  GITHUB.COM/ABINESH-0</text>
  </g>
</svg>`
  );
}

// ---------------------------------------------------------------------------
// RUN ALL GENERATORS
// ---------------------------------------------------------------------------
writeSvg('hero-banner.svg', buildHeroBanner());
writeSvg('typing-headline.svg', buildTypingHeadline());
writeSvg('divider.svg', buildDivider());

buildSectionHeader('section-about.svg', '01', 'NEURAL PROFILE', 'IDENTITY, FOCUS & ARCHITECTURE', '#00f0ff');
buildSectionHeader('section-skills.svg', '02', 'CORE STACK & FOUNDATIONS', 'CONFIRMED SKILLS & TOOLING', '#a855f7');
buildSectionHeader('section-projects.svg', '03', 'FEATURED SYSTEMS', 'SIX VERIFIED PUBLIC REPOSITORIES', '#00f0ff');
buildSectionHeader('section-analytics.svg', '04', 'LIVE GITHUB TELEMETRY', 'REAL-TIME PUBLIC API METRICS', '#a855f7');
buildSectionHeader('section-contributions.svg', '05', 'CONTRIBUTION MATRIX', 'AUTOMATED NEON SNAKE VISUALIZATION', '#00f0ff');
buildSectionHeader('section-connect.svg', '06', 'ESTABLISH UPLINK', 'PUBLIC PROFILE & PROFESSIONAL LINKS', '#a855f7');

buildAboutPanel();
buildSkillsMatrix();
buildProjectCards();
buildFooter();
