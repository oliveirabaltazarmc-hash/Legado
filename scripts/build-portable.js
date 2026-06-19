// ============================================================
// build-portable.js
// Pega no resultado de `next build` (modo export) e empacota-o
// em /home/z/my-project/download/Legado-Portable/ + .zip
//
// Também reescreve paths absolutos em _next/ para relativos (./)
// de modo a que a app funcione via file:// (sem servidor).
// ============================================================

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'out');
const PORTABLE_DIR = path.join(ROOT, 'download', 'Legado-Portable');
const ZIP_PATH = path.join(ROOT, 'download', 'Legado-Portable.zip');

console.log('[build-portable] OUT_DIR =', OUT_DIR);
console.log('[build-portable] PORTABLE_DIR =', PORTABLE_DIR);

if (!fs.existsSync(OUT_DIR)) {
  console.error('[build-portable] Pasta out/ não encontrada. Corra `next build` primeiro.');
  process.exit(1);
}

// Regenerar embedded-assets.ts (placeholder em runtime — assets fetched)
console.log('[build-portable] A regenerar embedded-assets.ts...');
execSync('node ' + path.join(__dirname, 'generate-embedded-assets.js'), { stdio: 'inherit' });

// Limpar destino anterior
console.log('[build-portable] A limpar destino anterior...');
fs.rmSync(PORTABLE_DIR, { recursive: true, force: true });
fs.rmSync(ZIP_PATH, { force: true });

// Copiar out/ → Legado-Portable/
console.log('[build-portable] A copiar out/ → Legado-Portable/...');
copyDirRecursive(OUT_DIR, PORTABLE_DIR);

// Reescrever paths absolutos em HTML para relativos
console.log('[build-portable] A reescrever paths absolutos → relativos em HTML...');
rewriteHtmlPaths(PORTABLE_DIR);

// Remover ficheiros de debug/源 maps (poupa espaço)
console.log('[build-portable] A remover ficheiros de debug...');
removeDebugFiles(PORTABLE_DIR);

// Escrever LEIA-ME (preservar se já existir, mas escrever default se não)
console.log('[build-portable] A escrever LEIA-ME.txt...');
writeLeiaMe(PORTABLE_DIR);

// Tamanho final
const sizeOut = execSync('du -sh ' + PORTABLE_DIR).toString().trim();
console.log('[build-portable] Tamanho de Legado-Portable/:', sizeOut);

// Criar ZIP
console.log('[build-portable] A criar Legado-Portable.zip...');
execSync(`cd ${path.dirname(PORTABLE_DIR)} && zip -r ${path.basename(ZIP_PATH)} ${path.basename(PORTABLE_DIR)} -x "*.DS_Store"`, { stdio: 'inherit' });
const sizeZip = execSync('du -sh ' + ZIP_PATH).toString().trim();
console.log('[build-portable] Tamanho de Legado-Portable.zip:', sizeZip);

console.log('[build-portable] Concluído!');
console.log('[build-portable]   Pasta:', PORTABLE_DIR);
console.log('[build-portable]   ZIP:  ', ZIP_PATH);

// ============================================================
// Helpers
// ============================================================

function copyDirRecursive(src, dst) {
  if (!fs.existsSync(dst)) fs.mkdirSync(dst, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(s, d);
    } else if (entry.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}

function rewriteHtmlPaths(dir) {
  const htmlFiles = findFiles(dir, '.html');
  for (const file of htmlFiles) {
    let content = fs.readFileSync(file, 'utf8');
    // Substituir="/_next/ → "./_next/
    content = content.replace(/(["'(=])\/_next\//g, '$1./_next/');
    // Substituir="/favicon → "./favicon, ="/logo → "./logo etc (apenas raiz)
    content = content.replace(/(["'(=])\/(favicon|logo|manifest|icon|apple-touch|robots|sw\.js)/g, '$1./$2');
    fs.writeFileSync(file, content, 'utf8');
  }
}

function removeDebugFiles(dir) {
  const all = findFiles(dir);
  for (const file of all) {
    if (file.endsWith('.map') || file.endsWith('.tsx') || file.endsWith('.ts')) {
      fs.rmSync(file, { force: true });
    }
  }
}

function findFiles(dir, ext) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findFiles(p, ext));
    } else if (entry.isFile()) {
      if (!ext || p.endsWith(ext)) results.push(p);
    }
  }
  return results;
}

function writeLeiaMe(dir) {
  // Se já existe um LEIA-ME, preservá-lo
  const leiaMePath = path.join(dir, 'LEIA-ME.txt');
  if (fs.existsSync(leiaMePath)) {
    console.log('[build-portable] LEIA-ME.txt já existe — a preservar.');
    return;
  }
  // Caso contrário, escrever default
  const content = `==================================================================
  3 KAMBAS - Resumo Mensal Médicos
  Versão Portátil (sem instalação, sem Node.js)
==================================================================

COMO USAR
---------
1. Duplo-clique em "Abrir-Legado.bat" (Windows) ou equivalentes
   noutros sistemas operativos.
2. Escolha o navegador (Chrome recomendado).
3. A app abre automaticamente.

Para mais detalhes consulte a secção "Sincronização com Pasta Local"
dentro da app.
==================================================================
`;
  fs.writeFileSync(leiaMePath, content, 'utf8');
}
