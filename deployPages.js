// Deploy do MIGOU para o GitHub Pages (branch gh-pages do repositório privado Migou)
// Uso: npm run deploy
// - Gera o build (dist/)
// - Publica o conteúdo de dist/ na branch gh-pages, sem guardar token em lugar nenhum
//   (a autenticação usa o Git Credential Manager do Windows, o mesmo do "git push").
// Link final: https://ninowwwup.github.io/Migou/

import fs from 'fs';
import os from 'os';
import path from 'path';
import { execSync } from 'child_process';

const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: 'inherit' });

const root = process.cwd();
const distDir = path.join(root, 'dist');
const remoteUrl = execSync('git remote get-url origin', { encoding: 'utf8' }).trim();

if (/x-access-token|ghp_|github_pat_/.test(remoteUrl)) {
  console.error('ERRO: a URL do remote "origin" contém um token. Troque por https://github.com/ninowwwup/Migou.git');
  process.exit(1);
}

// 1) Build
run('npm run build', root);

// 2) Arquivos para SPA e para o Pages não processar com Jekyll
fs.copyFileSync(path.join(distDir, 'index.html'), path.join(distDir, '404.html'));
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');

// 3) Publica dist/ em gh-pages a partir de uma pasta temporária (não mexe no dist/ nem no repo principal)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'migou-pages-'));
fs.cpSync(distDir, tmp, { recursive: true, filter: (src) => !src.split(path.sep).includes('.git') });

run('git init -q', tmp);
run('git checkout -q -B gh-pages', tmp);
run('git add -A', tmp);
run(`git -c user.name="ninowwwup" -c user.email="ninowwwup@users.noreply.github.com" commit -q -m "deploy: build ${new Date().toISOString()}"`, tmp);
run(`git push -f "${remoteUrl}" gh-pages:gh-pages`, tmp);

console.log('\nPublicado! Em ~1 minuto: https://ninowwwup.github.io/Migou/');
