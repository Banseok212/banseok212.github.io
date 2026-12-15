// ── Dark mode toggle ──
document.querySelector('.theme-toggle')?.addEventListener('click', () => {
  const root = document.documentElement;
  const dark = root.dataset.theme
    ? root.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
});

// ─────────────────────────────────────────────
// Pixel sprites — every microbe is drawn here as a grid of letters.
// Letter → colour comes from PAL. "." is transparent.
// ─────────────────────────────────────────────
const PAL = {
  K: '#1b1631', // outline
  W: '#fff6e0', // eye white / shine
  P: '#ff7aa2', H: '#ffc2d4', p: '#d9466f',   // E. coli — gram-negative pink
  V: '#2ce8b5', v: '#139c7c', A: '#b8ffe9',   // virus — mint
  S: '#ffd23f', s: '#e0a100',                 // spikes / DNA gold
  M: '#9fb4d8', m: '#5f74a3', T: '#c8d6ee',   // phage — steel
  C: '#9b6cff', c: '#6a3fd1', L: '#d2bfff',   // coccus — gram-positive purple
  Y: '#ffb067', y: '#d9762b', O: '#ffe0bd',   // yeast — amber
  B: '#ff6b57', b: '#c63d2c',                 // DNA red strand
  G: '#2ce8b5', g: '#139c7c',                 // DNA mint strand
};

// Round body helper: outline circle with shading, highlight and optional face
function blob(r, body, shade, light, face = true) {
  const n = r * 2 + 1, g = [];
  for (let y = 0; y < n; y++) {
    let row = '';
    for (let x = 0; x < n; x++) {
      const d = Math.hypot(x - r, y - r);
      if (d > r + 0.35) row += '.';
      else if (d > r - 0.75) row += 'K';
      else if (x + y > n + r * 0.5) row += shade;
      else if (Math.hypot(x - r * 0.55, y - r * 0.55) < r * 0.28) row += light;
      else row += body;
    }
    g.push(row.split(''));
  }
  if (face) {
    const ey = Math.round(r * 0.95), ex1 = Math.round(r * 0.7), ex2 = Math.round(r * 1.3);
    for (const ex of [ex1, ex2]) { g[ey][ex] = 'W'; g[ey][ex + 1] = 'K'; g[ey + 1][ex] = 'W'; g[ey + 1][ex + 1] = 'K'; }
  }
  return g.map(r => r.join(''));
}

function spiky(r, body, shade, light) {          // virus: blob + knobbed spikes
  const pad = 3, core = blob(r, body, shade, light), n = core.length + pad * 2;
  const g = Array.from({ length: n }, () => Array(n).fill('.'));
  core.forEach((row, y) => row.split('').forEach((ch, x) => { if (ch !== '.') g[y + pad][x + pad] = ch; }));
  const c = (n - 1) / 2;
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    const tx = Math.round(c + Math.cos(a) * (r + 2)), ty = Math.round(c + Math.sin(a) * (r + 2));
    const sx = Math.round(c + Math.cos(a) * (r + 1)), sy = Math.round(c + Math.sin(a) * (r + 1));
    if (g[sy][sx] === '.') g[sy][sx] = 'K';
    g[ty][tx] = 'S';
  }
  return g.map(r => r.join(''));
}

