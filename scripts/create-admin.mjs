// Cria a primeira conta de administrador no Supabase.
// Uso: npm run create-admin -- <utilizador> "<Nome completo>"
// Precisa de SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.
// A palavra-passe inicial é gerada aleatoriamente, mostrada uma única vez,
// e tem de ser alterada no primeiro acesso.
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { loadEnv } from './env.mjs';
import { usernameToEmail, USERNAME_RE } from '../api/_lib/server.js';

loadEnv(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const [username = 'admin', name = 'Administrador'] = process.argv.slice(2);
if (!USERNAME_RE.test(username)) {
  console.error('Utilizador inválido (3 a 40 caracteres: letras, números, ponto, hífen, underscore).');
  process.exit(1);
}
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ficheiro .env');
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

const { data: role, error: roleErr } = await admin.from('roles').select('id').eq('name', 'Administrador').single();
if (roleErr) { console.error('Cargo "Administrador" não encontrado. Aplicou a migração da base de dados?'); process.exit(1); }

const password = crypto.randomBytes(12).toString('base64url');
const { data, error } = await admin.auth.admin.createUser({
  email: usernameToEmail(username), password, email_confirm: true, user_metadata: { username, name },
});
if (error) { console.error('Erro ao criar a conta:', error.message); process.exit(1); }

const { error: pErr } = await admin.from('profiles').insert({
  id: data.user.id, username, name, role_id: role.id, active: true, must_change_password: true,
});
if (pErr) {
  await admin.auth.admin.deleteUser(data.user.id);
  console.error('Erro ao criar o perfil:', pErr.message);
  process.exit(1);
}

console.log('\nConta de administrador criada.');
console.log(`  Utilizador:              ${username}`);
console.log(`  Palavra-passe inicial:   ${password}`);
console.log('\nGuarde-a agora: não volta a ser mostrada. Vai ser pedida uma nova no primeiro acesso.\n');
