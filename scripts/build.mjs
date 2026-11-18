// Prepara a pasta public/ para publicação:
//   * public/config.js  — URL e chave pública (anon) do Supabase, lidas das variáveis de ambiente
//   * public/vendor/supabase.js — cliente oficial do Supabase (copiado de node_modules)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from './env.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
loadEnv(root);

const url = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;
if (!url || !anonKey) {
  console.error('Faltam as variáveis SUPABASE_URL e/ou SUPABASE_ANON_KEY (ver .env.example).');
  process.exit(1);
}
if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(url)) {
  console.error('SUPABASE_URL inválido:', url);
  process.exit(1);
}

const config = `// Gerado por scripts/build.mjs — não editar.\nwindow.HELPDESK_CONFIG = ${JSON.stringify({ supabaseUrl: url, supabaseAnonKey: anonKey })};\n`;
fs.writeFileSync(path.join(root, 'public', 'config.js'), config);

const vendorDir = path.join(root, 'public', 'vendor');
fs.mkdirSync(vendorDir, { recursive: true });
fs.copyFileSync(
  path.join(root, 'node_modules', '@supabase', 'supabase-js', 'dist', 'umd', 'supabase.js'),
  path.join(vendorDir, 'supabase.js'),
);
console.log('Build concluído: public/config.js e public/vendor/supabase.js');