const SPRITES = {
  ecoli: [
    '.....KKKKKKKKKK.....',
    '...KKPPPPPPPPPPKK...',
    '..KPPHHHPPPPPPPPPK..',
    '.KPPHHPPPPPPPPPPPPK.',
    'KPPHPPPPPWKPPPWKPPPK',
    'KPPPPPPPPWKPPPWKPPPK',
    'KPPPPPPPPPPPPPPPPPPK',
    'KPPPPPPPPPPKKPPPPPpK',
    '.KpPPPPPPPPPPPPPPpK.',
    '..KppPPPPPPPPPPppK..',
    '...KKppppppppppKK...',
    '.....KKKKKKKKKK.....',
  ],
  phage: [
    '.....KKK.....',
    '...KKMMMKK...',
    '..KMTMMMMMK..',
    '.KMTMMMMMMMK.',
    '.KMMMMMMMMMK.',
    '.KMMWKMMWKMK.',
    '.KMMWKMMWKMK.',
    '..KmMMMMMmK..',
    '...KKmmmKK...',
    '.....KKK.....',
    '.....KTK.....',
    '.....KmK.....',
    '.....KTK.....',
    '.....KmK.....',
    '....KKKKK....',
    '...K.K.K.K...',
    '..K..K.K..K..',
    '.K...K.K...K.',
  ],
  dna: [
    '.KK...KK.',
    '.KBK.KGK.',
    '..KBKGK..',
    '...KSK...',
    '..KGKBK..',
    '.KGSSSBK.',
    '.KGK.KBK.',
    '.KGSSSBK.',
    '..KGKBK..',
    '...KSK...',
    '..KBKGK..',
    '.KBK.KGK.',
    '.KK...KK.',
  ],
  virus: spiky(5, 'V', 'v', 'A'),
  coccus: blob(6, 'C', 'c', 'L'),
  coccusSmall: blob(3, 'C', 'c', 'L', false),
  yeast: (() => {                       // budding yeast: mother + bud
    const big = blob(6, 'Y', 'y', 'O'), bud = blob(3, 'Y', 'y', 'O', false);
    const g = Array.from({ length: 13 }, () => Array(20).fill('.'));
    big.forEach((row, y) => row.split('').forEach((ch, x) => { if (ch !== '.') g[y][x] = ch; }));
    bud.forEach((row, y) => row.split('').forEach((ch, x) => { if (ch !== '.') g[y + 1][x + 12] = ch; }));
    return g.map(r => r.join(''));
  })(),
  // Spirochete (Borrelia): a coiled worm, built from a sine wave
  spiro: (() => {
    const w = 26, h = 9, g = Array.from({ length: h }, () => Array(w).fill('.'));
    for (let x = 1; x < w - 1; x++) {
      const y = Math.round(4 + Math.sin(x / 1.6) * 2.6);
      g[y][x] = x > w - 5 ? 'K' : 'S';
      if (g[y - 1]) g[y - 1][x] = g[y - 1][x] === '.' ? 'K' : g[y - 1][x];
      if (g[y + 1]) g[y + 1][x] = g[y + 1][x] === '.' ? 'K' : g[y + 1][x];
    }
    g[Math.round(4 + Math.sin((w - 4) / 1.6) * 2.6)][w - 4] = 'W';
    return g.map(r => r.join(''));
  })(),
};

// Pre-render each sprite once into a tiny canvas
const spriteCache = {};
function spriteCanvas(name) {
  if (spriteCache[name]) return spriteCache[name];
  const rows = SPRITES[name], h = rows.length, w = Math.max(...rows.map(r => r.length));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, i) => {
    if (ch !== '.' && PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect(i, y, 1, 1); }
  }));
  return (spriteCache[name] = c);
}

// Small sprite badges in cards, headings, 404: <canvas class="sprite" data-sprite="virus">
document.querySelectorAll('canvas.sprite[data-sprite]').forEach(el => {
  const src = spriteCanvas(el.dataset.sprite in SPRITES ? el.dataset.sprite : 'coccus');
  const scale = +(el.dataset.scale || 4);
  el.width = src.width * scale; el.height = src.height * scale;
  const x = el.getContext('2d'); x.imageSmoothingEnabled = false;
  x.drawImage(src, 0, 0, el.width, el.height);
});

