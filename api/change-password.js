// POST /api/change-password  { currentPassword, newPassword }
// Confirma a palavra-passe atual, define a nova, retira a obrigação de mudar
// e termina as outras sessões da conta.
import { handler, HttpError, adminClient, anonClient, getCaller, readJson, text, usernameToEmail } from './_lib/server.js';

export default handler(['POST'], async (req) => {
  const admin = adminClient();
  const caller = await getCaller(req, admin, { allowMustChange: true });
  const body = await readJson(req);
  const current = text(body.currentPassword, 'Palavra-passe atual', { max: 200, trim: false });
  const next = text(body.newPassword, 'Nova palavra-passe', { min: 8, max: 72, trim: false });
  if (current === next) throw new HttpError(400, 'A nova palavra-passe tem de ser diferente da atual.');

  const check = anonClient();
  const { error: signInError } = await check.auth.signInWithPassword({ email: usernameToEmail(caller.username), password: current });
  if (signInError) {
    if (/rate|too many/i.test(signInError.message)) throw new HttpError(429, 'Demasiadas tentativas. Aguarde um pouco e tente novamente.');
    throw new HttpError(400, 'A palavra-passe atual está incorreta.');
  }
  await check.auth.signOut({ scope: 'local' }).catch(() => {});

  const { error } = await admin.auth.admin.updateUserById(caller.id, { password: next });
  if (error) {
    if (/password/i.test(error.message)) throw new HttpError(400, 'A palavra-passe não cumpre os requisitos de segurança.');
    throw new HttpError(500, 'Não foi possível alterar a palavra-passe.');
  }
  const { error: pErr } = await admin.from('profiles').update({ must_change_password: false }).eq('id', caller.id);
  if (pErr) throw new HttpError(500, 'Não foi possível alterar a palavra-passe.');

  // Termina as outras sessões (mantém a atual).
  await admin.auth.admin.signOut(caller.token, 'others').catch(() => {});
  return { ok: true };
});
