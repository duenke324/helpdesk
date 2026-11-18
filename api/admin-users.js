// Gestão de contas (precisa da service role do Supabase, por isso corre no servidor).
//   POST  /api/admin-users            cria uma conta
//   PATCH /api/admin-users?id=<uuid>  altera nome, cargo, estado ou palavra-passe
import {
  handler, HttpError, adminClient, getCaller, readJson, text, dbError, usernameToEmail, USERNAME_RE,
} from './_lib/server.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BAN_FOREVER = '876000h'; // ~100 anos

function roleId(value) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n <= 0) throw new HttpError(400, 'Cargo inválido.');
  return n;
}

async function assertRole(admin, id) {
  const { data, error } = await admin.from('roles').select('id').eq('id', id).maybeSingle();
  if (error) throw dbError(error);
  if (!data) throw new HttpError(400, 'Cargo inválido.');
}

export default handler(['POST', 'PATCH'], async (req) => {
  const admin = adminClient();
  const caller = await getCaller(req, admin);
  if (!caller.perms.has('users.manage')) throw new HttpError(403, 'Não tem permissão para esta ação.');
  const body = await readJson(req);

  if (req.method === 'POST') {
    const name = text(body.name, 'Nome', { min: 2, max: 80 });
    const username = text(body.username, 'Utilizador', { min: 3, max: 40 });
    if (!USERNAME_RE.test(username)) throw new HttpError(400, 'O utilizador só pode ter letras, números, ponto, hífen e underscore.');
    const password = text(body.password, 'Palavra-passe', { min: 8, max: 72, trim: false });
    const rid = roleId(body.roleId);
    await assertRole(admin, rid);

    const { data: existing } = await admin.from('profiles').select('id').ilike('username', username.replace(/[\\%_]/g, '\\$&')).maybeSingle();
    if (existing) throw new HttpError(409, 'Já existe uma conta com esse utilizador.');

    const { data: created, error } = await admin.auth.admin.createUser({
      email: usernameToEmail(username),
      password,
      email_confirm: true,
      user_metadata: { username, name },
    });
    if (error) {
      if (/already|registered|exists/i.test(error.message)) throw new HttpError(409, 'Já existe uma conta com esse utilizador.');
      if (/password/i.test(error.message)) throw new HttpError(400, 'A palavra-passe não cumpre os requisitos de segurança.');
      throw new HttpError(500, 'Não foi possível criar a conta.');
    }

    const { error: pErr } = await admin.from('profiles').insert({
      id: created.user.id, username, name, role_id: rid, active: true, must_change_password: true,
    });
    if (pErr) {
      await admin.auth.admin.deleteUser(created.user.id); // desfaz a criação
      throw dbError(pErr, 'Não foi possível criar a conta.');
    }
    return { id: created.user.id };
  }

  // PATCH
  const id = String(new URL(req.url, 'http://x').searchParams.get('id') || '');
  if (!UUID_RE.test(id)) throw new HttpError(400, 'Conta inválida.');
  const { data: target, error: tErr } = await admin.from('profiles').select('id, role_id, active').eq('id', id).maybeSingle();
  if (tErr) throw dbError(tErr);
  if (!target) throw new HttpError(404, 'Conta não encontrada.');

  const name = text(body.name, 'Nome', { min: 2, max: 80, optional: true });
  const rid = body.roleId === undefined ? undefined : roleId(body.roleId);
  const active = body.active === undefined ? undefined : !!body.active;
  const password = body.password ? text(body.password, 'Nova palavra-passe', { min: 8, max: 72, trim: false }) : undefined;

  if (id === caller.id) {
    if (rid !== undefined && rid !== target.role_id) throw new HttpError(400, 'Não pode alterar o seu próprio cargo.');
    if (active === false) throw new HttpError(400, 'Não pode desativar a sua própria conta.');
    if (password) throw new HttpError(400, 'Para alterar a sua palavra-passe use a opção "Alterar palavra-passe".');
  }
  if (rid !== undefined) await assertRole(admin, rid);

  const patch = {};
  if (name !== undefined) patch.name = name;
  if (rid !== undefined) patch.role_id = rid;
  if (active !== undefined) patch.active = active;
  if (password) patch.must_change_password = true;

  // O perfil é atualizado primeiro: o trigger da base de dados recusa alterações
  // que deixariam o sistema sem administrador.
  if (Object.keys(patch).length) {
    const { error } = await admin.from('profiles').update(patch).eq('id', id);
    if (error) throw dbError(error, 'Não foi possível guardar as alterações.');
  }

  const authPatch = {};
  if (password) authPatch.password = password;
  if (active === false) authPatch.ban_duration = BAN_FOREVER;
  if (active === true && !target.active) authPatch.ban_duration = 'none';
  if (Object.keys(authPatch).length) {
    const { error } = await admin.auth.admin.updateUserById(id, authPatch);
    if (error) {
      if (password && /password/i.test(error.message)) throw new HttpError(400, 'A palavra-passe não cumpre os requisitos de segurança.');
      throw new HttpError(500, 'Não foi possível atualizar a conta.');
    }
  }
  if (active === false || password) {
    const { error } = await admin.rpc('admin_revoke_sessions', { p_user: id });
    if (error) throw dbError(error, 'Não foi possível terminar as sessões da conta.');
  }
  return { ok: true };
});