// ─────────────────────────────────────────────
// Hero: a side-scrolling stage. Agar ground, colony hills,
// floating microbes, and an E. coli runner that collects DNA.
// Click / tap the stage to jump.
// ─────────────────────────────────────────────
(() => {
  const canvas = document.querySelector('.hero-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scoreEl = document.getElementById('hud-score');
  let W, H, S, groundY, t = 0, score = 0, last = 0;
  let stars = [], hills = [], floaters = [], coins = [], sparks = [];
  const hero = { x: 0, y: 0, vy: 0, onGround: true };

  const rnd = (a, b) => a + Math.random() * (b - a);
  const FLOAT_KINDS = ['virus', 'phage', 'coccus', 'spiro', 'yeast', 'coccusSmall', 'virus'];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    S = innerWidth < 640 ? 3 : 4;                       // size of one "pixel"
    canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    W = Math.ceil(canvas.clientWidth / S); H = Math.ceil(canvas.clientHeight / S);
    groundY = H - 22;
    hero.x = Math.round(W * (innerWidth < 640 ? 0.12 : 0.62)); hero.y = groundY - 12;
    stars = Array.from({ length: Math.round(W * H / 260) }, () => ({ x: rnd(0, W), y: rnd(0, groundY - 30), p: rnd(0, 6), c: Math.random() < 0.2 ? '#ffd23f' : '#8f86c9' }));
    hills = [];
    for (let x = -40; x < W + 80; x += rnd(26, 52)) hills.push({ x, r: Math.round(rnd(9, 22)), c: Math.random() < 0.5 ? '#2a2552' : '#241f47' });
    floaters = Array.from({ length: Math.max(5, Math.round(W / 38)) }, () => ({
      k: FLOAT_KINDS[Math.floor(Math.random() * FLOAT_KINDS.length)],
      x: rnd(0, W), y: rnd(10, groundY - 40), sp: rnd(0.12, 0.35), ph: rnd(0, 6),
    }));
    coins = Array.from({ length: 4 }, (_, i) => ({ x: W * 0.4 + i * 55, y: groundY - 30 - (i % 2) * 14, got: false }));
  }

  function sky() {
    const bands = ['#120f24', '#16122c', '#1b1636', '#211a42', '#291f4f', '#33245a'];
    const bh = Math.ceil(groundY / bands.length);
    bands.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * bh * S, W * S, (bh + 1) * S); });
    for (const s of stars) {                       // twinkling pixels
      if (Math.sin(t / 40 + s.p) > 0.2) { ctx.fillStyle = s.c; ctx.fillRect(Math.round(s.x) * S, Math.round(s.y) * S, S, S); }
    }
  }

  function hillsLayer() {                          // colony domes, slow parallax
    const off = (t * 0.15) % (W + 120);
    for (const hl of hills) {
      let cx = hl.x - off; if (cx < -60) cx += W + 120;
      for (let dx = -hl.r; dx <= hl.r; dx++) {
        const hgt = Math.round(Math.sqrt(hl.r * hl.r - dx * dx) * 0.8);
        ctx.fillStyle = hl.c; ctx.fillRect(Math.round(cx + dx) * S, (groundY - hgt) * S, S, hgt * S);
        ctx.fillStyle = '#3b2f6e'; ctx.fillRect(Math.round(cx + dx) * S, (groundY - hgt) * S, S, S);
      }
    }
  }

  function ground() {                              // agar tiles, scrolls at full speed
    const off = Math.floor(t * 0.6) % 8;
    ctx.fillStyle = '#2ce8b5'; ctx.fillRect(0, groundY * S, W * S, S * 2);
    ctx.fillStyle = '#139c7c'; ctx.fillRect(0, (groundY + 2) * S, W * S, S);
    ctx.fillStyle = '#0e5f57'; ctx.fillRect(0, (groundY + 3) * S, W * S, (H - groundY) * S);
    ctx.fillStyle = '#0a4842';
    for (let x = -off; x < W; x += 8) for (let y = groundY + 4; y < H; y += 6) {
      const sx = ((y - groundY) / 6) % 2 ? x + 4 : x;
      ctx.fillRect(sx * S, y * S, S * 6, S);         // brick-like seams
      ctx.fillRect(sx * S, y * S, S, S * 6);
    }
  }

  function blit(name, x, y, flip = false) {
    const c = spriteCanvas(name);
    ctx.save();
    if (flip) { ctx.translate(Math.round(x + c.width) * S, 0); ctx.scale(-1, 1); x = 0; }
    ctx.drawImage(c, flip ? 0 : Math.round(x) * S, Math.round(y) * S, c.width * S, c.height * S);
    ctx.restore();
  }

  function flagella(x, y) {                        // wiggly tail behind the runner
    ctx.fillStyle = '#ff7aa2';
    for (let i = 0; i < 9; i++) {
      const yy = Math.round(y + 6 + Math.sin(t / 5 + i * 0.9) * 1.6);
      ctx.fillRect((x - 1 - i) * S, yy * S, S, S);
    }
  }

  function frame(now = 0) {
    const dt = Math.min(3, (now - last) / 16.7 || 1); last = now; t += still ? 0 : dt;
    sky(); hillsLayer();

    for (const f of floaters) {                    // drifting microbes, mid parallax
      if (!still) { f.x -= f.sp * dt; if (f.x < -30) { f.x = W + rnd(5, 40); f.y = rnd(10, groundY - 40); } }
      blit(f.k, f.x, f.y + Math.sin(t / 30 + f.ph) * 2.5);
    }

    ground();

    // hero physics: little hops + click to jump higher
    if (!still) {
      hero.vy += 0.18 * dt; hero.y += hero.vy * dt;
      if (hero.y >= groundY - 12) { hero.y = groundY - 12; hero.vy = 0; hero.onGround = true; }
    }
    const bob = hero.onGround ? Math.round(Math.abs(Math.sin(t / 6))) : 0;
    flagella(hero.x, hero.y - bob);
    blit('ecoli', hero.x, hero.y - bob);

    for (const c of coins) {                       // DNA pickups
      if (!still) c.x -= 0.6 * dt;
      if (c.x < -12) { c.x = W + rnd(20, 120); c.y = groundY - 19 - Math.round(rnd(0, 3)) * 10; c.got = false; }
      if (c.got) continue;
      blit('dna', c.x, c.y + Math.round(Math.sin(t / 10 + c.x) ));
      if (Math.abs(c.x + 4 - (hero.x + 10)) < 10 && Math.abs(c.y + 6 - (hero.y + 6)) < 12) {
        c.got = true; score += 10;
        if (scoreEl) scoreEl.textContent = String(score).padStart(5, '0');
        for (let i = 0; i < 6; i++) sparks.push({ x: c.x + 4, y: c.y + 4, vx: rnd(-1, 1), vy: rnd(-1.4, -0.3), life: 18 });
      }
    }
    // auto-hop when a DNA coin floats above the runner's path
    if (!still && hero.onGround && coins.some(c => !c.got && c.x - hero.x > 14 && c.x - hero.x < 20 && c.y < groundY - 24)) {
      hero.vy = -3.1; hero.onGround = false;
    }
    for (const p of sparks) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.08; p.life--;
      ctx.fillStyle = p.life % 4 < 2 ? '#ffd23f' : '#fff6e0'; ctx.fillRect(Math.round(p.x) * S, Math.round(p.y) * S, S, S);
    }
    sparks = sparks.filter(p => p.life > 0);

    if (!still) requestAnimationFrame(frame);
  }

  canvas.addEventListener('pointerdown', () => { if (hero.onGround) { hero.vy = -4.2; hero.onGround = false; } });
  addEventListener('resize', () => { resize(); if (still) frame(); });
  resize(); frame();
})();

