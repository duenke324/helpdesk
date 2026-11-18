// Gera o vídeo explicativo (pt-PT):
//   1. narração por cena com a voz pt-PT do Windows (tts.ps1)
//   2. duração de cada cena ajustada à narração + legendas sincronizadas
//   3. render frame a frame da cena 3D (scene.html) no Chrome
//   4. codificação em MP4 (H.264 + AAC) com ffmpeg
// Uso: node render.mjs            → out/HelpDesk-explicacao.mp4
//      node render.mjs --preview 3,20,45   → imagens de pré-visualização em build/
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import ffmpegPath from 'ffmpeg-static';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const BUILD = path.join(DIR, 'build');
const OUT = path.join(DIR, 'out');
fs.mkdirSync(BUILD, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });
const FPS = 30;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL_SITE = 'helpdesk-beta-green.vercel.app';

const SCENES = [
  { id: 'intro', min: 7, text: 'Apresentamos o HelpDesk: o novo portal interno da empresa, onde as notícias e os pedidos de ajuda ficam num só lugar.' },
  { id: 'roles', chapter: 'Três tipos de acesso', text: 'Há três tipos de acesso. O funcionário consulta as notícias e pede ajuda. O suporte responde aos pedidos. E o administrador gere as contas, os cargos e as notícias.' },
  { id: 'portal', chapter: 'Portal do funcionário', text: 'No portal, o funcionário vê as últimas notícias. Quando tem uma dúvida, carrega no botão de ajuda e abre um pedido em segundos.' },
  { id: 'flow', chapter: 'O pedido chega ao suporte', text: 'O pedido chega de imediato ao painel do suporte, na lista Por atender. Quem o assume fica registado como responsável.' },
  { id: 'chat', chapter: 'Conversa em tempo real', text: 'A conversa acontece em tempo real. Cada pedido mostra quem o abriu e a que horas, quem o está a atender e desde quando, e cada mensagem tem o nome, a data e a hora.' },
  { id: 'close', chapter: 'Fechar com motivo', text: 'Para fechar um pedido, é obrigatório escolher o motivo, como Dúvida esclarecida ou Pedido duplicado. O motivo fica guardado no histórico.' },
  { id: 'admin', chapter: 'Contas, cargos e permissões', text: 'O administrador cria as contas, define o cargo de cada pessoa e pode criar novos cargos, escolhendo exatamente que permissões têm.' },
  { id: 'arch', chapter: 'Seguro por definição', text: 'Por trás, o site está na Vercel e os dados no Supabase. Todas as tabelas estão protegidas com Row Level Security: cada pessoa só vê aquilo a que tem direito. E o código está guardado num repositório privado no GitHub.' },
  { id: 'outro', min: 7, text: 'O HelpDesk já está no ar. Basta entrar com o seu utilizador e começar.' },
];

// ---------------------------------------------------------------------------
// 1. Narração
// ---------------------------------------------------------------------------
function wavDuration(file) {
  const b = fs.readFileSync(file);
  let off = 12, byteRate = 0, dataSize = 0;
  while (off < b.length - 8) {
    const id = b.toString('ascii', off, off + 4); const size = b.readUInt32LE(off + 4);
    if (id === 'fmt ') byteRate = b.readUInt32LE(off + 8 + 8);
    if (id === 'data') { dataSize = size; break; }
    off += 8 + size + (size % 2);
  }
  if (!byteRate || !dataSize) throw new Error('WAV inválido: ' + file);
  return dataSize / byteRate;
}

for (const s of SCENES) {
  const hash = crypto.createHash('sha1').update(s.text).digest('hex').slice(0, 10);
  s.wav = path.join(BUILD, `${s.id}-${hash}.wav`);
  if (!fs.existsSync(s.wav)) {
    const txt = path.join(BUILD, `${s.id}.txt`);
    fs.writeFileSync(txt, s.text, 'utf8');
    execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(DIR, 'tts.ps1'), '-TextFile', txt, '-OutFile', s.wav, '-Rate', '1.0'], { stdio: 'pipe' });
  }
  s.speech = wavDuration(s.wav);
}

