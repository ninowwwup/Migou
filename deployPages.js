// Deploy do MIGOU para o GitHub Pages (gratuito)
// Uso: npm run deploy
//
// O código-fonte fica no repositório PRIVADO "Migou".
// Só o build compilado (dist/) é publicado na pasta "Migou/" do repositório PÚBLICO
// "ninowwwup.github.io", que é servido em: https://ninowwwup.github.io/Migou/
//
// Autenticação: usa o Git Credential Manager do Windows (o mesmo do "git push").
// Nenhum token é gravado em arquivo.

import fs from 'fs';
import os from 'os';
import path from 'path';
import { execSync } from 'child_process';

const PAGES_REPO = process.env.PAGES_REPO || 'https://github.com/ninowwwup/ninowwwup.github.io.git';
const SUBFOLDER = process.env.PAGES_SUBFOLDER || 'Migou';
const SITE_URL = `https://ninowwwup.github.io/${SUBFOLDER}/`;

const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: 'inherit' });

const root = process.cwd();
const distDir = path.join(root, 'dist');

// 1) Build
if (process.env.SKIP_BUILD !== 'true') run('npm run build', root);
if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('ERRO: dist/index.html não encontrado. O build falhou?');
  process.exit(1);
}
fs.copyFileSync(path.join(distDir, 'index.html'), path.join(distDir, '404.html'));

// 2) Clona o repositório público do Pages numa pasta temporária
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'migou-pages-'));
run(`git clone --depth 1 "${PAGES_REPO}" .`, tmp);

// 3) Substitui só a pasta do app (outras pastas do site ficam intactas)
const target = path.join(tmp, SUBFOLDER);
fs.rmSync(target, { recursive: true, force: true });
fs.cpSync(distDir, target, { recursive: true, filter: (src) => !src.split(path.sep).includes('.git') });

// Arquivos da raiz do site: desliga o Jekyll e redireciona a raiz para o app
fs.writeFileSync(path.join(tmp, '.nojekyll'), '');
const rootIndex = path.join(tmp, 'index.html');
if (!fs.existsSync(rootIndex)) {
  fs.writeFileSync(
    rootIndex,
    `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=./${SUBFOLDER}/"><title>MIGOU</title><a href="./${SUBFOLDER}/">Abrir MIGOU</a>\n`
  );
}

// 4) Commit + push (só se algo mudou)
run('git add -A', tmp);
const changed = execSync('git status --porcelain', { cwd: tmp, encoding: 'utf8' }).trim();
if (!changed) {
  console.log('\nNada mudou desde o último deploy.');
} else {
  run(`git -c user.name="ninowwwup" -c user.email="ninowwwup@users.noreply.github.com" commit -q -m "deploy(${SUBFOLDER}): build ${new Date().toISOString()}"`, tmp);
  run('git push origin HEAD', tmp);
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\nPublicado! Em ~1 minuto: ${SITE_URL}`);