// ── Publications: topic filter (also reads ?topic= from Research links) ──
(() => {
  const buttons = document.querySelectorAll('.filter');
  if (!buttons.length) return;
  const count = document.getElementById('pub-count');

  function apply(topic) {
    buttons.forEach(b => b.classList.toggle('active', b.dataset.topic === topic));
    let shown = 0;
    document.querySelectorAll('.year-block').forEach(block => {
      let visible = 0;
      block.querySelectorAll('.pub').forEach(p => {
        const ok = !topic || p.dataset.topics.split('|').includes(topic);
        p.hidden = !ok; if (ok) visible++;
      });
      block.hidden = visible === 0;
      shown += visible;
    });
    if (count) count.textContent = shown;
  }

  buttons.forEach(b => b.addEventListener('click', () => {
    apply(b.dataset.topic);
    const url = new URL(location);
    b.dataset.topic ? url.searchParams.set('topic', b.dataset.topic) : url.searchParams.delete('topic');
    history.replaceState(null, '', url);
  }));
  const initial = new URLSearchParams(location.search).get('topic');
  if (initial && [...buttons].some(b => b.dataset.topic === initial)) apply(initial);
})();

// ── Tools: live data from the GitHub API ──
(() => {
  const api = 'https://api.github.com';
  const fmtDate = s => new Date(s).toLocaleDateString('en', { year: 'numeric', month: 'short' });
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const featured = [...document.querySelectorAll('.tool[data-repo]')];
  featured.forEach(async card => {
    try {
      const res = await fetch(`${api}/repos/${card.dataset.repo}`);
      if (!res.ok) return;
      const r = await res.json();
      card.querySelector('.gh-stats').textContent = `★ ${r.stargazers_count} · updated ${fmtDate(r.pushed_at)}`;
      if (r.language) {
        const lang = card.querySelector('.gh-lang');
        lang.textContent = r.language; lang.hidden = false;
      }
    } catch (e) {}
  });

  const grid = document.getElementById('repo-grid');
  if (!grid) return;
  const skip = new Set(featured.map(c => c.dataset.repo.toLowerCase()));
  fetch(`${api}/users/${grid.dataset.user}/repos?per_page=100&sort=pushed`)
    .then(res => { if (!res.ok) throw res; return res.json(); })
    .then(repos => {
      const site = `${grid.dataset.user}.github.io`.toLowerCase();
      const list = repos.filter(r => !r.fork && !r.archived && r.name.toLowerCase() !== site && !skip.has(r.full_name.toLowerCase()));
      if (!list.length) { grid.innerHTML = '<p class="muted">No other public repositories yet.</p>'; return; }
      grid.innerHTML = list.map(r => `
        <a class="repo" href="${esc(r.html_url)}">
          <strong>${esc(r.name)}</strong>
          <p>${esc(r.description || '')}</p>
          <div class="meta">${r.language ? `<span>${esc(r.language)}</span>` : ''}<span>★ ${r.stargazers_count}</span><span>${fmtDate(r.pushed_at)}</span></div>
        </a>`).join('');
    })
    .catch(() => { grid.innerHTML = '<p class="muted">Couldn\'t load repositories from GitHub right now.</p>'; });
})();
