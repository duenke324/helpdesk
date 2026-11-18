// Captura imagens reais da aplicação publicada, com dados de demonstração fictícios,
// para usar como texturas no vídeo. No fim apaga todos os dados de demonstração.
// Uso: node capture.mjs   (precisa do ../.env com as chaves do Supabase)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve('..');
const require = createRequire(path.join(ROOT, 'package.json'));
const { createClient } = require('@supabase/supabase-js');
for (const line of fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/)) {
  const m = /^([A-Z_]+)=(.*)$/.exec(line); if (m) process.env[m[1]] = m[2];
}
const SITE = process.env.SITE_URL || 'https://helpdesk-beta-green.vercel.app';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT = path.resolve('assets');
fs.mkdirSync(OUT, { recursive: true });

const admin = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const roles = Object.fromEntries((await admin.from('roles').select('id,name')).data.map((r) => [r.name, r.id]));
const PW = 'Demo-' + Math.random().toString(36).slice(2, 10) + '5';
const DEMO = [
  ['demo-ana', 'Ana Martins', 'Funcionário'],
  ['demo-joao', 'João Ferreira', 'Funcionário'],
  ['demo-rui', 'Rui Costa', 'Suporte'],
  ['demo-ines', 'Inês Rodrigues', 'Suporte'],
  ['demo-marta', 'Marta Silva', 'Administrador'],
];
const ids = {};
const clients = {};

