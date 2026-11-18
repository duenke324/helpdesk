'use strict';

(() => {
  // =========================================================================
  // Utilitários
  // =========================================================================

  const $app = document.getElementById('app');
  const $toasts = document.getElementById('toasts');

  const BOOL_PROPS = new Set(['checked', 'disabled', 'hidden', 'selected', 'required', 'multiple', 'autofocus', 'readOnly']);

  /** Cria elementos de forma segura (todo o texto entra como textContent). */
  function h(tag, props, ...children) {
    const el = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v === undefined || v === null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'value') el.value = v;
        else if (BOOL_PROPS.has(k)) el[k] = !!v;
        else el.setAttribute(k, v === true ? '' : String(v));
      }
    }
    append(el, children);
    return el;
  }

  /** Substitui os filhos ignorando null/false (replaceChildren escreveria "null"). */
  function setChildren(el, ...children) {
    el.replaceChildren();
    return append(el, children);
  }

  function append(el, children) {
    for (const c of children.flat(Infinity)) {
      if (c === null || c === undefined || c === false || c === '') continue;
      el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return el;
  }

  const ICONS = {
    help: ['c:12,12,10', 'M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3', 'M12 17h.01'],
    chat: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'],
    minus: ['M5 12h14'],
    maximize: ['M8 3H5a2 2 0 0 0-2 2v3', 'M21 8V5a2 2 0 0 0-2-2h-3', 'M3 16v3a2 2 0 0 0 2 2h3', 'M16 21h3a2 2 0 0 0 2-2v-3'],
    restore: ['M8 3v3a2 2 0 0 1-2 2H3', 'M21 8h-3a2 2 0 0 1-2-2V3', 'M3 16h3a2 2 0 0 1 2 2v3', 'M16 21v-3a2 2 0 0 1 2-2h3'],
    x: ['M18 6 6 18', 'M6 6l12 12'],
    send: ['M22 2 11 13', 'M22 2 15 22l-4-9-9-4z'],
    back: ['M19 12H5', 'M12 19l-7-7 7-7'],
    moon: ['M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z'],
    sun: ['c:12,12,4', 'M12 2v2', 'M12 20v2', 'M4.93 4.93l1.41 1.41', 'M17.66 17.66l1.41 1.41', 'M2 12h2', 'M20 12h2', 'M6.34 17.66l-1.41 1.41', 'M19.07 4.93l-1.41 1.41'],
    user: ['M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2', 'c:12,7,4'],
    users: ['M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2', 'c:9,7,4', 'M23 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
    plus: ['M12 5v14', 'M5 12h14'],
    search: ['c:11,11,8', 'M21 21l-4.35-4.35'],
    inbox: ['M22 12h-6l-2 3h-4l-2-3H2', 'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z'],
    list: ['M8 6h13', 'M8 12h13', 'M8 18h13', 'M3 6h.01', 'M3 12h.01', 'M3 18h.01'],
    check: ['M20 6 9 17l-5-5'],
    news: ['M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2', 'M18 14h-8', 'M15 18h-5', 'M10 6h8v4h-8z'],
    shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
    key: ['M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.78 7.78 5.5 5.5 0 0 1 7.78-7.78zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4'],
    logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9'],
    edit: ['M12 20h9', 'M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z'],
    trash: ['M3 6h18', 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6', 'M10 11v6', 'M14 11v6', 'M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2'],
    headset: ['M3 18v-6a9 9 0 0 1 18 0v6', 'M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z'],
    image: ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'c:8.5,8.5,1.5', 'M21 15l-5-5L5 21'],
    swap: ['M17 1l4 4-4 4', 'M3 11V9a4 4 0 0 1 4-4h14', 'M7 23l-4-4 4-4', 'M21 13v2a4 4 0 0 1-4 4H3'],
    chevron: ['M6 9l6 6 6-6'],
    refresh: ['M23 4v6h-6', 'M1 20v-6h6', 'M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15'],
  };
  const SVGNS = 'http://www.w3.org/2000/svg';

  function icon(name, size = 18) {
    const svg = document.createElementNS(SVGNS, 'svg');
    for (const [k, v] of Object.entries({
      viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor',
      'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'icon',
    })) svg.setAttribute(k, v);
    for (const d of ICONS[name] || []) {
      let node;
      if (d.startsWith('c:')) {
        const [cx, cy, r] = d.slice(2).split(',');
        node = document.createElementNS(SVGNS, 'circle');
        node.setAttribute('cx', cx); node.setAttribute('cy', cy); node.setAttribute('r', r);
      } else {
        node = document.createElementNS(SVGNS, 'path');
        node.setAttribute('d', d);
      }
      svg.append(node);
    }
    return svg;
  }

  const pad = (n) => String(n).padStart(2, '0');
  function fmtDateTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  function fmtDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }
  function fmtShort(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const now = new Date();
    const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    if (d.toDateString() === now.toDateString()) return time;
    if (d.getFullYear() === now.getFullYear()) return `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${time}`;
    return fmtDate(iso);
  }

  function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/);
    return ((parts[0] || '?')[0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  }

  function debounce(fn, ms) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  }

  function toast(message, type = 'info') {
    const el = h('div', { class: `toast toast-${type}`, role: type === 'error' ? 'alert' : 'status' }, message);
    $toasts.append(el);
    setTimeout(() => el.classList.add('toast-hide'), 3800);
    setTimeout(() => el.remove(), 4300);
  }

  const STATUS = {
    open: { label: 'Por atender', cls: 'st-open' },
    in_progress: { label: 'Em andamento', cls: 'st-progress' },
    closed: { label: 'Fechado', cls: 'st-closed' },
  };
  const statusChip = (s) => h('span', { class: `chip ${STATUS[s].cls}` }, STATUS[s].label);

  // =========================================================================
  // Estado e API
  // =========================================================================

  const S = {
    me: null,
    perms: new Set(),
    permissionList: [],
    view: null,
    viewName: null,
    widget: null,
    channel: null,
    reconnectTimer: null,
    loggingOut: false,
    nav: null,
  };
  const can = (p) => S.perms.has(p);

  // -------------------------------------------------------------------------
  // Supabase: cliente, erros e "rotas" da aplicação
  // As vistas continuam a chamar api(método, url) e recebem os mesmos formatos;
  // aqui cada rota é traduzida para consultas/funções do Supabase (com RLS)
  // ou para as funções de servidor da Vercel (/api/...).
  // -------------------------------------------------------------------------

  const CFG = window.HELPDESK_CONFIG || {};
  const EMAIL_DOMAIN = 'users.helpdesk.app';
  const usernameToEmail = (u) => `${String(u).trim().toLowerCase()}@${EMAIL_DOMAIN}`;
  const sb = window.supabase && CFG.supabaseUrl && CFG.supabaseAnonKey
    ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'helpdesk-auth' },
    })
    : null;

  const PERMISSIONS = [
    { key: 'news.view', label: 'Ver notícias', group: 'Portal' },
    { key: 'tickets.create', label: 'Abrir pedidos de ajuda', group: 'Portal' },
    { key: 'tickets.handle', label: 'Atender pedidos (painel de suporte)', group: 'Suporte' },
    { key: 'news.manage', label: 'Criar, editar e apagar notícias', group: 'Administração' },
    { key: 'users.manage', label: 'Criar contas e definir cargos', group: 'Administração' },
    { key: 'roles.manage', label: 'Criar e editar cargos', group: 'Administração' },
  ];

  function fail(message, status = 400) {
    const e = new Error(message);
    e.status = status;
    return e;
  }
  function networkFail() {
    const e = fail('Sem ligação ao servidor. Verifique a sua ligação e tente novamente.', 0);
    e.network = true;
    return e;
  }

  /** Converte erros do Supabase/Postgres em mensagens para o utilizador. */
  function fromDb(error, fallback = 'Ocorreu um erro inesperado.') {
    if (!error) return fail(fallback, 500);
    const msg = String(error.message || '');
    if (error.code === 'P0001') return fail(msg, 400);
    if (error.code === 'P0002') return fail(msg, 404);
    if (error.code === '42501') return fail('Não tem permissão para esta ação.', 403);
    if (error.code === '23505') return fail('Esse registo já existe.', 409);
    if (error.code === '23514') return fail('Dados inválidos.', 400);
    if (error.code === '23503') return fail('Este registo está a ser usado e não pode ser apagado.', 409);
    if (error.code === 'PGRST301' || error.code === 'PGRST303' || /JWT/i.test(msg)) return fail('A sua sessão terminou. Inicie sessão novamente.', 401);
    if (/fetch|network|load failed/i.test(msg)) return networkFail();
    console.error(error);
    return fail(fallback, 500);
  }

  async function run(promise, fallback) {
    let res;
    try { res = await promise; } catch { throw networkFail(); }
    if (res.error) throw fromDb(res.error, fallback);
    return res.data;
  }

  /** Chamada às funções de servidor da Vercel (precisam da service role). */
  async function serverCall(method, path, body) {
    const { data } = await sb.auth.getSession();
    const token = data && data.session && data.session.access_token;
    if (!token) throw fail('A sua sessão terminou. Inicie sessão novamente.', 401);
    let res;
    try {
      res = await fetch(path, {
        method,
        headers: { 'X-Requested-With': 'HelpDesk', 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body || {}),
      });
    } catch { throw networkFail(); }
    let out = null;
    try { out = await res.json(); } catch { /* sem corpo */ }
    if (!res.ok) throw fail((out && out.error) || `Erro ${res.status}`, res.status);
    return out;
  }

  async function myProfile() {
    const { data } = await sb.auth.getSession();
    if (!data || !data.session) throw fail('Sessão não iniciada.', 401);
    const profile = await run(sb.rpc('my_profile'));
    if (!profile) throw fail('Conta não encontrada.', 401);
    return profile;
  }

  const mapTicket = (r) => ({
    id: r.id,
    subject: r.subject,
    status: r.status,
    requester: { id: r.requester_id, name: r.requester_name },
    assignee: r.assignee_id ? { id: r.assignee_id, name: r.assignee_name } : null,
    createdAt: r.created_at,
    assignedAt: r.assigned_at,
    closedAt: r.closed_at,
    closeReason: r.close_reason,
    closeNote: r.close_note,
    closedBy: r.closed_by ? { id: r.closed_by, name: r.closed_by_name } : null,
    updatedAt: r.updated_at,
    unread: r.unread || 0,
    lastMessage: r.last_at ? { body: r.last_body, kind: r.last_kind, author: r.last_author, createdAt: r.last_at } : null,
  });

  const mapNews = (n) => ({
    id: n.id, title: n.title, summary: n.summary, content: n.content, image: n.image,
    author: n.author ? n.author.name : null, createdAt: n.created_at, updatedAt: n.updated_at,
  });

  const NEWS_COLS = 'id, title, summary, content, image, created_at, updated_at, author:profiles(name)';
  const idFrom = (m) => Number(m[1]);

  function newsPayload(b) {
    return { title: String(b.title || '').trim(), summary: String(b.summary || ''), content: String(b.content || ''), image: b.image || null };
  }

  const ROUTES = [
    ['POST', /^\/api\/login$/, async (m, b) => {
      let res;
      try {
        res = await sb.auth.signInWithPassword({ email: usernameToEmail(b.username), password: b.password });
      } catch { throw networkFail(); }
      if (res.error) {
        const msg = String(res.error.message || '');
        if (res.error.status === 429 || /rate limit|too many/i.test(msg)) throw fail('Demasiadas tentativas. Aguarde um pouco e tente novamente.', 429);
        if (/banned/i.test(msg)) throw fail('Esta conta está desativada. Contacte um administrador.', 403);
        if (/fetch|network/i.test(msg)) throw networkFail();
        throw fail('Utilizador ou palavra-passe incorretos.', 401);
      }
      const user = await myProfile();
      if (!user.active) {
        await sb.auth.signOut().catch(() => {});
        throw fail('Esta conta está desativada. Contacte um administrador.', 403);
      }
      return { user };
    }],
    ['POST', /^\/api\/logout$/, async () => { await sb.auth.signOut().catch(() => {}); return { ok: true }; }],
    ['GET', /^\/api\/me$/, async () => ({ user: await myProfile() })],
    ['POST', /^\/api\/me\/password$/, async (m, b) => {
      await serverCall('POST', '/api/change-password', b);
      await sb.auth.refreshSession().catch(() => {});
      return { user: await myProfile() };
    }],
    ['GET', /^\/api\/permissions$/, async () => {
      const rows = await run(sb.from('close_reasons').select('audience, key, label, needs_note, sort').order('sort'));
      const closeReasons = { support: [], requester: [] };
      for (const r of rows) (closeReasons[r.audience] || []).push({ key: r.key, label: r.label, note: r.needs_note });
      return { permissions: PERMISSIONS, closeReasons };
    }],

    // Pedidos
    ['GET', /^\/api\/tickets\/counts$/, async () => run(sb.rpc('ticket_counts'))],
    ['GET', /^\/api\/tickets$/, async (m, b, qs) => {
      const rows = await run(sb.rpc('list_tickets', { p_scope: qs.get('scope') || 'requested', p_q: qs.get('q') || null }));
      return { tickets: rows.map(mapTicket) };
    }],
    ['POST', /^\/api\/tickets$/, async (m, b) => ({ id: await run(sb.rpc('create_ticket', { p_subject: b.subject, p_message: b.message })) })],
    ['GET', /^\/api\/tickets\/(\d+)$/, async (m) => {
      const id = idFrom(m);
      const [rows, messages] = await Promise.all([
        run(sb.rpc('list_tickets', { p_scope: 'one', p_id: id })),
        run(sb.from('messages').select('id, kind, body, created_at, user_id, author:profiles(id, name)').eq('ticket_id', id).order('id')),
      ]);
      if (!rows.length) throw fail('Pedido não encontrado.', 404);
      return {
        ticket: mapTicket(rows[0]),
        messages: messages.map((x) => ({
          id: x.id, kind: x.kind, body: x.body, createdAt: x.created_at,
          author: x.user_id ? { id: x.user_id, name: x.author ? x.author.name : '—' } : null,
        })),
      };
    }],
    ['POST', /^\/api\/tickets\/(\d+)\/messages$/, async (m, b) => { await run(sb.rpc('send_message', { p_ticket: idFrom(m), p_body: b.body })); return { ok: true }; }],
    ['POST', /^\/api\/tickets\/(\d+)\/read$/, async (m, b) => { await run(sb.rpc('mark_read', { p_ticket: idFrom(m), p_last: b.lastMessageId ?? null })); return { ok: true }; }],
    ['POST', /^\/api\/tickets\/(\d+)\/assign$/, async (m, b) => { await run(sb.rpc('assign_ticket', { p_ticket: idFrom(m), p_user: b.userId || null })); return { ok: true }; }],
    ['POST', /^\/api\/tickets\/(\d+)\/close$/, async (m, b) => { await run(sb.rpc('close_ticket', { p_ticket: idFrom(m), p_reason: b.reason || '', p_note: b.note || null })); return { ok: true }; }],
    ['POST', /^\/api\/tickets\/(\d+)\/reopen$/, async (m) => { await run(sb.rpc('reopen_ticket', { p_ticket: idFrom(m) })); return { ok: true }; }],
    ['GET', /^\/api\/support-agents$/, async () => ({ agents: await run(sb.rpc('support_agents')) })],

    // Notícias
    ['GET', /^\/api\/news$/, async () => {
      const rows = await run(sb.from('news').select(NEWS_COLS).order('created_at', { ascending: false }).order('id', { ascending: false }));
      return { news: rows.map(mapNews) };
    }],
    ['POST', /^\/api\/news$/, async (m, b) => {
      const row = await run(sb.from('news').insert(newsPayload(b)).select('id').single(), 'Não foi possível publicar a notícia.');
      return { id: row.id };
    }],
    ['PUT', /^\/api\/news\/(\d+)$/, async (m, b) => {
      const rows = await run(sb.from('news').update(newsPayload(b)).eq('id', idFrom(m)).select('id'), 'Não foi possível guardar a notícia.');
      if (!rows.length) throw fail('Notícia não encontrada.', 404);
      return { ok: true };
    }],
    ['DELETE', /^\/api\/news\/(\d+)$/, async (m) => {
      const rows = await run(sb.from('news').delete().eq('id', idFrom(m)).select('id'));
      if (!rows.length) throw fail('Notícia não encontrada.', 404);
      return { ok: true };
    }],

    // Contas
    ['GET', /^\/api\/users$/, async () => {
      const rows = await run(sb.from('profiles')
        .select('id, username, name, active, must_change_password, created_at, role:roles(id, name, permissions)')
        .order('active', { ascending: false }).order('name'));
      return {
        users: rows.map((u) => ({
          id: u.id, username: u.username, name: u.name,
          role: { id: u.role.id, name: u.role.name }, permissions: u.role.permissions,
          active: u.active, mustChangePassword: u.must_change_password, createdAt: u.created_at,
        })),
      };
    }],
    ['POST', /^\/api\/users$/, async (m, b) => serverCall('POST', '/api/admin-users', b)],
    ['PUT', /^\/api\/users\/([0-9a-f-]{36})$/, async (m, b) => serverCall('PATCH', `/api/admin-users?id=${m[1]}`, b)],

    // Cargos
    ['GET', /^\/api\/roles$/, async () => {
      const rows = await run(sb.from('roles').select('id, name, permissions, is_system, created_at, profiles(count)').order('id'));
      return {
        roles: rows.map((r) => ({
          id: r.id, name: r.name, permissions: r.permissions, isSystem: r.is_system,
          userCount: (r.profiles && r.profiles[0] && r.profiles[0].count) || 0, createdAt: r.created_at,
        })),
      };
    }],
    ['POST', /^\/api\/roles$/, async (m, b) => {
      try {
        const row = await run(sb.from('roles').insert({ name: String(b.name || '').trim(), permissions: b.permissions || [] }).select('id').single());
        return { id: row.id };
      } catch (err) {
        if (err.status === 409) throw fail('Já existe um cargo com esse nome.', 409);
        throw err;
      }
    }],
    ['PUT', /^\/api\/roles\/(\d+)$/, async (m, b) => {
      let rows;
      try {
        rows = await run(sb.from('roles').update({ name: String(b.name || '').trim(), permissions: b.permissions || [] }).eq('id', idFrom(m)).select('id'));
      } catch (err) {
        if (err.status === 409) throw fail('Já existe um cargo com esse nome.', 409);
        throw err;
      }
      if (!rows.length) throw fail('Cargo não encontrado.', 404);
      return { ok: true };
    }],
    ['DELETE', /^\/api\/roles\/(\d+)$/, async (m) => {
      let rows;
      try {
        rows = await run(sb.from('roles').delete().eq('id', idFrom(m)).select('id'));
      } catch (err) {
        if (err.status === 409) throw fail('Este cargo está atribuído a contas. Mude-as de cargo primeiro.', 409);
        throw err;
      }
      if (!rows.length) throw fail('Não foi possível apagar o cargo.', 400);
      return { ok: true };
    }],
  ];

  async function api(method, url, body) {
    if (!sb) throw fail('A aplicação não está configurada (falta o ficheiro config.js).', 500);
    const u = new URL(url, location.origin);
    const route = ROUTES.find(([m, re]) => m === method && re.test(u.pathname));
    if (!route) throw fail('Recurso não encontrado.', 404);
    try {
      return await route[2](route[1].exec(u.pathname), body || {}, u.searchParams);
    } catch (err) {
      if (err.status === 401 && S.me && url !== '/api/login') loggedOut('A sua sessão terminou. Inicie sessão novamente.');
      if (err.status === 403 && /nova palavra-passe/.test(err.message) && S.me && !S.me.mustChangePassword) {
        S.me.mustChangePassword = true;
        renderForcePassword();
      }
      throw err;
    }
  }

  function setMe(user) {
    S.me = user;
    S.perms = new Set(user ? user.permissions : []);
  }

  // =========================================================================
  // Tema
  // =========================================================================

  function currentTheme() {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark' || attr === 'light') return attr;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function toggleTheme() {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('hd-theme', next); } catch { /* ignorado */ }
    document.querySelectorAll('.theme-toggle').forEach(updateThemeButton);
  }
  function updateThemeButton(btn) {
    const dark = currentTheme() === 'dark';
    setChildren(btn, icon(dark ? 'sun' : 'moon'));
    btn.title = dark ? 'Modo claro' : 'Modo escuro';
    btn.setAttribute('aria-label', btn.title);
  }
  function themeButton() {
    const btn = h('button', { class: 'icon-btn theme-toggle', type: 'button', onclick: toggleTheme });
    updateThemeButton(btn);
    return btn;
  }

  // =========================================================================
  // Modais
  // =========================================================================

  function openModal({ title, content, footer, size = '', onClose }) {
    const previouslyFocused = document.activeElement;
    const closeBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar', onclick: () => close() }, icon('x'));
    const dialog = h('div', { class: `modal ${size}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('div', { class: 'modal-head' }, h('h2', null, title), closeBtn),
      h('div', { class: 'modal-body' }, content),
      footer ? h('div', { class: 'modal-foot' }, footer) : null);
    const overlay = h('div', { class: 'modal-overlay' }, dialog);
    let downOnOverlay = false;
    overlay.addEventListener('mousedown', (e) => { downOnOverlay = e.target === overlay; });
    overlay.addEventListener('click', (e) => { if (e.target === overlay && downOnOverlay) close(); });
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      const all = document.querySelectorAll('.modal-overlay');
      if (all[all.length - 1] !== overlay) return;
      e.stopImmediatePropagation();
      close();
    };
    document.addEventListener('keydown', onKey);
    document.body.append(overlay);
    document.body.classList.add('modal-open');
    let closed = false;
    function close() {
      if (closed) return;
      closed = true;
      document.removeEventListener('keydown', onKey);
      overlay.remove();
      if (!document.querySelector('.modal-overlay')) document.body.classList.remove('modal-open');
      if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
      if (onClose) onClose();
    }
    setTimeout(() => {
      const first = dialog.querySelector('[autofocus], input:not([type=hidden]):not([disabled]), textarea, select, button.btn-primary');
      (first || closeBtn).focus();
    }, 0);
    return { close, dialog };
  }

  /** Modal com formulário: onSubmit(form) devolve uma Promise; erros aparecem dentro do modal. */
  function formModal({ title, fields, submitLabel = 'Guardar', onSubmit, size }) {
    const errorBox = h('div', { class: 'form-error', role: 'alert', hidden: true });
    const submitBtn = h('button', { class: 'btn btn-primary', type: 'submit' }, submitLabel);
    const form = h('form', { class: 'form', novalidate: true }, fields, errorBox);
    const footer = [
      h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => modal.close() }, 'Cancelar'),
      submitBtn,
    ];
    submitBtn.setAttribute('form', form.id = 'f' + Math.random().toString(36).slice(2));
    const modal = openModal({ title, content: form, footer, size });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorBox.hidden = true;
      submitBtn.disabled = true;
      try {
        await onSubmit(form);
        modal.close();
      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.hidden = false;
      } finally {
        submitBtn.disabled = false;
      }
    });
    return modal;
  }

  function confirmDialog(message, { title = 'Confirmar', confirmLabel = 'Confirmar', danger = false } = {}) {
    return new Promise((resolve) => {
      let result = false;
      const ok = h('button', {
        class: `btn ${danger ? 'btn-danger' : 'btn-primary'}`, type: 'button',
        onclick: () => { result = true; modal.close(); },
      }, confirmLabel);
      const modal = openModal({
        title, size: 'modal-sm',
        content: h('p', { class: 'confirm-text' }, message),
        footer: [h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => modal.close() }, 'Cancelar'), ok],
        onClose: () => resolve(result),
      });
      setTimeout(() => ok.focus(), 0);
    });
  }

  function field(label, input, hint) {
    return h('label', { class: 'field' }, h('span', { class: 'field-label' }, label), input, hint ? h('span', { class: 'field-hint' }, hint) : null);
  }

  // =========================================================================
  // Autenticação
  // =========================================================================

  function renderLogin(message) {
    const err = h('div', { class: 'form-error', role: 'alert', hidden: !message }, message || '');
    const username = h('input', { name: 'username', autocomplete: 'username', required: true, autofocus: true, maxlength: 60 });
    const password = h('input', { name: 'password', type: 'password', autocomplete: 'current-password', required: true, maxlength: 200 });
    const btn = h('button', { class: 'btn btn-primary btn-block', type: 'submit' }, 'Entrar');
    const form = h('form', { class: 'form auth-form' },
      field('Utilizador', username),
      field('Palavra-passe', password),
      err, btn);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      err.hidden = true;
      if (!username.value.trim() || !password.value) {
        err.textContent = 'Preencha o utilizador e a palavra-passe.';
        err.hidden = false;
        return;
      }
      btn.disabled = true;
      try {
        const { user } = await api('POST', '/api/login', { username: username.value.trim(), password: password.value });
        setMe(user);
        startApp();
      } catch (ex) {
        err.textContent = ex.message;
        err.hidden = false;
        password.value = '';
        password.focus();
      } finally {
        btn.disabled = false;
      }
    });
    setChildren($app, h('div', { class: 'auth-page' },
      h('div', { class: 'auth-corner' }, themeButton()),
      h('div', { class: 'auth-card' },
        h('div', { class: 'brand brand-lg' }, h('span', { class: 'brand-mark' }, icon('chat', 22)), h('span', null, 'HelpDesk')),
        h('p', { class: 'muted auth-sub' }, 'Inicie sessão com a sua conta da empresa.'),
        form)));
    setTimeout(() => username.focus(), 0);
  }

  function passwordFields() {
    const current = h('input', { type: 'password', autocomplete: 'current-password', required: true, maxlength: 200 });
    const next = h('input', { type: 'password', autocomplete: 'new-password', required: true, minlength: 8, maxlength: 72 });
    const confirm = h('input', { type: 'password', autocomplete: 'new-password', required: true, maxlength: 72 });
    const el = [
      field('Palavra-passe atual', current),
      field('Nova palavra-passe', next, 'Mínimo de 8 caracteres.'),
      field('Confirmar nova palavra-passe', confirm),
    ];
    async function submit() {
      if (!current.value) throw new Error('Indique a palavra-passe atual.');
      if (next.value.length < 8) throw new Error('A nova palavra-passe tem de ter pelo menos 8 caracteres.');
      if (next.value !== confirm.value) throw new Error('As novas palavras-passe não coincidem.');
      const { user } = await api('POST', '/api/me/password', { currentPassword: current.value, newPassword: next.value });
      return user;
    }
    return { el, submit };
  }

  function renderForcePassword() {
    closeEvents();
    teardownShell();
    destroyView();
    if (S.widget) { S.widget.destroy(); S.widget = null; }
    const pf = passwordFields();
    const err = h('div', { class: 'form-error', role: 'alert', hidden: true });
    const btn = h('button', { class: 'btn btn-primary btn-block', type: 'submit' }, 'Guardar e continuar');
    const form = h('form', { class: 'form auth-form', novalidate: true }, pf.el, err, btn);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      err.hidden = true;
      btn.disabled = true;
      try {
        const user = await pf.submit();
        setMe(user);
        toast('Palavra-passe alterada com sucesso.', 'success');
        startApp();
      } catch (ex) {
        err.textContent = ex.message;
        err.hidden = false;
      } finally {
        btn.disabled = false;
      }
    });
    setChildren($app, h('div', { class: 'auth-page' },
      h('div', { class: 'auth-card' },
        h('div', { class: 'brand brand-lg' }, h('span', { class: 'brand-mark' }, icon('key', 22)), h('span', null, 'Nova palavra-passe')),
        h('p', { class: 'muted auth-sub' }, `Olá ${S.me.name}. Por segurança, defina uma nova palavra-passe antes de continuar.`),
        form,
        h('button', { class: 'btn btn-link btn-block', type: 'button', onclick: logout }, 'Terminar sessão'))));
  }

  function openChangePassword() {
    const pf = passwordFields();
    formModal({
      title: 'Alterar palavra-passe',
      size: 'modal-sm',
      fields: pf.el,
      onSubmit: async () => {
        const user = await pf.submit();
        setMe(user);
        toast('Palavra-passe alterada. As outras sessões foram terminadas.', 'success');
      },
    });
  }

  async function logout() {
    S.loggingOut = true;
    try { await api('POST', '/api/logout', {}); } catch { /* ignorado */ }
    loggedOut();
  }

  function loggedOut(message) {
    closeEvents();
    destroyView();
    if (S.widget) { S.widget.destroy(); S.widget = null; }
    document.querySelectorAll('.modal-overlay').forEach((m) => m.remove());
    document.body.classList.remove('modal-open');
    teardownShell();
    setMe(null);
    S.loggingOut = false;
    document.title = 'HelpDesk';
    renderLogin(message);
  }

  // =========================================================================
  // Tempo real
  // =========================================================================

  function closeEvents() {
    clearTimeout(S.reconnectTimer);
    if (S.channel) { sb.removeChannel(S.channel); S.channel = null; }
  }

  /** Alterações em tempo real (Supabase Realtime; respeita o RLS de cada conta). */
  function connectEvents() {
    closeEvents();
    const me = S.me.id;
    let subscribedBefore = false;
    const idOf = (p) => (p.new && p.new.id) || (p.old && p.old.id);
    const ch = sb.channel(`helpdesk-${me}-${Date.now()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tickets' }, (p) => dispatch({ type: 'ticket', id: idOf(p) }))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (p) => dispatch({ type: 'ticket', id: p.new.ticket_id }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'news' }, () => dispatch({ type: 'news' }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'roles' }, () => { dispatch({ type: 'admin' }); dispatch({ type: 'me' }); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, (p) => {
        dispatch({ type: 'admin' });
        if (idOf(p) === me) dispatch({ type: 'me' });
      });
    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        // Depois de uma falha de ligação, volta a carregar tudo (podem ter-se perdido eventos).
        if (subscribedBefore) refreshEverything();
        subscribedBefore = true;
      }
    });
    S.channel = ch;
  }

  function dispatch(evt) {
    if (evt.type === 'me') return reloadMe().catch(() => {});
    if (S.view && S.view.onEvent) S.view.onEvent(evt);
    if (S.widget) S.widget.onEvent(evt);
    if (evt.type === 'ticket') refreshNavBadges();
  }

  function refreshEverything() {
    if (S.view && S.view.onEvent) S.view.onEvent({ type: 'refresh' });
    if (S.widget) S.widget.onEvent({ type: 'refresh' });
    refreshNavBadges();
  }

  async function reloadMe() {
    const before = S.me ? [...S.perms].sort().join(',') + '|' + S.me.role.id : '';
    const { user } = await api('GET', '/api/me');
    if (!user.active) {
      S.loggingOut = true;
      await sb.auth.signOut().catch(() => {});
      return loggedOut('Esta conta foi desativada. Contacte um administrador.');
    }
    const wasForced = S.me && S.me.mustChangePassword;
    setMe(user);
    if (user.mustChangePassword) return wasForced ? undefined : renderForcePassword();
    const after = [...S.perms].sort().join(',') + '|' + user.role.id;
    if (before !== after) {
      toast('As suas permissões foram atualizadas.', 'info');
      buildShell();
      route();
    } else {
      updateUserChip();
    }
  }

  // =========================================================================
  // Estrutura principal
  // =========================================================================

  function adminTabs() {
    return [
      { key: 'contas', label: 'Contas', perm: 'users.manage', icon: 'users', view: UsersAdmin },
      { key: 'cargos', label: 'Cargos', perm: 'roles.manage', icon: 'shield', view: RolesAdmin },
      { key: 'noticias', label: 'Notícias', perm: 'news.manage', icon: 'news', view: NewsAdmin },
    ].filter((t) => can(t.perm));
  }

  function navItems() {
    const items = [];
    if (can('news.view') || can('tickets.create')) items.push({ key: 'portal', label: 'Portal', icon: 'news' });
    if (can('tickets.handle')) items.push({ key: 'suporte', label: 'Suporte', icon: 'headset' });
    if (adminTabs().length) items.push({ key: 'admin', label: 'Administração', icon: 'shield' });
    return items;
  }

  function defaultHash() {
    const first = navItems()[0];
    return first ? `#/${first.key}` : '#/sem-acesso';
  }

  async function startApp() {
    if (S.me.mustChangePassword) return renderForcePassword();
    try {
      const { permissions, closeReasons } = await api('GET', '/api/permissions');
      S.permissionList = permissions;
      S.closeReasons = closeReasons;
    } catch { /* não crítico */ }
    buildShell();
    connectEvents();
    route();
  }

  function teardownShell() {
    if (S.shellCleanup) { S.shellCleanup(); S.shellCleanup = null; }
    S.nav = null;
    S.updateUserChip = null;
  }

  function buildShell() {
    teardownShell();
    destroyView();
    if (S.widget) { S.widget.destroy(); S.widget = null; }

    const navLinks = navItems().map((it) => {
      const badge = h('span', { class: 'nav-badge', hidden: true });
      const a = h('a', { class: 'nav-link', href: `#/${it.key}`, 'data-key': it.key }, icon(it.icon, 17), h('span', null, it.label), badge);
      return { key: it.key, a, badge };
    });
    S.nav = navLinks;

    const userChip = h('span', { class: 'user-chip-text' });
    const avatar = h('span', { class: 'avatar' });
    const menu = h('div', { class: 'user-menu', hidden: true, role: 'menu' });
    const menuBtn = h('button', { class: 'user-btn', type: 'button', 'aria-haspopup': 'true', 'aria-expanded': 'false' }, avatar, userChip, icon('chevron', 16));
    const closeMenu = () => { menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); };
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      menu.hidden = !menu.hidden;
      menuBtn.setAttribute('aria-expanded', String(!menu.hidden));
      if (!menu.hidden) renderMenu();
    });
    const onDocClick = (e) => { if (!menu.contains(e.target)) closeMenu(); };
    const onDocKey = (e) => { if (e.key === 'Escape') closeMenu(); };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onDocKey);
    S.shellCleanup = () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onDocKey);
    };

    function renderMenu() {
      setChildren(menu, 
        h('div', { class: 'user-menu-head' },
          h('strong', null, S.me.name),
          h('span', { class: 'muted' }, `@${S.me.username}`),
          h('span', { class: 'chip chip-role' }, S.me.role.name)),
        h('button', { class: 'menu-item', type: 'button', role: 'menuitem', onclick: () => { closeMenu(); openChangePassword(); } }, icon('key', 16), 'Alterar palavra-passe'),
        h('button', { class: 'menu-item', type: 'button', role: 'menuitem', onclick: () => { closeMenu(); logout(); } }, icon('logout', 16), 'Terminar sessão'));
    }

    const header = h('header', { class: 'topbar' },
      h('a', { class: 'brand', href: defaultHash() }, h('span', { class: 'brand-mark' }, icon('chat', 18)), h('span', null, 'HelpDesk')),
      h('nav', { class: 'topnav', 'aria-label': 'Navegação principal' }, navLinks.map((n) => n.a)),
      h('div', { class: 'top-actions' }, themeButton(), h('div', { class: 'user-wrap' }, menuBtn, menu)));

    const main = h('main', { class: 'main', id: 'main' });
    setChildren($app, header, main);

    S.updateUserChip = () => {
      userChip.textContent = S.me.name;
      avatar.textContent = initials(S.me.name);
    };
    S.updateUserChip();

    if (can('tickets.create')) {
      S.widget = HelpWidget();
      $app.append(S.widget.el);
    }
    refreshNavBadges();
  }

  function updateUserChip() { if (S.updateUserChip) S.updateUserChip(); }

  const refreshNavBadges = debounce(async () => {
    if (!S.me || !S.nav || !can('tickets.handle')) return;
    const n = S.nav.find((x) => x.key === 'suporte');
    if (!n) return;
    try {
      const c = await api('GET', '/api/tickets/counts');
      const total = c.queue + c.unread;
      n.badge.textContent = String(c.queue);
      n.badge.hidden = c.queue === 0;
      n.badge.title = `${c.queue} por atender`;
      n.a.classList.toggle('nav-attention', c.unread > 0);
      document.title = total > 0 ? `(${total}) HelpDesk` : 'HelpDesk';
    } catch { /* ignorado */ }
  }, 150);

  function destroyView() {
    if (S.view && S.view.destroy) S.view.destroy();
    S.view = null;
    S.viewName = null;
  }

  function route() {
    if (!S.me || S.me.mustChangePassword || !S.nav) return;
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    const name = parts[0];
    const allowed = navItems().map((n) => n.key);

    if (!allowed.includes(name)) {
      if (!allowed.length) {
        destroyView();
        document.getElementById('main').replaceChildren(h('div', { class: 'page' },
          h('div', { class: 'empty-state' }, icon('shield', 40), h('h2', null, 'Sem acesso'),
            h('p', { class: 'muted' }, 'O seu cargo ainda não tem permissões atribuídas. Contacte um administrador.'))));
        return;
      }
      history.replaceState(null, '', defaultHash());
      return route();
    }

    S.nav.forEach((n) => n.a.classList.toggle('active', n.key === name));

    if (S.viewName === name && S.view && S.view.update && S.view.update(parts) !== false) return;

    destroyView();
    let view;
    if (name === 'portal') view = PortalView();
    else if (name === 'suporte') view = SupportView(parts);
    else if (name === 'admin') view = AdminView(parts);
    S.view = view;
    S.viewName = name;
    document.getElementById('main').replaceChildren(view.el);
    if (view.mounted) view.mounted();
  }

  window.addEventListener('hashchange', route);

  // =========================================================================
  // Conversa de um pedido (partilhada entre o widget e o painel de suporte)
  // =========================================================================

  function Conversation(ticketId, { mode, isVisible = () => true, onRead = () => {}, onChanged = () => {}, onNewTicket, onBack }) {
    const info = h('div', { class: 'conv-info' });
    const actions = h('div', { class: 'conv-actions' });
    const list = h('div', { class: 'conv-messages', role: 'log', 'aria-live': 'polite', 'aria-label': 'Mensagens' });
    const footer = h('div', { class: 'conv-footer' });
    const textarea = h('textarea', { class: 'composer-input', rows: 1, placeholder: 'Escreva a sua mensagem…', maxlength: 5000, 'aria-label': 'Mensagem' });
    const sendBtn = h('button', { class: 'composer-send', type: 'submit', 'aria-label': 'Enviar mensagem', title: 'Enviar (Enter)' }, icon('send', 18));
    const composer = h('form', { class: 'composer' }, textarea, sendBtn);
    const el = h('div', { class: `conv conv-${mode}` },
      onBack ? h('button', { class: 'btn btn-ghost btn-sm conv-back', type: 'button', onclick: onBack }, icon('back', 16), 'Voltar à lista') : null,
      info, mode === 'agent' ? actions : null, list, footer);

    const resolveBtn = mode === 'requester'
      ? h('div', { class: 'composer-extra' }, h('button', {
        class: 'btn btn-link btn-sm', type: 'button',
        onclick: () => openCloseDialog(),
      }, icon('check', 14), 'Fechar pedido'))
      : null;

    let data = null;
    let destroyed = false;
    let loadSeq = 0;
    let sending = false;
    let renderedOnce = false;
    let wantFocus = false;

    function autosize() {
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 140) + 'px';
    }
    textarea.addEventListener('input', autosize);
    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        composer.requestSubmit();
      }
    });
    composer.addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = textarea.value.trim();
      if (!body || sending) return;
      sending = true;
      sendBtn.disabled = true;
      try {
        await api('POST', `/api/tickets/${ticketId}/messages`, { body });
        textarea.value = '';
        autosize();
        await load({ forceScroll: true });
        onChanged();
      } catch (err) {
        toast(err.message, 'error');
        if (err.status === 409) load();
      } finally {
        sending = false;
        sendBtn.disabled = false;
        if (!destroyed) textarea.focus();
      }
    });

    async function load({ forceScroll = false } = {}) {
      const seq = ++loadSeq;
      try {
        const d = await api('GET', `/api/tickets/${ticketId}`);
        if (destroyed || seq !== loadSeq) return;
        data = d;
        render(forceScroll);
        markReadIfVisible();
      } catch (err) {
        if (destroyed || seq !== loadSeq) return;
        setChildren(info);
        setChildren(actions);
        setChildren(footer);
        setChildren(list, h('div', { class: 'empty-state small' }, err.message));
      }
    }

    async function doAction(fn) {
      try {
        await fn();
        await load({ forceScroll: true });
        onChanged();
      } catch (err) {
        toast(err.message, 'error');
        load();
      }
    }

    function render(forceScroll) {
      const t = data.ticket;
      const me = S.me.id;
      // Medido antes de qualquer alteração ao layout.
      const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
      const prevTop = list.scrollTop;

      // Cabeçalho: quem abriu, quando, e quem está a atender.
      const assignee = t.assignee
        ? h('span', null, 'Atendido por ', h('strong', null, t.assignee.name), t.assignedAt ? h('span', { class: 'muted' }, ` · desde ${fmtDateTime(t.assignedAt)}`) : null)
        : h('span', { class: 'waiting' }, t.status === 'closed' ? 'Fechado sem atribuição' : 'A aguardar atendimento');
      setChildren(info, 
        h('div', { class: 'conv-title-row' },
          h('span', { class: 'conv-id' }, `#${t.id}`),
          h('h3', { class: 'conv-subject', title: t.subject }, t.subject),
          statusChip(t.status)),
        h('div', { class: 'conv-meta' },
          h('span', null, 'Aberto por ', h('strong', null, t.requester.id === me ? `${t.requester.name} (você)` : t.requester.name)),
          h('span', { class: 'dot-sep' }, '•'),
          h('span', null, fmtDateTime(t.createdAt))),
        h('div', { class: 'conv-meta' }, h('span', { class: 'meta-icon' }, icon('headset', 14)), assignee),
        t.status === 'closed' && t.closedAt ? h('div', { class: 'conv-close-info' },
          h('div', null, `Fechado em ${fmtDateTime(t.closedAt)}`, t.closedBy ? ` por ${t.closedBy.name}` : ''),
          t.closeReason ? h('div', null, 'Motivo: ', h('strong', null, t.closeReason)) : null,
          t.closeNote ? h('div', { class: 'close-note' }, t.closeNote) : null) : null);

      if (mode === 'agent') renderAgentActions(t);

      // Rodapé (antes das mensagens, para que a altura da lista já esteja certa ao fazer scroll).
      if (t.status === 'closed') {
        setChildren(footer, h('div', { class: 'conv-closed' },
          h('span', null, `Este pedido foi fechado${t.closedAt ? ' em ' + fmtDateTime(t.closedAt) : ''}.`),
          mode === 'requester' && onNewTicket ? h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: onNewTicket }, 'Abrir novo pedido') : null));
      } else if (!footer.contains(composer)) {
        setChildren(footer, composer, resolveBtn);
      }
      if (wantFocus && footer.contains(composer)) {
        wantFocus = false;
        textarea.focus();
      }

      // Mensagens
      const nodes = data.messages.map((m) => {
        if (m.kind === 'system') {
          return h('div', { class: 'msg-system' }, h('span', null, m.body), h('time', { datetime: m.createdAt }, fmtDateTime(m.createdAt)));
        }
        const mine = m.author && m.author.id === me;
        return h('div', { class: `msg ${mine ? 'msg-mine' : 'msg-other'}` },
          h('div', { class: 'msg-meta' },
            h('span', { class: 'msg-author' }, m.author ? m.author.name : 'Conta removida'),
            h('span', { class: 'dot-sep' }, '•'),
            h('time', { datetime: m.createdAt }, fmtDateTime(m.createdAt))),
          h('div', { class: 'msg-bubble' }, m.body));
      });
      setChildren(list, ...nodes);
      if (!renderedOnce || forceScroll || nearBottom) list.scrollTop = list.scrollHeight;
      else list.scrollTop = prevTop;
      renderedOnce = true;
    }

    async function openCloseDialog() {
      const t = data && data.ticket;
      if (!t) return;
      if (!S.closeReasons) {
        try { S.closeReasons = (await api('GET', '/api/permissions')).closeReasons; } catch (err) { return toast(err.message, 'error'); }
      }
      const reasons = S.closeReasons[t.requester.id === S.me.id ? 'requester' : 'support'] || [];
      const groupName = `close-reason-${ticketId}`;
      const note = h('textarea', { rows: 3, maxlength: 500 });
      const noteHint = h('span', { class: 'field-hint' });
      const options = reasons.map((r) => {
        const input = h('input', { type: 'radio', name: groupName, value: r.key, onchange: syncNote });
        return h('label', { class: 'reason-option' }, input, h('span', null, r.label));
      });
      const selected = () => {
        const input = options.map((o) => o.querySelector('input')).find((i) => i.checked);
        return input ? reasons.find((r) => r.key === input.value) : null;
      };
      function syncNote() {
        const required = !!(selected() && selected().note);
        note.placeholder = required ? 'Descreva o motivo…' : 'Observação (opcional)';
        noteHint.textContent = required ? 'Obrigatório para este motivo.' : 'Opcional. Fica visível no histórico do pedido.';
        if (required) note.focus();
      }
      syncNote();

      formModal({
        title: `Fechar pedido #${t.id}`,
        submitLabel: 'Fechar pedido',
        fields: [
          h('p', { class: 'close-subject' }, t.subject),
          h('div', { class: 'field', role: 'radiogroup', 'aria-label': 'Motivo do fecho' },
            h('span', { class: 'field-label' }, 'Motivo do fecho'),
            h('div', { class: 'reason-list' }, options)),
          field('Observação', note, noteHint),
        ],
        onSubmit: async () => {
          const r = selected();
          if (!r) throw new Error('Selecione o motivo para fechar o pedido.');
          const n = note.value.trim();
          if (r.note && n.length < 3) throw new Error('Descreva o motivo para fechar o pedido.');
          await api('POST', `/api/tickets/${ticketId}/close`, { reason: r.key, note: n });
          toast('Pedido fechado.', 'success');
          await load({ forceScroll: true });
          onChanged();
        },
      });
    }

    function renderAgentActions(t) {
      const btns = [];
      if (t.status !== 'closed') {
        if (!t.assignee || t.assignee.id !== S.me.id) {
          btns.push(h('button', {
            class: 'btn btn-primary btn-sm', type: 'button',
            onclick: () => doAction(() => api('POST', `/api/tickets/${ticketId}/assign`, {})),
          }, icon('headset', 15), t.assignee ? 'Assumir pedido' : 'Atender pedido'));
        }
        btns.push(h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => openTransfer(t) }, icon('swap', 15), 'Transferir'));
        btns.push(h('button', {
          class: 'btn btn-ghost btn-sm', type: 'button',
          onclick: () => openCloseDialog(),
        }, icon('check', 15), 'Fechar pedido'));
      } else {
        btns.push(h('button', {
          class: 'btn btn-ghost btn-sm', type: 'button',
          onclick: () => doAction(() => api('POST', `/api/tickets/${ticketId}/reopen`, {})),
        }, icon('refresh', 15), 'Reabrir pedido'));
      }
      setChildren(actions, ...btns);
    }

    async function openTransfer(t) {
      let agents;
      try {
        ({ agents } = await api('GET', '/api/support-agents'));
      } catch (err) { return toast(err.message, 'error'); }
      const options = agents.filter((a) => !t.assignee || a.id !== t.assignee.id);
      if (!options.length) return toast('Não há outros elementos do suporte disponíveis.', 'info');
      const select = h('select', { required: true },
        h('option', { value: '' }, 'Selecione…'),
        options.map((a) => h('option', { value: a.id }, a.id === S.me.id ? `${a.name} (eu)` : a.name)));
      formModal({
        title: `Transferir pedido #${t.id}`,
        size: 'modal-sm',
        submitLabel: 'Transferir',
        fields: [field('Transferir para', select)],
        onSubmit: async () => {
          if (!select.value) throw new Error('Selecione a pessoa que vai atender o pedido.');
          await api('POST', `/api/tickets/${ticketId}/assign`, { userId: select.value });
          await load({ forceScroll: true });
          onChanged();
          toast('Pedido transferido.', 'success');
        },
      });
    }

    function markReadIfVisible() {
      if (!data || destroyed || !isVisible() || !data.ticket.unread) return;
      const last = data.messages[data.messages.length - 1];
      if (!last) return;
      data.ticket.unread = 0;
      api('POST', `/api/tickets/${ticketId}/read`, { lastMessageId: last.id }).then(onRead).catch(() => {});
    }

    load();
    return {
      el,
      id: ticketId,
      load,
      markReadIfVisible,
      focus() {
        if (footer.contains(composer)) textarea.focus();
        else wantFocus = true;
      },
      destroy() { destroyed = true; },
    };
  }

  // =========================================================================
  // Widget "Pedidos de Ajuda" (funcionários)
  // =========================================================================

  function HelpWidget() {
    let open = false;
    let maximized = false;
    let mode = 'list';
    let conv = null;
    let tickets = [];
    let listSeq = 0;
    let draft = { subject: '', message: '' };

    const badge = h('span', { class: 'fab-badge', hidden: true });
    const fab = h('button', { class: 'fab', type: 'button', title: 'Pedidos de ajuda', 'aria-label': 'Pedidos de ajuda', onclick: () => setOpen(!open) }, icon('help', 24), badge);

    const titleEl = h('h2', { class: 'hp-title' });
    const backBtn = h('button', { class: 'icon-btn', type: 'button', title: 'Voltar', 'aria-label': 'Voltar', onclick: () => showList() }, icon('back', 17));
    const minBtn = h('button', { class: 'icon-btn', type: 'button', title: 'Minimizar', 'aria-label': 'Minimizar', onclick: () => setOpen(false) }, icon('minus', 17));
    const maxBtn = h('button', { class: 'icon-btn', type: 'button', onclick: () => { maximized = !maximized; syncSize(); } });
    const body = h('div', { class: 'hp-body' });
    const panel = h('section', { class: 'help-panel', hidden: true, 'aria-label': 'Pedidos de ajuda' },
      h('div', { class: 'hp-head' }, backBtn, titleEl, h('div', { class: 'hp-tools' }, minBtn, maxBtn)),
      body);
    const el = h('div', { class: 'help-widget' }, panel, fab);

    function syncSize() {
      panel.classList.toggle('maximized', maximized);
      setChildren(maxBtn, icon(maximized ? 'restore' : 'maximize', 16));
      maxBtn.title = maximized ? 'Restaurar' : 'Maximizar';
      maxBtn.setAttribute('aria-label', maxBtn.title);
    }
    syncSize();

    function setOpen(v) {
      open = v;
      panel.hidden = !open;
      fab.classList.toggle('fab-active', open);
      if (open) {
        if (mode === 'list') loadList();
        if (conv) { conv.load(); conv.focus(); }
      }
    }

    function setMode(m, title) {
      mode = m;
      titleEl.textContent = title;
      backBtn.hidden = m === 'list';
    }

    function showList() {
      if (conv) { conv.destroy(); conv = null; }
      setMode('list', 'Pedidos de Ajuda');
      renderList();
      loadList();
    }

    function renderList() {
      if (mode !== 'list') return;
      const items = tickets.map((t) => h('button', { class: 'ticket-item', type: 'button', onclick: () => showTicket(t.id) },
        h('span', { class: 'ti-top' },
          h('span', { class: 'ti-subject' }, t.subject),
          t.unread ? h('span', { class: 'count-badge', title: 'Mensagens novas' }, String(t.unread)) : null),
        h('span', { class: 'ti-meta' },
          statusChip(t.status),
          h('span', { class: 'ti-assignee' }, t.assignee ? `Atendido por ${t.assignee.name}` : (t.status === 'closed' ? 'Fechado' : 'A aguardar atendimento'))),
        h('span', { class: 'ti-meta muted' }, `#${t.id} · Aberto em ${fmtDateTime(t.createdAt)}`)));
      setChildren(body, 
        h('div', { class: 'hp-list-head' },
          h('p', { class: 'muted' }, 'Tem alguma dúvida? Abra um pedido e a equipa de suporte responde aqui.'),
          h('button', { class: 'btn btn-primary btn-block', type: 'button', onclick: showNew }, icon('plus', 16), 'Novo pedido')),
        tickets.length
          ? h('div', { class: 'ticket-list' }, items)
          : h('div', { class: 'empty-state small' }, icon('inbox', 32), h('p', null, 'Ainda não abriu nenhum pedido.')));
    }

    async function loadList() {
      const seq = ++listSeq;
      try {
        const res = await api('GET', '/api/tickets?scope=requested');
        if (seq !== listSeq) return;
        tickets = res.tickets;
        const unreadTickets = tickets.filter((t) => t.unread > 0).length;
        badge.textContent = String(unreadTickets);
        badge.hidden = unreadTickets === 0;
        renderList();
      } catch { /* ignorado */ }
    }

    function showNew() {
      if (conv) { conv.destroy(); conv = null; }
      setMode('new', 'Novo pedido');
      const subject = h('input', { maxlength: 150, required: true, value: draft.subject, placeholder: 'Ex.: Pagamento após anulação da apólice' });
      const message = h('textarea', { rows: 6, maxlength: 5000, required: true, value: draft.message, placeholder: 'Descreva a sua dúvida com o máximo de detalhe…' });
      subject.addEventListener('input', () => { draft.subject = subject.value; });
      message.addEventListener('input', () => { draft.message = message.value; });
      const err = h('div', { class: 'form-error', role: 'alert', hidden: true });
      const btn = h('button', { class: 'btn btn-primary btn-block', type: 'submit' }, icon('send', 16), 'Enviar pedido');
      const form = h('form', { class: 'form hp-new', novalidate: true }, field('Assunto', subject), field('Mensagem', message), err, btn);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        err.hidden = true;
        if (!subject.value.trim() || !message.value.trim()) {
          err.textContent = 'Preencha o assunto e a mensagem.';
          err.hidden = false;
          return;
        }
        btn.disabled = true;
        try {
          const { id } = await api('POST', '/api/tickets', { subject: subject.value.trim(), message: message.value.trim() });
          draft = { subject: '', message: '' };
          toast('Pedido enviado. A equipa de suporte foi notificada.', 'success');
          loadList();
          showTicket(id);
        } catch (ex) {
          err.textContent = ex.message;
          err.hidden = false;
        } finally {
          btn.disabled = false;
        }
      });
      setChildren(body, form);
      setTimeout(() => subject.focus(), 0);
    }

    function showTicket(id) {
      if (conv) conv.destroy();
      setMode('ticket', `Pedido #${id}`);
      conv = Conversation(id, {
        mode: 'requester',
        isVisible: () => open && document.visibilityState === 'visible',
        onRead: loadList,
        onChanged: loadList,
        onNewTicket: showNew,
      });
      setChildren(body, conv.el);
      setTimeout(() => conv && conv.focus(), 50);
    }

    const onVisibility = () => { if (document.visibilityState === 'visible' && conv) conv.markReadIfVisible(); };
    document.addEventListener('visibilitychange', onVisibility);

    setMode('list', 'Pedidos de Ajuda');
    renderList();
    loadList();

    return {
      el,
      onEvent(evt) {
        if (evt.type === 'ticket' || evt.type === 'refresh') {
          loadList();
          if (conv && (evt.type === 'refresh' || evt.id === conv.id)) conv.load();
        }
      },
      destroy() {
        if (conv) conv.destroy();
        document.removeEventListener('visibilitychange', onVisibility);
        el.remove();
      },
    };
  }

  // =========================================================================
  // Portal (notícias)
  // =========================================================================

  function PortalView() {
    const grid = h('div', { class: 'news-grid' });
    const el = h('div', { class: 'page' },
      h('div', { class: 'page-head' },
        h('div', null, h('h1', null, can('news.view') ? 'Últimas Notícias' : 'Portal'),
          h('p', { class: 'muted' }, `Olá, ${S.me.name.split(' ')[0]}.`))),
      can('news.view') ? grid : h('div', { class: 'empty-state' }, icon('help', 40), h('h2', null, 'Precisa de ajuda?'),
        h('p', { class: 'muted' }, 'Use o botão de ajuda no canto inferior direito para abrir um pedido ao suporte.')));

    let seq = 0;
    async function load() {
      if (!can('news.view')) return;
      const s = ++seq;
      if (!grid.childElementCount) setChildren(grid, h('div', { class: 'muted' }, 'A carregar notícias…'));
      try {
        const { news } = await api('GET', '/api/news');
        if (s !== seq) return;
        if (!news.length) {
          setChildren(grid, h('div', { class: 'empty-state grid-span' }, icon('news', 40), h('h2', null, 'Ainda não há notícias'), h('p', { class: 'muted' }, 'As novidades publicadas pela administração aparecem aqui.')));
          return;
        }
        setChildren(grid, ...news.map(newsCard));
      } catch (err) {
        setChildren(grid, h('div', { class: 'empty-state grid-span' }, err.message));
      }
    }

    function newsCard(n) {
      return h('article', { class: 'news-card' },
        n.image ? h('img', { class: 'news-img', src: n.image, alt: '', loading: 'lazy' }) : h('div', { class: 'news-img news-img-empty' }, icon('image', 28), h('span', null, 'Sem imagem')),
        h('div', { class: 'news-body' },
          h('h3', { class: 'news-title' }, n.title),
          h('p', { class: 'news-summary' }, n.summary || n.content),
          h('div', { class: 'news-date muted' }, fmtDate(n.createdAt))),
        h('button', { class: 'btn btn-primary news-btn', type: 'button', onclick: () => openNews(n) }, 'Ler mais'));
    }

    load();
    return { el, onEvent(evt) { if (evt.type === 'news' || evt.type === 'refresh') load(); } };
  }

  function openNews(n) {
    openModal({
      title: n.title,
      size: 'modal-lg',
      content: h('article', { class: 'news-full' },
        n.image ? h('img', { class: 'news-full-img', src: n.image, alt: '' }) : null,
        h('div', { class: 'muted news-full-meta' }, `Publicado em ${fmtDateTime(n.createdAt)}${n.author ? ' por ' + n.author : ''}`),
        n.summary ? h('p', { class: 'news-full-summary' }, n.summary) : null,
        n.content ? h('div', { class: 'news-full-content' }, n.content) : null),
    });
  }

  // =========================================================================
  // Painel de suporte
  // =========================================================================

  const SUPPORT_FILTERS = [
    { key: 'queue', label: 'Por atender', icon: 'inbox' },
    { key: 'mine', label: 'Atribuídos a mim', icon: 'user' },
    { key: 'active', label: 'Todos em aberto', icon: 'list' },
    { key: 'closed', label: 'Fechados', icon: 'check' },
  ];

  function SupportView(initialParts) {
    let scope = 'queue';
    let ticketId = null;
    let q = '';
    let conv = null;
    let listSeq = 0;
    let tickets = [];

    const filterEls = {};
    const filterNav = h('nav', { class: 'sp-filters', 'aria-label': 'Filtros' }, SUPPORT_FILTERS.map((f) => {
      const count = h('span', { class: 'sp-count' }, '0');
      const a = h('a', { class: 'sp-filter', href: `#/suporte/${f.key}` }, icon(f.icon, 17), h('span', null, f.label), count);
      filterEls[f.key] = { a, count };
      return a;
    }));
    const stats = h('div', { class: 'sp-stats' });
    const search = h('input', { type: 'search', placeholder: 'Pesquisar por assunto, nome ou nº…', 'aria-label': 'Pesquisar pedidos' });
    search.addEventListener('input', debounce(() => { q = search.value.trim(); loadList(); }, 250));
    const listTitle = h('h2', { class: 'sp-list-title' });
    const listEl = h('div', { class: 'sp-list' });
    const convWrap = h('section', { class: 'sp-conv' });

    const el = h('div', { class: 'support' },
      h('aside', { class: 'sp-side' },
        h('div', { class: 'sp-side-head' }, h('span', { class: 'sp-side-icon' }, icon('headset', 20)), h('div', null, h('strong', null, 'Painel de Suporte'), h('span', { class: 'muted' }, S.me.name))),
        filterNav,
        stats),
      h('section', { class: 'sp-list-col' },
        h('div', { class: 'sp-list-head' }, listTitle, h('div', { class: 'search-box' }, icon('search', 16), search)),
        listEl),
      convWrap);

    function applyParts(parts) {
      const newScope = SUPPORT_FILTERS.some((f) => f.key === parts[1]) ? parts[1] : 'queue';
      const newId = parts[2] && /^\d+$/.test(parts[2]) ? Number(parts[2]) : null;
      const scopeChanged = newScope !== scope;
      scope = newScope;
      if (newId !== ticketId) {
        ticketId = newId;
        openConversation();
      }
      for (const f of SUPPORT_FILTERS) filterEls[f.key].a.classList.toggle('active', f.key === scope);
      listTitle.textContent = SUPPORT_FILTERS.find((f) => f.key === scope).label;
      el.classList.toggle('has-ticket', !!ticketId);
      if (scopeChanged) { setChildren(listEl, h('div', { class: 'muted sp-loading' }, 'A carregar…')); loadList(); } else renderList();
    }

    function openConversation() {
      if (conv) { conv.destroy(); conv = null; }
      if (!ticketId) {
        setChildren(convWrap, h('div', { class: 'empty-state' }, icon('chat', 40), h('h2', null, 'Selecione um pedido'), h('p', { class: 'muted' }, 'Escolha um pedido da lista para ver a conversa e responder.')));
        return;
      }
      conv = Conversation(ticketId, {
        mode: 'agent',
        isVisible: () => document.visibilityState === 'visible',
        onRead: () => { loadList(); refreshNavBadges(); },
        onChanged: () => { loadList(); loadCounts(); refreshNavBadges(); },
        onBack: () => { location.hash = `#/suporte/${scope}`; },
      });
      setChildren(convWrap, conv.el);
    }

    async function loadList() {
      const s = ++listSeq;
      try {
        const params = new URLSearchParams({ scope });
        if (q) params.set('q', q);
        const res = await api('GET', `/api/tickets?${params}`);
        if (s !== listSeq) return;
        tickets = res.tickets;
        renderList();
      } catch (err) {
        if (s === listSeq) setChildren(listEl, h('div', { class: 'empty-state small' }, err.message));
      }
    }

    function renderList() {
      if (!tickets.length) {
        setChildren(listEl, h('div', { class: 'empty-state small' }, icon('inbox', 32), h('p', null, q ? 'Nenhum pedido corresponde à pesquisa.' : 'Não há pedidos nesta lista.')));
        return;
      }
      setChildren(listEl, ...tickets.map((t) => {
        const preview = t.lastMessage
          ? (t.lastMessage.kind === 'system' ? h('em', null, t.lastMessage.body) : [h('strong', null, `${t.lastMessage.author || '—'}: `), t.lastMessage.body])
          : '';
        return h('a', { class: `sp-item${t.id === ticketId ? ' active' : ''}${t.unread ? ' unread' : ''}`, href: `#/suporte/${scope}/${t.id}` },
          h('div', { class: 'sp-item-top' },
            h('span', { class: 'sp-item-subject' }, h('span', { class: 'conv-id' }, `#${t.id}`), ' ', t.subject),
            h('time', { class: 'sp-item-time', datetime: t.updatedAt, title: fmtDateTime(t.updatedAt) }, fmtShort(t.updatedAt))),
          h('div', { class: 'sp-item-meta' },
            h('span', { class: 'avatar avatar-xs' }, initials(t.requester.name)),
            h('span', { class: 'sp-item-req' }, t.requester.name),
            statusChip(t.status),
            t.unread ? h('span', { class: 'count-badge', title: 'Mensagens novas' }, String(t.unread)) : null),
          h('div', { class: 'sp-item-preview' }, preview),
          h('div', { class: 'sp-item-foot muted' },
            `Aberto ${fmtDateTime(t.createdAt)}`, ' · ',
            t.assignee ? `Atendido por ${t.assignee.id === S.me.id ? 'mim' : t.assignee.name}` : 'Sem responsável',
            t.status === 'closed' && t.closeReason ? ` · Motivo: ${t.closeReason}` : ''));
      }));
    }

    async function loadCounts() {
      try {
        const c = await api('GET', '/api/tickets/counts');
        for (const f of SUPPORT_FILTERS) filterEls[f.key].count.textContent = String(c[f.key]);
        filterEls.queue.count.classList.toggle('hot', c.queue > 0);
        setChildren(stats, 
          h('div', { class: 'sp-stat' }, h('strong', null, String(c.queue)), h('span', null, 'por atender')),
          h('div', { class: 'sp-stat' }, h('strong', null, String(c.mine)), h('span', null, 'comigo')),
          h('div', { class: 'sp-stat' }, h('strong', null, String(c.unread)), h('span', null, 'com mensagens novas')));
      } catch { /* ignorado */ }
    }

    const onVisibility = () => { if (document.visibilityState === 'visible' && conv) conv.markReadIfVisible(); };
    document.addEventListener('visibilitychange', onVisibility);

    scope = null; // força o carregamento inicial
    ticketId = undefined;
    applyParts(initialParts);
    loadCounts();

    return {
      el,
      update(parts) { applyParts(parts); },
      onEvent(evt) {
        if (evt.type === 'ticket' || evt.type === 'refresh') {
          loadList();
          loadCounts();
          if (conv && (evt.type === 'refresh' || evt.id === conv.id)) conv.load();
        }
      },
      destroy() {
        if (conv) conv.destroy();
        document.removeEventListener('visibilitychange', onVisibility);
      },
    };
  }

  // =========================================================================
  // Administração
  // =========================================================================

  function AdminView(parts) {
    const tabs = adminTabs();
    const current = tabs.find((t) => t.key === parts[1]) || tabs[0];
    if (parts[1] !== current.key) history.replaceState(null, '', `#/admin/${current.key}`);
    const sub = current.view();
    const el = h('div', { class: 'page' },
      h('div', { class: 'page-head' }, h('div', null, h('h1', null, 'Administração'), h('p', { class: 'muted' }, 'Gestão de contas, cargos e notícias.'))),
      h('div', { class: 'tabs', role: 'tablist' }, tabs.map((t) => h('a', {
        class: `tab${t.key === current.key ? ' active' : ''}`, href: `#/admin/${t.key}`, role: 'tab', 'aria-selected': String(t.key === current.key),
      }, icon(t.icon, 16), t.label))),
      sub.el);
    return {
      el,
      update(p) { return (p[1] || tabs[0].key) === current.key ? undefined : false; },
      onEvent: (evt) => sub.onEvent && sub.onEvent(evt),
      destroy: () => sub.destroy && sub.destroy(),
    };
  }

  async function fetchRoles() {
    const { roles } = await api('GET', '/api/roles');
    return roles;
  }

  // --- Contas ---------------------------------------------------------------

  function UsersAdmin() {
    let users = [];
    let roles = [];
    let filter = '';
    const tbody = h('tbody');
    const search = h('input', { type: 'search', placeholder: 'Pesquisar contas…', 'aria-label': 'Pesquisar contas' });
    search.addEventListener('input', () => { filter = search.value.trim().toLowerCase(); render(); });
    const el = h('div', { class: 'card' },
      h('div', { class: 'card-toolbar' },
        h('div', { class: 'search-box' }, icon('search', 16), search),
        h('button', { class: 'btn btn-primary', type: 'button', onclick: () => openUserForm() }, icon('plus', 16), 'Nova conta')),
      h('div', { class: 'table-wrap' }, h('table', { class: 'table' },
        h('thead', null, h('tr', null, h('th', null, 'Nome'), h('th', null, 'Utilizador'), h('th', null, 'Cargo'), h('th', null, 'Estado'), h('th', null, 'Criada em'), h('th', { class: 'col-actions' }, ''))),
        tbody)));

    async function load() {
      try {
        const [u, r] = await Promise.all([api('GET', '/api/users'), fetchRoles()]);
        users = u.users;
        roles = r;
        render();
      } catch (err) {
        setChildren(tbody, h('tr', null, h('td', { colspan: 6, class: 'muted' }, err.message)));
      }
    }

    function render() {
      const rows = users.filter((u) => !filter || u.name.toLowerCase().includes(filter) || u.username.toLowerCase().includes(filter) || u.role.name.toLowerCase().includes(filter));
      if (!rows.length) {
        setChildren(tbody, h('tr', null, h('td', { colspan: 6, class: 'muted center' }, 'Nenhuma conta encontrada.')));
        return;
      }
      setChildren(tbody, ...rows.map((u) => h('tr', { class: u.active ? '' : 'row-muted' },
        h('td', null, h('div', { class: 'cell-user' }, h('span', { class: 'avatar avatar-sm' }, initials(u.name)), h('span', null, u.name, u.id === S.me.id ? h('span', { class: 'muted' }, ' (você)') : null))),
        h('td', null, `@${u.username}`),
        h('td', null, h('span', { class: 'chip chip-role' }, u.role.name)),
        h('td', null, u.active
          ? (u.mustChangePassword ? h('span', { class: 'chip st-open' }, 'Aguarda 1.º acesso') : h('span', { class: 'chip st-progress' }, 'Ativa'))
          : h('span', { class: 'chip st-closed' }, 'Desativada')),
        h('td', null, fmtDate(u.createdAt)),
        h('td', { class: 'col-actions' }, h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => openUserForm(u) }, icon('edit', 15), 'Editar')))));
    }

    function roleSelect(selectedId) {
      const sel = h('select', { required: true }, roles.map((r) => h('option', { value: r.id }, r.name)));
      sel.value = String(selectedId);
      return sel;
    }

    function openUserForm(user) {
      if (!roles.length) return toast('Crie primeiro um cargo.', 'error');
      const isSelf = user && user.id === S.me.id;
      const name = h('input', { value: user ? user.name : '', maxlength: 80, required: true, autocomplete: 'off' });
      const username = h('input', { value: user ? user.username : '', maxlength: 40, required: true, autocomplete: 'off', disabled: !!user });
      const password = h('input', { type: 'password', maxlength: 72, autocomplete: 'new-password', minlength: 8 });
      const role = roleSelect(user ? user.role.id : (roles.find((r) => r.name === 'Funcionário') || roles[0]).id);
      if (isSelf) role.disabled = true;
      const active = h('input', { type: 'checkbox', checked: user ? user.active : true, disabled: isSelf });

      const fields = [
        field('Nome completo', name),
        field('Utilizador (para iniciar sessão)', username, user ? 'O nome de utilizador não pode ser alterado.' : 'Letras, números, ponto, hífen ou underscore.'),
        field('Cargo', role, isSelf ? 'Não pode alterar o seu próprio cargo.' : null),
      ];
      if (!isSelf) {
        fields.push(field(user ? 'Redefinir palavra-passe (opcional)' : 'Palavra-passe inicial', password,
          'Mínimo de 8 caracteres. A pessoa terá de a alterar no primeiro acesso.'));
      }
      if (user) {
        fields.push(h('label', { class: 'check' }, active, h('span', null, 'Conta ativa'),
          isSelf ? h('span', { class: 'field-hint' }, ' — não pode desativar a sua própria conta.') : null));
      }

      formModal({
        title: user ? `Editar conta — ${user.name}` : 'Nova conta',
        fields,
        submitLabel: user ? 'Guardar alterações' : 'Criar conta',
        onSubmit: async () => {
          if (name.value.trim().length < 2) throw new Error('Indique o nome completo.');
          if (password.value && password.value.length < 8) throw new Error('A palavra-passe tem de ter pelo menos 8 caracteres.');
          if (user) {
            const payload = { name: name.value.trim() };
            if (!isSelf) {
              payload.roleId = Number(role.value);
              payload.active = active.checked;
              if (password.value) payload.password = password.value;
            }
            await api('PUT', `/api/users/${user.id}`, payload);
            toast('Conta atualizada.', 'success');
          } else {
            if (!/^[A-Za-z0-9._-]{3,40}$/.test(username.value.trim())) throw new Error('O utilizador deve ter 3 a 40 caracteres: letras, números, ponto, hífen ou underscore.');
            if (!password.value) throw new Error('Indique a palavra-passe inicial.');
            await api('POST', '/api/users', { name: name.value.trim(), username: username.value.trim(), password: password.value, roleId: Number(role.value) });
            toast('Conta criada.', 'success');
          }
          await load();
          if (isSelf) reloadMe().catch(() => {});
        },
      });
    }

    load();
    return { el, onEvent(evt) { if (evt.type === 'admin' || evt.type === 'refresh') load(); } };
  }

  // --- Cargos ---------------------------------------------------------------

  function permLabel(key) {
    const p = S.permissionList.find((x) => x.key === key);
    return p ? p.label : key;
  }

  function RolesAdmin() {
    let roles = [];
    const list = h('div', { class: 'roles-grid' });
    const el = h('div', null,
      h('div', { class: 'card-toolbar plain' },
        h('p', { class: 'muted' }, 'Cada cargo define o que as contas podem fazer. O painel que cada pessoa vê depende das permissões do seu cargo.'),
        h('button', { class: 'btn btn-primary', type: 'button', onclick: () => openRoleForm() }, icon('plus', 16), 'Novo cargo')),
      list);

    async function load() {
      try {
        roles = await fetchRoles();
        render();
      } catch (err) {
        setChildren(list, h('div', { class: 'muted' }, err.message));
      }
    }

    function render() {
      setChildren(list, ...roles.map((r) => h('div', { class: 'card role-card' },
        h('div', { class: 'role-head' },
          h('h3', null, r.name),
          r.isSystem ? h('span', { class: 'chip chip-soft', title: 'Cargo base — pode ser editado mas não apagado' }, 'Base') : null),
        h('div', { class: 'muted role-count' }, r.userCount === 1 ? '1 conta' : `${r.userCount} contas`),
        r.permissions.length
          ? h('ul', { class: 'perm-list' }, r.permissions.map((p) => h('li', null, icon('check', 14), permLabel(p))))
          : h('p', { class: 'muted' }, 'Sem permissões.'),
        h('div', { class: 'role-actions' },
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => openRoleForm(r) }, icon('edit', 15), 'Editar'),
          !r.isSystem ? h('button', {
            class: 'btn btn-ghost btn-sm btn-danger-text', type: 'button',
            disabled: r.userCount > 0,
            title: r.userCount > 0 ? 'Mude as contas deste cargo antes de o apagar' : 'Apagar cargo',
            onclick: () => deleteRole(r),
          }, icon('trash', 15), 'Apagar') : null))));
    }

    async function deleteRole(r) {
      if (!(await confirmDialog(`Apagar o cargo "${r.name}"? Esta ação não pode ser desfeita.`, { title: 'Apagar cargo', confirmLabel: 'Apagar', danger: true }))) return;
      try {
        await api('DELETE', `/api/roles/${r.id}`);
        toast('Cargo apagado.', 'success');
        load();
      } catch (err) { toast(err.message, 'error'); }
    }

    function openRoleForm(role) {
      const name = h('input', { value: role ? role.name : '', maxlength: 50, required: true, autocomplete: 'off' });
      const checks = {};
      const groups = {};
      for (const p of S.permissionList) (groups[p.group] = groups[p.group] || []).push(p);
      const permEls = Object.entries(groups).map(([group, perms]) => h('fieldset', { class: 'perm-group' },
        h('legend', null, group),
        perms.map((p) => {
          const cb = h('input', { type: 'checkbox', checked: role ? role.permissions.includes(p.key) : false });
          checks[p.key] = cb;
          return h('label', { class: 'check' }, cb, h('span', null, p.label));
        })));
      formModal({
        title: role ? `Editar cargo — ${role.name}` : 'Novo cargo',
        fields: [field('Nome do cargo', name), h('div', { class: 'field' }, h('span', { class: 'field-label' }, 'Permissões'), permEls)],
        submitLabel: role ? 'Guardar alterações' : 'Criar cargo',
        onSubmit: async () => {
          const permissions = Object.entries(checks).filter(([, cb]) => cb.checked).map(([k]) => k);
          if (name.value.trim().length < 2) throw new Error('Indique o nome do cargo.');
          if (role) await api('PUT', `/api/roles/${role.id}`, { name: name.value.trim(), permissions });
          else await api('POST', '/api/roles', { name: name.value.trim(), permissions });
          toast(role ? 'Cargo atualizado.' : 'Cargo criado.', 'success');
          await load();
        },
      });
    }

    load();
    return { el, onEvent(evt) { if (evt.type === 'admin' || evt.type === 'refresh') load(); } };
  }

  // --- Notícias -------------------------------------------------------------

  function NewsAdmin() {
    let news = [];
    const list = h('div', { class: 'admin-news' });
    const el = h('div', { class: 'card' },
      h('div', { class: 'card-toolbar' },
        h('p', { class: 'muted' }, 'As notícias aparecem no Portal de todas as contas com permissão para ver notícias.'),
        h('button', { class: 'btn btn-primary', type: 'button', onclick: () => openNewsForm() }, icon('plus', 16), 'Nova notícia')),
      list);

    async function load() {
      try {
        ({ news } = await api('GET', '/api/news'));
        render();
      } catch (err) {
        setChildren(list, h('div', { class: 'muted' }, err.message));
      }
    }

    function render() {
      if (!news.length) {
        setChildren(list, h('div', { class: 'empty-state small' }, icon('news', 32), h('p', null, 'Ainda não publicou nenhuma notícia.')));
        return;
      }
      setChildren(list, ...news.map((n) => h('div', { class: 'an-row' },
        n.image ? h('img', { class: 'an-thumb', src: n.image, alt: '' }) : h('div', { class: 'an-thumb an-thumb-empty' }, icon('image', 20)),
        h('div', { class: 'an-text' },
          h('strong', null, n.title),
          h('span', { class: 'muted' }, `${fmtDateTime(n.createdAt)}${n.author ? ' · ' + n.author : ''}${n.updatedAt !== n.createdAt ? ' · editada ' + fmtDateTime(n.updatedAt) : ''}`)),
        h('div', { class: 'an-actions' },
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => openNews(n) }, 'Ver'),
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => openNewsForm(n) }, icon('edit', 15), 'Editar'),
          h('button', { class: 'btn btn-ghost btn-sm btn-danger-text', type: 'button', onclick: () => deleteNews(n) }, icon('trash', 15), 'Apagar')))));
    }

    async function deleteNews(n) {
      if (!(await confirmDialog(`Apagar a notícia "${n.title}"? Esta ação não pode ser desfeita.`, { title: 'Apagar notícia', confirmLabel: 'Apagar', danger: true }))) return;
      try {
        await api('DELETE', `/api/news/${n.id}`);
        toast('Notícia apagada.', 'success');
        load();
      } catch (err) { toast(err.message, 'error'); }
    }

    function openNewsForm(item) {
      let image = item ? item.image : null;
      const title = h('input', { value: item ? item.title : '', maxlength: 150, required: true });
      const summary = h('textarea', { rows: 2, maxlength: 300, value: item ? item.summary : '' });
      const content = h('textarea', { rows: 8, maxlength: 20000, value: item ? item.content : '' });
      const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/gif,image/webp' });
      const preview = h('div', { class: 'img-preview' });
      const removeBtn = h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { image = null; file.value = ''; renderPreview(); } }, icon('trash', 15), 'Remover imagem');
      function renderPreview() {
        setChildren(preview, image ? h('img', { src: image, alt: 'Pré-visualização' }) : h('span', { class: 'muted' }, 'Sem imagem'));
        removeBtn.hidden = !image;
      }
      renderPreview();
      file.addEventListener('change', () => {
        const f = file.files && file.files[0];
        if (!f) return;
        if (!/^image\/(png|jpeg|gif|webp)$/.test(f.type)) { toast('Formato não suportado. Use PNG, JPG, GIF ou WEBP.', 'error'); file.value = ''; return; }
        if (f.size > 3 * 1024 * 1024) { toast('A imagem é demasiado grande (máx. 3 MB).', 'error'); file.value = ''; return; }
        const reader = new FileReader();
        reader.onload = () => { image = String(reader.result); renderPreview(); };
        reader.onerror = () => toast('Não foi possível ler a imagem.', 'error');
        reader.readAsDataURL(f);
      });

      formModal({
        title: item ? 'Editar notícia' : 'Nova notícia',
        size: 'modal-lg',
        fields: [
          field('Título', title),
          field('Resumo', summary, 'Texto curto mostrado no cartão da notícia (máx. 300 caracteres).'),
          field('Conteúdo', content),
          h('div', { class: 'field' }, h('span', { class: 'field-label' }, 'Imagem (opcional)'), preview, h('div', { class: 'img-controls' }, file, removeBtn)),
        ],
        submitLabel: item ? 'Guardar alterações' : 'Publicar',
        onSubmit: async () => {
          if (!title.value.trim()) throw new Error('Indique o título.');
          const payload = { title: title.value.trim(), summary: summary.value.trim(), content: content.value.trim(), image };
          if (item) await api('PUT', `/api/news/${item.id}`, payload);
          else await api('POST', '/api/news', payload);
          toast(item ? 'Notícia atualizada.' : 'Notícia publicada.', 'success');
          await load();
        },
      });
    }

    load();
    return { el, onEvent(evt) { if (evt.type === 'news' || evt.type === 'refresh') load(); } };
  }

  // =========================================================================
  // Arranque
  // =========================================================================

  (async function boot() {
    if (sb) {
      sb.auth.onAuthStateChange((event) => {
        // Sessão revogada (conta desativada, palavra-passe redefinida, etc.).
        if (event === 'SIGNED_OUT' && S.me && !S.loggingOut) {
          setTimeout(() => loggedOut('A sua sessão terminou. Inicie sessão novamente.'), 0);
        }
      });
    }
    try {
      const { user } = await api('GET', '/api/me');
      setMe(user);
      startApp();
    } catch (err) {
      if (err.status === 401) return renderLogin();
      setChildren($app, h('div', { class: 'auth-page' }, h('div', { class: 'auth-card' },
        h('h2', null, 'Não foi possível carregar'), h('p', { class: 'muted' }, err.message),
        h('button', { class: 'btn btn-primary', type: 'button', onclick: () => location.reload() }, 'Tentar novamente'))));
    }
  })();
})();