// ---------------------------------------------------------------------------
// 2. Linha temporal e legendas
// ---------------------------------------------------------------------------
let t = 0;
let chapterNum = 0;
for (const s of SCENES) {
  s.lead = s.id === 'intro' ? 1.6 : 0.7;
  s.dur = Math.max(s.min || 0, s.lead + s.speech + 1.1);
  s.start = t; t += s.dur;
  if (s.chapter) s.chapterNum = ++chapterNum;
  // divide a narração em frases e distribui-as pelo tempo da fala
  const sentences = s.text.match(/[^.!?:]+[.!?:]+|[^.!?:]+$/g).map((x) => x.trim()).filter(Boolean);
  const total = sentences.reduce((a, x) => a + x.length, 0);
  let c = s.lead;
  s.captions = sentences.map((x, i) => {
    const d = (x.length / total) * s.speech;
    const cap = { text: x, start: c - 0.1, end: i === sentences.length - 1 ? c + d + 0.6 : c + d };
    c += d; return cap;
  });
}
const TOTAL = t;
const timeline = { url: URL_SITE, total: TOTAL, scenes: SCENES.map(({ id, chapter, chapterNum: n, start, dur, captions }) => ({ id, chapter, chapterNum: n, start, dur, captions })) };
console.log(`Duração total: ${TOTAL.toFixed(1)} s, ${Math.ceil(TOTAL * FPS)} frames`);
console.log(SCENES.map((s) => `${s.id}@${s.start.toFixed(1)}+${s.dur.toFixed(1)}`).join('  '));

// ---------------------------------------------------------------------------
// 3. Servidor local + Chrome
// ---------------------------------------------------------------------------
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.normalize(path.join(DIR, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!p.startsWith(DIR + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', MIME[path.extname(p)] || 'application/octet-stream');
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;

const browser = await puppeteer.launch({
  executablePath: CHROME, headless: true,
  args: ['--hide-scrollbars', '--force-device-scale-factor=1', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--use-angle=d3d11'],
});
const page = await browser.newPage();
page.on('console', (m) => { if (m.type() === 'error') console.log('[page]', m.text()); });
page.on('pageerror', (e) => console.log('[page error]', e.message));
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
await page.goto(`http://localhost:${port}/scene.html`, { waitUntil: 'networkidle0' });
await page.waitForFunction('window.sceneReady === true', { timeout: 30000 });
await page.evaluate((tl) => window.setup(tl), timeline);

const previewArg = process.argv.indexOf('--preview');
if (previewArg !== -1) {
  const times = process.argv[previewArg + 1].split(',').map(Number);
  for (const tt of times) {
    await page.evaluate((x) => window.renderAt(x), tt);
    const f = path.join(BUILD, `preview-${String(tt).padStart(5, '0')}.png`);
    await page.screenshot({ path: f, type: 'png' });
    console.log('preview', f);
  }
  await browser.close(); server.close();
  process.exit(0);
}

// ---------------------------------------------------------------------------
// 4. Render + codificação
// ---------------------------------------------------------------------------
const silentVideo = path.join(BUILD, 'video-silent.mp4');
const ff = spawn(ffmpegPath, ['-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', silentVideo], { stdio: ['pipe', 'ignore', 'pipe'] });
let ffErr = ''; ff.stderr.on('data', (d) => { ffErr = (ffErr + d).slice(-4000); });
const ffDone = new Promise((res, rej) => ff.on('close', (code) => (code === 0 ? res() : rej(new Error('ffmpeg: ' + ffErr)))));

const frames = Math.ceil(TOTAL * FPS);
const t0 = Date.now();
for (let i = 0; i < frames; i++) {
  await page.evaluate((x) => window.renderAt(x), i / FPS);
  const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
  if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  if (i % 150 === 0) {
    const el = (Date.now() - t0) / 1000; const eta = i ? (el / i) * (frames - i) : 0;
    console.log(`frame ${i}/${frames}  (${el.toFixed(0)} s, faltam ~${eta.toFixed(0)} s)`);
  }
}
ff.stdin.end();
await ffDone;
await browser.close();
server.close();

// Áudio: cada narração começa no início da sua cena + lead.
const audio = path.join(BUILD, 'narration.wav');
const inputs = SCENES.flatMap((s) => ['-i', s.wav]);
const filters = SCENES.map((s, i) => `[${i}:a]aresample=48000,adelay=${Math.round((s.start + s.lead) * 1000)}:all=1[a${i}]`).join(';');
const mix = `${filters};${SCENES.map((_, i) => `[a${i}]`).join('')}amix=inputs=${SCENES.length}:normalize=0,apad=whole_dur=${TOTAL.toFixed(3)},atrim=0:${TOTAL.toFixed(3)}[out]`;
execFileSync(ffmpegPath, ['-y', ...inputs, '-filter_complex', mix, '-map', '[out]', '-ac', '2', audio], { stdio: 'pipe' });

const final = path.join(OUT, 'HelpDesk-explicacao.mp4');
execFileSync(ffmpegPath, ['-y', '-i', silentVideo, '-i', audio, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', final], { stdio: 'pipe' });
console.log(`\nVídeo pronto: ${final}  (${(fs.statSync(final).size / 1048576).toFixed(1)} MB, ${TOTAL.toFixed(1)} s)`);
