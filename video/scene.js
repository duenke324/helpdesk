// Vídeo explicativo do HelpDesk — cenas 3D com Three.js.
// Tudo é calculado a partir do tempo t (renderAt), por isso cada frame é determinístico.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const W = 1920, H = 1080;
const PURPLE = 0x6d6ef0, VIOLET = 0x9b6cf0, TEAL = 0x22c5a8, AMBER = 0xf5a524, ROSE = 0xf0607a, BG = 0x0b0d1a;

// ---------------------------------------------------------------------------
// Utilitários
// ---------------------------------------------------------------------------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const easeOut = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeInOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const backOut = (x) => { x = clamp(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const prog = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerpV = (a, b, k) => a.clone().lerp(b, k);

function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

/** Textura com texto desenhado num canvas. */
function labelTexture({ lines, w = 1024, h = 256, bg = 'rgba(16,18,40,0.92)', border = 'rgba(160,160,255,0.55)', radius = 48, icon, iconBg = '#6d6ef0', align = 'left' }) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  if (bg) { roundRect(g, 4, 4, w - 8, h - 8, radius); g.fillStyle = bg; g.fill(); if (border) { g.lineWidth = 4; g.strokeStyle = border; g.stroke(); } }
  let x = align === 'center' ? w / 2 : 48;
  if (icon) {
    const s = h * 0.56; const iy = (h - s) / 2;
    roundRect(g, 40, iy, s, s, s * 0.28); g.fillStyle = iconBg; g.fill();
    g.font = `${Math.round(s * 0.55)}px "Segoe UI Emoji", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    g.fillText(icon, 40 + s / 2, h / 2 + 4);
    x = 40 + s + 36;
  }
  g.textAlign = align === 'center' && !icon ? 'center' : 'left';
  const total = lines.reduce((s, l) => s + l.size * 1.25, 0);
  let y = (h - total) / 2;
  for (const l of lines) {
    g.font = `${l.weight || 600} ${l.size}px "Segoe UI", sans-serif`; g.fillStyle = l.color || '#fff'; g.textBaseline = 'top';
    g.fillText(l.text, x, y + l.size * 0.1);
    y += l.size * 1.25;
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

function labelMesh(opts, width) {
  const tex = labelTexture(opts);
  const aspect = (opts.w || 1024) / (opts.h || 256);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width / aspect), mat);
  return mesh;
}

const loader = new THREE.TextureLoader();
const loadTex = (url) => new Promise((res, rej) => loader.load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; res(t); }, undefined, rej));

// ---------------------------------------------------------------------------
// Renderer, cena, câmara, luzes, ambiente
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 14, 34);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 100);

scene.add(new THREE.HemisphereLight(0xbfc4ff, 0x0b0d1a, 1.1));
const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 8, 6); scene.add(key);
const rimA = new THREE.PointLight(PURPLE, 60, 30); rimA.position.set(-6, 3, -2); scene.add(rimA);
const rimB = new THREE.PointLight(TEAL, 35, 30); rimB.position.set(7, -1, 1); scene.add(rimB);

// Chão com grelha
const grid = new THREE.GridHelper(80, 80, 0x3a3d7a, 0x1d2047);
grid.position.y = -3.2; grid.material.transparent = true; grid.material.opacity = 0.55; scene.add(grid);

// Partículas
const PCOUNT = 700;
const pGeo = new THREE.BufferGeometry();
const pBase = new Float32Array(PCOUNT * 3);
const rnd = (() => { let s = 1234567; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
for (let i = 0; i < PCOUNT; i++) { pBase[i * 3] = (rnd() - 0.5) * 50; pBase[i * 3 + 1] = (rnd() - 0.3) * 16; pBase[i * 3 + 2] = (rnd() - 0.8) * 30; }
pGeo.setAttribute('position', new THREE.BufferAttribute(pBase.slice(), 3));
const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x9ea2ff, size: 0.05, transparent: true, opacity: 0.7, depthWrite: false }));
scene.add(particles);

// ---------------------------------------------------------------------------
// Objetos reutilizáveis
// ---------------------------------------------------------------------------

/** Logótipo: balão de conversa extrudido com três pontos. */
function makeLogo() {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  const w = 2.4, h = 1.8, r = 0.45;
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(-0.85, -h / 2); s.lineTo(-1.0, -h / 2 - 0.5); s.lineTo(-0.4, -h / 2);
  s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.45, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 6, curveSegments: 24 });
  geo.center();
  const mat = new THREE.MeshPhysicalMaterial({ color: PURPLE, metalness: 0.25, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
  const bubble = new THREE.Mesh(geo, mat); g.add(bubble);
  const dotMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.3 });
  g.userData.dots = [-0.6, 0, 0.6].map((x) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 16), dotMat); d.position.set(x, 0.1, 0.42); g.add(d); return d; });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xa9a9ff, transparent: true, opacity: 0.55 });
  g.userData.rings = [2.1, 2.6].map((rad, i) => { const t = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.012, 8, 160), ringMat); t.rotation.x = Math.PI / 2 + (i ? 0.35 : -0.25); g.add(t); return t; });
  return g;
}

/** Monitor com uma captura real da aplicação. */
function makeMonitor(tex, width = 3.2) {
  const g = new THREE.Group();
  const height = width / 1.6;
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(width + 0.16, height + 0.16, 0.1, 4, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x15172b, metalness: 0.6, roughness: 0.35 }));
  g.add(bezel);
  const screenMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(width, height), screenMat);
  screen.position.z = 0.056; g.add(screen);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.7, height * 1.9), new THREE.MeshBasicMaterial({ map: glowSprite, color: PURPLE, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.position.z = -0.12; g.add(glow);
  g.userData = { screen, screenMat, width, height };
  return g;
}
/** Ponto de um monitor (em píxeis da captura 1600x1000) → coordenadas locais. */
const px = (mon, x, y) => v3((x / 1600 - 0.5) * mon.userData.width, (0.5 - y / 1000) * mon.userData.height, 0.07);

function makeCard({ w = 2.3, h = 2.9, color = PURPLE, tex }) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.16, 5, 0.14),
    new THREE.MeshPhysicalMaterial({ color: 0x1a1d38, metalness: 0.2, roughness: 0.35, clearcoat: 0.6, emissive: color, emissiveIntensity: 0.06 }));
  g.add(body);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.12, h - 0.12), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
  face.position.z = 0.085; g.add(face);
  const edge = new THREE.Mesh(new RoundedBoxGeometry(w + 0.06, h + 0.06, 0.12, 5, 0.16), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35 }));
  edge.position.z = -0.03; g.add(edge);
  return g;
}

function cardTexture(icon, title, items, color) {
  const cv = document.createElement('canvas'); cv.width = 760; cv.height = 960;
  const g = cv.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 960); grad.addColorStop(0, '#20234a'); grad.addColorStop(1, '#141631');
  roundRect(g, 0, 0, 760, 960, 40); g.fillStyle = grad; g.fill();
  roundRect(g, 60, 70, 170, 170, 46); g.fillStyle = color; g.fill();
  g.font = '100px "Segoe UI Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(icon, 145, 162);
  g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = '#fff'; g.font = '800 76px "Segoe UI", sans-serif'; g.fillText(title, 60, 290);
  g.font = '500 40px "Segoe UI", sans-serif';
  items.forEach((it, i) => {
    const y = 430 + i * 92;
    g.fillStyle = color; g.beginPath(); g.arc(80, y + 24, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d6d8f5'; g.fillText(it, 112, y);
  });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

function makeLine(points, color = 0xa9a9ff, opacity = 0.9) {
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  return new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
}

const glowSprite = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(180,180,255,0.8)'); gr.addColorStop(1, 'rgba(120,120,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv); return t;
})();
const makeGlow = (size = 0.6, color = 0xffffff) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowSprite, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.set(size, size, size); return s;
};

// ---------------------------------------------------------------------------
// Cenas
// ---------------------------------------------------------------------------
const scenes = {};
let TL = null;
let TEX = {};

function buildScenes() {
  // 0 — Introdução
  {
    const g = new THREE.Group(); const logo = makeLogo(); g.add(logo);
    scenes.intro = { group: g, update(lt, D) {
      const k = backOut(prog(lt, 0.2, 1.8));
      logo.scale.setScalar(0.2 + 0.8 * k);
      logo.rotation.y = lerp(-Math.PI * 0.9, 0, easeOut(prog(lt, 0.2, 2.2))) + Math.sin(lt * 0.8) * 0.12;
      logo.rotation.x = Math.sin(lt * 0.6) * 0.06;
      logo.position.y = 1.45 + Math.sin(lt * 1.3) * 0.08;
      logo.userData.dots.forEach((d, i) => { d.position.z = 0.42 + Math.max(0, Math.sin(lt * 4 - i * 0.7)) * 0.12; });
      logo.userData.rings.forEach((r, i) => { r.rotation.z = lt * (i ? -0.35 : 0.5); });
      camera.position.copy(lerpV(v3(0, 1.5, 14), v3(0, 0.6, 10.5), easeInOut(prog(lt, 0, D))));
      camera.lookAt(0, 0.1, 0);
    } };
  }

  // 1 — Três tipos de acesso
  {
    const g = new THREE.Group();
    const defs = [
      ['👩‍💼', 'Funcionário', ['Vê as notícias', 'Abre pedidos de ajuda', 'Conversa com o suporte'], '#6d6ef0', PURPLE],
      ['🎧', 'Suporte', ['Fila "Por atender"', 'Atende e responde', 'Transfere e fecha'], '#16b39a', TEAL],
      ['🛡️', 'Administrador', ['Cria contas', 'Define cargos', 'Publica notícias'], '#e58a12', AMBER],
    ];
    const cards = defs.map(([icon, title, items, css, hex], i) => {
      const c = makeCard({ color: hex, tex: cardTexture(icon, title, items, css) });
      c.position.x = (i - 1) * 2.9; g.add(c); return c;
    });
    scenes.roles = { group: g, update(lt, D) {
      cards.forEach((c, i) => {
        const k = backOut(prog(lt, 0.3 + i * 0.45, 1.5 + i * 0.45));
        c.position.y = lerp(-5, 0.2, k) + Math.sin(lt * 1.2 + i) * 0.05;
        c.rotation.y = lerp(1.2, (1 - i) * 0.18, easeOut(prog(lt, 0.3 + i * 0.45, 2 + i * 0.45)));
        // destaque de cada cargo acompanhando a narração
        const spot = [0.30, 0.52, 0.74][i];
        const hl = smooth(prog(lt / D, spot - 0.08, spot)) * (1 - smooth(prog(lt / D, spot + 0.16, spot + 0.24)));
        c.scale.setScalar(1 + hl * 0.1);
        c.position.z = hl * 0.6;
      });
      const a = lerp(-0.25, 0.25, easeInOut(prog(lt, 0, D)));
      camera.position.set(Math.sin(a) * 10, 1.2, Math.cos(a) * 10);
      camera.lookAt(0, 0.1, 0);
    } };
  }

  // 2 — Portal do funcionário
  {
    const g = new THREE.Group();
    const mon = makeMonitor(TEX.portal, 4.6); g.add(mon);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.2, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    const fabPos = px(mon, 1548, 948); ring.position.copy(fabPos); ring.position.z += 0.02; mon.add(ring);
    const ring2 = ring.clone(); ring2.material = ring.material.clone(); mon.add(ring2);
    scenes.portal = { group: g, update(lt, D) {
      const enter = easeOut(prog(lt, 0, 1.6));
      mon.position.set(lerp(6, 0, enter), 0.35, 0);
      mon.rotation.y = lerp(-0.9, -0.12, enter) + Math.sin(lt * 0.5) * 0.03;
      mon.userData.screenMat.map = lt / D < 0.5 ? TEX.portal : TEX.widgetList;
      // anel a pulsar sobre o botão de ajuda
      const on = smooth(prog(lt / D, 0.42, 0.5));
      [ring, ring2].forEach((r, i) => {
        const ph = ((lt * 0.9 + i * 0.5) % 1);
        r.scale.setScalar(1 + ph * 2.2); r.material.opacity = on * (1 - ph) * 0.9;
      });
      const zoom = easeInOut(prog(lt / D, 0.55, 0.95));
      const target = lerpV(v3(0, 0.3, 0), mon.localToWorld(fabPos.clone()).add(v3(-1.0, 0.7, 0)), zoom);
      camera.position.copy(lerpV(v3(0.6, 0.9, 7.6), target.clone().add(v3(0.6, 0.15, 3.6)), zoom));
      camera.lookAt(target);
    } };
  }

  // 3 — O pedido chega ao suporte
  {
    const g = new THREE.Group();
    const left = makeMonitor(TEX.widgetChat, 3.4); left.position.set(-3.1, 0.3, 0); left.rotation.y = 0.38; g.add(left);
    const right = makeMonitor(TEX.supportQueue, 3.4); right.position.set(3.1, 0.3, 0); right.rotation.y = -0.38; g.add(right);
    const tagL = labelMesh({ lines: [{ text: 'Funcionário', size: 64, weight: 700 }], icon: '👩‍💼', w: 900, h: 200 }, 1.9); tagL.position.set(-3.1, 1.75, 0.3); tagL.rotation.y = 0.38; g.add(tagL);
    const tagR = labelMesh({ lines: [{ text: 'Suporte', size: 64, weight: 700 }], icon: '🎧', iconBg: '#16b39a', w: 900, h: 200 }, 1.9); tagR.position.set(3.1, 1.75, 0.3); tagR.rotation.y = -0.38; g.add(tagR);
    const ticketA = labelTexture({ lines: [{ text: '#6  Não consigo aceder ao simulador', size: 52, weight: 700 }, { text: 'Por atender', size: 44, color: '#f5b84a' }], icon: '🎫', w: 1400, h: 300 });
    const ticketB = labelTexture({ lines: [{ text: '#6  Não consigo aceder ao simulador', size: 52, weight: 700 }, { text: 'Em andamento · Atendido por Rui Costa', size: 44, color: '#48d6a6' }], icon: '🎫', iconBg: '#16b39a', w: 1400, h: 300 });
    const ticket = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0 * 300 / 1400), new THREE.MeshBasicMaterial({ map: ticketA, transparent: true, depthWrite: false }));
    g.add(ticket);
    const curve = new THREE.CatmullRomCurve3([v3(-2.6, 0.6, 0.9), v3(-1.2, 2.3, 2.4), v3(1.2, 2.3, 2.4), v3(2.6, 0.6, 0.9)]);
    const trail = makeLine(curve.getPoints(120), 0xb8b8ff, 0.0); g.add(trail);
    const glows = Array.from({ length: 10 }, () => { const s = makeGlow(0.5, 0xb0b0ff); g.add(s); return s; });
    scenes.flow = { group: g, update(lt, D) {
      const k = easeInOut(prog(lt / D, 0.15, 0.55));
      const p = curve.getPoint(k);
      ticket.position.copy(p).add(v3(0, 0.25, 0.1));
      ticket.material.map = lt / D > 0.68 ? ticketB : ticketA;
      const s = 0.6 + 0.4 * smooth(prog(lt / D, 0.05, 0.15));
      ticket.scale.setScalar(s * (1 + 0.15 * Math.sin(Math.PI * k)));
      ticket.material.opacity = smooth(prog(lt / D, 0.05, 0.12));
      trail.geometry.setDrawRange(0, Math.floor(121 * k));
      trail.material.opacity = 0.8 * (1 - smooth(prog(lt / D, 0.75, 0.95)));
      glows.forEach((gl, i) => {
        const kk = clamp(k - i * 0.025); gl.position.copy(curve.getPoint(kk)).add(v3(0, 0.25, 0.1));
        gl.material.opacity = (k > 0 && k < 1 ? 1 : 0) * (1 - i / 10) * 0.8; gl.scale.setScalar(0.6 - i * 0.04);
      });
      camera.position.copy(lerpV(v3(0, 1.4, 10.5), v3(0, 1.0, 9.2), easeInOut(prog(lt, 0, D))));
      camera.lookAt(0, 0.9, 0);
    } };
  }

  // 4 — Conversa com nomes e horas
  {
    const g = new THREE.Group();
    const mon = makeMonitor(TEX.supportChat, 5.2); g.add(mon);
    const callouts = [
      { at: [705, 116], text: 'Quem abriu e a que horas', icon: '🕑', off: v3(-1.5, 0.75, 1.1), start: 0.18 },
      { at: [720, 140], text: 'Quem está a atender e desde quando', icon: '🎧', off: v3(1.9, 0.55, 1.1), start: 0.38 },
      { at: [760, 248], text: 'Nome, data e hora em cada mensagem', icon: '💬', off: v3(-1.6, -0.55, 1.1), start: 0.58 },
    ].map((c) => {
      const lab = labelMesh({ lines: [{ text: c.text, size: 54, weight: 700 }], icon: c.icon, w: 1350, h: 190 }, 2.6);
      const anchor = px(mon, c.at[0], c.at[1]);
      const pos = anchor.clone().add(c.off);
      lab.position.copy(pos); mon.add(lab);
      const line = makeLine([anchor, pos], 0xffffff, 0); mon.add(line);
      const dot = makeGlow(0.35, 0xffffff); dot.position.copy(anchor); mon.add(dot);
      return { ...c, lab, line, dot };
    });
    scenes.chat = { group: g, update(lt, D) {
      mon.position.set(0, 0.45, 0);
      mon.rotation.y = lerp(0.35, -0.08, easeOut(prog(lt, 0, 2.5)));
      mon.rotation.x = -0.04;
      callouts.forEach((c) => {
        const k = backOut(prog(lt / D, c.start, c.start + 0.07));
        c.lab.scale.setScalar(Math.max(0.001, k)); c.lab.material.opacity = clamp(k);
        c.line.material.opacity = smooth(prog(lt / D, c.start, c.start + 0.05)) * 0.9;
        c.dot.material.opacity = smooth(prog(lt / D, c.start, c.start + 0.05)) * (0.6 + 0.4 * Math.sin(lt * 6));
      });
      const z = easeInOut(prog(lt, 0, D));
      camera.position.copy(lerpV(v3(-1.5, 1.4, 10.5), v3(0.3, 0.9, 8.6), z));
      camera.lookAt(0, 0.75, 0);
    } };
  }

  // 5 — Fechar com motivo
  {
    const g = new THREE.Group();
    const mon = makeMonitor(TEX.closeDialog, 5.0); g.add(mon);
    const stampTex = labelTexture({ lines: [{ text: 'Pedido fechado', size: 70, weight: 800 }, { text: 'Motivo: Dúvida esclarecida', size: 50, color: '#bff5df' }], icon: '✓', iconBg: '#11a37f', w: 1300, h: 300, bg: 'rgba(12,90,70,0.95)', border: 'rgba(120,255,200,0.8)' });
    const stamp = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 3.3 * 300 / 1300), new THREE.MeshBasicMaterial({ map: stampTex, transparent: true, depthWrite: false }));
    g.add(stamp);
    const burst = Array.from({ length: 24 }, (_, i) => { const s = makeGlow(0.25, i % 2 ? 0x7dffcf : 0xffffff); g.add(s); return s; });
    scenes.close = { group: g, update(lt, D) {
      mon.position.set(0, 0.25, 0);
      mon.rotation.y = lerp(-0.3, 0.06, easeOut(prog(lt, 0, 2.2)));
      const z = easeInOut(prog(lt / D, 0.05, 0.45));
      camera.position.copy(lerpV(v3(1.2, 1.2, 10), v3(0.1, 0.55, 5.6), z));
      camera.lookAt(0, 0.45, 0);
      const k = prog(lt / D, 0.58, 0.68);
      stamp.position.set(0.2, 0.6, lerp(3.2, 1.2, easeOut(k)));
      stamp.rotation.z = lerp(0.5, -0.06, backOut(k));
      stamp.scale.setScalar(lerp(1.6, 0.68, easeOut(k)));
      stamp.material.opacity = smooth(prog(lt / D, 0.58, 0.62));
      const b = prog(lt / D, 0.66, 0.85);
      burst.forEach((s, i) => {
        const a = (i / burst.length) * Math.PI * 2;
        s.position.set(0.2 + Math.cos(a) * b * 1.8, 0.6 + Math.sin(a) * b * 1.0, 1.25);
        s.material.opacity = b > 0 ? (1 - b) : 0;
      });
    } };
  }

  // 6 — Administração: contas, cargos e permissões
  {
    const g = new THREE.Group(); g.position.y = 0.45;
    const mon = makeMonitor(TEX.adminRoles, 4.0); mon.position.set(-3.0, 0.1, 0); mon.rotation.y = 0.32; g.add(mon);
    const roleDefs = [['Funcionário', 0x6d6ef0, '#6d6ef0', '👩‍💼', v3(2.0, 1.5, 0)], ['Suporte', 0x16b39a, '#16b39a', '🎧', v3(2.6, 0.1, 0.4)], ['Administrador', 0xe58a12, '#e58a12', '🛡️', v3(2.0, -1.3, 0)]];
    const roleNodes = roleDefs.map(([name, hex, css, icon, pos]) => {
      const sph = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 16), new THREE.MeshPhysicalMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.35, clearcoat: 1, roughness: 0.2 }));
      sph.position.copy(pos); g.add(sph);
      const lab = labelMesh({ lines: [{ text: name, size: 60, weight: 700 }], icon, iconBg: css, w: 900, h: 190 }, 1.8);
      lab.position.copy(pos).add(v3(1.45, 0, 0.1)); g.add(lab);
      return { sph, lab, pos };
    });
    const people = [
      ['AM', 0, v3(0.4, 2.1, 1.2)], ['JF', 0, v3(0.1, 1.2, 1.6)], ['PL', 0, v3(0.6, 0.5, 1.9)],
      ['RC', 1, v3(0.2, -0.3, 1.8)], ['IR', 1, v3(0.7, -0.9, 1.5)], ['MS', 2, v3(0.3, -1.8, 1.3)],
    ].map(([ini, role, pos]) => {
      const tex = labelTexture({ lines: [{ text: ini, size: 110, weight: 800 }], w: 256, h: 256, radius: 128, align: 'center', bg: '#2a2d5a', border: 'rgba(255,255,255,0.6)' });
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); s.scale.set(0.5, 0.5, 0.5);
      s.position.copy(pos); g.add(s);
      const line = makeLine([pos, roleNodes[role].pos], roleDefs[role][1], 0); g.add(line);
      return { s, line, role };
    });
    scenes.admin = { group: g, update(lt, D) {
      roleNodes.forEach((r, i) => {
        const k = backOut(prog(lt / D, 0.12 + i * 0.07, 0.22 + i * 0.07));
        r.sph.scale.setScalar(Math.max(0.001, k)); r.lab.material.opacity = clamp(k);
        r.sph.position.y = r.pos.y + Math.sin(lt * 1.4 + i) * 0.05;
      });
      people.forEach((p, i) => {
        const k = prog(lt / D, 0.35 + i * 0.05, 0.45 + i * 0.05);
        p.s.material.opacity = smooth(k); p.s.scale.setScalar(0.5 * backOut(k) + 0.001);
        p.line.material.opacity = smooth(k) * 0.75;
      });
      const a = lerp(0.18, -0.12, easeInOut(prog(lt, 0, D)));
      camera.position.set(Math.sin(a) * 10.5 + 0.4, 1.0, Math.cos(a) * 10.5);
      camera.lookAt(0.3, 0.2, 0);
    } };
  }

  // 7 — Arquitetura e segurança
  {
    const g = new THREE.Group();
    const layer = (y, w, d, color, lines, icon, iconBg) => {
      const grp = new THREE.Group(); grp.position.y = y;
      const slab = new THREE.Mesh(new RoundedBoxGeometry(w, 0.32, d, 4, 0.1), new THREE.MeshPhysicalMaterial({ color: 0x1b1e3d, emissive: color, emissiveIntensity: 0.12, metalness: 0.3, roughness: 0.3, clearcoat: 0.8 }));
      grp.add(slab);
      const edge = new THREE.Mesh(new RoundedBoxGeometry(w + 0.05, 0.34, d + 0.05, 4, 0.11), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25 }));
      grp.add(edge);
      const lab = labelMesh({ lines, icon, iconBg, w: 1200, h: 230 }, 2.9); lab.position.set(-w / 2 - 1.75, 0.15, d / 2 - 0.2); grp.add(lab);
      g.add(grp); return grp;
    };
    const L1 = layer(2.4, 4.4, 2.4, PURPLE, [{ text: 'Browser', size: 62, weight: 800 }, { text: 'Funcionários, suporte e admin', size: 40, color: '#c9cbef' }], '🖥️', '#6d6ef0');
    const L2 = layer(0.6, 4.4, 2.4, 0xffffff, [{ text: 'Vercel', size: 62, weight: 800 }, { text: 'Site + funções seguras', size: 40, color: '#c9cbef' }], '▲', '#000000');
    const L3 = layer(-1.4, 5.2, 3.0, TEAL, [{ text: 'Supabase', size: 62, weight: 800 }, { text: 'Base de dados, logins, tempo real', size: 40, color: '#c9cbef' }], '⚡', '#16b39a');
    const blocks = [['Auth', -1.7, 0x6d6ef0], ['Postgres + RLS', 0, 0x16b39a], ['Realtime', 1.7, 0xf0607a]].map(([name, x, hex]) => {
      const b = new THREE.Mesh(new RoundedBoxGeometry(1.45, 0.75, 1.2, 4, 0.12), new THREE.MeshPhysicalMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.25, clearcoat: 1, roughness: 0.25 }));
      b.position.set(x, 0.55, 0.2); L3.add(b);
      const lab = labelMesh({ lines: [{ text: name, size: 64, weight: 800 }], w: 800, h: 160, align: 'center', bg: 'rgba(10,12,30,0.85)' }, 1.4);
      lab.position.set(x, 1.25, 0.85); L3.add(lab);
      return b;
    });
    const shield = new THREE.Mesh(new THREE.SphereGeometry(1.05, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshPhysicalMaterial({ color: 0x7dffcf, transparent: true, opacity: 0.18, roughness: 0.1, metalness: 0, side: THREE.DoubleSide, depthWrite: false, emissive: 0x2bd5a0, emissiveIntensity: 0.3 }));
    shield.position.set(0, 0.2, 0.2); L3.add(shield);
    const shieldWire = new THREE.Mesh(shield.geometry, new THREE.MeshBasicMaterial({ color: 0x7dffcf, wireframe: true, transparent: true, opacity: 0.25 }));
    shieldWire.position.copy(shield.position); L3.add(shieldWire);
    const lock = labelMesh({ lines: [{ text: 'Row Level Security', size: 56, weight: 800 }, { text: 'cada pessoa só vê o que lhe é permitido', size: 36, color: '#bff5df' }], icon: '🔒', iconBg: '#11a37f', w: 1300, h: 240, bg: 'rgba(8,60,48,0.92)', border: 'rgba(125,255,207,0.8)' }, 3.2);
    lock.position.set(3.9, -0.6, 0.6); g.add(lock);
    const gh = new THREE.Group(); gh.position.set(4.6, 1.6, -0.5); g.add(gh);
    gh.add(new THREE.Mesh(new RoundedBoxGeometry(1.2, 1.2, 1.2, 4, 0.18), new THREE.MeshPhysicalMaterial({ color: 0x24292f, emissive: 0x6d6ef0, emissiveIntensity: 0.1, clearcoat: 1, roughness: 0.3 })));
    const ghLab = labelMesh({ lines: [{ text: 'GitHub', size: 60, weight: 800 }, { text: 'repositório privado', size: 40, color: '#c9cbef' }], icon: '🔒', iconBg: '#24292f', w: 1000, h: 230 }, 2.4);
    ghLab.position.set(0, 1.05, 0.4); gh.add(ghLab);
    const ghLine = makeLine([v3(4.0, 1.4, -0.4), v3(2.3, 0.7, 0)], 0xffffff, 0.5); g.add(ghLine);
    // pacotes de dados entre camadas
    const packets = Array.from({ length: 14 }, (_, i) => { const s = makeGlow(0.32, i % 3 === 0 ? 0x7dffcf : 0xb8b8ff); s.userData = { x: -1.6 + (i % 7) * 0.53, ph: i * 0.37, up: i % 2 === 0 }; g.add(s); return s; });
    scenes.arch = { group: g, update(lt, D) {
      [L1, L2, L3].forEach((l, i) => {
        const k = backOut(prog(lt, 0.2 + i * 0.5, 1.4 + i * 0.5));
        l.scale.setScalar(Math.max(0.001, k));
        l.rotation.y = lerp(-0.6, 0, easeOut(prog(lt, 0.2 + i * 0.5, 2 + i * 0.5)));
      });
      blocks.forEach((b, i) => { b.position.y = 0.55 + Math.sin(lt * 1.6 + i) * 0.04; });
      const sk = smooth(prog(lt / D, 0.45, 0.6));
      shield.scale.setScalar(Math.max(0.001, sk)); shieldWire.scale.setScalar(Math.max(0.001, sk)); shieldWire.rotation.y = lt * 0.4;
      lock.material.opacity = sk; lock.position.x = lerp(5, 3.9, sk);
      const gk = smooth(prog(lt / D, 0.72, 0.84));
      gh.scale.setScalar(Math.max(0.001, gk)); gh.rotation.y = lt * 0.5; ghLabel(gk);
      ghLine.material.opacity = gk * 0.6;
      packets.forEach((p) => {
        const ph = ((lt * 0.45 + p.userData.ph) % 1);
        const y = p.userData.up ? lerp(-0.8, 2.3, ph) : lerp(2.3, -0.8, ph);
        p.position.set(p.userData.x, y, 0.4);
        p.material.opacity = smooth(prog(lt, 1.5, 2.5)) * Math.sin(Math.PI * ph) * 0.9;
      });
      const a = lerp(-0.45, 0.2, easeInOut(prog(lt, 0, D)));
      camera.position.set(Math.sin(a) * 13 + 0.6, 3.0, Math.cos(a) * 13);
      camera.lookAt(0.6, 0.4, 0);
    } };
    function ghLabel(k) { ghLab.material.opacity = k; }
  }

  // 8 — Final
  {
    const g = new THREE.Group(); const logo = makeLogo(); g.add(logo);
    scenes.outro = { group: g, update(lt, D) {
      const k = backOut(prog(lt, 0.1, 1.4));
      logo.scale.setScalar(0.2 + 0.8 * k);
      logo.rotation.y = Math.sin(lt * 0.7) * 0.25;
      logo.position.y = 1.55 + Math.sin(lt * 1.3) * 0.08;
      logo.userData.dots.forEach((d, i) => { d.position.z = 0.42 + Math.max(0, Math.sin(lt * 4 - i * 0.7)) * 0.12; });
      logo.userData.rings.forEach((r, i) => { r.rotation.z = lt * (i ? -0.35 : 0.5); });
      camera.position.copy(lerpV(v3(0, 0.9, 10), v3(0, 0.7, 9), easeInOut(prog(lt, 0, D))));
      camera.lookAt(0, 0.2, 0);
    } };
  }

  for (const s of Object.values(scenes)) { s.group.visible = false; scene.add(s.group); }
}

// ---------------------------------------------------------------------------
// Camada HTML (títulos, capítulos, legendas)
// ---------------------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const titleEl = $('title'), chapterEl = $('chapter'), captionEl = $('caption'), fadeEl = $('fade'), brandEl = $('brand');

function setTitle(html, top) { if (titleEl.dataset.html !== html) { titleEl.innerHTML = html; titleEl.dataset.html = html; } titleEl.style.top = top + 'px'; }

// ---------------------------------------------------------------------------
// API usada pelo script de render
// ---------------------------------------------------------------------------
window.setup = async (timeline) => {
  TL = timeline;
  const names = { portal: '01-login-done-portal', widgetList: '02-widget-list', widgetChat: '03-widget-chat', supportChat: '04-support-chat', closeDialog: '05-close-dialog', supportQueue: '06-support-queue', adminAccounts: '07-admin-accounts', adminRoles: '08-admin-roles' };
  const entries = await Promise.all(Object.entries(names).map(async ([k, f]) => [k, await loadTex(`/assets/${f}.png`)]));
  TEX = Object.fromEntries(entries);
  await document.fonts.ready;
  buildScenes();
  renderer.compile(scene, camera);
  return true;
};

window.renderAt = (t) => {
  const sc = TL.scenes.find((s) => t >= s.start && t < s.start + s.dur) || TL.scenes[TL.scenes.length - 1];
  const lt = t - sc.start, D = sc.dur;
  for (const [id, s] of Object.entries(scenes)) s.group.visible = id === sc.id;
  scenes[sc.id].update(lt, D);

  // partículas e grelha
  const pos = particles.geometry.attributes.position;
  for (let i = 0; i < PCOUNT; i++) {
    pos.array[i * 3] = pBase[i * 3] + Math.sin(t * 0.15 + i) * 0.4;
    pos.array[i * 3 + 1] = pBase[i * 3 + 1] + ((t * 0.12 + i * 0.37) % 3) - 1.5;
  }
  pos.needsUpdate = true;
  grid.position.z = (t * 0.6) % 1;
  rimA.intensity = 55 + Math.sin(t * 0.8) * 10;

  // transição entre cenas (escurecer)
  const fadeIn = 1 - smooth(prog(lt, 0, 0.45));
  const fadeOut = sc === TL.scenes[TL.scenes.length - 1] ? smooth(prog(lt, D - 1.2, D)) : smooth(prog(lt, D - 0.35, D));
  fadeEl.style.opacity = String(Math.max(fadeIn, fadeOut));

  // títulos
  if (sc.id === 'intro') {
    setTitle('<h1>HelpDesk</h1><p>Portal interno de notícias e pedidos de ajuda</p>', 600);
    const k = smooth(prog(lt, 1.2, 2.2));
    titleEl.style.opacity = String(k); titleEl.style.transform = `translateY(${(1 - k) * 30}px)`;
  } else if (sc.id === 'outro') {
    setTitle(`<h1>HelpDesk</h1><p>Já está no ar</p><span class="url">${TL.url}</span>`, 560);
    const k = smooth(prog(lt, 0.8, 1.8));
    titleEl.style.opacity = String(k); titleEl.style.transform = `translateY(${(1 - k) * 30}px)`;
  } else {
    titleEl.style.opacity = '0';
  }

  // capítulo
  if (sc.chapter) {
    chapterEl.querySelector('.num').textContent = sc.chapterNum;
    chapterEl.querySelector('.label').textContent = sc.chapter;
    const k = smooth(prog(lt, 0.4, 1.1)) * (1 - smooth(prog(lt, D - 0.6, D - 0.2)));
    chapterEl.style.opacity = String(k); chapterEl.style.transform = `translateX(${(1 - k) * -40}px)`;
  } else chapterEl.style.opacity = '0';
  brandEl.style.opacity = sc.id === 'intro' || sc.id === 'outro' ? '0' : '0.85';

  // legendas
  const cap = (sc.captions || []).find((c) => lt >= c.start && lt < c.end);
  if (cap) {
    if (captionEl.textContent !== cap.text) captionEl.textContent = cap.text;
    const k = smooth(prog(lt, cap.start, cap.start + 0.25)) * (1 - smooth(prog(lt, cap.end - 0.2, cap.end)));
    captionEl.style.opacity = String(k);
  } else captionEl.style.opacity = '0';

  renderer.render(scene, camera);
  return true;
};
window.sceneReady = true;
