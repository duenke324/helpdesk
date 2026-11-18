// Utilitários partilhados pelas funções de servidor (Vercel).
// Ficheiros/pastas começados por "_" não são expostos como rotas.
import { createClient } from '@supabase/supabase-js';

export const USERNAME_RE = /^[A-Za-z0-9._-]{3,40}$/;
export const EMAIL_DOMAIN = 'users.helpdesk.app';

/** As contas iniciam sessão com o nome de utilizador; o Supabase Auth precisa de um email interno. */
export const usernameToEmail = (username) => `${String(username).trim().toLowerCase()}@${EMAIL_DOMAIN}`;

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function env(name) {
  const v = process.env[name];
  if (!v) throw new HttpError(500, `Configuração em falta no servidor (${name}).`);
  return v;
}

const clientOpts = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };

export function adminClient() {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), clientOpts);
}

export function anonClient() {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), clientOpts);
}

export function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export async function readJson(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  let raw = typeof req.body === 'string' ? req.body : '';
  if (!raw && !req.body) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 64 * 1024) throw new HttpError(413, 'O pedido é demasiado grande.');
      chunks.push(chunk);
    }
    raw = Buffer.concat(chunks).toString('utf8');
  }
  if (!raw.trim()) return {};
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error();
    return data;
  } catch {
    throw new HttpError(400, 'JSON inválido.');
  }
}

export function text(value, label, { min = 1, max = 200, optional = false, trim = true } = {}) {
  if (value === undefined || value === null) {
    if (optional) return undefined;
    throw new HttpError(400, `O campo "${label}" é obrigatório.`);
  }
  if (typeof value !== 'string') throw new HttpError(400, `O campo "${label}" é inválido.`);
  const v = trim ? value.trim() : value;
  if (v.length < min) {
    throw new HttpError(400, min <= 1 ? `O campo "${label}" é obrigatório.` : `O campo "${label}" tem de ter pelo menos ${min} caracteres.`);
  }
  if (v.length > max) throw new HttpError(400, `O campo "${label}" não pode ter mais de ${max} caracteres.`);
  return v;
}

/**
 * Identifica quem fez o pedido a partir do token do Supabase (Authorization: Bearer ...)
 * e carrega o perfil e as permissões do cargo.
 */
export async function getCaller(req, admin, { allowMustChange = false } = {}) {
  const header = req.headers.authorization || req.headers.Authorization || '';
  const token = /^Bearer\s+(.+)$/i.exec(header)?.[1];
  if (!token) throw new HttpError(401, 'A sua sessão terminou. Inicie sessão novamente.');
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) throw new HttpError(401, 'A sua sessão terminou. Inicie sessão novamente.');

  const { data: profile, error: pErr } = await admin
    .from('profiles')
    .select('id, username, name, active, must_change_password, role:roles(id, name, permissions)')
    .eq('id', data.user.id)
    .maybeSingle();
  if (pErr) throw new HttpError(500, 'Não foi possível validar a sessão.');
  if (!profile || !profile.active) throw new HttpError(401, 'Esta conta está desativada.');
  if (profile.must_change_password && !allowMustChange) throw new HttpError(403, 'Tem de definir uma nova palavra-passe.');
  return { ...profile, token, perms: new Set(profile.role?.permissions || []) };
}

/** Converte erros do Postgres/Supabase em mensagens para o utilizador. */
export function dbError(error, fallback = 'Ocorreu um erro inesperado.') {
  if (!error) return new HttpError(500, fallback);
  if (error.code === 'P0001') return new HttpError(400, error.message);
  if (error.code === '23505') return new HttpError(409, 'Esse registo já existe.');
  if (error.code === '23503') return new HttpError(400, 'Referência inválida.');
  if (error.code === '23514') return new HttpError(400, 'Dados inválidos.');
  console.error(error);
  return new HttpError(500, fallback);
}

export function handler(methods, fn) {
  return async (req, res) => {
    try {
      if (!methods.includes(req.method)) {
        res.setHeader('Allow', methods.join(', '));
        throw new HttpError(405, 'Método não permitido.');
      }
      // Proteção CSRF: só aceitamos pedidos feitos pela própria aplicação.
      if (req.headers['x-requested-with'] !== 'HelpDesk') throw new HttpError(403, 'Pedido rejeitado.');
      const result = await fn(req, res);
      sendJson(res, 200, result ?? { ok: true });
    } catch (err) {
      if (err instanceof HttpError) return sendJson(res, err.status, { error: err.message });
      console.error(err);
      sendJson(res, 500, { error: 'Ocorreu um erro inesperado no servidor.' });
    }
  };
}