async function signIn(username) {
  const c = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { error } = await c.auth.signInWithPassword({ email: `${username}@users.helpdesk.app`, password: PW });
  if (error) throw error;
  return c;
}
const rpc = async (u, fn, args) => { const r = await clients[u].rpc(fn, args); if (r.error) throw new Error(fn + ': ' + r.error.message); return r.data; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--hide-scrollbars'] });
try {
  // ---- dados de demonstração
  for (const [username, name, role] of DEMO) {
    const { data, error } = await admin.auth.admin.createUser({ email: `${username}@users.helpdesk.app`, password: PW, email_confirm: true });
    if (error) throw error;
    const r = await admin.from('profiles').insert({ id: data.user.id, username, name, role_id: roles[role], must_change_password: false });
    if (r.error) throw r.error;
    ids[username] = data.user.id;
    clients[username] = await signIn(username);
  }

  // imagens das notícias (desenhadas num canvas)
  const page0 = await browser.newPage();
  const images = await page0.evaluate(() => {
    const draw = (c1, c2, shape) => {
      const cv = document.createElement('canvas'); cv.width = 640; cv.height = 360;
      const g = cv.getContext('2d');
      const grad = g.createLinearGradient(0, 0, 640, 360); grad.addColorStop(0, c1); grad.addColorStop(1, c2);
      g.fillStyle = grad; g.fillRect(0, 0, 640, 360);
      g.globalAlpha = 0.18; g.fillStyle = '#fff';
      for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(80 + i * 90, 300 - (i % 3) * 70, 40 + (i % 4) * 22, 0, Math.PI * 2); g.fill(); }
      g.globalAlpha = 0.95; g.fillStyle = '#fff'; g.font = 'bold 120px Segoe UI Emoji, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(shape, 320, 180);
      return cv.toDataURL('image/jpeg', 0.85);
    };
    return [draw('#5b5ce2', '#9b6cf0', '🚀'), draw('#0ea5a4', '#22c55e', '📘'), draw('#f59e0b', '#ef4444', '💡'), draw('#0284c7', '#5b5ce2', '🏆')];
  });
  await page0.close();
  const newsRows = [
    ['Bem-vindos ao novo HelpDesk', 'O portal de ajuda interno já está disponível para todas as equipas.', 'Usem o botão de ajuda para abrir pedidos.', images[0]],
    ['Manual de Atendimento 2026', 'Nova versão do manual com os procedimentos atualizados.', 'Disponível na intranet.', images[1]],
    ['Concurso de Ideias', 'Partilhe as suas ideias para melhorar o nosso dia a dia.', 'Participe até ao fim do mês.', images[2]],
    ['Objetivos de Novembro', 'Ranking das equipas e pontos de cada campanha.', 'Parabéns a todos!', images[3]],
  ];
  for (const [title, summary, content, image] of newsRows.reverse()) {
    const r = await clients['demo-marta'].from('news').insert({ title, summary, content, image });
    if (r.error) throw r.error;
    await sleep(50);
  }

  // pedidos
  const t1 = await rpc('demo-ana', 'create_ticket', { p_subject: 'Pagamento após anulação da apólice', p_message: 'Boa tarde! O cliente pagou depois de a apólice ser anulada. Tem de aguardar 8 semanas ou pode pedir a revogação ao banco?' });
  await rpc('demo-rui', 'send_message', { p_ticket: t1, p_body: 'Olá Ana! O cliente vai formalizar uma nova apólice?' });
  await rpc('demo-ana', 'send_message', { p_ticket: t1, p_body: 'Não, não vai.' });
  await rpc('demo-rui', 'send_message', { p_ticket: t1, p_body: 'Então abra um pedido pelo canal da apólice para devolver o valor ao cliente, porque o pagamento foi feito depois da anulação.' });
  await rpc('demo-ana', 'send_message', { p_ticket: t1, p_body: 'Perfeito, obrigada! 🙏' });
  const t2 = await rpc('demo-joao', 'create_ticket', { p_subject: 'Não consigo aceder ao simulador', p_message: 'Desde esta manhã que o simulador dá erro ao iniciar sessão.' });
  const t3 = await rpc('demo-joao', 'create_ticket', { p_subject: 'Dúvida sobre a campanha de Saúde', p_message: 'Os pontos da campanha contam a partir de que dia?' });
  await rpc('demo-ines', 'send_message', { p_ticket: t3, p_body: 'Contam a partir do dia 1 de novembro.' });
  const t4 = await rpc('demo-ana', 'create_ticket', { p_subject: 'Alteração de morada de cliente', p_message: 'Como altero a morada num contrato ativo?' });
  await rpc('demo-rui', 'send_message', { p_ticket: t4, p_body: 'Pelo separador Dados do cliente → Moradas.' });
  await rpc('demo-rui', 'close_ticket', { p_ticket: t4, p_reason: 'clarified', p_note: 'Indicado o caminho no sistema.' });
  void t2;

  // ---- capturas
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 1000, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('hd-theme', 'light'); } catch { /* */ } });
  const shot = async (name) => { await sleep(600); await page.screenshot({ path: path.join(OUT, name), type: 'png' }); console.log('captured', name); };
  async function login(username) {
    await page.goto(SITE + '/', { waitUntil: 'networkidle0' });
    await page.evaluate(() => { try { Object.keys(localStorage).filter((k) => k.startsWith('helpdesk-auth')).forEach((k) => localStorage.removeItem(k)); } catch { /* */ } });
    await page.goto(SITE + '/', { waitUntil: 'networkidle0' });
    await page.waitForSelector('.auth-form input');
    const inputs = await page.$$('.auth-form input');
    await inputs[0].type(username);
    await inputs[1].type(PW);
    await page.click('.auth-form button[type=submit]');
    await page.waitForSelector('.topbar', { timeout: 20000 });
    await sleep(1200);
  }

  await login('demo-ana');
  await shot('01-login-done-portal.png');
  await page.click('.fab'); await sleep(900);
  await shot('02-widget-list.png');
  await page.evaluate(() => [...document.querySelectorAll('.ticket-item')].find((b) => b.textContent.includes('anulação')).click());
  await sleep(1800);
  await shot('03-widget-chat.png');

  await login('demo-rui');
  await page.evaluate((id) => { location.hash = `#/suporte/active/${id}`; }, t1);
  await sleep(2200);
  await shot('04-support-chat.png');
  await page.evaluate(() => [...document.querySelectorAll('.conv-actions button')].find((b) => b.textContent.includes('Fechar')).click());
  await sleep(700);
  await page.evaluate(() => { document.querySelectorAll('.reason-option input')[1].click(); });
  await sleep(400);
  await shot('05-close-dialog.png');
  await page.keyboard.press('Escape');
  await page.evaluate(() => { location.hash = '#/suporte/queue'; });
  await sleep(1800);
  await shot('06-support-queue.png');

  await login('demo-marta');
  await page.evaluate(() => { location.hash = '#/admin/contas'; }); await sleep(1800);
  await shot('07-admin-accounts.png');
  await page.evaluate(() => { location.hash = '#/admin/cargos'; }); await sleep(1800);
  await shot('08-admin-roles.png');
  await page.goto(SITE + '/', { waitUntil: 'networkidle0' });
  await page.evaluate(() => { try { Object.keys(localStorage).filter((k) => k.startsWith('helpdesk-auth')).forEach((k) => localStorage.removeItem(k)); } catch { /* */ } });
  await page.goto(SITE + '/', { waitUntil: 'networkidle0' });
  await sleep(800);
  await shot('09-login.png');
} finally {
  await browser.close();
  // ---- limpeza: apaga todos os dados de demonstração
  await admin.from('tickets').delete().gt('id', 0);
  await admin.from('news').delete().gt('id', 0);
  for (const id of Object.values(ids)) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) console.log('cleanup error', error.message);
  }
  const left = await admin.from('profiles').select('username');
  console.log('contas que ficaram:', left.data.map((p) => p.username).join(', '));
}
