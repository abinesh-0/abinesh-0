import fs from 'node:fs';
import path from 'node:path';

const USER = process.env.GITHUB_USER || 'abinesh-0';
const TOKEN = process.env.GITHUB_TOKEN || '';
const OUT_DIR = path.resolve(process.argv[2] || 'assets');
const DATA_OUT = process.argv[3] ? path.resolve(process.argv[3]) : null;

const headers = {
  'User-Agent': 'abinesh-0-analytics-generator',
  Accept: 'application/vnd.github+json',
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

async function fetchJson(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} ${res.statusText} for ${url}`);
  }
  return res.json();
}

function esc(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function fmtBytes(bytes) {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${(bytes / 1_000).toFixed(1)} KB`;
  return `${bytes} B`;
}

function fmtMonthYear(iso) {
  const d = new Date(iso);
  return d.toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function fmtDateUtc(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

const LANG_COLORS = {
  Python: '#00f0ff',
  HTML: '#a855f7',
  JavaScript: '#38bdf8',
  CSS: '#c084fc',
  SQL: '#22d3ee',
  Dockerfile: '#818cf8',
  Batchfile: '#64748b',
  TypeScript: '#0ea5e9',
  'Jupyter Notebook': '#e879f9',
  Shell: '#2dd4bf',
};

function langColor(name, idx) {
  if (LANG_COLORS[name]) return LANG_COLORS[name];
  const fallback = ['#00f0ff', '#a855f7', '#38bdf8', '#c084fc', '#22d3ee', '#818cf8'];
  return fallback[idx % fallback.length];
}

function renderOverviewSvg(stats) {
  const updated = fmtDateUtc();
  const joined = fmtMonthYear(stats.created_at);
  const tiles = [
    { label: 'PUBLIC REPOS', value: String(stats.public_repos), accent: '#00f0ff', x: 24, y: 74, w: 158 },
    { label: 'TOTAL STARS', value: String(stats.total_stars), accent: '#a855f7', x: 192, y: 74, w: 158 },
    { label: 'TOTAL FORKS', value: String(stats.total_forks), accent: '#22d3ee', x: 360, y: 74, w: 156 },
    { label: 'FOLLOWERS', value: String(stats.followers), accent: '#c084fc', x: 24, y: 146, w: 158 },
    { label: 'FOLLOWING', value: String(stats.following), accent: '#38bdf8', x: 192, y: 146, w: 158 },
    { label: 'ACTIVE SINCE', value: joined, accent: '#a855f7', x: 360, y: 146, w: 156 },
  ];

  const tileSvg = tiles
    .map(
      (t, i) => `
    <g transform="translate(${t.x}, ${t.y})">
      <rect width="${t.w}" height="60" rx="10" fill="#0b0a18" fill-opacity="0.92" stroke="${t.accent}" stroke-opacity="0.28" stroke-width="1"/>
      <rect x="0" y="10" width="3" height="40" rx="1.5" fill="${t.accent}">
        <animate attributeName="opacity" values="0.45;1;0.45" dur="${(3 + i * 0.4).toFixed(1)}s" repeatCount="indefinite"/>
      </rect>
      <text x="14" y="23" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9.5" letter-spacing="1.4" fill="#94a3b8">${esc(t.label)}</text>
      <text x="14" y="46" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="${t.value.length > 6 ? 17 : 22}" font-weight="700" fill="#f8fafc">${esc(t.value)}</text>
    </g>`
    )
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="238" viewBox="0 0 540 238" role="img" aria-label="GitHub Analytics Overview for ${esc(stats.login)}">
  <defs>
    <linearGradient id="ovBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#05050d"/>
      <stop offset="50%" stop-color="#09071a"/>
      <stop offset="100%" stop-color="#04060f"/>
    </linearGradient>
    <linearGradient id="ovBorder" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.8"/>
      <stop offset="50%" stop-color="#00f0ff" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#a855f7" stop-opacity="0.8"/>
    </linearGradient>
    <radialGradient id="ovGlow" cx="15%" cy="0%" r="75%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#05050d" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="ovGlow2" cx="95%" cy="100%" r="70%">
      <stop offset="0%" stop-color="#00f0ff" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#05050d" stop-opacity="0"/>
    </radialGradient>
    <style>
      .pulse-dot { animation: dotPulse 2.2s ease-in-out infinite; }
      @keyframes dotPulse { 0%,100% { opacity: 0.45; } 50% { opacity: 1; } }
      .scan { animation: scanMove 6s linear infinite; }
      @keyframes scanMove { 0% { transform: translateX(-180px); } 100% { transform: translateX(620px); } }
    </style>
    <clipPath id="ovClip"><rect x="1" y="1" width="538" height="236" rx="14"/></clipPath>
  </defs>

  <g clip-path="url(#ovClip)">
    <rect width="540" height="238" fill="url(#ovBg)"/>
    <rect width="540" height="238" fill="url(#ovGlow)"/>
    <rect width="540" height="238" fill="url(#ovGlow2)"/>
    <g stroke="#1e1b3a" stroke-opacity="0.35" stroke-width="0.6">
      <line x1="0" y1="62" x2="540" y2="62"/>
      <line x1="0" y1="214" x2="540" y2="214"/>
    </g>
    <rect class="scan" y="0" width="120" height="2" fill="#00f0ff" fill-opacity="0.7"/>
  </g>

  <rect x="0.75" y="0.75" width="538.5" height="236.5" rx="14" fill="none" stroke="url(#ovBorder)" stroke-width="1.2" stroke-opacity="0.65"/>

  <!-- HUD Corner Accents -->
  <path d="M16 1 H28 M1 16 V28 M524 1 H512 M539 16 V28 M16 237 H28 M1 222 V210 M524 237 H512 M539 222 V210" stroke="#00f0ff" stroke-width="1.5" stroke-opacity="0.6" stroke-linecap="round" fill="none"/>

  <!-- Header -->
  <circle class="pulse-dot" cx="28" cy="33" r="4.5" fill="#00f0ff"/>
  <circle cx="28" cy="33" r="8" fill="none" stroke="#00f0ff" stroke-opacity="0.35" stroke-width="1"/>
  <text x="45" y="31" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="14" font-weight="700" letter-spacing="0.8" fill="#f1f5f9">GITHUB TELEMETRY</text>
  <text x="45" y="46" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" letter-spacing="1" fill="#94a3b8">@${esc(stats.login)}  ·  LIVE PUBLIC API DATA</text>
  <rect x="444" y="21" width="72" height="22" rx="11" fill="#00f0ff" fill-opacity="0.1" stroke="#00f0ff" stroke-opacity="0.45" stroke-width="0.9"/>
  <text x="480" y="35.5" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" letter-spacing="1" fill="#67e8f9">VERIFIED</text>

  ${tileSvg}

  <text x="24" y="229" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" letter-spacing="0.8" fill="#64748b">SOURCE: api.github.com/users/${esc(stats.login)}</text>
  <text x="516" y="229" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" letter-spacing="0.8" fill="#64748b">UPDATED ${esc(updated)}</text>
</svg>
`;
}

function renderLanguagesSvg(stats) {
  const updated = fmtDateUtc();
  const entries = Object.entries(stats.languages)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const totalBytes = Object.values(stats.languages).reduce((a, b) => a + b, 0) || 1;
  const maxBarWidth = 310;

  const rows = entries
    .map(([lang, bytes], idx) => {
      const share = ((bytes / totalBytes) * 100);
      const pctText = share < 0.1 ? '<0.1%' : `${share.toFixed(1)}%`;
      const targetW = Math.max(8, Math.round((share / 100) * maxBarWidth));
      const color = langColor(lang, idx);
      const y = 78 + idx * 27;
      return `
    <g transform="translate(24, ${y})">
      <circle cx="5" cy="6" r="4" fill="${color}"/>
      <text x="16" y="10" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11" font-weight="600" fill="#e2e8f0">${esc(lang)}</text>
      <rect x="118" y="2" width="${maxBarWidth}" height="9" rx="4.5" fill="#13122a" stroke="#262348" stroke-width="0.7"/>
      <rect x="118" y="2" width="${targetW}" height="9" rx="4.5" fill="${color}" fill-opacity="0.92">
        <animate attributeName="width" from="0" to="${targetW}" dur="${(0.9 + idx * 0.15).toFixed(2)}s" fill="freeze" calcMode="spline" keySplines="0.22 1 0.36 1"/>
      </rect>
      <text x="492" y="10" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10.5" fill="#cbd5e1">${esc(pctText)}</text>
    </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="238" viewBox="0 0 540 238" role="img" aria-label="Repository Language Breakdown for ${esc(stats.login)}">
  <defs>
    <linearGradient id="lgBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#05050d"/>
      <stop offset="50%" stop-color="#0b071c"/>
      <stop offset="100%" stop-color="#040711"/>
    </linearGradient>
    <linearGradient id="lgBorder" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#00f0ff" stop-opacity="0.8"/>
      <stop offset="50%" stop-color="#a855f7" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#00f0ff" stop-opacity="0.8"/>
    </linearGradient>
    <radialGradient id="lgGlow" cx="85%" cy="10%" r="75%">
      <stop offset="0%" stop-color="#00f0ff" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#05050d" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="lgGlow2" cx="10%" cy="100%" r="70%">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="#05050d" stop-opacity="0"/>
    </radialGradient>
    <style>
      .pulse-dot { animation: dotPulse 2.4s ease-in-out infinite; }
      @keyframes dotPulse { 0%,100% { opacity: 0.45; } 50% { opacity: 1; } }
      .scan2 { animation: scanMove2 6.8s linear infinite; }
      @keyframes scanMove2 { 0% { transform: translateX(620px); } 100% { transform: translateX(-180px); } }
    </style>
    <clipPath id="lgClip"><rect x="1" y="1" width="538" height="236" rx="14"/></clipPath>
  </defs>

  <g clip-path="url(#lgClip)">
    <rect width="540" height="238" fill="url(#lgBg)"/>
    <rect width="540" height="238" fill="url(#lgGlow)"/>
    <rect width="540" height="238" fill="url(#lgGlow2)"/>
    <g stroke="#1e1b3a" stroke-opacity="0.35" stroke-width="0.6">
      <line x1="0" y1="62" x2="540" y2="62"/>
      <line x1="0" y1="214" x2="540" y2="214"/>
    </g>
    <rect class="scan2" y="0" width="120" height="2" fill="#a855f7" fill-opacity="0.75"/>
  </g>

  <rect x="0.75" y="0.75" width="538.5" height="236.5" rx="14" fill="none" stroke="url(#lgBorder)" stroke-width="1.2" stroke-opacity="0.65"/>

  <!-- HUD Corner Accents -->
  <path d="M16 1 H28 M1 16 V28 M524 1 H512 M539 16 V28 M16 237 H28 M1 222 V210 M524 237 H512 M539 222 V210" stroke="#a855f7" stroke-width="1.5" stroke-opacity="0.6" stroke-linecap="round" fill="none"/>

  <!-- Header -->
  <circle class="pulse-dot" cx="28" cy="33" r="4.5" fill="#a855f7"/>
  <circle cx="28" cy="33" r="8" fill="none" stroke="#a855f7" stroke-opacity="0.35" stroke-width="1"/>
  <text x="45" y="31" font-family="system-ui, -apple-system, 'Segoe UI', sans-serif" font-size="14" font-weight="700" letter-spacing="0.8" fill="#f1f5f9">REPOSITORY CODE SHARE</text>
  <text x="45" y="46" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="10" letter-spacing="1" fill="#94a3b8">BY BYTE VOLUME ACROSS PUBLIC REPOS</text>
  <rect x="434" y="21" width="82" height="22" rx="11" fill="#a855f7" fill-opacity="0.12" stroke="#a855f7" stroke-opacity="0.5" stroke-width="0.9"/>
  <text x="475" y="35.5" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" font-weight="600" letter-spacing="1" fill="#d8b4fe">${esc(fmtBytes(totalBytes))}</text>

  ${rows}

  <text x="24" y="229" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" letter-spacing="0.8" fill="#64748b">ACTUAL REPO BYTES · NOT SKILL PROFICIENCY</text>
  <text x="516" y="229" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="9" letter-spacing="0.8" fill="#64748b">UPDATED ${esc(updated)}</text>
</svg>
`;
}

async function main() {
  const user = await fetchJson(`https://api.github.com/users/${USER}`);
  const repos = await fetchJson(`https://api.github.com/users/${USER}/repos?per_page=100&type=owner`);

  const languages = {};
  let totalStars = 0;
  let totalForks = 0;

  for (const repo of repos) {
    if (repo.fork) continue;
    totalStars += repo.stargazers_count || 0;
    totalForks += repo.forks_count || 0;
    try {
      const repoLangs = await fetchJson(repo.languages_url);
      for (const [k, v] of Object.entries(repoLangs)) {
        languages[k] = (languages[k] || 0) + v;
      }
    } catch (err) {
      console.warn(`Skipping languages for ${repo.name}: ${err.message}`);
    }
  }

  const stats = {
    login: user.login,
    public_repos: user.public_repos,
    total_stars: totalStars,
    total_forks: totalForks,
    followers: user.followers,
    following: user.following,
    created_at: user.created_at,
    languages,
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'analytics-overview.svg'), renderOverviewSvg(stats), 'utf8');
  fs.writeFileSync(path.join(OUT_DIR, 'analytics-languages.svg'), renderLanguagesSvg(stats), 'utf8');

  if (DATA_OUT) {
    fs.writeFileSync(DATA_OUT, JSON.stringify(stats, null, 2), 'utf8');
  }

  console.log('Generated analytics SVGs:', JSON.stringify(stats, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
